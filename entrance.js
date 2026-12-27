import {LENGTH} from './entrance-poses.js'

// The short scenes around a match. Each one has its own clock, so the match has not begun while one runs:
// no score, no timer and no learning. A new scene replaces the old one completely, so nothing can be left over.
// 'welcome' runs on the start screen while Play already works. 'first' follows Play. 'level' shows a new trick.
const STILL = {welcome: .5, first: 1, level: 1.5}
// A second click right after Play is a double click, not a wish to skip. It is swallowed, no more.
export const DOUBLE = .25

export function makeEntrance(calm = false) {
    let kind = '', age = 0
    return {
        begin(next) {
            kind = next || '';
            age = 0
        },
        /** True on the frame the scene ends. */
        step(dt) {
            if (!kind) return false
            age += dt
            if (age < this.length) return false
            kind = '';
            return true
        },
        /** Any click or key. Returns whether the scene took it, so it must not reach the match. */
        press() {
            if (!kind || kind === 'welcome') return false
            if (age >= DOUBLE) kind = ''
            return true
        },
        get kind() { return kind },
        get age() { return age },
        get length() { return (calm ? STILL : LENGTH)[kind] || 0 },
        /** The match and the clock that waits for the first throw stand still. */
        get holds() { return !!kind }
    }
}

/** Which scene follows a button. An immediate replay goes straight into the match. */
export const sceneFor = ({attract, replay, levelUp}) => attract ? 'welcome' : levelUp ? 'level' : replay ? '' : 'first'
