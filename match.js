import {predictCover} from './route.js'
import {paddles, readBeat, chooseGuard, syncGuard} from './beat.js'
import {pads, clamp} from './rules.js'

export function init(g, seed = 1, adapt = true, {level = 1, memory} = {}) {
    g.level = level
    g.memory = memory || {gaps: []}
    g.memory.runs ??= []
    g.restThrough = -1
    g.threwAt = null
    g.beat = readBeat(g)
    g.beats = g.offbeat = 0
    g.breakPending = false
    Object.assign(g, {
        ambush: null, routes: {hit: 0, fooled: 0}, stageAt: 0, redAt: -Infinity,
        seed,
        adapt,
        score: 0,
        stage: 0,
        visits: [0, 0, 0],
        spots: Array(14).fill(0),
        long: 0,
        lead: 0,
        downs: 0,
        core: 100,
        won: false,
        done: false,
        reads: [], nextRead: 90, stationary: 0, lastPad: 1, breaks: 0, escapes: 0, traps: 0, trapReady: false,
        hurt: 0,
        expose: 0,
        braced: 0,
        surprise: 0,
        streak: 0, bestStreak: 0, clean: 0, batted: 0,
        started: false,
        history: [], opening: [], replies: [null, null, null], base: null, bluffRead: false,
        samples: 0,
        shieldUntil: 0,
        guard: -1, lastTarget: null, pendingGuard: null, shown: null,
        bait: 0
    })
    wave(g)
    chooseGuard(g)
}

function wave(g) {
    g.bots = Array.from({length: g.stage === 1 ? 4 : 3}, (_, i) => {
        let kind = ['Rusher', 'Shield', 'Spotter', 'Captain'][(i + g.seed % 3 + g.stage) % 4]
        return {
            x: 0,
            z: -10,
            kind,
            i,
            next: g.t + 3 + i * .64,
            dead: g.t + i * (g.stage ? .45 : 2.6),
            evade: 0,
            hp: g.stage === 2 ? 4 : 1
        }
    })
}

// Every tag costs the streak and a slice of the core. Clean hits earn both back.
export const bonus = g => 1 + .15 * Math.min(6, g.streak || 0)

/** What took the core's power, so the sign and a lost match can say why. No rule reads it. */
function drain(g, amount, by) {
    const d = g.drained ??= {throws: 0, hits: 0, late: 0, times: 0, why: {}, at: 0, first: 0}, lost = Math.min(g.core, amount)
    g.core -= lost
    d[by] += lost
    if (!lost) return
    if (by === 'throws' && !d.at) {
        d.at = g.t
        d.first = lost
    }
    if (by === 'hits') {
        d.times++
        d.why[g.hitBy?.why] = (d.why[g.hitBy?.why] || 0) + 1
    }
}

export function knock(g, points, core) {
    g.lostStreak = g.streak || 0;
    g.streak = 0;
    if (g.claim) drain(g, core, 'hits')
    const lost = Math.min(g.score || 0, points);
    g.score -= lost;
    g.hitAt = g.t;
    return lost
}

/** Seconds after the core is taken in which the sign only says what the core is for. */
export const EYE_LESSON = 2.5

export function track(g, id) {
    g.bait = g.t + 1.15;
    // A cardboard copy stays behind for as long as it fools them.
    if (g.gear === 'Decoy') g.decoy = {x: g.x, z: g.z, t: g.t, until: g.bait}
    g.visits[pads[id].lane]++;
    g.spots[id]++
}

import {weights} from './trajectory-weights.js'

const lane = g => pads[g.pad].lane

export function targetAt(g, x, z) {
    return g.bots.find(b => b.dead <= g.t && Math.abs(b.z - z) < .01 && Math.abs(b.x - x) < 2)
}

export function learn(g, x, z, beat = false) {
    const b = targetAt(g, x, z)
    if (g.stage === 2) {
        if (!beat && b && g.adapt && lane(g) === g.watch && Math.abs(x - b.x - g.mean) < .42 && g.t > b.evade) {
            b.jump = b.x > 0 ? 1 : -1;
            b.until = g.t + .56;
            b.evade = g.t + 2.65;
            g.event = 'READ YOUR AIM'
            charge(g)
        }
    }
    g.history.push(lane(g));
    if (g.stage === 2 && g.nextRead - g.t > SETTLE) g.opening.push(lane(g))
    g.spots[g.pad]++
    if (b) {
        g.lead += x - b.x;
        g.samples++
    }
}

/** The first ten seconds of a real visit are a lesson: no flank, no shield and no
 * throws at them. The robots also wait a little longer for someone who has not run yet. */
export const lesson = g => (g.level >= 2 || !!g.lesson) && g.stage === 0 && g.t < 10
/** The opening goes on until the robots have fired into the lane they watched. */
export const learning = g => lesson(g) || !!g.lesson && g.stage === 0 && !!g.volley && !g.volley.done
const holdFire = g => learning(g) || g.volley && g.t < g.volley.doneAt + 2 || !!g.lesson && g.stage === 0 && g.t < 12 && !g.move && !g.visits.some(Boolean)

// What a throw or a stay in the red lane costs. The number is painted on that lane.
export const COST = 100

/** A throw from the lane they expect, seen through, costs points. Someone already leaving does not pay. */
function charge(g) {
    if (pads[g.move ? g.move.id : g.pad].lane !== g.watch) return
    g.score -= Math.min(g.score, COST);
    g.charged = g.t
}

// Seconds to read the eye before the first volley, how long the discs fly, and how soon they fire once you slip away.
export const VOLLEY = {read: 3.4, again: 2.6, fly: .5, slip: .95}

/** Every robot aims at the lane where it expects the player, then all of them fire at once.
 * Whoever stays is hit. Whoever leaves sees the discs land in an empty lane. */
export function expect(g, lane) {
    if (g.level >= 2) return
    g.volley = {lane, x: g.x, z: g.z, from: g.t, land: g.t + VOLLEY.read, hits: 0, left: 0, done: ''}
}

/** Has the player left the lane, or are they on the way out? */
const away = (g, v) => pads[g.move ? g.move.id : g.pad].lane !== v.lane

function volley(g) {
    const v = g.volley, t = g.t
    if (!v || v.done) return
    if (!away(g, v)) {
        // They follow a player who only shuffles inside the lane.
        v.left = 0
        if (v.land - t > VOLLEY.fly) {
            v.x = g.x;
            v.z = g.z
        }
    } else if (!v.left) {
        v.left = t
        // Never before the sign could be read.
        if (v.land - t > VOLLEY.slip) v.land = Math.max(t + VOLLEY.slip, v.from + 2)
    }
    if (t < v.land) return
    // Nobody left to throw: wait for the next robot.
    if (!g.bots.some(b => b.dead <= t)) {
        v.land = t + VOLLEY.fly + .4;
        return
    }
    v.landed = t
    if (away(g, v)) {
        v.done = 'fooled';
        v.doneAt = t;
        g.clumsy = t + 4.2;
        g.score += 100;
        g.event = 'EMPTY LANE'
        return
    }
    v.hits++
    g.hurt = t + 1;
    g.lock = t + .6;
    g.hold = false;
    g.downs++
    g.hitBy = {bot: -1, why: 'eye'}
    knock(g, COST, 0)
    g.charged = t
    g.event = 'TAGGED'
    // Two hits make the point. Then the game goes on.
    if (v.hits > 1) {
        v.done = 'hit';
        v.doneAt = t
    } else v.land = t + VOLLEY.again
}

export function guarded(g, b) {
    return !learning(g) && (g.hits > 0 || g.stage > 0) && g.t > 2 && b.kind === 'Shield' && g.gear !== 'Bounce' && Math.abs(g.x - b.x) < 3.6 && g.t % 4 < 3
}

/** What the robots have noticed so far. Shown on the court. It never changes the match itself. */
export function habit(g) {
    if (g.stage === 2) return {lane: g.watch ?? 1, sure: 1}
    const h = (g.history || []).slice(-10)
    if (h.length < 2) return {lane: 1, sure: 0}
    const lane = mode(h), share = h.filter(x => x === lane).length / h.length
    return {lane, sure: clamp((share - .3) / .5, 0, 1) * Math.min(1, h.length / 4)}
}

const tell = g => (g.bluffRead ? 'They know your trick • Watching ' : 'They watch ') + ['left', 'middle', 'right'][g.watch] + (g.long > 8 ? ' • Keep peeks short' : ' • Change lanes')
const mode = h => [0, 1, 2].map(i => h.filter(x => x === i).length).reduce((best, n, i, all) => n > all[best] ? i : best, 0)

function predict(g) {
    // Remember the answer to the last habit: what did this player do right after the robots showed their read?
    if (g.base !== null && g.opening.length) g.replies[g.base] = mode(g.opening)
    g.opening = []
    let h = g.history.slice(-30)
    if (!h.length && g.reads.length) {
        g.trapReady = false;
        g.spots.fill(0);
        g.nextRead = g.t + 10;
        return
    }
    const scores = [0, 1, 2].map(i => weights[0] * h.filter(x => x === i).length / Math.max(1, h.length) + weights[1] * h.slice(-8).filter(x => x === i).length / 8 + weights[2] * +(h.at(-1) === i))
    // First read the habit, then the way this player usually breaks it. Copying the same bait stops working.
    g.base = scores.indexOf(Math.max(...scores));
    g.watch = g.replies[g.base] ?? g.base;
    g.bluffRead = g.watch !== g.base
    g.spot = g.spots.indexOf(Math.max(...g.spots));
    g.mean = g.lead / Math.max(g.samples, 1)
    g.trapReady = h.length >= 3 && h.filter(v => v === g.base).length >= h.length * .65
    g.reads.push({time: g.t, lane: g.watch, base: g.base, bluff: g.bluffRead, spot: g.spot, lead: g.mean})
    g.history = [];
    g.samples = g.lead = 0;
    g.spots.fill(0)
    g.nextRead = g.t + 10
    g.tell = tell(g)
}

export function hit(g, b, a) {
    if (a.beat && a.guard === b.i) {
        g.streak = Math.floor(g.streak / 2)
        // Cancel the queued lift and the one after the next throw.
        g.restThrough = g.shots + 1
        g.guard = -1
        g.pendingGuard = null
        g.event = 'ON THE BEAT'
        g.beats++
        g.breakPending = true
        b.batted = g.t
        return
    }
    if (guarded(g, b)) {
        g.event = 'FLANK THE SHIELD';
        return
    }
    // In Clutch a robot can bat away a throw from the lane it expects, then needs a moment to reset.
    const expected = g.adapt && g.stage === 2 && pads[a.pad ?? g.pad].lane === g.watch && !(g.clumsy > g.t)
    if (expected && g.t > (b.ward || 0) && g.t > b.evade) {
        b.ward = g.t + WARD;
        b.batted = g.t;
        g.batted++;
        g.streak = 0;
        // A disc thrown before the player left the red lane is no news once they are off it or running out of it.
        const stayed = pads[g.move ? g.move.id : g.pad].lane === g.watch
        g.event = stayed ? 'THEY SAW IT COMING' : 'OLD LANE';
        if (stayed) charge(g)
        return
    }
    // In the lesson nobody is slowed, so all of them can visibly turn to the player's lane.
    if (b.kind === 'Captain' && !learning(g)) g.clumsy = g.t + 4
    if (b.kind === 'Spotter') g.expose = 0
    let surprise = g.adapt && g.stage === 2 && pads[a.pad ?? g.pad].lane !== g.watch && (a.pad ?? g.pad) !== g.spot && (a.read ?? g.reads.length) === g.reads.length
    if (surprise) g.surprise++
    let fooled = surprise && g.trapReady && g.adapt
    if (fooled) {
        g.traps++;
        g.rewardUntil = g.t + 1.5;
        g.trapReady = false;
        g.score += 150;
        g.clumsy = g.t + 4;
        b.hp--
    }
    // Throwing from a new lane keeps them guessing.
    const from = pads[a.pad ?? g.pad].lane, fresh = g.lastHitLane !== undefined && from !== g.lastHitLane
    g.lastHitLane = from
    if (lane(g) === 2) g.score += 24
    g.score += Math.round(bonus(g) * (100 + (g.t - b.dead < 1.08 ? 28 : 0) + (surprise ? 65 : 0) + (a.steady ? STEADY : 0) + (fresh ? FRESH : 0) + (g.move ? 32 : 0)))
    g.streak++;
    g.bestStreak = Math.max(g.bestStreak, g.streak)
    if (a.steady) g.steadyHits = (g.steadyHits || 0) + 1
    if (Number.isFinite(a.t) && a.t >= b.dead) (g.delays ??= []).push(a.t - b.dead)
    g.highlight = (fooled ? 1000 : surprise ? 500 : a.steady ? 200 : 100) + 1 / (.04 + Math.max(0, g.t - b.dead))
    g.hits++;
    g.event = fooled ? 'BAIT +150' : surprise ? 'OUTPLAY' : a.steady ? 'PRECISION' : 'DIRECT HIT';
    if (g.level >= 2) {
        g.offbeat++
        if (g.breakPending) {
            g.score += 60
            g.breakPending = false
            if (g.event === 'DIRECT HIT') g.event = 'BEAT BROKEN'
        }
    }
    b.impact = g.t;
    g.burst = {x: b.x, z: b.z, t: g.t}
    // Peeking long enough to throw steady is a risk, so in Clutch it hits twice as hard.
    b.hp -= a.steady && g.stage === 2 ? 2 : 1;
    b.dead = g.t + (g.stage === 2 ? (b.hp <= 0 ? Infinity : 1.1) : 1.65)
    if (g.level >= 2 && b.i === g.guard) syncGuard(g)
    b.next = b.dead + 2.7
    if (g.stage !== 2) b.hp = 1
    if (g.stage) g.core = g.core > 0 ? Math.min(100, g.core + 2) : 0
    if (g.stage === 2 && g.bots.every(o => o.hp <= 0)) {
        g.won = g.claim && g.core > 0;
        g.done = true;
        g.event = g.won ? 'MATCH WON' : 'CORE LOST'
    }
}

// Tuned with node proof.js: seconds a robot saves in the lane it expects, core lost per tag, seconds between bats.
const WATCH = .7, TAGC = 12, WARD = 3.2, STEADY = 66, FRESH = 34, SETTLE = 5
// How close a Rusher has to be to reach over your cover.
export const REACH = 4
const PAUSE = 2.1

// Where each robot stands, by round: [centre, swing]. Every robot keeps its own stretch of the wall,
// so two never overlap on screen. Checked with node tools/spacing.js.
const POSTS = [
    [[-6.6, 1.8], [0, 1], [6.3, 1.8]],
    [[-9.2, .9], [-3.07, .9], [9.2, .9], [3.07, .9]],
    [[-6.6, 1.6], [0, 1], [6.6, 1.6]]
]

function formation(t, b, g, phase) {
    const [centre, swing] = POSTS[phase][b.i]
    // A shorter swing goes faster, so a robot stays as hard to hit.
    const pace = phase === 1 && b.i % 2 === 0 ? 1 : clamp(1.88 / swing, 1, 1.3)
    const angle = t * pace * (b.kind === 'Spotter' ? 1.52 : .94) + g.seed + b.i * 4
    let x = centre + swing * Math.min(1, t * .75) * Math.sin(angle), z = b.i === 3 ? -13 : -10
    // In round 2 the outer two circle in front of the others.
    if (phase === 1 && (b.i === 0 || b.i === 2)) z = -8.5 + 1.7 * Math.cos(angle)
    else {
        if (b.kind === 'Rusher') z += 4.8 * clamp(1 - (b.next - t) / 2, 0, 1)
        if (!phase && b.i === 0 && b.kind !== 'Rusher') z += 3.7 * (.5 + .5 * Math.cos(t * .69))
        if (b.kind === 'Captain') z -= 1
    }
    if (t < b.until) x += b.jump * 1.95 * Math.sin((b.until - t) * Math.PI / .56)
    return {b, x, z}
}

// Half the room a robot takes up in the picture, as a share of its distance, with arms and shield.
export const ROOM = {Rusher: .127, Shield: .137, Spotter: .085, Captain: .125}
/** How far robots stand from the camera. */
export const depth = z => 16.3 - z * .96

/** Everyone gets a place, and neighbours in the picture step apart until none covers another.
 * Robots that are down keep their place free, so nobody jumps when they come back. */
function lineUp(t, g, phase) {
    const row = g.bots.map(b => formation(t, b, g, phase)).sort((a, b) => POSTS[phase][a.b.i][0] - POSTS[phase][b.b.i][0])
    for (const p of row) p.at = p.x / depth(p.z)
    for (let n = 0; n < 12; n++) for (let i = 1; i < row.length; i++) {
        const a = row[i - 1], b = row[i], short = ROOM[a.b.kind] + ROOM[b.b.kind] - (b.at - a.at)
        if (short > 0) {
            a.at -= short / 2
            b.at += short / 2
        }
    }
    for (const {b, at, z} of row) if (t >= b.dead) {
        b.x = at * depth(z)
        b.z = z
    }
}

export function update(g, dt) {
    let t = g.t
    if (t >= 135) {
        g.done = true;
        return
    }
    if (g.level >= 2) syncGuard(g)
    const oldLane = g.watch
    let phase = g.stage
    while (phase < 2) {
        const deadline = phase === 0 ? 40 : 90
        if (t < deadline || g.discs.some(a => a.t < deadline)) break
        phase++
        g.stageAt = t
        g.stage = phase
        g.volley = null;
        wave(g)
        if (g.level >= 2) syncGuard(g)
        if (phase === 2) predict(g)
        if (phase === 1 && !g.claim) {
            drain(g, g.core - 40, 'late');
            g.claim = true;
            g.claimAt = g.t;
            g.event = 'LATE ENTRY'
        }
    }
    // They pick a new lane once their heads are clear: no lane turns red while the stars still circle.
    if (phase === 2 && t >= g.nextRead && !(g.clumsy > t + 2.2 && t < g.nextRead + 3)) predict(g)
    // A bait only counts while the read is new.
    if (phase === 2 && g.nextRead - t < SETTLE) {
        g.trapReady = false
        // Once they know the whole trick, they also expect you to come back.
        if (g.bluffRead) {
            g.bluffRead = false;
            g.watch = g.base;
            g.tell = tell(g)
        }
    }
    if (oldLane !== g.watch) g.redAt = t
    pressure(g, dt)
    if (!(g.level >= 2)) volley(g)
    if (!phase && t < 40 && !g.claim && g.pad >= 9 && g.hits >= 3) {
        g.claim = true;
        g.claimAt = g.t;
        g.score += Math.round((40 - t) * 22);
        g.event = 'CORE ONLINE'
    }
    if (g.peek > .8) {
        g.long += dt;
        g.braced += dt
    } else g.braced = 0
    lineUp(t, g, phase)
    for (let b of g.bots) {
        if (t < b.dead) continue
        if (holdFire(g)) b.next = Math.max(b.next, t + 1.2)
        // Fooled robots do not aim while the sign says they were fooled and to throw now.
        const resume = g.rewardUntil || 0
        if (resume > t) b.next = Math.max(b.next, resume + 1.2 + b.i * .2)
        if (t < b.next) continue
        let slow = g.clumsy > t,
            watch = phase === 2 && g.adapt && (lane(g) === g.watch || g.pad === g.spot || g.long > 8 && g.braced > .65)
        b.next = t + (slow ? 5 : 3.35) + (b.i * .24) - (watch ? WATCH : 0)
        // While a visitor has to run for the core, every throw is followed by a pause long enough for that run.
        if (g.lesson && !phase && g.hits > 2 && !g.claim) for (const o of g.bots) if (o !== b) o.next = Math.max(o.next, t + PAUSE + o.i * .25)
        if (b.kind === 'Spotter') {
            g.expose = t + 1.85
            const ally = g.bots.find(o => o !== b && t >= o.dead && o.next > t + 1.15)
            if (ally && !slow && !(g.lesson && !phase && g.hits > 2 && !g.claim)) ally.next = t + 1.15
        }
        // A Spotter opens you up for its team. Its own throw is still stopped by cover.
        const revealed = b.kind !== 'Spotter' && g.expose > t
        if (phase === 1) drain(g, slow ? 2 : 5, 'throws')
        let threat = b.kind === 'Rusher' && Math.abs(g.x - b.x) < REACH || g.peek > .3 || g.lock > t || revealed || g.move
        if (g.slide || !threat || g.hurt > t) {
            if (g.hurt <= t) g.clean++;
            g.event = 'BLOCKED';
            continue
        }
        if (g.gear === 'Shield' && g.shieldUntil < t) {
            g.shieldUntil = t + 9;
            g.event = 'SAVED';
            continue
        }
        if (g.gear === 'Decoy' && g.bait > t) {
            g.event = 'BAITED';
            g.score += 65;
            continue
        }
        g.hurt = t + 1.6;
        g.lock = t + 1.2;
        g.downs++;
        // Remember who threw and why it landed, so the sign can say how to avoid it.
        g.hitBy = {
            bot: b.i, kind: b.kind,
            why: g.peek > .3 ? 'up' : g.move ? 'run' : revealed ? 'seen' : b.kind === 'Rusher' && Math.abs(g.x - b.x) < REACH ? 'close' : 'throw'
        }
        const lost = knock(g, 150, TAGC);
        g.event = 'TAGGED';
        g.penaltyUntil = t + 1.04;
        g.penalty = lost ? 'TAGGED −' + lost : 'TAGGED'
        g.pad = pads.reduce((best, p, i) => Math.hypot(p.x - g.x, p.z - g.z) < Math.hypot(pads[best].x - g.x, pads[best].z - g.z) ? i : best, 0)
        g.move = null;
        g.slide = false;
        g.x = pads[g.pad].x;
        g.z = pads[g.pad].z;
        g.hold = false
    }
}

export function pressure(g, dt) {
    const t = g.t;
    // A warning stays tied to a physical barrier, not the pointer.
    if (g.pad !== g.lastPad) {
        if (g.warning) {
            g.escapes++;
            g.event = 'FLANK EVADED'
        }
        g.stationary = 0;
        g.lastPad = g.pad;
        g.warning = false
    }
    g.stationary = learning(g) ? 0 : g.stationary + dt
    const deadline = [7.5, 6, 4.8][lane(g)]
    g.warning = g.stationary >= deadline - 1.8
    g.remaining = deadline - g.stationary
    if (g.stationary >= deadline) {
        g.breaks++;
        g.stationary = 0;
        g.warning = false
        if (!g.move) {
            g.downs++;
            g.hurt = t + 1;
            g.lock = t + .85;
            g.hold = false;
            g.hitBy = {bot: -1, why: 'still'}
            const lost = g.stage === undefined ? 0 : knock(g, 200, TAGC + 2);
            g.event = 'FLANKED';
            g.penaltyUntil = t + 1.04;
            g.penalty = lost ? 'FLANKED −' + lost : 'FLANKED'
        }
    }
}

// Seconds until the next ring. After a catch they wait longer, so one bad guess hurts but does not decide the match.
const AGAIN = 13, CAUGHT = 32

// Resolve after ordinary impacts, so a final knockout cannot launch a route attack.
export function ambush(g) {
    const a = g.ambush, t = g.t
    const alive = () => g.bots.some(b => b.dead <= t)
    if (!a || a.done) {
        if (a && t < a.doneAt + (a.done === 'hit' ? CAUGHT : AGAIN) || t < 10 || learning(g) || t < g.stageAt + 3 ||
            g.move || g.warning || g.hurt > t || !g.claim && g.hits >= 3 ||
            g.rewardUntil > t || t < g.redAt + 2.5 || paddles(g).up || !alive()) return
        const pad = predictCover(g.memory.runs, g.pad)
        if (pad >= 0) g.ambush = {pad, ...pads[pad], from: t, land: Infinity, done: '', doneAt: 0}
        return
    }
    if (a.land === Infinity) {
        if (t < a.from + 7) return
        a.done = 'over'
    } else {
        if (t < a.land) return
        if (!alive()) {
            a.land = t + VOLLEY.fly + .4
            return
        }
        if ((g.move?.id ?? g.pad) === a.pad) {
            a.done = 'hit'
            g.routes.hit++
            g.downs++
            g.hitBy = {bot: -1, why: 'route'}
            knock(g, 150, 20)
            g.hurt = t + 1
            g.lock = t + .6
            g.hold = false
            g.event = 'KNEW YOUR ROUTE'
        } else {
            a.done = 'wrong'
            g.routes.fooled++
            g.score += 100
            g.clumsy = Math.max(g.clumsy || 0, t + 2.6)
            g.event = 'NEW ROUTE'
        }
    }
    a.doneAt = t
    // Never pop up part way through a beat that began under the ring.
    g.guard = -1
}
