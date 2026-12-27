import test from 'node:test'
import assert from 'node:assert/strict'
import {init, learn, hit} from './match.js'
import {tick, start, move, pads} from './rules.js'

const fresh = () => {
    let g = start();
    init(g, 7);
    return g
}

function wait(g, seconds) {
    for (let i = 0; i < seconds * 60; i++) tick(g, 1 / 60)
}

test('a telegraphed flank reaches a ducked player', () => {
    let g = fresh();
    wait(g, 4.5);
    assert.ok(g.warning);
    assert.equal(g.breaks, 0)
    wait(g, 1.6);
    assert.equal(g.breaks, 1);
    assert.ok(g.downs)
})
test('moving during warning preserves cover', () => {
    let g = fresh();
    wait(g, 4.5);
    move(g, 3);
    wait(g, 2)
    assert.equal(g.escapes, 1);
    assert.equal(g.breaks, 0)
})
test('Clutch relearns lane and aim and rewards a feint only once', () => {
    let g = fresh();
    g.t = 89.95;
    g.pad = 9;
    g.x = pads[9].x
    for (let i = 0; i < 6; i++) learn(g, 0, -10)
    tick(g, .06);
    assert.equal(g.watch, 0);
    assert.equal(g.bots[0].hp, 4)
    g.pad = 11;
    g.x = pads[11].x
    for (let i = 0; i < 5; i++) learn(g, g.bots[0].x + .35, g.bots[0].z)
    wait(g, 10.1);
    assert.equal(g.watch, 2);
    assert.ok(Math.abs(g.mean - .35) < .01)
    g.pad = 9;
    hit(g, g.bots[0], {});
    hit(g, g.bots[0], {});
    assert.equal(g.traps, 1)
})
test('a quiet interval cannot bank a bait bonus', () => {
    let g = fresh();
    g.t = 89.99;
    g.history = [0, 0, 0];
    tick(g, .02)
    assert.equal(g.trapReady, true);
    wait(g, 10.1);
    assert.equal(g.trapReady, false)
})
test('practice also forces a move by six seconds', () => {
    let g = start();
    wait(g, 4.5);
    assert.ok(g.warning);
    wait(g, 1.6);
    assert.equal(g.breaks, 1);
    assert.ok(g.downs)
})
test('a rusher enters the middle and impact starts a reaction', () => {
    let g = fresh();
    init(g, 3);
    wait(g, 2.95)
    const bot = g.bots.find(b => b.kind === 'Rusher')
    assert.ok(bot.z > -6);
    hit(g, bot, {});
    assert.equal(bot.impact, g.t)
})
test('switching after release or crossing a read cannot steal a bait bonus', () => {
    const g = fresh();
    Object.assign(g, {stage: 2, watch: 0, spot: 9, gear: 'Bounce', pad: 11, trapReady: true, reads: [{}], t: 94})
    hit(g, g.bots[0], {pad: 9, read: 1})
    hit(g, g.bots[0], {pad: 11, read: 0})
    assert.equal(g.traps, 0)
    hit(g, g.bots[0], {pad: 11, read: 1})
    assert.equal(g.traps, 1)
})
