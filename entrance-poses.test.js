import test from 'node:test'
import assert from 'node:assert/strict'
import {LENGTH, camera, heroDrop, robotDrop, trick} from './entrance-poses.js'

const home = {k: 0, x: 0, y: 7.4, z: 15.1, lx: 0, ly: 2.7, lz: -1.7}
const standing = {y: 0, squash: 1}
const idle = {throwAge: 99, disc: false, dx: 0, dy: 0, dz: 0, paddle: 0, bat: 0, flash: 0}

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
        check(t => heroDrop(kind, t), end, standing, {y: 23, squash: 4.3})
        for (const i of [0, 1, 2]) {
            for (const stays of [true, false]) {
                check(t => robotDrop(kind, i, t, stays), end, {...standing, show: stays}, {y: 35, squash: 4.2})
            }
        }
    })

    test(kind + ' camera clears the court and scoreboard', () => {
        for (let frame = 0; frame <= end * 60; frame++) {
            const pose = camera(kind, frame / 60)
            assert.ok(pose.k >= 0 && pose.k <= 1)
            if (kind === 'welcome') assert.equal(pose.k, 0)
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

test('landings compress on contact, then robots bounce once and extras sink', () => {
    assert.ok(heroDrop('welcome', 0).y > 8)
    assert.equal(heroDrop('welcome', .9).y, 0)
    assert.ok(heroDrop('welcome', 1).squash < .8)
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
    assert.deepEqual(trick('route', .59), idle)
})
