import * as T from 'three'

const navy = 0x122741, cream = 0xfff5db, gold = 0xffc234, red = 0xff3315
const {PI, sin, cos, sqrt} = Math

// A feathered spot or a tapered shaft. Build once, independent of the DOM.
function fade(column) {
    const data = new Uint8Array(128 * 128 * 4).fill(255)
    for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) {
        const x = (i - 63.5) / 64, y = j / 127
        const a = column ? (1 - Math.abs(x)) ** 2 * (1 - y) * Math.min(1, y * 10)
            : Math.max(0, 1 - x * x - (2 * y - 1) ** 2) ** 2
        data[(128 * j + i) * 4 + 3] = 255 * a
    }
    const map = new T.DataTexture(data, 128, 128)
    map.magFilter = map.minFilter = T.LinearFilter
    map.needsUpdate = true
    return map
}

export function makeCore({s, group, mesh, soft, x, z}) {
    const root = group(s), ball = group(root)
    root.position.set(x, 0, z)
    ball.position.y = 4.6

    function drum(y, r, h, color, top = r) {
        return mesh(root, new T.CylinderGeometry(top, r, h, 24), color, 0, y, 0)
    }

    drum(.1, .97, .2, navy, .93)
    drum(.29, .91, .18, cream, .74)
    const trim = drum(.435, .69, .11, gold)
    drum(.66, .59, .34, navy, .29)
    drum(2.02, .235, 2.46, navy)
    soft(root, 0, 2, .22, .135, 2.2, .06, cream, .03)
    for (const y of [.88, 3.1]) drum(y, .298, .15, cream)
    drum(3.315, .26, .21, navy, .89)
    const lip = drum(3.45, .89, .08, gold)
    const shell = group(ball), clamps = group(ball), petals = [], locks = []
    mesh(shell, new T.SphereGeometry(1.21, 28, 16), navy, 0, 0, 0)
    for (const side of [-1, 1]) {
        const half = new T.SphereGeometry(1.25, 16, 18, -PI / 2, PI)
        const petal = mesh(ball, half, cream, side * .045, 0, 0)
        petal.scale.x = -side
        petal.material.side = T.DoubleSide
        petals.push(petal)
    }
    // Split cuffs meet at the front. Each pair pulls apart independently.
    for (let i = 0; i < 3; i++) {
        const y = (1 - i) * .676, r = sqrt(1.37 ** 2 - y * y)
        for (const side of [-1, 1]) {
            const jaw = group(clamps)
            jaw.scale.x = side
            jaw.position.y = y
            const band = mesh(jaw, new T.CylinderGeometry(r - y * .135, r + y * .135, .32, 16, 1, true, 0, PI),
                navy, 0, 0, 0)
            band.material.side = T.DoubleSide
            soft(jaw, .227, 0, r, .47, .49, .25, navy, .085)
            const latch = soft(jaw, .219, 0, r + .119, .375, .299, .107, cream, .05)
            locks.push({jaw, side, band, latch})
        }
    }

    const globe = group(ball), meter = group(globe), bands = []
    const sun = mesh(globe, new T.SphereGeometry(1.15, 32, 20), gold, 0, 0, 0)
    mesh(meter, new T.SphereGeometry(1.126, 32, 20), navy, 0, 0, 0, false)
    // Equal projected heights with recessed navy seams. Tip towards the camera.
    meter.rotation.x = -.137
    for (let i = 0; i < 5; i++) {
        const hi = Math.acos(i === 4 ? 1 : -.6 + i * .4 - .04)
        const lo = Math.acos(i === 0 ? -1 : -1 + i * .4 + .04)
        bands.push(mesh(meter, new T.SphereGeometry(1.158, 32, 6, 0, 2 * PI, hi, lo - hi), gold, 0, 0, 0))
    }
    const cracks = [group(globe), group(globe)]

    function fracture(layer, path) {
        const points = path.map(([x, y]) => new T.Vector3(x, y, sqrt(1.18 ** 2 - x * x - y * y)))
        const curve = new T.CurvePath()
        for (let i = 1; i < points.length; i++) curve.add(new T.LineCurve3(points[i - 1], points[i]))
        mesh(cracks[layer], new T.TubeGeometry(curve, 28, .045, 5), 0x170f22, 0, 0, 0, false)
    }

    fracture(0, [[-.55, 1], [-.47, .61], [-.16, .42], [-.36, .06], [.05, -.29], [-.14, -.77]])
    fracture(0, [[-.36, .06], [-.72, -.01], [-1.09, -.37]])
    fracture(1, [[1.09, .31], [.69, .16], [.51, .36], [.05, -.29], [.52, -.45], [.61, -.93]])
    fracture(1, [[.51, .36], [.36, .64], [.49, 1.02]])

    const spot = fade(false)

    function veil(y, w, h, color, map = spot) {
        const plane = mesh(ball, new T.PlaneGeometry(w, h), color, 0, y, 0, false)
        Object.assign(plane.material, {map, transparent: true, depthWrite: false})
        return plane
    }

    const halo = veil(0, 4.8, 4.8, gold)
    const beam = veil(2.55, 2.2, 4.3, gold, fade(true))
    const flash = veil(0, 4.9, 4.9, red)
    flash.position.z = 1.74
    flash.renderOrder = 2
    const smoke = Array.from({length: 10}, () => veil(0, .52, .74, 0x334153))
    const sparks = Array.from({length: 12}, (_, i) =>
        mesh(ball, new T.OctahedronGeometry(.068), i % 2 ? gold : red, 0, 0, 0, false))
    const hot = new T.Color(gold), cold = new T.Color(red), tint = new T.Color()

    function update(t, dt, {state, power = 100, hits = 0, shake = -1}) {
        const locked = state === 'locked', open = state === 'open', lost = state === 'lost'
        const q = lost ? 0 : open ? 1 : T.MathUtils.clamp(power / 100, 0, 1)
        const dying = state === 'held' && q < .3
        const pulse = dying ? .64 + .23 * sin(51 * t) + .13 * cos(87 * t) : .95 + .05 * sin(t * 4)
        const hit = shake >= 0 && shake < .3 ? 1 - shake / .3 : 0
        ball.position.x = .25 * hit * hit * cos(53 * shake)
        flash.visible = hit > 0
        flash.material.opacity = hit
        shell.visible = clamps.visible = locked
        for (let i = 0; i < locks.length; i++) {
            const {jaw, side, band, latch} = locks[i]
            const released = i < hits * 2
            jaw.position.x = released ? side * .35 : 0
            jaw.rotation.z = released ? side * .18 : 0
            band.material.color.setHex(released ? gold : navy)
            latch.material.color.setHex(released ? gold : cream)
            latch.material.emissive.setHex(released ? 0xff9400 : 0)
        }
        for (let i = 0; i < 2; i++) {
            const petal = petals[i], side = i * 2 - 1
            petal.position.set(side * (locked ? .045 : .51), locked ? 0 : -1, 0)
            petal.rotation.z = locked ? 0 : -side * 1.23
            petal.scale.set(-side * (locked ? 1 : .23), locked ? 1 : .73, locked ? 1 : .71)
            petal.material.color.setHex(lost ? 0x808995 : cream)
        }
        globe.visible = !locked
        globe.scale.setScalar(open ? 1 : .65 + .35 * q)
        sun.visible = open || lost
        meter.visible = !sun.visible
        sun.material.color.setHex(lost ? 0x808995 : gold)
        sun.material.emissive.setHex(lost ? 0 : 0xffa800)
        sun.material.emissiveIntensity = pulse
        tint.copy(cold).lerp(hot, T.MathUtils.smoothstep(q, .21, .84))
        lip.material.color.setHex(lost ? 0x687381 : gold)
        trim.material.color.copy(lip.material.color)
        for (let i = 0; i < 5; i++) {
            const m = bands[i].material
            if (i < Math.ceil(q * 5)) {
                m.color.copy(tint)
                m.emissive.copy(tint).multiplyScalar(pulse * .7)
            } else {
                m.color.setHex(0x384354)
                m.emissive.setHex(0)
            }
        }
        cracks[0].visible = q < .6
        cracks[1].visible = q < .3
        halo.visible = !locked && !lost
        halo.material.color.copy(tint)
        halo.material.opacity = .94 * pulse
        halo.scale.setScalar(globe.scale.x)
        beam.visible = false
        beam.material.opacity = pulse
        for (let i = 0; i < sparks.length; i++) {
            const p = sparks[i], a = i * 2.4, u = (t * 2.2 + i * .317) % 1
            p.visible = dying
            p.position.set((.8 + u) * cos(a), (.8 + u) * sin(a) - u * u * .43, .38)
            p.scale.set(1 - u, 3 * (1 - u), 1 - u)
            p.rotation.z = a - PI / 2
        }
        for (let i = 0; i < smoke.length; i++) {
            const p = smoke[i], u = (t * .64 + i * .1) % 1
            p.visible = lost
            p.position.set(.15 * sin(8 * u - 2 * t) + u * .28, .68 + u * .8, 0)
            p.scale.setScalar(.67 + u)
            p.material.opacity = .66 * (1 - u)
        }
    }

    update(0, 0, {state: 'locked'})
    return {root, ball, update}
}
