// Loaded by endurance.py before watch.js. Plays for 15 minutes and logs a sample every 30 seconds.
let began = performance.now(), since = began, frames = 0, gap = 0, before = began, matches = 0, errors = 0, hidden = 0
window.addEventListener('error', () => errors++)
const post = data => fetch('/log', {method: 'POST', body: JSON.stringify(data)})
window.watchLog = data => matches = data.game

function sample(now) {
    const seconds = (now - began) / 1000
    frames++
    gap = Math.max(gap, now - before)
    before = now
    if (document.hidden) hidden++
    if (now - since >= 30000 || seconds >= 900) {
        post({seconds: Math.round(seconds), fps: +(1000 * frames / (now - since)).toFixed(2), maxGap: Math.round(gap), matches, heap: performance.memory?.usedJSHeapSize, errors, hidden, width: document.querySelector('canvas').width})
        since = now
        frames = gap = hidden = 0
    }
    if (seconds < 900) requestAnimationFrame(sample)
}
document.getElementById('play').click()
requestAnimationFrame(sample)
