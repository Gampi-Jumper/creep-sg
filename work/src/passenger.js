import * as T from 'three'
import { vec, clamp, angleDelta } from './utils.js'
import { ends, times, doorAt, doorReady, routes, stopNames, dest } from './timetable.js'
import { centres } from './seats.js'
import { nearRail } from './railBed.js'

export const serviceName = (r) => 'S2' + (r.line + 1) + ' · ' + dest(r.side, r.line)

// Use the actual doorway in the pitched, articulated carriage, not the train centre.
export function entry(player, draw, visible) {
  if (!player.grounded || player.tunnel) return null
  let best = null
  for (const run of visible) {
    if (!run || run.stop < 0 || Math.hypot(run.x - player.p.x, run.z - player.p.z) > 32) continue
    for (const [i, x] of doorAt.entries()) {
      if (x == null) continue
      const car = draw[run.side].cars[i],
        p = car.body.worldToLocal(player.p.clone())
      const side = p.z * run.platform
      if (side < 1.42 || side > 5.05 || Math.abs(p.y) > 0.94) continue
      const distance = Math.hypot(side - 1.27, p.x - x)
      if (distance > 8 || (best && distance >= best.distance)) continue
      best = { car, cars: draw[run.side].cars, i, run, distance }
    }
  }
  return best
}

function landing(player, car, index, run) {
  const side = run.platform
  // Try both sides of any pole, bench or island obstruction, staying off both tracks.
  for (const dx of [0, 0.56, -0.56, 1.1, -1.1, 1.8, -1.8, 2.4, -2.4]) {
    for (const z of [2.42, 2.08, 2.78, 3.14]) {
      const p = car.body.localToWorld(vec(doorAt[index] + dx, 0, z * side))
      if (nearRail(p.x, p.z, 1.84)) continue
      p.y = player.land.ground(p.x, p.z) + 0.018
      const q = p.clone()
      player.city.collide(q, vec())
      if (Math.hypot(q.x - p.x, q.z - p.z) < 0.025 && player.city.roof(p.x, p.z) == null) return p
    }
  }
  const r = routes[run.side],
    s = r.stops[run.stop],
    a = r.at(s),
    b = r.at(s + 1)
  const p = vec(a.x - 2.34 * (b.z - a.z) * side, 0, a.z + 2.34 * (b.x - a.x) * side)
  p.y = player.land.ground(p.x, p.z) + 0.018
  return p
}
export function interact(player) {
  const ride = player.ride
  if (ride) {
    if (ride.transition) return
    if (doorReady(ride.run)) ride.exit(player)
    else if (ride.run.doors === 0 && ride.run.next >= 0)
      ride.requested = ride.requested === ride.run.next ? null : ride.run.next
    return
  }
  const e = player.trains.entry
  if (e && e.distance <= 3.85 && doorReady(e.run) && e.run.next >= 0) {
    player.ride = new Passenger(player, e)
    player.clear()
    player.v.setScalar(0)
    player.lean = 0
  }
}
const ease = (t) => {
  t = clamp(t, 0, 1)
  return t * t * (3 - 2 * t)
}
// One continuous aisle coordinate measured from the middle coupling.
const doors = doorAt.flatMap((x, i) => x == null ? [] : [{ i, s: centres[i] + x }])
// Half the width to walk in. It opens up in front of the doors.
export function aisle(s) {
  const i = ends.findIndex((x) => x > s) - 1
  const offset = Math.abs(s - centres[i] - (doorAt[i] ?? Infinity))
  return 0.195 + 0.655 * ease((0.55 - offset) / 0.5)
}
export class Passenger {
  constructor(player, { car, cars, run, i }) {
    this.cars = cars
    this.orientation = new T.Quaternion()
    this.car = car
    this.run = run
    this.index = i
    this.requested = null
    const start = car.body.worldToLocal(player.p.clone())
    this.local = start.clone()
    this.transition = {
      start,
      end: vec(doorAt[i], 0.435, 0),
      elapsed: 0,
      enter: true,
      yaw: player.yaw + car.body.rotation.y,
      pitch: player.pitch,
    }
    this.clock = 0
  }
  get distance() {
    return centres[this.index] + this.local.x
  }
  moveTo(player, s, z) {
    const old = this.car.body.rotation.y
    this.index = ends.findIndex(x => x > s) - 1
    this.car = this.cars[this.index]
    this.local.set(s - centres[this.index], 0.435, z)
    player.yaw += angleDelta(this.car.body.rotation.y, old)
  }
  // Blend both rigid frames over the bellows, including track gradients.
  locate(player) {
    const body = this.car.body
    this.orientation.copy(body.quaternion)
    player.p.copy(body.localToWorld(this.local.clone()))
    const sign = Math.sign(this.local.x)
    const next = this.index + sign
    const gap = this.car.half - Math.abs(this.local.x)
    if (gap >= 0.72 || !this.cars[next] || this.transition?.enter) return
    const other = this.cars[next].body
    const point = this.local.clone()
    point.x = this.distance - centres[next]
    const mix = ease((0.72 - gap) / 1.44)
    player.p.lerp(other.localToWorld(point), mix)
    this.orientation.slerp(other.quaternion, mix)
  }
  exit(player) {
    const s = this.distance
    const door = doors.reduce((a,b) => Math.abs(a.s - s) <= Math.abs(b.s - s) ? a : b)
    const p = landing(player, this.cars[door.i], door.i, this.run)
    const [a,b] = times[this.run.stop]
    const remaining = (this.run.side ? -a : b) - this.run.time
    const centre = Math.abs(this.local.z) / 1.5
    const walk = Math.min(Math.abs(door.s - s) / 2.15, remaining - 1.48 - centre)
    this.transition = {
      start: vec(doorAt[door.i], 0.435, 0),
      aisle: { s, z: this.local.z, centre, walk, target: door.s },
      end: this.cars[door.i].body.worldToLocal(p.clone()),
      elapsed: 0,
      enter: false,
      yaw: player.yaw + this.car.body.rotation.y,
      pitch: player.pitch,
      landing: p,
    }
    player.clear()
  }
  matches(run) {
    return run.side === this.run.side && run.service === this.run.service
  }
  update(player, run, dt) {
    this.run = run
    this.clock += dt
    if (!this.transition && doorReady(run) && (this.requested === run.stop || run.next < 0))
      this.exit(player)
    const tr = this.transition
    if (tr?.aisle) {
      const { s, z, centre, walk, target } = tr.aisle
      tr.elapsed += dt
      const done = tr.elapsed >= centre + walk
      const part = done ? 1 : Math.max(0, tr.elapsed - centre) / (walk || 1)
      this.moveTo(player, T.MathUtils.lerp(s, target, part), z * (1 - ease(tr.elapsed / (centre || 0.001))))
      if (done) {
        tr.elapsed -= centre + walk
        tr.aisle = null
      }
    } else if (tr) tr.elapsed += dt
    const body = this.car.body
    if (tr?.aisle) {
      player.yaw = tr.yaw - body.rotation.y
    } else if (tr) {
      const t = tr.elapsed / 1.12
      const u = tr.enter ? t : 1 - t
      const outside = tr.enter ? tr.start : tr.end
      const inside = tr.enter ? tr.end : tr.start
      const x = doorAt[this.index],
        side = run.platform
      if (u < 0.32) this.local.lerpVectors(outside, vec(x, outside.y, side * 1.94), ease(u / 0.32))
      else if (u < 0.78)
        this.local.lerpVectors(
          vec(x, outside.y, side * 1.94),
          vec(x, 0.435, side * 0.39),
          ease((u - 0.32) / 0.46),
        )
      else this.local.lerpVectors(vec(x, 0.435, side * 0.39), inside, ease((u - 0.78) / 0.22))
      // Face the length of the saloon after stepping over the threshold.
      const target = tr.enter
        ? ((this.index === 0 || this.index === 3 ? 1 : -1) * Math.PI) / 2
        : side === 1
          ? Math.PI
          : 0
      player.yaw = tr.yaw + angleDelta(tr.yaw, target) * ease(t) - body.rotation.y
      player.pitch = T.MathUtils.lerp(tr.pitch, tr.enter ? -0.09 : -0.06, ease(t))
      if (t >= 1) {
        this.transition = null
        if (!tr.enter) {
          player.reset({
            ...tr.landing,
            yaw: player.yaw,
            pitch: player.pitch,
            label: stopNames[run.stop],
          })
          return
        }
      }
    } else {
      player.yaw += angleDelta(body.rotation.y, this.lastYaw)
      const k = player.keys
      const forward = Number(k.has('KeyW')) - Number(k.has('KeyS'))
      const right = Number(k.has('KeyD')) - Number(k.has('KeyA'))
      const a = player.yaw + body.rotation.y,
        f = (dt * (k.has('ShiftLeft') || k.has('ShiftRight') ? 2.35 : 1.26)) / Math.max(1, Math.hypot(forward, right))
      const dx = (Math.sin(a) * forward + Math.cos(a) * right) * f
      const dz = (-Math.cos(a) * forward + Math.sin(a) * right) * f
      const to = clamp(this.distance + dx, ends[0] + 1.55, ends.at(-1) - 1.55)
      // Nobody walks through somebody who stands in the aisle.
      const s = player.squeeze?.(this.distance, to) ?? to
      const width = aisle(s)
      // Guide sideways steps back into the aisle as the vestibule narrows.
      this.moveTo(player, s, clamp(this.local.z + dz, -width, width))
    }
    this.lastYaw = this.car.body.rotation.y
    this.locate(player)
    if (player.last.distanceToSquared(player.p) > 64) {
      player.city.update(player.p)
      player.land.update(player.p)
      player.last.copy(player.p)
    }
  }
  frame(player, camera) {
    const speed = Math.min(1, this.run.speed / 10),
      t = this.clock
    const roll = 0.005 * speed * Math.sin(t * 2.81)
    const a = player.yaw + this.car.body.rotation.y
    const head = vec(0, 1.589 + speed * 0.009 * Math.sin(t * 6.6), 0.019 * speed * Math.sin(t * 2.31))
    camera.position.copy(player.p).add(head.applyQuaternion(this.orientation))
    camera.quaternion
      .copy(this.orientation)
      .multiply(new T.Quaternion().setFromEuler(new T.Euler(player.pitch, -a, roll, 'YXZ')))
    camera.fov = 73
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    return false
  }
}
