import * as T from 'three'
import { asTexture, canvas, rng, vec } from './utils.js'

// Jagged ribbons that always face the eye. One buffer serves all of them.
export function bolts(parent, max = 160) {
  const ctx = canvas(64, 4), glow = ctx.createLinearGradient(0, 0, 64, 0)
  for (const [at, color] of [[0, '#000'], [0.3, '#0a2450'], [0.43, '#3f8fe0'], [0.5, '#fff'], [0.57, '#3f8fe0'], [0.7, '#0a2450'], [1, '#000']]) glow.addColorStop(at, color)
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 64, 4)
  const geo = new T.BufferGeometry(), index = []
  const at = new T.BufferAttribute(new Float32Array(max * 12), 3).setUsage(T.DynamicDrawUsage)
  const uv = new Float32Array(max * 8)
  for (let i = 0; i < max; i++) {
    uv.set([0, 0, 1, 0, 0, 1, 1, 1], i * 8)
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2)
  }
  geo.setAttribute('position', at)
  geo.setAttribute('uv', new T.BufferAttribute(uv, 2))
  geo.setIndex(index)
  const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ map: asTexture(ctx), transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false }))
  mesh.frustumCulled = false
  mesh.visible = false
  parent.add(mesh)
  let n = 0
  const random = rng(4711), p = vec(), q = vec(), side = vec(), look = vec()
  return {
    mesh,
    random,
    clear() {
      n = 0
      mesh.visible = false
    },
    strike(a, b, eye, { steps = 6, jag = 0.06, width = 0.05 } = {}) {
      p.copy(a)
      for (let i = 1; i <= steps && n < max; i++, n++) {
        const k = i < steps ? jag : 0
        q.lerpVectors(a, b, i / steps)
        q.set(q.x + (random() - 0.5) * 2 * k, q.y + (random() - 0.5) * 2 * k, q.z + (random() - 0.5) * 2 * k)
        side.subVectors(q, p).cross(look.subVectors(eye, p)).normalize().multiplyScalar(width * (0.6 + 0.5 * random()))
        at.setXYZ(n * 4, p.x - side.x, p.y - side.y, p.z - side.z)
        at.setXYZ(n * 4 + 1, p.x + side.x, p.y + side.y, p.z + side.z)
        at.setXYZ(n * 4 + 2, q.x - side.x, q.y - side.y, q.z - side.z)
        at.setXYZ(n * 4 + 3, q.x + side.x, q.y + side.y, q.z + side.z)
        p.copy(q)
      }
    },
    show() {
      geo.setDrawRange(0, n * 6)
      at.needsUpdate = true
      mesh.visible = n > 0
    },
  }
}

// The current of the emergency hammer, seen on everybody it has caught.
export function shocks(scene, game, player, indoors = scene) {
  const arcs = bolts(scene), { random } = arcs
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const from = vec(), to = vec()
  let jumps = [], caught = [], wait = 0
  game.onShock = (a, others) => {
    for (const b of others) jumps.push({ a, b, age: 0 })
    for (const c of [a, ...others]) caught.push({ a: c, age: 0, time: c.shocked })
    wait = 0
  }
  const around = (out, a) => {
    const turn = random() * 7, r = 0.14 + 0.16 * random(), fallen = a.health ? 1 : Math.max(0.15, 1 - a.fall)
    return out.set(a.p.x + Math.cos(turn) * r, a.p.y + (0.25 + 1.4 * random()) * fallen, a.p.z + Math.sin(turn) * r)
  }
  return (dt, camera) => {
    if (!caught.length) return
    for (const c of [...jumps, ...caught]) c.age += dt
    jumps = jumps.filter((j) => j.age < 0.32)
    caught = caught.filter((c) => c.age < 0.35 || (c.age < c.time && c.a.health && c.a.shocked > 0))
    if (!caught.length) return arcs.clear()
    wait -= dt
    if (wait > 0) return
    // A calmer flicker for everybody who asked for less motion.
    wait = reduced ? 0.25 : 0.045
    arcs.clear()
    const home = player.school ? indoors : scene
    if (arcs.mesh.parent !== home) home.add(arcs.mesh)
    for (const { a, b } of jumps) {
      from.set(a.p.x, a.p.y + 1.1, a.p.z)
      to.set(b.p.x, b.p.y + 1.15, b.p.z)
      arcs.strike(from, to, camera.position, { steps: 12, jag: 0.1, width: 0.05 })
    }
    for (const { a, age } of caught)
      for (let i = age < 0.3 ? 4 : 2; i--; ) arcs.strike(around(from, a), around(to, a), camera.position, { steps: 7, jag: 0.055, width: 0.024 })
    arcs.show()
  }
}
