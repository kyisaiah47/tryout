export const names = ['Guest', 'Comet', 'Kite', 'Mango', 'Otter', 'Pixel', 'Orbit', 'Neon', 'Flash', 'Mint', 'Nova', 'Rocket']
export const day = () => new Date().toDateString()

export function result(g) {
    const delays = [...(g.delays || [])].sort((a, b) => a - b)
    const accuracy = Math.round(g.hits / Math.max(1, g.shots) * 100)
    const median = delays.length ? Math.round((delays[Math.floor((delays.length - 1) / 2)] + delays[Math.floor(delays.length / 2)]) * 500) : null
    const role = g.traps || g.surprise >= 5 || g.escapes >= 5 ? 'Playmaker' : g.steadyHits >= g.hits * .34 && g.hits || accuracy >= 85 && g.shots >= 5 && g.long > 4 ? 'Sharpshooter' : 'Entry'
    const lane = g.reads[0]?.lane
    return {
        role,
        level: g.level || 1,
        accuracy,
        median,
        score: g.score,
        won: g.won,
        surprises: g.surprise,
        habit: g.shots === 0 ? 'None yet' : g.long > 8 ? 'Long peeks' : lane == null ? 'No read' : ['Left lane', 'Middle lane', 'Right lane'][lane],
        day: day()
    }
}

// Hiding is right against most throws, but not against all of them. So the advice follows what hit this player most.
const tries = {
    run: 'run after they throw.',
    throw: 'wait for their shot, then throw.',
    up: 'let go to hide.',
    seen: 'hit the orange Spotter first.',
    close: 'hit the red robot early.',
    still: 'change cover sooner.',
    route: 'run to a different cover.'
}
const words = ['No', 'One', 'Two', 'Three', 'Four']

/** Why a match was lost: the biggest cause and one thing to try. Counted in this match, never guessed. */
export function loss(g) {
    if (g.won) return null
    if (g.core > 0) {
        const up = g.bots.filter(b => b.hp > 0).length
        return {cause: 'time', why: `${words[up]} robot${up === 1 ? ' was' : 's were'} still up.`, next: 'Next time, throw faster in round 3.'}
    }
    const {throws, hits, late, times, why} = g.drained
    if (late && late >= Math.max(throws, hits)) return {cause: 'late', why: 'Your core started at 40%.', next: 'Next time, take it in round 1.'}
    if (throws >= hits) {
        // The tip never contradicts the numbers beside it: only a player who missed a lot hears about aim.
        const {accuracy, median} = result(g)
        const card = {cause: 'throws', why: 'Robots kept throwing, and that drained your core.'}
        if (accuracy < 60) return {...card, next: 'Next time, click right on the robots.'}
        if (median > 1200) return {...card, next: 'Next time, throw as soon as they appear.'}
        // Perfect aim says nothing here. The number that lost the match stands on the card instead.
        const held = g.coach?.held || 0
        return {...card, next: 'Next time, stop them: throw more in round 2.', stat: [String(held), `throw${held === 1 ? '' : 's'} in|round 2`]}
    }
    const most = Object.keys(why).sort((a, b) => why[b] - why[a])[0], all = g.downs
    return {
        cause: 'hits',
        why: all === times ? `You were hit ${times} times, and each hit drained the core.` : `You were hit ${all} times, and ${times} hits drained the core.`,
        next: 'Next time, ' + tries[most]
    }
}

/** How the list is sorted, in the words that stand on it. */
export const ORDER = 'Highest level first, then points'
const higher = (a, b) => (b.level || 1) - (a.level || 1) || b.score - a.score

/** Later levels pay more and need a win to get there, so points only compare inside one level.
 * A visitor has one line, with their best match, however many levels they play. */
export function rank(rows, row) {
    const today = rows.filter(x => x.day === day()), before = today.find(x => x.id === row.id)
    const best = before && higher(before, row) < 0 ? before : row
    return [...today.filter(x => x.id !== row.id), {
        ...best,
        name: names.includes(row.name) ? row.name : 'Guest'
    }].sort(higher).slice(0, 10)
}

/** "One level per turn" for a busy booth. The link sets it, the computer remembers it, no connection needed. */
export function oneLevel(search, store) {
    const asked = new URLSearchParams(search).get('turn')
    try {
        if (asked === 'one' || asked === 'all') store.setItem('court-turn', asked)
        return store.getItem('court-turn') === 'one'
    } catch {
        return asked === 'one'
    }
}

export function take(g) {
    const {
        t,
        x,
        z,
        peek,
        move,
        slide,
        pad,
        lock,
        stage,
        bots,
        core,
        score,
        discs,
        burst,
        hits,
        shots,
        gear,
        tell,
        reads,
        nextRead,
        warning,
        remaining,
        hurt,
        expose,
        claim,
        hold
    } = g
    return {
        level: g.level,
        beat: g.beat && {...g.beat},
        guard: g.guard,
        ambush: g.ambush && {...g.ambush},
        threwAt: g.threwAt,
        trapReady: g.trapReady,
        watch: g.watch,
        streak: g.streak,
        clumsy: g.clumsy,
        hitAt: g.hitAt,
        started: g.started,
        done: g.done,
        won: g.won,
        rewardUntil: g.rewardUntil,
        volley: g.volley && {...g.volley},
        decoy: g.decoy && {...g.decoy},
        history: g.history.slice(-30),
        t,
        x,
        z,
        peek,
        move,
        slide,
        pad,
        lock,
        stage,
        bots: bots.map(b => ({...b, dead: Number.isFinite(b.dead) ? b.dead : 999})),
        core,
        score,
        discs: discs.slice(),
        burst: burst && {...burst},
        hits,
        shots,
        gear,
        tell,
        reads,
        nextRead,
        warning,
        remaining,
        hurt,
        expose,
        claim,
        hold
    }
}
