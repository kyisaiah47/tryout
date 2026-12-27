import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export function decor({s, mesh, ring, group, sun}) {
    const ink = 0x122741, cream = 0xfff5db, mint = 0x01f6cb
    const scheme = new URLSearchParams(location.search).get('look')
    const leaves = [], flags = [], clouds = [], fans = [], covers = []
    const turf = scheme === 'glass' ? '#83c5b3' : scheme === 'stone' ? '#dfb594' : '#80bcd2'
    const accent = scheme === 'glass' ? 0x31d291 : scheme === 'stone' ? 0x3173db : 0xff6325

    function soft(p, x, y, z, w, h, d, color, r = .12) {
        let m = mesh(p, new RoundedBoxGeometry(w, h, d, 2, r), color, x, y, z)
        m.material.roughness = .42
        return m
    }

    function paint(w, h, fn) {
        const el = document.createElement('canvas');
        el.width = w;
        el.height = h
        fn(el.getContext('2d'), w, h)
        const tex = new T.CanvasTexture(el);
        tex.colorSpace = T.SRGBColorSpace;
        tex.anisotropy = 8
        return tex
    }

    const sky = paint(4, 512, (ctx, w, h) => {
        let ramp = ctx.createLinearGradient(0, 0, 0, h)
        ramp.addColorStop(0, '#74bff0');
        ramp.addColorStop(.27, '#ffedcc');
        ramp.addColorStop(.46, '#fff1c7');
        ramp.addColorStop(1, '#fff')
        ctx.fillStyle = ramp;
        ctx.fillRect(0, 0, w, h)
    })
    s.background = sky;
    s.fog = new T.Fog(0xd2e5ee, 25, 81)
    sun.position.set(-16, 13, 4);
    sun.color.setHex(0xffe5bf);
    sun.intensity = 2.55
    sun.shadow.radius = 3
    const floor = soft(s, 0, -.21, -3, 22, .42, 24, 0xffffff)
    floor.material.map = paint(2048, 2048, (ctx, w, h) => {
        ctx.fillStyle = turf;
        ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = '#fff0cf';
        ctx.fillRect(714, 0, 620, h)
        ctx.fillStyle = scheme === 'stone' ? '#de784e' : '#ffb988';
        ctx.fillRect(1334, 0, 714, h)
        ctx.strokeStyle = '#ffffffa0';
        ctx.lineWidth = 9
        ctx.beginPath();
        ctx.arc(1024, 772, 482, 0, Math.PI * 2);
        ctx.stroke()
        ctx.strokeRect(80, 90, 1888, 1820)
        ctx.fillStyle = '#fff8ec'
        for (let x of [701, 1334]) ctx.fillRect(x, 0, 13, h)
        for (let i = 0; i < 50000; i++) {
            ctx.fillStyle = i % 2 ? '#0006' : '#fffa';
            ctx.fillRect((i * 137.13 + Math.sin(i * 2.29) * 941 + 1000) % w, Math.abs(Math.sin(i * 7.1) * 7943) % (h - 12), 1, 1)
        }
    })
    // The edge of the roof takes one plain row of the paint, so no speckles pile up along it.
    const {uv, normal} = floor.geometry.attributes
    for (let i = 0; i < uv.count; i++) if (normal.getY(i) < .9) uv.setY(i, .002)
    const shadeTex = paint(128, 128, (ctx) => {
        const v = ctx.createRadialGradient(64, 64, 17, 64, 64, 64);
        v.addColorStop(0, '#132846a0');
        v.addColorStop(1, '#13284600');
        ctx.fillStyle = v;
        ctx.fillRect(0, 0, 128, 128)
    })

    const steel = 0x38536a, wood = 0xdca16a, linen = 0xffe5b5
    const box = (p, x, y, z, w, h, d, c) => mesh(p, new T.BoxGeometry(w, h, d), c, x, y, z)
    const round = (p, x, y, z, w, h, d, c, r = .09) =>
        mesh(p, new RoundedBoxGeometry(w, h, d, 1, r), c, x, y, z)
    const tube = (p, x, y, z, r, h, c, top = r) =>
        mesh(p, new T.CylinderGeometry(top, r, h, 24), c, x, y, z)

    function leaf(p, x, y, z, size, angle, col) {
        const m = mesh(p, new T.SphereGeometry(1, 7, 5).translate(0, 1, 0), col, x, y, z)
        m.scale.set(.29 * size, size, .19 * size)
        m.rotation.z = angle
        leaves.push({m, angle, phase: x + z + angle})
    }

    // Streets far below, so no gap beside the roof looks empty.
    const street = mesh(s, new T.PlaneGeometry(240, 160), 0x6f8fa6, 0, -11.8, -40, false)
    street.rotation.x = -Math.PI / 2
    // Batch the city by primitive. A slight turn gives each street a shaded return.
    const blocks = [], tanks = []

    function city(x, y, z, w, h, d, color, turn = 0, list = blocks) {
        list.push({x, y, z, w, h, d, color, turn})
    }

    for (let layer = 0; layer < 3; layer++) {
        for (let i = -20; i <= 20; i++) {
            const n = i + 10 + layer * 23 + (i < -10 ? 92 : 0), x = i * 4.9 + layer * 1.6
            const z = -24 - layer * 13 + 1.6 * Math.sin(n * 13)
            const h = 1.4 + layer * 1.4 + 1.53 * Math.cos(n * 4.1)
            const w = 3.1 + 1.48 * Math.abs(Math.cos(n)), turn = .23
            const c = [0x83aab9, 0xb9b5a8, 0x9dbbc0, 0x89a5be][n % 4]
            city(x, h / 2 - 6, z, w, h + 12, 3.6, c, turn)
            city(x, h, z, w + .16, .2, 3.76, 0xb6cbd0, turn)
            if (n % 4 === 0) {
                city(x, h + .45, z, w * .69, .9, 2.5, c, turn)
                city(x, h + 1.15, z, w * .45, .5, 1.9, c, turn)
            } else if (n % 4 === 1) {
                city(x, h + .69, z, 1.45, 1.38, 1.45, 0x7296a5, 0, tanks)
                city(x, h + 1.4, z, 1.55, .13, 1.55, 0xb9cccd, 0, tanks)
            } else if (n % 4 === 2) {
                city(x, h + 1, z, .075, 2, .075, steel)
                city(x, h + 1.7, z, 1, .07, .08, steel)
            }
            if (layer < 2) for (let row = 0; row < 5; row++) for (let col = -1; col <= 1; col++) {
                const u = col * w * .29
                city(x + .42 + u * Math.cos(turn), h - .65 - row * 1.03, z + 1.8 - u * Math.sin(turn),
                    w * .21, .43, .07, (n + row * 7 + col) % 11 === 0 ? 0xffce87 : 0x668da4, turn)
            }
        }
    }
    const dome = mesh(s, new T.SphereGeometry(1.56, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x6c9fa6, -14.7, 3, -24)
    dome.castShadow = false
    city(-14.7, .5, -24, 3.3, 5, 3.3, 0xc6b8a1, 0, tanks)
    city(-14.7, 4.75, -24, .1, .56, .1, steel)
    const crane = 0xb6895f
    for (const dx of [-.25, .25]) city(17 + dx, 1, -34, .11, 10, .13, crane)
    for (let j = 0; j < 10; j++) city(17, j * .55, -34, .55, .08, .12, crane)
    city(15, 5.55, -34, 10, .25, .38, crane)
    city(19, 5.15, -34, 1.5, .66, .7, steel)
    city(11, 4.55, -34, .055, 2, .06, steel)
    for (const [items, geo] of [[blocks, new T.BoxGeometry()], [tanks, new T.CylinderGeometry(.5, .5, 1, 12)]]) {
        const batch = new T.InstancedMesh(geo, new T.MeshStandardMaterial(), items.length)
        const obj = new T.Object3D()
        items.forEach(({x, y, z, w, h, d, color, turn}, i) => {
            obj.position.set(x, y, z)
            obj.rotation.y = turn
            obj.scale.set(w, h, d)
            obj.updateMatrix()
            batch.setMatrixAt(i, obj.matrix)
            batch.setColorAt(i, new T.Color(color))
        })
        s.add(batch)
    }
    for (let i = 0; i < 4; i++) {
        const puff = group()
        puff.position.set(0, 5.4 + i % 2 * .83, -43)
        for (let j = -2; j <= 2; j++) {
            const m = mesh(puff, new T.SphereGeometry(1, 12, 7), 0xfff4de, j * 1.58, .23 * Math.cos(j * 2 + i), 0, false)
            m.scale.set(2.35, .7 - .19 * Math.abs(j), 1)
        }
        clouds.push(puff)
    }
    const birds = group()
    for (let i = -2; i <= 2; i++) for (const j of [-1, 1])
        box(birds, i * 1.04 + j * .18, -Math.abs(i) * .24, Math.abs(i), .43, .067, .14, steel).rotation.z = j * .36

    // Back rail
    for (let i = -3; i <= 3; i++) {
        round(s, i * 3.2, .68, -14, 3.18, 1.36, .55, cream)
        round(s, i * 3.2, 1.33, -14, 3.17, .13, .65, steel)
    }
    // A pale vaulted conservatory beyond the far rail.
    const roof = mesh(s, new T.SphereGeometry(1, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        0x9ccbd1, 0, .7, -20, false)
    roof.scale.set(6.5, 2.65, 2.4)
    for (let i = -3; i <= 3; i++) {
        const radius = Math.sqrt(1 - i * i / 16)
        const rib = mesh(s, new T.TorusGeometry(1, .022, 5, 24, Math.PI),
            0xd4e5de, i * 1.625, .7, -20, false)
        rib.rotation.y = Math.PI / 2
        rib.scale.set(2.4 * radius, 2.65 * radius, 2)
    }

    const tower = group()
    tower.position.set(-16.8, -1.6, -20)
    for (const j of [-1, 1]) {
        for (const k of [-1, 1]) box(tower, j * 1.18, 1, k * 1.08, .19, 4.7, .19, steel)
        box(tower, 0, 1.86, 1, .12, 3.45, .14, steel).rotation.z = j * .76
    }
    tube(tower, 0, 3.12, 0, 1.99, .26, steel)
    tube(tower, 0, 4.6, 0, 1.78, 2.8, linen)
    for (const y of [3.65, 5.1]) tube(tower, 0, y, 0, 1.8, .68, 0xca6848)
    tube(tower, 0, 6.43, 0, 2.04, .9, 0x397981, .17)
    tube(tower, 0, 6.92, 0, .18, .2, linen)

    const cafe = group()
    cafe.position.set(17.4, -.4, -18.5)
    cafe.rotation.y = -.34
    round(cafe, 0, 1, 0, 5.3, 2.5, 3, 0x448681)
    box(cafe, 0, 3.16, -1, 5.1, 2.4, .33, steel)
    for (const j of [-1, 1]) box(cafe, j * 2.44, 3.32, .97, .24, 2.36, .24, wood)
    round(cafe, 0, 2.24, 1.5, 5.64, .21, .68, wood)
    round(cafe, 0, 4.51, 0, 5.75, .36, 3.36, 0x347276)
    for (let i = -5; i <= 5; i++) {
        const c = i % 2 ? linen : 0xe88750
        box(cafe, i * .535, 4.24, 1.8, .535, .14, 2.12, c).rotation.x = .32
        round(cafe, i * .535, 3.76, 2.77, .535, .46, .16, c)
    }
    for (let i = 0; i < 4; i++) tube(cafe, -1.9 + i * .42, 2.55, 1.49, .15, .4, i % 2 ? cream : wood)
    for (const j of [-1, 1]) {
        // Taller planting at the two ends of the parapet.
        const potX = j * 7.34
        tube(s, potX, .96, -15.3, .64, 1.88, 0xad6748, .93)
        tube(s, potX, 1.82, -15.3, 1, .23, wood)
        for (let k = 0; k < 11; k++) {
            const angle = (k - 5) * .23
            leaf(s, potX, 1.85, -15.3 + .36 * Math.sin(k * 2), 1.06 + .38 * Math.cos(4 * k),
                angle, [0x266e61, 0x438c64, 0x89aa51][k % 3])
        }
        for (let i = 0; i < 8; i++) {
            const x = j * 11.34, z = -13 + i * 2.15
            round(s, x, .54, z, 1.3, 1.08, 2.13, cream)
            box(s, x, 1.06, z, 1.11, .09, 2, steel)
            for (let k = 0; k < 6; k++) leaf(s, x, 1.08, z + .28 * (k - 2.5), .42 + .16 * Math.sin(k + i),
                (k % 2 ? 1 : -1) * (.5 + .46 * Math.cos(i + k)), [0x297966, 0x68aa66, 0xa3ba48][(i + k) % 3])
        }
        // Pennants hang from their top edge along the sidelines.
        for (const z of [-11, -3]) tube(s, j * 11.5, 1.8, z, .052, 3.6, steel)
        box(s, j * 11.5, 3.5, -7, .045, .045, 8, steel)
        for (let i = 0; i < 7; i++) {
            const geo = new T.ConeGeometry(.55, 1.12, 3, 1, true).rotateZ(Math.PI).translate(0, -.56, 0)
            const m = mesh(s, geo, [accent, linen, 0x368490][i % 3], j * 11.5, 3.5, -10.5 + i * 1.14)
            m.scale.x = .045
            m.rotation.y = j * .56
            m.material.side = T.DoubleSide
            flags.push(m)
        }
    }

    const layout = ['bench', 'trunk', 'ramp', 'rolls', 'tank', 'vent', 'vent', 'crate',
        'rolls', 'crate', 'drum', 'tank', 'drum', 'crate']

    function barrier({x, z, lane}, i) {
        const a = group(), type = layout[i]
        a.position.set(x, 0, z)
        a.name = type
        const tint = [0x326eaa, 0x167d76, 0xbe5031][lane]
        const light = [0x70aed6, 0x62afa2, 0xe78a57][lane]
        const slab = (x, y, w, h, d, c, z = -.7, r = .08) => round(a, x, y, z, w, h, d, c, r)
        const drum = (y, w, h, d, c) => {
            const m = tube(a, 0, y, -.7, w / 2, h, c)
            m.scale.z = d / w
        }
        const front = (x, y, z, r, d, c) => {
            const m = tube(a, x, y, z, r, d, c)
            m.rotation.x = Math.PI / 2
            return m
        }
        if (type === 'bench') {
            slab(0, .51, 2.52, .98, .84, tint)
            for (const j of [-1, 1]) slab(j, .51, .16, 1, .89, steel)
            for (let n = -1; n <= 1; n++) slab(0, 1.04, 2.67, .14, .29, wood, -.7 + n * .32)
        } else if (type === 'trunk') {
            slab(0, .5, 2.23, .92, .91, tint)
            slab(0, .91, 2.25, .11, .93, steel)
            slab(0, 1.035, 2.29, .2, .97, light)
            for (const j of [-1, 1]) {
                slab(j * .77, .54, .13, 1.06, .95, steel)
                slab(j * .77, .88, .2, .26, .08, linen, -.2)
            }
            slab(0, .64, .57, .12, .12, ink, -.21)
        } else if (type === 'ramp') {
            // Short bevels leave a full-height shield across the middle.
            const profile = new T.Shape()
            profile.moveTo(-1.32, 0)
            profile.lineTo(-.84, 1.09)
            profile.lineTo(.84, 1.09)
            profile.lineTo(1.32, 0)
            profile.closePath()
            mesh(a, new T.ExtrudeGeometry(profile, {
                depth: .84,
                bevelSegments: 2,
                bevelSize: .025,
                bevelThickness: .025
            }), tint, 0, .03, -1.12)
            for (const j of [-1, 1]) slab(j * 1.06, .59, .15, 1.14, .97, linen).rotation.z = j * .411
            for (let n = -2; n <= 2; n++) slab(n * .34, 1.14, .19, .06, .8, light)
        } else if (type === 'rolls') {
            slab(0, .39, 2.36, .76, .94, tint)
            slab(0, .74, 2.44, .12, 1, steel)
            for (let n = -1; n <= 1; n++) {
                front(n * .76, 1.12, -.7, .376, .96, n ? light : tint)
                front(n * .76, 1.12, -.21, .23, .037, tint)
                front(n * .76, 1.12, -.18, .105, .04, ink)
                front(n * .76, 1.12, -.51, .385, .108, linen)
            }
        } else if (type === 'crate') {
            for (let n = 0; n < 2; n++) {
                const u = n ? .19 : -.12, y = .4 + n * .8, w = n ? 1.83 : 2.17
                slab(u, y, w, .78, .86, n ? light : tint)
                for (const j of [-1, 1]) {
                    slab(u, y + j * .31, w + .07, .14, .96, tint)
                    slab(u + j * (w / 2 - .09), y, .15, .77, 1, wood)
                }
                slab(u, y + .09, .62, .16, .06, steel, -.26)
            }
        } else if (type === 'vent') {
            slab(0, .12, 2.32, .23, .9, steel)
            slab(0, .84, 2.23, 1.4, .88, tint, -.74, .18)
            front(-.31, .84, -.28, .617, .08, light)
            front(-.31, .84, -.23, .548, .05, ink)
            // Bake each paddle's offset into geometry so all pivot at the hub.
            for (let n = 0; n < 5; n++) {
                const geo = new RoundedBoxGeometry(.205, .39, .064, 1, .032).rotateZ(.36).translate(0, .301, 0)
                const blade = mesh(a, geo, 0x9abdc2, -.31, .84, -.166)
                fans.push({blade, angle: n * 2 * Math.PI / 5})
            }
            front(-.31, .84, -.139, .15, .103, linen)
            for (let n = -2; n <= 2; n++) slab(.69, .85 + .166 * n, .46, .085, .1, steel, -.29)
        } else if (type === 'tank') {
            for (const j of [-1, 1]) slab(j * .72, .19, .29, .38, .69, steel)
            slab(0, .88, 2.42, 1.27, 1, tint, -.7, .47)
            for (const j of [-1, 1]) slab(j * .66, .88, .119, 1.31, 1.04, linen)
            tube(a, 0, 1.55, -.7, .28, .15, steel)
        } else {
            drum(.83, 1.77, 1.61, .96, tint)
            for (const y of [.12, .54, 1.43]) drum(y, 1.88, .114, 1.04, y === .54 ? light : steel)
            drum(1.62, 1.91, .13, 1.06, linen)
            drum(1.69, 1.66, .04, .87, light)
            tube(a, .45, 1.72, -.7, .12, .055, steel)
        }
        for (const part of a.children) part.userData.restX = part.position.x
        covers.push({a, hit: -10, arrival: Infinity})
        const contact = mesh(a, new T.PlaneGeometry(3.8, 2.6), 0xffffff, 0, .025, -.58, false)
        contact.rotation.x = -Math.PI / 2
        contact.material.transparent = true
        contact.material.depthWrite = false
        contact.material.map = shadeTex
        contact.name = 'ambient'
        return ring(a, 0, .04, .33, .67, mint)
    }

    let last = -1

    /** Wind, clouds and birds follow `air`, which never starts over when a new match does. */
    function react(t, discs, bots, impact, air = t) {
        for (let i = 0; i < fans.length; i++) fans[i].blade.rotation.z = fans[i].angle - air * 1.45
        for (let i = 0; i < leaves.length; i++) {
            const l = leaves[i]
            l.m.rotation.z = l.angle + .089 * Math.sin(air * 1.76 + l.phase)
        }
        for (let i = 0; i < flags.length; i++) flags[i].rotation.z = .32 + .21 * Math.sin(air * 2.6 - i * .83)
        for (let i = 0; i < clouds.length; i++) clouds[i].position.x = (air * .27 + i * 26 + 17) % 104 - 52
        birds.position.set((air * .93 + 12) % 70 - 35, 5.47 + .27 * Math.sin(air * .81), -29)
        for (let i = 0; i < covers.length; i++) {
            const cover = covers[i], p = cover.a.position
            if (t < last) {
                cover.hit = -10
                cover.arrival = Infinity
            }
            if (t >= cover.arrival) {
                cover.hit = cover.arrival
                cover.arrival = Infinity
            }
            for (let k = 0; k < discs.length; k++) {
                const d = discs[k]
                const arrival = d.t + d.d
                if (arrival > t && arrival < cover.arrival && Math.hypot(p.x - d.x, p.z - .7 - d.z) < 3.5)
                    cover.arrival = arrival
            }
            if (impact && t >= impact.t && impact.t > cover.hit &&
                Math.hypot(p.x - impact.x, p.z - .7 - impact.z) < 3.5) cover.hit = impact.t
            const age = t - cover.hit
            const shift = age >= 0 && age < .38 ? .065 * Math.sin(age * 61) * (1 - age / .38) ** 2 : 0
            // Keep the contact patch and selection ring stationary.
            const parts = cover.a.children
            for (let k = 0; k < parts.length - 2; k++) parts[k].position.x = parts[k].userData.restX + shift
        }
        last = t
    }

    return {soft, barrier, react}
}
