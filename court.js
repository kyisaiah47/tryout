import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export function decor({s, mesh, oval, ring, group, sun}) {
    const ink = 0x122741, cream = 0xfff5db, mint = 0x01f6cb, orange = 0xff5225
    const scheme = new URLSearchParams(location.search).get('look')
    const surfaces = []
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
        ramp.addColorStop(0, '#42aaff');
        ramp.addColorStop(.27, '#b6edff');
        ramp.addColorStop(.46, '#fff1c7');
        ramp.addColorStop(1, '#fff')
        ctx.fillStyle = ramp;
        ctx.fillRect(0, 0, w, h)
    })
    s.background = sky;
    s.fog = new T.Fog(0xd0ecff, 22, 67)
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
        ctx.fillStyle = scheme === 'stone' ? '#de784e' : '#fda66f';
        ctx.fillRect(1334, 0, 714, h)
        ctx.strokeStyle = '#ffffffa0';
        ctx.lineWidth = 9
        ctx.beginPath();
        ctx.arc(1024, 772, 482, 0, Math.PI * 2);
        ctx.stroke()
        ctx.strokeRect(80, 90, 1888, 1820)
        ctx.fillStyle = '#fff8ec'
        for (let x of [701, 1334]) ctx.fillRect(x, 0, 13, h)
        ctx.fillStyle = '#ffffffaa';
        ctx.font = 'italic 900 148px Arial'
        for (let i = 0; i < 3; i++) ctx.fillText('0' + (i + 1), 216 + i * 652, 1824)
        for (let i = 0; i < 50000; i++) {
            ctx.fillStyle = i % 2 ? '#0006' : '#fffa';
            ctx.fillRect((i * 137.13 + Math.sin(i * 2.29) * 941 + 1000) % w, Math.abs(Math.sin(i * 7.1) * 7943) % h, 1, 1)
        }
    })
    const sign = paint(1024, 128, (ctx, w, h) => {
        ctx.fillStyle = '#172c50';
        ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = '#fff7da';
        ctx.textAlign = 'center';
        ctx.font = 'italic 1000 94px Arial';
        ctx.fillText('TRYOUT   /   01', 512, 98)
        ctx.fillStyle = '#19ffcf';
        for (let i of [45, 100, 880, 935]) ctx.fillRect(i, 32, 30, 64)
    })
    for (let i = -9; i <= 9; i++) {
        let x = i * 4.5, z = -40 - 6 * Math.sin(i * 3.7), h = 3 + 5 * Math.cos(i * 4)
        let t = soft(s, x, -8, z, 3.8, 16 + h, 4.2, i % 2 ? 0x79b3d1 : 0xaaccd7, .55)
        t.castShadow = false
        for (let j = 0; j < 4; j++) soft(s, x, h / 2 - .55 - j * .98, z + 2.07, 3.02, .42, .08, 0x33789f).castShadow = false
    }
    for (let i = -3; i <= 3; i++) {
        let x = i * 3.2
        soft(s, x, .68, -14, 3.18, 1.36, .55, cream)
        soft(s, x, 1.31, -14, 3.17, .13, .65, ink)
    }
    const board = mesh(s, new T.PlaneGeometry(6.4, .8), 0xffffff, -7.2, 4.6, -18, false)
    board.material.map = sign
    for (let j of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
            soft(s, j * 10.9, .47, -11 + i * 4.5, .46, .94, 4.44, cream)
            soft(s, j * 10.9, .95, -11 + i * 4.5, .5, .12, 4.44, ink)
        }
        for (let i = 0; i < 3; i++) {
            const x = j * (9 + i * 2.3), z = -15 + i * 4
            soft(s, x, 2.8, z, .12, 5.6, .12, ink);
            soft(s, x + j * .8, 5.65, z, 1.84, .11, .14, ink);
            soft(s, x, 2.8, z + 2, .12, 5.6, .12, ink)
            soft(s, x, 5.72, z, .24, .26, .24, orange)
            const flag = soft(s, x - j * .66, 4.21, z, 1.27, 2.8, .06, accent)
            flag.rotation.z = .085 * j
            for (let n = 0; n < 2; n++) soft(s, x - j * .66 + .32 * n - .16, 4.65, z + .05, .15, .8, .04, cream).rotation.z = -.31
            soft(s, x - j * .66, 3.27, z + .06, 1.23, .24, .04, cream)
            let shade = soft(s, x + j * 1.6, 5.96, z, 3.8, .14, 4.55, cream)
            shade.rotation.z = j * .26;
            surfaces.push([shade, shade.rotation.z, 0])
            soft(s, x + j * 1.6, 5.96, z + 2.2, 3.85, .17, .22, accent).rotation.z = j * .26
        }
        for (let i = 0; i < 8; i++) {
            let x = j * 11.34, z = -13 + i * 2.15
            soft(s, x, .55, z, 1.22, 1.1, 2.16, cream)
            for (let k = 0; k < 7; k++) {
                let leaf = oval(s, x + .42 * Math.sin(k * 2), 1.37 + .1 * Math.cos(k), z + .4 * Math.cos(k * 2), .2, .62 + .22 * Math.sin(i + k), .11, [0x147a72, 0x48b583, 0x90c948][(i + k) % 3])
                leaf.rotation.z = -Math.sin(k * 2) * .96;
                leaf.rotation.x = Math.cos(k * 2);
                surfaces.push([leaf, leaf.rotation.z, 1])
            }
        }
    }
    for (let j of [-1, 1]) {
        const x = j * 7.3
        soft(s, x, .6, -16, 5.2, 1.35, 1.55, 0x126576)
        for (let i = 0; i < 3; i++) {
            const p = group();
            p.position.set(x + j * (i - 1) * 1.6, 1.25, -16);
            p.rotation.z = j * .12 * (i - 1)
            const h = [1.45, 3.7, 2.4][i]
            mesh(p, new T.CylinderGeometry(.087, .16, h, 10), 0x9b6242, 0, h / 2, 0)
            for (let k = 0; k < 9; k++) {
                const b = group(p);
                b.rotation.y = k * 2.4
                const pts = []
                for (let u = 0; u <= 8; u++) {
                    let f = u / 8, y = h + Math.sin(f * 2.8) * (.72 + .3 * Math.sin(k)) - .62 * f,
                        w = .34 * Math.sin(f * Math.PI)
                    pts.push(-w, y, 2 * f, 0, y + .1, 2 * f, w, y, 2 * f)
                }
                let geo = new T.BufferGeometry();
                geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
                let ids = [];
                for (let m = 0; m < 24; m += 3) for (let n of [m, m + 1]) ids.push(n, n + 1, n + 3, n + 1, n + 4, n + 3)
                geo.setIndex(ids);
                geo.computeVertexNormals()
                mesh(b, geo, [0x068563, 0x48b672, 0x9ac843][k % 3], 0, 0, 0).material.side = T.DoubleSide
            }
        }
    }
    const shadeTex = paint(128, 128, (ctx) => {
        const v = ctx.createRadialGradient(64, 64, 17, 64, 64, 64);
        v.addColorStop(0, '#132846a0');
        v.addColorStop(1, '#13284600');
        ctx.fillStyle = v;
        ctx.fillRect(0, 0, 128, 128)
    })

    function barrier({x, z, lane}, i) {
        const a = group(), h = [1.51, 1.38, 1.25][lane] + .09 * (i % 2)
        a.position.set(x, 0, z)
        const tint = [0x246096, 0x007972, 0xc14622][lane]
        const w = [2.48, 2.14, 1.96][lane]
        soft(a, 0, .12, -.68, w + .08, .24, .84, ink)
        if (lane === 1) {
            for (let [y, r, d, col] of [[h * .48, 1.12, h * .91, tint], [h * .87, 1.16, .3, cream], [h, 1.04, .06, ink]]) {
                let pod = mesh(a, new T.CylinderGeometry(r, r * .96, d, 40), col, 0, y, -.82);
                pod.scale.z = .52
            }
        } else {
            soft(a, 0, h * .49, -.7, w, h * .88, .64, tint, .22)
            soft(a, 0, h - .11, -.69, w + .025, .28, .69, cream)
            for (let j of [-1, 1]) {
                soft(a, j * (w / 2 - .13), h * .5, -.58, .34, h, .81, cream).rotation.z = lane === 2 ? j * .24 : 0
                soft(a, j * (w / 2 - .13), h * .55, -.16, .16, .36, .04, tint).rotation.z = lane === 2 ? j * .24 : 0
            }
        }
        soft(a, 0, h * .56, -.22, 1.55, .42, .13, ink)
        const strip = soft(a, 0, h * .56, -.135, 1.33, .18, .05, mint)
        strip.material.emissive.setHex(0x00ad84)
        const contact = mesh(a, new T.PlaneGeometry(3.8, 2.6), 0xffffff, 0, .025, -.58, false)
        contact.rotation.x = -Math.PI / 2;
        contact.material.transparent = true;
        contact.material.depthWrite = false;
        contact.material.map = shadeTex;
        contact.name = 'ambient'
        return ring(a, 0, .04, .33, .67, mint)
    }

    for (let side of [-1, 1]) {
        const pane = soft(s, side * 3, 1.82, -14.25, 5.84, 3.5, .075, 0x7ae8ec)
        Object.assign(pane.material, {transparent: true, opacity: .2, depthWrite: false})
        pane.castShadow = false
        surfaces.push([pane, 0, 2])
        soft(s, side * 3, 3.59, -14.25, 5.87, .075, .12, cream)
        for (let dx of [-2.9, 0, 2.9]) soft(s, side * 3 + dx, 1.82, -14.25, .045, 3.5, .075, ink)
    }

    function react(t, discs, bots, impact) {
        for (const [obj, rest, kind] of surfaces) {
            const {x, z} = obj.position
            let force = 0
            if (impact) force = Math.max(0, 1 - (t - impact.t) * 2.6) * Math.max(0, 1 - Math.hypot(x - impact.x, z - impact.z) / 11)
            for (const d of discs) force = Math.max(force, .7 * Math.max(0, 1 - Math.hypot(x - d.x, z - d.z) / 10))
            if (kind === 1) for (const b of bots) if (b.dead <= t) force = Math.max(force, Math.max(0, 1 - Math.hypot(x - b.x, z - b.z) / 5))
            if (kind === 2) {
                obj.material.opacity = .17 + force * .39;
                obj.material.emissive.setRGB(force * .28, force * .55, force * .47)
            } else obj.rotation.z = rest + .024 * Math.sin(t * 2 + x + z) + force * (kind ? .66 : .24) * Math.sin(t * 22 + z)
        }
    }

    return {soft, barrier, react}
}
