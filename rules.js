import {paddles, readBeat, chooseGuard, syncGuard} from './beat.js'
import {ambush, track, targetAt, learn, hit, update, pressure, learning, lesson, EYE_LESSON} from './match.js'

export const settings = {throwSpeed: 54, sprint: 17, slide: 0.23, peek: 0.12}
// Throws on the run need to be closer. A steady throw forgives more.
const RUNNING = .8
export const clamp = (x, min, max) => Math.max(min, Math.min(max, x))
export const pads = [
    [-6.5, 4.1], [0, 4], [5.7, 4.3],
    [-5.8, 2], [-1.2, 1.1], [6.4, 1.35],
    [-6.5, -.15], [1, -1.5], [4.15, -.6],
    [-5.8, -2.5], [-.5, -4.6], [6.6, -3.35],
    [-6.4, -4.95], [3.6, -5.85]
].map(([x, z], i) => ({x, z, lane: i === 13 ? 2 : i % 3}))

export function start() {
    return {
        t: 0,
        x: 0,
        z: 4,
        pad: 1, stationary: 0, lastPad: 1, breaks: 0, escapes: 0, downs: 0,
        peek: 0,
        lock: 0,
        discs: [],
        bots: [{x: 0, z: -10, next: 3, dead: 0}],
        hits: 0,
        shots: 0
    }
}

export function move(g, id) {
    let p = pads[id];
    if (g.done || !p || g.move || id === g.pad) return
    if (g.memory) {
        const runs = g.memory.runs ??= []
        runs.push(id)
        if (runs.length > 40) runs.splice(0, runs.length - 40)
    }
    if (g.bots[0].kind) track(g, id)
    g.move = {x: g.x, z: g.z, t: g.t, d: Math.hypot(p.x - g.x, p.z - g.z) / settings.sprint + settings.slide, id}
    const a = g.ambush
    if (a && !a.done && a.land !== Infinity && id === a.pad) {
        // A quick second run can turn back into an early miss.
        a.land = Math.max(a.land, a.from + 1.5)
    }
    if (a && !a.done && a.land === Infinity) {
        a.land = id === a.pad ? Math.max(a.from + 1.5, g.t + g.move.d + .35)
            : Math.max(a.from + 1.2, g.t + .6)
    }
}

export function fire(g, x, clickZ, z = clickZ) {
    if (g.done || g.t < g.lock) return
    let d = Math.hypot(x - g.x, z - g.z) / (settings.throwSpeed * (pads[g.pad].lane === 0 ? 1.35 : 1))
    g.lock = g.t + .25;
    const guard = g.guard
    const target = g.level >= 2 ? targetAt(g, x, clickZ)?.i ?? -1 : -1
    const beat = target >= 0 && guard === target && paddles(g, target).block
    if (g.bots[0].kind) learn(g, x, clickZ, beat)
    g.shots++
    g.discs.push({
        x,
        z,
        beat, guard,
        pad: g.pad,
        read: g.reads?.length,
        from: g.x,
        at: g.z,
        t: g.t,
        d,
        steady: g.peek > .8,
        running: !!g.move && !g.slide
    })
    const gap = g.t - g.threwAt
    if (g.memory && g.threwAt != null && gap >= .2 && gap <= 3) {
        const gaps = g.memory.gaps
        gaps.push(gap)
        if (gaps.length > 24) gaps.splice(0, gaps.length - 24)
        if (g.level >= 2 && (!g.beat || g.t >= g.beat.from + 10)) g.beat = readBeat(g)
    }
    chooseGuard(g, target)
    g.threwAt = g.t
}

export function tick(g, dt) {
    if (g.done) return
    g.t += dt;
    let t = g.t, m = g.move
    if (m) {
        let p = pads[m.id], f = clamp((t - m.t) / m.d, 0, 1), u = 1 - (1 - f) ** 1.6
        g.x = m.x + (p.x - m.x) * u;
        g.z = m.z + (p.z - m.z) * u;
        g.slide = f > 1 - settings.slide / m.d
        if (f >= 1) {
            g.pad = m.id;
            g.move = null;
            g.slide = false;
            // The first lessons are throw, run and the eye. Gadgets wait until those are done, the core is taken
            // and the sign has said what it is for, so nothing talks over those.
            if (g.bots[0].kind && !g.gear && m.id >= 3 && !learning(g) && (!g.lesson || g.stage || g.claim && g.t > g.claimAt + EYE_LESSON)) {
                g.gear = ['Shield', 'Decoy', 'Bounce'][p.lane]
            }
        }
    }
    g.peek = clamp(g.peek + (g.hold ? dt : -dt) / settings.peek, 0, 1)
    if (!g.bots[0].kind) pressure(g, dt)
    if (g.bots[0].kind) update(g, dt); else for (let b of g.bots) {
        if (b.dead > t) continue
        b.x = 5 * Math.sin(t * .49 + Math.max(0, t - 10) * .32)
        if (t > b.next) {
            if (g.peek > .3 || g.move && !g.slide || t < g.lock) g.event = 'TAGGED'; else g.event = 'BLOCKED';
            b.next = t + 2.9
        }
    }
    if (g.done) return
    g.discs = g.discs.filter(a => {
        if (t < a.t + a.d) return true
        let b = g.bots.find(b => b.dead <= t && Math.hypot(b.x - a.x, b.z - a.z) < (a.steady ? 1.65 : a.running ? RUNNING : 1.22))
        if (b && b.kind) hit(g, b, a); else if (b) {
            b.dead = t + .77;
            b.next = t + 3;
            g.hits++;
            g.event = 'DIRECT HIT';
            b.impact = t;
            g.burst = {x: b.x, z: b.z, t}
        } else g.event = g.hits < 3 ? 'CLICK THE ROBOT' : 'AIM JUST AHEAD'
        return false
    })
    if (g.pendingGuard != null) syncGuard(g)
    if (g.level >= 2 && g.shown === null && lesson(g) && paddles(g).block) g.shown = g.threwAt
    if (g.level >= 3 && !g.done) ambush(g)
}
