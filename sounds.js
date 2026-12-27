// The still scenes have no drops, flips or collisions.
export function cues(kind, name, calm) {
    const list = []
    const cue = (at, sound, i = 0) => list.push({at, sound, i})
    if (kind === 'level') cue(0, 'level')
    if (calm) return list
    if (kind === 'welcome') cue(.9, 'land')
    if (kind === 'first') {
        for (let i = 0; i < 3; i++) cue(1 + i * .25, 'robot', i)
        cue(1.6, 'flip')
    }
    if (kind === 'again') cue(.85, 'robot')
    if (kind === 'level' && name === 'beat') {
        cue(.55, 'hit')
        cue(1.35, 'bat')
    }
    if (kind === 'level' && name === 'route') {
        cue(.38, 'mark')
        cue(1.67, 'miss')
    }
    return list
}

export function makeSounds(ctx, out = ctx.destination) {
    const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .24), ctx.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1

    // A separate gate leaves all attack and decay ramps intact on skip.
    let bus
    function stop() {
        if (!bus) return
        const now = ctx.currentTime, end = now + .018
        bus.node.gain.setValueAtTime(1, now)
        bus.node.gain.linearRampToValueAtTime(0, end)
        for (const source of bus.sources) source.stop(end)
        bus = null
    }

    function play(name, delay = 0, i = 0) {
        const start = ctx.currentTime + Math.max(0, delay)
        function voice(offset, duration, peak, hz, to = hz, type = 'sine') {
            if (!bus) {
                bus = {node: ctx.createGain(), sources: new Set()}
                bus.node.connect(out)
            }
            const mix = bus, t = start + offset, end = t + duration
            const src = hz ? ctx.createOscillator() : ctx.createBufferSource()
            if (hz) {
                src.type = type
                src.frequency.setValueAtTime(hz, t)
                src.frequency.exponentialRampToValueAtTime(to, end)
            } else src.buffer = noise
            const v = ctx.createGain()
            v.gain.setValueAtTime(0, t)
            v.gain.linearRampToValueAtTime(peak, t + .005)
            v.gain.exponentialRampToValueAtTime(.0001, end - .003)
            v.gain.linearRampToValueAtTime(0, end)
            src.connect(v)
            v.connect(mix.node)
            mix.sources.add(src)
            src.onended = () => {
                mix.sources.delete(src)
                if (!mix.sources.size) {
                    mix.node.disconnect()
                    if (mix === bus) bus = null
                }
            }
            src.start(t)
            src.stop(end)
        }
        switch (name) {
            case 'land':
                voice(0, .32, .063, 139, 43)
                voice(0, .095, .011)
                voice(.065, .13, .029, 690, 1260, 'triangle')
                break
            case 'robot': {
                const pitch = 1 + i * .067
                voice(0, .24, .045, 212 * pitch, 78 * pitch)
                voice(0, .17, .016, 937 * pitch)
                voice(0, .087, .014)
                voice(.092, .12, .031, 1520 * pitch, 820 * pitch, 'triangle')
                break
            }
            case 'flip':
                for (const at of [0, .083]) {
                    voice(at, .08, .052, at ? 665 : 860, 340, 'triangle')
                    voice(at, .055, .022)
                }
                break
            case 'level':
                voice(0, .19, .071, 523)
                voice(.135, .19, .071, 659)
                voice(.27, .37, .071, 784)
                break
            case 'hit':
                voice(0, .18, .052, 540, 1220)
                voice(0, .09, .022)
                break
            case 'bat':
                voice(0, .19, .055, 405, 189)
                voice(0, .09, .019, 1170, 710)
                break
            case 'mark':
                voice(0, .125, .071, 740, 690, 'triangle')
                voice(.155, .125, .071, 740, 690, 'triangle')
                break
            case 'miss':
                voice(0, .22, .043, 226, 64, 'triangle')
                voice(0, .21, .032)
                voice(.125, .14, .032, 385, 205)
                voice(.254, .12, .018, 290, 147)
                break
        }
    }
    return {play, stop}
}
