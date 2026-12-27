// node tools/flow.mjs URL: win Level 1, take the level-up, then check that a new player starts clean.
import {createRequire} from 'node:module'
const {chromium} = createRequire((process.env.PLAYWRIGHT || process.cwd() + '/node_modules') + '/')('playwright')
const url = process.argv[2] || 'http://127.0.0.1:8127/'
const browser = await chromium.launch({args: ['--mute-audio', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist']})
const page = await (await browser.newContext({viewport: {width: 640, height: 360}})).newPage(), errors = []
page.on('pageerror', e => errors.push(e.message))
await page.addInitScript(() => {
    let vt = 1000, q = [], id = 0
    performance.now = () => vt
    for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) WebGL2RenderingContext.prototype[k] = () => {}
    window.requestAnimationFrame = f => { q.push(f); return ++id }
    window.__step = n => { for (; n--;) { vt += 1000 / 30; const now = q; q = []; for (const f of now) f(vt) } }
    window.watchOnce = true
})
await page.goto(url)
await page.evaluate(() => { __step(40); document.getElementById('play').click() })
await page.addScriptTag({path: 'tools/watch.js'})
const see = () => page.evaluate(() => { const s = readScene(); return {level: s.level, t: +s.t.toFixed(1), idle: s.idle, done: s.done, known: s.paddles.known, beat: s.paddles.at, won: readTrial()[8], button: document.getElementById('again').textContent, title: s.text} })
const press = id => page.evaluate(id => { __step(30); document.getElementById(id).click(); __step(2) }, id)
for (let game = 1, won = 0; game <= 14 && !won; game++) {
    let s
    do s = await page.evaluate(() => { __step(120); return 0 }) || await see(); while (!s.done)
    won = s.won
    console.log('Level', s.level, won ? 'won' : 'lost', 'button:', s.button)
    await press('again')
}
console.log('after the button', await see())
await press('home'); console.log('new player', await see())
await press('play'); console.log('their first match', await see(), 'errors', errors.length)
await browser.close()
