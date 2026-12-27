// How far apart do the robots stay on screen? Two that overlap read as one, so this must stay above 1.
// Run: node tools/spacing.js   Debug it in WebStorm with the "Robot spacing" configuration.
import {start, move, tick} from '../rules.js'
import {init, depth, ROOM} from '../match.js'

/** Gap between two robots, where 1 means their arms and shields just meet. Below 1 they overlap.
 * The room each one needs was measured on the drawn robots with tools/overlap.mjs. */
export function gap(a, b) {
    return Math.abs(a.x / depth(a.z) - b.x / depth(b.z)) / (ROOM[a.kind] + ROOM[b.kind])
}

export function spacing(seed) {
    const g = start(), worst = [0, 1, 2].map(() => ({gap: 9})), time = [0, 0, 0], close = [0, 0, 0]
    init(g, seed)
    let run = 3, k = 0
    while (!g.done) {
        if (g.t > run) {
            move(g, [3, 7, 11, 4][k++ % 4])
            run = g.t + 3
        }
        tick(g, 1 / 60)
        const up = g.bots.filter(b => b.dead <= g.t)
        let near = 9
        for (const a of up) for (const b of up) if (a.i < b.i) {
            const d = gap(a, b)
            if (d < near) near = d

            if (d < worst[g.stage].gap) worst[g.stage] = {gap: d, t: g.t, seed, pair: a.kind + ' and ' + b.kind}
        }
        time[g.stage]++
        if (near < .97) close[g.stage]++
    }
    return {worst, overlap: close.map((n, i) => n / time[i])}
}

if (process.argv[1]?.endsWith('spacing.js')) {
    const rows = Array.from({length: 30}, (_, i) => spacing(i + 1))
    console.table([0, 1, 2].map(s => {
        const w = rows.map(r => r.worst[s]).sort((a, b) => a.gap - b.gap)[0]
        return {
            round: s + 1, 'time overlapping': (100 * rows.reduce((n, r) => n + r.overlap[s], 0) / 30).toFixed(1) + '%',
            'closest, 1 is touching': +w.gap.toFixed(2), pair: w.pair, seed: w.seed, second: +w.t.toFixed(1)
        }
    }))
}
