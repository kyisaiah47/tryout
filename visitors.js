// Synthetic stress cases only. No fitted visitor distribution.
import {start, move, fire, tick} from './rules.js'
import {init, guarded} from './match.js'

function simulate(seed, style, adapt, spread) {
    let random = seed * 1297
    const draw = () => (random = random * 16807 % 2147483647) / 2147483647
    const g = start();
    init(g, seed, adapt)
    let run = 2, shot = .6 + draw(), index = 0
    const path = [[3, 9, 12, 6], [5, 11, 13], [4, 10, 12, 11, 6], [9], [9]][style]
    while (!g.done) {
        if (g.t >= run) {
            const pad = style === 4 && g.stage === 2 ? (g.watch === 0 ? 11 : 9) : path[index++ % path.length]
            move(g, pad)
            run = g.t + (style < 3 ? [2.8, 4.15, 2][style] : 6) + draw() * .65
        }
        g.hold = style === 1 && shot - g.t < .28
        if (g.t >= shot) {
            const targets = g.bots.filter(b => g.t > b.dead + .15 && !guarded(g, b))
            const b = targets.sort((a, b) => style === 2 ? a.next - b.next : a.hp - b.hp)[0]
            if (b) {
                const error = () => spread * (draw() + draw() + draw() - 1.5) * 2
                fire(g, b.x + error(), b.z + error())
                shot = g.t + (style < 3 ? [.82, 1.08, .96][style] : 1.35) + .45 * draw()
            }
        }
        tick(g, 1 / 60)
    }
    return [+g.won, g.score, g.hits / g.shots, g.traps]
}

for (const spread of [.45, .85]) {
    for (const [style, adapt] of [[0, true], [1, true], [2, true], [3, false], [3, true], [4, true]]) {
        const rows = Array.from({length: 30}, (_, i) => simulate(101 + i, style, adapt, spread))
        console.log(spread, style, adapt, rows[0].map((_, j) => +(rows.reduce((s, row) => s + row[j], 0) / (j ? 30 : 1)).toFixed(3)))
    }
}
