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
