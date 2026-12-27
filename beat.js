export function usualGap(gaps) {
    if (gaps.length < 4) return null
    const last = gaps.slice(-8).sort((a, b) => a - b)
    const mid = Math.floor(last.length / 2)
    const median = last.length % 2 ? last[mid] : (last[mid - 1] + last[mid]) / 2
    return Math.max(.55, Math.min(2.2, median))
}

export function readBeat(g) {
    if (!(g.level >= 2)) return null
    const at = usualGap(g.memory.gaps)
    return at === null ? null : {at, from: g.t}
}

const opens = g => Math.max(.25, g.beat.at - .3)

export function chooseGuard(g, target = -1) {
    if (!(g.level >= 2)) return
    if (target >= 0) g.lastTarget = target
    g.previousGuard = g.threwAt == null ? -1 : g.guard
    g.pendingGuard = null
    g.guard = g.shots <= g.restThrough ? -1 : nextLiving(g, g.lastTarget ?? 0)
    syncGuard(g)
}

function nextLiving(g, first) {
    const n = g.bots.length
    for (let j = 0; j < n; j++) {
        const i = (first + j) % n
        if (g.bots[i].dead > g.t) continue
        if (i === g.previousGuard && !g.bots.some(b => b.i !== i && b.dead <= g.t)) return -1
        return i
    }
    return -1
}

// The next choice is locked at the click, but a parry must finish first.
export function syncGuard(g) {
    if (!(g.level >= 2)) return
    const held = g.discs.find(a => a.beat && g.bots[a.guard]?.dead <= g.t)
    if (held) {
        g.pendingGuard = g.pendingGuard ?? g.guard
        g.guard = held.guard
        return
    }
    if (g.pendingGuard != null) {
        g.guard = g.pendingGuard
        g.pendingGuard = null
    }
    if (g.guard < 0 || g.bots[g.guard]?.dead <= g.t) return
    // A fallen guard is covered before the rise: by anyone in round one, so good aim still meets the paddles, later only by the Shield.
    const early = !g.beat || g.threwAt == null || g.t + .4 <= g.threwAt + opens(g)
    g.guard = early ? g.bots.findIndex(b => (g.stage === 0 || b.kind === 'Shield') && b.dead <= g.t) : -1
}

const down = Object.freeze({known: false, at: null, up: 0, block: false})

// The first lift comes in the safe opening and stays up while its sign can be read.
const SHOW = 2.2

export function paddles(g, i) {
    // Timing-only callers (beat-check) have no roster.
    const bot = g.level >= 2 ? g.guard ?? (g.bots ? -1 : 0) : -1
    if (i === undefined) return {...paddles(g, bot), bot}
    if (i < 0 || i !== bot || !g.beat) return down
    if (g.ambush && !g.ambush.done)
        return {known: true, at: g.beat.at, up: 0, block: false}
    const {at} = g.beat
    if (g.threwAt == null) return {known: true, at, up: 0, block: false}
    const start = g.threwAt + opens(g), end = g.threwAt + at + (g.shown === g.threwAt ? SHOW : .45)
    const block = g.t >= start && g.t <= end || g.discs.some(a => a.beat && a.guard === i)
    const up = block ? 1 : g.t < start ? Math.max(0, 1 - (start - g.t) / .35)
        : Math.max(0, 1 - (g.t - end) / .15)
    return {known: true, at, up, block}
}
