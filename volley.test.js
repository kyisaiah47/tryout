import {test} from 'node:test'
import assert from 'node:assert/strict'
import {start, move, fire, tick, pads} from './rules.js'
import {init, guarded, VOLLEY} from './match.js'
import {coach} from './coach.js'

/** Plays the opening until the eye appears, then does what `react` says. */
function opening(seed, react) {
    const g = start(), seen = []
    init(g, seed)
    g.lesson = true
    let shot = 1, ran = false
    while (g.t < 24 && !(g.volley?.done && g.t > g.volley.doneAt + 1)) {
        const line = coach(g)
        if (seen.at(-1) !== line.id) seen.push(line.id)
        if (line.id === 'dodge' && g.t > 2 && !ran) {
            ran = true;
            move(g, line.pad)
        }
        if (g.volley && !g.volley.done) react(g, line)
        const b = g.bots.find(b => b.dead <= g.t && !guarded(g, b))
        if (b && g.t > shot && !g.move) {
            fire(g, b.x, b.z);
            shot = g.t + 1.1
        }
        g.event = ''
        tick(g, 1 / 60)
    }
    return {g, seen}
}

test('staying in the lane with the eye gets you hit', () => {
    let n = 0
    for (let seed = 1; seed <= 30; seed++) {
        const {g, seen} = opening(seed, () => {})
        if (!g.volley) continue
        n++
        assert.equal(g.volley.done, 'hit')
        assert.equal(g.downs, 2)
        assert.ok(seen.includes('ouch-eye'))
        assert.ok(!seen.includes('slipped'))
    }
    assert.ok(n >= 27, n + ' of 30 saw the eye')
})
test('leaving makes every robot hit an empty lane', () => {
    let n = 0
    for (let seed = 1; seed <= 30; seed++) {
        const {g, seen} = opening(seed, (g, line) => g.t > g.volley.from + 1.5 && line.pad >= 0 && move(g, line.pad))
        if (!g.volley) continue
        n++
        assert.equal(g.volley.done, 'fooled')
        assert.equal(g.downs, 0)
        assert.ok(g.volley.landed - g.volley.left <= VOLLEY.slip + .05, 'they fire right after you leave')
        assert.notEqual(pads[g.pad].lane, g.volley.lane)
        assert.ok(seen.includes('slipped'))
    }
    assert.ok(n >= 27, n + ' of 30')
})
test('moving inside the lane does not help', () => {
    for (let seed = 1; seed <= 10; seed++) {
        const {g} = opening(seed, g => {
            const near = pads.findIndex((p, i) => i !== g.pad && p.lane === g.volley.lane)
            if (g.t > g.volley.from + 1 && !g.volley.shuffled) {
                g.volley.shuffled = true;
                move(g, near)
            }
        })
        if (g.volley) assert.equal(g.volley.done, 'hit')
    }
})
test('nobody else throws until the eye lesson is over, and no gadget appears before it', () => {
    for (let seed = 1; seed <= 30; seed++) {
        const {g} = opening(seed, (g, line) => {
            assert.equal(g.gear, undefined)
            assert.ok(g.bots.every(b => b.dead > g.t || b.next > g.t))
            if (g.t > g.volley.from + 1.5 && line.pad >= 0) move(g, line.pad)
        })
        assert.equal(g.downs, 0)
    }
})
