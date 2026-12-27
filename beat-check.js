// node beat-check.js: does the beat rule guess the next throw better than simpler rules?
// Simulated players only, on seeds the balance work never used. It says nothing yet about real people.
import {usualGap, paddles} from './beat.js'
import {names, play, HUMAN} from './proof.js'

/** Every gap of one Level 1 match, in order. The game itself keeps only the last 24. */
export function gapsOf(seed, style) {
    const all = [], gaps = []
    gaps.push = x => (all.push(x), Array.prototype.push.call(gaps, x))
    play(seed, style, {...HUMAN, memory: {gaps}})
    return all
}

/** Would the paddles be up for a throw this long after the last one? */
export const caught = (at, gap) => paddles({level: 2, guard: 0, beat: {at, from: 0}, threwAt: 0, t: gap, discs: []}).block

const rules = {
    'Middle of last 8': past => usualGap(past),
    'Same as last gap': past => Math.max(.55, Math.min(2.2, past.at(-1))),
    'Always 1.1 s': () => 1.1
}

export function compare(from = 1001, count = 60) {
    const out = {}
    let throws = 0
    for (const style of [0, 1, 2, 3]) for (let seed = from; seed < from + count; seed++) {
        const gaps = gapsOf(seed, style)
        for (let i = 4; i < gaps.length; i++) {
            throws++
            for (const [name, rule] of Object.entries(rules)) {
                const row = out[name] ??= {}
                if (caught(rule(gaps.slice(0, i)), gaps[i])) row[names[style]] = (row[names[style]] || 0) + 1, row.all = (row.all || 0) + 1
            }
        }
    }
    return {out, throws}
}

if (process.argv[1]?.endsWith('beat-check.js')) {
    const {out, throws} = compare()
    console.log(`Throws guessed right, of ${throws}, seeds 1001 to 1060, simulated players`)
    for (const [name, row] of Object.entries(out)) console.log(name.padEnd(18), row.all, `(${Math.round(row.all / throws * 100)}%)`, names.slice(0, 4).map(n => n + ' ' + (row[n] || 0)).join(', '))
}
