import * as T from 'three'
import { vec, up, rng, clamp } from './utils.js'

// Droplets are emitted only by confirmed contacts. Reuse one instance buffer;
// no collision or geometry work remains once the short burst is over.
// indoors gives the stage of the room the player is in, or nothing outside.
export function impacts(scene, land, game, player, indoors = () => null) {
  const random = rng(36139)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const size = reduced ? 14 : 54
  const drops = Array.from({ length: size }, () => ({ p: vec(), v: vec() }))
  const material = new T.MeshMatcapMaterial({ color: 0xffffff })
  const spray = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), material, size)
  const pose = new T.Object3D(),
    axis = vec()
  const shades = [0x790c13, 0xb31420, 0x8f0a0e, 0xc41d22, 0x5e0712].map((c) => new T.Color(c))
  for (let i = 0; i < size; i++) spray.setColorAt(i, shades[i % shades.length])
  spray.visible = false
  spray.frustumCulled = false
  spray.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(spray)

  const film = document.getElementById('spatter')
  const ctx = film.getContext('2d')
  let age = 0
  function edge(source) {
    if (reduced) return
    const w = (film.width = Math.min(1920, innerWidth))
    const h = (film.height = Math.min(1200, innerHeight))
    const scale = Math.min(w, h)
    const side =
      (source.x - player.p.x) * Math.cos(player.yaw) + (source.z - player.p.z) * Math.sin(player.yaw)
    const sign = Math.abs(side) < 0.12 ? (random() < 0.5 ? 1 : -1) : Math.sign(side)
    const y0 = (0.25 + 0.52 * random()) * h
    for (let i = 0; i < 92; i++) {
      const r = scale * (0.0017 + 0.019 * random() ** 4)
      const extent = random() ** 2
      const x = (sign < 0 ? 0 : w) - sign * scale * (0.015 + extent * 0.305)
      const y = y0 + (random() - 0.5) * scale * (0.27 + extent * 0.33)
      const lens = ctx.createRadialGradient(x, y, 0, x, y, r)
      lens.addColorStop(0, '#770a12e8')
      lens.addColorStop(0.74, '#55040bbe')
      lens.addColorStop(1, '#50071000')
      ctx.fillStyle = lens
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
      if (i % 6 === 0) {
        ctx.fillStyle = '#55040bbf'
        ctx.beginPath()
        ctx.ellipse(x, y, r * 0.54, r * (1 + random() * 2.7), sign * 1.1, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }
  game.onImpact = (p, received) => {
    if (received) return edge(p)
    const dx = player.p.x - p.x,
      dz = player.p.z - p.z
    const d = Math.max(0.1, Math.hypot(dx, dz))
    const x = dx / d,
      z = dz / d
    const height = clamp(player.eyeY + 1.64 - p.y + Math.tan(player.pitch) * d, 1, 1.48)
    const floor = p.y - 0.018
    for (const drop of drops) {
      const lateral = (random() - 0.73) * 3.65
      const toward = 0.3 + random() * 1.13
      drop.p.set(
        p.x + x * 0.26 + (random() - 0.5) * 0.12,
        p.y + height + (random() - 0.5) * 0.135,
        p.z + z * 0.26 + (random() - 0.5) * 0.12,
      )
      drop.v.set(x * toward + z * lateral, random() * 2.63 - 0.7, z * toward - x * lateral)
      if (reduced) drop.v.multiplyScalar(0.42)
      drop.radius = 0.0026 + 0.0085 * random() ** 2
      drop.end = reduced ? 0.2 : 0.23 + random() * 0.37
      drop.floor = floor
    }
    age = 0
    const home = indoors(player) || scene
    if (spray.parent !== home) home.add(spray)
    spray.visible = true
  }

  return (dt) => {
    film.hidden = !game.hurt || reduced
    if (!film.hidden) {
      const t = 1 - game.hurt / 0.56
      film.style.opacity = String(Math.min(1, (1 - t) * 1.43))
      film.style.transform = 'translateY(' + t * t * 8 + 'px)'
    }
    if (!spray.visible) return
    age += dt
    let count = 0
    for (const drop of drops) {
      if (age >= drop.end || drop.p.y < drop.floor) continue
      const { p, v, radius } = drop
      p.addScaledVector(v, dt)
      v.y -= dt * 9.81
      v.multiplyScalar(Math.exp(-1.45 * dt))
      // Keep a drop near the lens from obscuring the target.
      const distance = Math.hypot(p.x - player.p.x, p.z - player.p.z)
      const r = radius * Math.min(1, (drop.end - age) * 8, distance * 2)
      pose.position.copy(p)
      pose.quaternion.setFromUnitVectors(up, axis.copy(v).normalize())
      pose.scale.set(r, r * (1 + v.length() * 1.06), r)
      pose.updateMatrix()
      spray.setMatrixAt(count++, pose.matrix)
    }
    spray.count = count
    spray.visible = count > 0
    spray.instanceMatrix.needsUpdate = true
  }
}
