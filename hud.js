import {LANES} from './coach.js'
import {bonus} from './match.js'

const $ = id => document.getElementById(id)
const svg = (box, body) => `<svg viewBox="0 0 ${box}" aria-hidden="true">${body}</svg>`
const arrow = color => svg('46 42', `<path d="M23 38 5 15h10V4h16v11h10z" fill="${color}" stroke="#14294a" stroke-width="4" stroke-linejoin="round"/>`)
const danger = svg('32 32', '<path d="M16 2 31 29H1z" fill="#d93410" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M16 11v9M16 23.6v2" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>')
const shield = svg('32 32', '<path d="M16 2 29 6v9c0 8-6 13-13 15C9 28 3 23 3 15V6z" fill="#2f6fe4" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>')

// Writes to the page only when something changed.
const cache = new Map()
const set = (el, key, value, write) => {
    let row = cache.get(el);
    if (!row) cache.set(el, row = {})
    if (row[key] !== value) {
        row[key] = value;
        write(value)
    }
}
const html = (el, v) => set(el, 'html', v, v => el.innerHTML = v)
const cls = (el, v) => set(el, 'class', v, v => el.className = v)
const scale = (el, v) => set(el, 'scale', v.toFixed(3), v => el.style.transform = `scaleX(${v})`)

const cheers = {
    'DIRECT HIT': ['Hit', 'good'], PRECISION: ['Steady hit', 'good'], OUTPLAY: ['Surprise hit', 'good'], 'BAIT +150': ['Fooled them', 'big'],
    'CORE ONLINE': ['Core captured', 'big'], 'LATE ENTRY': ['Core at 40%', 'bad'], BAITED: ['Decoy worked', 'good'], SAVED: ['Shield saved you', 'good'],
    'FLANK EVADED': ['Dodged', 'good'], TAGGED: ['Tagged', 'bad'], FLANKED: ['Caught standing still', 'bad'],
    'THEY SAW IT COMING': ['They expected that', 'bad'], BLOCKED: ['Cover saved you', 'good'],
    'READ YOUR AIM': ['They dodged your aim', 'bad'], 'FLANK THE SHIELD': ['Blocked', 'bad'], 'AIM JUST AHEAD': ['Miss: aim ahead', ''], 'CLICK THE ROBOT': ['Miss', '']
}

export function makeHud() {
    const marks = $('marks'), robots = Array.from({length: 4}, () => {
        const a = document.createElement('div');
        a.className = 'mark';
        marks.append(a);
        return a
    })
    const here = document.createElement('div');
    here.id = 'here';
    marks.append(here)
    const picks = ['Shield', 'Decoy', 'Bounce'].map(x => {
        const a = document.createElement('div');
        a.className = 'pick';
        a.textContent = x;
        marks.append(a);
        return a
    })
    let until = 0, lastScore = 0, lastLine

    const put = (el, at, floor = .25) => {
        set(el, 'show', !!at, v => el.hidden = !v)
        if (at) {
            // Marks for things far away stop just under the plate.
            el.style.left = at[0] * 100 + '%';
            el.style.top = Math.max(at[1], floor) * 100 + '%'
        }
    }

    function clear() {
        until = lastScore = 0;
        lastLine = null;
        $('impact').style.opacity = 0
    }

    /** Points and what earned them. Never drawn over the court. */
    function impact(event, score, t) {
        const cheer = cheers[event];
        const change = Math.round(score - lastScore)
        lastScore = score
        if (!cheer) return
        const el = $('impact')
        el.textContent = (change ? (change > 0 ? '+' : '−') + Math.abs(change) + '  ' : '') + cheer[0]
        el.className = cheer[1];
        void el.offsetWidth;
        el.classList.add('pop')
        until = t + (cheer[1] === 'big' || cheer[1] === 'bad' ? 1.4 : .8)
    }

    function score(g) {
        html($('points'), g.score)
        html($('streak'), g.streak > 1 ? `Streak <b>×${bonus(g).toFixed(1)}</b>` : '')
    }

    function plate(g, line) {
        const end = [40, 90, 135][g.stage], begin = [0, 40, 90][g.stage]
        html($('stage'), `${g.stage + 1} of 3 &nbsp;<b>${['Break in', 'Hold the core', 'Clutch'][g.stage]}</b>`)
        html($('clock'), Math.max(0, Math.ceil(end - g.t)) + ' s')
        html($('line'), line.text)
        cls($('coach'), line.urgent ? 'urgent' : line.win ? 'win' : '')
        scale($('time'), line.left ?? Math.max(0, (end - g.t) / (end - begin)))
        if (line.id !== lastLine) {
            const el = $('line');
            el.classList.remove('new');
            void el.offsetWidth;
            el.classList.add('new');
            lastLine = line.id
        }
    }

    function stake(g) {
        const el = $('stake')
        if (g.stage === 0 && !g.claim) html(el, `<span class=cap>Hits to unlock the core</span><div class=pips>${[0, 1, 2].map(i => `<u class="${i < g.hits ? 'on' : ''}"></u>`).join('')}</div>`)
        else if (g.stage < 2) html(el, `<span class=cap>Core power &nbsp;<b>${Math.round(g.core)}%</b></span><div class="gauge ${g.core < 35 ? 'low' : ''}"><s style="width:${g.core}%"></s></div>`)
        else {
            html(el, `<span class=cap>Robots expect <b>${LANES[g.watch]}</b></span><div class=read>${['L', 'M', 'R'].map((x, i) => `<u class="${i === g.watch ? 'watch' : ''}">${x}</u>`).join('')}</div>`)
        }
        const spotted = g.expose > g.t, chip = $('gadget')
        set(chip, 'show', spotted || !!g.gear, v => chip.hidden = !v)
        html(chip, spotted ? 'Spotted: cover won’t help' : g.gear ? `Gadget: ${g.gear}` : '')
        cls(chip, spotted ? 'alert' : '')
    }

    function robot(i, at, {attack, guarded, charges}) {
        const el = robots[i]
        put(el, at)
        if (at) html(el, (attack ? danger : guarded ? shield : '') + (charges ? `<div class=charge>${[0, 1, 2, 3].map(n => `<u class="${n < charges ? '' : 'off'}"></u>`).join('')}</div>` : ''))
    }

    function point(at, tone) {
        put(here, at, .275);
        if (at) html(here, arrow(tone))
    }

    function gadgets(spots) {
        picks.forEach((el, i) => put(el, spots?.[i]))
    }

    function fade(t) {
        $('impact').style.opacity = Math.max(0, Math.min(1, (until - t) * 6))
    }

    return {clear, score, impact, plate, stake, robot, point, gadgets, fade, sync: v => lastScore = v}
}
