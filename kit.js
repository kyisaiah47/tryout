import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export function kit({T, mesh, group}) {
    // Small accessories need only a single bevel segment at booth distance.
    const soft = (p, x, y, z, w, h, d, c, r = .12) => mesh(p, new RoundedBoxGeometry(w, h, d, 1, r), c, x, y, z)
    const box = (p, x, y, z, w, h, d, c) => mesh(p, new T.BoxGeometry(w, h, d), c, x, y, z)

    function oval(p, x, y, z, w, h, d, c) {
        const m = mesh(p, new T.SphereGeometry(1, 10, 7), c, x, y, z)
        m.scale.set(w, h, d)
        return m
    }

    const navy = 0x122741, cream = 0xfff5db
    const red = 0xff472f, blue = 0x4288ff, amber = 0xff8524, purple = 0x944ae0

    // Curve a rounded pad around the wearer, keeping the rim parallel to its face.
    function pad(parent, y, z, w, h, d, color, radius, bend) {
        const part = soft(parent, 0, y, z, w, h, d, color, radius)
        const geo = part.geometry, {position, normal} = geo.attributes
        for (let i = 0; i < position.count; i++) {
            const x = position.getX(i), slope = 2 * bend * x
            position.setZ(i, position.getZ(i) - bend * x * x)
            normal.setX(i, normal.getX(i) + slope * normal.getZ(i))
        }
        geo.normalizeNormals()
        return part
    }

    function dress(robot) {
        const original = robot.children.slice()
        const base = group(robot), body = group(base), head = group(body)
        // Keep main's indexed animation slots intact. Only shell colour is shared.
        for (let i = 0; i < 13; i++) {
            const part = original[i]
            if (i === 4 || i === 5 || i === 8 || i === 9) {
                part.visible = false
                continue
            }
            const slot = new T.Group()
            slot.material = part.material
            robot.remove(part)
            robot.add(slot)
            robot.children.splice(i, 0, robot.children.pop())
            const parent = i < 11 ? head : body
            parent.add(part)
        }
        const racer = group(body), shield = group(body)
        const scout = group(head), captain = group(head)
        const bumper = group(racer)
        pad(bumper, 0, 0, 2.86, .52, .6, navy, .23, .27)
        pad(bumper, .05, .13, 2.95, .41, .51, red, .19, .27)
        pad(bumper, .08, .39, 1.15, .13, .07, cream, .035, .27)
        const fins = group(racer)
        for (const j of [-1, 1]) {
            const fin = group(fins)
            fin.position.set(j * 1.08, 1.42, -.39)
            fin.rotation.z = -j * .91
            soft(fin, 0, .26, 0, .39, 1.45, .58, red, .18)
            box(fin, 0, .68, 0, .4, .14, .59, cream)
            box(fin, 0, -.24, 0, .46, .46, .65, navy)
        }

        pad(shield, 0, 0, 3.05, 1.96, .36, navy, .18, .24)
        pad(shield, .02, .11, 2.95, 1.86, .35, cream, .17, .24)
        pad(shield, .02, .2, 2.69, 1.58, .34, blue, .17, .24)
        oval(shield, 0, 0, .33, .47, .47, .15, navy)
        oval(shield, 0, 0, .4, .34, .34, .14, cream)
        for (const j of [-1, 1])
            box(shield, j * .83, 0, -.28, .24, .66, .44, navy)

        box(scout, 0, 2.54, -.2, .21, 1.05, .24, navy)
        box(scout, 0, 2.22, -.2, .53, .36, .52, amber)
        const dish = group(scout)
        dish.position.set(0, 3.18, -.2)
        oval(dish, 0, 0, 0, .63, .63, .39, amber)
        oval(dish, 0, 0, .13, .55, .55, .36, cream)
        oval(dish, 0, 0, .23, .47, .47, .33, navy)
        const lens = oval(dish, 0, 0, .43, .32, .32, .22, amber)
        lens.material.emissive.setHex(amber)
        const halo = mesh(dish, new T.TorusGeometry(.37, .045, 5, 24), amber, 0, 0, .54, false)
        halo.rotation.x = 0

        const plume = group(captain)
        box(captain, 0, 2.16, 0, .88, .28, .67, navy)
        for (const j of [-1, 1]) {
            soft(plume, j * .43, .41, -.13, .38, .92, .47, purple, .18).rotation.z = -j * .51
        }
        soft(plume, 0, .56, 0, .56, 1.31, .65, purple, .26)
        box(plume, 0, .45, .31, .14, .77, .08, cream)
        // One pleated sheet. The upper corners tuck into the shoulder caps.
        const cloth = new T.PlaneGeometry(2, 1, 16, 6)
        const positions = cloth.attributes.position
        for (let i = 0; i < positions.count; i++) {
            const u = positions.getX(i), v = .5 - positions.getY(i)
            const fold = Math.cos(3 * Math.PI * u)
            positions.setXYZ(i,
                u * (.91 + .39 * v - .08 * v ** 6),
                -v * (1.32 - .16 * u * u + .035 * fold),
                -.36 * (1 - u * u) - .32 * v + (.035 + .078 * v) * fold)
        }
        cloth.computeVertexNormals()
        const cape = mesh(captain, cloth, purple, 0, 1.72, -.28)
        cape.material.side = T.DoubleSide
        for (const j of [-1, 1])
            oval(captain, j * .89, 1.69, 0, .36, .24, .44, purple)

        const gold = 0xffc234, alert = 0xff3315
        const mint = new T.Color(0x4df5d5), hot = new T.Color(alert)
        // Keep the faces square to the booth, independent of the throwing arm's swing.
        const rack = group(base)
        const rim = new T.CylinderGeometry(.62, .62, .19, 24)
        const face = new T.CylinderGeometry(.51, .51, .1, 24)
        const arms = [], eyes = [], lamps = [], stars = []
        for (let i = 0; i < 2; i++) {
            const j = i * 2 - 1
            const paddle = group(rack)
            paddle.position.x = j * .65
            box(paddle, 0, -.62, -.06, .2, .64, .18, navy)
            box(paddle, 0, -.79, -.07, .39, .25, .27, cream)
            mesh(paddle, rim, navy, 0, 0, 0).rotation.x = Math.PI / 2
            const disk = mesh(paddle, face, gold, 0, 0, .1)
            disk.rotation.x = Math.PI / 2
            disk.material.emissive.setHex(0x8a5a00)

            const arm = group(body)
            arms.push(arm)
            soft(arm, 0, -.39, 0, .36, .91, .39, navy, .17)
            box(arm, 0, -.73, 0, .58, .24, .55, gold)
            soft(arm, 0, -1.04, 0, .74, .63, .68, cream, .22)
            soft(arm, -j * .32, -.97, .14, .28, .39, .39, cream)
            box(arm, 0, -1.07, .32, .47, .3, .09, navy)

            const eye = original[3 + i * 4]
            const cross = mesh(head, new T.BoxGeometry(.38, .09, .068), gold, j * .29, 1.57, .82, false)
            cross.rotation.z = Math.PI / 4
            mesh(cross, new T.BoxGeometry(.09, .38, .07), gold, 0, 0, 0, false)
            eyes.push({eye, cross})
        }
        const battery = group(base)
        soft(battery, 0, 0, 0, 1.78, .45, .28, navy, .13)
        for (let i = 0; i < 4; i++) {
            const lamp = box(battery, (i - 1.5) * .396, 0, .143, .32, .28, .1, gold)
            lamps.push(lamp.material)
        }
        const ball = group(arms[0])
        ball.position.y = -1.79
        mesh(ball, new T.SphereGeometry(.55, 16, 10), alert, 0, 0, 0, false)
        const shine = oval(ball, -.15, -.22, .44, .15, .09, .09, cream)
        shine.material.emissive.setHex(cream)
        for (let i = 0; i < 3; i++) {
            const glow = mesh(ball, new T.IcosahedronGeometry(.63 + i * .11, 1), alert, 0, 0, 0, false)
            Object.assign(glow.material, {transparent: true, opacity: .34 - .095 * i, depthWrite: false})
        }
        const arc = group(body)
        for (let i = 0; i < 2; i++) {
            const swipe = mesh(arc, new T.RingGeometry(i ? 1.58 : 1.39, 1.68, 26, 1, .19, 2.62),
                i ? cream : alert, 0, i * .015, 0, false)
            swipe.rotation.x = Math.PI / 2
            Object.assign(swipe.material, {side: T.DoubleSide, transparent: true, depthWrite: false})
        }
        const star = new T.Shape()
        for (let i = 0; i < 10; i++) {
            const a = i * Math.PI / 5, r = i % 2 ? .128 : .29
            star[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r)
        }
        const starGeo = new T.ShapeGeometry(star)
        for (let i = 0; i < 3; i++) {
            const m = mesh(base, starGeo, gold, 0, 0, 0, false)
            m.material.side = T.DoubleSide
            const rim = mesh(m, starGeo, navy, 0, 0, -.02, false)
            rim.scale.setScalar(1.23)
            stars.push(m)
        }

        function show(kind, {
            guarding = false, charge = 0, t = 0, hp = 4, gaze = 0,
            dizzy = 0, bat = 0, focus = 0, volley = false, recoil = 0, paddle = 0
        } = {}) {
            base.visible = hp > 0
            if (!base.visible) return
            const wide = shield.visible = kind === 'Shield'
            const thin = scout.visible = kind === 'Spotter'
            const proud = captain.visible = kind === 'Captain'
            const low = racer.visible = !(wide || thin || proud)
            const wind = T.MathUtils.smoothstep(charge, 0, .72)
            const snap = T.MathUtils.smoothstep(charge, .85, 1)
            const swing = Math.sin(Math.PI * bat)
            const wobble = dizzy * Math.sin(t * 17)
            const yaw = T.MathUtils.clamp(gaze, -.873, .873)
            base.scale.set(low ? 1.03 : wide ? 1.16 : thin ? .78 : 1.08,
                low ? .84 : wide ? .91 : thin ? 1.14 : 1, 1)
            base.position.y = thin ? .17 : proud ? .11 : low ? -.05 : 0
            body.rotation.set((low ? .29 : proud ? -.09 : .02) - .39 * wind + .77 * snap,
                yaw * .23 + .21 * wind - .55 * snap, .26 * wobble - .14 * wind + .25 * snap)
            head.rotation.set(low ? -.22 : 0, yaw * .77 + .34 * wobble, -.11 * wobble)
            head.position.y = proud ? .12 : 0
            bumper.position.set(0, .91, .87)
            fins.rotation.x = -.31 + .03 * Math.sin(6 * t)
            shield.position.set(guarding ? 0 : 1.31, guarding ? .8 : 1.17, guarding ? 1.26 : .35)
            shield.rotation.set(-.1, guarding ? 0 : 1.13, guarding ? 0 : -.13)
            shield.scale.set(guarding ? 1 : .79, guarding ? .48 : .84, .9)
            dish.rotation.y = .44 * Math.sin(2.6 * t) * (1 - focus)
            lens.material.emissiveIntensity = .1 + 2 * charge
            halo.visible = charge > .2
            plume.position.y = 2.15 + .09 * charge * Math.sin(19 * t)
            plume.rotation.x = -.19 + .2 * charge
            cape.rotation.x = .09 + .06 * Math.sin(4 * t)
            cape.scale.x = 1.38

            rack.visible = paddle > 0
            if (rack.visible) {
                // Counter the shell's stretch so even the narrow scout carries round paddles.
                const size = thin ? .95 : wide ? 1.35 : proud ? 1.1 : 1.2
                rack.scale.set(size / base.scale.x, size / base.scale.y, 1)
                rack.position.set(0, -.45 + 1.72 * paddle, wide || low ? 2.15 : 1.45)
                rack.rotation.x = (1 - paddle) * 1.09
            }
            battery.visible = hp < 9
            battery.position.set(0, low ? .69 : .68, wide && guarding ? 1.87 : low ? 1.54 : .91)
            battery.rotation.x = -.19
            for (let i = 0; i < 4; i++) {
                lamps[i].color.setHex(i < hp ? gold : 0x354960)
                lamps[i].emissive.setHex(i < hp ? 0xff9100 : 0)
            }
            for (let i = 0; i < 2; i++) {
                const j = i * 2 - 1, {eye, cross} = eyes[i]
                cross.visible = dizzy > 0
                eye.visible = !cross.visible
                eye.scale.set(charge ? 2.27 : 1.22 + .48 * focus, charge ? .44 : 1.08, 1)
                eye.rotation.z = j * (charge ? .36 : -.14)
                const mat = eye.material
                mat.color.copy(mint).lerp(hot, charge ? 1 : focus)
                mat.emissive.copy(mat.color)
                mat.emissiveIntensity = charge ? 1.5 : .35 + focus
                const arm = arms[i]
                arm.position.set(j * (wide ? 1.04 : .9), proud ? 1.74 : 1.53, .04)
                arm.rotation.set(low ? .31 : wide ? -.67 : proud ? -.94 : -.2, 0,
                    j * (low ? .83 : wide ? .49 : proud ? .71 : .24), 'YXZ')
            }
            const hand = arms[0]
            if (charge) {
                hand.rotation.set(-3.15 * wind + 1.95 * snap, 0, -.55 + .38 * wind + .23 * snap, 'YXZ')
                hand.scale.setScalar(1 + .22 * wind)
            } else {
                hand.scale.set(1, 1 + .67 * swing, 1)
                if (bat) hand.rotation.set(-1.55, -1.12 + 2.47 * T.MathUtils.smoothstep(bat, .08, .74), 0, 'YXZ')
            }
            if (volley) {
                // Both hands brace the disc at chest height. Pitch the shell
                // back as it charges and punch forward on release.
                body.rotation.set(-.25 * wind + .32 * snap - .3 * recoil, 0, 0)
                head.rotation.x = .12 * wind - .21 * snap
                hand.scale.setScalar(1)
                arms[0].rotation.set(-.81 - .31 * snap, .08, -.05, 'YXZ')
                arms[1].rotation.set(-.81 - .31 * snap, -.08, .05, 'YXZ')
            }
            ball.visible = charge > 0 && !volley
            ball.scale.setScalar(.36 + .86 * charge)
            ball.position.y = -1.34 - .52 * ball.scale.x
            arc.visible = bat > 0
            arc.position.set(-.9, 1.54, .12)
            arc.rotation.set(.37, -.52 + bat * 1.04, -.18)
            arc.children[0].material.opacity = arc.children[1].material.opacity = swing
            for (let i = 0; i < 3; i++) {
                const a = t * 6 + i * 2.0944
                const m = stars[i]
                m.visible = dizzy > 0
                m.position.set(1.31 * Math.sin(a), (thin || proud ? 3.22 : 2.69) + .23 * Math.sin(a * 2), 1.06 * Math.cos(a))
                m.rotation.z = -.67 * a
            }
        }

        show('Rusher')
        return {show}
    }

    return {dress}
}
