import { openShells } from './hub.js'
import { roofed } from './crossings.js'

// The survey also contains suspended passages, open shelters and isolated
// roof fragments. Keep clear spans over streets and paths open.
export function seatBuildings(cell, land, obstacle) {
  if (cell.structure) return cell.structure
  const { x, z, points: p } = cell
  const posts = [],
    elevated = new Set(),
    omitted = new Set(),
    settled = []
  const state = { posts, elevated, omitted, settled }
  for (let k = 0; k < p.length; ) {
    const count = p[k++],
      bottom = p[k++],
      kind = p[k++],
      id = p[k++]
    const start = k
    k += count * 9
    if (openShells.has(id) || kind === 1 || kind === 3) continue
    // Two isolated cylinders above the hospital access road have no
    // supporting structure. Pillars here would obstruct the carriageway.
    // Covered bridges are built with their deck.
    if (id === 4873 || id === 5077 || roofed.has(id)) {
      omitted.add(id)
      continue
    }
    // The enclosed hospital skywalk rests on its two adjoining wings.
    if (id === 8042) {
      elevated.add(id)
      continue
    }
    const floor = bottom / 50
    let low = Infinity,
      high = -Infinity,
      top = floor
    const corners = new Set()
    for (let i = start; i < k; i += 3) {
      top = Math.max(top, p[i + 1] / 50)
      if (p[i + 1] !== bottom) continue
      const key = p[i] * 65536 + p[i + 2]
      if (corners.has(key)) continue
      const u = x + p[i] / 50,
        v = z + p[i + 2] / 50,
        y = land.ground(u, v)
      corners.add(key)
      high = Math.max(high, y)
      low = Math.min(low, y)
    }
    // Look under long facades too: a depression can occur between two sound corners.
    for (let i = start; i < k; i += 9) {
      const left = p[i + 1] === bottom,
        mid = p[i + 4] === bottom,
        right = p[i + 7] === bottom
      if (left + mid + right !== 2) continue
      const a = left ? i : i + 3,
        b = right ? i + 6 : i + 3
      const dx = (p[b] - p[a]) / 50,
        dz = (p[b + 2] - p[a + 2]) / 50
      const n = Math.ceil(Math.hypot(dx, dz) / 2)
      for (let j = 1; j < n; j++) {
        const y = land.ground(x + p[a] / 50 + (dx * j) / n, z + p[a + 2] / 50 + (dz * j) / n)
        low = Math.min(low, y)
        high = Math.max(high, y)
      }
    }
    if (low >= floor + 0.15) continue
    const raised = floor - high > 2 || (floor - low > 4 && top - floor < 6)
    if (!raised) {
      // Lower the common base, preserving the measured roof, entrances and silhouette.
      const newBase = Math.floor((low - 0.55) * 50)
      for (let i = start + 1; i < k; i += 3) if (p[i] === bottom) p[i] = newBase
      p[start - 3] = newBase
      settled.push(id)
      continue
    }
    // An inset barycentric point is guaranteed to lie under the real soffit.
    // Avoid using a bounding rectangle, especially for angled or concave roofs.
    const feet = []
    for (let i = start; i < k; i += 9) {
      if (p[i + 1] !== bottom || p[i + 4] !== bottom || p[i + 7] !== bottom) continue
      const tri = [i, i + 3, i + 6]
      for (const j of tri) {
        const a = tri.reduce((sum, l) => sum + p[l] * (l === j ? 0.78 : 0.11), 0)
        const b = tri.reduce((sum, l) => sum + p[l + 2] * (l === j ? 0.78 : 0.11), 0)
        const px = x + a / 50,
          pz = z + b / 50
        const y = land.ground(px, pz)
        if (
          y > floor - 0.46 ||
          land.network.sample(px, pz) >= 3 ||
          feet.some(([u, v]) => Math.hypot(u - px, v - pz) < 3.4)
        )
          continue
        feet.push([px, pz])
        obstacle(px, pz, 0.24)
        posts.push(
          [px, (floor + y - 0.39) / 2, pz, 0.36, floor - y + 0.55, 0.36, 0, 0x85817b],
          [px, floor - 0.13, pz, 0.73, 0.305, 0.73, 0, 0x474d50],
          [px, y - 0.025, pz, 0.56, 0.66, 0.56, 0, 0x636362],
        )
      }
    }
    // Discard isolated fragments over the carriageway when no support is possible.
    if (!feet.length && high < floor - 0.05) omitted.add(id)
    else elevated.add(id)
  }
  cell.structure = state
  return state
}
