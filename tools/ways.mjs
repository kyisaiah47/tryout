// node tools/ways.mjs URL OUT [only] [still]: walks every way in, frame by frame, on a clock of its own.
// It checks that nothing jumps from one frame to the next, and keeps a strip of pictures of each way (needs ImageMagick).
import {createRequire} from 'node:module'
import {mkdirSync, rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const {chromium} = createRequire((process.env.PLAYWRIGHT || process.cwd() + '/node_modules') + '/')('playwright')
const [url = 'http://127.0.0.1:8127/', out = '/tmp/ways', only = '', still = ''] = process.argv.slice(2)
mkdirSync(out, {recursive: true})
const browser = await chromium.launch({args: ['--mute-audio', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist']})
const errors = []
const clock = () => {
    let vt = 1000, q = [], id = 0, blind = false
    performance.now = () => vt
    for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
        const real = WebGL2RenderingContext.prototype[k]
        WebGL2RenderingContext.prototype[k] = function (...a) { if (!blind) real.apply(this, a) }
    }
    window.requestAnimationFrame = f => { q.push(f); return ++id }
    window.seen = []
    window.__ready = () => q.length > 0 && !document.getElementById('intro').hidden
    window.__step = (n, hide, fps = 60) => {
        blind = hide
        for (; n--;) {
            vt += 1000 / fps; const now = q; q = []; for (const f of now) f(vt)
            if (fps === 60 && window.readScene) { const s = readScene(); seen.push({view: s.view, hero: s.hero, face: s.face, shown: s.shown, title: s.title, demo: s.demo, scene: s.scene, t: s.t}) }
        }
        blind = false
    }
    window.watchOnce = true
}
const say = (name, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, more); if (!ok) process.exitCode = 1 }
const len = (a, b, keys) => Math.hypot(...keys.map(k => a[k] - b[k]))
/** The largest step of the camera, the player and each robot between two pictures in a row. */
function steps(seen) {
    const top = {camera: 0, look: 0, hero: 0, robots: 0, lowest: 99}
    for (let i = 1; i < seen.length; i++) {
        const a = seen[i - 1], b = seen[i]
        top.camera = Math.max(top.camera, len(a.view, b.view, ['x', 'y', 'z']))
        top.look = Math.max(top.look, len(a.view, b.view, ['lx', 'ly', 'lz']))
        top.hero = Math.max(top.hero, len(a.hero, b.hero, ['x', 'z']))
        b.shown.forEach((r, n) => { const o = a.shown[n]; if (r.show && o?.show && r.y < 9) top.robots = Math.max(top.robots, len(o, r, ['x', 'z'])); else if (r.show) top.lowest = Math.min(top.lowest, r.y) })
    }
    return top
}
async function open(query = '') {
    const page = await (await browser.newContext({viewport: {width: 1280, height: 720}, reducedMotion: still ? 'reduce' : 'no-preference'})).newPage()
    page.on('pageerror', e => errors.push(e.message))
    let watched = false
    await page.addInitScript(clock); await page.goto(url + query); await page.waitForFunction(() => __ready(), null, {polling: 100})
    const step = (n, hide = true, fps = 60) => page.evaluate(([n, h, f]) => __step(n, h, f), [n, hide, fps])
    const see = () => page.evaluate(() => ({...readScene(), won: readTrial()[8], shots: readTrial()[3]}))
    const press = id => page.evaluate(id => document.getElementById(id).click(), id)
    /** Plays the whole match with the scripted player and stops on the result card. */
    const finish = async blind => { await page.evaluate(b => { window.watchBlind = b }, blind); if (!watched) await page.addScriptTag({path: 'tools/watch.js'}); watched = true; let s; do { await step(90, true, 30); s = await see() } while (!s.done); await step(120) ; return s }
    return {page, step, see, press, finish}
}
/** Films one way in: `go` starts it, then it takes a picture every `each` frames. */
async function film(name, g, go, frames = 200, each = 10) {
    const dir = `${out}/${name}`; rmSync(dir, {recursive: true, force: true}); mkdirSync(dir, {recursive: true})
    await g.step(2, false); await g.page.evaluate(() => { seen.length = 0; __step(1) })
    let n = 0; const shot = () => g.page.screenshot({path: `${dir}/${String(n++).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 80})
    await shot(); await go()
    for (let f = 0; f < frames; f += each) { await g.step(each - 1); await g.step(1, false); await shot() }
    const seen = await g.page.evaluate(() => seen), top = steps(seen)
    execFileSync('montage', [...Array.from({length: n}, (_, i) => `${dir}/${String(i).padStart(3, '0')}.jpg`), '-tile', '5x', '-geometry', '384x216+3+3', `${out}/${name}.png`])
    const show = Object.entries(top).map(([k, v]) => k + ' ' + v.toFixed(2)).join(', ')
    if (still) say(name + ' (reduced motion)', true, show)
    else say(name + ' moves without a jump', top.camera < .6 && top.look < .6 && top.hero < .5 && top.robots < 1.2, show)
    return seen
}
const want = k => !only || only.split(',').includes(k)
if (want('open')) { const g = await open(); await film('open', g, () => {}, 150) }
if (want('play')) {
    const g = await open(); await g.step(180); let s = await g.see()
    say('the title has no robots and no match', s.title && !s.shown.some(b => b.show) && s.t === 0)
    const seen = await film('play', g, () => g.press('play'), 200); s = await g.see()
    say('the match waits for the first throw', !s.idle && !s.started && !s.scene && s.t < .01)
    // They come over the back wall (z -14), so that none crosses the sign: each one is first seen behind it and below its top.
    const first = [0, 1, 2].map(i => seen.map(x => x.shown[i]).find(b => b?.show)).filter(Boolean)
    say('the robots come in over the back wall, from out of sight', !!still || first.length === 3 && first.every(b => b.z < -16 && b.y < 0), first.map(b => `z ${b.z.toFixed(1)} y ${b.y.toFixed(1)}`).join(', '))
}
if (want('skip')) {
    const g = await open(); await g.step(180)
    await film('skip', g, async () => { await g.press('play'); await g.step(45); await g.page.mouse.click(800, 330) }, 60, 4)
    const s = await g.see(); say('the click that skips does not throw', !s.scene && !s.started && !s.shots)
}
if (want('demo') && !still) {
    const g = await open(); await g.step(180); await g.step(26 * 60); let q = await g.see(); say('no demo yet after 29 s', q.title, JSON.stringify([q.idle, q.demo, q.scene, q.t, await g.page.evaluate(() => performance.now())]))
    await film('demo', g, () => g.step(60), 420, 15); let s = await g.see(); say('the demo plays by itself', s.demo && s.t > .5)
    await film('demo-play', g, () => g.press('play'), 200); s = await g.see(); say('Play from the demo starts a match', !s.idle && !s.started && !s.demo)
}
if (want('demo-click') && !still) {
    const g = await open(); await g.step(180); await g.step(34 * 60); say('in the demo', (await g.see()).demo)
    await film('demo-click', g, () => g.page.mouse.click(300, 300), 150); let s = await g.see(); say('a click in the demo goes back to the title', s.title && !s.demo)
    await g.step(34 * 60); say('in the demo again', (await g.see()).demo); await g.page.keyboard.press('a'); await g.step(120); say('a key does the same', (await g.see()).title)
    await g.step(34 * 60); await g.step(28 * 60); await film('demo-end', g, () => {}, 420, 15); say('the demo ends on the title', (await g.see()).title)
}
if (want('card')) {
    const g = await open(); await g.step(120); await g.press('play'); let s = await g.finish(true)
    for (let i = 0; s.won && i < 9; i++) { await g.press('home'); await g.step(120); await g.press('play'); s = await g.finish(true) }
    await film('again', g, () => g.press('again'), still ? 90 : 150); s = await g.see(); say('Again starts a clean match', s.level === 1 && !s.known && !s.paddles.known && !s.started)
    s = await g.finish(); await film('new-player', g, () => g.press('home'), 170); s = await g.see(); say('New player shows a clean title', s.title && s.level === 1 && !s.paddles.known)
}
if (want('level-up')) {
    const g = await open(); await g.step(120); await g.press('play'); let s = await g.finish()
    for (let i = 0; !s.won && i < 9; i++) { await g.press('again'); s = await g.finish() }
    await film('level-up', g, () => g.press('again'), 280, 12); s = await g.see(); say('level 2 follows a win', s.level === 2)
}
for (const level of [2, 3]) if (want('level' + level)) { const g = await open('?level=' + level); await g.step(150); await film('level' + level, g, () => g.press('play'), 340, 14); say(`the link opens level ${level}`, (await g.see()).level === level) }
if (want('turn')) {
    const g = await open('?turn=one'); await g.step(120); await g.press('play'); let s = await g.finish()
    for (let i = 0; !s.won && i < 9; i++) { await g.press('again'); s = await g.finish() }
    await film('turn', g, () => g.press('again'), 170); s = await g.see(); say('one level per turn ends on the title', s.title && s.level === 1)
}
say('no page errors', !errors.length, errors.join(' | '))
await browser.close()
