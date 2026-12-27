import {test} from 'node:test'
import assert from 'node:assert/strict'
import {result, rank, day, take, oneLevel} from './booth.js'
import {start} from './rules.js'
import {init} from './match.js'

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
