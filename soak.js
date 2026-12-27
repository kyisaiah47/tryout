import assert from 'node:assert/strict'
import {start, tick, move, fire} from './rules.js'
import {init} from './match.js'
import {result, take, rank} from './booth.js'

let g, rounds = 0, frames = 0, rows = [], clip = []

function reset() {
    g = start();
    init(g, rounds + 1);
    clip = []
    assert.equal(g.score, 0);
    assert.equal(g.history.length, 0);
    assert.equal(g.discs.length, 0)
    assert.equal(g.peek, 0);
    assert.equal(g.gear, undefined)
}

function frame() {
    if (frames % 150 === 0) move(g, (frames / 150) % 14)
    if (frames % 50 === 0) {
        let b = g.bots.find(b => b.dead <= g.t);
        if (b) fire(g, b.x, b.z)
    }
    tick(g, 1 / 60);
    frames++
    if (frames % 4 === 0) {
        clip.push(structuredClone(take(g)));
        if (clip.length > 55) clip.shift()
    }
    if (g.done) {
        rows = rank(rows, {...result(g), id: ++rounds, name: 'untrusted'})
        assert.ok(rows.length <= 10 && rows.every(x => x.name === 'Guest'))
        reset()
    }
}

reset()
while (rounds < 30) frame()
console.log('30 complete matches and resets passed', frames)
if (process.argv.includes('--live')) {
    const t = performance.now(), first = frames
    let next = 60
    let timer = setInterval(() => {
        let seconds = (performance.now() - t) / 1000
        while (frames - first < Math.floor(seconds * 60)) frame()
        if (seconds >= next) {
            console.log(Math.floor(seconds), frames - first, rounds - 30, process.memoryUsage().heapUsed);
            next += 60
        }
        if (seconds >= 900) {
            clearInterval(timer);
            console.log('PASS 900 seconds')
        }
    }, 16)
}
