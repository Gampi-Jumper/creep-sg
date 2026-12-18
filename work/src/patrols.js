import { pod } from './awakening.js'
import { rng } from './utils.js'

export const kinds = 9
export const newSeed = () => Math.floor(Math.random() * 2 ** 31)

// Scatters infected along the surveyed street names, denser in the old town.
// The same seed always gives the same order, so a save only stores the seed
// and the numbers of the defeated ones.
export function patrols(seed, streets) {
  const random = rng(seed)
  for (let i = 0; i < 5; i++) random()
  const order = streets.map(([x, z]) => ({ x, z, rank: random() })).sort((a, b) => a.rank - b.rank)
  const size = 120
  const grid = new Map()
  const near = (x, z, r) => {
    const u = Math.floor(x / size), v = Math.floor(z / size)
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const p of grid.get(u + i + ',' + (v + j)) || []) if (Math.hypot(p.x - x, p.z - z) < r) return true
    return false
  }
  const result = []
  for (const { x, z } of order) {
    const outskirts = Math.min(1, Math.max(0, (Math.hypot(x, z) - 600) / 1400))
    if (Math.hypot(x - pod.x, z - pod.z) < 60 || near(x, z, 65 + 55 * outskirts)) continue
    const cell = Math.floor(x / size) + ',' + Math.floor(z / size)
    if (!grid.has(cell)) grid.set(cell, [])
    grid.get(cell).push({ x, z })
    const angle = random() * Math.PI * 2, shift = random() * 9
    const one = { x: x + Math.cos(angle) * shift, z: z + Math.sin(angle) * shift, kind: Math.floor(random() * kinds), wild: true }
    result.push(one)
    // Every fifth place has a second one of another kind.
    if (random() < 0.2)
      result.push({ ...one, x: one.x - Math.cos(angle) * 4.5, z: one.z - Math.sin(angle) * 4.5, kind: (one.kind + 1 + Math.floor(random() * (kinds - 1))) % kinds })
  }
  return result
}
