import assert from 'node:assert/strict'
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
import {init, guarded} from './match.js'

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
    assert.equal(a.gear, name)
}
assert.equal(guarded({...clean, t: 5}, {kind: 'Shield', x: 0}), false)
assert.ok(guarded({...clean, hits: 1, t: 5}, {kind: 'Shield', x: 0}))
console.log('Phases, idle loss, new match, lane gadgets and frontal shield passed')
