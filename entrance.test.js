import test from 'node:test'
import assert from 'node:assert/strict'
import {makeEntrance, sceneFor, DOUBLE} from './entrance.js'
import {LENGTH} from './entrance-poses.js'

const run = (e, seconds) => { let ends = 0; for (let t = 0; t < seconds; t += 1 / 60) ends += e.step(1 / 60); return ends }

test('scenes stay short', () => {
    assert(LENGTH.welcome <= 2.2 && LENGTH.first < 3 && LENGTH.level < 3)
})
test('a scene ends once, by itself', () => {
    const e = makeEntrance()
    e.begin('first')
    assert(e.holds)
    assert.equal(run(e, 5), 1)
    assert(!e.holds)
})
test('a press skips a scene and is used up by it; the next press belongs to the match', () => {
    const e = makeEntrance()
    for (const kind of ['first', 'level']) {
        e.begin(kind)
        run(e, .5)
        assert.equal(e.press(), true)
        assert(!e.holds)
        assert.equal(e.press(), false)
    }
})
test('a double click on Play neither skips nor throws', () => {
    const e = makeEntrance()
    e.begin('first')
    run(e, DOUBLE / 2)
    assert.equal(e.press(), true)
    assert(e.holds)
})
test('the welcome scene never takes a press, so Play works at once', () => {
    const e = makeEntrance()
    e.begin('welcome')
    assert.equal(e.press(), false)
})
test('a new scene, or none, replaces a half-played one', () => {
    const e = makeEntrance()
    e.begin('first')
    run(e, 1)
    e.begin(sceneFor({attract: true}))
    assert.deepEqual([e.kind, e.age], ['welcome', 0])
    e.begin(sceneFor({replay: true}))
    assert.deepEqual([e.kind, e.holds, e.age], ['', false, 0])
})
test('a new player gets the swoop, a replay nothing, a new level its trick', () => {
    assert.equal(sceneFor({}), 'first')
    assert.equal(sceneFor({replay: true}), '')
    assert.equal(sceneFor({replay: true, levelUp: true}), 'level')
})
test('reduced motion makes them shorter', () => {
    const a = makeEntrance(true), b = makeEntrance()
    for (const kind of ['welcome', 'first', 'level']) { a.begin(kind); b.begin(kind); assert(a.length < b.length) }
})
