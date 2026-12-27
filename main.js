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
box(s, 0, -.3, -3, 22, .6, 24, 0xabb6c2)
for (let j = -14; j < 10; j += 2) box(s, 0, .004, j, 22, .008, .025, 0xd7dfe6)
for (let j = -10; j <= 10; j += 2) box(s, j, .004, -3, .025, .008, 24, 0xd7dfe6)
for (let j of [-1, 1]) {
    box(s, j * 10.8, .6, -3, .4, 1.2, 24, white)
    for (let i = 0; i < 8; i++) box(s, j * 12, 1, -14 + 3 * i, .6, 3, 1, 0x84919f)
}
for (let i = -10; i <= 10; i++) box(s, i * 4, -6, -25 - 5 * Math.cos(i), 3.6, 14 + 7 * Math.sin(i * 17), 4, 0xb1bdc7)
for (let i = -3; i <= 3; i++) {
    box(s, i * 3, 1, -14, 2.95, 2, .4, white);
    box(s, i * 3, 1.6, -13.77, 2.9, .15, .1, dark)
}
for (let side of [-1, 0, 1]) {
    let hue = [0x738ba7, 0x79928e, 0xb39875][side + 1]
    let prev
    pads.filter(p => p.lane === side + 1).forEach(p => {
        if (prev) {
            let rail = box(s, (prev.x + p.x) / 2, .014, (prev.z + p.z) / 2, 1.35, .012, Math.hypot(prev.x - p.x, prev.z - p.z), hue)
            rail.rotation.y = Math.atan2(prev.x - p.x, prev.z - p.z)
        }
        prev = p
    })
}
const covers = pads.map(({x, z, lane}, i) => {
    const a = group(), h = [1.6, 1.43, 1.27][lane] + .08 * (i % 2)
    a.position.set(x, 0, z)
    const color = [0x506886, 0x48736f, 0xb57a4c][lane]
    if (lane === 0) {
        box(a, 0, h / 2, -.66, 2.5, h, .57, color)
        for (let sign of [-1, 1]) box(a, sign * 1.15, h * .52, -.45, .22, h * 1.04, .95, white)
    } else if (lane === 1) {
        let pod = mesh(a, new T.CylinderGeometry(1.15, .98, h, 32), color, 0, h / 2, -.82)
        pod.scale.z = .52
        mesh(a, new T.CylinderGeometry(1.2, 1.2, .1, 32), white, 0, h, -.82).scale.z = .53
    } else {
        for (let j of [-1, 1]) {
            let panel = box(a, .49 * j, h / 2, -.63, 1.1, h, .38, color)
            panel.rotation.y = -j * .45
        }
    }
    box(a, 0, h * .74, -.21, 1.45, .15, .07, teal)
    return ring(a, 0, .04, .33, .67, teal)
})
let hero = group(), body = group(hero)
oval(body, 0, 1.28, 0, .38, .56, .27, dark);
oval(body, 0, 1.99, 0, .31, .33, .31, white);
oval(body, 0, 1.98, .04, .323, .11, .3, dark)
box(body, 0, 1.44, .26, .19, .33, .035, teal)
const legs = [], arms = []
for (let j of [-1, 1]) {
    let a = group(hero);
    a.position.set(j * .2, .98, 0);
    oval(a, 0, -.23, 0, .15, .31, .15, dark);
    a.knee = group(a);
    a.knee.position.y = -.46;
    oval(a.knee, 0, -.21, 0, .14, .27, .13, dark);
    oval(a.knee, 0, -.42, -.09, .16, .11, .26, white);
    legs.push(a)
    a = group(body);
    a.position.set(j * .4, 1.55, 0);
    oval(a, 0, -.27, 0, .13, .41, .13, white);
    oval(a, 0, -.66, 0, .13, .14, .14, dark);
    arms.push(a)
}

function robot() {
    let a = group()
    oval(a, 0, 1.47, 0, .84, .76, .63, red);
    oval(a, 0, 1.54, .36, .7, .4, .4, dark)
    for (let j of [-1, 1]) {
        oval(a, j * .24, 1.56, .75, .09, .14, .045, white);
        oval(a, j * .85, 1.17, 0, .17, .34, .28, white)
    }
    ring(a, 0, .06, 0, .96, red);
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

function screen(x, y, z) {
    let v = new T.Vector3(x, y, z).project(c);
    return [(v.x + 1) * .5, (1 - v.y) * .5]
}

function input(e) {
    if (g.done) {
        g = start();
        init(g, Math.floor(Math.random() * 900) + 1);
        return
    }
    g.started = true

    let q = canvas.getBoundingClientRect(), u = (e.clientX - q.left) / q.width, v = (e.clientY - q.top) / q.height
    const dist = (x, y, z) => {
        let [a, b] = screen(x, y, z);
        return Math.hypot((a - u) * 1.778, b - v)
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
        g.hold = true;
        return
    }
    let b = g.bots.filter(b => b.dead <= g.t).sort((a, b) => dist(a.x, 1.5, a.z) - dist(b.x, 1.93, b.z))[0]
    if (!b) return
    let [tx, ty] = screen(b.x, 1.93, b.z)
    let dx = (u - tx) / (screen(b.x + 1, 1.93, b.z)[0] - tx)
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
let last = 0

function draw(ms) {
    let dt = Math.min(.06, (ms - last) / 1000);
    last = ms;
    if (ms >= (g.freeze || 0)) tick(g, practice || g.started ? dt : 0)
    let t = g.t, impact = g.burst, age = impact ? t - impact.t : 99
    if (impact && g.lastImpact !== impact) {
        g.lastImpact = impact;
        g.freeze = ms + 48
    }
    let kick = age < .2 ? Math.cos(age * 25) * (.2 - age) : 0
    c.position.set(g.x * .18, 6.95 + kick * .5, 13.4 + g.z * .18 + kick)
    c.lookAt(g.x * .18, .87, -2.2 + g.z * .12)
    c.updateMatrixWorld()
    hero.position.set(g.x, 0, g.z)
    const rise = g.move && !g.slide || g.lock > t && !(g.hurt > t) ? 1 : g.slide ? 0 : g.peek, crouch = 1 - rise
    if (g.peek > .8) g.peeked = true
    body.position.set(.12 * g.peek, -.48 * crouch, .29 * crouch)
    body.rotation.x = -.68 * crouch
    body.rotation.z = g.slide ? .56 : -.09 * g.peek
    body.position.z += 1.18 * crouch
    body.position.y += .05 * crouch
    legs.forEach((l, i) => {
        let run = g.move && !g.slide ? (i ? 1 : -1) * Math.sin(t * 26) * .78 : 0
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
        let caption = !practice && guarded(g, b) ? 'FLANK' : b.kind || 'CLICK'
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
        roundLabel.textContent = stage + '   /   ' + Math.max(0, Math.ceil([40, 90, 135][g.stage] - t)) + 's   •   ' + g.score
        statusLabel.textContent = (g.gear || 'Choose any lane') + '   /   ' + (g.peek > .8 ? 'STEADY' : g.slide ? 'SLIDE' : g.expose > t ? 'REVEALED' : !g.stage ? (g.claim ? 'ONLINE' : 'BREAK IN') : 'CORE ' + g.core + '%')
        let goal = 'Protect the core • Hit purple to slow the team'
        if (!g.stage) goal = !g.shots ? "Click a robot to throw" : !g.gear ? "Click any mint stripe to sprint" : !g.peeked ? "Hold a barrier to peek" : !g.claim ? "Land three hits and reach the gold ring" : "Defend the ring"
        if (g.stage === 2) goal = (g.reads.at(-1)?.time > t - 3 ? 'NEW READ   /   ' : '') + g.tell + '   /   Next read ' + Math.ceil(g.nextRead - t) + 's'
        if (g.stage === 2 && g.nextRead - t < 1.8) goal = 'Reading your last shots • Switch after the countdown ' + Math.ceil(g.nextRead - t)
        if (g.hold) goal = 'Drag to throw • Release to duck'
        if (beam.some(m => m.visible) && !g.stage) goal = g.hold ? 'Release to duck' : 'Stay behind cover'
        if (g.warning) goal = 'Flank incoming • Click another mint barrier'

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
        for (const m of ring.parent.children) if (m !== ring && m.material.transparent !== fade) {
            m.material.transparent = fade;
            m.material.opacity = fade ? .19 : 1;
            m.material.depthWrite = !fade;
            m.material.needsUpdate = true
        }
    })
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
