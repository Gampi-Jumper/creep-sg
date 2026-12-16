import * as T from 'three'
import { vec, up, clamp, angleDelta } from './utils.js'
import { doorAt, doorReady, routes, stopNames, dest } from './timetable.js'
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
      best = { car, i, run, distance }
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
export class Passenger {
  constructor(player, { car, run, i }) {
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
  exit(player) {
    const p = landing(player, this.car, this.index, this.run)
    this.transition = {
      start: this.local.clone(),
      end: this.car.body.worldToLocal(p.clone()),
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
    const body = this.car.body
    this.run = run
    this.clock += dt
    if (!this.transition && doorReady(run) && (this.requested === run.stop || run.next < 0))
      this.exit(player)
    const tr = this.transition
    if (tr) {
      tr.elapsed += dt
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
      const k = player.keys,
        axis = player.axis
      const forward = Number(k.has('KeyW')) - Number(k.has('KeyS')) - axis.z
      const right = Number(k.has('KeyD')) - Number(k.has('KeyA')) + axis.x
      const a = player.yaw + body.rotation.y,
        f = (dt * 1.26) / Math.max(1, Math.hypot(forward, right))
      const dx = (Math.sin(a) * forward + Math.cos(a) * right) * f
      const dz = (-Math.cos(a) * forward + Math.sin(a) * right) * f
      const half = this.car.half
      const old = this.local.x
      const x = clamp(
        old + dx,
        -half + (this.index === 0 ? 1.55 : 0.58),
        half - (this.index === 5 ? 1.55 : 0.58),
      )
      const width = (u) => (Math.abs(u - doorAt[this.index]) < 0.51 ? 0.85 : 0.195)
      if (Math.abs(this.local.z) <= width(x)) this.local.x = x
      const w = width(this.local.x)
      this.local.z = clamp(this.local.z + dz, -w, w)
    }
    this.lastYaw = body.rotation.y
    player.p.copy(body.localToWorld(this.local.clone()))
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
    camera.position.copy(player.p).add(head.applyQuaternion(this.car.body.quaternion))
    camera.quaternion
      .copy(this.car.body.quaternion)
      .multiply(new T.Quaternion().setFromEuler(new T.Euler(player.pitch, -a, roll, 'YXZ')))
    camera.fov = 73
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    return false
  }
}
