// Fit a lane predictor on synthetic matches. Features are relative visit
// frequency, recent shot frequency, and last lane. Ground truth is next lane.
import {writeFileSync} from 'node:fs'

let seed = 817, r = () => (seed = seed * 16807 % 2147483647) / 2147483647
let w = [0, 0, 0], hits = 0, base = 0
for (let n = 0; n < 24000; n++) {
    let v = [0, 0, 0], a = [0, 0, 0], fav = n % 3, last = 1, sticky = r(), repeat = r() * .55
    const next = () => r() < repeat ? last : r() < sticky ? fav : Math.floor(r() * 3)
    for (let i = 0; i < 30; i++) {
        last = next();
        v[last]++;
        if (i >= 22) a[last]++
    }
    let y = next(), x = v.map((k, i) => [k / 30, a[i] / 8, +(i === last)])
    let z = x.map(row => Math.exp(row.reduce((s, h, j) => s + h * w[j], 0))), sum = z.reduce((s, h) => s + h)
    if (n < 20000) x.forEach((row, i) => row.forEach((h, j) => w[j] += .015 * h * ((i === y) - z[i] / sum)))
    else {
        hits += +(z.indexOf(Math.max(...z)) === y);
        base += +(v.indexOf(Math.max(...v)) === y)
    }
}
console.log({hits, base, total: 4000})
writeFileSync('weights.js', 'export const weights=' + JSON.stringify(w) + '\n')
