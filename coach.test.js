import {test} from 'node:test'
import assert from 'node:assert/strict'
import {start, move, fire, tick, pads} from './rules.js'
import {init, guarded} from './match.js'
import {coach, escape, feint} from './coach.js'

const plain = s => s.replace(/<[^>]+>/g, '')

function match(seed, throws = true) {
    const g = start(), lines = []
    init(g, seed)
    let shot = .5, run = 3, last
    while (!g.done) {
        const line = coach(g)
        if (line.id !== last?.id) {
            if (last) last.shown = g.t - last.at;
            lines.push(last = {id: line.id, urgent: !!line.urgent, text: plain(line.text), at: g.t})
        }
        g.event = ''
        if (g.t > run) {
            const id = escape(g)
            move(g, line.id === 'core' ? 10 : !g.claim && id > 8 ? g.pad === 4 ? 7 : 4 : id);
            run = g.t + 3.4
        }
        if (g.t > shot && throws) {
            const b = g.bots.find(b => b.dead <= g.t && !guarded(g, b))
            if (b) fire(g, b.x, b.z)
            shot = g.t + 1.1
        }
        tick(g, 1 / 60)
    }
    return {g, lines}
}

test('lessons arrive in order: throw, goal, dodge, core, peek', () => {
    const {lines} = match(4), ids = lines.map(l => l.id)
    const order = ['throw', 'goal', 'dodge', 'core', 'peek'].map(id => ids.indexOf(id))
    assert.ok(order[0] === 0 && order.every((v, i) => v >= 0 && (!i || v > order[i - 1])), ids.join(' '))
})
test('every instruction is short and stays long enough to read', () => {
    for (let seed = 1; seed <= 30; seed++) for (const l of match(seed).lines) {
        assert.ok(l.text.split(' ').length <= 9, l.text)
        assert.ok(l.text.length <= 48, l.text)
        // Danger may interrupt. Ordinary lines may not replace each other early.
        if (l.urgent && l.shown !== undefined) assert.ok(l.shown > .78, l.id + ' ' + l.shown)
    }
})
test('an idle visitor keeps seeing the first lesson or a danger call', () => {
    const {lines} = match(2, false)
    assert.ok(lines.filter(l => l.at < 3).every(l => ['throw', 'move'].includes(l.id)))
})
test('suggested cover is real and a feint leaves the watched lane', () => {
    const g = start();
    init(g, 3)
    for (let i = 0; i < pads.length; i++) {
        Object.assign(g, {pad: i, x: pads[i].x, z: pads[i].z, watch: pads[i].lane})
        assert.notEqual(escape(g), i);
        assert.notEqual(pads[feint(g)].lane, g.watch)
    }
})
