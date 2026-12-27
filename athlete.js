const {sin, cos, PI, max, exp} = Math
const mix = (a, b, u) => a + (b - a) * u
const smooth = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u)

export function makeAthlete({T, s, mesh, group}) {
    const root = group(s), frame = group(root), jacket = group(frame), helmet = group(frame)
    frame.scale.setScalar(1.18)
    const milk = 0xfff8e7, coral = 0xff392f, cherry = 0xc82039, gold = 0xffbd0a
    const pearl = new T.MeshBasicMaterial({color: 0x18264a, side: T.BackSide})
    const ball = new T.SphereGeometry(1, 10, 6)

    function puff(parent, x, y, z, w, h, d, color, rim = false, geo = ball) {
        const part = mesh(parent, geo, color, x, y, z)
        part.scale.set(w, h, d)
        if (rim) {
            const edge = new T.Mesh(geo, pearl)
            edge.scale.set(1 + .034 / w, 1 + .034 / h, 1 + .034 / d)
            part.add(edge)
        }
        return part
    }

    puff(jacket, 0, .4, 0, .51, .77, .36, milk, true, new T.CylinderGeometry(1, .51, 1, 14))
    puff(jacket, 0, .69, 0, .646, .287, .37, milk, true, new T.SphereGeometry(1, 14, 8))
    puff(jacket, 0, .035, 0, .36, .215, .286, cherry)
    puff(jacket, 0, .165, 0, .349, .091, .261, gold)
    puff(jacket, 0, .94, 0, .511, .175, .437, coral, true, new T.SphereGeometry(1, 16, 8))
    puff(jacket, -.21, .94, .363, .204, .145, .14, cherry)
    puff(helmet, 0, 0, 0, .552, .503, .53, milk, true, new T.SphereGeometry(1, 22, 14))
    // Wrap one racing stripe over the crown, with a smoked shield at the front.
    puff(helmet, 0, 0, 0, .51, .56, .537, coral, false,
        new T.SphereGeometry(1, 24, 3, 0, 2 * PI, PI / 2 - .253, .506)).rotation.z = PI / 2
    puff(helmet, 0, -.045, -.255, .514, .293, .355, 0x41314a, false, new T.SphereGeometry(1, 16, 9))
    puff(helmet, 0, .086, -.57, .344, .031, .049, 0xffda72)
    const sides = []
    for (let j = -1; j <= 1; j += 2) {
        puff(helmet, .51 * j, -.067, 0, .102, .202, .217, coral, true)
        puff(helmet, .589 * j, -.065, 0, .045, .121, .134, gold)
        const shoe = group(frame), hand = group(frame)
        puff(shoe, 0, .136, -.084, .238, .102, .384, coral, true)
        puff(shoe, 0, .198, -.103, .229, .164, .362, milk, true)
        puff(shoe, 0, .217, .18, .16, .099, .078, gold)
        puff(hand, 0, 0, 0, .152, .157, .158, coral, true)
        const thigh = puff(frame, 0, 0, 0, .18, .35, .18, coral, true)
        const shin = puff(frame, 0, 0, 0, .146, .35, .146, milk, true)
        const sleeve = puff(frame, 0, 0, 0, .19, .32, .19, milk, true)
        const cuff = puff(frame, 0, 0, 0, .153, .29, .153, gold, true)
        sides.push({shoe, hand, thigh, shin, sleeve, cuff})
    }
    const disc = group(sides[1].hand)
    disc.position.set(.225, .052, -.139)
    mesh(disc, new T.CylinderGeometry(.35, .373, .072, 24), 0xffaa00, 0, 0, 0, false)
    mesh(disc, new T.TorusGeometry(.36, .039, 6, 28), 0xfffb98, 0, 0, 0, false).rotation.x = PI / 2
    mesh(disc, new T.CylinderGeometry(.219, .22, .012, 20), 0xffdc3a, 0, .038, 0, false)

    // Each strip has a folded spine and a delayed travelling wave.
    const tails = [], steps = 18
    for (let k = 0; k < 2; k++) {
        const geo = new T.BufferGeometry(), ids = []
        const pos = new T.BufferAttribute(new Float32Array(9 * (steps + 1)), 3)
        geo.setAttribute('position', pos.setUsage(T.DynamicDrawUsage))
        for (let i = 0; i < steps * 3; i += 3)
            for (let a = i; a < i + 2; a++) ids.push(a, a + 3, a + 1, a + 1, a + 3, a + 4)
        geo.setIndex(ids)
        const tint = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
        for (let i = 0; i < pos.count; i++) {
            const shade = i % 3 === 0 ? .62 : 1
            tint.setXYZ(i, shade, shade, shade)
        }
        geo.setAttribute('color', tint)
        const cloth = mesh(frame, geo, k ? 0xf72440 : 0xff4932, 0, 0, 0, false)
        cloth.material.vertexColors = true
        cloth.material.side = T.DoubleSide
        cloth.frustumCulled = false
        tails.push(pos)
    }
    const up = new T.Vector3(0, 1, 0), dir = new T.Vector3()
    const hip = new T.Vector3(), knee = hip.clone(), foot = hip.clone()
    const shoulder = hip.clone(), elbow = hip.clone(), knot = hip.clone()

    function span(obj, a, b) {
        dir.subVectors(b, a)
        obj.position.lerpVectors(a, b, .5)
        obj.scale.y = dir.length() * .5 + .104
        obj.quaternion.setFromUnitVectors(up, dir.normalize())
    }

    function onJacket(v, x, y, z) {
        return v.set(x, y * jacket.scale.y, z).applyQuaternion(jacket.quaternion).add(jacket.position)
    }

    let first = true, run = 0, slide = 0, rise = 0, lean = 0, yaw = 0, win = 0, slump = 0, trail = 0, spin = 0

    function pose({t, dt, pack, peek = 0, moving, sliding, dx = 0, dz = -1, throwAge = 99, hurtAge = 99, won, lost}) {
        const a = first ? 1 : 1 - exp(-22 * dt)
        const wind = smooth(throwAge / .055) * (1 - smooth((throwAge - .055) / .095))
        const whip = smooth((throwAge - .055) / .105) * (1 - smooth((throwAge - .21) / .29))
        const hit = smooth(hurtAge / .11) * (1 - smooth((hurtAge - .15) / .85))
        const active = !won && !lost
        run = mix(run, active && moving && !sliding ? 1 : 0, a)
        slide = mix(slide, active && sliding ? 1 : 0, a)
        win = mix(win, won ? 1 : 0, a)
        slump = mix(slump, lost ? 1 : 0, a)
        rise = mix(rise, !active || moving || sliding || throwAge < .42 || hurtAge < .65 ? 1 : smooth(peek / .8), a)
        lean = mix(lean, active && !moving && !sliding ? smooth((peek - .8) * 5) : 0, a)
        const target = active && (moving || sliding) && (dx || dz) ? Math.atan2(-dx, -dz) : 0
        yaw += Math.atan2(sin(target - yaw), cos(target - yaw)) * a
        const duck = 1 - rise, sway = sin(t * 3.6), breath = sin(6 * t + .5)
        const stride = sin(t * 18), lift = max(0, sin(t * 7)) * win
        const turn = won ? 2 * PI * smooth((t * 7 % (2 * PI)) / PI) : 0
        const delta = turn - spin
        spin += Math.atan2(sin(delta), cos(delta)) * (first ? 1 : 1 - exp(-48 * dt))
        frame.rotation.y = yaw + spin
        frame.position.y = .58 * lift
        const reach = lean * (1 - wind) * (1 - whip)
        // Sink into a staggered stance and reach the chin ahead of the collar.
        jacket.scale.y = 1 - .14 * duck
        const pitch = -.105 - .455 * duck - .56 * run + 1.06 * slide + .62 * hit - .54 * slump - .18 * whip
        jacket.position.set(.063 * sway - .034 * sway * duck - .04 * duck + .31 * reach - .19 * whip - .14 * hit,
            1.092 + (.034 - .018 * duck) * breath - .548 * duck - .795 * slide - .17 * slump - .11 * hit + run * (.095 * stride * stride - .08),
            .66 + .215 * duck + .24 * slide + .26 * hit + .36 * slump - .37 * run)
        jacket.rotation.set(pitch, .13 + .085 * sway - .57 * reach - .99 * wind + 1.32 * whip - .31 * run * stride,
            -.055 * sway - .56 * reach + .21 * hit + .28 * slide, 'ZXY')
        helmet.scale.setScalar(1 - .33 * duck)
        onJacket(helmet.position, 0, 1.445 - .275 * duck, -.272 * duck)
        helmet.position.y += .025 * breath * rise
        helmet.rotation.set(.065 + .32 * pitch - .51 * slump, .27 * sin(2.3 * t) + .19 * lean + .24 * whip,
            -.13 - .097 * sway - .165 * lean + .28 * hit)
        disc.visible = throwAge < 0 || throwAge >= .25
        disc.rotation.set(-.28 + .34 * run, 0, -.34 - .61 * run)
        for (let i = 0; i < 2; i++) {
            const j = i * 2 - 1, side = sides[i], swing = j * stride * run
            onJacket(hip, .208 * j, 0, 0)
            const climb = run * max(0, j * cos(18 * t))
            foot.set(j * (.39 + .09 * duck - .16 * run) + .48 * whip * i,
                .205 + .51 * climb + .21 * lift * i + .17 * hit * i + .71 * whip * i,
                .8 + .135 * j + (.135 * j + .27) * duck + 1.18 * whip * i + .83 * swing - slide * (i ? .69 : 1.02) + .54 * hit * i - .37 * run)
            side.shoe.position.set(foot.x, foot.y - .205, foot.z)
            side.shoe.scale.y = 1 - .13 * duck
            side.shoe.rotation.y = -j * (.22 + .18 * duck) * (1 - run)
            knee.lerpVectors(hip, foot, .5)
            const bend = Math.sqrt(max(.006, .273 - .25 * hip.distanceToSquared(foot)))
            // The lead knee tracks over the toe, the rear ankle stays behind its knee.
            knee.x = mix(knee.x + j * bend * .32, i ? .574 : -.65 - .018 * breath, duck)
            knee.z = mix(knee.z - bend * .92 * (1 - slide), i ? .89 : .49 + .022 * breath, duck)
            knee.y += (i ? .042 : .146) * duck + .29 * climb + .35 * slide * i + .11 * slide
            span(side.thigh, hip, knee)
            span(side.shin, knee, foot)
            onJacket(shoulder, .526 * j, .727, 0)
            elbow.copy(shoulder)
            elbow.x += j * (.228 + .225 * win + .26 * hit - .164 * slump)
            elbow.y += -.39 + .31 * slide + .745 * win + .28 * whip
            elbow.z += .148 - .51 * swing + .22 * slide - .36 * whip * j
            elbow.x = mix(elbow.x, shoulder.x + j * (i ? .482 : .389), duck)
            elbow.y = mix(elbow.y, shoulder.y - (i ? .278 : .118), duck)
            elbow.z = mix(elbow.z, shoulder.z + (i ? .293 : .15), duck)
            if (i) {
                elbow.x = mix(mix(elbow.x, .89, wind), -.41, whip)
                elbow.z = mix(mix(elbow.z, 1.35, wind), -.18, whip)
            }
            const palm = side.hand.position
            palm.copy(elbow)
            palm.x += j * (-.053 + .176 * win + .12 * slide) - .53 * whip * i
            palm.y += -.235 + .268 * i + .078 * breath + .22 * run + .54 * win - .21 * slump + .22 * whip + .16 * hit
            palm.z += -.375 - .236 * swing + .38 * slide + .35 * slump + .44 * whip * (1 - i)
            if (i) {
                palm.x = mix(mix(palm.x, 1.22, wind), -1.13, whip)
                palm.z = mix(mix(palm.z, 1.61, wind), -.08, whip)
                palm.y += .42 * wind
            }
            palm.x = mix(palm.x, i ? elbow.x + .196 + .036 * sway : knee.x, duck)
            palm.y = mix(max(.205, palm.y), i ? elbow.y + .437 + .032 * breath : knee.y + .245, duck)
            palm.z = mix(palm.z, i ? elbow.z + .25 : knee.z - .015, duck)
            // Swing the wrist around the elbow as the forearm changes direction.
            if (i) palm.x += .94 * duck * rise
            span(side.sleeve, shoulder, elbow)
            span(side.cuff, elbow, palm)
        }

        onJacket(knot, -.21, .94, .363)
        trail = mix(trail, run + slide, first ? 1 : 1 - exp(-8 * dt))
        for (let k = 0; k < 2; k++) {
            const pos = tails[k]
            for (let i = 0; i <= steps; i++) {
                const u = i / steps, phase = 7 * t - 6 * u + k, delay = throwAge - .17 * u
                const snap = smooth(delay / .085) * (1 - smooth((delay - .1) / .29))
                const sweep = duck * (1 - u)
                // When wearing a pack, the scarf streams around the left shoulder.
                const tuck = pack ? .58 * smooth(u / .32) * (1 - run) : 0
                const x = knot.x - tuck + u * (-1.54 - (.22 + .36 * k) * duck - .69 * sweep + .85 * k + 1.23 * trail + .29 * sin(phase * .61) + 1.49 * snap)
                const y = knot.y + u * (-.86 - .34 * k + (.55 + .17 * k) * duck + .34 * sweep + .66 * trail + .48 * slide + .21 * sin(phase) + .56 * snap + .46 * slump)
                const z = knot.z + u * (1.86 - .31 * k - .99 * duck + .68 * trail + .12 * cos(phase))
                const w = (.176 - .043 * k) * (1 - .59 * u) * (1 - smooth((u - .87) / .13))
                const fold = .62 + .39 * sin(phase + .8)
                for (let n = -1; n <= 1; n++) pos.setXYZ(3 * i + 1 + n, x + n * w,
                    max(.055, y + n * w * fold + (1 - n * n) * w * .34), z + n * w * .44)
            }
            pos.needsUpdate = true
        }
        first = false
    }

    return {root, pose, jacket}
}
