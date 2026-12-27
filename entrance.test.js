import test from 'node:test'
import assert from 'node:assert/strict'
import {makeEntrance, sceneFor, DOUBLE, QUIET} from './entrance.js'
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
test('scenes behind the buttons never take a press, so Play works at once', () => {
    const e = makeEntrance()
    for (const kind of ['welcome', 'home', 'demo']) {
        e.begin(kind)
        run(e, .5)
        assert.equal(e.press(), false)
        assert(e.holds)
    }
})
test('scenes follow each other and end once; one press skips all that is left', () => {
    const e = makeEntrance()
    e.begin(sceneFor({levelUp: true}))
    run(e, LENGTH.first + .1)
    assert.equal(e.kind, 'level')
    assert.equal(run(e, 5), 1)
    e.begin(sceneFor({replay: true, levelUp: true}))
    run(e, .5)
    assert.equal(e.press(), true)
    assert.deepEqual([e.kind, e.holds, e.press()], ['', false, false])
})
test('new scenes, or none, replace half-played ones', () => {
    const e = makeEntrance()
    e.begin(sceneFor({levelUp: true}))
    run(e, 1)
    e.begin(sceneFor({attract: true}))
    assert.deepEqual([e.kind, e.age], ['home', 0])
    run(e, 5)
    assert(!e.holds)
    e.begin('')
    assert.deepEqual([e.kind, e.holds, e.age], ['', false, 0])
})
test('every way in has its own scenes', () => {
    assert.deepEqual(sceneFor({attract: true}), ['home'])
    assert.deepEqual(sceneFor({demo: true}), ['demo'])
    assert.deepEqual(sceneFor({}), ['first'])
    assert.deepEqual(sceneFor({levelUp: true}), ['first', 'level'])
    assert.deepEqual(sceneFor({replay: true}), ['again'])
    assert.deepEqual(sceneFor({replay: true, levelUp: true}), ['again', 'level'])
})
test('the demo waits for a quiet half minute', () => assert.equal(QUIET, 30000))
test('reduced motion makes them shorter', () => {
    const a = makeEntrance(true), b = makeEntrance()
    for (const kind of Object.keys(LENGTH)) { a.begin(kind); b.begin(kind); assert(a.length > 0 && a.length < b.length) }
})
