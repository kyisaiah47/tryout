import {pads, clamp} from './rules.js'
import {guarded, habit} from './match.js'

// One instruction at a time. This module decides what the player should read next.
// It has no DOM, so the tests can replay a whole match and count the changes.
export const LANES = ['left', 'middle', 'right']
export const GADGETS = ['Shield', 'Decoy', 'Bounce']

const tips = {
    Captain: 'Captain gives orders. <b>Hit it to slow them all</b>',
    Spotter: 'Spotter finds you. <b>Hit it first</b>',
    Rusher: 'Rusher charges at you. <b>Hit it early</b>',
    Shield: 'Shield hides. <b>Throw from another side</b>'
}
const picked = {
    Shield: 'Your bubble <b>stops one hit</b>',
    Decoy: 'Your decoy <b>fools them while you run</b>',
    Bounce: 'Your bouncy disc <b>beats shields</b>'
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
    if (g.rewardUntil > t) return {id: 'fooled', win: true, text: 'You fooled them! <b>They are dizzy</b>'}
    if (m.batted > t) return {id: 'batted', text: 'They saw it coming. <b>Leave the red lane</b>', pad: feint(g)}
    if (m.blocked > t) return {id: 'blocked', text: 'It has a shield. <b>Throw from another side</b>'}

    if (g.stage === 0) {
        if (!g.hits && !g.claim) return {id: 'throw', text: '<b>Click the robot</b> to throw', bot: open?.[1]}
        // The goal comes right after the first hit, while the cage opens a notch.
        m.scored ??= t
        if (!m.moved && g.hits < 3 && t < m.scored + 1.5) return {
            id: 'goal',
            text: `<b>Hit ${3 - g.hits} more</b> to open the core`,
            core: true
        }
        if (!m.moved) return {
            id: 'dodge',
            text: '<b>Click a circle</b> to run there',
            gadgets: !g.gear,
            pad: g.gear ? escape(g) : -1
        }
        // The painted eye opens together with the sentence that explains it.
        const eye = habit(g)
        if (!m.eyed && eye.sure > .55) m.eyed = t
        if (m.eyed && t < m.eyed + 3) return {id: 'eye', text: 'See the eye? <b>They expect you in this lane</b>'}
        if (g.claim) {
            if (t < (m.claimed ??= t) + 2.5) return {id: 'mine', win: true, text: 'The core is yours!'}
            if (g.gear && t < m.claimed + 5) return {id: 'gear', text: picked[g.gear]}
            // The finer skill waits until they can throw, run and take the core.
            if (!g.peeked && t < m.claimed + 14) return g.hold
                ? {id: 'steady', text: 'Drag onto a robot. <b>Let go to hide</b>', bot: open?.[1]}
                : {id: 'peek', text: '<b>Hold down on yourself</b> to stand up', self: true}
            return {id: 'points', text: 'Keep hitting. <b>Your points grow</b>'}
        }
        if (g.hits < 3) return {id: 'hits', text: `<b>Hit ${3 - g.hits} more</b> to open the core`, bot: open?.[1]}
        return {id: 'core', text: '<b>Run to the gold ring</b> to take the core', core: true}
    }
    if (g.stage === 1) {
        if (t < 43.5) return {id: 'hold', text: 'They want the core back. <b>Keep hitting them</b>', core: true}
        if (t > 79) return {id: 'habit', text: 'Keep throwing from one lane. <b>Then switch!</b>'}
        // The idea of the game, said once, while the robots are visibly staring at the lane.
        const seen = habit(g)
        if (!m.learned && t > 47 && seen.sure > .55) m.learned = t
        if (m.learned && t < m.learned + 4) return {
            id: 'learning',
            text: 'The robots learn <b>where you throw from</b>',
            lane: seen.lane
        }
        if (m.tip && t < m.tip.until && g.bots[m.tip.bot].dead > t) m.tip.until = t
        if (m.tip && t < m.tip.until) return {id: m.tip.id, text: m.tip.text, bot: m.tip.bot}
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
    if (pads[g.pad].lane === g.watch) return {
        id: 'switch',
        text: `They expect you ${['on the left', 'in the middle', 'on the right'][g.watch]}. <b>Switch lanes</b>`,
        pad: feint(g)
    }
    return g.trapReady
        ? {id: 'strike', text: 'They look the wrong way. <b>Throw!</b>', bot: open?.[1]}
        : {id: 'teach', text: 'Stay off red. <b>Drain their batteries</b>', bot: open?.[1]}
}

/** Closest cover in a lane the robots are not watching. */
export function feint(g) {
    let best = -1, cost = Infinity
    pads.forEach((p, i) => {
        const d = Math.hypot(p.x - g.x, p.z - g.z)
        if (p.lane !== g.watch && d < cost) {
            cost = d;
            best = i
        }
    })
    return best
}

export function coach(g) {
    const m = g.coach ??= {seen: new Set(), blocked: 0, moved: 0, since: -9, changes: 0}
    if (g.event === 'FLANK THE SHIELD') m.blocked = g.t + 2.2
    if (g.event === 'THEY SAW IT COMING') m.batted = g.t + 2.2
    if (!m.moved && (g.move || g.visits?.some(Boolean))) m.moved = Math.max(g.t, .01)
    // The lesson ends when they duck again, so both halves get read.
    if (g.peek > .8) m.peeking = true
    if (m.peeking && !g.hold) g.peeked = true
    const next = wanted(g, m)
    // Success advances at once. Everything else stays up long enough to read.
    const rest = m.line?.urgent ? .8 : 1.1
    if (!m.line || m.line.id === next.id || next.urgent || g.t - m.since >= rest) {
        if (m.line?.id !== next.id) {
            m.since = g.t;
            m.changes++
        }
        m.line = next
    }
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
