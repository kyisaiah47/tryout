import test from 'node:test'
import assert from 'node:assert/strict'
import {makeSounds, cues} from './sounds.js'
import {LENGTH, heroDrop, robotDrop, trick} from './entrance-poses.js'
import {makeEntrance} from './entrance.js'

function param() {
    const events = []
    return {
        events,
        setValueAtTime: (v, t) => events.push([v, t]),
        linearRampToValueAtTime: (v, t) => events.push([v, t]),
        exponentialRampToValueAtTime(v, t) {
            assert.ok(v > 0 && events.at(-1)[0] > 0)
            events.push([v, t])
        }
    }
}

function context() {
    const sources = []
    function node() {
        return {
            connect(out) { this.out = out },
            disconnect() { this.out = null }
        }
    }
    function source() {
        const src = {...node(), start(t) { this.begin = t }, stop(t) { this.end = t }}
        sources.push(src)
        return src
    }
    return {
        sources, currentTime: 7, destination: {}, sampleRate: 48000,
        createBuffer: (_, n) => {
            const data = new Float32Array(n)
            return {duration: n / 48000, getChannelData: () => data}
        },
        createGain: () => ({...node(), gain: param()}),
        createBufferSource: source,
        createOscillator() {
            const src = source()
            src.frequency = param()
            return src
        }
    }
}

test('short, tapered sounds with a combined peak near the booth tone', () => {
    for (const name of ['land', 'robot', 'flip', 'level', 'hit', 'bat', 'mark', 'miss']) {
        const ctx = context()
        makeSounds(ctx).play(name, .25)
        assert.equal(ctx.sources[0].begin, 7.25)
        const envelopes = ctx.sources.map(src => {
            const e = src.out.gain.events
            assert.equal(src.out.out.out, ctx.destination)
            assert.deepEqual(e[0], [0, src.begin])
            assert.deepEqual(e.at(-1), [0, src.end])
            assert.ok(src.end - 7.25 < (name === 'level' ? .7 : .8))
            if (src.buffer) {
                assert.ok(src.buffer.duration >= src.end - src.begin)
                assert.ok(src.buffer.getChannelData(0).some(x => x !== 0))
            }
            for (let j = 1; j < e.length; j++) assert.ok(e[j][1] > e[j - 1][1])
            return e
        })
        // Sum absolute amplitudes even if every layer happens to be in phase.
        let peak = 0
        for (let k = 0; k < 800; k++) {
            const t = 7.25 + k / 1000
            let total = 0
            for (const [[, start], [amp, attack], [low, tail], [, end]] of envelopes) {
                if (t < start || t >= end) continue
                if (t < attack) total += amp * (t - start) / (attack - start)
                else if (t < tail) total += amp * (low / amp) ** ((t - attack) / (tail - attack))
                else total += low
            }
            peak = Math.max(peak, total)
        }
        assert.ok(peak > .06 && peak <= .076, name + ' peak ' + peak)
    }
})

test('skip gates active and queued sounds together and leaves replay alone', () => {
    const ctx = context(), out = {}, sounds = makeSounds(ctx, out)
    const pitch = []
    for (let i = 0; i < 3; i++) {
        const first = ctx.sources.length
        sounds.play('robot', i * .25, i)
        pitch.push(ctx.sources[first].frequency.events[0][0])
    }
    assert.equal(new Set(pitch).size, 3)
    ctx.currentTime += .025
    sounds.stop()
    sounds.stop()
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
    check('welcome', '', [['land', contact(t => !heroDrop('welcome', t).y, LENGTH.welcome)]])
    check('first', '', [...[0, 1, 2].map(i => ['robot',
        contact(t => !robotDrop('first', i, t, true).y, LENGTH.first), i]), ['flip', 1.6]])
    check('again', '', [['robot', contact(t => !robotDrop('again', 0, t, true).y, LENGTH.again)]])
    check('home', '', [])
    check('demo', '', [])
    check('level', 'beat', [['level', 0], ['hit', contact(t => trick('beat', t).flash, LENGTH.level)],
        ['bat', contact(t => trick('beat', t).bat, LENGTH.level)]])
    check('level', 'route', [['level', 0], ['mark', contact(t => trick('route', t).mark, LENGTH.level)],
        ['miss', contact(t => trick('route', t).mark?.done === 'wrong', LENGTH.level)]])
})
