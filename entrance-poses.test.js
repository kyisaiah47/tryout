import {pads, settings} from './rules.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {LENGTH, GLIDE, REST, TITLE, TITLE_SIGN, LEAVE, blend, jog, leave, vault, BEHIND, camera, robotDrop, trick} from './entrance-poses.js'

const home = {k: 0, x: 0, y: 7.4, z: 15.1, lx: 0, ly: 2.7, lz: -1.7}
const standing = {y: 0, back: 0, squash: 1}
const idle = {throwAge: 99, disc: false, dx: 0, dy: 0, dz: 0, paddle: 0, bat: 0, flash: 0, mark: null, run: null}

// Speeds in units per second. Copy only in tests, since each result is borrowed.
function check(sample, end, rest, speeds) {
    const object = sample(0)
    let previous = {...object}
    for (let frame = 1; frame <= Math.ceil(end * 60); frame++) {
        const current = sample(frame / 60)
        assert.equal(current, object)
        for (const [key, limit] of Object.entries(speeds)) {
            const speed = Math.abs(current[key] - previous[key]) * 60
            assert.ok(speed <= limit + 1e-8, key + ' speed ' + speed + ' at frame ' + frame)
        }
        previous = {...current}
    }
    for (const age of [end, end + .01, 99]) {
        sample(.48)
        assert.deepEqual(sample(age), rest)
    }
}

for (const [kind, end] of Object.entries(LENGTH)) {
    test(kind + ' returns smoothly to play and reuses poses', () => {
        check(t => camera(kind, t), end, home, {k: 2, x: 1, y: 17, z: 12, lx: 1, ly: 7, lz: 16})
        // A replay starts with one robot. The others only come later in the match.
        for (const i of kind === 'again' ? [0] : [0, 1, 2]) {
            for (const stays of [true, false]) {
                check(t => robotDrop(kind, i, t, stays), end, {...standing, show: stays}, {y: 36, back: 1.5, squash: 4.2})
            }
        }
    })

    test(kind + ' camera clears the court and scoreboard', () => {
        for (let frame = 0; frame <= end * 60; frame++) {
            const pose = camera(kind, frame / 60)
            assert.ok(pose.k >= 0 && pose.k <= 1)
            if (kind !== 'level') assert.equal(pose.k, 0)
            for (const weight of [1, pose.k]) {
                const x = weight * pose.x
                const y = home.y + weight * (pose.y - home.y)
                const z = home.z + weight * (pose.z - home.z)
                assert.ok(y > 2)
                assert.ok(Math.abs(x) > 12 || y < 7 || y > 11 || z < -17.5 || z > -16.5)
            }
        }
        assert.ok(camera(kind, end - .001).k < .00001)
    })
}

test('robots compress on contact, then bounce once and extras sink', () => {
    for (const i of [0, 1, 2]) {
        const at = t => robotDrop('first', i, t, false)
        const land = 1 + .25 * i
        assert.equal(at(0).show, false)
        assert.ok(at(land - .1).show && at(land - .1).y > 0)
        assert.equal(at(land).y, 0)
        assert.ok(at(land + .07).squash < .9)
        assert.ok(at(land + .2).y > .3)
        assert.equal(at(land + .34).y, 0)
        assert.ok(at(2.2).y < -4)
        assert.equal(at(2.3).show, false)
    }
})

test('only a first visitor meets the whole team; other matches show just the robots they start with', () => {
    for (const kind of ['demo', 'again']) for (let t = 0; t < LENGTH[kind]; t += 1 / 60) assert.equal(robotDrop(kind, 1, t, false).show, false)
})

test('the title is a view of its own: low, near the player, who stands clear of the sign and the button', () => {
    // Projects a point the way the camera does, 0 to 1 from the top left of a 16:9 picture.
    const half = Math.tan(24 * Math.PI / 180), v = TITLE, pitch = Math.atan2(v.ly - v.y, v.z - v.lz)
    const at = (x, y, z) => {
        const d = (v.z - z) * Math.cos(pitch) + (y - v.y) * Math.sin(pitch), up = (y - v.y) * Math.cos(pitch) - (v.z - z) * Math.sin(pitch)
        return [.5 + (x - v.x) / (d * half * 16 / 9) / 2, .5 - up / (d * half) / 2]
    }
    assert.ok(REST.y - TITLE.y > 4)
    const feet = at(0, 0, 4), head = at(0, 3, 4)
    assert.ok(feet[1] < 1 && feet[1] - head[1] > .35, 'the player is large and whole')
    assert.ok(head[0] > .15 && head[0] < .5)
})

test('every move of the camera runs from pose to pose without a jump, above the roof and in front of the sign', () => {
    for (const [from, to, time] of [[TITLE, REST, GLIDE.first], [REST, TITLE, GLIDE.home], [REST, TITLE, GLIDE.demo]]) {
        const out = {}, last = {...from}
        for (let f = 0; f <= time * 60; f++) {
            blend(out, from, to, f / 60 / time)
            assert.ok(Math.hypot(out.x - last.x, out.y - last.y, out.z - last.z) < .15)
            assert.ok(out.y > 2 && out.z > 8)
            Object.assign(last, out)
        }
        blend(out, from, to, 1)
        for (const key in to) assert.ok(Math.abs(out[key] - to[key]) < 1e-9)
    }
    assert.ok(GLIDE.first < LENGTH.first && GLIDE.home <= LENGTH.home && GLIDE.demo < LENGTH.demo && GLIDE.again < LENGTH.again)
    assert.ok(TITLE_SIGN.y > 9)
})

test('the player runs home from where the last match ended, and old robots are gone before new ones land', () => {
    const from = {x: -6, z: -4}, to = {x: 0, z: 4}
    let last = {...jog(from, to, 0)}
    assert.deepEqual([last.x, last.z], [-6, -4])
    for (let f = 1; f <= 60; f++) { const now = jog(from, to, f / 60); assert.ok(Math.hypot(now.x - last.x, now.z - last.z) < .3); last = {...now} }
    assert.deepEqual([last.x, last.z, last.moving], [0, 4, false])
    assert.equal(jog({x: .2, z: 4}, to, .5).moving, false)
    assert.deepEqual({...leave(0, false)}, {y: 0, back: 0, tuck: 1})
    assert.ok(leave(LEAVE, false).y < -5 && leave(LEAVE, false).back === 1 && leave(LEAVE, true).y < -8)
    for (const kind of ['first', 'demo', 'again']) assert.ok(robotDrop(kind, 0, LEAVE, true).back > .5)
})

test('two equal throws, one hit and one guarded deflection', () => {
    const beat = t => trick('beat', t)
    check(beat, LENGTH.level, idle, {dx: 7, dy: 29, dz: 7, paddle: 5, flash: 38, bat: 30})
    // The clock switches to the idle sentinel only after the arm settles.
    for (let frame = 0; frame < LENGTH.level * 60; frame++) {
        const age = frame / 60
        const elapsed = age < .8 ? age : age - .8
        const clock = beat(age).throwAge
        if (elapsed >= .55) assert.equal(clock, 99)
        else assert.ok(Math.abs(clock - elapsed) < 1e-9)
    }
    for (const time of [.55, 1.35]) {
        const pass = beat(time - .2)
        assert.ok(pass.disc && Math.abs(pass.dx - .5) < 1e-8 && pass.dx === pass.dz)
        assert.ok(beat(time).dz > .999)
    }
    assert.equal(beat(.55).paddle, 0)
    assert.ok(beat(.59).flash > .99)
    assert.equal(beat(.76).flash, 0)
    for (let frame = 75; frame <= 110; frame++) {
        assert.equal(beat(frame / 60).paddle, 1)
        assert.equal(beat(frame / 60).flash, 0)
    }
    assert.ok(beat(1.4).bat > .99)
    const rebound = beat(1.7)
    assert.ok(rebound.disc && rebound.dx > 1.5 && rebound.dz < 1 && rebound.dy > 2)
    // It leaves low and to the outside, so it never crosses the words on the sign.
    for (let frame = 81; frame <= 115; frame++) assert.ok(beat(frame / 60).dy < 3.5)
    assert.equal(beat(2.2).paddle, 0)
    assert.deepEqual(trick('unknown', .59), idle)
})

test('route brakes outside the mark and returns smoothly before the miss', () => {
    const at = t => trick('route', t)
    const rest = {x: 0, z: 4, dx: 0, dz: 0, moving: false, sliding: false}
    assert.equal(LENGTH.level, 2.4)
    assert.deepEqual(at(0).run, rest)
    assert.equal(at(0).mark, null)
    const {from, land, pad} = at(1).mark
    const target = pads[pad]
    assert.ok(from > 0 && land - from > .5 && land + .6 < LENGTH.level)
    assert.equal(at(from - .001).mark, null)
    assert.equal(at(from).mark.pad, pad)
    let prev = rest, nearest = Infinity, skidded = false
    for (let frame = 0; frame < LENGTH.level * 240; frame++) {
        const t = frame / 240
        const {run, mark, ...beat} = at(t)
        assert.deepEqual({...beat, run: null, mark: null}, idle)
        assert.ok(Math.hypot(run.dx, run.dz) <= settings.sprint)
        assert.ok(Math.hypot(run.x - prev.x, run.z - prev.z) * 240 <= settings.sprint)
        assert.ok(Math.hypot(run.dx - prev.dx, run.dz - prev.dz) < .7)
        const distance = Math.hypot(run.x - target.x, run.z - target.z)
        nearest = Math.min(nearest, distance)
        if (run.sliding && t < land) skidded = true
        if (t >= land) assert.ok(distance > 1.9)
        if (mark) assert.equal(mark.done, t < land ? null : 'wrong')
        prev = {...run}
    }
    assert.ok(nearest > 1.9 && nearest < 2.5 && skidded)
    assert.deepEqual(at(land).run, rest)
    assert.equal(at(land).mark.doneAt, land)
    assert.deepEqual(prev, rest)
    assert.deepEqual(at(LENGTH.level), idle)
    at(1)
    assert.deepEqual(trick('beat', 2.39), idle)
})

test('route camera keeps feet and target inside the 48 degree level view', () => {
    const half = Math.tan(24 * Math.PI / 180)
    for (let frame = 0; frame < LENGTH.level * 60; frame++) {
        const t = frame / 60, shot = camera('level', t, 'route')
        const blend = key => home[key] + shot.k * (shot[key] - home[key])
        const y = blend('y'), z = blend('z')
        const pitch = Math.atan2(y - blend('ly'), z - blend('lz'))
        function inside(x, depth) {
            const d = z - depth
            assert.ok(Math.abs(Math.tan(Math.atan2(y, d) - pitch)) < half)
            assert.ok(Math.abs(x) < (d * Math.cos(pitch) + y * Math.sin(pitch)) * half * 16 / 9)
        }
        const {run, mark} = trick('route', t)
        inside(run.x, run.z)
        if (mark) inside(pads[mark.pad].x + 2.6, pads[mark.pad].z + 2.6)
    }
    assert.deepEqual(camera('level', LENGTH.level, 'route'), home)
})

test('robots cross the wall, not the sign: over the parapet, always under the lower edge of the board', () => {
    // From the low title camera and from the match camera. The Spotter is 4.4 high as drawn, the parapet 1.4.
    // The sign and the camera move while the robots land, so there is room to spare.
    for (const cam of [REST, TITLE]) for (let u = 0; u <= 1; u += .01) for (const home of [-9, -10, -12]) {
        const {y, back, tuck} = vault(u), z = home + (BEHIND - home) * back
        if (Math.abs(z + 14) < .3) assert.ok(y > 1, u + ' ' + y)
        const sign = cam === TITLE ? TITLE_SIGN.y - 1.95 * TITLE_SIGN.s : 7.25
        assert.ok((y + .6 + 4.4 * tuck - cam.y) / (cam.z - z) < (sign - cam.y) / (cam.z + 17.2), cam.y + ' ' + u)
    }
    assert.ok(vault(1).y < -5)
})
