export function kit({T, soft, mesh, group, oval, ring}) {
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
        const racer = group(robot), shield = group(robot)
        const scout = group(robot), captain = group(robot)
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
            soft(fin, 0, .68, 0, .4, .14, .59, cream, .065)
            soft(fin, 0, -.24, 0, .46, .46, .65, navy, .17)
        }

        pad(shield, 0, 0, 3.05, 1.96, .36, navy, .18, .24)
        pad(shield, .02, .11, 2.95, 1.86, .35, cream, .17, .24)
        pad(shield, .02, .2, 2.69, 1.58, .34, blue, .17, .24)
        oval(shield, 0, 0, .33, .47, .47, .15, navy)
        oval(shield, 0, 0, .4, .34, .34, .14, cream)
        for (const j of [-1, 1])
            soft(shield, j * .83, 0, -.28, .24, .66, .44, navy)

        soft(scout, 0, 2.54, -.2, .21, 1.05, .24, navy)
        soft(scout, 0, 2.22, -.2, .53, .36, .52, amber)
        const dish = group(scout)
        dish.position.set(0, 3.18, -.2)
        oval(dish, 0, 0, 0, .63, .63, .39, amber)
        oval(dish, 0, 0, .13, .55, .55, .36, cream)
        oval(dish, 0, 0, .23, .47, .47, .33, navy)
        const lens = oval(dish, 0, 0, .43, .32, .32, .22, amber)
        lens.material.emissive.setHex(amber)
        const halo = ring(dish, 0, 0, .54, .37, amber)
        halo.rotation.x = 0

        const plume = group(captain)
        soft(captain, 0, 2.16, 0, .88, .28, .67, navy)
        for (const j of [-1, 1]) {
            soft(plume, j * .43, .41, -.13, .38, .92, .47, purple, .18).rotation.z = -j * .51
        }
        soft(plume, 0, .56, 0, .56, 1.31, .65, purple, .26)
        soft(plume, 0, .45, .31, .14, .77, .08, cream)
        // One pleated sheet. The upper corners tuck into the shoulder caps.
        const cloth = new T.PlaneGeometry(2, 1, 32, 12)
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

        function show(kind, {guarding = false, charge = 0, t = 0} = {}) {
            shield.visible = kind === 'Shield'
            scout.visible = kind === 'Spotter'
            captain.visible = kind === 'Captain'
            racer.visible = !(shield.visible || scout.visible || captain.visible)
            robot.rotation.x = racer.visible ? .15 * charge : 0
            if (racer.visible) {
                bumper.position.set(0, .94 - .12 * charge, .87 + .22 * charge)
                fins.rotation.x = -.07 * charge + .02 * Math.sin(6 * t)
            } else if (shield.visible) {
                shield.position.set(guarding ? 0 : 1.43, guarding ? 1.52 : 1.03, guarding ? 1.32 : .15)
                shield.rotation.set(guarding ? -.12 : 0, guarding ? 0 : 1.23, guarding ? 0 : -.15)
                shield.scale.setScalar(guarding ? 1 : .81)
            } else if (scout.visible) {
                dish.rotation.y = 1.23 * Math.sin(2.6 * t) * (1 - charge) - robot.rotation.y * charge
                lens.material.emissiveIntensity = .1 + 3 * charge
                halo.visible = charge > .2
                halo.scale.setScalar(1 + .15 * charge)
            } else {
                plume.position.y = 2.15 + .18 * charge * Math.sin(19 * t)
                plume.rotation.x = -.19 + .2 * charge
                cape.rotation.x = .09 + .06 * Math.sin(4 * t)
            }
        }

        show('Rusher')
        return {show}
    }

    return {dress}
}
