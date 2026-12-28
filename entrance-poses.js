export const LENGTH = {welcome: 1, home: 1.6, demo: 2.4, first: 2.6, again: 1.25, level: 2.4}
/** How long the camera travels in each of them. After a skip it still travels, only faster. */
export const GLIDE = {home: 1.6, demo: 2.2, first: 2.2, again: 1, skip: .3}
/** The camera: where it stands and the point it looks at. */
export const REST = {x: 0, y: 7.4, z: 15.1, lx: 0, ly: 2.7, lz: -1.7}
export const TITLE = {x: 2.4, y: 2.6, z: 12, lx: 2.4, ly: 4.6, lz: -9}
export const TITLE_SIGN = {x: 2.2, y: 11, s: 1.4}

function unit(t) {
    return Math.max(0, Math.min(1, t))
}

export function ease(t) {
    t = unit(t)
    return t * t * (3 - 2 * t)
}

/** From one pose to another with a soft start and a soft stop, every number together, so nothing arrives on its own. */
export function blend(out, a, b, f) {
    const k = ease(f)
    for (const key in b) out[key] = a[key] + (b[key] - a[key]) * k
    return out
}

/** The player runs from where the last match ended. Too near to run is simply a step. */
const trip = {x: 0, z: 0, dx: 0, dz: 0, moving: false, sliding: false}
export function jog(from, to, f) {
    const k = ease(f)
    trip.dx = to.x - from.x
    trip.dz = to.z - from.z
    trip.x = from.x + trip.dx * k
    trip.z = from.z + trip.dz * k
    trip.moving = f < .9 && Math.hypot(trip.dx, trip.dz) > .6
    return trip
}

/** Robots come and go over the back wall, never through the sky, so they never cross the sign.
 * 0 stands on the court, 1 is out of sight behind the wall. In the air they tuck in, because the tall Spotter
 * would still reach the lower edge of the board. */
export const BEHIND = -17.6
const hop = {y: 0, back: 0, tuck: 1}
export function vault(u) {
    u = unit(u)
    hop.y = 12.5 * u - 17.6 * u * u
    hop.back = u
    hop.tuck = 1 - .22 * ease(u / .25)
    return hop
}

/** Robots of the old match leave over the wall. One knocked over the edge keeps falling. */
export const LEAVE = .45
export function leave(age, falling) {
    vault(age / LEAVE)
    if (falling) {
        hop.y = -9 * unit(age / LEAVE) ** 2
        hop.back = 0
        hop.tuck = 1
    }
    return hop
}

// Each sampler owns its scratch pose. Consume it before sampling again.
const shot = {k: 0, x: 0, y: 7.4, z: 15.1, lx: 0, ly: 2.7, lz: -1.7}

export function camera(kind, age, name) {
    shot.k = 0
    shot.y = 7.4
    shot.z = 15.1
    shot.ly = 2.7
    shot.lz = -1.7
    if (kind === 'level') {
        const push = ease(age / .93) * (1 - ease((age - 1.55) / (LENGTH.level - 1.55)))
        // Keep the same push timing, but leave room for the return to pad 1.
        shot.k = name === 'route' ? .45 * push : push
        shot.y -= 1.3 * push
        shot.z -= 3.6 * push
        shot.ly -= .6 * push
        shot.lz -= 7 * push
    }
    return shot
}

// When the first robot of a scene touches the roof. The others follow a quarter of a second apart.
const LAND = {first: 1, demo: 1, again: .85}
const robot = {y: 0, back: 0, squash: 1, show: false}

export function robotDrop(kind, i, age, stays) {
    robot.y = robot.back = 0
    robot.squash = 1
    robot.show = stays
    if (!LAND[kind] || age >= LENGTH[kind]) return robot

    const t = age - (LAND[kind] + .25 * i)
    // Only a first visitor meets the whole team before the match.
    robot.show = t >= -.7 && (stays || kind === 'first' && age < 2.22)
    const bounce = unit((t - .07) / .26)
    const over = vault(-t / .7)
    robot.back = over.back
    robot.y = over.y + 4 * .38 * bounce * (1 - bounce)
    robot.squash = over.tuck - .19 * ease(t / .07) * (1 - ease((t - .07) / .14))
    // Return the hidden mesh to its anchor before handing back to play.
    if (!stays && kind === 'first') robot.y -= 5 * ease((age - 1.84) / .38) * (1 - ease((age - 2.22) / .37))
    return robot
}

const scene = {throwAge: 99, disc: false, dx: 0, dy: 0, dz: 0, paddle: 0, bat: 0, flash: 0, mark: null, run: null}
const run = {x: 0, z: 4, dx: 0, dz: 0, moving: false, sliding: false}
const mark = {pad: 8, from: .38, land: 1.67, done: null, doneAt: 1.67}

// Round the right end of the starting trunk before cutting upcourt.
// Reverse the same curve after a short skid. Direction is the velocity in m/s.
function route(age) {
    const back = age >= 1.1
    const u = unit((age - (back ? 1.1 : .48)) / .56)
    const f = back ? 1 - ease(u) : ease(u)
    const speed = (back ? -1 : 1) * 6 * u * (1 - u) / .56
    run.x = 3.1 * f * (2 - f)
    run.z = 4 - 2.6 * f ** 3
    run.dx = speed ? 6.2 * (1 - f) * speed : 0
    run.dz = speed ? -7.8 * f * f * speed : 0
    run.moving = speed !== 0
    run.sliding = run.moving && u > .72
    scene.run = run
    if (age >= mark.from) {
        mark.done = age >= mark.land ? 'wrong' : null
        scene.mark = mark
    }
}

export function trick(name, age) {
    scene.mark = scene.run = null
    scene.throwAge = 99
    scene.disc = false
    scene.dx = scene.dy = scene.dz = 0
    scene.paddle = scene.bat = scene.flash = 0
    if (age < 0 || age >= LENGTH.level) return scene

    switch (name) {
        case 'route':
            route(age)
            break
        case 'beat': {
            const second = age >= .8
            const clock = second ? age - .8 : age
            // pose() has finished its follow-through by half a second.
            if (clock < .55) scene.throwAge = clock
            scene.paddle = ease((age - .94) / .3) * (1 - ease((age - 1.87) / .3))
            const hit = age - .55
            const deflect = age - 1.35
            scene.flash = ease(hit / .04) * (1 - unit((hit - .04) / .16))
            scene.bat = ease(deflect / .05) * (1 - unit((deflect - .05) / .5))
            if (deflect >= 0) {
                // Off to the outside of the court and low, so it never crosses the sign.
                const u = unit(deflect / .56)
                scene.disc = u < 1
                scene.dx = 1 + 1.2 * u
                scene.dz = 1 - .55 * u
                scene.dy = u * (7 - 4 * u)
                const reset = 1 - ease((deflect - .56) / .48)
                scene.dx *= reset
                scene.dz *= reset
                scene.dy *= reset
            } else {
                const f = unit((clock - .15) / .4)
                scene.disc = clock >= .15 && clock <= .55
                scene.dx = scene.dz = f * (1 - ease((clock - .55) / .24))
                scene.dy = .42 * Math.sin(Math.PI * f)
            }
            break
        }
    }
    return scene
}
