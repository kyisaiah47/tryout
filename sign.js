// Every word of the match lives here: painted on the rooftop scoreboard, or on the spot where a hit happened.
const NAVY = '#122741', CREAM = '#fff5db', GOLD = '#ffc234', MINT = '#4df5d5', RED = '#e2391b', DEEP = '#08705f'

// Cream enamel won over a navy night board and a red cloth one. LOOK.md has the comparison.
const p = {face: CREAM, ink: NAVY, loud: DEEP, tile: NAVY, digit: CREAM, frame: 0xe2391b}
const plain = html => html.replace(/<\/?b>/g, '')
/** "Pick one lane. <b>Teach them</b>" becomes two painted lines, the important one large. */
export const lines = html => html.split(/<b>|<\/b>/).map((text, i) => ({
    text: text.trim(),
    loud: i % 2 === 1
})).filter(x => x.text)

const roundRect = (c, x, y, w, h, r) => {
    c.beginPath();
    c.roundRect(x, y, w, h, r)
}

export function makeSign({T, group, mesh, soft}) {
    const W = 2400, H = 350, wide = 24, high = 3.5
    const root = group()
    root.position.set(0, 9.05, -17.2)
    root.scale.setScalar(.92)
    const el = document.createElement('canvas'), c = el.getContext('2d')
    el.width = W;
    el.height = H
    const map = new T.CanvasTexture(el)
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8
    soft(root, 0, 0, -.28, wide + .7, high + .7, .5, p.frame, .24)
    soft(root, 0, 0, -.12, wide + .16, high + .16, .3, 0x122741, .1)
    const face = mesh(root, new T.PlaneGeometry(wide, high), 0xffffff, 0, 0, .06, false)
    face.material.map = map
    face.material.fog = false
    for (const j of [-1, 1]) {
        soft(root, j * 8.6, -5.6, -.5, .42, 8.4, .42, 0x38536a, .08)
        const brace = soft(root, j * 8.6, -3.5, -1.5, .22, 5.4, .22, 0x38536a, .06)
        brace.rotation.x = .42
    }
    // The name stands on top of the board, clear of plants and pennants.
    const crown = document.createElement('canvas'), k = crown.getContext('2d')
    crown.width = 1024;
    crown.height = 200
    const crownMap = new T.CanvasTexture(crown)
    crownMap.colorSpace = T.SRGBColorSpace;
    crownMap.anisotropy = 8
    const plate = soft(root, 0, 2.27, -.28, 6.6, 1.24, .46, 0x122741, .3)
    const name = mesh(root, new T.PlaneGeometry(6.2, 1.21), 0xffffff, 0, 2.27, .0, false)
    Object.assign(name.material, {map: crownMap, transparent: true, fog: false})
    // Marquee bulbs run along the frame and chase each other on a win.
    const spots = []
    for (let i = 0; i <= 24; i++) for (const j of [-1, 1]) if (j < 0 || Math.abs(i - 12) > 3) spots.push([(i - 12) * .995, j * (high / 2 + .17)])
    for (const j of [-1, 1]) for (let i = -1; i <= 1; i++) spots.push([j * (wide / 2 + .17), i * 1.05])
    const bulbs = new T.InstancedMesh(new T.SphereGeometry(.105, 8, 6), new T.MeshBasicMaterial({fog: false}), spots.length),
        at = new T.Object3D()
    spots.forEach(([x, y], i) => {
        at.position.set(x, y, .06);
        at.updateMatrix();
        bulbs.setMatrixAt(i, at.matrix);
        bulbs.setColorAt(i, new T.Color(0xfff0b8))
    })
    root.add(bulbs)
    const warm = new T.Color(0xffd36b), dim = new T.Color(0x9b6a35), hot = new T.Color(0xffffff)

    const font = size => `400 ${size}px Lilita, Court, sans-serif`
    /** Largest size that fits the width. */
    const fit = (text, size, width, ctx = c) => {
        ctx.font = font(size)
        const w = ctx.measureText(text).width
        if (w > width) ctx.font = font(size * width / w)
    }
    const write = (text, x, y, color, align = 'center') => {
        c.textAlign = align;
        c.textBaseline = 'alphabetic';
        c.fillStyle = color;
        c.fillText(text, x, y)
    }

    function tiles(text, x, y, w, h) {
        [...text].forEach((ch, i) => {
            const left = x + i * (w + 8)
            c.fillStyle = p.tile;
            roundRect(c, left, y, w, h, 14);
            c.fill()
            c.font = font(Math.min(h * .86, w * 1.5));
            write(ch, left + w / 2, y + h / 2 + Math.min(h * .86, w * 1.5) * .36, ch === ' ' ? p.tile : p.digit)
            c.fillStyle = '#0005';
            c.fillRect(left, y + h / 2 - 2, w, 4)
        })
    }

    let painted = ''

    /** @param s {{score:number, clock:number, stage:number, streak:number, text:string, mood:string, title:boolean}} */
    function paint(s) {
        const key = JSON.stringify([s, ready])
        if (key === painted) return
        painted = key
        const alarm = s.mood === 'urgent', win = s.mood === 'win'
        c.fillStyle = alarm ? RED : win ? GOLD : p.face
        c.fillRect(0, 0, W, H)
        // Enamel wear: a soft shade at the bottom and rivets in the corners.
        const shade = c.createLinearGradient(0, 0, 0, H)
        shade.addColorStop(0, '#ffffff30');
        shade.addColorStop(.5, '#ffffff00');
        shade.addColorStop(1, '#12274122')
        c.fillStyle = shade;
        c.fillRect(0, 0, W, H)
        for (const x of [24, W - 24]) for (const y of [24, H - 24]) {
            c.beginPath();
            c.arc(x, y, 9, 0, 7);
            c.fillStyle = '#12274155';
            c.fill()
        }
        const ink = alarm ? CREAM : win ? NAVY : p.ink, loud = alarm ? '#ffe08a' : win ? NAVY : p.loud
        // On the start and end boards the name is painted large, so the small one steps aside.
        plate.visible = name.visible = !s.title && !s.name
        if (s.name) {
            fit('TRYOUT', 330, 1500);
            write('TRYOUT', W / 2, 292, RED)
            // A throwing disc on each side of the name.
            for (const x of [330, W - 330]) for (const [r, color] of [[118, NAVY], [102, GOLD], [66, '#ffe07a']]) {
                c.beginPath();
                c.arc(x, H / 2, r, 0, 7);
                c.fillStyle = color;
                c.fill()
            }
        } else if (s.title) {
            fit('TRYOUT', 285, 900);
            write('TRYOUT', 90, 275, RED, 'left')
            const [a, b] = lines(s.text)
            fit(a.text, 104, 1240);
            write(a.text, 1050, 150, ink, 'left')
            if (b) {
                fit(b.text, 150, 1240);
                write(b.text, 1050, 290, loud, 'left')
            }
        } else {
            tiles(String(s.score).padStart(5, ' '), 48, 48, 84, 176)
            c.font = font(66);
            write(s.streak > 1 ? `points ×${s.streak.toFixed(1)}` : 'points', 276, 300, ink)
            tiles(String(s.clock).padStart(2, '0'), W - 48 - 236, 48, 114, 176)
            c.font = font(66);
            write(`Round ${s.stage + 1}`, W - 166, 300, ink)
            const mid = 1310, room = 1480, parts = lines(s.text), x = mid - 20
            if (parts.length < 2) {
                fit(parts[0]?.text || '', 190, room);
                write(parts[0]?.text || '', x, 242, parts[0]?.loud ? loud : ink)
            } else {
                // The order of the words is kept. The action is simply the bigger line.
                let y = parts[0].loud ? 180 : 128
                for (const part of parts) {
                    fit(part.text, part.loud ? 168 : 96, room);
                    write(part.text, x, y, part.loud ? loud : ink);
                    y += part.loud ? 112 : 158
                }
            }
        }
        map.needsUpdate = true
    }

    function crownPaint() {
        k.clearRect(0, 0, 1024, 200);
        k.textAlign = 'center';
        k.textBaseline = 'alphabetic'
        k.font = font(176);
        k.letterSpacing = '14px';
        k.fillStyle = GOLD;
        k.fillText('TRYOUT', 519, 162)
        crownMap.needsUpdate = true
    }

    let ready = 0
    crownPaint()

    function refresh() {
        ready++;
        crownPaint()
    }

    function update(t, mood) {
        const chase = mood === 'win' || mood === 'title', alarm = mood === 'urgent'
        for (let i = 0; i < spots.length; i++) {
            const on = alarm ? Math.sin(t * 16) > 0 : chase ? (i + Math.floor(t * 7)) % 3 === 0 : true
            bulbs.setColorAt(i, on ? chase || alarm ? hot : warm : dim)
        }
        bulbs.instanceColor.needsUpdate = true
    }

    return {root, paint, update, refresh}
}

/** Short painted words that pop where something happened and drift away. */
export function makeWords({T, s}) {
    const colors = {good: MINT, big: GOLD, bad: '#ff5a3c', '': CREAM}
    // One word at a time, so nothing piles up around the action.
    const word = (() => {
        const el = document.createElement('canvas');
        el.width = 768;
        el.height = 300
        const map = new T.CanvasTexture(el);
        map.colorSpace = T.SRGBColorSpace
        const m = new T.Sprite(new T.SpriteMaterial({
            map,
            transparent: true,
            depthTest: false,
            depthWrite: false,
            fog: false
        }))
        m.renderOrder = 30;
        m.visible = false;
        s.add(m)
        return {m, el, c: el.getContext('2d'), map, born: -9, life: 1, size: 1, y: 0, loud: false}
    })()

    function say(text, points, tone, x, y, z, t) {
        // A big moment gets the court to itself.
        const w = word, age = t - w.born
        if (w.loud && age >= 0 && age < (tone === 'big' ? 0 : tone === 'bad' ? .5 : 1)) return
        const c = w.c, change = points ? (points > 0 ? '+' : '−') + Math.abs(points) : ''
        c.clearRect(0, 0, 768, 300);
        c.textAlign = 'center';
        c.lineJoin = 'round'
        const put = (str, size, px, py, fill) => {
            c.font = `400 ${size}px Lilita, Court, sans-serif`
            const width = c.measureText(str).width
            if (width > 690) c.font = `400 ${size * 690 / width}px Lilita, Court, sans-serif`
            c.lineWidth = size * .24;
            c.strokeStyle = NAVY;
            c.strokeText(str, px, py);
            c.fillStyle = fill;
            c.fillText(str, px, py)
        }
        c.save();
        c.translate(384, 0);
        c.rotate(-.045)
        put(text, tone === 'big' ? 158 : 140, 0, change ? 160 : 210, colors[tone] || CREAM)
        if (change) put(change, 92, 0, 268, CREAM)
        c.restore()
        w.map.needsUpdate = true;
        w.m.position.set(x, y, z);
        w.y = y;
        w.born = t;
        w.loud = tone === 'big' || tone === 'bad';
        w.life = tone === 'big' || tone === 'bad' ? 1.35 : .95;
        w.size = tone === 'big' ? 1.25 : 1
    }

    function update(t, camera, calm) {
        const w = word, age = t - w.born
        w.m.visible = age >= 0 && age < w.life
        if (!w.m.visible) return
        const pop = calm ? 1 : age < .1 ? .55 + age * 6 : Math.max(1, 1.15 - (age - .1) * 1.2)
        const h = w.m.position.distanceTo(camera.position) * .118 * w.size * pop
        w.m.scale.set(h * 2.56, h, 1);
        w.m.position.y = w.y + (calm ? 0 : age * .42)
        w.m.material.opacity = Math.min(1, (w.life - age) * 12)
    }

    return {
        say, update, clear: () => {
            word.born = -9;
            word.m.visible = false
        }
    }
}

const icons = {
    Playmaker: c => {
        // The robots' eye, crossed out.
        c.beginPath();
        c.moveTo(-76, 0);
        c.quadraticCurveTo(0, -78, 76, 0);
        c.quadraticCurveTo(0, 78, -76, 0);
        c.stroke();
        c.beginPath();
        c.arc(0, 0, 20, 0, 7);
        c.fill();
        c.beginPath();
        c.moveTo(-56, 56);
        c.lineTo(56, -56);
        c.stroke()
    },
    Sharpshooter: c => {
        for (const r of [64, 34]) {
            c.beginPath();
            c.arc(0, 0, r, 0, 7);
            c.stroke()
        }
        c.beginPath();
        c.arc(0, 0, 12, 0, 7);
        c.fill()
    },
    'Warm-up': c => {
        // The throwing disc.
        for (const r of [66, 40]) {
            c.beginPath();
            c.ellipse(0, 0, r, r * .62, -.35, 0, 7);
            c.stroke()
        }
    },
    Entry: c => {
        for (const x of [-52, -6, 40]) {
            c.beginPath();
            c.moveTo(x, -46);
            c.lineTo(x + 34, 0);
            c.lineTo(x, 46);
            c.stroke()
        }
    }
}

/** The result: a team pennant that drops in on two ropes beside the player. */
export function makePennant({T, group, mesh}) {
    const root = group(), W = 1500, H = 1180, w = 6.3, h = w * H / W
    root.scale.setScalar(.5)
    root.visible = false
    const el = document.createElement('canvas'), c = el.getContext('2d')
    el.width = W;
    el.height = H
    const map = new T.CanvasTexture(el)
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8
    const geo = new T.PlaneGeometry(w, h, 24, 6).translate(0, -h / 2, 0), rest = geo.attributes.position.array.slice()
    const cloth = mesh(root, geo, 0xffffff, 0, 0, 0, false)
    Object.assign(cloth.material, {map, transparent: true, alphaTest: .5, side: T.DoubleSide, fog: false})
    const bar = mesh(root, new T.CylinderGeometry(.09, .09, w + .5, 12), 0xdca16a, 0, .04, 0)
    bar.rotation.z = Math.PI / 2
    for (const j of [-1, 1]) {
        mesh(root, new T.SphereGeometry(.17, 14, 10), 0xffc234, j * (w / 2 + .28), .04, 0)
        mesh(root, new T.CylinderGeometry(.03, .03, 9, 6), 0xfff5db, j * (w / 2 - .5), 4.5, 0)
    }

    function paint({role, lead, why, score, stats, note}) {
        const text = (str, size, x, y, color, align = 'left', room = 1300) => {
            c.font = `400 ${size}px Lilita, Court, sans-serif`
            const m = c.measureText(str).width
            if (m > room) c.font = `400 ${size * room / m}px Lilita, Court, sans-serif`
            c.textAlign = align;
            c.fillStyle = color;
            c.fillText(str, x, y)
        }
        c.clearRect(0, 0, W, H)
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(W, 0);
        c.lineTo(W, H - 130);
        c.lineTo(W / 2, H);
        c.lineTo(0, H - 130);
        c.closePath()
        c.save();
        c.clip();
        c.fillStyle = CREAM;
        c.fillRect(0, 0, W, H);
        c.fillStyle = RED;
        c.fillRect(0, 0, W, 470)
        // Stitching and one team stripe.
        c.fillStyle = GOLD;
        c.fillRect(0, 470, W, 26);
        c.restore()
        c.setLineDash([22, 16]);
        c.lineWidth = 6;
        c.strokeStyle = '#12274140';
        c.beginPath();
        c.moveTo(26, 0);
        c.lineTo(26, H - 148);
        c.lineTo(W / 2, H - 28);
        c.lineTo(W - 26, H - 148);
        c.lineTo(W - 26, 0);
        c.stroke();
        c.setLineDash([])
        c.save();
        c.translate(1310, 150);
        c.beginPath();
        c.arc(0, 0, 112, 0, 7);
        c.fillStyle = GOLD;
        c.fill();
        c.lineWidth = 16;
        c.lineCap = c.lineJoin = 'round';
        c.strokeStyle = c.fillStyle = NAVY;
        icons[role]?.(c);
        c.restore()
        text(lead, 70, 80, 130, '#ffe08a', 'left', 1060)
        text(role, 230, 74, 350, CREAM, 'left', 1060)
        text(why, 62, 80, 435, CREAM, 'left', 1330)
        text(String(score), 220, 80, 710, NAVY, 'left', 640);
        text('points', 72, 84, 790, DEEP)
        stats.forEach(([value, label], i) => {
            const x = 760 + i % 2 * 360, y = 625 + Math.floor(i / 2) * 200
            text(value, 104, x, y, NAVY, 'left', 330);
            text(label, 50, x, y + 60, DEEP, 'left', 330)
        })
        text(note, 46, W / 2 + 110, 1010, '#4a5e7b', 'center', 1150)
        map.needsUpdate = true
    }

    /** Drops in, swings once and settles. */
    function update(age, t, calm) {
        const drop = calm ? 1 : Math.min(1, age / .5), ease = 1 - (1 - drop) ** 3
        root.position.y = 5.02 + (1 - ease) * 4
        root.rotation.z = calm ? 0 : Math.sin(age * 5.2) * .045 * Math.exp(-age * 1.4)
        const pos = geo.attributes.position
        for (let i = 0; i < pos.count; i++) {
            const x = rest[i * 3], y = rest[i * 3 + 1]
            pos.setZ(i, calm ? 0 : Math.sin(x * 1.5 + t * 2.1) * .045 * -y / h)
        }
        pos.needsUpdate = true
    }

    return {root, paint, update}
}

/** The second screen: today's names on a team cloth that hangs in front of the camera. */
export function makeRoll({T, group, mesh, camera}) {
    const root = group(camera), W = 900, H = 1500, w = 2.55, h = w * H / W
    root.position.set(5.5, 2.1, -7.4)
    const el = document.createElement('canvas'), c = el.getContext('2d')
    el.width = W;
    el.height = H
    const map = new T.CanvasTexture(el)
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8
    const geo = new T.PlaneGeometry(w, h, 12, 16).translate(0, -h / 2, 0), rest = geo.attributes.position.array.slice()
    const cloth = mesh(root, geo, 0xffffff, 0, 0, 0, false)
    Object.assign(cloth.material, {map, transparent: true, alphaTest: .5, fog: false})
    for (const [y, r, color] of [[.02, .06, 0xdca16a], [-h, .05, 0xdca16a]]) {
        const bar = mesh(root, new T.CylinderGeometry(r, r, w + .3, 12), color, 0, y, .03, false)
        bar.rotation.z = Math.PI / 2
        for (const j of [-1, 1]) mesh(root, new T.SphereGeometry(r * 1.8, 14, 10), 0xffc234, j * (w / 2 + .17), y, .03, false)
    }
    for (const j of [-1, 1]) mesh(root, new T.CylinderGeometry(.018, .018, 3, 6), 0xfff5db, j * (w / 2 - .25), 1.5, 0, false)

    function text(str, size, x, y, color, align, room) {
        c.font = `400 ${size}px Lilita, Court, sans-serif`
        const m = c.measureText(str).width
        if (m > room) c.font = `400 ${size * room / m}px Lilita, Court, sans-serif`
        c.textAlign = align;
        c.fillStyle = color;
        c.fillText(str, x, y)
    }

    let painted = ''

    function paint(rows, note, turn) {
        const key = JSON.stringify([rows.map(r => [r.name, r.score]), note, turn])
        if (key === painted) return
        painted = key
        c.fillStyle = CREAM;
        c.fillRect(0, 0, W, H);
        c.fillStyle = RED;
        c.fillRect(0, 0, W, 250);
        c.fillStyle = GOLD;
        c.fillRect(0, 250, W, 20)
        c.setLineDash([22, 16]);
        c.lineWidth = 6;
        c.strokeStyle = '#12274140';
        c.strokeRect(22, 22, W - 44, H - 44);
        c.setLineDash([])
        text('Today’s best', 138, W / 2, 180, CREAM, 'center', 780)
        if (!rows.length) {
            text('Nobody yet.', 104, W / 2, 660, NAVY, 'center', 760)
            text('Take the first spot!', 104, W / 2, 800, DEEP, 'center', 760)
        }
        rows.slice(0, 8).forEach((r, i) => {
            const y = 410 + i * 122
            if (!i) {
                c.fillStyle = GOLD;
                c.beginPath();
                c.roundRect(48, y - 92, W - 96, 122, 26);
                c.fill()
            }
            text(String(i + 1), 78, 112, y, i ? DEEP : NAVY, 'center', 90)
            text(r.name, i ? 80 : 92, 190, y, NAVY, 'left', 380)
            text(String(r.score), i ? 80 : 92, W - 82, y, NAVY, 'right', 280)
        })
        for (let i = Math.max(1, rows.length); i < 8; i++) if (rows.length) {
            const y = 410 + i * 122
            text(String(i + 1), 78, 112, y, '#12274140', 'center', 90)
            c.fillStyle = '#12274118';
            c.beginPath();
            c.roundRect(190, y - 34, W - 272, 14, 7);
            c.fill()
        }
        text(note, 70, W / 2, H - 70, RED, 'center', 760)
        map.needsUpdate = true
    }

    function update(t, calm) {
        const pos = geo.attributes.position
        for (let i = 0; i < pos.count; i++) pos.setZ(i, calm ? 0 : Math.sin(rest[i * 3] * 2.2 + rest[i * 3 + 1] + t * 1.7) * .03 * Math.sin(-rest[i * 3 + 1] / h * Math.PI))
        pos.needsUpdate = true
    }

    return {paint, update}
}

export {plain}
