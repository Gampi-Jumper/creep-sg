import { part, block, steel, white, dark, light, slate, glass } from './transitKit'
export function stop(kit, g, x, z, letter, a = 0) {
  const b = part(g, x, kit.ground(g, x, z), z, a)
  const name = letter ? 'St. Gallen, Bahnhof' : 'Marktplatz / Bohl'
  block(b, steel, 0, 1.52, 0, 0.15, 3.21, 0.082)
  block(b, dark, 0, 0.111, 0, 0.28, 0.382, 0.296)
  block(b, dark, 0, 2.905, 0, 2.22, 0.768, 0.205)
  block(b, light, 0, 3.302, 0, 2.211, 0.038, 0.201)
  block(b, white, 0, 1.61, 0, 0.67, 1.19, 0.093)
  for (const dir of [0, Math.PI]) {
    const front = part(b, 0, 0, 0, dir)
    kit.sign(front, 0.212, 3.091, 0.108, 1.763, 0.304, name, 0, '#c9cdcd', '#162734')
    kit.sign(front, -0.877, 3.091, 0.109, 0.393, 0.308, letter || 'AB', 0, '#a32425')
    kit.sign(
      front,
      0,
      2.728,
      0.108,
      2.19,
      0.389,
      letter ? 'Bus     Bahnhofplatz' : 'S21    Trogen       1    Stephanshorn',
      0,
      '#131c1e',
      '#ffbe50',
    )
    kit.sign(front, 0, 2.086, 0.055, 0.623, 0.165, 'Fahrplan', 0, '#992b27')
    for (let j = 0; j < 3; j++) {
      block(front, slate, (j - 1) * 0.193, 1.53, 0.053, 0.176, 0.83, 0.014)
      for (let k = 0; k < 22; k++)
        block(front, white, (j - 1) * 0.193, 1.928 - k * 0.036, 0.063, 0.173, 0.026, 0.006)
    }
    block(front, glass, 0, 1.61, 0.076, 0.676, 1.21, 0.014)
  }
  kit.solid(b, 0, 0, 0.231)
}

export function strip(kit, g, x, z, w, d, m, a = 0) {
  const f = part(g, x, 0, z, a)
  const n = Math.ceil(w / 0.84)
  for (let i = 0; i < n; i++) {
    const x0 = -w / 2 + (i * w) / n,
      x1 = x0 + w / n,
      h0 = kit.ground(f, x0, 0),
      h1 = kit.ground(f, x1, 0)
    const b = block(
      f,
      m,
      (x0 + x1) / 2,
      0.021 + (h0 + h1) / 2,
      0,
      Math.hypot(x1 - x0, h1 - h0) + 0.002,
      0.021,
      d,
    )
    b.rotation.z = Math.atan2(h1 - h0, x1 - x0)
  }
}
