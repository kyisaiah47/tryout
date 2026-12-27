import {LENGTH} from './entrance-poses.js'

// The short scenes around a match. Each one has its own clock, so the match has not begun while one runs:
// no score, no timer and no learning. A new list of scenes replaces the old one completely, so nothing can be left over.
// 'welcome' opens the page. 'home' goes to the title, 'demo' goes from the title down to the demo match.
// 'first' goes down to a visitor's first match, 'again' starts the next one from the result. 'level' shows a new trick.
const STILL = {welcome: .1, home: .45, demo: .45, first: 1, again: .45, level: 1.5}
// These run behind the start buttons, so they never take a press.
const FREE = ['welcome', 'home', 'demo']
// A second click right after Play is a double click, not a wish to skip. It is swallowed, no more.
export const DOUBLE = .25

export function makeEntrance(calm = false) {
    let list = [], age = 0
    return {
        begin(next) {
            list = [next || []].flat();
            age = 0
        },
        /** True on the frame the last scene ends. */
        step(dt) {
            if (!list.length) return false
            age += dt
            if (age < this.length) return false
            list = list.slice(1);
            age = 0
            return !list.length
        },
        /** Any click or key. Returns whether the scene took it, so it must not reach the match. It skips all that is left. */
        press() {
            if (!list.length || FREE.includes(list[0])) return false
            if (age >= DOUBLE) this.begin()
            return true
        },
        get kind() { return list[0] || '' },
        get age() { return age },
        get length() { return (calm ? STILL : LENGTH)[list[0]] || 0 },
        /** The match and the clock that waits for the first throw stand still. */
        get holds() { return !!list.length }
    }
}

/** Which scenes follow a button. */
export const sceneFor = ({attract, demo, replay, levelUp}) => attract ? ['home'] : demo ? ['demo'] : [replay ? 'again' : 'first', ...levelUp ? ['level'] : []]

/** The demo starts after this long without a move, click or key on the title. */
export const QUIET = 30000
