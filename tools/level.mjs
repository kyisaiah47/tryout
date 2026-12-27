// node tools/level.mjs LEVEL OUTDIR [PORT or full address]: plays one level with the scripted player and saves pictures.
import {createRequire} from 'node:module'
import {readFileSync, mkdirSync} from 'node:fs'
const require = createRequire((process.env.PLAYWRIGHT || process.cwd() + '/node_modules') + '/')
const {chromium} = require('playwright')
const [level = '2', out = '/tmp/level', port = '8127', blind = ''] = process.argv.slice(2)
mkdirSync(out, {recursive: true})
const browser = await chromium.launch({args: ['--mute-audio', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist']})
const page = await browser.newPage({viewport: {width: 1600, height: 900}})
const errors = []
page.on('pageerror', e => errors.push(e.message))
page.on('console', m => m.type() === 'error' && errors.push(m.text()))
const base = port.startsWith('http') ? port : `http://127.0.0.1:${port}/`
await page.goto(level === '1' ? base : `${base}?level=${level}`)
await page.waitForTimeout(2500)
await page.click('#play')
await page.waitForTimeout(900)
await page.screenshot({path: `${out}/start.png`})
await page.evaluate(blind => { window.watchOnce = true; window.watchBlind = blind; window.lines = []; let last = ''; setInterval(() => { const s = readScene(); if (s.text !== last) window.lines.push(s.t.toFixed(1) + ' ' + (last = s.text)) }, 50) }, blind === 'blind')
await page.addScriptTag({content: readFileSync(new URL('./watch.js', import.meta.url), 'utf8')})
let got = 0, hit = 0, broke = 0, rings = 0, wrong = 0
for (let i = 0; i < 1900; i++) {
    const s = await page.evaluate(() => { const s = readScene(); return {up: s.paddles?.up, ring: s.ambush && !s.ambush.done && s.ambush, word: s.word, t: s.t, done: s.done} })
    if (s.up > .95 && got < 4) await page.screenshot({path: `${out}/up${got++}.png`}), await page.waitForTimeout(900)
    if (s.word === 'Too predictable!' && !hit++) await page.screenshot({path: `${out}/blocked.png`})
    if (s.word === 'Off beat!' && !broke++) await page.screenshot({path: `${out}/broken.png`})
    if (s.ring && rings < 4) await page.screenshot({path: `${out}/ring${rings++}.png`})
    if (s.word === 'Fooled them!' && !wrong++) await page.screenshot({path: `${out}/wrong.png`})
    if (s.done || process.env.QUICK && got > 3) break
    await page.waitForTimeout(70)
}
await page.waitForTimeout(1500)
await page.screenshot({path: `${out}/card.png`})
console.log(JSON.stringify(await page.evaluate(() => ({lines: window.lines, end: readScene().t, beats: readScene().beats, offbeat: readScene().offbeat, routes: readScene().routes, trial: readTrial().slice(0, 9), button: document.getElementById('again').textContent})), null, 1), errors)
await browser.close()
