// Run in the game tab on an isolated browser profile. Exercises the handlers
// directly, bypassing the normal wait for the match to end.
(async () => {
    const frame = () => new Promise(requestAnimationFrame)
    const elapsed = []
    for (let i = 0; i < 30; i++) {
        const start = performance.now()
        document.getElementById('home').click()
        await frame()
        document.getElementById('play').click()
        await frame()
        const a = window.readTrial()
        if (a[0] >= 1 || a[2] || a[3] || a[5] || a[7] || a[10].length || a[11] || a[13]) {
            throw new Error('Dirty reset ' + i)
        }
        elapsed.push(performance.now() - start)
    }
    return {clean: elapsed.length, slowestMs: Math.max(...elapsed)}
})()
