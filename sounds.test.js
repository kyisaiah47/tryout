import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync, readdirSync} from 'node:fs'
import {makeSounds, cues} from './sounds.js'
import {BANK} from './bank.js'
import {LENGTH, robotDrop, trick} from './entrance-poses.js'
import {makeEntrance} from './entrance.js'

function context() {
    const sources = [], node = () => ({connect(out) { this.out = out }, disconnect() { this.out = null }})
    return {
        sources, currentTime: 7, destination: {},
        createGain: () => ({...node(), gain: {
            events: [], value: 1,
            setValueAtTime(v, t) { this.events.push([v, t]) },
            linearRampToValueAtTime(v, t) { this.events.push([v, t]) }
        }}),
        createBufferSource() {
            const src = {...node(), playbackRate: {value: 1}, stop(t) { this.end = t },
                start(t, from, length) { Object.assign(this, {begin: t, from, length}) }}
            sources.push(src)
            return src
        }
    }
}

test('every sound is a recording: nothing in the game makes a tone or noise', () => {
    const files = readdirSync('.').filter(f => f.endsWith('.js') && !f.endsWith('.test.js'))
    for (const f of files) assert.doesNotMatch(readFileSync(f, 'utf8'), /createOscillator|createBuffer\(|OscillatorNode|createPeriodicWave/, f)
})

test('every name the game plays is in the recording, and every recording is used', () => {
    const code = readFileSync('main.js', 'utf8') + readFileSync('sounds.js', 'utf8')
    const used = new Set([...code.matchAll(/\bsound\(([^)]*)\)/g)].flatMap(m => [...m[1].matchAll(/'(\w+)'/g)].map(x => x[1])))
    for (const [, name] of code.matchAll(/cue\([^,()]+(?:\([^)]*\))?[^,]*, '(\w+)'/g)) used.add(name)
    for (const name of ['bat', 'miss', 'mark']) used.add(name)
    assert.deepEqual([...used].sort(), Object.keys(BANK).sort())
})

test('takes lie inside the file, do not overlap and stay quiet', () => {
    const head = readFileSync('sounds.flac').subarray(8, 42)
    const rate = head[10] << 12 | head[11] << 4 | head[12] >> 4, samples = (head[13] & 15) * 2 ** 32 + head.readUInt32BE(14)
    let end = 0
    for (const {takes, gain} of Object.values(BANK)) {
        // The tape never goes above .7, so with this no single sound can peak above -6 dBFS.
        assert.ok(gain > 0 && gain * .7 <= .5)
        for (const [from, length] of takes) {
            assert.ok(from >= end && length > .1 && length < 1.7)
            end = from + length
        }
    }
    assert.ok(end < samples / rate)
    assert.ok(readFileSync('sounds.flac').length < 500000)
    for (const often of ['step', 'throw', 'windup', 'hit', 'hurt', 'volley', 'land']) assert.ok(BANK[often].takes.length > 1, often)
})

test('takes go round in turn, at the right moment and loudness', () => {
    const ctx = context(), sounds = makeSounds(ctx, ctx.destination, 'tape')
    for (let i = 0; i < 12; i++) sounds.now('step')
    ctx.sources.forEach((src, i) => {
        assert.equal(src.buffer, 'tape')
        assert.equal(src.begin, 7)
        assert.equal(src.out.gain.value, BANK.step.gain)
        assert.equal(src.out.out, ctx.destination)
        assert.deepEqual([src.from, src.length], BANK.step.takes[i % 4])
        assert.ok(Math.abs(src.playbackRate.value - 1) < .031)
        if (i) assert.notEqual(src.from, ctx.sources[i - 1].from)
    })
})

test('skip gates active and queued sounds together and leaves the match and replay alone', () => {
    const ctx = context(), out = {}, sounds = makeSounds(ctx, out, 'tape')
    for (let i = 0; i < 3; i++) sounds.play('land', i * .25, i)
    assert.deepEqual(ctx.sources.map(s => s.begin), [7, 7.25, 7.5])
    assert.equal(new Set(ctx.sources.map(s => s.playbackRate.value)).size, 3)
    sounds.now('throw')
    const [match] = ctx.sources.splice(3)
    ctx.currentTime += .025
    sounds.stop()
    sounds.stop()
    assert.equal(match.end, undefined)
    const gate = ctx.sources[0].out.out
    assert.equal(gate.out, out)
    assert.deepEqual(gate.gain.events[0], [1, ctx.currentTime])
    const [gain, end] = gate.gain.events.at(-1)
    assert.equal(gain, 0)
    assert.ok(end > ctx.currentTime && end <= ctx.currentTime + .03)
    for (const src of ctx.sources) {
        assert.equal(src.out.out, gate)
        assert.equal(src.end, end)
    }
    const old = ctx.sources.slice()
    sounds.play('land')
    for (const src of old) src.onended()
    assert.equal(gate.out, null)
    assert.equal(ctx.sources.at(-1).out.out.out, out)
})

test('cues follow contact frames, sign change and scene lengths', () => {
    function contact(sample, end) {
        for (let k = 0; k < end * 1000; k++) if (sample(k / 1000)) return k / 1000
        assert.fail('no contact')
    }
    function check(kind, name, expected) {
        const list = cues(kind, name, false)
        assert.equal(list.length, expected.length)
        list.forEach(({at, sound, i}, index) => {
            const [event, time, id = 0] = expected[index]
            assert.equal(sound, event)
            assert.equal(i, id)
            assert.ok(at >= 0 && at < LENGTH[kind] && Math.abs(time - at) <= .05)
        })
        const scene = makeEntrance(true)
        scene.begin(kind)
        const still = cues(kind, name, true)
        assert.deepEqual(still, kind === 'level' ? [{at: 0, sound: 'level', i: 0}] : [])
        assert.ok(still.every(c => c.at < scene.length))
    }
    check('welcome', '', [])
    check('first', '', [...[0, 1, 2].map(i => ['land',
        contact(t => !robotDrop('first', i, t, true).y, LENGTH.first), i]), ['flip', 1.6]])
    check('again', '', [['land', contact(t => !robotDrop('again', 0, t, true).y, LENGTH.again)]])
    check('home', '', [])
    check('demo', '', [])
    check('level', 'beat', [['level', 0], ['hit', contact(t => trick('beat', t).flash, LENGTH.level)],
        ['bat', contact(t => trick('beat', t).bat, LENGTH.level)]])
    check('level', 'route', [['level', 0], ['mark', contact(t => trick('route', t).mark, LENGTH.level)],
        ['miss', contact(t => trick('route', t).mark?.done === 'wrong', LENGTH.level)]])
})
