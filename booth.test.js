import {test} from 'node:test'
import assert from 'node:assert/strict'
import {result, rank, day, take, oneLevel, loss} from './booth.js'
import {start, tick, fire, move} from './rules.js'
import {init, guarded} from './match.js'
import {coach, escape} from './coach.js'

test('role card uses personal numbers and ignores missing reaction samples', () => {
    let g = start();
    init(g)
    assert.equal(result(g).median, null)
    Object.assign(g, {shots: 10, hits: 9, delays: [.15, .7, .48], long: 6})
    assert.deepEqual([result(g).role, result(g).accuracy, result(g).median], ['Sharpshooter', 90, 480])
    g.traps = 1;
    assert.equal(result(g).role, 'Playmaker')
})
test('board uses safe call signs, local date, ten scores and a single rename', () => {
    let rows = [{id: 99, day: 'yesterday', score: 9000}]
    for (let i = 1; i <= 20; i++) rows = rank(rows, {day: day(), score: i, id: i, name: '<b>BAD</b>'})
    assert.equal(rows.length, 10);
    assert.equal(rows[0].name, 'Guest')
    rows = rank(rows, {...rows[0], name: 'Mint'})
    assert.equal(rows[0].name, 'Mint');
    assert.equal(rows[1].score, 19)
})
test('replay preserves bot position after play resumes', () => {
    const g = start();
    init(g);
    let shot = take(g);
    g.bots[0].x = 200
    assert.equal(shot.bots[0].x, 0)
})
test('a higher level stands above any score from a lower one, and points decide inside a level', () => {
    let rows = []
    for (const [id, level, score] of [[1, 1, 9000], [2, 3, 100], [3, 2, 4000], [4, 2, 5000]])
        rows = rank(rows, {day: day(), id, level, score, name: 'Kite'})
    assert.deepEqual(rows.map(r => r.id), [2, 4, 3, 1])
})
test('one visitor keeps one line with their best match, also after a new name', () => {
    let rows = rank([], {day: day(), id: 7, level: 2, score: 3000, name: 'Kite'})
    rows = rank(rows, {day: day(), id: 7, level: 1, score: 8000, name: 'Kite'})
    rows = rank(rows, {day: day(), id: 7, level: 2, score: 1000, name: 'Mint'})
    assert.deepEqual(rows.map(r => [r.level, r.score, r.name]), [[2, 3000, 'Mint']])
})
test('one level per turn is off until asked for, and is remembered without the link', () => {
    const kept = {}, store = {getItem: k => kept[k] ?? null, setItem: (k, v) => kept[k] = v}
    assert.equal(oneLevel('', store), false)
    assert.equal(oneLevel('?turn=one', store), true)
    assert.equal(oneLevel('', store), true)
    assert.equal(oneLevel('?turn=all', store), false)
    assert.equal(oneLevel('', store), false)
    const broken = {getItem() { throw Error() }, setItem() { throw Error() }}
    assert.equal(oneLevel('?turn=one', broken), true)
    assert.equal(oneLevel('', broken), false)
})

/** A lost match with these numbers. */
const lost = (o = {}, d = {}) => {
    const g = start()
    init(g)
    return Object.assign(g, {done: true, won: false, core: 0, downs: 0}, o, {drained: {...g.drained, ...d}})
}
test('the losing card names the biggest cause of this match and one next try', () => {
    assert.equal(loss({won: true}), null)
    assert.deepEqual(loss(lost({}, {throws: 60, hits: 40, times: 5, why: {run: 5}})), {cause: 'throws', why: 'Robots kept throwing, and that drained your core.', next: 'Next time, click right on the robots.'})
    // The tip fits the numbers printed beside it: nobody with perfect aim is told to aim.
    const slow = o => loss(lost(o, {throws: 90, hits: 10})).next
    assert.equal(slow({shots: 20, hits: 20, delays: [2, 2.4, 3]}), 'Next time, throw as soon as they appear.')
    assert.equal(slow({shots: 20, hits: 20, delays: [.7, .8]}), 'Next time, stop them: throw more in round 2.')
    // That tip brings its own number: the throws of round 2, in place of a perfect aim.
    assert.deepEqual(loss(lost({shots: 20, hits: 20, delays: [.7], coach: {held: 8}}, {throws: 90, hits: 10})).stat, ['8', 'throws in|round 2'])
    assert.equal(loss(lost({shots: 20, hits: 8, coach: {held: 8}}, {throws: 90, hits: 10})).stat, undefined)
    assert.equal(slow({shots: 20, hits: 8, delays: [.7, .8]}), 'Next time, click right on the robots.')
    assert.equal(loss(lost({}, {late: 60, throws: 30, hits: 10})).why, 'Your core started at 40%.')
    const g = lost({core: 20})
    g.bots.forEach((b, i) => b.hp = i ? 0 : 50)
    assert.equal(loss(g).why, 'One robot was still up.')
    g.bots.forEach(b => b.hp = 50)
    assert.equal(loss(g).why, 'Three robots were still up.')
    // The advice follows what went wrong most often, and the hit count is the one the visitor saw.
    const hit = (why, downs = 7) => loss(lost({downs}, {throws: 30, hits: 70, times: 7, why}))
    assert.equal(hit({run: 5, up: 2}).why, 'You were hit 7 times, and each hit drained the core.')
    assert.equal(hit({run: 5}, 9).why, 'You were hit 9 times, and 7 hits drained the core.')
    const next = ['run', 'throw', 'up', 'seen', 'close', 'still', 'route'].map(k => hit({[k]: 5, x: 2}).next)
    assert.equal(new Set(next).size, 7)
    for (const n of next) assert.match(n, /^Next time, [a-z].+\.$/)
})
test('what drained the core adds up in real matches, and every loss gets a true card', () => {
    const seen = {}
    for (const level of [1, 2, 3]) for (const pace of [1.1, 2.4, 5]) for (let seed = 1; seed <= 10; seed++) {
        const g = start()
        init(g, seed, true, {level, memory: {gaps: Array(8).fill(1.1), runs: [3, 9, 3, 9, 3, 9, 3, 9]}})
        let shot = .5, run = 3, mine = 0
        while (!g.done) {
            coach(g)
            if (g.t > run && !g.move) { move(g, escape(g)); run = g.t + 3 }
            const b = g.bots.find(b => b.dead <= g.t && !guarded(g, b))
            if (b && g.t > shot && !g.move) { const n = g.shots; fire(g, b.x, b.z); if (g.stage === 1) mine += g.shots - n; shot = g.t + pace }
            tick(g, 1 / 60)
        }
        const card = loss(g), d = g.drained
        if (g.won) { assert.equal(card, null); continue }
        assert.ok(Math.abs(g.coach.held - mine) <= 1, g.coach.held + ' throws counted, ' + mine + ' made')
        seen[card.cause] = 1 + (seen[card.cause] || 0)
        assert.doesNotMatch(card.why, /undefined|NaN|\b[01] times/)
        assert.doesNotMatch(card.next, /undefined/)
        assert.ok(d.times <= g.downs)
        if (card.cause !== 'time') assert.ok(g.core <= 0 && Math.max(d.throws, d.hits, d.late) >= 33, JSON.stringify(d))
        else assert.ok(g.core > 0 && g.bots.some(b => b.hp > 0))
    }
    assert.ok(seen.hits && seen.throws, JSON.stringify(seen))
})
