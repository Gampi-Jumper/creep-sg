import * as T from 'three'
import { rng, canvas, TAU } from './utils'

// Banks of low vapour drifting around the player.
export function vapour(scene, land) {
  const random = rng(74153)
  // Low vapour has a separate speed and scale from the background haze.
  const tex = canvas(256)
  const id = tex.createImageData(256, 256)
  const f = new Float32Array(65536)
  for (let r = 4; r <= 128; r *= 2) {
    const field = Array.from({ length: r * r }, () => random())
    for (let i = 0; i < 65536; i++) {
      let u = ((i % 256) * r) / 256,
        v = ((i >> 8) * r) / 256,
        x = Math.floor(u),
        y = Math.floor(v)
      u -= x
      v -= y
      u = u * u * (3 - 2 * u)
      v = v * v * (3 - 2 * v)
      const x1 = (x + 1) % r,
        y1 = (y + 1) % r
      f[i] +=
        Math.pow(4 / r, 0.71) *
        ((1 - v) * ((1 - u) * field[y * r + x] + u * field[y * r + x1]) +
          v * ((1 - u) * field[y1 * r + x] + u * field[y1 * r + x1]))
    }
  }
  for (let i = 0; i < 65536; i++) {
    let x = (i % 256) / 128 - 1,
      y = (i >> 8) / 128 - 1
    const a = Math.pow(Math.max(0, 1 - x * x - y * y), 2) * Math.max(0, f[i] - 0.77)
    id.data.set([255, 255, 255, Math.min(255, 222 * a)], i * 4)
  }
  tex.putImageData(id, 0, 0)
  const cloud = new T.CanvasTexture(tex.canvas)
  const mist = []
  for (let i = 0; i < 72; i++) {
    const m = new T.Sprite(
      new T.SpriteMaterial({
        map: cloud,
        color: 0x88a6bb,
        transparent: true,
        depthWrite: false,
        fog: false,
      }),
    )
    m.scale.set(9 + random() * 23, 1.7 + random() * 4.2, 1)
    m.renderOrder = 4
    scene.add(m)
    mist.push({ m, x: random() * 120, z: random() * 120, phase: random() * TAU })
  }
  return (p, t, indoor) => {
    for (const b of mist) {
      const { m, phase } = b
      m.visible = !indoor
      if (indoor) continue
      const ox = T.MathUtils.euclideanModulo(b.x - p.x - t * 0.32, 120) - 60
      const oz = T.MathUtils.euclideanModulo(b.z - p.z + Math.cos(phase + t * 0.09) * 1.3, 120) - 60
      const x = p.x + ox,
        z = p.z + oz,
        d = Math.hypot(ox, oz)
      m.position.set(x, land.ground(x, z) + 0.83 + 0.44 * Math.sin(t * 0.35 + phase), z)
      m.material.opacity =
        0.163 * T.MathUtils.smoothstep(d, 3, 12) * (1 - T.MathUtils.smoothstep(d, 46, 60))
    }
  }
}
