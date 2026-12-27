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
const covers = pads.map(({x, z}) => {
    let a = group();
    a.position.set(x, 0, z);
    box(a, 0, .43, -.58, 2.3, .86, .64, 0x7c8999);
    box(a, 0, .87, -.58, 2.36, .09, .66, white);
    box(a, 0, .56, -.245, 1.7, .13, .04, teal);
    return ring(a, 0, .04, .33, .67, teal)
})
let hero = group(), body = group(hero)
oval(body, 0, 1.28, 0, .38, .56, .27, dark);
oval(body, 0, 1.99, 0, .31, .33, .31, white);
oval(body, 0, 1.98, .04, .323, .11, .3, dark)
box(body, 0, 1.44, .26, .19, .33, .035, teal)
const legs = [], arms = []
for (let j of [-1, 1]) {
    let a = group(body);
    a.position.set(j * .2, .98, 0);
    oval(a, 0, -.46, 0, .14, .53, .15, dark);
    oval(a, 0, -.88, -.09, .16, .11, .26, white);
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

const bots = Array.from({length: 4}, robot), discs = Array.from({length: 6}, () => ring(s, 0, 0, 0, .34, 0xfff23b)),
    boom = ring(s, 0, 0, 0, 1, 0xffef5c)
const practice = location.search.includes('practice'), demoMode = location.search.includes('demo')
if (!practice) $('details').hidden = true
let g = start()
if (!practice) init(g, Math.floor(Math.random() * 900) + 1)
const core = ring(s, 0, .1, -6, 1.2, 0xffc234)
core.visible = !practice
const beam = bots.map(() => mesh(s, new T.CylinderGeometry(.035, .035, 1, 6), red, 0, 0, 0, false))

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
    if (id >= 0 && !g.bots.some(b => b.dead <= g.t && dist(b.x, 1.5, b.z) < .055)) {
        move(g, id);
        g.hold = true;
        return
    }
    let b = g.bots.filter(b => b.dead <= g.t).sort((a, b) => dist(a.x, 1.5, a.z) - dist(b.x, 1.5, b.z))[0]
    if (!b) return
    let [tx, ty] = screen(b.x, 1.5, b.z)
    let dx = (u - tx) / (screen(b.x + 1, 1.5, b.z)[0] - tx)
    fire(g, b.x + dx, b.z + (Math.abs(ty - v) > .061 ? 4 : 0))
}

canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId);
    input(e)
}
onpointerup = onblur = onpointercancel = () => g.hold = false
canvas.onpointermove = e => {
    if (g.hold && e.buttons && g.peek > .8 && g.t > g.lock) {
        let q = canvas.getBoundingClientRect();
        if ((e.clientY - q.top) / q.height < .36) input(e)
    }
}
let last = 0

function draw(ms) {
    let dt = Math.min(.06, (ms - last) / 1000);
    last = ms;
    if (practice || g.started) tick(g, dt); else tick(g, 0)
    let t = g.t
    c.position.set(g.x * .24, 9.4, 15 + g.z * .23);
    c.lookAt(g.x * .24, 1, -3 + g.z * .13);
    c.updateMatrixWorld()
    hero.position.set(g.x, 0, g.z);
    body.scale.y = g.move && !g.slide || g.lock > t ? 1 : g.slide ? .56 : .83 + .17 * g.peek
    body.rotation.z = g.slide ? .72 : g.move ? -.1 : 0
    legs.forEach((l, i) => {
        l.rotation.x = (i ? 1 : -1) * (g.move ? Math.sin(t * 26) * .85 : .21);
        arms[i].rotation.x = i && g.lock > t ? 1.6 : -l.rotation.x
    })
    covers.forEach((m, i) => m.material.color.setHex(i === g.pad ? g.warning ? red : white : teal))
    let tags = ''
    bots.forEach((a, i) => {
        let b = g.bots[i];
        a.visible = !!b && b.dead <= t;
        beam[i].visible = !!b && a.visible && b.next - t < .65 && !g.done
        if (beam[i].visible) aimBeam(beam[i], b)
        if (!a.visible) return
        a.children[0].material.color.setHex(({Spotter: 0xff8524, Captain: 0x944ae0, Shield: 0x4288ff})[b.kind] || red)
        a.rotation.z = Math.sin(4 * t + i) * .09
        let caption = !practice && guarded(g, b) ? 'FLANK' : b.kind || 'CLICK'
        if (!practice && !g.shots) caption = 'CLICK'
        if (g.stage === 2) caption += ' ' + b.hp

        a.position.set(b.x, .1 * Math.sin(t * 5 + i), b.z);
        let [u, v] = screen(b.x, 2.6, b.z)
        tags += '<i style="left:' + u * 100 + '%;top:' + v * 100 + '%;background:' + (b.next - t < .75 ? '#ffb087' : 'white') + '">' + (b.next - t < .75 ? 'DUCK' : caption) + '</i>'
    })
    if (!practice && !g.done) {
        let [x, y] = screen(0, .3, -6)
        tags += '<i style="left:' + x * 100 + '%;top:' + y * 100 + '%;background:#ffe587">' + (g.stage === 0 && !g.claim ? 'CORE ' + Math.min(3, g.hits) + '/3' : 'CORE ' + g.core + '%') + '</i>'
    }
    if (g.warning && !g.done) {
        const [x, y] = screen(g.x, 2.3, g.z)
        tags += '<i style="left:' + x * 100 + '%;top:' + y * 100 + '%;background:#ff673a;color:white">MOVE • ' + g.remaining.toFixed(1) + '</i>'
    }
    labels.innerHTML = tags
    discs.forEach((m, i) => {
        let d = g.discs[i];
        m.visible = !!d;
        if (d) {
            let f = (t - d.t) / d.d;
            m.position.set(d.from + (d.x - d.from) * f, 1.5 + .42 * Math.sin(Math.PI * f), d.at + (d.z - d.at) * f);
            m.rotation.y = t * 12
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
        statusLabel.textContent = (g.gear || 'Pick a lane') + '   /   ' + (g.peek > .8 ? 'STEADY' : g.slide ? 'SLIDE' : g.expose > t ? 'REVEALED' : 'CORE ' + g.core + '%')
        let goal = g.stage === 2 ? g.tell : g.stage === 1 ? 'Protect the core   /   Hit purple to slow the team' : !g.shots ? 'Click robots • Get to the gold ring' : !g.gear ? 'Click mint cover   /   Left shield   •   Middle decoy   •   Right bounce' : !g.claim ? 'Hit 3 robots and click cover beside the gold ring' : 'Hold cover to peek   /   Drag to aim   /   Release to duck'
        if (g.stage === 2) goal = (g.reads.at(-1)?.time > t - 3 ? 'NEW READ   /   ' : '') + g.tell + '   /   Next read ' + Math.ceil(g.nextRead - t) + 's'
        if (g.stage === 2 && g.nextRead - t < 1.8) goal = 'Reading your last shots • Switch after the countdown ' + Math.ceil(g.nextRead - t)
        if (g.warning && g.stage !== 2) goal = 'Flank incoming • Click another mint barrier'
        if (!g.warning && g.gear && g.claim && g.stage === 0 && t % 8 > 4) goal = ['Long lane • Faster throws', 'Inside • Close range', 'Risk lane • +24 per hit'][pads[g.pad].lane]
        hint.textContent = g.done ? (g.won ? 'MATCH WON' : 'TEAM LOST') + '   •   ' + g.hits + ' hits   /   ' + g.surprise + ' surprises   •   Click to restart' : goal
        core.material.color.setHex(g.core < 30 ? red : 0xffc234)
        if (g.done) {
            reaction.textContent = g.won ? 'VICTORY' : 'TRY AGAIN';
            reaction.style.opacity = '1'
        }
    }
    r.render(s, c);
    requestAnimationFrame(draw)
}

requestAnimationFrame(draw)

window.readTrial = () => [g.t, g.pad, g.hits, g.shots, g.peek, g.stage, g.core, g.score, g.won, g.tell, g.reads, g.traps]
// Deterministic input exercise for recording and regression checks.
if (demoMode) {
    let next = .6, n = 0

    function demo() {
        if (g.done) return;
        g.started = true;
        if (g.t >= next) {
            let id = [3, 8, 10, 12, 5, 1, 6, 13][n % 8]
            let b = g.bots.filter(b => b.dead <= g.t && !guarded(g, b)).sort((a, b) => a.next - b.next)[0]
            let step = n % 3 === 1, p = step ? pads[id] : b
            if (p) {
                let [u, v] = screen(p.x, step ? .56 : 1.5, p.z - (step ? .5 : 0)), q = canvas.getBoundingClientRect()
                input({clientX: q.left + u * q.width, clientY: q.top + v * q.height})
                if (!step) g.hold = false
                n++;
                next = g.t + (step ? 1.04 : .72)
            }
        }
        requestAnimationFrame(demo)
    }

    demo()
}
