// Taps the sound button in a silent browser: on, off, twice fast, off while the file is still loading, and with the file missing.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium} = createRequire(process.env.PLAYWRIGHT + '/')('playwright'), url = process.argv[2]
const b = await chromium.launch({args: ['--mute-audio', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist']})
async function page(route) {
    const p = await b.newPage({viewport: {width: 960, height: 540}}); const errors = []; p.on('pageerror', e => errors.push(e.message))
    await p.addInitScript(() => {
        window.takes = []; window.contexts = []
        const A = window.AudioContext; window.AudioContext = class extends A { constructor() { super(); contexts.push(this) } }
        const s = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (t, from, l) { if (from !== undefined) takes.push([t, from]); return s.call(this, t, from, l) }
        window.sound = () => document.getElementById('sound').click()
        window.now = () => ({state: contexts.at(-1)?.state, pressed: document.getElementById('sound').getAttribute('aria-pressed'), text: document.getElementById('loud').textContent, takes: takes.length})
    })
    if (route) await p.route('**/sounds.flac', route)
    await p.goto(url); await p.waitForSelector('#sound', {state: 'visible'}); return {p, errors}
}
const wait = ms => new Promise(r => setTimeout(r, ms)), until = (p, f, arg = null) => p.waitForFunction(f, arg, {polling: 50, timeout: 20000})
{
    const {p, errors} = await page()
    const t = Date.now(); await p.evaluate(() => sound()); await until(p, () => takes.length === 1)
    console.log('first sound after', Date.now() - t, 'ms'); let s = await p.evaluate(() => now()); console.log('on ', s); assert.equal(s.state, 'running'); assert.equal(s.pressed, 'true')
    await p.evaluate(() => sound()); await wait(300); s = await p.evaluate(() => now()); console.log('off', s); assert.equal(s.state, 'suspended'); assert.equal(s.pressed, 'false')
    await p.click('#play'); await p.addScriptTag({path: 'tools/watch.js'}); await until(p, () => readScene().started && readTrial()[3] > 2) // the scripted player throws
    assert.equal((await p.evaluate(() => now())).takes, 1, 'silent match'); console.log('off: a match plays nothing')
    await p.evaluate(() => sound()); await wait(4000); s = await p.evaluate(() => now()); console.log('on again', s); assert.ok(s.takes > 2)
    await p.evaluate(() => sound()); await wait(200); const n = (await p.evaluate(() => now())).takes, k = await p.evaluate(() => readTrial()[3]); await until(p, k => readTrial()[3] > k + 2, k); assert.equal((await p.evaluate(() => now())).takes, n); console.log('off in the match: nothing more')
    assert.deepEqual(errors, []); await p.close()
}
{
    const {p, errors} = await page(async r => { await wait(1500); await r.continue() })
    await p.evaluate(() => sound()); await wait(300); await p.evaluate(() => sound()); await wait(3000)
    let s = await p.evaluate(() => now()); console.log('off while loading', s); assert.equal(s.takes, 0); assert.equal(s.state, 'suspended')
    await p.evaluate(() => sound()); await wait(500); s = await p.evaluate(() => now()); console.log('then on', s); assert.equal(s.takes, 1); assert.deepEqual(errors, []); await p.close()
}
{
    const {p, errors} = await page(r => r.fulfill({status: 404, body: ''}))
    await p.evaluate(() => sound()); await wait(1500); const s = await p.evaluate(() => now()); console.log('file missing', s); assert.equal(s.pressed, 'false'); assert.deepEqual(errors, []); await p.close()
}
await b.close(); console.log('MUTE OK')
