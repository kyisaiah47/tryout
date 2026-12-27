import {pads, clamp} from './rules.js'
import {guarded, habit, learning, expect, EYE_LESSON} from './match.js'

// One instruction at a time. This module decides what the player should read next.
// It has no DOM, so the tests can replay a whole match and count the changes.
export const LANES = ['left', 'middle', 'right']

const tips = {
    Captain: 'Captain gives orders. <b>Hit it to slow them all</b>',
    Spotter: 'Spotter finds you. <b>Hit it first</b>',
    Rusher: 'Rusher charges at you. <b>Hit it early</b>',
    Shield: 'Shield hides. <b>Throw from another side</b>'
}
// After a hit the sign says what did it and how to avoid it.
const ouch = {
    up: 'You stood up too long. <b>Let go to hide</b>',
    run: 'They hit you running. <b>Run after they throw</b>',
    seen: 'The Spotter saw you. <b>Hit it first</b>',
    eye: 'They knew your lane. <b>Run to another!</b>',
    close: 'The red robot got close. <b>Hit it early</b>',
    throw: 'Hit while throwing. <b>Wait for their shot</b>',
    still: 'You stayed too long. <b>Keep moving</b>'
}

export const attacking = (g, b) => b.dead <= g.t && b.next - g.t < .65

/** Nearest cover worth running to, preferring one that is closer to the core. */
export function escape(g) {
    let best = -1, cost = Infinity
    pads.forEach((p, i) => {
        const d = Math.hypot(p.x - g.x, p.z - g.z)
        // Never send the player onto the red lane.
        if (i === g.pad || d < 1.4 || g.stage === 2 && p.lane === g.watch) return
        const c = d + (p.z > g.z + .3 ? 3 : 0) + (g.stage === 0 && !g.gear && i > 2 && i < 6 ? -4 : 0)
        if (c < cost) {
            cost = c;
            best = i
        }
    })
    return best
}

function wanted(g, m) {
    const t = g.t, near = g.bots.map((b, i) => [b, i]).filter(([b]) => b.dead <= t)
    // Point at a robot that is not hidden behind the core.
    const open = near.find(([b]) => !guarded(g, b) && Math.abs(b.x) > 1.7) || near.find(([b]) => !guarded(g, b)) || near[0]
    if (g.warning && !g.move) return {
        id: 'move', urgent: true, text: 'Move! <b>Click the circle</b>', pad: escape(g),
        left: clamp(g.remaining / 1.8, 0, 1)
    }
    if (g.hold && g.peek > .3 && near.some(([b]) => attacking(g, b))) return {
        id: 'duck',
        urgent: true,
        text: 'Let go <b>to hide!</b>'
    }
    if (g.rewardUntil > t) return {id: 'fooled', win: true, text: 'You fooled them! <b>Throw again!</b>'}
    // What hit you, with the arrow on the robot that did it.
    if (g.hitBy?.why === 'eye' && g.volley && !g.volley.done) return {id: 'ouch-eye', text: ouch.eye, pad: leave(g, g.volley.lane)}
    if (g.hitBy && g.hitBy.why !== 'eye' && t >= g.hitAt && t < g.hitAt + 2.6) return {id: 'ouch-' + g.hitBy.why, text: ouch[g.hitBy.why],
        bot: g.hitBy.why === 'seen' ? g.bots.findIndex(b => b.kind === 'Spotter') : g.hitBy.bot, culprit: true}
    if (m.batted > t && pads[g.move ? g.move.id : g.pad].lane === g.watch) return {id: 'batted', text: 'They knew this lane. <b>Leave the red lane</b>', pad: feint(g)}
    if (m.blocked > t) return {id: 'blocked', text: 'It has a shield. <b>Throw from another side</b>'}

    if (g.stage === 0) {
        if (!g.hits && !g.claim) return {id: 'throw', text: '<b>Click the robot</b> to throw', bot: open?.[1]}
        if (!m.moved) return {id: 'dodge', text: '<b>Click the circle</b> to run there', pad: 3 + (g.seed % 2 ? 2 : 0)}
        // The eye opens only once this player has a habit, at the moment the robots turn to that lane.
        // At least two robots must be up, so there is someone to see turning.
        const eye = habit(g), here = pads[g.pad].lane
        if (!m.eyed && !g.claim && !g.move && eye.sure > .55 && eye.lane === here && g.history.length > 3 && near.length > 1
            // Dizzy robots do not look like they expect anything.
            && !(g.clumsy > t + 2)) {
            m.eyed = t;
            m.eyeLane = here;
            expect(g, here)
        }
        // The lesson ends when the robots have fired: into an empty lane, or twice into the player.
        const shot = g.volley
        if (m.eyed && !m.fled && shot?.done) {
            m.fled = t;
            m.slipped = shot.done === 'fooled';
            m.leftFor = g.move ? g.move.id : g.pad
        }
        if (m.eyed && !m.fled) return {id: 'eye', text: 'They expect you here. <b>Run to another lane</b>', pad: leave(g, m.eyeLane)}
    // They did it: say what just happened, for as long as the robots are dizzy.
        if (m.slipped && t < m.fled + 1.9) return {id: 'slipped', win: true, text: 'They hit an empty lane. <b>Throw now!</b>', bot: open?.[1]}
        // Before the goal: what that eye on the floor is.
        if (m.fled && !g.claim && t < (m.watchFrom ??= t) + 4.5) return {id: 'watching', text: 'The eye learns <b>where you throw from</b>', lane: eye.lane}
        if (g.claim) {
            if (t < (m.claimed ??= t) + EYE_LESSON) return {id: 'mine', win: true, text: 'The core is yours! <b>Hold it to win</b>'}
            if (!g.gear && t < 37) return {id: 'gadget', text: '<b>Run to a gadget.</b> Each one helps you', gadget: true}
            return {id: 'points', text: 'Keep hitting. <b>Your points grow</b>'}
        }
        // Throw, run and the eye come first. The goal waits until those are learned.
        if (learning(g) && !m.fled) return {id: 'throw', text: '<b>Click each robot</b> that pops up', bot: open?.[1]}
        if (g.hits < 3) return {id: 'hits', text: `<b>Hit ${3 - g.hits} more</b> to open the core`, bot: open?.[1]}
        return {id: 'core', text: 'Steal their core. <b>Run to the gold circle</b>', core: true}
    }
    if (g.stage === 1) {
        if (t < 43.5) return {id: 'hold', text: 'They want the core back. <b>Keep hitting them</b>', core: true}
        if (!g.gear && t < 53) return {id: 'gadget', text: '<b>Run to a gadget.</b> Each one helps you', gadget: true}
        if (t > 79) return {id: 'habit', text: 'Throw from one lane. <b>In round 3, switch!</b>'}
        if (m.tip && t < m.tip.until && g.bots[m.tip.bot].dead > t) m.tip.until = t
        if (m.tip && t < m.tip.until) return {id: m.tip.id, text: m.tip.text, bot: m.tip.bot}
        // The finer skill waits until they have held the core for a while.
        if (!g.peeked && t > 53 && t < 62) return g.hold
            ? {id: 'steady', text: 'Drag onto a robot. <b>Let go to hide</b>', bot: open?.[1]}
            : {id: 'peek', text: '<b>Hold down on yourself</b> for a sharp throw', self: true}
        if (!m.tip || t > m.tip.until + 2.5) {
            const next = near.find(([b]) => tips[b.kind] && !m.seen.has(b.kind))
            if (next) {
                m.seen.add(next[0].kind)
                m.tip = {id: next[0].kind, text: tips[next[0].kind], bot: next[1], until: t + 4.5}
                return {id: m.tip.id, text: m.tip.text, bot: m.tip.bot}
            }
        }
        return {id: 'power', text: 'Every hit <b>powers the core</b>'}
    }
    // One rule in Clutch: the red lane is where they expect you.
    // Once they run for another lane, they have done it and the sign moves on.
    if (pads[g.move ? g.move.id : g.pad].lane === g.watch) return {
        id: 'switch',
        text: `They expect you ${['on the left', 'in the middle', 'on the right'][g.watch]}. <b>Switch lanes</b>`,
        pad: feint(g)
    }
    // While the word about the last throw is still up, the sign does not cheer the next one on.
    return g.trapReady && !(t < (g.hush || 0))
        ? {id: 'strike', text: 'They look the wrong way. <b>Throw!</b>', bot: open?.[1]}
        : {id: 'teach', text: 'Avoid the eye\'s lane. <b>Beat all three robots</b>', bot: open?.[1]}
}

/** Closest cover outside one lane. */
function leave(g, lane) {
    let best = -1, cost = Infinity
    pads.forEach((p, i) => {
        const d = Math.hypot(p.x - g.x, p.z - g.z)
        if (p.lane !== lane && d < cost) {
            cost = d;
            best = i
        }
    })
    return best
}

/** Closest cover in a lane the robots are not watching. */
export const feint = g => leave(g, g.watch)

export function coach(g) {
    const m = g.coach ??= {seen: new Set(), blocked: 0, moved: 0, since: -9, changes: 0}
    if (g.event === 'FLANK THE SHIELD') m.blocked = g.t + 2.2
    if (g.event === 'THEY SAW IT COMING') {
        m.batted = g.t + 2.2;
        g.hush = g.t + 1.35
    }
    if (!m.moved && (g.move || g.visits?.some(Boolean))) m.moved = Math.max(g.t, .01)
    // The lesson ends when they duck again, so both halves get read.
    if (g.peek > .8) m.peeking = true
    if (m.peeking && !g.hold) g.peeked = true
    const next = wanted(g, m)
    // A finished lesson moves on at once. Everything else stays up long enough to read.
    // "You fooled them!" comes at once and leaves with the daze, so it never stands over a robot that aims again.
    // "Throw now!" leaves with the daze too, and "Switch lanes" once they run for another lane.
    const rest = next.id === 'fooled' || ['fooled', 'slipped'].includes(m.line?.id) ? 0 : m.line?.id === 'switch' ? .4 : m.line?.urgent ? .8 : ['throw', 'dodge', 'eye', 'ouch-eye'].includes(m.line?.id) || m.line?.id === 'core' && g.claim ? 0 : 2
    if (!m.line || m.line.id === next.id || next.urgent || g.t - m.since >= rest) {
        if (m.line?.id !== next.id) {
            m.since = g.t;
            m.changes++
        }
        m.line = next
    }
    // No arrow back to a lane they have already chosen against.
    if (m.line.id === 'switch' && next.id !== 'switch') m.line = {...m.line, pad: -1}
    return m.line
}

/** The same plate on the second screen, written for people who are watching. */
export function watching(g) {
    if (g.rewardUntil > g.t) return {id: 'fooled', win: true, text: 'They fooled the robots!'}
    if (g.stage === 0) return g.claim ? {id: 'mine', text: 'They captured <b>the core</b>'} : {
        id: 'hits',
        text: 'Three hits open <b>the golden core</b>'
    }
    if (g.stage === 1) return habit(g).sure > .5 ? {
        id: 'learning',
        text: 'The robots learn <b>where they throw from</b>'
    } : {id: 'power', text: 'Every hit <b>powers the core</b>'}
    return {id: 'switch', text: `The robots expect <b>the ${LANES[g.watch]} lane</b>`}
}
