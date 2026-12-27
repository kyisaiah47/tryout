// Plays one scripted match with every outside request blocked and the scoreboard open beside it.
// Serve dist on this computer first, then: PLAYWRIGHT=/path/to/node_modules/ node tools/offline.mjs http://localhost:8768/
import {createRequire} from 'node:module'
const {chromium} = createRequire(process.env.PLAYWRIGHT || import.meta.url)('playwright')
const url = process.argv[2] || 'http://localhost:8768/', local = ['localhost', '127.0.0.1']
const browser = await chromium.launch({args: ['--mute-audio', '--use-angle=metal', '--enable-gpu']})
const context = await browser.newContext({viewport: {width: 1600, height: 900}})
let requests = 0, outside = 0, errors = 0, bytes = 0
await context.route('**', r => {
    requests++
    if (local.includes(new URL(r.request().url()).hostname)) return r.continue()
    outside++
    return r.abort()
})
const page = await context.newPage(), began = Date.now()
page.on('pageerror', () => errors++)
page.on('response', async r => bytes += (await r.body().catch(() => '')).length)
await page.goto(url)
await page.waitForSelector('#play', {state: 'visible'})
const ready = Date.now() - began
const board = await context.newPage()
await board.goto(url + '?board')
await page.bringToFront()
await page.click('#play')
await page.waitForTimeout(300)
await page.evaluate(() => window.watchOnce = true)
await page.addScriptTag({path: 'tools/watch.js'})
await page.waitForFunction(() => readScene().done, null, {timeout: 150000})
const ended = Date.now(), trial = await page.evaluate(() => readTrial())
await page.waitForSelector('#play', {state: 'visible', timeout: 40000})
const back = (Date.now() - ended) / 1000
console.log(`ready to play        ${ready} ms
match length         ${trial[0].toFixed(1)} s
back to start alone  ${back.toFixed(1)} s after the end
one full turn        ${(trial[0] + back).toFixed(0)} s, about ${Math.floor(3600 / (trial[0] + back))} players an hour
requests             ${requests}, outside this computer ${outside}
downloaded           ${bytes} bytes
page errors          ${errors}`)
await browser.close()
