import assert from 'node:assert/strict'
import {test} from 'node:test'
import {start, pads, move, tick, fire} from './rules.js'

let g = start(), slide = false
for (let i = 0; i < 14; i++) {
    move(g, i)
    for (let k = 0; k < 180; k++) {
        tick(g, 1 / 120);
        slide ||= g.slide
    }
    assert.equal(g.pad, i);
    assert.ok(Math.abs(g.x - pads[i].x) < .001)
}
assert.ok(slide);
g.hold = true;
tick(g, .2);
assert.equal(g.peek, 1);
g.hold = false;
tick(g, .2);
assert.equal(g.peek, 0)
g = start();
fire(g, 0, -10);
tick(g, .01);
assert.equal(g.hits, 0);
for (let i = 0; i < 39; i++) tick(g, .01);
assert.equal(g.hits, 1)
console.log('14 destinations, slide, peek, duck and delayed impact passed')
import {init, guarded, update} from './match.js'

let trial = start()
init(trial, 2)
const phases = new Set()
for (let n = 0; n < 8200; n++) {
    tick(trial, 1 / 60);
    phases.add(trial.stage)
}
assert.deepEqual([...phases], [0, 1, 2])
assert.equal(trial.won, false)
assert.equal(trial.done, true)
let clean = start();
init(clean, 3)
assert.equal(clean.score, 0)
assert.equal(clean.history.length, 0)
for (let [id, name] of [[3, 'Shield'], [4, 'Decoy'], [5, 'Bounce']]) {
    let a = start();
    init(a, 5);
    move(a, id);
    while (a.move) tick(a, 1 / 60)
    assert.equal(a.gear, name)
}
assert.equal(guarded({...clean, t: 5}, {kind: 'Shield', x: 0}), false)
assert.ok(guarded({...clean, hits: 1, t: 5}, {kind: 'Shield', x: 0}))
console.log('Phases, idle loss, new match, lane gadgets and frontal shield passed')

test('gadgets are granted on arrival, interrupted runs grant none, and Decoys copy at run start', () => {
    let g = start();
    init(g, 5)
    g.t = 20;
    g.stage = 1;
    g.claim = true;
    g.claimAt = 0;
    g.hurt = Infinity;
    g.bots.forEach(b => { b.dead = 0; b.next = Infinity })
    move(g, 4)
    assert.equal(g.visits[pads[4].lane], 1)
    assert.equal(g.gear, undefined)
    assert.equal(g.decoy, undefined)
    while (g.move) tick(g, 1 / 60)
    assert.equal(g.gear, 'Decoy')
    assert.equal(g.decoy, undefined)

    let decoy = start();
    init(decoy, 5)
    decoy.gear = 'Decoy'
    move(decoy, 4)
    assert.deepEqual(decoy.decoy, {x: 0, z: 4, t: 0, until: 1.15})
    assert.equal(decoy.visits[pads[4].lane], 1)

    let interrupted = start();
    init(interrupted, 5)
    Object.assign(interrupted, {t: 20, stage: 1, claim: true, claimAt: 0})
    interrupted.bots.forEach(b => { b.dead = 0; b.next = 20 })
    move(interrupted, 3)
    assert.equal(interrupted.gear, undefined)
    tick(interrupted, 1 / 60)
    assert.ok(interrupted.downs > 0)
    assert.equal(interrupted.move, null)
    assert.equal(interrupted.pad, 1)
    assert.equal(interrupted.gear, undefined)
})

test('pre-round discs land before both wave changes, and later throws cannot delay them', () => {
    function checkFlight(deadline) {
        const g = start();
        init(g, 3)
        if (deadline === 90) {
            g.t = 40;
            tick(g, .01)
            assert.equal(g.stage, 1)
        }
        g.t = deadline - .1;
        g.hurt = Infinity;
        g.peek = 1;
        g.bots.forEach(b => { b.dead = 0; b.next = Infinity })
        update(g, 0)
        const target = g.bots[0]
        fire(g, target.x, target.z)
        assert.ok(g.discs[0].t < deadline)
        tick(g, .2)
        assert.equal(g.stage, deadline === 40 ? 0 : 1)
        assert.equal(g.discs.length, 1)
        g.lock = 0
        fire(g, target.x, target.z)
        assert.equal(g.shots, 2)
        assert.equal(g.discs.length, 2)
        const lateThrow = g.discs[1]
        assert.ok(lateThrow.t >= deadline)
        while (g.stage === (deadline === 40 ? 0 : 1)) tick(g, .02)
        assert.equal(g.stage, deadline === 40 ? 1 : 2)
        assert.ok(g.discs.includes(lateThrow))
        while (g.discs.length) tick(g, .02)
        assert.ok(g.hits >= 1)
    }
    checkFlight(40)
    checkFlight(90)
})
