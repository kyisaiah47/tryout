import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spacing} from './tools/spacing.js'

test('robots never stand in front of each other', () => {
    for (let seed = 1; seed <= 30; seed++) for (const w of spacing(seed).worst) assert.ok(w.gap > .97, seed + ': ' + w.pair + ' ' + w.gap.toFixed(2))
})
