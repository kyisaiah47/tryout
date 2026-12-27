import test from 'node:test'
import assert from 'node:assert/strict'
import {start, move, fire, tick, pads} from './rules.js'
import {init} from './match.js'
import {paddles} from './beat.js'
import {predictCover} from './route.js'
import {play, HUMAN} from './proof.js'

function game(runs = [3,1,3,1]) {
    const g = start()
    init(g, 2, true, {level:3, memory:{gaps:[1,1,1,1],runs}})
    g.lesson = true
    for (const b of g.bots) b.next = 100
    return g
}

test('only real runs enter the last 40, and new visitors start empty', () => {
    const g = start()
    init(g, 2, true, {memory:{gaps:[]}})
    for (let i = 0; i < 41; i++) {
        move(g,g.pad)
        move(g, i%2)
        move(g, 5)
        tick(g, 1)
    }
    assert.deepEqual(g.memory.runs, Array.from({length:40},(_,i) => 1-i%2))
    const fresh = game([])
    tick(fresh, 10)
    assert.equal(fresh.ambush, null)
    assert.equal(predictCover([1,2,1],1), -1)
})

test('run history cannot change levels 1 or 2', () => {
    for (const level of [1,2]) {
        const opts = {...HUMAN, level, visit:true}
        assert.deepEqual(play(5,5,opts), play(5,5,{...opts,memory:{gaps:[],runs:[2,4,2,4]}}))
    }
})

test('never mark own or excluded covers', () => {
    for (const from of pads.keys()) {
        const runs = Object.freeze([from,2,from,from])
        const id = predictCover(runs, from, [2])
        assert.ok(id >= 0 && id !== from && id !== 2)
    }
})

test('lesson and rising paddles exclude a ring, ring excludes paddles', () => {
    const g = game()
    tick(g,9.5)
    assert.equal(g.ambush,null)
    fire(g,20,-10)
    tick(g,.5)
    assert.ok(paddles(g).up)
    assert.equal(g.ambush,null)
    tick(g,1.2)
    assert.equal(g.ambush.land,Infinity)
    fire(g,20,-10)
    tick(g,1)
    assert.equal(paddles(g).up,0)
    tick(g,6)
    assert.equal(g.ambush.done,'over')
    assert.deepEqual(g.routes,{hit:0,fooled:0})
})

for (const action of ['stay','avoid','leave']) test('ring warning and landing when players '+action, () => {
    const g = game()
    tick(g,9.9)
    tick(g,.1)
    const a = g.ambush
    assert.equal(a.pad,3)
    move(g,action === 'avoid' ? 2 : a.pad)
    tick(g,.75)
    if (action === 'leave') move(g, 11)
    tick(g,a.land-g.t-.001)
    assert.ok(!a.done)
    tick(g,.002)
    if (action === 'stay') {
        assert.equal(a.done,'hit')
        assert.ok(a.doneAt-a.from >= 1.5)
        assert.equal(g.hitBy.why,'route')
        assert.equal(g.event,'KNEW YOUR ROUTE')
    } else {
        assert.equal(a.done,'wrong')
        assert.equal(g.event,'NEW ROUTE')
        assert.equal(g.downs,0)
    }
})

test('without a living thrower landing waits', () => {
    const g = game()
    tick(g,9.9)
    tick(g,.1)
    move(g,g.ambush.pad)
    for (const b of g.bots) b.dead = 12
    tick(g,1.5)
    assert.ok(!g.ambush.done)
    tick(g,1)
    assert.equal(g.routes.hit,1)
})

test('turning back into an early miss still gives 1.5 seconds', () => {
    const g = game()
    tick(g,9.9)
    tick(g,.1)
    move(g,4)
    tick(g,.5)
    move(g,3)
    tick(g,.8)
    assert.equal(g.routes.hit,0)
    tick(g,.21)
    assert.equal(g.routes.hit,1)
})

test('stage, lane, core, reward, hurt, warning and roster gate new rings', () => {
    for (const state of [{stageAt:9},{redAt:8},{hits:3},{rewardUntil:12},{hurt:11},{stationary:5}]) {
        const g = game()
        g.t = 10
        Object.assign(g,state)
        tick(g,.01)
        assert.equal(g.ambush,null)
    }
    const g = game()
    g.t = 10
    for (const b of g.bots) b.dead = 11
    tick(g,.01)
    assert.equal(g.ambush,null)
})
