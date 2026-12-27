import {VOLLEY} from './match.js'
import {pads} from './rules.js'

const navy = 0x122741, red = 0xff3315, cream = 0xfff5db, gold = 0xffc234
const {sin, cos, PI, min, max} = Math

export function makeVolley({T, s, mesh, group}) {
    const root = group(s), target = group(root), hit = group(root), miss = group(root)
    const smooth = T.MathUtils.smoothstep
    const box = new T.BoxGeometry()
    // Three inks on the same X, with a keyline against both orange and blue paint.
    for (const side of [-1, 1]) {
        for (const [width, y, color] of [[.42, .034, navy], [.33, .042, cream], [.23, .05, red]]) {
            const m = mesh(target, box, color, 0, y, 0, false)
            m.scale.set(width, .007, 2.18 + width)
            m.rotation.y = side * .93
        }
    }

    // Batch repeated strokes and debris. Only the instance transforms change.
    const stamp = new T.Object3D(), up = new T.Vector3(0, 1, 0), dir = new T.Vector3()
    function batch(parent, geometry, color, count, lit = false) {
        const material = lit ? new T.MeshStandardMaterial({color}) : new T.MeshBasicMaterial({color})
        const m = new T.InstancedMesh(geometry, material, count)
        m.frustumCulled = false
        m.instanceMatrix.setUsage(T.DynamicDrawUsage)
        parent.add(m)
        return m
    }
    function print(m, i) {
        stamp.updateMatrix()
        m.setMatrixAt(i, stamp.matrix)
    }
    const cylinder = new T.CylinderGeometry(1, 1, 1, 8)
    const dashes = batch(root, cylinder, red, 80), tips = batch(root, cylinder, cream, 80)
    const chips = batch(miss, box, cream, 18), dust = batch(miss, new T.DodecahedronGeometry(1), cream, 9, true)
    const scuff = mesh(miss, new T.RingGeometry(.88, 1, 40, 1, .3, 5.6), navy, 0, .031, 0, false)
    scuff.rotation.x = -PI / 2
    Object.assign(scuff.material, {transparent: true, depthWrite: false})
    for (let i = 0; i < 12; i++) {
        const a = i * PI / 6
        const ray = mesh(hit, box, i % 2 ? gold : cream, 1.43 * sin(a), 1.12 * cos(a), 0, false)
        ray.scale.set(.14, i % 2 ? .65 : .4, .12)
        ray.rotation.z = -a
    }

    const rim = new T.CylinderGeometry(.72, .72, .25, 32)
    const puck = new T.CylinderGeometry(.64, .67, .32, 32)
    const stripe = new T.RingGeometry(.45, .51, 32).rotateX(-PI / 2)
    const streak = new T.CylinderGeometry(.18, .035, 1, 8)
    const shots = Array.from({length: 4}, () => {
        const disc = group(root), trail = group(root)
        mesh(disc, rim, navy, 0, 0, 0, false).castShadow = true
        mesh(disc, puck, red, 0, .01, 0, false)
        mesh(disc, stripe, cream, 0, .174, 0, false)
        for (const j of [-1, 1])
            mesh(disc, box, gold, j * .55, .177, 0, false).scale.set(.16, .015, .18)
        mesh(trail, streak, red, 0, -.5, 0, false)
        mesh(trail, streak, gold, 0, -.48, 0, false).scale.set(.54, 1.12, .54)
        trail.children[1].position.z = .11
        return {disc, trail, origin: new T.Vector3(), fired: -1, plant: -1, active: false, anchor: 0, x: 0, yaw: 0}
    })

    function debris(age, calm) {
        scuff.scale.setScalar(1 + .28 * smooth(age, 0, .22))
        scuff.material.opacity = .55 * (1 - smooth(age, .18, .94))
        dust.visible = !calm && age < .53
        chips.visible = !calm && age < .67
        if (dust.visible) {
            const f = age / .53
            for (let i = 0; i < 9; i++) {
                const a = 2.4 * i, d = 1 + f * (1.15 + .25 * (i % 3))
                const r = (.18 + .065 * (i % 3)) * (.62 + .55 * sin(PI * f)) * (1 - f ** 3)
                stamp.position.set(sin(a) * d, r * .55 + .37 * f, .78 * cos(a) * d)
                stamp.scale.set(r * 1.28, r * .8, r)
                stamp.rotation.set(i, i, 0)
                print(dust, i)
            }
            dust.instanceMatrix.needsUpdate = true
        }
        if (chips.visible) {
            for (let i = 0; i < 18; i++) {
                const a = i * 2.4, f = min(1, age / (.42 + .062 * (i % 5)))
                const d = .65 + f * (1.35 + .46 * (i % 4))
                stamp.position.set(d * sin(a), .18 + f * (1 - f) * (4 + i % 6), d * cos(a) * .55)
                stamp.scale.set(.15, .26, .04).multiplyScalar(1 - smooth(f, .7, 1))
                stamp.rotation.set(i + f * 9, a, a + f * 6)
                print(chips, i)
            }
            chips.instanceMatrix.needsUpdate = true
        }
    }

    // Stay above cover until the last part of the throw, then dive onto the paint.
    function path(p, o, x, y, z, f) {
        // Ease depth before height so the rim clears the front edge of the barricade.
        const depth = 1 - (1 - f) * (1 - smooth(f, .5, .94))
        p.set(o.x + (x - o.x) * f, o.y + 3.3 * f * (1 - f) + (y - o.y) * f ** 6, o.z + (z - o.z) * depth)
    }
    const start = new T.Vector3(), end = new T.Vector3()
    function aim(o, x, z, t, tight, calm) {
        const n = min(19, max(6, Math.ceil(Math.hypot(o.x - x, o.z - z) * .86)))
        const shift = calm ? 0 : (t * 2.7 + tight * 2) % 1
        const w = .103 + .03 * tight
        for (let i = -1; i < n; i++) {
            const a = (i + shift) / n, b = min(1, a + (.51 + tight * .2) / n)
            if (b <= 0) continue
            path(start, o, x, .06, z, max(a, 0))
            path(end, o, x, .06, z, b)
            dir.subVectors(end, start)
            const length = dir.length()
            stamp.quaternion.setFromUnitVectors(up, dir.normalize())
            stamp.position.lerpVectors(start, end, .5)
            stamp.scale.set(w, length, w)
            print(dashes, dashes.count++)
            stamp.position.lerpVectors(start, end, .89)
            stamp.scale.set(w * 1.02, .21 * length, w * 1.02)
            print(tips, tips.count++)
        }
    }

    const pose = {shots, charge: 0, recoil: 0}
    let last = -1, from = -1
    function update(t, g, calm) {
        const v = g.volley
        const reset = t < last || from !== v?.from
        last = t
        from = v?.from
        if (reset) for (let i = 0; i < shots.length; i++) shots[i].plant = shots[i].fired = -1
        root.visible = !!v && !g.done && t >= v.from && (!v.done || t < v.doneAt + 1)
        if (!root.visible) return

        const age = t - (v.landed ?? -10), empty = v.done === 'fooled'
        const left = v.land - t - VOLLEY.fly
        const winding = !v.done && left > 0 && age > .28
        const flying = !v.done && left <= 0
        const f = min(1, max(0, -left / VOLLEY.fly))
        const tight = 1 - smooth(left, 0, 1.4)
        // Pad coordinates are at the barrier. The feet and painted X are just in front.
        const x = v.x, z = v.z + .68
        const lane = pads[g.move?.id ?? g.pad]?.lane
        const away = v.left ?? (lane !== undefined && lane !== v.lane)
        target.visible = winding || flying
        // Share the release clock and the planted positions with the robot rig.
        pose.charge = .16 + .61 * smooth(t, v.landed ?? v.from, v.land - VOLLEY.fly)
            + .23 * smooth(-left, -.08, 0)
        pose.recoil = calm || left > 0 ? 0 : 1 - smooth(-left, .025, .24)
        target.position.set(x, 0, z)
        target.scale.setScalar(calm ? 1 : 1.38 - tight * .43)
        hit.visible = !empty && age >= 0 && age < .3
        if (hit.visible) {
            hit.position.set(g.x, 1.36, g.z)
            hit.scale.setScalar(calm ? 1 : (1 + age * 2) * (1 - smooth(age, .17, .3)))
        }
        miss.visible = empty && age >= 0 && age < .95
        if (miss.visible) {
            miss.position.set(x, 0, z)
            debris(age, calm)
        }
        dashes.count = tips.count = 0
        for (let i = 0; i < shots.length; i++) {
            const shot = shots[i], {disc, trail, origin} = shot, b = g.bots[i]
            disc.visible = trail.visible = false
            if (!b) continue
            if (winding || flying) {
                // Plant for the last quarter second, then ease back into formation.
                if (left > .24 || shot.plant !== v.land || !shot.active) {
                    shot.anchor = b.x
                    shot.plant = v.land
                }
                shot.x = shot.anchor + (b.x - shot.anchor) * smooth(-left, 0, .32)
                shot.yaw = Math.atan2(x - shot.x, z - b.z)
                // Freeze the launch point even if a thrower moves or gets hit in flight.
                if (winding || shot.fired !== v.land) {
                    shot.active = b.dead <= min(t, v.land - VOLLEY.fly)
                        || flying && b.impact >= v.land - VOLLEY.fly && b.impact <= t
                    shot.fired = winding ? -1 : v.land
                    origin.set(shot.x + sin(shot.yaw) * 1.44, 1.58, b.z + cos(shot.yaw) * 1.44)
                }
                if (!shot.active) continue
                disc.visible = true
                disc.scale.setScalar(winding ? .72 + .28 * tight : 1)
                if (winding) {
                    aim(origin, x, z, t, tight, calm)
                    disc.position.copy(origin)
                } else {
                    const y = away ? .19 : 1.32 + .68 * (g.peek || 0)
                    const offset = away ? 0 : (i - 1) * .55 * f ** 4
                    path(disc.position, origin, x, y, z, f)
                    disc.position.x += offset
                    // The middle disc banks a little higher so the three overlap only at impact.
                    const bank = i === 1 ? .43 : -.09
                    disc.position.y += bank * sin(PI * f)
                    trail.visible = f > .01 && !calm
                    const back = max(0, f - .23)
                    path(start, origin, x, y, z, back)
                    start.y += bank * sin(PI * back)
                    trail.position.copy(disc.position)
                    dir.subVectors(disc.position, start)
                    trail.scale.y = dir.length()
                    trail.quaternion.setFromUnitVectors(up, dir.normalize())
                }
                disc.rotation.set(.24, calm ? 0 : f * 17, (i - 1) * .19, 'ZXY')
            } else if (shot.fired > 0 ? !shot.active : b.dead > v.landed) {
                continue
            } else if (hit.visible && age < .16) {
                // Brief hit stop at the jacket. The silhouette masks the centres,
                // leaving the outside rims and the burst visible past the shoulders.
                disc.visible = true
                disc.position.set(g.x + (i - 1) * .55, 1.32 + .68 * (g.peek || 0), g.z + .26)
                disc.scale.setScalar(1 - smooth(age, .085, .16))
                disc.rotation.set(.24, 0, (i - 1) * .19)
            } else if (miss.visible && age < .76) {
                const u = min(1, age / .34), side = i === 0 ? -1 : i === 2 ? 1 : 0
                const d = calm ? .29 : 1 - (1 - age / .76) ** 2
                const bounce = calm ? 0 : 4 * u * (1 - u)
                disc.visible = true
                disc.position.set(x + side * (2.45 * d + .09),
                    .18 + (side ? .85 * bounce : 1.23 * bounce + .07 * (1 - u)),
                    z + d * (side ? .75 : 1.76))
                disc.rotation.set(.53 * bounce, calm ? 0 : age * 19, bounce * side * .79, 'ZXY')
                disc.scale.setScalar(1 - smooth(age, .58, .76))
            }
        }
        dashes.visible = tips.visible = dashes.count > 0
        if (dashes.visible) dashes.instanceMatrix.needsUpdate = tips.instanceMatrix.needsUpdate = true
        return target.visible ? pose : null
    }

    return {update}
}
