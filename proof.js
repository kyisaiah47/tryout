import {coach} from './coach.js'
import {paddles} from './beat.js'
// Scripted strategies on fixed seeds. They see exact robot positions, so they test rules, not people.
import {start, move, fire, tick, pads} from './rules.js'
import {init, guarded, REACH} from './match.js'

export const names = ['Entry', 'Precision', 'Flank', 'Stay left', 'Switch once', 'Answer each read', 'Set and break habit']
const paths = [[3, 9, 12, 6], [5, 7, 11, 4], [4, 10, 12, 11, 6], [9, 6], [9, 6], [9, 6], [9, 6]]
const pace = [2.8, 4.15, 2, 5, 5, 5, 5], rate = [.94, 1.24, 1.12, 1.56, 1.56, 1.56, 1.56]
const right = [11, 8]

// spread: aim error in metres. dodge: ducks before an incoming throw, after a human-sized delay.
export function play(seed, style, options = {}) {
    if (!options.visit) return match(seed, style, options)
    const memory = options.memory ?? {gaps: []}
    for (let level = 1; level < (options.level ?? 1); level++)
        match(seed, style, {...options, level, memory})
    return match(seed, style, {...options, memory})
}

function match(seed, style, {visit, route = 'same', adapt = true, dodge = true, spread = .24, human = false, level = 1, memory, rhythm = 'same'} = {}) {
    let random = seed * 1297 + style
    const draw = () => (random = random * 16807 % 2147483647) / 2147483647
    const g = start();
    init(g, seed, adapt, {level, memory})
    if (visit) g.lesson = true
    let went = false, ring, avoidAt
    let reaction = seed * 3571 + style
    const look = () => (reaction = reaction * 16807 % 2147483647) / 2147483647
    let attention = seed * 7919 + style
    const notice = () => (attention = attention * 16807 % 2147483647) / 2147483647
    let reactAt = null, noticedShot = -1
    let next = 0, run = 0, k = 0, was = false, seen = 0, threat = null, notices = true, late = 0
    const past = []
    while (!g.done) {
        // The habit breaker never looks at the prediction. It only knows the announced clock.
        const since = g.nextRead - g.t,
            side = g.stage < 2 ? 0 : style === 4 ? 1 : style === 5 ? +(g.watch === 0) : style === 6 ? +(since > 5) : 0
        // A person needs 0.25 to 0.5 s to see a throw coming and misses about one in six.
        const incoming = g.bots.find(b => b.dead <= g.t && b.next - g.t < (human ? .65 : .32))
        if (incoming && threat !== incoming.next) {
            threat = incoming.next;
            seen = g.t;
            late = .25 + .25 * draw();
            notices = draw() > .16
        }
        const danger = dodge && !!incoming && (!human || notices && g.t - seen > late)
        // They also aim at where the robot was a moment ago.
        if (human) {
            past.push(g.bots.map(b => [b.x, b.z, b.dead]));
            if (past.length > 13) past.shift()
        }
        // Ducking does not stop a close Rusher or a revealed throw, so a dodger runs before it lands.
        const chased = dodge && !g.move && g.bots.some(b => b.dead <= g.t && b.next - g.t > .5 && b.next - g.t < .62 && (b.kind === 'Rusher' && Math.abs(b.x - g.x) < REACH + .4 || b.kind !== 'Spotter' && g.expose > b.next))
        if (route === 'answer' && g.ambush && ring !== g.ambush) {
            ring = g.ambush
            avoidAt = look() < 1/6 ? Infinity : ring.from + .25 + .25 * look()
        }
        if (!went && !g.move && g.coach?.line.id === 'core' && g.coach.line.safe) {
            move(g, 10)
            went = true
            run = g.t + pace[style]
        } else if (g.t >= run || side !== was || chased) {
            if (!danger) {
                const a = side ? right : paths[style];
                let id = a[k++ % a.length]
                if (ring && !ring.done && g.t >= avoidAt && id === ring.pad) {
                    const free = i => i !== ring.pad && i !== g.pad && (g.stage !== 2 || pads[i].lane !== g.watch)
                    const distance = i => Math.hypot(g.x - pads[i].x, g.z - pads[i].z)
                    const path = a.slice(k % a.length).concat(a.slice(0, k % a.length))
                    id = path.find(free) ?? pads.map((_, i) => i).filter(free).sort((i,j) => distance(i) - distance(j))[0]
                }
                move(g, id)
                run = g.t + pace[style];
                was = side
            }
        }
        if (rhythm === 'wait') {
            if (noticedShot !== g.shots) reactAt = null
            noticedShot = g.shots
            if (!paddles(g).up) reactAt = null
            else if (reactAt === null) reactAt = notice() < 1 / 6 ? Infinity : g.t + .25 + .25 * notice()
        }
        const waiting = reactAt !== null && g.t >= reactAt
        g.hold = !danger && style === 1 && next - g.t < .23
        if (g.t >= next && !danger) {
            const b = g.bots.filter(b => (!waiting || b.i !== g.guard) && g.t > b.dead + (human ? .3 : 0) && !guarded(g, b)).sort((a, b) => style === 2 ? a.next - b.next : a.hp - b.hp)[0]
            if (!b && waiting) g.hold = false
            if (b) {
                const miss = () => spread * (draw() + draw() + draw() - 1.5) * 2
                const old = human && past[0]?.[g.bots.indexOf(b)], [x, z] = old && old[2] === b.dead ? old : [b.x, b.z]
                // The mouse picks the robot plane. Keep both aim errors for flight.
                const aimX = x + miss(), aimZ = z + miss()
                fire(g, aimX, visit || level >= 2 ? b.z : aimZ, aimZ)
                next = g.t + rate[style] + (human ? .5 : .2) * draw()
            }
        }
        tick(g, 1 / 60)
        if (visit) {
            coach(g)
            g.event = ''
        }
    }
    return {
        ...(level >= 3 ? {rings: g.routes.hit + g.routes.fooled, routeHits: g.routes.hit} : {}),
        wins: +g.won,
        score: g.score,
        downs: g.downs,
        accuracy: g.hits / g.shots,
        streak: g.bestStreak,
        baits: g.traps,
        core: g.core,
        seconds: g.t
    }
}

// Aim error, late reactions and missed warnings. Invented numbers, not measured from people.
export const HUMAN = {spread: .5, human: true}
// node proof.js 120 plays more matches, for numbers that luck moves less.
const cli = process.argv[1]?.endsWith('proof.js')
const levels = cli && process.argv[2] === '--levels'
const count = cli && +process.argv[levels ? 3 : 2] || 30
// A third number skips seeds: --levels 480 480 plays matches that no tuning run has seen.
const skip = levels && +process.argv[4] || 0
export const seeds = Array.from({length: count}, (_, i) => i + 1 + skip)

export function sum(style, options) {
    const rows = seeds.map(s => play(s, style, options)), out = {}
    for (const key in rows[0]) {
        const total = rows.reduce((n, r) => n + r[key], 0);
        out[key] = key === 'wins' ? total : +(total / rows.length).toFixed(2)
    }
    return out
}

if (levels) {
    const table = {}
    const rings = {}
    for (const i of [0, 1, 2, 5]) {
        let resolved = 0, hits = 0
        const row = table[names[i]] = {'1': 0, '2 same': 0, '2 wait': 0, '3 same': 0, '3 wait': 0, '3 both': 0}
        // Branch from identical snapshots, replaying each shared prefix only once.
        for (const seed of seeds) {
            const first = {gaps: []}
            const visit = (level, memory, rhythm, route) => {
                const result = match(seed, i, {...HUMAN, visit: true, level, memory, rhythm, route})
                if (route === 'answer') {
                    resolved += result.rings
                    hits += result.routeHits
                }
                return result.wins
            }
            row['1'] += visit(1, first)
            for (const rhythm of ['same', 'wait']) {
                const second = structuredClone(first)
                row['2 ' + rhythm] += visit(2, second, rhythm)
                if (rhythm === 'wait') row['3 both'] += visit(3, structuredClone(second), rhythm, 'answer')
                row['3 ' + rhythm] += visit(3, second, rhythm)
            }
        }
        rings[names[i]] = {resolved: +(resolved/count).toFixed(2), hits: +(hits/count).toFixed(2)}
    }
    console.log(`HUMAN aim, wins out of ${count}`)
    console.table(table)
    console.log('Level 3, answering both, per match (excluding timeouts)')
    console.table(rings)
} else if (cli) {
    const table = {}
    const row = (label, style, options) => table[label] = sum(style, options)
    for (const [aim, spread] of [['sharp', .24], ['human', .5]]) {
        const human = aim === 'human'
        names.forEach((name, i) => row(`${aim} | ${name}`, i, {spread, human}))
        row(`${aim} | Stay left, learning off`, 3, {spread, human, adapt: false})
        for (const i of [0, 1, 2]) row(`${aim} | ${names[i]}, never dodges`, i, {spread, human, dodge: false})
    }
    console.table(table)
    for (const [aim, options] of [['sharp', {}], ['human', HUMAN]]) {
        const first = [0, 0, 0]
        for (const s of seeds) {
            const scores = [0, 1, 2].map(i => play(s, i, options)).map(r => r.wins * r.score);
            if (Math.max(...scores) > 0) first[scores.indexOf(Math.max(...scores))]++
        }
        console.log(`First places, ${aim} aim:`, names.slice(0, 3).map((n, i) => n + ' ' + first[i]).join(', '))
    }
}
