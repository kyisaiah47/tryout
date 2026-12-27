import {writeFileSync} from 'node:fs'
import {visitor, styles, held} from './route-train.js'
import {candidates, pick} from './route.js'
import {weights} from './route-weights.js'
import {play, HUMAN, names} from './proof.js'

const rules = ['previous', 'most', 'nearest', 'follow']
const methods = [...rules, 'softmax']
const empty = () => Object.fromEntries(['n', ...methods].map(k => [k, 0]))
function compare(group, labels, count, generate) {
    const table = {}, total = empty()
    for (const label of labels) {
        const row = table[label] = empty()
        for (let n = 0; n < count; n++) {
            const runs = generate(label, n)
            for (let i = 4; i < runs.length; i++) {
                const rows = candidates(runs.slice(Math.max(0,i-40), i), runs[i-1])
                row.n++
                for (const m of methods) row[m] += +(pick(rows,m) === runs[i])
            }
        }
        for (const k in row) total[k] += row[k]
    }
    table[group] = total
    console.table(Object.fromEntries(Object.entries(table).map(([key,r]) =>
        [key, {n:r.n, ...Object.fromEntries(methods.map(m => [m, (100*r[m]/r.n).toFixed(2)+'%']))}])))
    return total
}
const synthetic = (labels, base) => (label,n) => visitor(base + (n * labels.length + labels.indexOf(label)) * 7919, label)
const fresh = compare('fresh', styles, 150, synthetic(styles, 50000000))
const unseen = compare('held', held, 150, synthetic(held, 80000000))
const best = rules.reduce((a,b) => fresh[b] > fresh[a] ? b : a)
const decision = 20 * (fresh.softmax - fresh[best]) >= fresh.n &&
    unseen.softmax >= Math.max(...rules.map(m => unseen[m])) ? 'softmax' : best
console.log('Selected', decision)
if (process.argv.includes('--save')) writeFileSync(new URL('./route-weights.js', import.meta.url),
    'export const weights = ' + JSON.stringify(weights) + "\nexport const selected = '" + decision + "'\n")

// First-level visits give actual destinations without reactions to the predictor.
compare('proof', names, 30, (label,n) => {
    const all = [], runs = []
    runs.push = id => (all.push(id), Array.prototype.push.call(runs,id))
    play(2001+n, names.indexOf(label), {...HUMAN, visit:true, memory:{gaps:[],runs}})
    return all
})
