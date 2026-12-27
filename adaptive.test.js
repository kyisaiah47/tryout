import test from 'node:test'
import assert from 'node:assert/strict'
import {init, learn, hit, knock} from './match.js'
import {sum, HUMAN} from './proof.js'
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
    assert.equal(g.bots[0].hp, 2);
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

const clutch = extra => Object.assign(fresh(), {
    stage: 2,
    claim: true,
    watch: 0,
    spot: 9,
    gear: 'Bounce',
    reads: [{}],
    t: 94,
    pad: 9
}, extra)
test('a tag costs the streak and core, and clean hits earn them back', () => {
    const g = clutch({core: 60, streak: 4, score: 900})
    assert.equal(knock(g, 150, 6), 150);
    assert.deepEqual([g.core, g.streak, g.score], [54, 0, 750])
    for (let i = 0; i < 3; i++) hit(g, g.bots[i], {pad: 11, read: 1})
    assert.deepEqual([g.core, g.streak], [60, 3])
})
test('an expected lane is batted away once, then opens up', () => {
    const g = clutch(), b = g.bots[0]
    g.bots.forEach(b => b.hp = 4)
    hit(g, b, {pad: 9, read: 1});
    assert.deepEqual([b.hp, g.batted, g.hits], [4, 1, 0])
    hit(g, b, {pad: 9, read: 1});
    assert.equal(b.hp, 3)
    hit(g, g.bots[1], {pad: 11, read: 1});
    assert.equal(g.bots[1].hp, 3)
})
test('cover stops a Spotter but not the teammate it calls in', () => {
    for (const [kind, downs] of [['Spotter', 0], ['Captain', 1]]) {
        const g = fresh();
        g.t = 5;
        g.expose = 9;
        g.bots = [{kind, i: 0, hp: 1, x: 6, z: -10, next: 5, dead: 0, evade: 0}];
        tick(g, 1 / 60);
        assert.equal(g.downs, downs)
    }
})
test('over 30 seeds, dodging pays, predictable play is winnable and a planned bluff beats it', () => {
    const wins = (style, options) => sum(style, options).wins
    const left = wins(3), bluff = wins(6)
    assert.ok(left >= 10 && left <= 24, 'stay left ' + left);
    assert.ok(bluff >= left + 5, 'bluff ' + bluff)
    assert.ok(wins(1) >= wins(1, {dodge: false}) + 8)
})
test('robots learn a repeated bait, and staying put then fools them', () => {
    const g = fresh();
    g.t = 89.95;
    const from = id => Object.assign(g, {pad: id, x: pads[id].x, z: pads[id].z}), throws = n => {
        for (let i = 0; i < n; i++) learn(g, 0, -10)
    }
    from(9);
    throws(6);
    tick(g, .06);
    assert.deepEqual([g.watch, g.bluffRead], [0, false])
    from(11);
    throws(3);
    wait(g, 5.5);
    from(9);
    throws(6);
    wait(g, 4.6);
    assert.deepEqual([g.watch, g.bluffRead, g.trapReady], [2, true, true])
    g.bots[0].hp = 4;
    g.spot = -1;
    hit(g, g.bots[0], {pad: 9, read: g.reads.length});
    assert.equal(g.traps, 1)
    wait(g, 5.5);
    assert.deepEqual([g.watch, g.trapReady], [0, false])
})
test('with human-like aim every style can win, dodging pays and one trick is not enough', () => {
    const wins = (style, extra) => sum(style, {...HUMAN, ...extra}).wins
    for (const style of [0, 1, 2]) {
        const n = wins(style);
        assert.ok(n >= 12 && n <= 22, style + ' won ' + n);
        assert.ok(n >= wins(style, {dodge: false}) + 5, 'dodging ' + style)
    }
    const left = wins(3), trick = wins(6), answers = wins(5)
    assert.ok(left < trick && trick + 6 <= answers, [left, trick, answers].join(' '))
})
