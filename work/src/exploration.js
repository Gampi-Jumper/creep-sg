// Explored parts of the city as a bit grid of 40 m cells in local LV95 metres.
// It covers the same rectangle as the relief image and is stored with the save slot.
const cell = 40, left = -7200, top = -4600
export const columns = 325, rows = 225
export const mapArea = [left, top, columns * cell, rows * cell]
// Wider than the mini-map, so a walk leaves a visible trail on the whole-city view.
export const sight = 200

export function exploration() {
  let bits = new Uint8Array(Math.ceil(columns * rows / 8))
  let text = null
  let revision = 0
  const has = (u, v) => {
    const i = v * columns + u
    return (bits[i >> 3] >> (i & 7)) & 1
  }
  // Visits the cells whose centre lies in the circle. Stops when f returns true.
  function around(x, z, r, f) {
    const u1 = Math.min(columns - 1, Math.floor((x + r - left) / cell))
    const v1 = Math.min(rows - 1, Math.floor((z + r - top) / cell))
    for (let v = Math.max(0, Math.floor((z - r - top) / cell)); v <= v1; v++)
      for (let u = Math.max(0, Math.floor((x - r - left) / cell)); u <= u1; u++) {
        const dx = left + (u + 0.5) * cell - x, dz = top + (v + 0.5) * cell - z
        if (dx * dx + dz * dz <= r * r && f(u, v)) return true
      }
    return false
  }
  return {
    get revision() {
      return revision
    },
    has: (u, v) => !!has(u, v),
    visit(x, z) {
      around(x, z, sight, (u, v) => {
        if (has(u, v)) return
        const i = v * columns + u
        bits[i >> 3] |= 1 << (i & 7)
        text = null
        revision++
      })
    },
    // Without a radius this is the cell below the point.
    known(x, z, r = 0) {
      const u = Math.floor((x - left) / cell), v = Math.floor((z - top) / cell)
      if (u >= 0 && v >= 0 && u < columns && v < rows && has(u, v)) return true
      return r > 0 && around(x, z, r, has)
    },
    // Games saved before the map existed, or with damaged data, start unexplored.
    load(saved) {
      const next = new Uint8Array(bits.length)
      try {
        const raw = atob(saved)
        if (raw.length === next.length) for (let i = 0; i < raw.length; i++) next[i] = raw.charCodeAt(i)
      } catch {}
      bits = next
      text = null
      revision++
    },
    save() {
      return (text ??= btoa(String.fromCharCode(...bits)))
    },
  }
}
