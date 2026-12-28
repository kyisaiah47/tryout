import {pads, clamp, settings} from './rules.js'
import {paddles} from './beat.js'
import {guarded, habit, learning, expect, EYE_LESSON, REACH} from './match.js'

// One instruction at a time. This module decides what the arrow points at and what the player should read next.
// Pictures follow the game at once. Words are rare: each is said once, and none is replaced before it can be read.
// It has no DOM, so the tests can replay a whole match and count the changes.
export const LANES = ['left', 'middle', 'right']

// After a hit the sign says what did it and how to avoid it.
const ouch = {
    up: 'You stood up too long. <b>Let go to hide</b>',
    run: 'They hit you running. <b>Run after they throw</b>',
    seen: 'The Spotter saw you. <b>Hit it first</b>',
    close: 'The red robot got close. <b>Hit it early</b>',
    throw: 'Hit while throwing. <b>Wait for their shot</b>',
    still: 'You stayed too long. <b>Keep moving</b>',
    route: 'They knew your next stop. <b>Run elsewhere</b>'
}

/** The one new trick of each later level, as the sign says it. */
export const TRICKS = {2: 'New trick: <b>They learn when you throw</b>', 3: 'New trick: <b>They learn where you run</b>'}

/** The cover with the red ring on it, while the robots wait there. The sign never sends anyone to it. */
const ringed = g => g.ambush && !g.ambush.done ? g.ambush.pad : -1

export const attacking = (g, b) => b.dead <= g.t && b.next - g.t < .65

/** The core is open and nobody has taken it yet. */
export const coreOpen = g => g.stage === 0 && !g.claim && g.hits > 2 && !(learning(g) && !g.volley?.done)

// Seconds a person needs to see "Go!" and click. It never lights up for less.
const NOTICE = .7

/** Would a run to the core, started now, arrive before the next throw? */
export function safe(g, spare = 0) {
    // Never while a robot is winding up, even for a short run: the sign says after the throw.
    const run = Math.max(.7, Math.hypot(pads[10].x - g.x, pads[10].z - g.z) / settings.sprint + settings.slide + .1) + spare
    return !g.bots.some(b => b.dead < g.t + run && Math.max(b.next, b.dead) < g.t + run) && !(g.hurt > g.t + .4)
}

/** Nearest cover worth running to, preferring one that is closer to the core. */
export function escape(g) {
    let best = -1, cost = Infinity
    pads.forEach((p, i) => {
        const d = Math.hypot(p.x - g.x, p.z - g.z)
        // Never send the player onto the red lane.
        if (i === g.pad || i === ringed(g) || d < 1.4 || g.stage === 2 && p.lane === g.watch) return
        const c = d + (p.z > g.z + .3 ? 3 : 0) + (g.stage === 0 && !g.gear && i > 2 && i < 6 ? -4 : 0)
        if (c < cost) {
            cost = c;
            best = i
        }
    })
    return best
}

/** Closest cover out of the red robot's reach, never in the red lane. */
function clear(g, b) {
    let best = -1, cost = Infinity
    pads.forEach((p, i) => {
        const d = Math.hypot(p.x - g.x, p.z - g.z)
        if (i !== g.pad && i !== ringed(g) && Math.abs(p.x - b.x) >= REACH + .3 && !(g.stage === 2 && p.lane === g.watch) && d < cost) {
            cost = d;
            best = i
        }
    })
    return best
}

function wanted(g, m) {
    const t = g.t, near = g.bots.map((b, i) => [b, i]).filter(([b]) => b.dead <= t)
    // Point at a robot that is not hidden behind the core.
    // Nor at the one that is lifting its paddles.
    const free = near.filter(([, i]) => !paddles(g, i).up)
    const open = free.find(([b]) => !guarded(g, b) && Math.abs(b.x) > 1.7) || free.find(([b]) => !guarded(g, b)) || free[0]
    if (g.warning && !g.move) return {
        id: 'move', topic: 'stay', urgent: true, text: 'Move! <b>Click the circle</b>',
        pad: coreOpen(g) && safe(g) ? 10 : escape(g), left: g.remaining
    }
    if (g.hold && g.peek > .3 && near.some(([b]) => attacking(g, b))) return {id: 'duck', topic: 'up', urgent: true, text: 'Let go <b>to hide!</b>'}
    // "Throw now" must be true for as long as it takes to read and throw: nobody else may be about to fire.
    if (g.rewardUntil > t && !(g.hurt > t) && (m.words.id === 'fooled' || !near.some(([b]) => b.next - t < 1.5)))
        return {id: 'fooled', win: true, text: 'You fooled them! <b>Throw now!</b>', left: g.rewardUntil - t, bot: open?.[1]}
    if (g.hitBy?.why === 'eye' && g.volley && !g.volley.done) return {id: 'eye', text: '', pad: leave(g, g.volley.lane)}
    // In Clutch the red lane comes before what hit you: leaving it is the answer to both.
    // Once they run for another lane, they have done it and the sign moves on.
    if (g.stage === 2 && pads[g.move ? g.move.id : g.pad].lane === g.watch) return {id: 'switch', text: 'They expect you here. <b>Switch lanes!</b>', pad: feint(g)}
    // What hit you, with the arrow on the robot that did it. An open core comes first: one clear order until it is taken.
    const going = coreOpen(g)
    // Cover does not stop the red robot up close. Say so while there is still time to run, with the circle to run to.
    const chaser = g.stage && !g.move && !(g.hurt > t) && !(g.lock > t) && near.find(([b]) => b.kind === 'Rusher' && Math.abs(g.x - b.x) < REACH && b.next - t < 1.9)
    if (chaser) return {id: 'near', topic: 'close', urgent: true, text: 'The red robot is close. <b>Run!</b>', pad: clear(g, chaser[0])}
    // A ring is a danger still to come, so the first one is explained before what already happened.
    const ring = ringed(g) >= 0 && {id: 'ring', topic: 'ring', text: 'They wait at the red ring. <b>Run elsewhere!</b>', pad: m.said.has('ring') && m.words.id !== 'ring' ? -1 : away(g)}
    if (ring && (!m.said.has('ring') || m.words.id === 'ring')) return ring
    if (!going && g.hitBy && g.hitBy.why !== 'eye' && t >= g.hitAt && t < g.hitAt + 2.6) return {
        id: 'ouch-' + g.hitBy.why, topic: {up: 'up', run: 'run', still: 'stay', close: 'close'}[g.hitBy.why], text: ouch[g.hitBy.why],
        bot: g.hitBy.why === 'seen' ? g.bots.findIndex(b => b.kind === 'Spotter') : g.hitBy.bot, culprit: true
    }
    if (!going && m.blocked > t) return {id: 'blocked', text: 'It has a shield. <b>Throw from another side</b>'}

    // The rule that decides round 2. It waits for a free sign, so everybody gets to read it.
    if (g.stage === 1 && g.core > 0 && (t < 43.5 || t < 50 && !m.said.has('drain'))) return {id: 'hold', topic: 'drain', text: 'Every robot throw drains the core. <b>Hit them first!</b>', core: true}
    // Once, when more than half of the power is gone. It asks for a throw, so it never starts under fire.
    if (g.stage && g.core < 50 && g.core > 0 && (m.words.id === 'low' || !m.said.has('low') && !(g.hurt > t) && !near.some(([b]) => attacking(g, b))))
        return {id: 'low', text: g.stage === 2 ? 'Core low! <b>If it goes dark, you lose</b>' : 'Core low! <b>Hit robots before they throw</b>', bot: open?.[1]}

    // What the last round is about. A dark core cannot be lit again, so from then on only points are left.
    if (g.stage === 2 && g.core > 0 && !g.trapReady && !m.said.has('low') && (m.words.id === 'stake' || !m.said.has('stake'))) return {id: 'stake', text: 'Last round! <b>If the core goes dark, you lose</b>', bot: open?.[1]}
    if (g.stage && !(g.core > 0) && (m.words.id === 'dark' || !m.said.has('dark'))) return {id: 'dark', text: 'Core lost! <b>Play on for points</b>', bot: open?.[1]}

    // Later levels have one new thing to learn, so it speaks first: the ring and where to run, then the paddles.
    // A line that sends somebody to throw waits while a robot is throwing.
    if (g.level > 1) {
        const under = near.some(([b]) => b.next - t < 1.3)
        if (ring) return ring
        if (!going && m.lost && t < m.lost + 2.6) return {id: 'newroute', win: true, text: 'They guessed wrong. <b>Keep changing covers!</b>'}
        const p = paddles(g)
        if (!g.shots) return {id: 'throw', text: TRICKS[g.level], bot: open?.[1]}
        if (!going && t < m.batted + 2.6) return {id: 'onbeat', topic: 'beat', text: 'They knew when. <b>Wait for the drop</b>'}
        if (!going && !under && p.up > 0 && !m.said.has('beat')) return {id: 'beat', text: free.length ? 'Paddles up! <b>Hit another robot</b>' : 'Paddles up! <b>Wait, then throw</b>', bot: open?.[1]}
        if (!going && m.broke && t < m.broke + 2.6) return {id: 'offbeat', win: true, text: 'You changed your timing. <b>Keep doing it!</b>'}
    }
    if (g.stage === 0 && g.level > 1 && g.hits < 3 && !g.claim) return {id: 'hits', tip: true, text: '<b>Hit robots</b> to open the core', bot: open?.[1]}
    if (g.stage === 0) {
        if (!g.hits && !g.claim) return {id: 'throw', text: '<b>Click the robot</b> to throw', bot: open?.[1]}
        if (!m.moved && !(g.level > 1)) return {id: 'dodge', text: '<b>Click the circle</b> to run there', pad: 3 + (g.seed % 2 ? 2 : 0)}
        // The eye opens only once this player has a habit, at the moment the robots turn to that lane.
        // At least two robots must be up, so there is someone to see turning.
        const eye = habit(g), here = pads[g.pad].lane
        if (!m.eyed && !(g.level > 1) && !g.claim && !m.said.has('run') && !g.move && eye.sure > .55 && eye.lane === here && g.history.length > 3 && near.length > 1
            // The line before it has been read.
            && t - m.words.at >= READ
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
        if (g.claim) {
            if (t < m.claimed + EYE_LESSON) return {id: 'mine', topic: 'hold', win: true, text: 'The core is yours! <b>Keep its light on</b>'}
            if (!g.gear && t < 37) return {id: 'gadget', tip: true, text: '<b>Run to a gadget.</b> Each one helps you', gadget: true}
            return {id: 'play', text: ''}
        }
        // Throw, run and the eye come first. The arrow is enough, unless the player stopped throwing.
        if (learning(g) && !m.fled) return {id: 'each', tip: true, text: g.t - m.threw > 4 ? '<b>Click each robot</b> that pops up' : '', bot: open?.[1]}
        if (going) return {id: 'core', topic: 'run', text: 'Win the golden core: at Go, <b>click its ring</b>', core: true, safe: m.go = safe(g, m.go ? 0 : NOTICE)}
        return {id: 'hits', tip: true, text: '<b>Hit robots</b> to open the core', bot: open?.[1]}
    }
    if (g.stage === 1) {
        if (!g.gear && t < 53) return {id: 'gadget', tip: true, text: '<b>Run to a gadget.</b> Each one helps you', gadget: true}
        // By Level 3 they have met the red lane twice.
        if (t > 79 && !(g.level > 2)) return {id: 'habit', tip: true, text: t < 84 ? 'Throw from one lane. <b>In round 3, switch!</b>' : ''}
        // The finer skill waits until they have held the core for a while.
        if (!g.peeked && t > 53 && t < 62) return g.hold
            ? {id: 'steady', text: 'Drag onto a robot. <b>Let go to hide</b>', bot: open?.[1]}
            : {id: 'peek', tip: true, text: '<b>Hold down on yourself</b> for a sharp throw', self: true}
        return {id: 'play', text: ''}
    }
    // One rule in Clutch: the red lane is where they expect you.
    // While the word about the last throw is still up, the sign does not cheer the next one on.
    // Nor does it call for a throw while the player is hurt or a robot is aiming.
    const calm = !(g.hurt > t) && !near.some(([b]) => attacking(g, b))
    return g.trapReady && !(t < (g.hush || 0)) && calm
        ? {id: 'strike', text: 'They look the wrong way. <b>Throw!</b>', bot: open?.[1]}
        : {id: 'teach', tip: true, text: m.said.has('strike') || m.said.has('fooled') ? '' : 'Avoid the red lane. <b>Hit all three robots</b>', bot: open?.[1]}
}

/** Closest cover outside one lane. */
function leave(g, lane, not = -1) {
    let best = -1, cost = Infinity
    pads.forEach((p, i) => {
        const d = Math.hypot(p.x - g.x, p.z - g.z)
        if (p.lane !== lane && i !== not && i !== ringed(g) && d < cost) {
            cost = d;
            best = i
        }
    })
    return best
}

/** Closest cover that is neither ringed nor, in the last round, in the red lane. */
const away = g => leave(g, g.stage === 2 ? g.watch : -1, g.pad)

/** Closest cover in a lane the robots are not watching. */
export const feint = g => leave(g, g.watch)

// Seconds a line needs to be read, seconds of quiet before a mere tip, and when a tip has been up long enough.
export const READ = 2
const QUIET = 3.5, KEEP = 5
// These wait for the player. Every line gets its reading time, even if the player is faster.
const patient = new Set(['throw', 'dodge', 'eye', 'core', 'move', 'switch', 'near'])
// Two reasons to leave the same spot. The line stays for as long as the circle asks for the run.
const leaving = new Set(['move', 'switch', 'near'])
const same = (a, b) => a === b || leaving.has(a) && leaving.has(b)
// What matters most right now goes alone: first danger, then the open way to the core, then everything else.
// These lines ask for a throw or talk about one, so they leave the sign when one of those two comes.
const yields = new Set(['beat', 'onbeat', 'offbeat', 'newroute'])
const NONE = {id: '', text: '', at: -9}
// What the core needs can wait. A danger takes the sign from these lines at once.
const gives = new Set(['mine', 'hold', 'low', 'stake', 'dark'])
export const danger = line => !!line.urgent || line.id === 'switch' || line.id === 'ring' || /^ouch/.test(line.id)
/** Seconds the power bar keeps the sign when a throw drains the core for the first time. */
export const BLINK = 1.4

/** Decides when a line is said. A line that is over leaves an empty sign, never the next line too soon. */
function speak(g, m, next) {
    const t = g.t, age = t - m.words.at, topic = next.topic || next.id
    const aimed = g.bots.some(b => attacking(g, b))
    if (yields.has(m.words.id) && (m.words.id !== 'onbeat' && aimed || next.urgent || next.id === 'core' && next.safe)) {
        // Too short to be read, so it may come back once.
        const id = m.words.id === 'onbeat' ? 'beat' : m.words.id
        if (age < 1.2 && id !== 'newroute' && !m.again.has(id)) {
            m.again.add(id)
            m.said.delete(id)
        }
        m.words = {...NONE, at: next.urgent ? t - READ : m.words.at}
    }
    if (yields.has(next.id) && aimed) return
    if (gives.has(m.words.id) && next.text && danger(next) && !(m.said.has(topic)) && !(next.left < 1.2)) {
        // Too short to be read, so it may come back once.
        if (age < READ && !m.again.has(m.words.id)) {
            m.again.add(m.words.id)
            m.said.delete({mine: 'hold', hold: 'drain'}[m.words.id] || m.words.id)
        }
        m.words = {...NONE, at: t - READ}
        return speak(g, m, next)
    }
    // The first throw that costs power: the bar behind the words is the news now.
    const drained = !!g.drained?.at && t < g.drained.at + BLINK
    if (drained && m.words.text && age >= READ && !danger(m.words)) m.words = {...NONE, at: m.words.at}
    // They clicked the robot and hit it, so the sign goes on with the arrow.
    if (m.words.id === 'throw' && !(g.level > 1) && g.hits && next.id !== 'throw') {
        m.words = {...NONE, at: Math.min(m.words.at, t - READ)}
        return speak(g, m, next)
    }
    // Done is read: the order goes as soon as the player has followed it.
    if (m.words.id === 'move' && !g.move && g.pad !== m.words.pad && !leaving.has(next.id) || m.words.id === 'gadget' && g.gear)
        m.words = {...NONE, at: m.words.at}
    if (m.words.text && (!same(next.id, m.words.id) && age >= READ || age >= KEEP && !patient.has(m.words.id)))
        m.words = {...NONE, at: m.words.at}
    if (!next.text || m.words.text || drained && !danger(next) || age < (next.tip ? QUIET : READ) || next.left < 1.2) return
    // Said once. Only a player who has not hit anything yet hears the first line again.
    if (m.said.has(topic) && next.id !== 'throw') return
    // Nothing talks over the way to the core.
    if (next.id === 'move' && coreOpen(g)) return
    m.said.add(topic)
    m.words = {id: next.id, text: next.text, at: t, pad: g.pad, urgent: !!next.urgent, win: !!next.win}
    m.changes++
}

export function coach(g) {
    const m = g.coach ??= {said: new Set(), again: new Set(), words: NONE, blocked: 0, moved: 0, threw: 0, shots: 0, changes: 0, held: 0}
    if (g.event === 'FLANK THE SHIELD') m.blocked = g.t + 2.2
    if (g.event === 'THEY SAW IT COMING') g.hush = g.t + 1.35
    if (g.event === 'ON THE BEAT') m.batted = g.t
    if (g.event === 'BEAT BROKEN') m.broke = g.t
    if (g.event === 'NEW ROUTE') m.lost = g.t
    if (g.shots !== m.shots) {
        // Throws while the core is theirs to hold. The losing card shows this number.
        if (g.stage === 1) m.held += g.shots - m.shots
        m.shots = g.shots;
        m.threw = g.t
    }
    if (!m.moved && (g.move || g.visits?.some(Boolean))) m.moved = Math.max(g.t, .01)
    if (g.claim) m.claimed ??= g.t
    // The lesson ends when they duck again, so both halves get read.
    if (g.peek > .8) m.peeking = true
    if (m.peeking && !g.hold) g.peeked = true
    const next = wanted(g, m)
    speak(g, m, next)
    const {id, text, urgent, win} = m.words
    m.line = {...next, text, urgent: !!text && urgent, win: !!text && win}
    // The picture agrees with the words: no arrow on a robot while the sign says to wait, and gadgets for as long as it names them.
    if (text.includes('Wait, then throw') && paddles(g).up) m.line.bot = -1
    if (id === 'gadget' && !g.gear) m.line.gadget = true
    return m.line
}

/** The same plate on the second screen, written for people who are watching. */
export function watching(g) {
    if (g.rewardUntil > g.t) return {id: 'fooled', win: true, text: 'They fooled the robots!'}
    if (g.level > 2 && g.ambush && !g.ambush.done) return {id: 'ring', text: 'The robots know <b>where they run next</b>'}
    if (g.level > 1 && g.stage < 2 && g.beat) return {id: 'beat', text: 'The robots know <b>when they throw</b>'}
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
