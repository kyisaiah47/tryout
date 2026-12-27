// Plays scripted matches in a real browser and measures how much robots cover each other as drawn.
// spacing.js only knows where robots stand. This sees arms, shields and the moving camera too.
// Run: node tools/overlap.mjs http://127.0.0.1:PORT/ 6     Needs Playwright (PLAYWRIGHT=its node_modules folder).
import {createRequire} from 'module'
const {chromium} = createRequire((process.env.PLAYWRIGHT || process.cwd() + '/node_modules') + '/')('playwright')
const [url, seeds = '6'] = process.argv.slice(2), step = 1000 / 30
const shim = ([step, seed]) => {
    let rnd = seed * 7919 % 2147483647, vt = 1000, q = [], id = 0
    Math.random = () => (rnd = rnd * 16807 % 2147483647) / 2147483647
    performance.now = () => vt
    // Only positions matter here, so nothing is actually painted.
    for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) WebGL2RenderingContext.prototype[k] = () => {}
    window.requestAnimationFrame = f => { q.push(f); return ++id }
    window.__step = n => { for (; n--;) { vt += step; const now = q; q = []; for (const f of now) f(vt) } }
}
const browser = await chromium.launch({args: ['--mute-audio', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist']})
async function match(seed) {
    const page = await (await browser.newContext({viewport: {width: 640, height: 360}})).newPage()
    await page.addInitScript(shim, [step, seed])
    await page.goto(url)
    await page.evaluate(() => { window.watchOnce = true; __step(40); document.getElementById('play').click() })
    await page.addScriptTag({path: 'tools/watch.js'})
    const rows = []
    for (let i = 0; i < 1000; i++) {
        const r = await page.evaluate(() => { __step(5); const s = readScene(); return {t: s.t, stage: s.stage, done: s.done, shapes: readShapes()} })
        if (r.done) break
        let worst = {cover: 0}
        const up = r.shapes.filter(Boolean)
        for (const [i, a] of up.entries()) for (const b of up.slice(i + 1)) {
            const wide = Math.min(a.box[1], b.box[1]) - Math.max(a.box[0], b.box[0])
            const tall = Math.min(a.box[3], b.box[3]) - Math.max(a.box[2], b.box[2])
            if (wide <= 0 || tall <= 0) continue
            const cover = wide / Math.min(a.box[1] - a.box[0], b.box[1] - b.box[0])
            if (cover > worst.cover) worst = {cover, pair: a.kind + ' and ' + b.kind}
        }
        rows.push({...worst, stage: r.stage, t: r.t, seed})
    }
    await page.context().close()
    return rows
}
const rows = (await Promise.all(Array.from({length: +seeds}, (_, i) => match(i + 1)))).flat()
console.table([0, 1, 2].map(s => {
    const all = rows.filter(r => r.stage === s), w = all.reduce((a, b) => b.cover > a.cover ? b : a, {cover: 0})
    const share = c => (100 * all.filter(r => r.cover > c).length / all.length).toFixed(1) + '%'
    return {round: s + 1, 'time touching': share(0), 'time over a tenth': share(.1), 'worst cover': (100 * w.cover).toFixed(0) + '%', pair: w.pair, seed: w.seed, second: w.t?.toFixed(1)}
}))
await browser.close()
