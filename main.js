import {take, rank, result, day, names, tone} from './booth.js'
import {decor} from './court.js'
import {init, guarded} from './match.js'
import * as T from 'three'
import {settings, pads, start, move, fire, tick, clamp} from './rules'

const $ = x => document.querySelector(x), canvas = $('canvas'), r = new T.WebGLRenderer({canvas, antialias: true}),
    s = new T.Scene(), c = new T.PerspectiveCamera(44, 16 / 9, .1, 160)
r.setSize(1600, 900, false);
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

const box = (p, x, y, z, w, h, d, k) => mesh(p, new T.BoxGeometry(w, h, d), k, x, y, z)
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
let hero = group(), body = group(hero)
const coral = 0xff531c
mesh(body, new T.CylinderGeometry(.42, .315, .76, 28), 0x222a77, 0, 1.22, 0).scale.z = .75
soft(body, 0, .93, 0, .69, .16, .51, 0x101b3a, .07)
soft(body, 0, 1.24, .291, .44, .05, .04, coral)

soft(body, 0, 1.49, 0, .88, .48, .52, 0x2549c9, .22)
oval(body, 0, 1.99, 0, .38, .37, .35, 0xfff3cf)
oval(body, 0, 1.95, .05, .36, .15, .318, dark)
soft(body, 0, 2.23, 0, .16, .27, .58, coral)
soft(body, 0, 1.49, .261, .43, .4, .08, dark)
for (let j of [-1, 1]) {
    soft(body, j * .103, 1.51, .314, .063, .244, .035, white).rotation.z = -.21
    oval(body, j * .34, 1.945, .015, .077, .152, .15, coral)
}
oval(body, 0, 1.79, 0, .38, .11, .32, coral)
const sash = soft(body, -.28, 1.66, .33, .55, .135, .052, coral)
const legs = [], arms = []
for (let j of [-1, 1]) {
    let a = group(hero);
    a.position.set(j * .265, .98, 0);
    oval(a, 0, -.23, 0, .15, .31, .15, dark);
    a.knee = group(a);
    a.knee.position.y = -.46;
    oval(a.knee, 0, -.21, 0, .14, .27, .13, dark);
    oval(a.knee, 0, -.42, -.09, .16, .11, .26, white);
    soft(a.knee, 0, -.48, -.09, .33, .085, .51, coral);
    legs.push(a)
    a = group(body);
    a.position.set(j * .4, 1.55, 0);
    oval(a, 0, -.27, 0, .13, .41, .13, white);
    oval(a, 0, -.66, 0, .13, .14, .14, dark);
    soft(a, 0, -.46, 0, .29, .16, .29, 0x1755de);
    arms.push(a)
}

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
    ring(a, 0, .06, 0, .96, red)
    return a
}

const bots = Array.from({length: 4}, robot), discs = Array.from({length: 6}, () => {
        const d = ring(s, 0, 0, 0, .56, 0xffff91);
        mesh(d, new T.CircleGeometry(.49, 28), 0xffae00, 0, 0, 0, false).material.side = T.DoubleSide;
        return d
    }),
    boom = ring(s, 0, 0, 0, 1, 0xffef5c)
const practice = location.search.includes('practice'), demoMode = location.search.includes('demo')
if (!practice) $('details').hidden = true
let g = start()
if (!practice) init(g, Math.floor(Math.random() * 900) + 1)
const core = ring(s, 0, .1, -6, 1.2, 0xffc234)
core.visible = !practice
const beam = bots.map(() => mesh(s, new T.CylinderGeometry(.035, .035, 1, 6), red, 0, 0, 0, false))

const sparks = Array.from({length: 18}, (_, i) => mesh(s, new T.OctahedronGeometry(.15), i % 2 ? 0xffcb26 : 0xffffff, 0, 0, 0, false))
const incoming = [...bots, null].map(() => {
    let d = oval(s, 0, 0, 0, .39, .39, .39, red);
    ring(d, 0, 0, 0, 1.4, 0xff592b);
    return d
})
const flanker = robot()
flanker.children[0].material.color.setHex(red)

function aimBeam(m, b) {
    let p = new T.Vector3(b.x, 1.4, b.z), q = new T.Vector3(g.x, .7, g.z)
    m.position.copy(p).lerp(q, .5);
    m.scale.y = p.distanceTo(q)
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.sub(p).normalize())
}

const points = document.querySelector('em');
points.hidden = practice;
const roundLabel = document.querySelector('strong')
const statusLabel = document.querySelector('small')
const hint = document.querySelector('footer')
const reaction = document.querySelector('#reaction')
const labels = document.querySelector('#tags')
let flash = 0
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
const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('tryout-1') : null
let crowd = [], latest, clip = [], best = [], mark = 0, lastFrame = -1, lastPacket = 0, until = 0, ctx, current,
    idle = live, ending = 0
try {
    crowd = JSON.parse(localStorage.getItem('court-top') || '[]').filter(x => x.day === day() && names.includes(x.name))
} catch {
}

function scores() {
    $id('ranking').replaceChildren()
    crowd.forEach((x, i) => {
        const li = document.createElement('li');
        li.textContent = (i + 1) + '   ' + x.name + ' • ' + x.score;
        $id('ranking').append(li)
    })
    if (!crowd.length) $id('ranking').textContent = 'Set the first score'
}

function publish() {
    crowd = rank(crowd, current);
    scores()
    try {
        localStorage.setItem('court-top', JSON.stringify(crowd))
    } catch {
    }
    channel?.postMessage({crowd})
}

function reset(attract) {
    g = start();
    init(g, 1 + Math.floor(Math.random() * 900));
    idle = attract;
    g.started = !attract;
    clip = [];
    best = [];
    mark = 0;
    lastFrame = -1;
    flash = 0;
    current = null;
    ending = 0;
    reaction.textContent = "";
    reaction.style.opacity = "0"
    $id('intro').hidden = !idle;
    $id('card').hidden = true;
    $id('nick').selectedIndex = 0
}

if (channel) channel.onmessage = ({data}) => {
    if (board) {
        if (data.crowd) {
            crowd = data.crowd;
            scores()
        }
        if (data.live) {
            if (data.live.t < .5) {
                until = 0;
                best = []
            }
            latest = data.live;
            lastPacket = performance.now()
        }
        if (data.replay?.length) {
            best = data.replay;
            until = -1
        }
    } else if (live && data.request) channel.postMessage({crowd, replay: best})
}
if (board) {
    document.body.classList.add('wall');
    scores();
    channel?.postMessage({request: true})
}
if (live) {
    $id('intro').hidden = false
    $id('play').onclick = () => reset(false)
    $id('wall').onclick = () => window.open('?board', 'tryoutRanking', 'popup,width=1200,height=740')
    $id('sound').onclick = async () => {
        if (!ctx) ctx = new AudioContext(); else if (ctx.state === 'running') {
            await ctx.suspend();
            $id('sound').textContent = 'Sound off';
            return
        }
        await ctx.resume();
        tone(ctx, 440, 880);
        $id('sound').textContent = 'Sound on'
    }
    names.forEach(x => $id('nick').add(new Option(x, x)))
    $id('nick').onpointerdown = () => {
        ending = performance.now() + 12000
    }
    $id('nick').onchange = e => {
        if (current) {
            current.name = e.target.value;
            publish()
        }
    }
    $id('again').onclick = () => reset(false)
    $id('home').onclick = () => reset(true)
}

function attract() {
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
    if (g.t > 32) {
        g = start();
        init(g, 4);
        flash = 0;
        lastFrame = -1
    }
}

function booth(ms, frameTime) {
    if (board) {
        if (best.length && (until === -1 || (ms - lastPacket > 12000 && ms - until > 16000))) until = ms + best.length * 85
        if (ms < until) {
            g = best[Math.max(0, best.length - Math.ceil((until - ms) / 85))];
            $id('feed').textContent = 'Best move • Replay'
        } else if (latest && ms - lastPacket < 1100) {
            g = latest;
            $id('feed').textContent = 'Live court'
        } else {
            if (!g.preview) {
                g = start();
                init(g, 4)
            }
            attract();
            tick(g, frameTime);
            $id('feed').textContent = 'Exhibition'
        }
        if (crowd[0] && crowd[0].day !== day()) {
            crowd = [];
            scores()
        }
        return
    }
    if (!live) return
    if (idle) attract()
    if (g.t - lastFrame >= .064) {
        lastFrame = g.t;
        const frame = take(g)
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
        if (!idle) channel?.postMessage({live: frame})
    }
    if (!idle && g.done && !ending) {
        ending = ms + 4700
        current = {...result(g), id: Date.now(), name: 'Guest'}
        $id('card').hidden = false
        $id('outcome').textContent = (g.won ? 'Victory' : 'Try again') + '   /   ' + g.score + ' pts'
        $id('role').textContent = g.shots ? current.role : 'Warm up'
        $id('stats').textContent = current.accuracy + '% accuracy   •   ' + (current.median === null ? 'No timed hits' : current.median + ' ms median reaction') + '   •   ' + current.surprises + ' surprises'
        $id('habit').textContent = 'Robot read • ' + current.habit
        if (g.shots) publish()
        channel?.postMessage({replay: best})
        if (ctx?.state === 'running') tone(ctx, 330, g.won ? 1320 : 165, .48)
    }
    if (ending && ms >= ending) reset(true)
}

function screen(x, y, z) {
    let v = new T.Vector3(x, y, z).project(c);
    return [(v.x + 1) * .5, (1 - v.y) * .5]
}

function input(e) {
    if (board || demoMode) return
    if (idle || g.done) {
        reset(false);
        return
    }

    g.started = true

    let q = canvas.getBoundingClientRect(), u = (e.clientX - q.left) / q.width, v = (e.clientY - q.top) / q.height
    const dist = (x, y, z) => {
        let [a, b] = screen(x, y, z);
        return Math.hypot((a - u) * 1.778, b - v)
    }
    if (!practice && !g.claim && g.hits >= 3 && dist(pads[10].x, .62, pads[10].z) < .093) {
        move(g, 10);
        g.hold = true;
        return
    }
    // The label is as clickable as the robot below it.
    const labelled = g.bots.find(b => b.dead <= g.t && dist(b.x, 3.86, b.z) < .061)
    if (labelled) {
        fire(g, labelled.x, labelled.z);
        return
    }
    let id = -1, best = .079;
    pads.forEach((p, i) => {
        let d = Math.min(dist(p.x, .57, p.z - .5), dist(p.x, .04, p.z + .33));
        if (d < best) {
            id = i;
            best = d
        }
    })
    if (id >= 0 && !g.bots.some(b => b.dead <= g.t && dist(b.x, 1.93, b.z) < .073)) {
        move(g, id);
        if (g.move) {
            g.event = 'SPRINT • ' + ['LEFT', 'MIDDLE', 'RIGHT'][pads[id].lane];
            g.marker = id;
            g.markerEnd = g.t + 1.2
        }
        g.hold = true;
        return
    }
    let b = g.bots.filter(b => b.dead <= g.t).sort((a, b) => dist(a.x, 1.93, a.z) - dist(b.x, 1.93, b.z))[0]
    if (!b) return
    let [tx, ty] = screen(b.x, 1.93, b.z)
    let dx = (u - tx) / (screen(b.x + 1, 1.93, b.z)[0] - tx)
    if (ctx?.state === "running" && g.t >= g.lock) tone(ctx, 720, 190, .1)
    if (g.hits < 3 && Math.abs(dx) < 1.7) dx *= .34
    fire(g, b.x + dx, b.z + (Math.abs(ty - v) > .085 ? 4 : 0))
}

canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId);
    input(e)
}
onpointerup = onblur = onpointercancel = () => g.hold = false
canvas.onpointermove = e => {
    if (g.hold && e.buttons && g.peek > .8 && g.t > g.lock) {
        let q = canvas.getBoundingClientRect();
        if ((e.clientY - q.top) / q.height < .46) input(e)
    }
}
let last = 0, slowFrames = 0, reduced = false

function draw(ms) {
    let dt = last ? Math.max(0, Math.min(1, (ms - last) / 1000)) : 0;
    if (!reduced && !document.hidden) {
        slowFrames = dt > .045 ? slowFrames + 1 : Math.max(0, slowFrames - 1)
        if (slowFrames >= 10) {
            reduced = true;
            r.setSize(1120, 630, false);
            sun.shadow.mapSize.set(1024, 1024);
            sun.shadow.map?.dispose();
            sun.shadow.map = null
        }
    }
    last = ms;
    if (!board && ms >= (g.freeze || 0) && (practice || g.started || idle)) {
        for (let left = dt; left > 0; left -= 1 / 60) tick(g, Math.min(1 / 60, left))
    }
    booth(ms, dt)
    let t = g.t, impact = g.burst, age = impact ? t - impact.t : 99
    if (impact && g.lastImpact !== impact) {
        g.lastImpact = impact;
        g.freeze = ms + 48;
        if (ctx?.state === "running" && !idle) tone(ctx, 570, 1110)
    }
    let kick = age < .2 ? Math.cos(age * 25) * (.2 - age) : 0
    c.position.set(g.x * .18, 6.95 + kick * .5, 13.4 + g.z * .18 + kick)
    c.lookAt(g.x * .18, .87, -2.2 + g.z * .12)
    c.updateMatrixWorld()
    hero.position.set(g.x, 0, g.z)
    sash.rotation.z = .2 + .19 * Math.sin(t * 7)
    sash.rotation.y = .36 + .3 * Math.sin(t * 6)
    body.rotation.y = .12 * Math.sin(t * 3) + .42 * g.peek

    const rise = g.move && !g.slide || g.lock > t && !(g.hurt > t) ? 1 : g.slide ? 0 : g.peek, crouch = 1 - rise
    if (g.peek > .8) g.peeked = true
    body.position.set(.12 * g.peek, -.48 * crouch, .29 * crouch)
    body.rotation.x = -.68 * crouch
    body.rotation.z = g.slide ? .56 : -.09 * g.peek
    body.position.z += 1.12 * crouch
    body.position.y += .05 * crouch
    legs.forEach((l, i) => {
        let run = g.move && !g.slide ? (i ? 1 : -1) * Math.sin(t * 26) * .78 : 0
        l.position.z = .53 * crouch;
        l.position.y = .1 + .88 * Math.cos(crouch * 1.13)
        l.rotation.x = 1.13 * crouch + run
        l.knee.rotation.x = -2.26 * crouch
        arms[i].rotation.x = i && g.lock > t ? 1.6 : .86 * crouch - run
    })
    sparks.forEach((m, i) => {
        m.visible = age < .46
        if (m.visible) {
            let d = .7 + age * (3 + i % 4);
            m.position.set(impact.x + d * Math.sin(i * 2.4), 1.7 + d * Math.cos(i * 2.4) - age * age * 4, impact.z + Math.sin(i) * d * .5);
            m.scale.setScalar(1.5 - age * 3)
        }
    })
    flanker.visible = !!g.warning && !g.done
    incoming[4].visible = flanker.visible && g.remaining < .66
    if (flanker.visible) {
        const x = g.x + (g.x > 0 ? -1 : 1) * (4 + g.remaining)
        flanker.position.set(x, 1.6, g.z - 2)
        let f = clamp(g.remaining / .66, 0, 1)
        incoming[4].position.set(g.x + (x - g.x) * f, 1 + 2 * f, g.z - 2 * f)
    }
    covers.forEach((m, i) => m.material.color.setHex(i === g.pad ? g.warning ? red : white : teal))
    let tags = ''
    bots.forEach((a, i) => {
        let b = g.bots[i];
        a.visible = !!b && b.dead <= t;
        beam[i].visible = !!b && a.visible && b.next - t < .65 && !g.done
        if (beam[i].visible) aimBeam(beam[i], b)
        incoming[i].visible = beam[i].visible
        if (beam[i].visible) {
            let f = clamp((b.next - t) / .65, 0, 1);
            incoming[i].position.set(g.x + (b.x - g.x) * f, 1 + f + .72 * Math.sin(f * Math.PI), g.z + (b.z - g.z) * f)
        }
        a.scale.setScalar(1.31)
        a.rotation.y = 0
        if (!a.visible) {
            if (b && t - b.impact < .44 && !g.done) {
                let f = (t - b.impact) / .44;
                a.visible = true;
                a.rotation.y = f * 6;
                a.rotation.z = f * 4;
                a.scale.setScalar(1.31 * (1 - f));
                a.position.set(b.x, 2 * Math.sin(f * Math.PI), b.z - 3 * f)
            }
            return
        }
        a.children[0].material.color.setHex(({Spotter: 0xff8524, Captain: 0x944ae0, Shield: 0x4288ff})[b.kind] || red)
        a.rotation.z = Math.sin(4 * t + i) * .09
        a.rotation.y = -.24 * Math.sin(t * 1.1 + i)
        for (const j of [4, 8]) a.children[j].rotation.z = (j === 4 ? -1 : 1) * (.32 + .32 * Math.sin(t * 6 + i))
        for (const j of [3, 7]) a.children[j].scale.y = b.next - t < .65 ? .39 : 1
        let caption = !practice && guarded(g, b) ? 'CHANGE LANES' : b.kind || 'CLICK'
        if (!practice && !g.shots) caption = 'CLICK'
        if (g.stage === 2) caption += ' ' + b.hp

        a.position.set(b.x, .22 + .1 * Math.sin(t * 5 + i), b.z);
        let [u, v] = screen(b.x, 3.38, b.z)
        tags += '<i style="left:' + u * 100 + '%;top:' + v * 100 + '%;background:' + (b.next - t < .75 ? '#ffb087' : 'white') + '">' + (b.next - t < .75 ? (g.warning ? 'MOVE' : g.hold ? 'RELEASE' : 'INCOMING') : caption) + '</i>'
    })
    if (!practice && !g.done) {
        let [x, y] = screen(0, .3, -6)
        tags += '<i style="left:' + x * 100 + '%;top:' + y * 100 + '%;background:#ffe587">' + (g.stage === 0 && !g.claim ? 'HITS ' + Math.min(3, g.hits) + '/3' : 'CORE ' + g.core + '%') + '</i>'
    }
    if (g.warning && !g.done) {
        const [x, y] = screen(g.x, 2.3, g.z)
        tags += '<i style="left:' + x * 100 + '%;top:' + y * 100 + '%;background:#ff673a;color:white">MOVE • ' + g.remaining.toFixed(1) + '</i>'
    }
    if (!practice && g.shots && !g.gear) for (const i of [3, 4, 5]) {
        const [u, v] = screen(pads[i].x, 1.7, pads[i].z)
        tags += '<i style="left:' + u * 100 + '%;top:' + v * 100 + '%;background:#8bffea">' + ['SHIELD', 'DECOY', 'BOUNCE'][i - 3] + '</i>'
    }
    if (t < g.markerEnd) {
        const p = pads[g.marker], [x, y] = screen(p.x, .25, p.z + .45)
        tags += '<i style="left:' + x * 100 + '%;top:' + y * 100 + '%;background:#65ffdc">▼</i>'
    }
    if (!practice && !g.claim && g.hits >= 3) {
        const p = pads[10], [x, y] = screen(p.x, .68, p.z)
        tags += '<i style="left:' + x * 100 + '%;top:' + y * 100 + '%;background:#ffe35e">CORE ▼</i>'
    }
    labels.innerHTML = tags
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
    let a = g.burst;
    boom.visible = !!a && t - a.t < .34;
    if (boom.visible) {
        boom.position.set(a.x, 1.45, a.z);
        boom.rotation.x = 0;
        boom.scale.setScalar(.35 + 5 * (t - a.t))
    }
    if (g.event && ctx?.state === "running" && !idle && ["TAGGED", "FLANKED"].includes(g.event)) tone(ctx, 180, 70, .21)
    if (g.event) {
        reaction.textContent = g.event;
        g.event = '';
        flash = t + .51
    }
    reaction.style.opacity = String(clamp((flash - t) * 5, 0, 1))
    roundLabel.textContent = 'OPEN PRACTICE';
    statusLabel.textContent = g.slide ? 'SLIDE' : g.move ? 'SPRINT' : g.peek > .8 ? 'STEADY' : 'COVER'
    hint.textContent = !g.shots ? 'Click the robot to throw' : g.pad === 1 && !g.move ? 'Click mint cover to sprint' : 'Hold cover and drag to aim   /   Release to duck'
    if (!practice) {
        const stage = ['BREAK IN', 'HOLD THE CORE', 'CLUTCH'][g.stage]
        roundLabel.textContent = stage + '   /   ' + Math.max(0, Math.ceil([40, 90, 135][g.stage] - t)) + 's';
        points.textContent = String(g.score).padStart(4, '0')
        statusLabel.textContent = g.expose > t ? 'Revealed' : g.peek > .8 ? 'Steady' : g.slide ? 'Slide' : g.move ? 'Sprint' : g.gear || 'Round ' + (g.stage + 1) + ' / 3'
        let goal = 'Protect the core'
        if (!g.stage) goal = !g.hits ? "Click the robot or its name" : !g.gear ? "Click mint to sprint" : !g.peeked ? "Hold cover to peek" : !g.claim ? "3 hits + reach gold" : "Hit robots to defend the core"
        if (!g.stage && g.hits >= 3 && !g.claim) goal = 'Click CORE ▼ to capture'
        if (g.stage === 1) goal = 'Hit robots to restore core power'
        if (g.stage === 2) goal = (g.reads.at(-1)?.time > t - 3 ? 'NEW READ   /   ' : '') + g.tell + '   /   Next read ' + Math.ceil(g.nextRead - t) + 's'
        if (g.stage === 2 && g.trapReady) goal = 'Watching ' + ['left', 'middle', 'right'][g.watch] + ' • Hit from another lane +150'
        if (g.stage === 2 && !g.trapReady && g.nextRead - t < 4 && t < 130) goal = 'Repeat a lane to fool them • Read in ' + Math.ceil(g.nextRead - t)
        if (g.stage === 1 && t > 82) goal = 'Throw from one lane • Switch at Clutch'
        if (g.rewardUntil > t) goal = 'Fooled them! +150 • Slower attacks'
        if (g.hold) goal = 'Drag to throw • Release to duck'
        if (beam.some(m => m.visible) && !g.stage) goal = g.hold ? 'Release to duck' : 'Stay behind cover'
        if (g.move) goal = 'Sprint • Hold to peek on arrival'
        if (g.warning) goal = 'Move to new cover'

        hint.textContent = g.done ? (g.won ? 'MATCH WON' : 'TEAM LOST') + '   •   ' + g.hits + ' hits   /   ' + g.surprise + ' surprises   •   Click to restart' : goal
        core.material.color.setHex(g.core < 30 ? red : 0xffc234)
        if (g.done) {
            reaction.textContent = g.won ? 'VICTORY' : 'TRY AGAIN';
            reaction.style.opacity = '1'
        }
    }
    if (g.penaltyUntil > t && !g.done) {
        reaction.textContent = g.penalty;
        reaction.style.opacity = '1'
    }
    covers.forEach((ring, i) => {
        const p = pads[i], fade = p.z > g.z + .55 && Math.abs(p.x - g.x) < 1.94 && p.z - g.z < 5
        for (const m of ring.parent.children) if (m.name !== "ambient" && m !== ring && m.material.transparent !== fade) {
            m.material.transparent = fade;
            m.material.opacity = fade ? .19 : 1;
            m.material.depthWrite = !fade;
            m.material.needsUpdate = true
        }
    })
    if (idle) {
        roundLabel.textContent = 'DEMO'
        statusLabel.textContent = 'Play to start'
        hint.textContent = ''
    }
    react(t, g.discs, g.bots, impact)
    if (ctx?.state === 'running' && !idle && !g.done) {
        if (g.move && !g.slide && t > (g.stepAt || 0)) {
            tone(ctx, 130, 45, .078);
            g.stepAt = t + .22
        }
        if (g.warning && !g.warned) tone(ctx, 370, 680, .22)
        g.warned = g.warning
        for (const b of g.bots) if (b.dead <= t && b.next - t < .65 && b.called !== b.next) {
            tone(ctx, 480, 145, .19);
            b.called = b.next
        }
    }
    r.render(s, c);
    requestAnimationFrame(draw)
}

requestAnimationFrame(draw)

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
