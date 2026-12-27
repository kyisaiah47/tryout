// A scripted player that clicks where a person would. Paste into the page, or let the soak test load it.
const canvas = document.querySelector('canvas'), log = window.watchLog || (() => {})
const hand = {down: false, x: 0, y: 0}
function send(type, [u, v], buttons) {
    const r = canvas.parentElement.getBoundingClientRect()
    Object.assign(hand, {x: r.x + u * r.width, y: r.y + v * r.height})
    const e = new PointerEvent(type, {bubbles: true, pointerId: 1, clientX: hand.x, clientY: hand.y, buttons})
    try { canvas.dispatchEvent(e) } catch {}
    window.watchHand?.(hand.x, hand.y, type)
}
const down = at => { send('pointerdown', at, 1); hand.down = true }
const drag = at => send('pointermove', at, 1)
const up = () => { if (hand.down) { hand.down = false; canvas.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerId: 1})) } }
let readAt = 0, eyeAt = 0, throwAt = 0, runAt = 0, peekAt = 0, goldAt = 0, signAt = 0, firstAt = 0, last = 0, games = 0, side = 0, over = false

function player(now) {
    requestAnimationFrame(player)
    const s = readScene(), t = s.t
    if (s.idle || document.hidden) return
    // It watches the short scenes, as a visitor may.
    if (s.scene) return void (firstAt = 0)
    if (s.done) {
        if (!over) { over = true; games++; up(); log({game: games, trial: readTrial()}) }
        if (!window.watchOnce && !document.getElementById('card').hidden) document.getElementById('again').click()
        return
    }
    if (over || t < last) { over = false; readAt = eyeAt = throwAt = runAt = peekAt = goldAt = signAt = 0; side = 0 }
    last = t
    // The clock starts with the first throw. It reads the sign before that.
    if (!s.started && now < (firstAt ||= now + 1500)) return
    if (s.started) firstAt = 0
    const danger = s.bots.some(b => b.up && b.attack)
    if (hand.down) {
        // Peek, throw once by dragging onto a robot, then let go to duck.
        const b = s.bots.find(b => b.up && !b.guarded)
        if (danger && s.peek > .3 || t > peekAt + 1.4) return up()
        if (s.peek > .8 && b && t > throwAt) { drag(b.at); throwAt = t + .9; peekAt = t - 1 }
        return
    }
    // Teach the robots left before Clutch, then keep out of the lane they expect.
    const lane = t < 62 ? -1 : s.stage < 2 || s.watch !== 0 ? 0 : 2
    // It never runs into the red ring, unless it plays blind.
    const ring = !window.watchBlind && s.ambush && !s.ambush.done ? s.ambush.pad : -1
    const moveTo = id => { if (id === s.pad || id < 0 || id === ring || id === undefined) return false; down(s.pads[id]); up(); runAt = t + 3.1; throwAt = Math.max(throwAt, t + .75); return true }
    if (s.started && s.warning) { if (moveTo(lane < 0 ? s.target : [[9, 6], [], [11, 8]][lane].find(i => i !== s.pad && i !== ring) ?? s.target)) return }
    // When the sign says to leave, it reads that and goes, as the sign asks. After that the circle alone is enough.
    if (s.line === 'near' && s.target >= 0 && !/\S/.test(s.text)) { signAt ||= t + .5; if (t > signAt && moveTo(s.target)) { signAt = 0; return } }
    else if (/Switch lanes|Move!|Run!/.test(s.text) && s.target >= 0) { signAt ||= t + 1; if (t > signAt && moveTo(s.target)) { signAt = 0; return } } else signAt = 0
    // It reads the way to the core, then waits for the light.
    if (s.line === 'core' && /its ring/.test(s.text)) goldAt ||= t + 1.7
    if (!s.claim && s.hits >= 3 && s.pad !== 10 && s.line === 'core') { if (goldAt && t > goldAt && s.safe) { down(s.core); up(); runAt = t + 3 } return }
    if (s.line === 'peek' && t > throwAt) { down(s.pads[s.pad]); peekAt = t; return }
    // A newcomer reads the running hint before the first run.
    if (s.line === 'dodge' && /circle/.test(s.text) && !readAt) readAt = t + 1.5
    if (s.line === 'eye' && !eyeAt) eyeAt = t + (window.watchStay || 1.6)
    // It does what the sign says: the lit circle first, then out of the lane with the eye.
    if (s.line === 'dodge' && readAt && t > readAt || s.line === 'eye' && t > eyeAt) { if (moveTo(s.target)) return }
    if (s.stage === 0 && t < 10 && !eyeAt) runAt = Math.max(runAt, 10)
    if (s.started && s.hits > 0 && t > Math.max(runAt, readAt || t + 1) && !danger) {
        const route = lane < 0 ? [4, 7, 3, 10, 5, 8, 12, 9] : lane === 0 ? [9, 6] : [11, 8]
        if (moveTo(route[side++ % route.length])) return
    }
    // It stops to read the eye, as a person does.
    // "Wait, then throw": it waits until the paddles drop.
    if (/Wait, then throw/.test(s.text) && s.paddles?.up > 0 && !window.watchBlind) return
    if (t >= throwAt && !danger && s.line !== 'eye' && s.line !== 'dodge') {
        const b = s.bots.find((b, i) => b.up && !b.guarded && (window.watchBlind || !(s.paddles?.up > 0 && s.paddles.bot === i)))
        if (b) { down(b.at); up(); throwAt = t + .95 }
    }
}
requestAnimationFrame(player)
