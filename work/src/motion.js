import { awakening,pod,localPod } from './awakening.js'
import { deckAt, stadiumWalk } from './arenaPlan.js'
import { mallStep } from './mallPlan.js'
import { schoolStep } from './schoolPlan.js'
import { churchStep } from './cathedralPlan.js'
import { designCourt } from './venuePlan.js'
import { walkBore, portalStarts } from './ruckhalde.js'
import { sites } from './sites'
import { walkingHeight } from './districts'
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
  ...sites,
  designCourt,
  ...portalStarts,
]
const still = vec()
export class Movement {
  constructor(city, land) {
    this.city = city
    this.land = land
    this.keys = new Set()
    this.p = vec()
    this.v = vec()
    this.last = vec()
    this.lamp = false
    this.story=awakening(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    this.podBase=land.ground(pod.x,pod.z)
    this.reset(pod)
  }
  water(x, z, from) {
    return (
      this.land.district.blocked(x, z) &&
      this.land.spans.apron(x, z) < 0.5 &&
      this.land.spans.height(x, z, from) === -Infinity
    )
  }
  reset(place = this.home) {
    const { x, z, yaw = 0, pitch = 0 } = place
    if(place!==pod)this.story.travel()
    this.school = this.mall = this.church = this.coach = null
    this.cart?.release()
    this.ride = null
    this.bore = false
    if (this.trains) this.trains.entry = null
    if (place.arrival) this.trains.skip(place.arrival.stop, place.arrival.side)
    this.clear()
    this.tunnel = place.tunnel || null
    this.p.set(x, this.tunnel?.y ?? 0, z)
    this.city.update(this.p)
    // A map tap over a roof should put the player in a neighbouring open space.
    const fit = (px, pz) => {
      if (!inTown(px, pz) || this.water(px, pz, Infinity) || this.city.roof(px, pz) != null) return false
      const terrace = deckAt(px,pz)
      if (terrace === Infinity) return false
      const q = vec(
        px,
        (terrace ?? Math.max(walkingHeight(px, pz, this.land.ground), this.land.spans.height(px, pz))) + 0.018,
        pz,
      )
      this.city.collide(q, vec())
      if (Math.hypot(q.x - px, q.z - pz) > 0.02) return false
      this.p.copy(q)
      return true
    }
    // A saved position was already walkable, even under a canopy or a bridge.
    if (place.exact) this.p.y = place.y
    else if (!this.tunnel && !fit(x, z)) {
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
    this.yaw = yaw
    this.pitch = pitch
    this.phase = this.stride = 0
    this.grounded = true
    this.v.setScalar(0)
    this.lean = this.brace = 0
    if(place===pod)this.p.y=this.podBase+.153
    this.eyeY = this.p.y
  }
  clear() {
    this.keys.clear()
  }
  turn(dx, dy) {
    this.yaw += dx * 0.0033
    this.pitch = clamp(this.pitch - dy * 0.003, -1.39, 1.44)
  }
  jump() {
    if (this.ride || this.coach || this.school || this.mall || this.church || this.cart?.held || !this.grounded || this.story.locked) return
    const {u,v}=localPod(this.p.x,this.p.z)
    if(Math.abs(u)<1.24 && v> -3.5 && v<1.2)return
    this.grounded = false
    this.v.y = 3.55
  }
  get speed() {
    return Math.hypot(this.v.x, this.v.z)
  }
  step(dt) {
    const { p, v, keys } = this
    const down = (k) => Number(keys.has(k))
    this.yaw += (down('ArrowRight') - down('ArrowLeft')) * dt * 1.62
    this.pitch = clamp(this.pitch + (down('ArrowUp') - down('ArrowDown')) * dt * 1.2, -1.39, 1.44)
    this.story.tick(dt)
    if (this.ride || this.coach || this.story.locked) return
    const dir = forward(this.yaw)
    const running = keys.has('ShiftLeft') || keys.has('ShiftRight')
    this.tripped = Math.max(0, (this.tripped || 0) - dt)
    const speed = this.tripped > 0 ? 0.35 : this.sneaking ? (running ? 2.9 : .82) : this.guarding ? 1.05 : running ? 4.83 : 1.76
    const boost = this.boost ?? 1
    const walk = dir
      .clone()
      .multiplyScalar(down('KeyW') - down('KeyS'))
      .addScaledVector(vec(-dir.z, 0, dir.x), down('KeyD') - down('KeyA'))
      .clampLength(0, 1)
      .multiplyScalar(speed * boost)
    const length = walk.length()
    if (!this.school && !this.mall && !this.church && length > 0.01 && this.grounded && !this.tunnel && !this.bore) {
      const foot = (x, z) => {
        const terrace = deckAt(x,z)
        if (terrace != null) return Number.isFinite(terrace) ? terrace : p.y
        return Math.max(this.land.spans.height(x, z, p.y), walkingHeight(x, z, this.land.ground))
      }
      const rise = foot(p.x + (walk.x * 0.92) / length, p.z + (walk.z * 0.92) / length) - foot(p.x, p.z)
      const forwardness = walk.dot(dir) / length
      const incline = clamp(rise / 0.92, -2.4, 2.4)
      const pace = (1 - clamp(rise * 0.64, -0.035, 0.23)) / Math.hypot(1, incline)
      walk.multiplyScalar(pace * (0.85 + 0.15 * forwardness))
    }
    const k = 1 - Math.exp(-dt * (this.grounded ? (length > 0.1 ? 10.8 : 14.7) : 2.35))
    v.x = mix(v.x, walk.x, k)
    v.z = mix(v.z, walk.z, k)
    if (this.school || this.mall || this.church) {
      if (this.mall) {
        this.avoidContact?.(p, v, dt)
        mallStep(this, dt)
      }
      else if (this.church) {
        this.avoidContact?.(p, v, dt)
        churchStep(this, dt)
      } else {
        this.avoidContact?.(p, v, dt)
        schoolStep(this, dt)
      }
      this.follow(dt, true)
      return
    }
    const was = this.grounded
    if (this.cart?.held) {
      this.cart.push(this, dt, {
        push: keys.has('KeyW'),
        pull: keys.has('KeyS'),
        run: keys.has('ShiftLeft') || keys.has('ShiftRight'),
      })
      this.grounded = true
      this.follow(dt, true)
      this.stream()
      return
    }
    this.avoidContact?.(p, v, dt)
    v.y -= dt * 9.81
    const oldX = p.x,
      oldZ = p.z
    p.addScaledVector(v, dt)
    this.barrier?.(p)
    const track = walkBore(this)
    if (!this.bore && !this.tunnel) this.land.spans.slide(p, v)
    if (!this.bore && this.water(p.x, p.z, p.y)) {
      // No swimming. Slide along the shore instead of walking on the surface.
      if (this.water(oldX, p.z, p.y)) {
        p.z = oldZ
        v.z = 0
      }
      if (this.water(p.x, p.z, p.y)) {
        p.x = oldX
        v.x = 0
      }
    }
    const floor = this.story.slide(p,oldX,oldZ,this.podBase) ?? track ?? walkHub(this) ?? stadiumWalk(p, oldX, oldZ, this.land.ground)
    this.grounded = this.tunnel || this.bore ? false : this.city.collide(p, v).landed
    let deck = this.land.spans.height(p.x, p.z, p.y)
    if (
      !this.bore &&
      deck < p.y - 1.6 &&
      this.land.spans.height(oldX, oldZ, p.y) >= p.y - 1.6 &&
      this.land.ground(p.x, p.z) < p.y - 1.6
    ) {
      // A railing stops a sideways step off a high viaduct.
      p.x = oldX
      p.z = oldZ
      deck = this.land.spans.height(p.x, p.z, p.y)
    }
    const h = (floor ?? Math.max(deck, walkingHeight(p.x, p.z, this.land.ground))) + 0.018
    if (p.y <= h || (was && v.y <= 0 && p.y - h < 0.17)) {
      p.y = h
      v.y = Math.max(v.y, 0)
      this.grounded = true
    }
    this.follow(dt, was)
    this.stream()
  }
  // Puts something with a position of its own on the floor, inside the walls.
  settle(body, x, y, z) {
    const { p, tunnel } = body
    this.barrier?.(p, body)
    if (!body.tunnel) this.land.spans.slide(p, still.setScalar(0))
    const floor = walkHub(body)
    if (floor == null) this.city.collide(p, still.setScalar(0))
    const h = (floor ?? Math.max(this.land.spans.height(p.x, p.z, y), walkingHeight(p.x, p.z, this.land.ground))) + 0.018
    // Wheels neither drop from a platform nor climb one.
    if (Math.abs(h - y) > 0.3) {
      p.set(x, y, z)
      body.tunnel = tunnel
    } else p.y = h
  }
  stream() {
    const { p } = this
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
  follow(dt, was) {
    const { p } = this
    // On the way up the shoulder goes beside the load, so the steps stay in view.
    const brace = this.cart?.held ? clamp(this.cart.grade * 1.5, 0, 1) : 0
    if (this.brace < 0.02) this.beside = this.room(1) >= this.room(-1) ? 1 : -1
    this.brace = mix(this.brace, brace, 1 - Math.exp(-5 * dt))
    if (this.grounded && this.speed > 0.12) {
      this.phase += (dt * this.speed) / mix(0.784, 1.349, clamp((this.speed - 1.76) / 3.07, 0, 1))
      if (this.phase - this.stride >= 1) {
        this.stride = Math.floor(this.phase)
        this.onStep?.(this.speed)
      }
    }
    if (!was && this.grounded) this.onStep?.(4)
    // Brought down by somebody, and up again.
    const low = this.tripped > 0 ? 0.62 * Math.sin(Math.min(1, this.tripped / 0.6) * Math.PI) : 0
    this.eyeY = clamp(mix(this.eyeY, p.y - low, this.grounded ? 1 - Math.exp(-17 * dt) : 1), p.y - 0.14 - low, p.y + 0.14)
    this.lean = mix(this.lean, this.grounded ? clamp(this.speed * 0.462, 0, 1) : 0, 1 - Math.exp(-dt * 7))
  }
  // How far the head can lean to one side between the walls of a passage.
  room(side) {
    const q = { p: this.p.clone(), tunnel: this.tunnel, radius: 0.2 }
    const x = Math.cos(this.yaw) * side, z = Math.sin(this.yaw) * side
    q.p.x += x * 0.62
    q.p.z += z * 0.62
    walkHub(q)
    return clamp((q.p.x - this.p.x) * x + (q.p.z - this.p.z) * z, 0, 0.62)
  }
  frame(camera) {
    if (this.ride) return this.ride.frame(this, camera)
    if (this.coach) return this.coach.frame(this, camera)
    const { p, yaw, pitch } = this
    const f = forward(yaw)
    const side = vec(-f.z, 0, f.x)
    camera.position.copy(p).addScaledVector(side, 0.018 * this.lean * Math.cos(this.phase * Math.PI))
    camera.position.y = this.eyeY + 1.662 + this.lean * 0.022 * Math.sin(this.phase * 6.283)
    // A wide blow takes the whole upper body along.
    camera.position.addScaledVector(f, this.lunge || 0)
    if (this.brace > 0.01) {
      camera.position.addScaledVector(side, this.room(this.beside) * this.beside * this.brace)
      camera.position.y += 0.26 * this.brace
    }
    const waking=(1-this.story.wake)**2
    camera.position.y-=.31*waking
    camera.rotation.set(pitch-.29*waking, -yaw, 0, 'YXZ')
    camera.fov = 67 + clamp(1.19 - camera.aspect, 0, 0.9) * 16
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
}
