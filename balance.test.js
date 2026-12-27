import test from 'node:test'
import assert from 'node:assert/strict'
import {play, HUMAN} from './proof.js'

// 30 matches swing by several wins on luck alone, so the balance is checked over 120.
const wins = (style, extra) => Array.from({length: 120}, (_, i) => play(i + 1, style, {...HUMAN, ...extra}).wins).reduce((n, w) => n + w, 0)

for (const [style, name, gain] of [[0, 'Entry', 6], [1, 'Precision', 30], [2, 'Flank', 30]]) test(name + ' can win with human-like aim, and dodging pays', () => {
    const n = wins(style), still = wins(style, {dodge: false})
    assert.ok(n >= 48 && n <= 88, 'won ' + n)
    assert.ok(n >= still + gain, n + ' with dodging, ' + still + ' without')
})
test('one trick is not enough with human-like aim', () => {
    const left = wins(3), trick = wins(6), answers = wins(5), off = wins(3, {adapt: false})
    assert.ok(left + 10 <= trick && trick + 20 <= answers, [left, trick, answers].join(' '))
    assert.ok(off >= left + 40, 'staying left won ' + left + ', and ' + off + ' when the robots do not learn')
})
