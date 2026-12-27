import {pads} from './rules.js'
import {weights, selected} from './route-weights.js'

export const kind = selected === 'softmax' ? 'model' : 'rule'
export const name = selected

export function candidates(runs, from, blocked = []) {
    const counts = pads.map(() => 0), follows = counts.slice(), last = counts.slice()
    let follow = -1, previous = -1
    for (let i = 0; i < runs.length; i++) {
        const id = runs[i]
        counts[id]++
        last[id] = i + 1
        if (id !== from && !blocked.includes(id)) {
            previous = id
            if (runs[i - 1] === from) {
                follows[id]++
                follow = id
            }
        }
    }
    const here = pads[from]
    return pads.flatMap((p, id) => {
        if (id === from || blocked.includes(id)) return []
        const distance = Math.hypot(p.x - here.x, p.z - here.z)
        const age = runs.length - last[id]
        const features = [
            counts[id] / runs.length, follows[id] / Math.max(1, counts[from] - 1),
            +(follow === id), +(previous === id), +!!last[id], 1 / (1 + age),
            distance / 10, +(here.lane === p.lane), +(p.z < here.z),
            +(runs.at(-3) === id), +(runs.at(-4) === id)
        ]
        return [{id, features, previous: +(previous === id), most: counts[id],
            nearest: -distance, follow: +(follow === id)}]
    })
}

export const score = (features, w) => features.reduce((s, x, i) => s + x * w[i], 0)

export function pick(rows, rule) {
    let best = -Infinity, pad = -1, nearest = -Infinity
    for (const r of rows) {
        const value = rule === 'softmax' ? score(r.features, weights) : r[rule]
        // A missing history or a tie goes to the nearest eligible pad.
        if (value > best || value === best && r.nearest > nearest) {
            best = value
            pad = r.id
            nearest = r.nearest
        }
    }
    return pad
}

export function predictCover(runs, from, blocked = []) {
    return runs.length < 4 ? -1 : pick(candidates(runs, from, blocked), name)
}
