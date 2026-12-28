import {makeAthlete} from './athlete.js'
import {makeAmbush} from './ambush.js'
import {take, rank, result, loss, day, names, oneLevel, ORDER} from './booth.js'
import {attacking, coach, watching, TRICKS} from './coach.js'
import {makeCore} from './core3d.js'
import {decor} from './court.js'
import {makeHud} from './hud.js'
import {paddles} from './beat.js'
import {makeEntrance, sceneFor, QUIET} from './entrance.js'
import {camera, robotDrop, trick, blend, jog, leave, ease, vault, BEHIND, GLIDE, LEAVE, REST, TITLE, TITLE_SIGN} from './entrance-poses.js'
import {init, guarded, VOLLEY, habit as noticed} from './match.js'
import {kit} from './kit.js'
import {makeProps} from './props.js'
import {cues, loadSounds, makeSounds} from './sounds.js'
import {makePennant, makeRoll, makeSign, makeWords} from './sign.js'
import {makeVolley} from './volley.js'
import {makeWatch} from './watch.js'
import * as T from 'three'
import {settings, pads, start, move, fire, tick, clamp} from './rules'

const $ = x => document.querySelector(x), canvas = $('canvas'), r = new T.WebGLRenderer({canvas, antialias: true, stencil: true}),
    s = new T.Scene(), c = new T.PerspectiveCamera(48, 16 / 9, .1, 160),
    view = {w: 1600, h: 900}
r.shadowMap.enabled = true;
r.shadowMap.type = T.PCFShadowMap
s.background = new T.Color(0xdef0fa);
s.fog = new T.Fog(0xe4f2fb, 31, 65)
let sun = new T.DirectionalLight(0xfff3d7, 2.2);
sun.position.set(-12, 18, 7);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {left: -21, right: 21, top: 21, bottom: -21});
sun.shadow.normalBias = .03;
s.add(sun, new T.HemisphereLight(0xffffff, 0xc0d2e7, 1.85))
/** @param {T.Object3D} parent */
const group = (parent = s) => {
    let a = new T.Group();
    parent.add(a);
    return a
}

function mesh(p, geo, color, x, y, z, lit = true) {
    let a = new T.Mesh(geo, lit ? new T.MeshStandardMaterial({color}) : new T.MeshBasicMaterial({color}))
    a.position.set(x, y, z);
    a.castShadow = a.receiveShadow = lit;
    p.add(a);
    return a
}

const oval = (p, x, y, z, w, h, d, k) => {
    let a = mesh(p, new T.SphereGeometry(1, 22, 16), k, x, y, z);
    a.scale.set(w, h, d);
    return a
}
const ring = (p, x, y, z, w, k) => {
    let a = mesh(p, new T.TorusGeometry(w, .045, 6, 44), k, x, y, z, false);
    a.rotation.x = Math.PI / 2;
    return a
}
const dark = 0x203248, white = 0xf5f7fa, teal = 0x04ebd2, red = 0xff472f
const {soft, barrier, react} = decor({s, mesh, group, oval, sun, ring})
const covers = pads.map(barrier)
// The ring the sign names: thick, with a dark edge, drawn over the cover it lies behind but under the player.
const goldRing = group()
goldRing.position.set(pads[10].x, .12, pads[10].z)
goldRing.visible = false
for (const [tube, k] of [[.17, dark], [.1, 0xffc234]]) {
    const m = mesh(goldRing, new T.TorusGeometry(1.3, tube, 8, 56), k, 0, 0, 0, false)
    m.rotation.x = Math.PI / 2
    m.material.depthTest = m.material.depthWrite = false
    m.material.fog = false
    m.renderOrder = tube > .1 ? 4 : 5
}
const hero = makeAthlete({T, s, soft, mesh, group, oval, ring})
let thrownAt = -9

function robot() {
    let a = group()
    soft(a, 0, 1.51, 0, 1.71, 1.34, 1.19, red, .51)
    soft(a, 0, 1.53, .345, 1.65, 1.05, .74, 0xfff8df, .37)
    soft(a, 0, 1.56, .53, 1.49, .87, .55, 0x101932, .27)
    for (let j of [-1, 1]) {
        let eye = soft(a, j * .29, 1.57, .82, .14, .32, .06, teal)
        eye.material.emissive.setHex(0x00f2c7)
        eye.rotation.z = j * -.19
        const wing = soft(a, j * .91, 1.39, 0, .29, .76, .7, white)
        wing.rotation.z = .32 * j
        soft(a, j * .98, 1.26, .32, .21, .22, .13, dark)
        soft(a, j * .56, 2.1, -.12, .14, .45, .26, dark).rotation.z = -.61 * j
    }
    oval(a, 0, .86, 0, .52, .2, .5, dark)
    ring(a, 0, .7, 0, .36, teal)
    return a
}

const gear = kit({T, soft, mesh, group, oval, ring})
const bots = Array.from({length: 4}, robot), dressed = bots.map(a => gear.dress(a)),
    discs = Array.from({length: 6}, () => {
        const d = ring(s, 0, 0, 0, .56, 0xffff91);
        mesh(d, new T.CircleGeometry(.49, 28), 0xffae00, 0, 0, 0, false).material.side = T.DoubleSide;
        return d
    }),
    boom = ring(s, 0, 0, 0, 1, 0xffef5c)
const practice = location.search.includes('practice'), demoMode = location.search.includes('demo')
if (!practice) $('details').hidden = true
let g = start()
// Everybody starts at Level 1. ?level=2 opens a later level at once, for testing on this computer.
const LEVELS = 3, first = clamp(Number(new URLSearchParams(location.search).get('level')) || 1, 1, LEVELS)
let level = first
// What the robots noticed about this visitor. It lives on this page only and is thrown away for the next one.
const newcomer = () => ({gaps: [], runs: [], id: Date.now(), name: names[0]})
let visit = newcomer()
if (!practice) init(g, Math.floor(Math.random() * 900) + 1)
// The core stands behind the back wall, above the robots that guard it, so nothing can hide it.
const coreAt = {x: 0, z: -15.4}, BALL = 5.35
const core = practice ? null : makeCore({s, group, mesh, soft, ...coreAt})
if (core) {
    core.root.scale.setScalar(1.25)
    core.root.position.y = BALL - 4.6 * 1.25
}
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const entrance = makeEntrance(calm)
// The court stands still during a scene, but breathing and hovering go on.
let drift = 0
// The later levels, by the habit they teach.
const TRICK = {2: 'beat', 3: 'route'}
// The same moment as a still picture, for visitors who asked for less motion.
const still = {2: {throwAge: 99, paddle: 1, bat: 0, flash: 0, mark: null, run: null}, 3: {throwAge: 99, paddle: 0, bat: 0, flash: 0, mark: {pad: 8, from: -1, land: Infinity, done: ''}, run: null}}
const beam = bots.map(() => mesh(s, new T.CylinderGeometry(.035, .035, 1, 6), red, 0, 0, 0, false))

const sparks = Array.from({length: 18}, (_, i) => mesh(s, new T.OctahedronGeometry(.15), i % 2 ? 0xffcb26 : 0xffffff, 0, 0, 0, false))
const incoming = [...bots, null].map(() => {
    let d = oval(s, 0, 0, 0, .39, .39, .39, red);
    ring(d, 0, 0, 0, 1.4, 0xff592b);
    return d
})
const flanker = robot()
flanker.children[0].material.color.setHex(red)
gear.dress(flanker).show('Rusher')

function aimBeam(m, b) {
    let p = new T.Vector3(b.x, 1.4, b.z), q = new T.Vector3(g.x, .7, g.z)
    m.position.copy(p).lerp(q, .5);
    m.scale.y = p.distanceTo(q)
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.sub(p).normalize())
}

const hunt = beam[0].clone()
s.add(hunt)

const sign = makeSign({T, group, mesh, soft}), words = makeWords({T, s})
const pennant = makePennant({T, group, mesh}), props = makeProps({T, s, mesh, group})
const watch = makeWatch({T, s, mesh, soft, group, oval, ring})
const effects = group()
const ambush = makeAmbush({T, s: effects, mesh, group})
const volley = makeVolley({T, s: effects, mesh, group, oval, ring})
const standee = props.standee(effects)
const shieldPack = props.worn(0, hero.jacket), bouncePack = props.worn(2, hero.jacket)

// Reserve the player's silhouette even when running away from a cut-out.
// A second bit keeps a tumbling robot behind the core and its teammates.
function protect(m, bit) {
    const mat = m.material
    mat.stencilWrite = true
    mat.stencilWriteMask = mat.stencilRef = bit
    mat.stencilFunc = T.AlwaysStencilFunc
    mat.stencilZPass = T.ReplaceStencilOp
}
function mask(mat, bits) {
    mat.stencilWrite = true
    mat.stencilWriteMask = mat.stencilRef = 0
    mat.stencilFuncMask = bits
    mat.stencilFunc = T.EqualStencilFunc
}
function behind(m, bits) {
    if (Array.isArray(m.material)) {
        for (const mat of m.material) mask(mat, bits)
    } else mask(m.material, bits)
    m.renderOrder = 7
}
effects.traverse(m => {
    // Outlines keep their own order.
    const order = m.renderOrder
    if (m.isMesh) behind(m, 1)
    if (order > 7) m.renderOrder = order
})
core?.ball.traverse(m => { if (m.isMesh && !m.material.transparent) protect(m, 2) })
const shellColors = {Spotter: 0xff8524, Captain: 0x944ae0, Shield: 0x4288ff}
const knocked = {t: 0, hp: 9}
const crews = bots.map(a => {
    a.userData.tumbling = false
    const parts = []
    a.traverse(m => {
        if (!m.isMesh || m.material.transparent) return
        protect(m, 2)
        parts.push(m)
    })
    return parts
})

function tumbling(i, on) {
    const a = bots[i]
    if (a.userData.tumbling === on) return
    a.userData.tumbling = on
    for (const m of crews[i]) {
        if (on) behind(m, 3)
        else {
            protect(m, 2)
            m.renderOrder = 0
        }
    }
}
// Drawn after the called circle, so a circle behind the player stays behind.
hero.root.traverse(m => { if (m.isMesh && !m.material.transparent) { protect(m, 1); m.renderOrder = 6 } })
let fontsReady = 0, showing = ''
const hud = makeHud({sign, words, core: coreAt, say: $('#line')})
document.fonts?.load('400 40px Lilita').then(() => {
    sign.refresh();
    watch.refresh();
    fontsReady = 1
})
// A beam of light joins the open core to the ring that takes it.
const shaft = mesh(s, new T.CylinderGeometry(.32, .95, 1, 20, 1, true), 0xffc234, 0, 0, 0, false)
Object.assign(shaft.material, {transparent: true, depthWrite: false, side: T.DoubleSide, fog: false})
{
    const from = new T.Vector3(coreAt.x, BALL, coreAt.z), to = new T.Vector3(pads[10].x, .1, pads[10].z + .33)
    shaft.position.copy(from).lerp(to, .5)
    shaft.scale.y = from.distanceTo(to)
    shaft.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), from.sub(to).normalize())
    shaft.visible = false
}
let landed = null, ended = 0
const aim = new T.Vector3()
// Everything that could jump when the game moves on: the camera, the player, the sign, the result and the robots.
// `now` is what the last picture showed, `was` is what it showed when the move began. The next pictures travel
// from there to wherever the game wants them, so no button can make the court look loaded again.
const snapshot = () => ({
    view: {...REST}, hero: {x: 0, z: 4}, face: 0, sign: {x: 0, y: 9.05, s: .92}, card: false, hang: {x: 0, z: 0},
    bots: bots.map(() => ({show: false, falls: false, kind: '', x: 0, y: 0, z: 0}))
})
const now = snapshot(), was = snapshot(), want = {...REST}, wantSign = {...now.sign}
// The page opens on the title, so a very quick Play leaves from there too.
if (!practice) {
    Object.assign(now.view, TITLE)
    Object.assign(now.sign, TITLE_SIGN)
    now.face = Math.PI
}
const glide = {age: 9, length: 1, fresh: false}
/** @param fresh whether a new match has replaced the old one, so the old robots have to leave. */
function depart(length, fresh) {
    for (const key of ['view', 'hero', 'sign', 'hang']) Object.assign(was[key], now[key])
    was.face = now.face
    was.card = now.card
    now.bots.forEach((b, i) => Object.assign(was.bots[i], b))
    Object.assign(glide, {age: 0, length, fresh})
}
// Without motion the last picture fades out over the next one instead.
const ghost = document.getElementById('ghost'), FADE = 450
let fading = 0
function fade() {
    ghost.width = canvas.width
    ghost.height = canvas.height
    ghost.style.cssText = canvas.style.cssText
    r.render(s, c)
    ghost.getContext('2d').drawImage(canvas, 0, 0)
    ghost.style.opacity = 1
    ghost.hidden = false
    fading = performance.now()
}
// From high up the end of the street shows as a hard line against the sky. Only then, haze softens it.
const haze = mesh(s, new T.PlaneGeometry(400, 46), 0xd2e5ee, 0, 11, -119.5, false)
{
    const el = document.createElement('canvas')
    el.width = 4
    el.height = 128
    const x = el.getContext('2d'), fade = x.createLinearGradient(0, 0, 0, 128)
    for (const [at, a] of [[0, 0], [.3, .12], [.6, .5], [.85, 1], [1, 1]]) fade.addColorStop(at, `rgba(255,255,255,${a})`)
    x.fillStyle = fade
    x.fillRect(0, 0, 4, 128)
    Object.assign(haze.material, {map: new T.CanvasTexture(el), transparent: true, depthWrite: false, fog: false})
    haze.renderOrder = -1
    haze.visible = false
}
/** Is this cover on the line the player is running along? Its solid part stands .7 behind its circle. */
function crossed(p, i, to) {
    if (!to) return false
    const at = now.hero, x = to.x - at.x, z = to.z - at.z, len = x * x + z * z || 1
    const f = clamp(((p.x - at.x) * x + (p.z - .7 - at.z) * z) / len, 0, 1)
    return i !== pads.indexOf(to) && Math.abs(at.x + x * f - p.x) < 1.75 && Math.abs(at.z + z * f - p.z + .7) < 1.05
}
/** What the robots show they know. In a real first round that starts with the lesson about the eye. */
const habit = g => {
    const seen = noticed(g)
    if ((!live && !board) || idle || g.stage) return seen
    const v = g.volley
    if (!v) return board ? seen : {...seen, sure: 0}
    // The eye and every robot turn at the same moment, and stay on that lane while the sign explains it.
    return v.done && g.t > v.doneAt + 2.4 ? seen : {lane: v.lane, sure: T.MathUtils.smoothstep(g.t - v.from, 0, .35)}
}
document.body.classList.toggle('free', practice)
for (let [key, min, max, step] of [['throwSpeed', 20, 90, 1], ['sprint', 7, 25, 1], ['slide', .08, .42, .01], ['peek', .05, .4, .01]]) {
    let l = document.createElement('label');
    l.innerHTML = key + ' <output>' + settings[key] + '</output><input type=range min=' + min + ' max=' + max + ' step=' + step + ' value=' + settings[key] + '>'
    l.oninput = e => {
        settings[key] = +e.target.value;
        l.querySelector('output').value = e.target.value
    };
    $('details').append(l)
}

const board = location.search.includes('board'), live = !practice && !demoMode && !board
const $id = id => document.getElementById(id)
const roll = board ? makeRoll({T, group, mesh, camera: c}) : null
const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('tryout-1') : null
let sounds, heard = -1, single = false, told = 0, warm = 0
let crowd = [], latest, clip = [], best = [], mark = 0, lastFrame = -1, lastPacket = 0, until = 0, ctx, current,
    idle = live, demo = false, ending = 0, opened = 0, hover = null, settled = 0
const STAY = 12000, WAIT = 20000
// `match` numbers the matches for the second screen. `empty` is the title: nobody plays and no robot is there.
let match = 0, quiet = 0, beatAt = 0, source = '', heardKind = ''
const empty = () => board ? source === 'nobody' : live && idle && !demo
try {
    crowd = JSON.parse(localStorage.getItem('court-top') || '[]').filter(x => x.day === day() && names.includes(x.name))
    single = oneLevel(location.search, localStorage)
} catch {
}

/** One sound of the match. Silent while the sound is off or its file is still on the way. */
const sound = name => { if (ctx?.state === 'running') sounds?.now(name) }

/** Plays what the running scene has reached. A sound that is due while the sound is off is not made up for later. */
function hear() {
    const {kind, age} = entrance
    if (kind !== heardKind) heard = -1
    heardKind = kind
    if (kind && age > heard && sounds && ctx?.state === 'running')
        for (const x of cues(kind, TRICK[level], calm)) if (x.at > heard && x.at <= age) sounds.play(x.sound, 0, x.i)
    heard = kind ? age : -1
}

function publish() {
    crowd = rank(crowd, current);
    try {
        localStorage.setItem('court-top', JSON.stringify(crowd))
    } catch {
    }
    channel?.postMessage({crowd})
}

function reset(attract, next = {}) {
    if (calm) fade()
    if (attract || next.demo) {
        level = first;
        visit = newcomer()
    }
    // Breathing, wind and clouds go on from here. Only the match starts over.
    drift += g.t
    g = start();
    // The demo plays by itself. It must not leave habits behind for the visitor.
    let seed = 1 + Math.floor(Math.random() * 900)
    // The robot that shows a new trick must be easy to read. The one with the big shield hides half its face.
    if (next.levelUp && seed % 3 === 1) seed++
    if (next.demo) init(g, 4)
    else init(g, seed, true, attract ? {} : {level, memory: visit});
    // Put the first robot in its real place, clear of the core, before the court freezes.
    tick(g, .001);
    drift -= g.t
    demo = !!next.demo
    idle = attract || demo;
    quiet = performance.now()
    match++
    // The court waits for the first throw, so nobody loses time reading.
    g.started = false;
    g.lesson = true;
    opened = performance.now();
    clip = [];
    best = [];
    mark = 0;
    lastFrame = -1;
    current = null;
    ending = 0;
    hover = null;
    hud.clear()
    $id('intro').hidden = !idle;
    $id('card').hidden = true;
    $id('home').hidden = false;
    $id('who').textContent = visit.name;
    ended = 0;
    landed = null
    heardKind = ''
    sounds?.stop()
    // Replaces whatever scene was still running.
    const scenes = sceneFor({attract, ...next})
    entrance.begin(scenes)
    if (!calm) depart(GLIDE[scenes[0]], true)
}

if (channel) channel.onmessage = ({data}) => {
    if (board) {
        if (data.crowd) crowd = data.crowd
        if (data.live) {
            if (data.live.t < .5 && !data.live.demo) {
                until = 0;
                best = []
            }
            latest = data.live;
            lastPacket = performance.now()
        }
        if (data.title) lastPacket = 0
        if (data.replay?.length) {
            best = data.replay;
            until = -1
        }
    } else if (live && data.request) channel.postMessage({crowd, replay: best})
}
if (board) {
    s.add(c);
    channel?.postMessage({request: true})
}
if (live) {
    entrance.begin('welcome')
    $id('play').onclick = () => reset(false, {levelUp: level > 1})
    $id('wall').onclick = () => window.open('?board', 'tryoutRanking', 'popup,width=1200,height=740')
    const hush = on => {
        $id('sound').classList.toggle('live', on);
        $id('sound').setAttribute('aria-pressed', on)
        $id('loud').textContent = on ? 'Sound is on' : 'Turn sound on'
    }
    let loading, taps = 0
    $id('sound').onclick = async () => {
        const tap = ++taps
        if (!ctx) {
            ctx = new AudioContext()
            loading = loadSounds(ctx).then(recording => { sounds = makeSounds(ctx, ctx.destination, recording) })
        } else if (ctx.state === 'running') {
            sounds?.stop();
            await ctx.suspend();
            hush(false);
            return
        }
        await ctx.resume();
        hush(true)
        try {
            await loading
            if (tap === taps) sound('on')
        } catch {
            // No file, no sound. The next tap tries again.
            ctx?.close();
            ctx = undefined
            hush(false)
        }
    }
    // One tap turns the name tag over to the next name. Nobody types at a booth.
    $id('nick').onclick = () => {
        if (!current) return
        ending = performance.now() + STAY
        current.name = names[(names.indexOf(current.name) + 1) % names.length]
        visit.name = $id('who').textContent = current.name
        publish()
    }
    $id('again').onclick = () => {
        if (performance.now() <= settled) return
        if (turnOver()) return reset(true)
        // A win opens the next level. After a loss the same level starts again.
        const levelUp = g.won && level < LEVELS
        if (levelUp) level++
        reset(false, {levelUp, replay: true})
    }
    $id('home').onclick = () => performance.now() > settled && reset(true)
    // For the staff, who have the keyboard: L on the start screen switches "one level per turn".
    window.addEventListener('keydown', e => {
        if (!idle || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.key.toLowerCase() !== 'l') return
        single = !single
        told = performance.now() + 2600
        try {
            localStorage.setItem('court-turn', single ? 'one' : 'all')
        } catch {
        }
    })
}

/** At a busy booth a win ends the turn, so the next in line can play. */
const turnOver = () => single && g.won

function attract() {
    if (g.t > 32) return reset(true)
    if (!g.preview) g.preview = {step: 0, run: 2, shot: 1.1}
    const a = g.preview
    if (g.t >= a.run) {
        move(g, [3, 10, 11, 7, 4, 6][a.step++ % 6]);
        a.run = g.t + 3
    }
    if (g.t >= a.shot) {
        const b = g.bots.find(b => b.dead <= g.t);
        if (b) fire(g, b.x, b.z);
        a.shot = g.t + 1.4
    }
}

const reasons = {
    Playmaker: 'You kept the robots guessing.',
    Sharpshooter: 'You waited, peeked and made it count.',
    Entry: 'You went in first and kept throwing.'
}

function showCard() {
    const lost = g.shots ? loss(g) : null
    $id('card').hidden = false
    const up = g.won && level < LEVELS, over = turnOver()
    $id('again').innerText = over ? 'New\nplayer' : up ? 'Level ' + (level + 1) : 'Again'
    $id('home').hidden = over
    const beat = g.level > 1 && g.beat?.at, {hit = 0, fooled = 0} = g.routes || {}
    pennant.paint({
        outcome: g.won ? 'won' : lost ? 'lost' : '',
        title: g.won ? 'You won!' : !lost ? 'Warm-up' : g.core <= 0 ? 'Core lost' : 'Time’s up',
        icon: g.won ? 'won' : !lost ? 'Warm-up' : g.core <= 0 ? 'core' : 'time',
        lead: g.won ? `Level ${level}. You are the ${current.role}` : 'Everyone starts here',
        role: `Play style: ${current.role}`,
        why: lost ? lost.why : g.shots ? reasons[current.role] : 'Click a robot to throw. That is all you need to start.',
        next: lost?.next,
        score: g.score,
        stats: [
            lost?.stat || [current.accuracy + '%', 'throws|that hit'],
            hit + fooled ? [`${hit} of ${hit + fooled}`, 'routes they|guessed'] : beat ? [beat.toFixed(1) + ' s', 'your timing,|they learned'] : [current.median === null ? '–' : (current.median / 1000).toFixed(1) + ' s', 'reaction|time'],
            [String(current.surprises), 'times you|fooled them'],
            [current.habit, 'habit they|spotted']
        ],
        note: 'Just for fun, not a scientific test'
    })
}

function booth(ms, frameTime) {
    if (board) {
        if (best.length && (until === -1 || (ms - lastPacket > 12000 && ms - until > 16000))) until = ms + best.length * 85
        const from = ms < until ? 'best' : latest && ms - lastPacket < 1100 ? 'match ' + latest.match : 'nobody'
        // One picture becomes the next. It never cuts to another court.
        if (source && source !== from) fade()
        if (source !== from && from === 'nobody') init(g = start(), 4)
        source = from
        if (from === 'best') {
            g = best[Math.max(0, best.length - Math.ceil((until - ms) / 85))];
            showing = 'Best throw, again'
        } else if (from === 'nobody') showing = 'Press Play to join'
        else {
            g = latest;
            showing = g.demo ? 'Demo. Press Play to join' : 'Playing now  ' + g.score
        }
        if (crowd[0] && crowd[0].day !== day()) crowd = []
        roll.paint(crowd, showing, fontsReady, ORDER)
        roll.update(ms / 1000, calm)
        return
    }
    if (!live) return
    if (idle && !demo) {
        if (ms - beatAt > 500) {
            beatAt = ms
            channel?.postMessage({title: true})
        }
        // Nobody has touched anything for a while, so the game shows itself. Not for those who asked for less motion.
        if (!calm && !entrance.holds && ms - quiet > QUIET) reset(false, {demo: true})
        return
    }
    if (demo && !entrance.holds) {
        attract()
        if (!demo) return
    }
    // Until the first throw the court waits, and the second screen has to know that somebody is there.
    if (g.t - lastFrame >= .064 || ms - beatAt > 500) {
        beatAt = ms
        lastFrame = g.t;
        const frame = {...take(g), match, demo}
        if (!idle) {
            clip.push(frame);
            if (clip.length > 55) clip.shift()
            if (g.highlight > mark) {
                best = clip.slice();
                mark = g.highlight;
                g.after = 9
            } else if (g.after > 0) {
                best.push(frame);
                g.after--
            }
        }
        channel?.postMessage({live: frame})
    }
    if (!idle && g.done && !ending) {
        ending = ms + STAY
        settled = ms + 700
        current = {...result(g), id: visit.id, name: visit.name}
        showCard()
        if (g.shots) publish()
        channel?.postMessage({replay: best})
        sound(g.won ? 'win' : 'lose')
    }
    if (ending) $id('ring').style.setProperty('--left', clamp((ending - ms) / STAY, 0, 1).toFixed(3))
    if (ending && ms >= ending || !idle && !g.started && !entrance.holds && ms - opened > WAIT) reset(true)
}

/** Turns a projected point into shares of the 1600 by 900 stage, whatever the window shows around it. */
const onStage = v => [((v.x + 1) * .5 * view.w - (view.w - 1600) / 2) / 1600, ((1 - v.y) * .5 * view.h - (view.h - 900) / 2) / 900]
const screen = (x, y, z) => onStage(new T.Vector3(x, y, z).project(c))

/** What the pointer is on: the core, a cover circle, or a robot to throw at. */
function pick(u, v) {
    const dist = (x, y, z) => {
        const [a, b] = screen(x, y, z);
        return Math.hypot((a - u) * 1.778, b - v)
    }
    const open = !practice && !g.claim && g.hits >= 3
    if (open && dist(coreAt.x, BALL, coreAt.z) < .1) return {core: true, pad: 10}
    const up = g.bots.filter(b => b.dead <= g.t)
    let id = -1, near = .079;
    pads.forEach((p, i) => {
        const d = Math.min(dist(p.x, .57, p.z - .5), dist(p.x, .04, p.z + .33));
        if (d < near) {
            id = i;
            near = d
        }
    })
    if (id >= 0 && !up.some(b => dist(b.x, 1.93, b.z) < .073)) return {pad: id}
    const b = up.sort((a, b) => dist(a.x, 1.93, a.z) - dist(b.x, 1.93, b.z))[0]
    if (!b) return {}
    const [tx, ty] = screen(b.x, 1.93, b.z)
    let dx = (u - tx) / (screen(b.x + 1, 1.93, b.z)[0] - tx)
    if (g.hits < 3 && Math.abs(dx) < 1.7) dx *= .34
    return {
        bot: g.bots.indexOf(b),
        x: b.x + dx,
        z: b.z + (Math.abs(ty - v) > .085 ? 4 : 0),
        near: dist(b.x, 1.93, b.z) < .11
    }
}

const spot = e => {
    const q = canvas.parentElement.getBoundingClientRect();
    return [(e.clientX - q.left) / q.width, (e.clientY - q.top) / q.height]
}

function input(e) {
    if (board || demoMode || idle || g.done) return
    const at = pick(...spot(e))
    if (at.pad !== undefined) {
        g.started = true;
        move(g, at.pad);
        g.hold = true
    } else if (at.bot !== undefined) {
        g.started = true;
        if (g.t >= g.lock) sound('throw')
        fire(g, at.x, at.z)
    }
}

// During a scene a click or key only skips it. It is caught before the court can see it, so it never throws.
const skip = e => {
    quiet = performance.now()
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
    // During the demo it goes back to the title. Play does not need that: it goes straight into a match.
    if (demo) return document.activeElement === $id('play') && ['Enter', ' '].includes(e.key) || e.target.closest?.('#play') ? undefined : reset(true)
    if (!entrance.press()) return
    if (!entrance.kind) calm ? fade() : depart(GLIDE.skip)
    if (!entrance.kind) sounds?.stop()
    e.preventDefault();
    e.stopPropagation()
    opened = performance.now()
}
window.addEventListener('pointerdown', skip, true)
window.addEventListener('keydown', skip, true)
window.addEventListener('pointermove', () => { if (!demo) quiet = performance.now() })

canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId);
    input(e)
}
onpointerup = onblur = onpointercancel = () => g.hold = false
canvas.onpointermove = e => {
    const [u, v] = spot(e)
    hover = live && !idle && !g.done && e.pointerType !== 'touch' ? [u, v] : null
    if (g.hold && e.buttons && g.peek > .8 && g.t > g.lock && v < .46) input(e)
}
canvas.onpointerleave = () => hover = null
let last = 0, slowFrames = 0, reduced = false

/** The stage stays 16:9. A wider or taller window sees more sky and city around it, up to about 21:9. */
function fit() {
    const k = Math.min(innerWidth / 1600, innerHeight / 900) || 1, sharp = reduced ? .7 : 1
    view.w = Math.min(2400, Math.max(1600, Math.round(innerWidth / k)))
    view.h = Math.min(1400, Math.max(900, Math.round(innerHeight / k)))
    const left = (view.w - 1600) / 2, top = (view.h - 900) / 2
    r.setSize(Math.round(view.w * sharp), Math.round(view.h * sharp), false)
    Object.assign(canvas.style, {width: view.w / 16 + '%', height: view.h / 9 + '%', left: -left / 16 + '%', top: -top / 9 + '%'})
    // On the second screen the court moves left to make room for the hanging list.
    c.setViewOffset(1600, 900, (board ? 185 : 0) - left, -top, view.w, view.h)
}

fit()
window.addEventListener('resize', fit)

/** Paints the scoreboard and moves the marks that point at the thing it names. */
function guide(t, dt) {
    const show = !idle && !g.done && !entrance.holds
    document.body.classList.toggle('start', idle)
    const air = board ? drift : t + drift
    const line = board ? watching(g) : show ? coach(g) : {}
    for (const d of g.discs) landed = {x: d.x, z: d.z}
    const title = {title: 'TRYOUT', text: 'The robots learn your habits. <b>Can you fool them?</b>'}
    if (told > performance.now()) sign.paint({title: 'STAFF', text: single ? 'One level per turn: <b>on</b>' : 'One level per turn: <b>off</b>'})
    else if (empty()) sign.paint(title)
    else if (demo || g.demo) sign.paint({title: 'DEMO', text: 'Want a go? <b>Press Play</b>'})
    else if (show || board) {
        sign.level(g.level || 1)
        hud.board(g, line)
        // A blocked throw is only news while cover is still new.
        if (g.event && !board && (g.event !== 'BLOCKED' || g.stage === 0)) hud.impact(g, landed)
    } else if (entrance.kind === 'first') {
        // The robots land first. Then the board says which level this is.
        sign.paint(calm || entrance.age > 1.6 ? {name: 'LEVEL ' + level} : title)
    } else if (entrance.kind === 'again') sign.paint({name: 'LEVEL ' + level})
    else if (entrance.kind === 'level') sign.paint({title: 'LEVEL ' + level, text: TRICKS[level]})
    else sign.paint({name: 'TRYOUT'})
    sign.light(entrance.kind === 'welcome' && !calm ? entrance.age / .8 : 1)
    sign.update(air, g.done && !g.won ? '' : empty() || demo || g.demo || !show && !board ? 'title' : line.urgent ? 'urgent' : line.win ? 'win' : '')
    g.event = ''
    words.update(t, c, calm)
    if (g.done) words.clear()

    // One arrow, on the thing the board is talking about.
    const b = g.bots[line.bot], [above, color] = line.id === 'goal' ? [[coreAt.x - 3.1, BALL, coreAt.z], 0xffc234]
        : line.id === 'core' ? line.safe ? [[pads[10].x, .5, pads[10].z + .33], 0xffc234] : []
            : b?.dead <= t && (line.culprit || !attacking(g, b)) ? [[b.x, b.kind === 'Spotter' || b.kind === 'Captain' ? 4.9 : 3.3, b.z + .3], line.culprit ? 0xff5a36 : teal]
                : line.pad >= 0 ? [[pads[line.pad].x, .5, pads[line.pad].z + .33], 0x4df5d5]
                    : line.self && !g.move ? [[g.x, 3.4, g.z], 0x4df5d5] : []
    // It is gone as soon as the player stands on the circle.
    props.pointer.visible = show && !board && !!above && !(line.pad === g.pad && !g.move)
    if (above) {
        props.pointer.position.set(above[0], above[1] + (calm ? 0 : .3 * Math.abs(Math.sin(t * 5))), above[2]);
        props.pointer.color(color)
        props.pointer.front(line.pad >= 0)
        // Beside the core it points sideways, so it never covers the board.
        props.pointer.rotation.z = line.id === 'goal' ? Math.PI / 2 : 0
    }
    props.gadgets.forEach((m, i) => {
        m.visible = show && !!line.gadget
        m.position.set(pads[i + 3].x, 1.75, pads[i + 3].z - .7);
        m.spin(t)
    })
    shieldPack.visible = !idle && g.gear === 'Shield'
    bouncePack.visible = !idle && g.gear === 'Bounce'
    standee(t, g.decoy, calm)

    if (show) hud.pickup(g)
    // White is you, teal is what to click next, gold takes the core, red is danger. At most two show at once.
    const over = hover && show ? pick(...hover) : {}
    canvas.style.cursor = over.pad !== undefined ? 'pointer' : 'crosshair'
    covers.forEach((m, i) => {
        const here = i === g.pad && !g.move,
            called = !g.move && over.pad === undefined && (i === line.pad || line.id === 'core' && i === 10)
        // Next to your own there is one more: the one being run to, else the one under the pointer, else the one to use next.
        const loud = called || (g.move ? g.move.id === i : over.pad === i)
        // The called circle lies over cover but under the player.
        m.material.transparent = !called
        const gold = line.id === 'core' && i === 10
        if (gold) goldRing.scale.setScalar(line.safe && !calm ? 1.06 + .08 * Math.sin(t * 9) : .94)
        // Pale gold while they are about to throw, bright gold the moment the run is safe.
        m.material.color.setHex(here ? g.warning ? red : white : gold ? line.safe ? 0xff9d00 : 0xd9a441 : teal)
        // Cover hides most of a circle, so the one to click draws on top of it.
        m.material.depthTest = !called
        m.renderOrder = called ? 5 : 0
        // The circles belong to a match, so the title has none.
        m.visible = !empty()
        m.material.opacity = !gold && (here || loud) ? 1 : 0
        if (gold) m.material.transparent = true
        if (gold && !line.safe) m.scale.setScalar(1.25)
        else m.scale.setScalar(called && !calm ? (gold ? 1.6 : 1.12) + .12 * Math.sin(t * 9) : gold ? 1.6 : over.pad === i ? 1.12 : 1)
    })

    goldRing.visible = show && line.id === 'core'
    // The light shows the way from the start: thin and pale while they are about to throw, wide and bright once it is safe.
    const go = show && line.id === 'core' && !!line.safe
    shaft.visible = show && line.id === 'core'
    shaft.scale.x = shaft.scale.z = go ? 1 : .45
    if (go && !g.green) {
        // The sign says to wait for this word.
        words.say('Go!', 0, 'big', pads[10].x + 2.1, 1.7, pads[10].z + .4, t)
        sound('go')
    }
    // The word goes the moment it is no longer true, so it never stands beside a robot that is throwing.
    if (!go && g.green) words.drop('Go!')
    g.green = go
    if (shaft.visible) shaft.material.opacity = !go ? .34 : calm ? .6 : .55 + .12 * Math.sin(t * 6)
    const seen = habit(g), watchingVolley = g.volley && (!g.volley.done || t < g.volley.doneAt + 2.4), left = (g.rewardUntil || 0) - t
    watch.update(t, dt, {
        look: watchingVolley ? g.volley.x : g.x,
        volley: watchingVolley,
        lane: seen.lane,
        sure: g.done || empty() ? 0 : seen.sure,
        // Once they have been fooled in the first round, that lane costs nothing any more.
        locked: (g.stage === 2 || watchingVolley && g.volley.done !== 'fooled') && !g.done,
        free: watchingVolley && g.volley.done === 'fooled',
        charged: g.charged ? t - g.charged : -1,
        fooled: left > 0 && left <= 1.5 ? 1 - left / 1.5 : 0,
        bots: g.bots.map(b => ({x: b.x, z: b.z, up: !watchingVolley && b.dead <= t && !g.done && !empty()}))
    })
    core.update(air, dt, {
        state: g.stage && g.core <= 0 ? 'lost' : g.claim ? 'held' : g.hits >= 3 ? 'open' : 'locked',
        power: g.core,
        hits: Math.min(3, g.hits),
        shake: g.claim && hud.drainAt > 0 ? t - hud.drainAt : -1
    })
    document.body.classList.toggle('hurt', show && t - g.hitAt < .45)
}

function draw(ms) {
    let dt = last ? Math.max(0, Math.min(1, (ms - last) / 1000)) : 0;
    if (!reduced && !document.hidden) {
        slowFrames = dt > .045 ? slowFrames + 1 : Math.max(0, slowFrames - 1)
        if (slowFrames >= 10) {
            reduced = true;
            fit();
            sun.shadow.mapSize.set(1024, 1024);
            sun.shadow.map?.dispose();
            sun.shadow.map = null
        }
    }
    last = ms;
    if (!board && ms >= (g.freeze || 0) && !entrance.holds && (practice || g.started || demo)) {
        for (let left = dt; left > 0; left -= 1 / 60) tick(g, Math.min(1 / 60, left))
    } else if (board || !entrance.holds && !(ms < g.freeze)) drift += Math.min(dt, .05)
    let part = Math.min(dt, .05)
    if (entrance.holds) {
        // A slow first frame, while the page loads, must not eat the scene.
        // Nor does it begin before the page draws evenly.
        if (warm < 3) warm = dt > 0 && dt < .034 || ms - began > 1500 ? warm + 1 : 0
        if (warm < 3) part = 0
        drift += part
        hear()
        if (entrance.step(part)) opened = ms
    }
    glide.age += part
    booth(ms, dt)
    if (fading) {
        ghost.style.opacity = 1 - ease((ms - fading) / FADE)
        if (ms - fading > FADE) {
            ghost.hidden = true
            fading = 0
        }
    }
    // On the second screen the match time jumps with every packet, so the air has its own clock there.
    const nobody = empty(), air = board ? drift : g.t + drift
    const moving = glide.age < glide.length, way = moving ? glide.age / glide.length : 1
    const scene = entrance.kind, moment = entrance.age, act = scene === 'level' ? calm ? still[level] : trick(TRICK[level], moment) : null
    let t = g.t, impact = g.burst, age = impact ? t - impact.t : 99
    if (impact && g.lastImpact !== impact) {
        g.lastImpact = impact;
        g.freeze = ms + 48;
        if (!idle) sound('hit')
    }
    let kick = !calm && age < .2 ? Math.cos(age * 25) * (.2 - age) : 0
    // At the end the camera walks up to the player, and the result drops in beside them.
    ended = live && g.done && !idle ? T.MathUtils.damp(ended, 1, calm ? 60 : 4, dt) : 0
    const mix = (a, b) => a + (b - a) * ended, side = g.x - 2.25
    if (nobody) Object.assign(want, TITLE)
    else {
        want.x = want.lx = mix(g.x * .18, side)
        want.y = mix(REST.y + kick * .5, 4.3)
        want.z = mix(REST.z + kick, g.z + 9)
        want.ly = mix(REST.ly, 2.95)
        want.lz = mix(REST.lz, g.z)
    }
    const shot = scene === 'level' && !calm ? camera(scene, moment, TRICK[level]) : null
    if (shot) for (const key in want) want[key] += (shot[key] - want[key]) * shot.k
    const at = blend(now.view, was.view, want, way)
    c.position.set(at.x, at.y, at.z)
    c.lookAt(at.lx, at.ly, at.lz)
    haze.material.opacity = clamp((at.y - 8) / 6, 0, 1)
    haze.visible = haze.material.opacity > 0
    c.updateMatrixWorld()
    // A run to the next lesson, or the way home from where the last match ended.
    const home = moving && jog(was.hero, act?.run || g, glide.fresh ? glide.age / Math.min(1, glide.length) : way)
    const run = home || act?.run
    now.hero.x = run ? run.x : g.x
    now.hero.z = run ? run.z : g.z
    hero.root.position.set(now.hero.x, 0, now.hero.z)
    // On the title the player looks at whoever stands there, and turns to the court on the way down.
    const front = nobody ? Math.PI : 0
    now.face = moving ? was.face + (front - was.face) * ease(nobody ? way * 2 - 1 : way * 1.4) : front
    hero.root.rotation.y = now.face
    if (t < thrownAt) thrownAt = -9
    for (const d of g.discs) thrownAt = Math.max(thrownAt, d.t)
    const to = g.move && pads[g.move.id]
    // Upright on the title, behind cover once the robots are coming.
    const upright = nobody || moving && glide.fresh && was.face > 1 && way < .6
    hero.pose({
        t: air, dt, pack: g.gear === 'Shield' || g.gear === 'Bounce', peek: upright ? .8 : g.peek, moving: run ? run.moving : !!g.move, sliding: run ? run.sliding : !!g.slide,
        dx: run ? run.dx : to ? to.x - g.move.x : 0, dz: run?.moving ? run.dz : to ? to.z - g.move.z : -1,
        throwAge: act ? act.throwAge : g.done ? 99 : t - thrownAt, hurtAge: g.hitAt && t >= g.hitAt ? t - g.hitAt : 99,
        won: !!g.done && !!g.won, lost: !!g.done && !g.won
    })
    sparks.forEach((m, i) => {
        m.visible = age < .46
        if (m.visible) {
            let d = .7 + age * (3 + i % 4);
            m.position.set(impact.x + d * Math.sin(i * 2.4), 1.7 + d * Math.cos(i * 2.4) - age * age * 4, impact.z + Math.sin(i) * d * .5);
            m.scale.setScalar(1.5 - age * 3)
        }
    })
    // The robot that caught you stays beside you just long enough to be seen, then the way out is clear again.
    const caught = g.hitBy?.why === 'still' && t >= g.hitAt && t < g.hitAt + .8 && !g.move
    // In the last round the sign counts the robots, so no extra one comes in: the nearest of them takes aim instead.
    const hunter = g.stage === 2 && g.warning && !g.done && g.bots.filter(b => b.dead <= t).sort((a, b) => Math.abs(a.x - g.x) - Math.abs(b.x - g.x))[0]
    flanker.visible = (!!g.warning || caught) && !g.done && g.stage < 2
    incoming[4].visible = (flanker.visible && !caught || !!hunter) && g.remaining < .66
    hunt.visible = !!hunter
    if (hunter) {
        aimBeam(hunt, hunter)
        const f = clamp(g.remaining / .66, 0, 1)
        incoming[4].position.set(g.x + (hunter.x - g.x) * f, 1 + f + .72 * Math.sin(f * Math.PI), g.z + (hunter.z - g.z) * f)
    }
    if (flanker.visible) {
        const x = g.x + (g.x > 0 ? -1 : 1) * (4 + (caught ? 0 : g.remaining))
        // It comes in nearer to the camera, low in the picture, so it leaves the robots at the wall in view.
        const z = Math.max(g.z - 2, Math.min(g.z + 5, 1.4))
        flanker.position.set(x, 1.6, z)
        let f = clamp(g.remaining / .66, 0, 1)
        incoming[4].position.set(g.x + (x - g.x) * f, 1 + 2 * f, g.z + (z - g.z) * f)
    }
    ambush.update(act ? moment : t, act ? act.mark : g.done ? null : g.ambush, g.bots, calm)
    const v = g.volley, volleyPose = volley.update(t, g, calm)
    const seen = habit(g)
    bots.forEach((a, i) => {
        const b = g.bots[i], shot = volleyPose?.shots[i]
        const aiming = !!shot?.active, recoil = aiming ? volleyPose.recoil : 0
        const drop = ['first', 'again', 'demo'].includes(scene) && !calm && b ? robotDrop(scene, i, moment, b.dead <= t) : null
        a.visible = !!b && !nobody && (drop ? drop.show : b.dead <= t);
        const old = was.bots[i], here = now.bots[i]
        // A robot of the match before, or one that a skip has sent away, flies off instead of being gone at once.
        if (moving && old.show && glide.age < LEAVE && (glide.fresh || !a.visible)) {
            beam[i].visible = incoming[i].visible = false
            tumbling(i, false)
            a.visible = true
            a.rotation.set(0, 0, 0)
            const off = leave(glide.age, old.falls)
            a.scale.set(1.2, 1.2 * off.tuck, 1.2)
            a.position.set(old.x, old.y + off.y, old.z + (BEHIND - old.z) * off.back)
            a.children[0].material.color.setHex(shellColors[old.kind] || red)
            dressed[i].show(old.kind, {t, hp: 9})
            return void Object.assign(here, {show: true, falls: old.falls, kind: old.kind, x: old.x, y: a.position.y, z: a.position.z})
        }
        here.show = false
        beam[i].visible = !aiming && !!b && a.visible && b.next - t < .65 && !g.done
        if (beam[i].visible) aimBeam(beam[i], b)
        incoming[i].visible = beam[i].visible
        if (beam[i].visible) {
            let f = clamp((b.next - t) / .65, 0, 1);
            incoming[i].position.set(g.x + (b.x - g.x) * f, 1 + f + .72 * Math.sin(f * Math.PI), g.z + (b.z - g.z) * f)
        }
        const slim = drop ? 1.2 / Math.sqrt(drop.squash) : 1.2
        a.scale.set(slim, drop ? 1.2 * drop.squash : 1.2, slim)
        a.rotation.set(0, 0, 0)
        if (b) a.children[0].material.color.setHex(shellColors[b.kind] || red)
        if (!a.visible) {
            const f = (t - b?.impact) / .47
            if (!(f >= 0 && f < 1) || g.done || drop || nobody) return
            tumbling(i, true)
            a.visible = true
            knocked.t = b.impact
            knocked.hp = g.stage === 2 ? Math.max(1, b.hp) : 9
            dressed[i].show(b.kind, knocked)
            // Pivot about the shell, not the hover jet. Clear the wall at z=-14
            // before gravity takes the whole robot below the parapet.
            const h = 1.85, spin = calm ? 0 : -6.6 * f
            const depth = b.z - (b.z + 17.6) * (1 - (1 - f) ** 2)
            const arc = 4 * f * (1 - f)
            const outer = Math.abs(b.x) > 4
            const height = h + .22 + (outer ? 1.73 : .93) * arc - 34 * Math.max(0, f - .54) ** 2
            const drift = outer ? -Math.sign(b.x) * Math.min(1.1, Math.abs(b.x) - 4) * arc : 0
            a.rotation.x = spin
            a.position.set(b.x + drift, height - h * Math.cos(spin), depth - h * Math.sin(spin))
            Object.assign(here, {show: true, falls: true, kind: b.kind, x: a.position.x, y: a.position.y, z: a.position.z})
            return
        }
        tumbling(i, false)
        const yaw = aiming ? shot.yaw : 0
        a.rotation.z = aiming ? 0 : Math.sin(4 * air + i) * .09
        a.rotation.y = yaw
        a.position.set((aiming ? shot.x : b.x) - .55 * recoil * Math.sin(yaw), aiming ? (b.kind === 'Rusher' ? .45 : .04) : (g.stage === 2 ? .52 : .22) + .1 * Math.sin(air * 5 + i),
            b.z - .55 * recoil * Math.cos(yaw))
        if (drop) {
            // The ones that only say hello land in the lanes the first robot leaves free.
            if (b.dead > t) a.position.x = [-6.6, 0, 6.6].filter(x => Math.abs(x - g.bots[0].x) > 3)[i - 1] ?? 6.6
            a.position.y += drop.y
            a.position.z += (BEHIND - a.position.z) * drop.back
        }
        // After a skip it lands from where it was, or comes in quickly if it had not shown up yet.
        if (moving && !glide.fresh) {
            const k = 1 - ease(way)
            if (old.show && old.kind === b.kind) a.position.lerp(aim.set(old.x, old.y, old.z), k)
            else {
                const over = vault(k)
                a.position.y += over.y
                a.position.z += (BEHIND - a.position.z) * over.back
            }
        }
        Object.assign(here, {show: true, falls: false, kind: b.kind, x: a.position.x, y: a.position.y, z: a.position.z})
        if (act && !i) a.rotation.x = -.35 * act.flash
        const attack = !g.done && attacking(g, b)
        const hop = b.batted ? (t - b.batted) / .55 : 1
        dressed[i].show(b.kind, {
            t, guarding: !practice && guarded(g, b), volley: aiming, recoil, charge: aiming ? volleyPose.charge : attack ? clamp(1 - (b.next - t) / .65, 0, 1) : 0,
            hp: g.stage === 2 ? b.hp : 9,
            // Their eyes sit on the lane they expect, and turn to the player only to throw.
            gaze: aiming ? 0 : attack ? Math.atan2(g.x - b.x, g.z - b.z) : Math.atan2((seen.lane - 1) * 6.6 * seen.sure + g.x * (1 - seen.sure) - b.x, 1 - b.z),
            focus: g.done ? 0 : seen.sure, paddle: act ? i ? 0 : act.paddle : practice || g.done ? 0 : paddles(g, i).up, bat: act ? act.bat : hop >= 0 && hop < 1 ? 1 - hop : 0,
            // Dizzy or throwing, never both at once.
            dizzy: g.done && g.won ? 1 : attack || g.volley && !g.volley.done ? 0 : clamp(((g.clumsy || 0) - t - 2.2) / .4, 0, 1)
        })
    })
    // guide() uses up the event, so the sound of a hit is decided first.
    if (['TAGGED', 'FLANKED'].includes(g.event) && !idle) sound('hurt')
    if (!practice) guide(t, dt)
    else {
        sign.paint({title: 'TRYOUT', text: 'Practice court. <b>Throw at anything</b>', turn: fontsReady})
        watch.update(t, dt, {lane: 1, sure: 0, bots: []})
    }
    discs.forEach((m, i) => {
        let d = g.discs[i];
        m.visible = !!d;
        if (d) {
            let f = (t - d.t) / d.d;
            m.position.set(d.from + (d.x - d.from) * f, 1.83 + .42 * Math.sin(Math.PI * f), d.at + (d.z - d.at) * f);
            m.rotation.x = 1.12;
            m.rotation.z = t * 12
        }
    })
    if (act?.disc) {
        const b = g.bots[0], m = discs[0]
        m.visible = true
        m.position.set(g.x + (b.x - g.x) * act.dx, 1.83 + act.dy, g.z + (b.z - g.z) * act.dz)
        m.rotation.set(1.12, 0, (t + drift) * 12)
    }
    let a = g.burst;
    boom.visible = !!a && t - a.t < .34;
    if (boom.visible) {
        boom.position.set(a.x, 1.45, a.z);
        boom.rotation.x = 0;
        boom.scale.setScalar(.35 + 5 * (t - a.t))
    } else if (act?.flash) {
        boom.visible = true
        boom.position.set(g.bots[0].x, 1.45, g.bots[0].z + .6)
        boom.scale.setScalar(2.05 - 1.6 * act.flash)
    }
    // Hold foreground cover down until the old position is clear again.
    const decoy = g.decoy, showCardboard = decoy && t >= decoy.t && t < decoy.until
    const showTarget = v && (!v.done || v.done === 'fooled' && t < v.doneAt + .94)
    covers.forEach((ring, i) => {
        // Whatever stands between the camera and the player sinks into the roof.
        const p = pads[i]
        const foreground = showTarget && p.z > v.z + .55 && p.z < v.z + 5.5 && Math.abs(p.x - v.x) < 2.6
            || showCardboard && p.z > decoy.z + .55 && p.z < decoy.z + 5.5 && Math.abs(p.x - decoy.x) < 2.6
        const low = p.z > g.z + .55 && (ended > .02 || Math.abs(p.x - g.x) < 2.3 && p.z - g.z < 5.5)
            // On the title nothing stands in front of the player, and it stays down until they have turned and stepped off.
            || i === g.pad && (nobody || moving && now.face > 1.2)
            // Cover in the way of a run ducks too, so nobody runs through a solid box.
            || crossed(p, i, home?.moving ? g : g.move && pads[g.move.id])
            // The gold circle lies behind its own cover, so that cover lies down while the sign sends you there.
            || i === 10 && g.coach?.line?.id === 'core' && !g.done
        ring.parent.scale.y = T.MathUtils.damp(ring.parent.scale.y, foreground ? .008 : low ? .16 : 1, calm ? 60 : 11, dt)
    })
    // The sign moves into the open sky beside the result, the same size from every cover.
    const far = c.position.z + 17.2
    wantSign.x = mix(0, side + .425 * far)
    wantSign.y = mix(9.05, 4.3 + .163 * far)
    wantSign.s = mix(.92, .0236 * far)
    if (nobody) Object.assign(wantSign, TITLE_SIGN)
    blend(now.sign, was.sign, wantSign, way)
    sign.root.position.set(now.sign.x, now.sign.y, -17.2)
    sign.root.scale.setScalar(now.sign.s)
    // The result is pulled up on its ropes when the next player or match begins.
    const lift = moving && was.card && !ended ? glide.age / LEAVE : 1
    now.card = pennant.root.visible = ended > .02 || lift < 1
    if (now.card) {
        // Close to the camera, so no plant can stand in front of it.
        if (ended) Object.assign(now.hang, {x: g.x - 3.45, z: g.z + 4.7})
        pennant.root.position.set(now.hang.x, 0, now.hang.z)
        pennant.update(ended ? (ms - settled + 700) / 1000 : 9, ms / 1000, calm)
        if (!ended) pennant.root.position.y += 9 * lift ** 2
    }
    react(t, g.discs, g.bots, impact, air)
    if (ctx?.state === 'running' && !idle && !g.done) {
        if (g.move && !g.slide && t > (g.stepAt || 0)) {
            sound('step')
            g.stepAt = t + .22
        }
        if (g.warning && !g.warned) sound('warning')
        g.warned = g.warning
        // The whole team fires at once.
        const shot = g.volley && !g.volley.done && g.volley.land - t < VOLLEY.fly && g.volley.land
        if (shot && shot !== g.fired) sound('volley')
        g.fired = shot || g.fired
        // The ring, and how it ends.
        const a = g.ambush, stage = a && a.from + a.done
        if (stage && stage !== g.rung && a.done !== 'over') sounds?.play(a.done === 'hit' ? 'bat' : a.done ? 'miss' : 'mark')
        g.rung = stage || g.rung
        for (const b of g.bots) if (b.dead <= t && b.next - t < .65 && b.called !== b.next) {
            sound('windup')
            b.called = b.next
        }
    }
    r.render(s, c);
    requestAnimationFrame(draw)
}

let began = 0
/** Prepares every picture and shader first, also those for later, so nothing stutters once the player starts to fall. */
async function open() {
    try {
        await document.fonts?.load('400 40px Lilita')
        await r.compileAsync(s, c)
        const off = []
        s.traverse(m => {
            if (!m.visible) off.push(m)
            m.visible = true
        })
        r.render(s, c)
        for (const m of off) m.visible = false
    } catch (e) {
        console.warn('Warm-up skipped', e)
    }
    quiet = began = performance.now()
    if (live) $id('intro').hidden = !idle
    // At once, so the warm-up picture never reaches the screen.
    draw(began)
}
open()

/** Where things are on screen, 0 to 1, for the scripted player. */
window.readScene = () => ({
    t: g.t,
    volley: g.volley,
    decoy: g.decoy,
    gear: g.gear,
    pad: g.pad,
    stage: g.stage,
    hold: !!g.hold,
    peek: g.peek,
    warning: !!g.warning,
    claim: !!g.claim,
    hits: g.hits,
    trapReady: !!g.trapReady,
    watch: g.watch,
    done: !!g.done,
    started: !!g.started,
    level: g.level,
    scene: entrance.kind,
    sceneAge: entrance.age,
    paddles: paddles(g),
    ambush: g.ambush && {pad: g.ambush.pad, done: g.ambush.done, land: g.ambush.land},
    routes: g.routes,
    single,
    beats: g.beats || 0,
    offbeat: g.offbeat || 0,
    idle,
    demo: demo || !!g.demo,
    title: empty(),
    // How far the camera and the player moved since the last picture was taken, for the checks.
    view: {...now.view},
    hero: {...now.hero},
    shown: now.bots.map(b => ({...b})),
    text: $('#line').textContent,
    word: hud.word,
    line: g.coach?.line?.id,
    safe: !!g.coach?.line?.safe,
    spoken: g.coach?.changes || 0,
    target: g.coach?.line?.pad ?? -1,
    bots: g.bots.map(b => ({
        impact: b.impact,
        up: b.dead <= g.t,
        kind: b.kind,
        guarded: guarded(g, b),
        attack: attacking(g, b),
        at: screen(b.x, 1.93, b.z)
    })),
    pads: pads.map(p => screen(p.x, .3, p.z)),
    core: screen(coreAt.x, BALL, coreAt.z)
})
/** The outline of each robot as drawn, in screen shares: left, right, top, bottom. For tools/overlap.mjs. */
window.readShapes = () => bots.map((a, i) => {
    const b = g.bots[i], out = [9, -9, 9, -9], v = new T.Vector3()
    if (!b || b.dead > g.t || !a.visible) return null
    a.updateWorldMatrix(true, true)
    a.traverseVisible(m => {
        if (!m.isMesh || m.isInstancedMesh || m.material.transparent) return
        const p = m.geometry.attributes.position
        for (let k = 0; k < p.count; k += Math.ceil(p.count / 40)) {
            v.fromBufferAttribute(p, k).applyMatrix4(m.matrixWorld).project(c)
            const [x, y] = onStage(v)
            out[0] = Math.min(out[0], x); out[1] = Math.max(out[1], x)
            out[2] = Math.min(out[2], y); out[3] = Math.max(out[3], y)
        }
    })
    return {kind: b.kind, box: out}
})
window.readTrial = () => [g.t, g.pad, g.hits, g.shots, g.peek, g.stage, g.core, g.score, g.won, g.tell, g.reads, g.traps, g.downs, g.done, g.breaks]
// Deterministic input exercise for recording and regression checks.
if (demoMode) {
    const precise = location.search.includes('precision')
    if (!practice) init(g, 7)
    let next = .7, run = 1.8, n = 0
    const route = precise ? [5, 11, 13] : [3, 9, 12, 6]

    function demo() {
        if (g.done) return
        g.started = true
        if (g.t >= run) {
            move(g, route[n++ % route.length]);
            run = g.t + (precise ? 4.15 : 2.8)
        }
        g.hold = precise && next - g.t < .23
        if (g.t >= next) {
            const b = g.bots.filter(b => b.dead <= g.t && !guarded(g, b)).sort((a, b) => a.hp - b.hp)[0]
            if (b) {
                fire(g, b.x + .24 * Math.sin(7 + g.t), b.z);
                next = g.t + (precise ? 1.24 : .94)
            }
        }
        requestAnimationFrame(demo)
    }

    demo()
}
