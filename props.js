export function makeProps({T, s, mesh, soft, group, oval, ring}) {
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
        mesh(p, new T.TubeGeometry(coil, 60, .079, 7), navy, 0, 0, 0)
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
        build[kind](item)
        // Carried on the back like a rucksack, big enough to read from the camera.
        item.position.set(0, 1.18, .62)
        item.scale.setScalar(.62)
        return item
    }

    return {pointer, gadgets, worn}
}
