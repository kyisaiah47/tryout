import {test} from 'node:test'
import assert from 'node:assert/strict'
import {result, rank, day, take} from './booth.js'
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
