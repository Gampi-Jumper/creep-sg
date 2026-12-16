import { tunnels, world, turn, walkHub } from './hub'
import { vec, forward, mix, clamp } from './utils'
import { inTown } from './terrain'

export const places = [
  { label: 'Schmiedgasse', x: -42, z: 16, yaw: 0.946, pitch: 0.01 },
  { label: 'Klosterplatz', x: 130, z: 72, yaw: -1.967, pitch: 0.365 },
  { label: 'St. Laurenzen', x: 23, z: 13, yaw: 0.61, pitch: 0.317 },
  { label: 'Marktplatz', x: -13, z: -244, yaw: 1.334, pitch: 0.044 },
  { label: 'Oberer Graben', x: -181.95, z: 14.3, yaw: 2.961, pitch: -0.048 },
  { label: 'Bahnhof', ...world(87, 66.7), yaw: -turn - 0.7, pitch: 0.09 },
  { label: 'Perrons', ...world(-51, -3.87), yaw: Math.PI / 2 - turn - 0.18, pitch: 0.074 },
  ...tunnels.map((t) => ({
    label: t.name,
    ...world(t.u + 0.93, t.hi - 5),
    yaw: -turn,
    pitch: 0,
    tunnel: t,
  })),
  { label: 'Rondelle', x: -56.5, z: -204.2, yaw: 0.56, pitch: 0.002 },
]
export class Movement {
  constructor(city, land) {
    this.city = city
    this.land = land
    this.keys = new Set()
    this.axis = vec()
    this.p = vec()
    this.v = vec()
    this.last = vec()
    this.firstPerson = true
    this.lamp = false
    this.reset(places[0])
  }
  reset(place = this.home) {
    const { x, z, yaw = 0, pitch = 0 } = place
    this.ride = null
    if (this.trains) this.trains.entry = null
    if (place.arrival) this.trains.skip(place.arrival.stop, place.arrival.side)
    this.clear()
    this.tunnel = place.tunnel || null
    this.p.set(x, this.tunnel?.y ?? 0, z)
    this.city.update(this.p)
    // A map tap over a roof should put the player in a neighbouring open space.
    const fit = (px, pz) => {
      if (!inTown(px, pz) || this.city.roof(px, pz) != null) return false
      const q = vec(px, this.land.ground(px, pz) + 0.018, pz)
      this.city.collide(q, vec())
      if (Math.hypot(q.x - px, q.z - pz) > 0.02) return false
      this.p.copy(q)
      return true
    }
    if (!this.tunnel && !fit(x, z)) {
      let ok = false
      for (let r = 1; r < 90 && !ok; r += 1.15)
        for (let j = 0; j < 36 && !ok; j++) {
          const a = (j * Math.PI) / 18 + r * 0.53
          ok = fit(x + Math.sin(a) * r, z + Math.cos(a) * r)
        }
      if (!ok) return this.reset(places[0])
    }
    if (!this.tunnel) walkHub(this)
    if (this.tunnel) this.p.y = walkHub(this) + 0.018
    this.last.copy(this.p)
    this.home = place
    this.city.update(this.p)
    this.land.update(this.p)
    this.yaw = this.angle = yaw
    this.pitch = pitch
    this.phase = this.stride = 0
    this.grounded = true
    this.v.setScalar(0)
    this.lean = 0
    this.eyeY = this.p.y
  }
  clear() {
    this.keys.clear()
    this.axis.setScalar(0)
  }
  turn(dx, dy) {
    this.yaw += dx * 0.0033
    this.pitch = clamp(this.pitch - dy * 0.003, -1.39, 1.44)
  }
  jump() {
    if (this.ride || !this.grounded) return
    this.grounded = false
    this.v.y = 3.55
  }
  get speed() {
    return Math.hypot(this.v.x, this.v.z)
  }
  step(dt) {
    const { p, v, keys, axis } = this
    const down = (k) => Number(keys.has(k))
    this.yaw += (down('ArrowRight') - down('ArrowLeft')) * dt * 1.62
    this.pitch = clamp(this.pitch + (down('ArrowUp') - down('ArrowDown')) * dt * 1.2, -1.39, 1.44)
    if (this.ride) return
    const dir = forward(this.yaw)
    const speed = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('run') ? 4.83 : 1.76
    const walk = dir
      .clone()
      .multiplyScalar(down('KeyW') - down('KeyS') - axis.z)
      .addScaledVector(vec(-dir.z, 0, dir.x), down('KeyD') - down('KeyA') + axis.x)
      .clampLength(0, 1)
      .multiplyScalar(speed)
    const length = walk.length()
    if (length > 0.01 && this.grounded && !this.tunnel) {
      const rise =
        this.land.ground(p.x + (walk.x * 0.92) / length, p.z + (walk.z * 0.92) / length) -
        this.land.ground(p.x, p.z)
      const forwardness = walk.dot(dir) / length
      walk.multiplyScalar((1 - clamp(rise * 0.79, -0.036, 0.27)) * (0.85 + 0.15 * forwardness))
    }
    const k = 1 - Math.exp(-dt * (this.grounded ? (length > 0.1 ? 10.8 : 14.7) : 2.35))
    v.x = mix(v.x, walk.x, k)
    v.z = mix(v.z, walk.z, k)
    const was = this.grounded
    v.y -= dt * 9.81
    p.addScaledVector(v, dt)
    const floor = walkHub(this)
    this.grounded = this.tunnel ? false : this.city.collide(p, v).landed
    const h = (floor ?? this.land.ground(p.x, p.z)) + 0.018
    if (p.y <= h || (was && v.y <= 0 && p.y - h < 0.17)) {
      p.y = h
      v.y = Math.max(v.y, 0)
      this.grounded = true
    }
    if (this.grounded && this.speed > 0.12) {
      this.phase += (dt * this.speed) / mix(0.784, 1.349, clamp((this.speed - 1.76) / 3.07, 0, 1))
      if (this.phase - this.stride >= 1) {
        this.stride = Math.floor(this.phase)
        this.onStep?.(this.speed)
      }
    }
    if (!was && this.grounded) this.onStep?.(4)
    if (this.speed > 0.3) this.angle = Math.atan2(v.x, -v.z)
    this.eyeY = mix(this.eyeY, p.y, this.grounded ? 1 - Math.exp(-19 * dt) : 1)
    this.lean = mix(
      this.lean,
      this.grounded ? clamp(this.speed * 0.462, 0, 1) : 0,
      1 - Math.exp(-dt * 7),
    )
    if (this.last.distanceToSquared(p) > 12 * 12) {
      if (!inTown(p.x, p.z)) {
        this.reset()
        return
      }
      this.city.update(p)
      this.land.update(p)
      this.last.copy(p)
    }
  }
  frame(camera) {
    if (this.ride) return this.ride.frame(this, camera)
    const { p, yaw, pitch } = this
    const focus = p.clone().add(vec(0, 1.56, 0))
    const f = forward(yaw)
    const side = vec(-f.z, 0, f.x)
    const first = this.firstPerson || !!this.tunnel
    if (first) {
      camera.position.copy(p).addScaledVector(side, 0.018 * this.lean * Math.cos(this.phase * Math.PI))
      camera.position.y = this.eyeY + 1.662 + this.lean * 0.022 * Math.sin(this.phase * 6.283)
    } else {
      const offset = f.multiplyScalar(-3.25 * Math.cos(pitch)).addScaledVector(side, 0.62)
      offset.y = 0.38 - 3.25 * Math.sin(pitch)
      const distance = offset.length()
      const hit = this.city.cast(focus, offset.normalize(), distance + 0.16, 0.01)
      const available = hit ? Math.max(0.04, hit.distance - 0.155) : distance
      camera.position
        .copy(focus)
        .addScaledVector(offset, this.trains?.cameraLimit(focus, offset, available) ?? available)
      camera.position.y = Math.max(
        camera.position.y,
        this.land.ground(camera.position.x, camera.position.z) + 0.24,
      )
    }
    camera.rotation.set(first ? pitch : pitch - 0.114, -yaw, 0, 'YXZ')
    camera.fov = (first ? 67 : 68) + clamp(1.19 - camera.aspect, 0, 0.9) * 16
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    return !first && camera.position.distanceTo(focus) > 0.78
  }
}
