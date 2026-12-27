import {test} from 'node:test'
import assert from 'node:assert/strict'
import {start, move, fire, tick, pads} from './rules.js'
import {init, guarded, lesson} from './match.js'
import {coach, escape, feint, safe, READ} from './coach.js'
import {makeHud} from './hud.js'

const plain = s => s.replace(/<[^>]+>/g, '')

function match(seed, throws = true) {
    const g = start(), lines = []
    init(g, seed)
    let shot = .5, run = 3, last
    while (!g.done) {
        const line = coach(g)
        if (line.text !== (last?.html || '')) {
            if (last) last.shown = g.t - last.at;
            last = line.text ? {id: line.id, urgent: !!line.urgent, html: line.text, text: plain(line.text), at: g.t} : null
            if (last) lines.push(last)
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

test('lessons arrive in order: throw, dodge, core, peek', () => {
    const {lines} = match(4), ids = lines.map(l => l.id)
    const order = ['throw', 'dodge', 'core', 'peek'].map(id => ids.indexOf(id))
    assert.ok(order[0] === 0 && order.every((v, i) => v >= 0 && (!i || v > order[i - 1])), ids.join(' '))
})
test('every instruction is short and stays long enough to read', () => {
    for (let seed = 1; seed <= 30; seed++) for (const l of match(seed).lines) {
        assert.ok(l.text.split(' ').length <= 9, l.text)
        assert.ok(l.text.length <= 48, l.text)
        assert.ok((l.shown ?? READ) >= READ - .001, l.text + ' ' + l.shown)
    }
})
test('the sign speaks rarely: nothing twice in a match, and no line starts before the last could be read', () => {
    for (let seed = 1; seed <= 30; seed++) {
        const {lines} = match(seed), said = lines.filter(l => l.id !== 'throw').map(l => l.text)
        assert.equal(new Set(said).size, said.length, seed + ' ' + said.join(' | '))
        for (let i = 1; i < lines.length; i++) assert.ok(lines[i].at - lines[i - 1].at >= READ - .001, seed + ' ' + lines[i].text)
        assert.ok(lines.length <= 16, seed + ' ' + lines.length)
        assert.ok(lines.filter(l => l.at < 45).length <= 10, seed + ' ' + lines.filter(l => l.at < 45).length)
    }
})
test('a visitor who runs when the light is gold always reaches the core', () => {
    let runs = 0
    for (let seed = 1; seed <= 30; seed++) for (const wait of [.05, .4, .7]) {
        const g = start()
        init(g, seed)
        g.lesson = true
        let shot = 1.2, green = 0, ran = false
        while (g.t < 39 && !g.claim) {
            const line = coach(g)
            if (line.id === 'core' && line.safe) {
                green ||= g.t
                if (!g.move && g.t - green >= wait) {
                    const before = g.downs
                    move(g, 10)
                    while (g.move) tick(g, 1 / 60)
                    tick(g, 1 / 60)
                    assert.equal(g.downs, before, seed + ' hit on the way')
                    assert.ok(g.claim)
                    ran = true
                    break
                }
            } else green = 0
            if (line.pad >= 0 && !g.move && line.id !== 'core') move(g, line.pad)
            const b = g.bots.find(b => b.dead <= g.t && !guarded(g, b))
            if (b && g.t > shot && !g.move && line.id !== 'core') {
                fire(g, b.x, b.z)
                shot = g.t + 1.1
            }
            g.event = ''
            tick(g, 1 / 60)
        }
        runs += ran
    }
    assert.ok(runs >= 85, runs + ' of 90')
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

/** A visitor who does what the sign says, a moment after it says it. */
function visitor(seed, wait) {
    const g = start(), lines = []
    init(g, seed)
    g.lesson = true
    let shot = wait, last, since = 0
    while (g.t < 10) {
        const line = coach(g)
        if (line.id !== last) {
            lines.push({id: line.id, t: g.t})
            last = line.id;
            since = g.t
        }
        if (line.pad >= 0 && g.t - since > wait) move(g, line.pad)
        const b = g.bots.find(b => b.dead <= g.t && !guarded(g, b))
        if (b && g.t > shot && !g.move) {
            fire(g, b.x, b.z);
            shot = g.t + 1.1
        }
        g.event = ''
        tick(g, 1 / 60)
        assert.ok(!(lesson(g) && g.warning))
    }
    return {g, lines}
}

test('the first ten seconds teach only throw, run and the eye, each until it is done', () => {
    let eyes = 0
    for (let seed = 1; seed <= 30; seed++) for (const wait of [.7, 1.2, 1.8]) {
        const {g, lines} = visitor(seed, wait), ids = [...new Set(lines.map(l => l.id))].filter(id => id !== 'slipped')
        assert.ok(ids.every(id => ['throw', 'dodge', 'each', 'eye'].includes(id)) || g.coach.fled, seed + ' ' + ids.join(' '))
        assert.deepEqual(ids.slice(0, 2), ['throw', 'dodge'])
        assert.ok(ids.length <= 5)
        // The sign only says they lost you when you really left the lane they watch.
        if (g.coach.slipped) assert.notEqual(pads[g.coach.leftFor].lane, g.coach.eyeLane)
        if (g.coach.eyed) {
            eyes++;
            // The robots have seen at least four throws, most of them from the lane they turn to.
            assert.ok(g.shots > 3)
        }
    }
    assert.ok(eyes >= 60, eyes + ' of 90 saw the eye')
})
test('the eye opens inside the first ten seconds for most visitors who keep throwing', () => {
    let soon = 0
    for (let seed = 1; seed <= 30; seed++) if (visitor(seed, 1.2).g.coach.eyed < 9) soon++
    assert.ok(soon >= 27, soon + ' of 30')
})
test('nothing hits a visitor before they have run once', () => {
    const g = start()
    init(g, 5)
    g.lesson = true
    while (g.t < 10) tick(g, 1 / 60)
    assert.equal(g.downs, 0)
})
test('the sign never says throw while it says they knew', () => {
    for (let seed = 1; seed <= 20; seed++) {
        const g = start()
        init(g, seed)
        let shot = .5, run = 3, knew = -9, k = 0
        while (!g.done) {
            if (g.event === 'THEY SAW IT COMING') knew = g.t
            const line = coach(g)
            assert.ok(!(line.id === 'strike' && g.t - knew < 1.3), seed + ' ' + g.t)
            g.event = ''
            if (g.t > run) {
                move(g, [3, 7, 11, 4][k++ % 4]);
                run = g.t + 3
            }
            const b = g.bots.find(b => b.dead <= g.t && !guarded(g, b))
            if (b && g.t > shot) {
                fire(g, b.x, b.z);
                shot = g.t + .9
            }
            tick(g, 1 / 60)
        }
    }
})
test('every hit is explained', () => {
    const seen = new Set()
    for (let seed = 1; seed <= 30; seed++) for (const l of match(seed).lines) if (l.id.startsWith('ouch')) seen.add(l.text)
    assert.ok(seen.size >= 2, [...seen].join())
})

test('round two says the gadget line once, danger goes first, and the arrows stay', () => {
    const g = start();
    init(g, 1)
    g.stage = 1;
    g.claim = true;
    g.claimAt = 40;
    g.t = 43.4
    assert.equal(coach(g).id, 'hold')
    g.t = 47
    let line = coach(g)
    assert.equal(line.id, 'gadget')
    assert.equal(line.text, '<b>Run to a gadget.</b> Each one helps you')
    g.warning = true;
    g.remaining = 1.7
    g.t = 49.1
    line = coach(g)
    assert.equal(line.id, 'move')
    assert.equal(line.urgent, true)
    g.warning = false;
    g.t = 52
    line = coach(g)
    assert.deepEqual([line.id, line.gadget, line.text], ['gadget', true, ''])
    g.t = 55.1
    assert.notEqual(coach(g).id, 'gadget')
})

test('"Move!" stays up for as long as the player stands in the red lane, and leaves when they run', () => {
    const g = start()
    init(g, 3)
    Object.assign(g, {stage: 2, t: 95, claim: 1, watch: 0, pad: pads.findIndex(p => p.lane === 0), move: null, rewardUntil: 0, warning: true, remaining: 1.8})
    assert.equal(coach(g).text, 'Move! <b>Click the circle</b>')
    g.warning = false
    for (g.t = 95.1; g.t < 102; g.t += .1) assert.equal(coach(g).text, 'Move! <b>Click the circle</b>', 'at ' + g.t)
    g.move = {id: pads.findIndex(p => p.lane === 2)}
    assert.notEqual(coach(g).text, 'Move! <b>Click the circle</b>')
})

test('a player leaving the red lane is never told "They knew!" or to switch again', () => {
    const g = start(), said = []
    init(g, 3)
    const hud = makeHud({sign: {}, core: {x: 0, z: -5}, say: {}, words: {clear() {}, say: w => said.push(w)}})
    Object.assign(g, {stage: 2, t: 95, claim: 1, watch: 0, pad: pads.findIndex(p => p.lane === 0), move: null, rewardUntil: 0, warning: null})
    g.event = 'READ YOUR AIM'
    hud.impact(g)
    assert.deepEqual(said, ['They knew!'], 'someone who stays is told')
    assert.equal(coach(g).id, 'switch')
    g.move = {id: pads.findIndex(p => p.lane === 2)}
    for (const event of ['READ YOUR AIM', 'THEY SAW IT COMING']) {
        g.event = event
        hud.impact(g)
    }
    assert.equal(said.length, 1, 'someone who leaves is not')
    g.t += .1
    g.event = ''
    assert.ok(!(coach(g).pad >= 0), 'the arrow goes at once')
    g.t += .4
    assert.notEqual(coach(g).id, 'switch')
})

test('"Throw now!" is gone when the robots stop being dizzy', () => {
    let seen = 0
    for (let seed = 1; seed <= 30; seed++) {
        const g = start()
        init(g, seed)
        g.lesson = true
        let shot = 1.2
        while (g.t < 16) {
            const line = coach(g)
            if (line.id === 'slipped') {
                seen++
                assert.ok(!line.text || g.clumsy - g.t > 2.2, seed + ' ' + g.t)
            }
            if (line.pad >= 0 && !g.move) move(g, line.pad)
            const b = g.bots.find(b => b.dead <= g.t && !guarded(g, b))
            if (b && g.t > shot && !g.move) {
                fire(g, b.x, b.z)
                shot = g.t + 1.1
            }
            g.event = ''
            tick(g, 1 / 60)
        }
    }
    assert.ok(seen > 1000, seen + ' frames')
})

test('"You fooled them!" comes at once and is gone before a robot aims again', () => {
    const g = start()
    init(g, 3)
    Object.assign(g, {stage: 2, t: 95, claim: 1, watch: 0, pad: pads.findIndex(p => p.lane === 2), move: null, trapReady: true, rewardUntil: 0, warning: null})
    // Nobody is aiming yet.
    g.bots.forEach(b => b.next = g.t + 3)
    assert.equal(coach(g).id, 'strike')
    g.t += .2
    g.rewardUntil = g.t + 1.5
    assert.equal(coach(g).id, 'fooled')
    g.trapReady = false
    g.t = g.rewardUntil + .01
    assert.notEqual(coach(g).id, 'fooled')
})

test('the sign never calls for a throw while the player is hurt or a robot is aiming', () => {
    const g = start()
    init(g, 3)
    Object.assign(g, {stage: 2, t: 95, claim: 1, watch: 0, pad: pads.findIndex(p => p.lane === 2), move: null, trapReady: true, rewardUntil: 0, warning: null, hurt: 96})
    assert.notEqual(coach(g).id, 'strike')
    g.hurt = 0
    g.bots.forEach(b => Object.assign(b, {dead: 0, next: g.t + .3}))
    assert.notEqual(coach(g).id, 'strike')
})
