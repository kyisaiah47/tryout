import * as T from 'three'

export function makeCore({s, group, mesh, soft, x, z}) {
    const ink = 0x122741, cream = 0xfff5db, gold = 0xffc234
    const root = group(s), head = group(root)
    root.position.set(x, 0, z)
    const drum = (parent, y, r, h, color, top = r) =>
        mesh(parent, new T.CylinderGeometry(top, r, h, 32), color, 0, y, 0)

    // Keep the pedestal behind the rounded nose of the adjacent cover.
    const foot = group(root)
    foot.position.z = -.48
    foot.scale.z = .46
    drum(foot, .1, 1.32, .2, ink, 1.26)
    drum(foot, .26, 1.26, .12, cream, 1.14)
    drum(foot, .36, 1.08, .08, gold)
    drum(foot, 1, 1.07, 1.2, ink, .88)
    drum(foot, .96, 1.02, .94, cream, .9)
    drum(foot, 1.56, .88, .28, ink, 1.16)
    // Flared shoulders carry the split shell above the foreground cover.
    drum(head, 1.74, 1.16, .22, cream, 1.29)
    drum(head, 1.88, 1.29, .08, ink, 1.26)
    const belt = drum(head, 1.96, 1.23, .09, gold)
    drum(head, 2.05, 1.26, .1, ink, 1.16)

    // Revolve one continuous dome in two halves. Each flat cut becomes
    // an exposed metal face as the petals unlock.
    const profile = [[0,0],[1.08,0],[1.14,.07],[1.15,.24],[1.12,.52],
        [1.04,.75],[.91,.94],[.72,1.09],[.49,1.19],[.25,1.24],[0,1.25]]
    const shell = new T.LatheGeometry(profile.map(([r,h]) => new T.Vector2(r,h)), 32, 0, Math.PI)
    const cut = new T.Shape()
    for (const [r,h] of profile) cut.lineTo(r,h)
    for (let i = profile.length - 2; i >= 0; i--) cut.lineTo(-profile[i][0],profile[i][1])
    const face = new T.ExtrudeGeometry(cut, {depth: .032, bevelEnabled: false})
    face.rotateY(-Math.PI / 2)
    const jaws = []
    for (const side of [-1, 1]) {
        const jaw = group(head)
        mesh(jaw, shell, cream, 0, 0, 0).material.roughness = .42
        mesh(jaw, face, ink, 0, 0, 0).scale.set(1, .98, .98)
        soft(jaw, .018, .44, 0, .085, .66, 1.45, ink, .04)
        soft(jaw, -.007, .48, 0, .05, .44, 1.26, gold, .025)
        jaws.push(jaw)
    }

    const rotor = group(head)
    const orb = mesh(rotor, new T.SphereGeometry(.445, 28, 18), gold, 0, 0, 0)
    orb.material.roughness = .3
    const hoop = mesh(rotor, new T.TorusGeometry(.506, .043, 8, 36), ink, 0, 0, 0)
    hoop.rotation.x = 1.15
    const rim = mesh(rotor, new T.TorusGeometry(.545, .016, 5, 36), gold, 0, 0, 0, false)
    rim.rotation.x = hoop.rotation.x

    function light(parent, y, width, height, column = false) {
        const el = document.createElement('canvas')
        el.width = el.height = 256
        const ctx = el.getContext('2d')
        const fade = column ? ctx.createLinearGradient(128, 0, 256, 0)
            : ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
        fade.addColorStop(0, '#fff')
        fade.addColorStop(.5, column ? '#ffffffbf' : '#ffffff88')
        fade.addColorStop(1, '#ffffff00')
        ctx.fillStyle = fade
        if (column) {
            ctx.fillRect(128, 0, 128, 256)
            ctx.translate(256, 0)
            ctx.scale(-1, 1)
            ctx.fillRect(128, 0, 128, 256)
            ctx.globalCompositeOperation = 'destination-in'
            const taper = ctx.createLinearGradient(0, 0, 0, 256)
            taper.addColorStop(0, '#ffffff00')
            taper.addColorStop(.93, '#fff')
            taper.addColorStop(.98, '#fff')
            taper.addColorStop(1, '#ffffff00')
            ctx.fillStyle = taper
        }
        ctx.fillRect(0, 0, 256, 256)
        const plane = mesh(parent, new T.PlaneGeometry(width, height), gold, 0, y, 0, false)
        Object.assign(plane.material, {transparent: true, depthWrite: false, map: new T.CanvasTexture(el)})
        return plane
    }
    const pool = light(root, .035, 9, 9)
    pool.rotation.x = -Math.PI / 2
    const halo = light(head, 0, 3.6, 3.6)
    halo.position.z = .64
    const beam = light(head, 0, 2.9, 6.2, true)
    const hot = new T.Color(gold), cold = new T.Color(0xff3315)
    const smooth = T.MathUtils.smoothstep
    let previous, start, from = 0, lift = 0, angle = 0, speed = 0

    function update(t, dt, {state, power, shake}) {
        const open = state === 'open', locked = state === 'locked'
        const charge = open ? 1 : state === 'held' ? power / 100 : 0
        if (state !== previous) {
            start = t
            from = lift
            previous = state
        }
        const age = t - start
        lift = from + ((locked ? 0 : 1) - from) * smooth(age, 0, .72)
        const spread = smooth(lift, 0, .8)
        const rise = smooth(lift, .28, 1)
        const breath = .5 + .5 * Math.sin(t * 1.65)
        const hit = shake >= 0 && shake < .28 ? (1 - shake / .28) ** 2 : 0
        head.position.x = hit ? .057 * hit * Math.sin(54 * shake) : 0
        for (let i = 0; i < 2; i++) {
            const side = i * 2 - 1
            const jaw = jaws[i]
            jaw.scale.x = side * (1 - .54 * spread)
            jaw.position.set(side * (.032 + .668 * spread), 2.09 - .17 * rise, 0)
            jaw.rotation.z = -side * spread * .09
        }
        rotor.position.y = 2.43 + rise * (-.08 + .345 * charge + .035 * breath * charge)
        rotor.scale.setScalar(.52 + .81 * rise)
        speed = lift * (open ? 1.5 : 2.15 * charge)
        angle += speed * dt
        rotor.rotation.y = angle
        const color = belt.material.color.copy(cold).lerp(hot, locked ? 1 : charge)
        belt.material.emissive.copy(color).multiplyScalar(.14 + .48 * breath + charge)
        orb.material.color.copy(color)
        orb.material.emissive.copy(color).multiplyScalar(.48 + charge * 1.4)
        rim.material.color.copy(color)
        halo.position.y = rotor.position.y
        halo.material.color.copy(color)
        halo.material.opacity = rise * (.32 + .37 * charge)
        pool.material.color.copy(color)
        pool.material.opacity = .16 + .08 * breath + .63 * charge * rise
        beam.visible = open
        beam.position.y = rotor.position.y + 3.1
        beam.material.opacity = .78 * rise
    }
    return {update, root}
}
