import {writeFileSync} from 'node:fs'
import {pads} from './rules.js'
import {escape} from './coach.js'
import {candidates, score} from './route.js'

export const styles = ['loop', 'favourites', 'nearest', 'return', 'lane', 'roam']
export const held = ['core', 'circle']

export function visitor(seed, style) {
    let state = seed
    const rand = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32)
    const sample = a => a[Math.floor(rand() * a.length)]
    const all = pads.map((_, i) => i)
    const runs = [], path = [1,4,7,10]
    let from = 1, noise, favourites, index, forward
    function reset() {
        noise = rand() * .42
        const pool = all.slice()
        favourites = Array.from({length: 3 + Math.floor(rand() * 4)}, () =>
            pool.splice(Math.floor(rand() * pool.length), 1)[0])
        index = 0
        forward = true
    }
    reset()
    const change = rand() < .35
    for (let i = 0; i < 60; i++) {
        if (change && i === 30) {
            style = sample(held.includes(style) ? held : styles)
            reset()
        }
        const here = pads[from], free = all.filter(j => j !== from)
        const distance = j => Math.hypot(pads[j].x - here.x, pads[j].z - here.z)
        let next
        if (rand() >= noise) switch (style) {
            case 'loop':
                do next = favourites[index++ % favourites.length]; while (next === from)
                break
            case 'favourites': next = sample(favourites.slice(0, 3).filter(j => j !== from)); break
            case 'nearest': next = free.sort((a,b) => distance(a) - distance(b))[rand() < .8 ? 0 : 1]; break
            case 'return': next = runs.at(-2); break
            case 'lane': next = sample(free.filter(j => pads[j].lane === here.lane)); break
            case 'core':
                if (from === 10) forward = false
                if (from === 1) forward = true
                next = path[path.includes(from) ? path.indexOf(from) + (forward ? 1 : -1) : 1]
                break
            case 'circle': next = escape({...here, pad: from, stage: Math.floor(i / 20), watch: Math.floor(i / 5) % 3}); break
        }
        from = next ?? sample(free)
        runs.push(from)
    }
    return runs
}

if (process.argv[1]?.endsWith('route-train.js')) {
    const w = Array(11).fill(0)
    for (let n = 0; n < 3000; n++) {
        const runs = visitor(17 + n * 7919, styles[n % styles.length])
        const rate = .12 / (1 + n / 300)
        for (let i = 4; i < runs.length; i++) {
            const rows = candidates(runs.slice(Math.max(0,i-40), i), runs[i-1])
            const exp = rows.map(r => Math.exp(score(r.features, w)))
            const sum = exp.reduce((a,b) => a+b)
            rows.forEach((r,j) => {
                const delta = rate * (+(r.id === runs[i]) - exp[j] / sum)
                r.features.forEach((x,k) => w[k] += x * delta)
            })
        }
    }
    writeFileSync(new URL('./route-weights.js', import.meta.url),
        'export const weights = ' + JSON.stringify(w.map(x => +x.toFixed(6))) + "\nexport const selected = 'follow'\n")
}
