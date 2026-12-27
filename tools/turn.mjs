// node tools/turn.mjs URL OUT: "one level per turn", the L key, and the second screen's level list, with pictures.
import {createRequire} from 'node:module'
import {mkdirSync} from 'node:fs'
const {chromium} = createRequire((process.env.PLAYWRIGHT || process.cwd() + '/node_modules') + '/')('playwright')
const [url = 'http://127.0.0.1:8127/', out = '/tmp/turn'] = process.argv.slice(2)
mkdirSync(out, {recursive: true})
const browser = await chromium.launch({args: ['--mute-audio', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist']})
const context = await browser.newContext({viewport: {width: 1280, height: 720}}), errors = []
const fast = () => {
    let vt = 1000, q = [], id = 0, blind = false
    performance.now = () => vt
    for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
        const real = WebGL2RenderingContext.prototype[k]
        WebGL2RenderingContext.prototype[k] = function (...a) { if (!blind) real.apply(this, a) }
    }
    window.requestAnimationFrame = f => { q.push(f); return ++id }
    window.__step = (n, hide) => { blind = hide; for (; n--;) { vt += 1000 / 30; const now = q; q = []; for (const f of now) f(vt) } blind = false }
    window.watchOnce = true
}
const say = (name, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, more); if (!ok) process.exitCode = 1 }
const page = await context.newPage(); page.on('pageerror', e => errors.push(e.message))
await page.addInitScript(fast)
const step = (n, hide = true) => page.evaluate(([n, h]) => __step(n, h), [n, hide])
const see = () => page.evaluate(() => ({...readScene(), won: readTrial()[8], again: document.getElementById('again').textContent, home: getComputedStyle(document.getElementById('home')).visibility + getComputedStyle(document.getElementById('home')).display + document.getElementById('home').hidden}))
const click = async id => { await step(30); await page.evaluate(id => document.getElementById(id).click(), id); await step(4) }
async function win(level) {
    for (let i = 0; i < 12; i++) {
        let s
        do { await step(90); s = await see() } while (!s.done)
        if (s.won) return s
        await click('again')
    }
    throw new Error('no win on level ' + level)
}
await page.goto(url); await step(90)
say('off by default', !(await see()).single)
await page.keyboard.press('l'); await step(20, false); await page.waitForTimeout(600); await page.screenshot({path: out + '/staff.png'})
say('L switches it on', (await see()).single)
await page.reload(); await step(90); say('remembered after a reload', (await see()).single)
await page.goto(url + '?turn=all'); await step(90); say('?turn=all switches it off', !(await see()).single)
await page.goto(url + '?turn=one'); await step(90); say('?turn=one switches it on', (await see()).single)
await page.addScriptTag({path: 'tools/watch.js'})
await click('play'); let s = await win(1); await step(100, false); await page.waitForTimeout(600); await page.screenshot({path: out + '/card-one.png'})
say('a win ends the turn', /^New ?player$/.test(s.again), JSON.stringify([s.again, s.home]))
await click('again'); s = await see(); say('New player starts over', s.idle && s.level === 1 && !s.paddles.known && s.single)
// Now several levels, and what the second screen lists.
await page.goto(url + '?turn=all'); await step(90); await page.addScriptTag({path: 'tools/watch.js'})
await click('play')
for (let level = 1; level <= 3; level++) {
    s = await win(level); say(`level ${level} won`, s.level === level, s.again)
    if (level < 3) { await click('again'); await step(120) }
}
await step(100, false); await page.waitForTimeout(600); await page.screenshot({path: out + '/card-three.png'})
const board = await context.newPage(); board.on('pageerror', e => errors.push(e.message))
await board.goto(url + '?board'); await board.waitForTimeout(2500); await board.screenshot({path: out + '/board.png'})
say('no page errors', !errors.length, errors.join(' | '))
await browser.close()
