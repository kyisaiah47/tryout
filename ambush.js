import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {pads} from './rules.js'

const navy = 0x122741, cream = 0xfff5db, red = 0xff3315, gold = 0xffc234
const {PI, sin, cos, min} = Math

export function makeAmbush({T, s, mesh, group}) {
    const root = group(s), target = group(root), disc = group(root)
    root.visible = false
    const smooth = T.MathUtils.smoothstep
    const box = new T.BoxGeometry()
    // One draw per ink. Layer the outlines explicitly, including during fade.
    const layers = []
    for (const [color, w] of [[navy, .51], [cream, .39], [red, .27]]) {
        const parts = [new T.RingGeometry(1.9 - w / 2, 1.9 + w / 2, 64).rotateX(-PI / 2)]
        for (let i = 0; i < 4; i++) {
            parts.push(new T.BoxGeometry(w, .012, .97 + w).translate(0, 0, 1.9).rotateY(i * PI / 2))
        }
        for (const side of [-1, 1]) {
            parts.push(new T.BoxGeometry(.8 + w, w, .06).rotateZ(side * .67)
                .translate(side * .32, 2.32, -.6))
            if (color === red) {
                for (let j = 0; j < 4; j++)
                    parts.push(new T.BoxGeometry(.095, .34, .095).translate(side * 1.64, .37 + j * .54, -.55))
            }
        }
        const ink = mesh(target, mergeGeometries(parts), color, 0, .063, layers.length * .007, false)
        ink.renderOrder = 7 + layers.length
        Object.assign(ink.material, {transparent: true, depthWrite: false})
        layers.push(ink)
    }

    mesh(disc, new T.CylinderGeometry(.72, .72, .25, 32), navy, 0, 0, 0, false).castShadow = true
    mesh(disc, new T.CylinderGeometry(.64, .67, .32, 32), red, 0, .01, 0, false)
    mesh(disc, new T.RingGeometry(.45, .51, 32).rotateX(-PI / 2), cream, 0, .174, 0, false)
    for (const side of [-1, 1])
        mesh(disc, box, gold, side * .55, .177, 0, false).scale.set(.16, .015, .18)

    const rays = []
    for (let i = 0; i < 12; i++)
        rays.push(new T.BoxGeometry(.15, i % 2 ? .8 : .46, .13).translate(0, 1.3, 0).rotateZ(i * PI / 6))
    const burst = mesh(root, mergeGeometries(rays), gold, 0, 1.32, .32, false)
    const stamp = new T.Object3D()
    function batch(geo, n) {
        const m = new T.InstancedMesh(geo, new T.MeshBasicMaterial({color: cream}), n)
        m.instanceMatrix.setUsage(T.DynamicDrawUsage)
        m.frustumCulled = false
        root.add(m)
        return m
    }
    const dust = batch(new T.DodecahedronGeometry(1), 8), chips = batch(box, 14)
    function scatter(m, age, smoke) {
        for (let i = 0; i < m.count; i++) {
            const a = i * 2.4, f = min(1, age / (.39 + .06 * (i % 5)))
            const d = .48 + f * (1.28 + .48 * (i % 4))
            const r = 1 - smooth(f, .5, 1)
            stamp.position.set(sin(a) * d, .2 + (smoke ? .42 * f : (5 + i % 5) * f * (1 - f)), .48 + cos(a) * d * .58)
            stamp.rotation.set(i + f * 8, a, f * 5)
            if (smoke) stamp.scale.setScalar((.15 + .29 * f) * r)
            else stamp.scale.set(.13 * r, .27 * r, .045 * r)
            stamp.updateMatrix()
            m.setMatrixAt(i, stamp.matrix)
        }
        m.instanceMatrix.needsUpdate = true
    }

    // Freeze the launch point in pad-local space, even if the thrower moves.
    const origin = new T.Vector3()
    let last = -Infinity, fired = -Infinity, from, pad, launched = false
    function release(bots, t) {
        let best = Infinity
        for (let i = 0; i < bots.length; i++) {
            const b = bots[i]
            if (b.dead === true || b.dead > t) continue
            const x = b.x - root.position.x, z = b.z - root.position.z
            const d = Math.hypot(x, z)
            if (d >= best) continue
            best = d
            const k = 1 - 1.44 / Math.max(1.44, d)
            origin.set(x * k, 1.65, z * k)
        }
        return best < Infinity
    }

    function update(t, a, bots, calm) {
        root.visible = !!a && t >= a.from && (!a.done || t < a.doneAt + 1)
        if (!root.visible) {
            fired = -Infinity
            return
        }
        if (t < last || a.from !== from || pad !== a.pad || a.land === Infinity) fired = -Infinity
        last = t
        from = a.from
        pad = a.pad
        root.position.set(a.x ?? pads[pad].x, 0, a.z ?? pads[pad].z)
        const age = t - from, impact = a.done ? t - a.doneAt : -Infinity
        const alpha = 1 - smooth(impact, 0, .3)
        target.visible = alpha > 0
        for (let i = 0; i < layers.length; i++) layers[i].material.opacity = alpha
        const size = calm ? 1 : 1 + .34 * (1 - smooth(age, 0, .24)) + .035 * sin(5 * age)
        target.scale.set(size, 1, size)

        const wrong = a.done === 'wrong' && impact >= 0
        burst.visible = a.done === 'hit' && impact >= 0 && impact < .29
        if (burst.visible) burst.scale.setScalar(calm ? 1 : (.75 + impact * 3) * (1 - smooth(impact, .15, .29)))
        chips.visible = dust.visible = wrong && !calm && impact < .64
        if (chips.visible) {
            scatter(chips, impact, false)
            scatter(dust, impact, true)
        }

        disc.visible = false
        if (!a.done && t >= a.land - .5 && t <= a.land) {
            if (fired !== a.land) {
                launched = release(bots, a.land - .5)
                fired = a.land
            }
            if (!launched) return
            const f = 1 - (a.land - t) * 2
            // Clear the barricade horizontally before diving to the player's feet.
            const back = (1 - f) * (1 - smooth(f, .46, .92))
            disc.position.set(origin.x * back, origin.y + 4 * f * (1 - f) - 1.46 * f ** 6,
                .62 + (origin.z - .62) * back)
            disc.rotation.set(.22 * (1 - f), calm ? 0 : f * 17, 0)
            disc.scale.setScalar(1)
            disc.visible = true
        } else if (wrong && impact < .65) {
            const u = min(1, impact / .38), bounce = 4 * u * (1 - u)
            const side = root.position.x > 0 ? -1 : 1
            disc.position.set(side * 2.9 * impact, .19 + 1.45 * bounce, .62 + 1.85 * impact)
            disc.rotation.set(.46 * bounce, calm ? 0 : 17 + impact * 16, side * .7 * bounce)
            disc.scale.setScalar(1 - smooth(impact, .45, .65))
            disc.visible = true
        }
    }
    return {update}
}
