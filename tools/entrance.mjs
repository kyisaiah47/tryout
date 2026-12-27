// node tools/entrance.mjs OUTDIR [port] [still]: checks skip, replay and reset. SHOTS=1 takes pictures, SPEED=1 measures frame times (run it alone).
import {createRequire} from 'node:module'
import {mkdirSync} from 'node:fs'
const {chromium} = createRequire((process.env.PLAYWRIGHT || process.cwd() + '/node_modules') + '/')('playwright')
const [out = '/tmp/entrance', port = '8127', still = ''] = process.argv.slice(2)
mkdirSync(out, {recursive: true})
const browser = await chromium.launch({headless: !process.env.WINDOW, args: ['--mute-audio', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', ...process.env.WINDOW ? ['--window-size=1600,1000'] : []]})
const page = await browser.newPage({viewport: {width: 1600, height: 900}, reducedMotion: still ? 'reduce' : 'no-preference'}), errors = []
page.on('pageerror', e => errors.push(e.message))
const url = `http://127.0.0.1:${port}/`
await page.addInitScript(() => {
    window.scenes = []
    let last = 0
    const loop = ms => {
        requestAnimationFrame(loop)
        if (typeof readScene !== 'function') return
        const s = readScene(), now = window.scenes.at(-1)
        if (s.scene && s.scene === now?.kind && !now.end && s.sceneAge >= now.age) { now.gaps.push(ms - last); now.age = s.sceneAge; now.moved ||= !s.idle && s.t > .01 }
        else {
            if (now && !now.end) now.end = ms
            if (s.scene) window.scenes.push({kind: s.scene, start: ms, age: s.sceneAge, gaps: []})
        }
        last = ms
    }
    requestAnimationFrame(loop)
})
const look = () => page.evaluate(() => { const s = readScene(), t = readTrial(); return {scene: s.scene, idle: s.idle, started: s.started, t: +s.t.toFixed(2), shots: t[3], score: t[7], level: s.level, known: s.paddles.known} })
const say = async (name, ok) => { const s = await look(); console.log(ok(s) ? 'ok  ' : 'FAIL', name, JSON.stringify(s)); if (!ok(s)) process.exitCode = 1 }
const waitScene = kind => page.waitForFunction(k => readScene().scene === k, kind)
const press = id => page.evaluate(id => document.getElementById(id).click(), id)
const shoot = async (name, times) => { for (const at of times) { await page.waitForFunction(at => readScene().sceneAge >= at || !readScene().scene, at); await page.screenshot({path: `${out}/${name}-${at}.png`}) } }
if (process.env.SHOTS) {
    await page.goto(url); await shoot('welcome', [.1, .5, .95, 1.4])
    await page.waitForTimeout(1500); await page.click('#play'); await waitScene('first'); await shoot('first', [.05, .5, 1, 1.4, 1.9, 2.3])
    // The level-up scene without playing a whole match first.
    await page.goto(url + '?level=2'); await waitScene('welcome'); await press('play'); await waitScene('level'); await shoot('level', [.35, .58, 1.2, 1.4, 1.55, 1.75])
    await page.goto(url + '?level=3'); await waitScene('welcome'); await press('play'); await waitScene('level'); await shoot('route', [.3, .6, .9, 1.3, 1.55, 1.8, 2.2])
} else if (!process.env.SPEED) {
    await page.goto(url); await waitScene('welcome')
    await page.click('#play'); await say('Play works during the welcome scene', s => s.scene === 'first' && !s.idle)
    await page.waitForTimeout(600); await page.mouse.click(800, 330)
    await say('a click skips and does not throw', s => !s.scene && !s.started && !s.shots && s.t < .01)
    const bot = await page.evaluate(() => { const b = readScene().bots.find(b => b.up), r = document.querySelector('main').getBoundingClientRect(); return [r.x + b.at[0] * r.width, r.y + b.at[1] * r.height] })
    await page.mouse.click(...bot); await say('the next click throws', s => s.started && s.shots === 1)
    await press('home'); await say('back to the welcome screen', s => s.idle && s.scene === 'home' && !s.shots)
    await press('play'); await page.waitForTimeout(500); await page.keyboard.press('a')
    await say('a key skips too', s => !s.scene && !s.started && !s.shots)
    await press('home'); await press('play'); await page.waitForTimeout(700); await press('home')
    await say('home during a scene leaves nothing behind', s => s.idle && s.scene === 'home' && !s.known)
    await page.waitForTimeout(2600); await say('the title stays a title: no match runs behind it', s => s.idle && !s.scene && s.t < .01)
    await press('play'); await page.mouse.dblclick(800, 330); await say('a double click on Play does not skip or throw', s => s.scene === 'first' && !s.shots)
    await page.waitForFunction(() => !readScene().scene); await page.waitForTimeout(700)
    await say('after a full scene the match still waits for the first throw', s => !s.idle && !s.started && s.t < .01)
    await press('again'); await say('an immediate replay is one short move', s => s.scene === 'again' && !s.idle && !s.started)
} else {
    await page.goto(url)
    for (let i = 0; i < 6; i++) { await press('home'); await page.waitForTimeout(2400); await press('play'); await page.waitForTimeout(3000); await press('again'); await page.waitForTimeout(1500) }
    globalThis.kept = await page.evaluate(() => scenes)
    for (const level of [2, 3]) { await page.goto(url + '?level=' + level); await waitScene('welcome'); for (let i = 0; i < 4; i++) { await press('play'); await page.waitForTimeout(5400); await press('home'); await page.waitForTimeout(1700) } globalThis.kept.push(...(await page.evaluate(() => scenes)).map(s => ({...s, kind: s.kind + ' L' + level}))) }
}
const data = process.env.SPEED ? [] : await page.evaluate(() => scenes)
const table = {}
const all = [...(globalThis.kept || []), ...data]
for (const s of all) if (s.end && s.gaps.length > 5) { const k = table[s.kind] ||= {runs: 0, gaps: [], len: []}; k.runs++; k.gaps.push(...s.gaps); k.len.push(s.end - s.start) }
for (const [k, v] of Object.entries(table)) {
    v.gaps.sort((a, b) => a - b); const n = v.gaps.length
    console.log(k, 'runs', v.runs, 'longest', Math.max(...v.len).toFixed(0) + ' ms', 'average', (1000 * n / v.gaps.reduce((a, b) => a + b)).toFixed(1) + ' fps', '99% of frames under', v.gaps[Math.floor(n * .99)].toFixed(1) + ' ms', 'slowest', v.gaps[n - 1].toFixed(1) + ' ms', 'frames over 34 ms', v.gaps.filter(x => x > 34).length, 'of', n)
}
console.log('page errors', errors)
await browser.close()
