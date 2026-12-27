// Train and test on full simulated bouts. Fit only on decisions observable
// before the target. Hold out entire matches so neighboring throws do not leak.
import {start, move, fire, tick, pads} from './rules.js'
import {init} from './match.js'
import {weights} from './weights.js'
import {writeFileSync} from 'node:fs'

function features(h) {
    return [0, 1, 2].map(i => [h.filter(v => v === i).length / h.length, h.slice(-8).filter(v => v === i).length / 8, Number(h.at(-1) === i)])
}

function probabilities(w, x) {
    const z = x.map(row => Math.exp(row.reduce((s, a, i) => s + a * w[i], 0)))
    return z.map(a => a / z.reduce((sum, n) => sum + n, 0))
}

const fitted = [0, 0, 0], counts = [0, 0, 0, 0]
let total = 0, examples = 0
for (let id = 0; id < 300; id++) {
    let rng = 315 + id * 977
    const random = () => (rng = rng * 16807 % 2147483647) / 2147483647
    const g = start()
    init(g, 1001 + id, false)
    let run = .5, next = .35
    let preferred = id % 3, stay = random(), pace = .65 + random(), history = [], trace = []
    while (!g.done) {
        if (g.t >= run) {
            if (random() < .15) preferred = Math.floor(3 * random())
            const lane = random() < stay ? preferred : Math.floor(random() * 3)
            move(g, 3 + lane + 3 * Math.floor(3 * random()))
            run = g.t + 1.8 + random() * 4
        }
        if (g.t >= next && g.t >= g.lock) {
            const bot = g.bots.find(b => b.dead <= g.t)
            if (bot) {
                const y = pads[g.pad].lane
                trace.push([g.t, y])
                fire(g, bot.x + random() * 1.8 - .9, bot.z)
                next = g.t + pace + random() * .35
            }
        }
        tick(g, 1 / 60)
    }
    // Predict the dominant lane of the next ten seconds at actual read cadence.
    for (let t = 10; t < g.t - 9.99; t += 10) {
        history = trace.filter(([sec]) => sec >= t - 10 && sec < t).map(row => row[1])
        const future = trace.filter(([sec]) => sec >= t && sec < t + 10).map(row => row[1])
        const tally = features(future).map(row => row[0])
        const y = tally.indexOf(Math.max(...tally))
        if (history.length >= 3 && future.length && tally.filter(v => v === tally[y]).length === 1) {
            const x = features(history), p = probabilities(fitted, x)
            if (id < 240) {
                ++examples
                x.forEach((row, i) => row.forEach((a, k) => fitted[k] += .015 * a * (Number(i === y) - p[i])))
            } else {
                ++total
                ;[x.map(r => r[0]), x.map(r => r[2]), probabilities(weights, x), p].forEach((values, k) => counts[k] += Number(values.indexOf(Math.max(...values)) === y))
            }
        }
    }
}
console.log({
    examples,
    total,
    mostUsed: counts[0],
    last: counts[1],
    original: counts[2],
    fitted: counts[3],
    coefficients: fitted
})
if (process.argv.includes('--save')) writeFileSync('trajectory-weights.js', 'export const weights=' + JSON.stringify(fitted) + '\n')
