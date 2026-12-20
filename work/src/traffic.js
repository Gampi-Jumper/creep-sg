import { entry } from './passenger'
import { ends, routes, period, remaining, services, times, stopNames, platformSide } from './timetable.js'
import { tango, tangent } from './tango'
import { heading } from './utils'

// Approach a stop without placing the observer in the swept path.
export function arrivalView(stop, side) {
  const route = routes[side],
    s = route.stops[stop],
    o = platformSide(stop, side)
  const along = 4.89 * route.dir
  const a = route.at(s + along),
    angle = tangent(route, s + along)
  const offset = o * (stop === 7 || stop === 8 ? 2.64 : stop === 3 ? (side ? 4.19 : 3.05) : 2.91)
  const p = { x: a.x + Math.sin(angle) * offset, z: a.z + Math.cos(angle) * offset }
  return {
    ...p,
    label: stopNames[stop],
    yaw: heading(p, route.at(s - 5 * route.dir)),
    pitch: 0.012,
    arrival: { stop, side },
  }
}

// Use the six chords followed by the rendered bodies for collision, also in bends.
function carBounds(run) {
  const points = run.points
  return points.slice(1).map((b, i) => {
    const a = points[i],
      dx = b.x - a.x,
      dz = b.z - a.z,
      len = Math.hypot(dx, dz)
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      z: (a.z + b.z) / 2,
      u: dx / len,
      v: dz / len,
      half: len / 2,
    }
  })
}
export function traffic(scene, kit, lamps) {
  const visible = [null, null]
  const draw = routes.map((r) => tango(scene, r, kit, lamps))
  let now = 152,
    active = services(now),
    bodies = []
  function skip(stop, side) {
    const [a, b] = times[stop]
    const route = routes[side]
    // Begin with the nose twenty metres short of the stop, even on slow grades.
    let time = side ? -b : a
    while (Math.abs(route.sample(time).s - route.stops[stop]) < ends.at(-1) + 20) time -= 0.1
    // The Appenzell shortcut uses a through S21. S22 terminates at Teufen.
    const span = side ? period * 2 : period
    now = time + span * Math.ceil((now - time - 0.001) / span)
    active = services(now)
  }
  // Ends a stop early. The tram does not move while the clock jumps.
  function hurry(run, left = 3) {
    if (run.stop >= 0) now += Math.max(0, remaining(run) - left)
  }
  function tick(dt, player) {
    // A mission can keep the Appenzell tram waiting, and everybody else with it.
    if (!self.hold?.(visible[1])) now += dt * self.pace
    active = services(now)
    bodies.length = 0
    const p = player.p
    const ride = player.ride
    for (let side = 0; side < 2; side++) {
      const aboard = ride?.run.side === side
      const run = aboard
        ? active.find((b) => ride.matches(b))
        : active.find(
            (b) =>
              b.side === side &&
              Math.hypot(p.x - b.x, p.z - b.z) < 211 &&
              (player.bore || !(b.s > 629 && b.s < 1276)),
          )
      if (run) run.points = ends.map((offset) => routes[side].at(run.s + offset))
      visible[side] = run
      draw[side](run, aboard ? ride : null)
      if (ride) continue
      if (!run || player.tunnel || Math.hypot(p.x - run.x, p.z - run.z) > 36) continue
      bodies.push(...carBounds(run))
    }
    player.trains.entry = ride ? null : entry(player, draw, visible)
    if (ride) {
      const run = visible[ride.run.side]
      if (run) ride.update(player, run, dt)
      else player.reset()
      return
    }
    let hit = false
    for (const c of bodies) {
      const x = p.x - c.x,
        z = p.z - c.z
      if (p.y < c.y - 1.85 || p.y > c.y + 3.35 || Math.abs(x * c.u + z * c.v) > c.half + 0.48) continue
      const away = z * c.u - x * c.v,
        gap = 1.63 - Math.abs(away)
      if (gap <= 0) continue
      const sign = away >= 0 ? 1 : -1
      p.x -= sign * gap * c.v
      p.z += sign * gap * c.u
      const inward = sign * (player.v.z * c.u - player.v.x * c.v)
      if (inward < 0) {
        player.v.x += sign * inward * c.v
        player.v.z -= sign * inward * c.u
      }
      hit = true
    }
    if (hit && !player.bore) player.city.collide(p, player.v)
  }
  const self = {
    tick,
    skip,
    hurry,
    hold: null,
    // Nobody is driving. After the mission the tram hurries to the terminus.
    pace: 1,
    cars: (side) => draw[side].cars,
    visible,
    bodies,
    get active() {
      return active
    },
  }
  return self
}
