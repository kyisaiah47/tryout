import {start, move, fire, tick} from './rules.js'
import {init, guarded} from './match.js'

export function play(seed, style, adapt = true) {
    let g = start();
    init(g, seed, adapt)
    let next = 0, run = 0, k = 0
    while (!g.done) {
        if (g.t >= run) {
            let paths = [[3, 9, 12, 6], [5, 11, 13], [4, 10, 12, 11, 6], [9], [9], [9]]
            let a = paths[style]
            move(g, style === 5 && g.stage === 2 ? (g.watch === 0 ? 11 : 9) : style === 4 && g.stage === 2 ? 11 : a[k++ % a.length])
            run = g.t + [2.8, 4.15, 2, 6, 6, 6][style]
        }
        g.hold = style === 1 && next - g.t < .23
        if (g.t >= next) {
            let b = g.bots.filter(b => g.t > b.dead && !guarded(g, b)).sort((a, b) => style === 2 ? a.next - b.next : a.hp - b.hp)[0]
            if (b) {
                fire(g, b.x + .24 * Math.sin(seed + g.t), b.z);
                next = g.t + [.94, 1.24, 1.12, 1.56, 1.56, 1.56][style]
            }
        }
        tick(g, 1 / 60)
    }
    return [Number(g.won), g.score, g.downs, g.hits, g.t, g.traps, g.reads.length]
}

for (let i = 0; i < 6; i++) for (let a of i === 3 ? [true, false] : [true]) {
    let rows = Array.from({length: 30}, (_, j) => play(j + 1, i, a));
    console.log(i, a, rows[0].map((_, k) => Math.round(rows.reduce((s, r) => s + r[k], 0) * (k ? 1 / 30 : 1) * 10) / 10))
}
for (let style = 0; style < 3; style++) {
    let top = 0;
    for (let j = 1; j <= 30; j++) {
        let scores = [0, 1, 2].map(i => play(j, i)).map(r => r[0] * r[1]);
        if (scores[style] === Math.max(...scores)) top++
    }
    console.log(style, "top", top)
}
