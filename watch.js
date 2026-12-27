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
    const pool = mask(ctx => {
        const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
        for (const [p, a] of [[0, .85], [.58, .25], [.65, 1], [.72, .22], [1, 0]])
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

    const wash = floor(6.15, 14.5, null, -5)
    const edges = [floor(.95, 14.5, stripe, -4), floor(.95, 14.5, stripe, -4)]
    edges[0].position.x = -3.08
    edges[1].position.x = 3.08
    // A dark rim keeps the eye readable on the orange lane.
    const rim = floor(4.86, 2.76, lens, -4)
    rim.material.color.setHex(0x122741)
    const eye = floor(4.6, 2.5, lens, -3), pupil = floor(1.35, 1.35, iris, -3)
    rim.position.z = eye.position.z = pupil.position.z = 4.95
    const target = floor(3.36, 3.36, pool, -2)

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

    function update(t, dt, {lane, look = 0, sure = 0, locked = false, fooled = 0, bots}) {
        const dest = (lane - 1) * 6.6
        if (t < last || last === -Infinity || t === 0) {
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
        const color = locked && !fooled ? red : gold
        wash.material.color.setHex(color)
        wash.material.opacity = power * fade * (locked ? .21 : .11)
        for (let i = 0; i < 2; i++) {
            edges[i].material.color.setHex(color)
            edges[i].material.opacity = power * fade * (locked ? 1 : .66)
        }
        // It opens as they grow sure, and blinks now and then.
        const blink = 1 - Math.max(0, 1 - Math.abs(t % 3.1 - .12) * 14) * .6
        const open = Math.max(.08, T.MathUtils.smoothstep(power, 0, .7) * blink)
        for (const m of [eye, pupil]) {
            m.material.color.setHex(color)
            m.material.opacity = fade * (locked ? 1 : .9) * T.MathUtils.smoothstep(power, .25, .45)
        }
        // On the outer lanes it sits a little inward, so the screen edge never cuts it.
        const inward = -.14 * x
        rim.material.opacity = eye.material.opacity * .45
        rim.scale.y = eye.scale.y = open
        rim.position.x = eye.position.x = inward
        pupil.scale.y = Math.min(1, open * 1.2)
        pupil.position.x = inward + Math.max(-.85, Math.min(.85, (look - x) * .16))
        const tx = target.position.x = .72 * Math.sin(t * 1.7)
        const tz = target.position.z = .2 + 2.9 * Math.sin(t * 1.28)
        target.material.color.setHex(color)
        target.material.opacity = power * fade
        for (let i = 0; i < beams.length; i++) {
            const b = bots[i], m = beams[i]
            m.visible = !!b?.up && power > 0 && fooled < 1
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

    return {update}
}
