export function makeWatch({T, s, mesh, group}) {
    const gold = 0xff9d1f, red = 0xff3315
    const laneRoot = group(s)

    // White alpha masks keep the edges feathered even on the sunlit cream lane.
    function mask(draw) {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 256
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = ctx.strokeStyle = '#fff'
        draw(ctx)
        const map = new T.CanvasTexture(canvas)
        map.anisotropy = 4
        return map
    }

    // The lane the robots watch carries a painted eye. Its pupil follows the player.
    const lens = mask(ctx => {
        ctx.beginPath()
        ctx.moveTo(14, 128)
        ctx.quadraticCurveTo(128, -34, 242, 128)
        ctx.quadraticCurveTo(128, 290, 14, 128)
        ctx.closePath()
        ctx.lineWidth = 24
        ctx.lineJoin = 'round'
        ctx.stroke()
    })
    const white = mask(ctx => {
        ctx.beginPath()
        ctx.moveTo(14, 128)
        ctx.quadraticCurveTo(128, -34, 242, 128)
        ctx.quadraticCurveTo(128, 290, 14, 128)
        ctx.fill()
    })
    const iris = mask(ctx => {
        ctx.beginPath()
        ctx.arc(128, 128, 118, 0, 7)
        ctx.fill()
        ctx.globalCompositeOperation = 'destination-out'
        ctx.beginPath()
        ctx.arc(160, 92, 30, 0, 7)
        ctx.fill()
    })
    const stripe = mask(ctx => {
        const g = ctx.createLinearGradient(0, 0, 256, 0)
        for (const [p, a] of [[0, 0], [.34, .24], [.42, 1], [.58, 1], [.66, .24], [1, 0]])
            g.addColorStop(p, 'rgba(255,255,255,' + a + ')')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, 256, 256)
    })

    function layer(parent, geometry, map, order) {
        const m = mesh(parent, geometry, gold, 0, .012, 0, false)
        Object.assign(m.material, {map, transparent: true, depthWrite: false, side: T.DoubleSide})
        m.material.forceSinglePass = true
        m.renderOrder = order
        return m
    }

    function floor(w, d, map, order) {
        const m = layer(laneRoot, new T.PlaneGeometry(w, d), map, order)
        m.rotation.x = -Math.PI / 2
        m.position.z = -1.75
        return m
    }

    const wash = floor(6.15, 19, null, -5)
    const edges = [floor(.95, 19, stripe, -4), floor(.95, 19, stripe, -4)]
    // They run on past the front of the picture, so the red never stops at the eye.
    for (const m of [wash, ...edges]) m.position.z = .5
    edges[0].position.x = -3.08
    edges[1].position.x = 3.08
    // A white eye with a dark rim. Its iris grows and reddens as they learn. Gold is kept for rewards.
    const ball = floor(4.6, 2.5, white, -4), ring = floor(1.44, 1.44, iris, -3)
    const eye = floor(4.6, 2.5, lens, -2), pupil = floor(.62, .62, iris, -2)
    ball.material.color.setHex(0xfff5db)
    eye.material.color.setHex(0x122741)
    pupil.material.color.setHex(0x122741)
    // What it costs to be caught here, painted across the eye itself: a dark keyline under a cream number.
    const digits = fill => ctx => {
        ctx.setTransform(1, 0, 0, 1.7, 0, 0)
        ctx.clearRect(0, 0, 256, 256)
        ctx.font = '400 104px Lilita, Court, sans-serif'
        ctx.textAlign = 'center'
        ctx.lineJoin = 'round'
        ctx.lineWidth = 20
        // The font's own minus is too thin to survive the keyline at a distance.
        if (fill) {
            ctx.fillText('100', 150, 110, 172)
            ctx.fillRect(14, 62, 38, 25)
        } else {
            ctx.strokeText('100', 150, 110, 172)
            ctx.strokeRect(14, 62, 38, 25)
        }
    }
    const price = [false, true].map((fill, i) => floor(3, 1.55, mask(digits(fill)), i / 2 - 1.8))
    /** Painted again once the font has loaded. */
    const refresh = () => price.forEach((m, i) => {
        const {map} = m.material
        digits(i > 0)(map.image.getContext('2d'))
        map.needsUpdate = true
    })
    price[0].material.color.setHex(0x122741)
    price[1].material.color.setHex(0xfff5db)
    const parts = [ball, ring, eye, pupil]
    for (const m of parts) m.position.z = 4.95

    // A tapered sheet with a horizontal cross-section at each height. All rays
    // end flush with the court, regardless of the robot's approach angle.
    const fan = new T.PlaneGeometry(1, 1, 1, 12)
    const pos = fan.attributes.position
    for (let i = 0; i < pos.count; i++) {
        const v = .5 - pos.getY(i)
        pos.setXYZ(i, (i % 2 ? 1 : -1) * (.19 + 1.27 * v), 1 - v, v)
    }
    const beams = Array.from({length: 4}, () => {
        const m = layer(s, fan, stripe, -1)
        m.matrixAutoUpdate = false
        m.frustumCulled = false
        return m
    })
    const shard = new T.OctahedronGeometry(.21)
    const chips = Array.from({length: 42}, (_, i) =>
        mesh(laneRoot, shard, i % 4 ? gold : 0xfff5db, 0, 0, 0, false))

    let last = -Infinity, from = 0, to = 0, start = 0

    function update(t, dt, {lane, look = 0, sure = 0, locked = false, volley = false, free = false, fooled = 0, charged = -1, bots}) {
        const dest = (lane - 1) * 6.6
        if (volley || t < last || last === -Infinity || t === 0) {
            from = to = dest
            start = t
        } else if (dest !== to) {
            from = laneRoot.position.x
            to = dest
            start = t
        }
        last = t
        const x = laneRoot.position.x = from + (to - from) * T.MathUtils.smoothstep(t - start, 0, locked ? .16 : .5)
        const power = locked || fooled > 0 ? 1 : sure
        const fade = 1 - T.MathUtils.smoothstep(fooled, 0, .26)
        const color = fooled > 0 ? gold : red
        // Until they are certain, only the eye shows. The red lane and the beams mean: they are aiming here.
        const aim = locked || volley || fooled > 0
        wash.material.color.setHex(color)
        wash.material.opacity = power * fade * (locked ? .46 : aim ? .13 : 0)
        for (let i = 0; i < 2; i++) {
            edges[i].material.color.setHex(color)
            edges[i].material.opacity = power * fade * (locked ? 1 : aim ? .66 : 0)
        }
        // It opens as they grow sure, and blinks now and then.
        const blink = 1 - Math.max(0, 1 - Math.abs(t % 3.1 - .12) * 14) * .6
        const open = Math.max(.08, T.MathUtils.smoothstep(power, 0, .7) * blink)
        const seen = fade * T.MathUtils.smoothstep(power, .15, .35), grow = .5 + .5 * power
        // On the outer lanes it sits a little inward, so the screen edge never cuts it.
        const inward = -.14 * x, glance = Math.max(-.55, Math.min(.55, (look - x) * .16))
        for (const m of parts) {
            m.material.opacity = seen
            m.position.x = inward + (m === ring || m === pupil ? glance : 0)
        }
        ball.scale.y = eye.scale.y = open
        ring.scale.set(grow, grow * open, 1)
        pupil.scale.y = open
        // The price shows whenever they are aiming here, and jumps when it is charged.
        const jump = charged >= 0 && charged < .7 ? Math.sin(charged / .7 * Math.PI) : 0
        const priced = (locked || volley) && !fooled && !free
        for (const m of price) {
            m.visible = priced
            m.material.opacity = power * fade
            m.position.set(inward, .03 + jump * .6, 4.95 - jump * .5)
            m.scale.setScalar(1 + jump * .45)
        }
        pupil.visible = !priced
        // Bloodshot while they aim: the cream number, minus sign included, stands out on red from across the hall.
        ball.material.color.setHex(priced ? red : 0xfff5db)
        ring.material.color.setHex(priced ? 0x9c1c10 : red)
        if (priced) {
            // Wide open and looking straight at you, so the number stays inside the eye.
            ring.scale.set(1.25, 1.25 * open, 1)
            ring.position.x = inward
        }
        // The beams sweep the lane. There is no circle on the floor for it: circles are places to stand.
        const tx = .72 * Math.sin(t * 1.7), tz = .2 + 2.9 * Math.sin(t * 1.28)
        for (let i = 0; i < beams.length; i++) {
            const b = bots[i], m = beams[i]
            m.visible = !!b?.up && aim && power > 0 && fooled < 1
            if (!m.visible) continue
            const a = i * 1.571 + fooled * (i % 2 ? -9 : 9)
            const scatter = T.MathUtils.smoothstep(fooled, 0, .22)
            const dx = x + tx - b.x + scatter * (8 * Math.sin(a) - x)
            const dz = tz - b.z + scatter * 4.8 * Math.cos(a)
            const len = Math.max(.001, Math.sqrt(dx * dx + dz * dz))
            m.matrix.set(dz / len, 0, dx, b.x, 0, 1.88, 0, .02, -dx / len, 0, dz, b.z, 0, 0, 0, 1)
            m.matrixWorldNeedsUpdate = true
            m.material.color.setHex(color)
            m.material.opacity = (.12 + .34 * power) * (1 - fooled * fooled)
        }
        for (let i = 0; i < chips.length; i++) {
            const m = chips[i]
            m.visible = fooled > 0 && fooled < .79
            if (!m.visible) continue
            const f = fooled / .79, j = i % 6 - 2.5
            m.position.set(j * (.86 + f * 1.16), .09 + f * (1 - f) * (4 + i % 5),
                3.98 - Math.floor(i / 6) * 2.07 + Math.abs(j) * .39 + f * 2 * Math.sin(i * 37))
            m.rotation.set(i + f * 7, f * 9, i * 2.4)
            m.scale.set(1 - f, (1 - f) * 2.3, 1 - f)
        }
    }

    return {update, refresh}
}
