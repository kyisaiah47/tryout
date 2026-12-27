export function makeProps({T, s, mesh, group}) {
    const navy = 0x122741, cream = 0xfff5db, gold = 0xffc234, mint = 0x4df5d5, red = 0xff3315
    const pointer = group(s)

    function cut(points, depth, bevel = .014) {
        const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
        return new T.ExtrudeGeometry(shape, {
            depth, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1
        }).translate(0, 0, -depth / 2)
    }

    const arrow = cut([[0, 0], [.49, .54], [.19, .54], [.19, 1], [-.19, 1], [-.19, .54], [-.49, .54]], .23, .03)
    arrow.computeBoundingBox()
    arrow.translate(0, -arrow.boundingBox.min.y, 0)
    const face = mesh(pointer, arrow, gold, 0, .076, 0)
    const outline = mesh(pointer, arrow, navy, 0, 0, 0, false)
    outline.scale.set(1.2, 1.14, 1.5)
    outline.material.side = T.BackSide
    pointer.scale.setScalar(.9)
    pointer.color = hex => face.material.color.setHex(hex)
    /** The arrow over a circle to click is never hidden, not even by a robot that rushes in. */
    pointer.front = on => [outline, face].forEach((m, i) => {
        m.material.depthTest = !on
        m.renderOrder = on ? 6 + i : 0
    })

    function disc(p, y, r, h, c) {
        return mesh(p, new T.CylinderGeometry(r, r, h, 20), c, 0, y, 0)
    }

    function shield(p) {
        const glass = mesh(p, new T.SphereGeometry(.55, 24, 14), 0x29dfff, 0, .55, 0)
        Object.assign(glass.material, {transparent: true, opacity: .27, depthWrite: false, roughness: .17})
        const rim = mesh(p, new T.TorusGeometry(.526, .034, 6, 32), mint, 0, .55, 0, false)
        rim.rotation.x = -.36
        const plate = cut([[0, .37], [.33, .26], [.31, -.05], [.23, -.23], [0, -.4],
            [-.23, -.23], [-.31, -.05], [-.33, .26]], .085)
        mesh(p, plate, navy, 0, .55, 0)
        mesh(p, plate, cream, 0, .55, .048).scale.set(.82, .82, .8)
        mesh(p, plate, mint, 0, .55, .088, false).scale.set(.61, .61, .55)
        const glint = mesh(p, new T.SphereGeometry(1, 10, 6), cream, -.315, .907, .28, false)
        glint.scale.set(.055, .145, .055)
        glint.rotation.z = -.77
    }

    function decoy(p) {
        disc(p, .05, .34, .1, navy)
        disc(p, .11, .294, .04, gold)
        disc(p, .26, .051, .33, navy)
        const bust = cut([[-.26, .34], [-.41, .44], [-.33, .59], [-.19, .65], [-.34, .76],
            [-.34, .96], [-.24, 1.08], [-.11, 1.13], [.11, 1.13], [.24, 1.08], [.34, .96],
            [.34, .76], [.19, .65], [.33, .59], [.41, .44], [.26, .34]], .073)
        mesh(p, bust, navy, 0, 0, 0)
        mesh(p, bust, cream, 0, .073, .05).scale.set(.87, .9, .64)
        mesh(p, new T.BoxGeometry(.144, .41, .026), red, 0, .899, .109)
        const visor = cut([[-.26, .087], [.26, .087], [.22, -.068], [0, -.105], [-.22, -.068]], .03, .023)
        mesh(p, visor, navy, 0, .846, .145)
        mesh(p, new T.BoxGeometry(.26, .032, .02), gold, -.052, .889, .19, false)
        mesh(p, new T.BoxGeometry(.45, .105, .045), red, 0, .62, .138)
        for (const side of [-1, 1])
            mesh(p, new T.BoxGeometry(.086, .166, .082), red, side * .307, .842, .112)
    }

    function bounce(p) {
        disc(p, .063, .386, .126, navy)
        disc(p, .139, .316, .048, mint)
        const path = []
        for (let i = 0; i <= 48; i++) {
            const a = i * Math.PI / 8
            path.push(new T.Vector3(.263 * Math.sin(a), .14 + .8 * i / 48, .263 * Math.cos(a)))
        }
        const coil = new T.CatmullRomCurve3(path)
        mesh(p, new T.TubeGeometry(coil, 60, .079, 7), gold, 0, 0, 0)
        disc(p, .922, .455, .103, navy)
        disc(p, 1.012, .51, .127, gold)
        disc(p, 1.09, .37, .044, cream)
        disc(p, 1.122, .29, .045, gold)
    }

    const build = [shield, decoy, bounce]
    const gadgets = build.map((make, i) => {
        const anchor = group(s), model = group(anchor)
        make(model)
        anchor.spin = t => {
            model.position.y = .069 * Math.sin(t * 2.8 + i * 2)
            model.rotation.y = .31 * Math.sin(t * 1.9 + i)
        }
        return anchor
    })

    function worn(kind, parent) {
        const item = group(parent)
        item.position.set(0, .58, .403)
        if (kind === 0) {
            const badge = cut([[0, .35], [.375, .235], [.34, -.06], [.25, -.235], [0, -.4],
                [-.25, -.235], [-.34, -.06], [-.375, .235]], .13)
            mesh(item, badge, navy, 0, 0, 0)
            mesh(item, badge, cream, 0, 0, .063, false).scale.set(.84, .84, .56)
            mesh(item, badge, mint, 0, 0, .109, false).scale.set(.65, .65, .41)
            mesh(item, cut([[0,.17],[.14,.05],[0,-.18],[-.14,.05]], .018), navy, 0, 0, .158, false)
        } else {
            const back = cut([[-.3,.31],[.3,.31],[.3,-.31],[-.3,-.31]], .1)
            mesh(item, back, navy, 0, 0, 0)
            for (const j of [-1, 1]) {
                mesh(item, new T.BoxGeometry(.76, .154, .27), navy, 0, j * .286, .072)
                mesh(item, new T.BoxGeometry(.65, .086, .28), gold, 0, j * .286, .082, false)
            }
            const path = []
            for (let i = 0; i <= 48; i++) {
                const a = i * Math.PI / 8
                path.push(new T.Vector3(.24 * Math.sin(a), -.264 + .528 * i / 48, .09 + .09 * Math.cos(a)))
            }
            const spring = new T.CatmullRomCurve3(path)
            mesh(item, new T.TubeGeometry(spring, 64, .048, 8), cream, 0, 0, 0, false)
        }
        return item
    }

    function standee(parent) {
        const base = group(parent), hinge = group(base)
        const wood = 0xca8748, paper = 0xeab873
        const plank = (p, x, y, z, w, h, d, c) => mesh(p, new T.BoxGeometry(w, h, d), c, x, y, z)
        plank(base, 0, .088, 0, 2.18, .17, .4, wood)
        for (const j of [-1, 1]) {
            plank(base, .69 * j, .09, .12, .26, .18, 1.1, paper)
            plank(base, .69 * j, .18, .46, .095, .02, .095, navy)
        }
        hinge.position.y = .17
        // One die-cut sheet with a kraft border, flat screen print and a fold.
        const half = [[0,3.42],[.32,3.39],[.59,3.16],[.72,2.91],[.73,2.54],[.56,2.29],
            [.84,2.16],[1.06,1.53],[.98,1.23],[.73,1.16],[.59,1.28],[.69,.49],
            [.83,.26],[.8,0],[.16,0],[.11,.77],[0,.87]]
        const card = cut(half.concat(half.slice(1,-1).reverse().map(([x,y]) => [-x,y])), .112, .011)
        const {position, uv} = card.attributes
        for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 + position.getX(i) / 2.2, position.getY(i) / 3.45)
        const board = mesh(hinge, card, wood, 0, 0, 0)
        const canvas = document.createElement('canvas')
        canvas.width = 440
        canvas.height = 690
        const ctx = canvas.getContext('2d')
        ctx.translate(220,690)
        ctx.scale(2,-2)
        ctx.fillStyle = '#eab873'
        ctx.fillRect(-110,0,220,345)
        ctx.strokeStyle = '#122741'
        ctx.lineJoin = 'round'
        ctx.lineWidth = 5
        function print(path, ink, line = true) {
            const shape = new Path2D(path)
            ctx.fillStyle = ink
            ctx.fill(shape)
            if (line) ctx.stroke(shape)
        }
        // Printed in brown on brown, so nobody takes the cardboard for the player.
        const milk = '#f0cd98', scarlet = '#a8683a'
        for (const side of [-1,1]) {
            ctx.save()
            ctx.scale(side,1)
            print('M0 126 L46 127 L58 38 L23 38 L8 96 L0 96Z', scarlet)
            print('M23 47 L59 47 L73 25 L70 9 L24 9Z', milk)
            print('M44 205 Q70 224 79 189 L94 153 L65 144Z', milk)
            print('M65 151 L94 160 Q100 128 78 127 L67 133Z', scarlet)
            ctx.restore()
        }
        print('M-39 120 L-57 199 Q-50 229 0 222 Q50 229 57 199 L39 120Z', milk)
        print('M-61 273 Q-59 333 0 333 Q59 333 61 273 L56 249 L33 224 L-33 224 L-56 249Z', milk)
        print('M-14 330 L14 330 L14 225 L-14 225Z', scarlet, false)
        print('M-48 230 L48 230 L53 210 L-49 210Z', scarlet)
        print('M-32 220 L-18 213 L-41 162 L-68 152Z', scarlet)
        // It says what it is.
        ctx.save()
        ctx.scale(1, -1)
        ctx.fillStyle = '#122741'
        ctx.fillRect(-60, -204, 120, 40)
        ctx.fillStyle = '#fff5db'
        ctx.font = '400 34px Lilita, Court, sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText('DECOY', 0, -172)
        ctx.restore()
        for (let y = 0; y < 344; y += 3) {
            ctx.fillStyle = 'rgba(115,55,15,.10)'
            ctx.fillRect(-110, y, 220, .7)
        }
        ctx.fillStyle = 'rgba(105,55,18,.35)'
        ctx.fillRect(-110,180,220,2)
        ctx.fillStyle = '#fff5db'
        ctx.fillRect(-110,182,220,1)
        const map = new T.CanvasTexture(canvas)
        map.colorSpace = T.SRGBColorSpace
        map.anisotropy = 4
        board.material = [new T.MeshBasicMaterial({map}), board.material]
        plank(hinge, 0, .34, .1, .19, .7, .12, wood)
        plank(hinge, 0, .53, .169, .075, .075, .018, navy)
        return (t, d, calm) => {
            base.visible = !!d && t >= d.t && t < d.until
            if (!base.visible) return
            const age = t - d.t, left = d.until - t
            const up = calm ? 1 : T.MathUtils.smoothstep(age, 0, .135)
            const fall = calm ? 0 : T.MathUtils.smoothstep(left, .035, .245)
            base.position.set(d.x, 0, d.z + .5)
            base.rotation.y = -.29
            hinge.rotation.x = calm ? 0 : (1 - up * fall) * Math.PI / 2 + .24 * Math.sin(22 * age) * Math.exp(-3 * age) * fall
        }
    }

    return {pointer, gadgets, worn, standee}
}
