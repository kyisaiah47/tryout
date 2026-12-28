import {BANK} from './bank.js'

// The still scenes have no drops, flips or collisions.
export function cues(kind, name, calm) {
    const list = []
    const cue = (at, sound, i = 0) => list.push({at, sound, i})
    if (kind === 'level') cue(0, 'level')
    if (calm) return list
    if (kind === 'first') {
        for (let i = 0; i < 3; i++) cue(1 + i * .25, 'land', i)
        cue(1.6, 'flip')
    }
    if (kind === 'again') cue(.85, 'land')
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

// All sounds are recordings made with Codex Sound, in one file. bank.js says where each take starts, how long it is and how loud to play it.
// Sounds that come often have two to four takes. They go round in turn with a small change of pitch, so none is heard twice in a row.
const DRIFT = [1, .97, 1.03, .985, 1.015]

export async function loadSounds(ctx, url = 'sounds.flac') {
    const answer = await fetch(url)
    if (!answer.ok) throw new Error('No sounds: ' + answer.status)
    return ctx.decodeAudioData(await answer.arrayBuffer())
}

/** `recording` is the loaded sound file. `play` belongs to a scene and ends with `stop`. `now` belongs to the match and always plays out. */
export function makeSounds(ctx, out, recording) {
    const turn = {}
    let bus

    function voice(name, to, delay, pitch) {
        const {takes, gain} = BANK[name], n = turn[name] = (turn[name] ?? -1) + 1
        const [from, length] = takes[n % takes.length]
        const rate = pitch * (takes.length > 1 ? DRIFT[n % DRIFT.length] : 1)
        const src = ctx.createBufferSource(), v = ctx.createGain()
        src.buffer = recording
        src.playbackRate.value = rate
        v.gain.value = gain
        src.connect(v)
        v.connect(to)
        src.start(ctx.currentTime + Math.max(0, delay), from, length)
        return src
    }

    // One gate for the whole scene, so a skip fades every sound out together.
    function stop() {
        if (!bus) return
        const now = ctx.currentTime, end = now + .018
        bus.node.gain.setValueAtTime(1, now)
        bus.node.gain.linearRampToValueAtTime(0, end)
        for (const source of bus.sources) source.stop(end)
        bus = null
    }

    function play(name, delay = 0, i = 0) {
        if (!bus) {
            bus = {node: ctx.createGain(), sources: new Set()}
            bus.node.connect(out)
        }
        const mix = bus, src = voice(name, mix.node, delay, 1 + i * .067)
        mix.sources.add(src)
        src.onended = () => {
            mix.sources.delete(src)
            if (mix.sources.size) return
            mix.node.disconnect()
            if (mix === bus) bus = null
        }
    }

    return {play, stop, now: name => { voice(name, out, 0, 1) }}
}
