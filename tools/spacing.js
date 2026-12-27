// How far apart do the robots stay on screen? Two that overlap read as one, so this must stay above 1.
// Run: node tools/spacing.js   Debug it in WebStorm with the "Robot spacing" configuration.
import {start, move, tick} from '../rules.js'
import {init} from '../match.js'

const WIDTH = 2.45, EYE = 15.1
// A robot's place across the picture, and how wide it looks from there.
export const seen = b => ({x: b.x / (EYE - b.z), wide: WIDTH / (EYE - b.z)})

/** Gap between two robots in robot widths. Below 1 they overlap. */
export function gap(a, b) {
    const p = seen(a), q = seen(b)
    return Math.abs(p.x - q.x) / ((p.wide + q.wide) / 2)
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
        const up = g.bots.filter(b => b.dead <= g.t && !(g.t < b.until))
        let near = 9
        for (const a of up) for (const b of up) if (a.i < b.i) {
            const d = gap(a, b)
            if (d < near) near = d

            if (d < worst[g.stage].gap) worst[g.stage] = {gap: d, t: g.t, seed, pair: a.kind + ' and ' + b.kind}
        }
        time[g.stage]++
        if (near < 1) close[g.stage]++
    }
    return {worst, overlap: close.map((n, i) => n / time[i])}
}

if (process.argv[1]?.endsWith('spacing.js')) {
    const rows = Array.from({length: 30}, (_, i) => spacing(i + 1))
    console.table([0, 1, 2].map(s => {
        const w = rows.map(r => r.worst[s]).sort((a, b) => a.gap - b.gap)[0]
        return {
            round: s + 1, 'time overlapping': (100 * rows.reduce((n, r) => n + r.overlap[s], 0) / 30).toFixed(1) + '%',
            'closest, in robot widths': +w.gap.toFixed(2), pair: w.pair, seed: w.seed, second: +w.t.toFixed(1)
        }
    }))
}
