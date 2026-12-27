// node tools/second.mjs URL OUT: what the second screen shows from the title to a match, back, and in a demo. Real time, needs ImageMagick.
import {createRequire} from 'node:module'
import {mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const {chromium} = createRequire((process.env.PLAYWRIGHT || process.cwd() + '/node_modules') + '/')('playwright')
const [url = 'http://127.0.0.1:8127/', out = '/tmp/second'] = process.argv.slice(2)
mkdirSync(out, {recursive: true})
const browser = await chromium.launch({args: ['--mute-audio', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist']}), errors = []
const context = await browser.newContext({viewport: {width: 960, height: 540}})
const main = await context.newPage(); await main.goto(url)
const wall = await context.newPage(); await wall.goto(url + '?board')
for (const p of [main, wall]) p.on('pageerror', e => errors.push(e.message))
const press = id => main.evaluate(id => document.getElementById(id).click(), id)
const say = (name, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, more); if (!ok) process.exitCode = 1 }
const see = () => wall.evaluate(() => { const s = readScene(); return {title: s.title, demo: s.demo, text: s.text, robots: s.shown.filter(b => b.show).length} })
async function strip(name, seconds) {
    const files = [], end = Date.now() + seconds * 1000
    while (Date.now() < end) { const f = `${out}/${name}-${String(files.length).padStart(2, '0')}.jpg`; files.push(f); await wall.screenshot({path: f, type: 'jpeg', quality: 80}); await wall.waitForTimeout(120) }
    execFileSync('montage', [...files, '-tile', '6x', '-geometry', '320x180+2+2', `${out}/${name}.png`])
}
await wall.waitForTimeout(3500); let s = await see(); say('it shows the title while the title is up', s.title && !s.robots, JSON.stringify(s))
let film = strip('play', 5); await wall.waitForTimeout(300); await press('play'); await film; s = await see(); say('it follows the match before the first throw', !s.title && s.robots > 0, JSON.stringify(s))
film = strip('home', 3); await wall.waitForTimeout(300); await press('home'); await film; s = await see(); say('back to the title with it', s.title && !s.robots, JSON.stringify(s))
await wall.waitForTimeout(26000); film = strip('demo', 6); await film; s = await see(); say('it marks the demo as a demo', s.demo && !s.title, JSON.stringify(s))
say('no page errors', !errors.length, errors.join(' | '))
await browser.close()
