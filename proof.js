// Scripted strategies on fixed seeds. They see exact robot positions, so they test rules, not people.
import {start, move, fire, tick} from './rules.js'
import {init, guarded} from './match.js'

export const names = ['Entry', 'Precision', 'Flank', 'Stay left', 'Switch once', 'Answer each read', 'Set and break habit']
const paths = [[3, 9, 12, 6], [5, 11, 13], [4, 10, 12, 11, 6], [9, 6], [9, 6], [9, 6], [9, 6]]
const pace = [2.8, 4.15, 2, 5, 5, 5, 5], rate = [.94, 1.24, 1.12, 1.56, 1.56, 1.56, 1.56]
const right = [11, 8]

// spread: aim error in metres. dodge: ducks before an incoming throw, after a human-sized delay.
export function play(seed, style, {adapt = true, dodge = true, spread = .24} = {}) {
    let random = seed * 1297 + style
    const draw = () => (random = random * 16807 % 2147483647) / 2147483647
    const g = start();
    init(g, seed, adapt)
    let next = 0, run = 0, k = 0, was = false
    while (!g.done) {
        // The habit breaker never looks at the prediction. It only knows the announced clock.
        const since = g.nextRead - g.t,
            side = g.stage < 2 ? 0 : style === 4 ? 1 : style === 5 ? +(g.watch === 0) : style === 6 ? +(since > 5) : 0
        const danger = dodge && g.bots.some(b => b.dead <= g.t && b.next - g.t < .32)
        // Ducking does not stop a close Rusher or a revealed throw, so a dodger runs before it lands.
        const chased = dodge && !g.move && g.bots.some(b => b.dead <= g.t && b.next - g.t > .5 && b.next - g.t < .62 && (b.kind === 'Rusher' && Math.abs(b.x - g.x) < 3.4 || b.kind !== 'Spotter' && g.expose > b.next))
        if (g.t >= run || side !== was || chased) {
            if (!danger) {
                const a = side ? right : paths[style];
                move(g, a[k++ % a.length]);
                run = g.t + pace[style];
                was = side
            }
        }
        g.hold = !danger && style === 1 && next - g.t < .23
        if (g.t >= next && !danger) {
            const b = g.bots.filter(b => g.t > b.dead && !guarded(g, b)).sort((a, b) => style === 2 ? a.next - b.next : a.hp - b.hp)[0]
            if (b) {
                const miss = () => spread * (draw() + draw() + draw() - 1.5) * 2
                fire(g, b.x + miss(), b.z + miss());
                next = g.t + rate[style] + .2 * draw()
            }
        }
        tick(g, 1 / 60)
    }
    return {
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

export const seeds = Array.from({length: 30}, (_, i) => i + 1)

export function sum(style, options) {
    const rows = seeds.map(s => play(s, style, options)), out = {}
    for (const key in rows[0]) {
        const total = rows.reduce((n, r) => n + r[key], 0);
        out[key] = key === 'wins' ? total : +(total / rows.length).toFixed(2)
    }
    return out
}

if (process.argv[1]?.endsWith('proof.js')) {
    const table = {}
    const row = (label, style, options) => table[label] = sum(style, options)
    for (const [aim, spread] of [['sharp', .24], ['shaky', .8]]) {
        names.forEach((name, i) => row(`${aim} | ${name}`, i, {spread}))
        row(`${aim} | Stay left, learning off`, 3, {spread, adapt: false})
        for (const i of [0, 1, 2]) row(`${aim} | ${names[i]}, never dodges`, i, {spread, dodge: false})
    }
    console.table(table)
    const first = [0, 0, 0]
    for (const s of seeds) {
        const scores = [0, 1, 2].map(i => play(s, i)).map(r => r.wins * r.score);
        first[scores.indexOf(Math.max(...scores))]++
    }
    console.log('First places, sharp aim:', names.slice(0, 3).map((n, i) => n + ' ' + first[i]).join(', '))
}
