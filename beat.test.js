import test from 'node:test'
import assert from 'node:assert/strict'
import {start, fire, tick} from './rules.js'
import {init, hit} from './match.js'
import {paddles} from './beat.js'
import {play, HUMAN} from './proof.js'

function game(level = 2, memory = {gaps: [1, 1, 1, 1]}) {
    const g = start()
    init(g, 1, true, {level, memory})
    for (const b of g.bots) b.dead = 0
    tick(g, .5)
    return g
}

function aim(g, i) {
    const b = g.bots[i]
    fire(g, b.x, b.z)
    return g.discs.at(-1)
}

test('Level 1 ignores remembered timing', () => {
    for (const style of [0, 1, 2]) {
        const memory = {gaps: [.6, .6, .6, .6]}
        assert.deepEqual(play(3, style, HUMAN), play(3, style, {...HUMAN, memory}))
    }
})

test('four steady gaps teach a beat and only shared memory remembers it', () => {
    const memory = {gaps: []}
    const g = game(2, memory)
    for (let i = 0; i < 5; i++) {
        assert.equal(paddles(g).known, false)
        fire(g, 20, -10)
        tick(g, 1)
    }
    assert.equal(paddles(g).at, 1)
    assert.equal(paddles(game(3, memory)).at, 1)
    assert.equal(paddles(game(2, {gaps: []})).known, false)
})

function ready(since = 1) {
    const g = game()
    fire(g, 20, -10)
    tick(g, since)
    return g
}

test('only the clicked guard blocks and holds through flight', () => {
    const g = ready()
    const a = aim(g, 0)
    assert.equal(a.guard, 0)
    assert.equal(a.beat, true)
    tick(g, a.d / 2)
    assert.equal(paddles(g, 0).up, 1)
    tick(g, a.d / 2 + .001)
    assert.equal(g.beats, 1)
    assert.equal(g.hits, 0)
    hit(g, g.bots[1], a)
    assert.equal(g.hits, 1)
})

test('another robot is open during the beat and the guard is open after drop', () => {
    for (const [since, i] of [[1, 1], [1.61, 0]]) {
        const g = ready(since)
        assert.equal(paddles(g).block, i === 1)
        const a = aim(g, i)
        assert.equal(a.beat, false)
        assert.equal(g.guard, i)
        tick(g, a.d + .001)
        assert.equal(g.hits, 1)
    }
})

test('drawing and click agree throughout rise, full window and drop', () => {
    for (const [since, up] of [[.35, 0], [.525, .5], [.7, 1], [1.45, 1], [1.525, .5], [1.6, 0]]) {
        const g = ready(since)
        const p = paddles(g, 0)
        assert.deepEqual(paddles(g), {...p, bot: 0})
        assert.ok(Math.abs(p.up - up) < 1e-9)
        assert.equal(paddles(g, 1).up, 0)
        assert.equal(aim(g, 0).beat, up === 1)
    }
})

test('the Shield can cover a fallen guard before the rise', () => {
    for (const since of [.29, .31, .55, 1]) {
        const g = ready(.01)
        g.bots[0].kind = 'Rusher'
        g.bots[1].kind = 'Shield'
        g.t = g.threwAt + since
        hit(g, g.bots[0], {})
        assert.equal(g.guard, since < .3 ? 1 : -1)
        tick(g, .3)
        assert.equal(g.guard, since < .3 ? 1 : -1)
    }
})

test('a lone robot holds a parry to impact then rests for two beats', () => {
    const g = ready()
    g.bots[1].dead = g.bots[2].dead = Infinity
    const a = aim(g, 0)
    assert.equal(paddles(g).up, 1)
    tick(g, a.d + .001)
    assert.equal(g.guard, -1)
    tick(g, 1)
    fire(g, 20, -10)
    assert.equal(g.guard, -1)
    tick(g, 1)
    assert.equal(aim(g, 0).beat, false)
    assert.equal(g.guard, 0)
})

test('fast beats never block before .25 and stay fully up for .75 seconds', () => {
    const g = game(3, {gaps: [.4, .4, .4, .4]})
    fire(g, 20, -10)
    for (const dt of [.249, .25, .75, 1, 1.001]) {
        g.t = g.threwAt + dt
        assert.equal(paddles(g).block, dt >= .25 && dt <= 1)
    }
})

test('a click off the guard plane or outside its width cannot be parried', () => {
    for (const [dx, dz] of [[0, .02], [2, 0]]) {
        const g = ready()
        const b = g.bots[0]
        fire(g, b.x + dx, b.z + dz)
        assert.equal(g.discs.at(-1).beat, false)
    }
})

test('all guards visibly rest on the beat after a bat', () => {
    const g = ready()
    const a = aim(g, 0)
    tick(g, a.d + .001)
    assert.equal(g.beats, 1)
    for (let i = 0; i < 75; i++) {
        tick(g, 1/60)
        for (const b of g.bots) assert.equal(paddles(g, b.i).up, 0)
    }
})

test('switching targets cannot postpone return fire', () => {
    const g = ready()
    g.stage = 1
    g.bots[0].next = g.t + .1
    const a = aim(g, 1)
    hit(g, g.bots[1], a)
    tick(g, .05)
    assert.equal(g.bots[0].next, 1.6)
    assert.ok(!('switched' in a) && !('pauseUntil' in g))
})
