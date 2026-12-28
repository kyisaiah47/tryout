import {coreOpen, BLINK} from './coach.js'
import {bonus, learning} from './match.js'
import {pads} from './rules.js'
import {plain} from './sign.js'

// What the player hears back from the court: one short word, painted where it happened.
// [word, tone, place]. The place is the last landing spot, the player, the red lane or the core.
const cheers = {
    'DIRECT HIT': ['Hit!', 'good', 'hit'],
    PRECISION: ['Sharp!', 'good', 'hit'],
    OUTPLAY: ['Surprise!', 'good', 'hit'],
    'BAIT +150': ['Fooled!', 'big', 'hit'],
    'CORE ONLINE': ['Got it!', 'big', 'core'],
    'LATE ENTRY': ['Too slow!', 'bad', 'core'],
    BAITED: ['Decoy worked!', 'good', 'you'],
    'EMPTY LANE': ['Fooled!', 'big', 'old'],
    SAVED: ['Saved!', 'good', 'you'],
    'FLANK EVADED': ['Dodged!', 'good', 'you'],
    BLOCKED: ['Covered!', 'good', 'you'],
    TAGGED: ['Ouch!', 'bad', 'you'],
    FLANKED: ['Caught!', 'bad', 'you'],
    'OLD LANE': ['Too early!', 'bad', 'hit'],
    'THEY SAW IT COMING': ['They knew!', 'bad', 'red'],
    'READ YOUR AIM': ['They knew!', 'bad', 'red'],
    'FLANK THE SHIELD': ['Blocked!', 'bad', 'land'],
    'ON THE BEAT': ['Too predictable!', 'bad', 'land'],
    'BEAT BROKEN': ['Off beat!', 'big', 'hit'],
    'KNEW YOUR ROUTE': ['They knew!', 'bad', 'you'],
    'NEW ROUTE': ['Fooled them!', 'big', 'ring'],
    'AIM JUST AHEAD': ['Missed', '', 'land'],
    'CLICK THE ROBOT': ['Missed', '', 'land']
}

const gadgets = {Shield: 'Shield: stops one hit', Decoy: 'Decoy: a cardboard you', Bounce: 'Spring: beats shields'}

export function makeHud({sign, words, core, say}) {
    let last = 0, spoken = '', word = '', gear, drained = 0, blinking = 0, spent = 0, drainAt = -9

    function clear() {
        last = 0;
        word = '';
        gear = undefined;
        drained = blinking = spent = 0;
        drainAt = -9;
        words.clear()
    }

    /** Pops the word at the hit, with the points it earned or cost. */
    function impact(g, landed) {
        // During the lesson only results speak, not every blocked throw.
        // "They knew!" is only for a player who stayed. Someone already leaving the red lane did the right thing.
        const left = cheers[g.event]?.[2] === 'red' && pads[g.move ? g.move.id : g.pad].lane !== g.watch
        const cheer = left || (learning(g) || !g.claim && g.hits > 2) && g.event === 'BLOCKED' ? null : cheers[g.event], change = Math.round(g.score - last)
        last = g.score
        if (!cheer) return
        // Dodging one robot while another hits you is still a hit.
        const [text, tone, place] = change < 0 && cheer[1] !== 'bad' ? cheers.TAGGED : cheer
        // Words float above the thing they describe, and stay below the scoreboard.
        // Near the middle they step aside, so the core stays in view.
        const step = tone === 'big' ? 3.6 : 2.3, aside = x => Math.abs(x) < 2.6 ? x + (x < 0 ? -step : step) : x
        const at = place === 'hit' && g.burst ? [aside(g.burst.x), 4.9, g.burst.z + .5]
            // Over the lane they fired into, so cause and effect are in one place.
            : place === 'old' && g.volley ? [g.volley.x, 3.4, g.volley.z]
            : place === 'ring' && g.ambush ? [g.ambush.x, 3.4, g.ambush.z]
            // Over the red lane they knew about, never over a player who already left it.
            : place === 'red' ? [(g.watch - 1) * 6.6, 4.5, 0]
            : place === 'core' ? [core.x - 5.6, 4.6, core.z + 1]
                : place === 'land' && landed ? [aside(landed.x), 3.3, landed.z + .5] : [g.x, 3.7, g.z]
        words.say(text, change, tone, ...at, g.t)
        word = text
    }

    /** A gadget says what it does, once, at the moment it is picked up. */
    function pickup(g) {
        if (g.gear && g.gear !== gear && !g.move) {
            gear = g.gear;
            // In front of the feet, so it never covers the robot to click.
            words.say(gadgets[gear], 0, 'note', g.x, .2, Math.min(g.z + 3, 6.6), g.t);
            word = gadgets[gear]
        }
    }

    function board(g, line) {
        const end = [40, 90, 135][g.stage || 0]
        // Every loss of power says how much, beside the core, and the core flashes with it. The bar blinks with the first
        // throw that costs power, or as soon as a danger line leaves the sign.
        const {at = 0, throws = 0, hits = 0} = g.drained || {}
        const cost = Math.round(throws + hits - spent)
        if (cost > 0) {
            words.say('−' + cost, 0, 'drain', core.x + 3.3, 4.9, core.z + 1, g.t)
            drainAt = g.t
        }
        spent = throws + hits
        drained = at
        if (at && !line.text && g.stage < 2) blinking ||= g.t
        const since = g.t - blinking
        sign.paint({
            score: g.score || 0, clock: Math.max(0, Math.ceil(end - g.t)), stage: g.stage || 0,
            streak: g.streak > 0 ? bonus(g) : 1,
            text: line.text || '',
            // With nothing new to say, the middle of the sign shows how far the player is.
            goal: line.text || !g.bots?.[0]?.kind ? null : g.stage === 2 ? {hp: g.bots.map(b => Math.max(0, b.hp)), kinds: g.bots.map(b => b.kind), red: !g.move && pads[g.pad].lane === g.watch, run: line.id === 'near' || line.id === 'move', core: Math.ceil(g.core / 5) * 5}
                : g.claim ? {power: Math.round(g.core / 5) * 5, blink: blinking > 0 && since < BLINK && Math.floor(since / .2) % 2 === 0} : {hits: Math.min(3, g.hits || 0), open: coreOpen(g)}, mood: line.urgent ? 'urgent' : line.win ? 'win' : ''
        })
        const text = plain(line.text || '')
        // The painted line is also there for screen readers.
        if (text !== spoken) say.textContent = spoken = text
    }

    return {
        clear, impact, pickup, board,
        /** When the core last lost power, on the match clock. */
        get drainAt() {
            return drainAt
        }, get word() {
            return word
        }
    }
}
