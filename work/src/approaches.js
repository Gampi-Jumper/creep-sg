// Spatially local height correction at the two banks. Do not fill the valley
// below the span, even for a long, high viaduct.
const key = (x, z) => Math.floor(x / 32) * 2048 + Math.floor(z / 32)
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
export function approaches() {
  const grid = new Map(),
    spans = new Map(),
    seams = []
  // Index only ground near a deck. Keep the lower level below the deck
  // when a coarse hillside raster spans a cutting or an underpass.
  function span(bounds, points, plane) {
    const entry = { points, plane }
    for (let i = Math.floor((bounds.min.x - 4) / 32); i <= Math.floor((bounds.max.x + 4) / 32); i++)
      for (let j = Math.floor((bounds.min.z - 4) / 32); j <= Math.floor((bounds.max.z + 4) / 32); j++) {
        const k = i * 2048 + j
        if (!spans.has(k)) spans.set(k, [])
        spans.get(k).push(entry)
      }
  }
  function clearDeck(x, z, h, id, ramp = 0) {
    const nearby = spans.get(id)
    if (!nearby) return h
    for (const { points, plane } of nearby) {
      const n = plane.normal
      const y = -(n.x * x + n.z * z + plane.constant) / n.y - 0.045
      if (h <= y) continue
      let inside = false,
        best = 16
      for (let j = 0, i = points.length - 1; j < points.length; i = j++) {
        const a = points[i],
          b = points[j],
          dx = b.x - a.x,
          dz = b.z - a.z
        if (a.z > z !== b.z > z && x < a.x + (dx * (z - a.z)) / dz) inside = !inside
        const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)))
        best = Math.min(best, (x - a.x - t * dx) ** 2 + (z - a.z - t * dz) ** 2)
      }
      if (inside) h = y
      else if (best < 16) h -= (h - y) * (1 - ramp) * (1 - ease((Math.sqrt(best) - 0.5) / 3.5))
    }
    return h
  }
  function add(a, b, plane, outX, outZ, ground) {
    const dx = b.x - a.x,
      dz = b.z - a.z,
      len = Math.hypot(dx, dz)
    if (len < 0.01) return
    const ux = dx / len,
      uz = dz / len
    const sign = ux * outZ - uz * outX > 0 ? 1 : -1
    const nx = -uz * sign,
      nz = ux * sign
    const mx = (a.x + b.x) / 2,
      mz = (a.z + b.z) / 2
    const gap = Math.abs((a.y + b.y) / 2 - ground(mx + nx * 2, mz + nz * 2))
    // Sample the road beyond the bank. Ease toward the grade of that
    // road, not a horizontal extension of the slab across a steep slope.
    const mid = (a.y + b.y) / 2
    const n = plane.normal,
      slope = -(n.x * nx + n.z * nz) / n.y
    let reach = Math.min(28, 10 + gap * 4)
    const diff = (d) => ground(mx + nx * d, mz + nz * d) - mid - slope * d
    while (reach < 30 && Math.abs(diff(reach)) > reach * 0.24) reach += 2
    const rise = Math.max(-0.28, Math.min(0.28, diff(reach) / reach))
    const edge = { a, b, len, ux, uz, nx, nz, plane, reach, rise }
    seams.push(edge)
    for (
      let i = Math.floor((Math.min(a.x, b.x) - reach - 6) / 32);
      i <= Math.floor((Math.max(a.x, b.x) + reach + 6) / 32);
      i++
    )
      for (
        let j = Math.floor((Math.min(a.z, b.z) - reach - 6) / 32);
        j <= Math.floor((Math.max(a.z, b.z) + reach + 6) / 32);
        j++
      ) {
        const k = i * 2048 + j
        if (!grid.has(k)) grid.set(k, [])
        grid.get(k).push(edge)
      }
  }
  function grade(x, z, h) {
    const id = key(x, z),
      edges = grid.get(id)
    if (!edges) return clearDeck(x, z, h, id)
    let weight = 0,
      level = 0,
      total = 0
    for (const { a, ux, uz, nx, nz, len, plane, reach, rise } of edges) {
      const dx = x - a.x,
        dz = z - a.z,
        d = dx * nx + dz * nz
      if (d < -3.8 || d > reach) continue
      const t = dx * ux + dz * uz
      const side = Math.max(0, -t, t - len)
      if (side > 5) continue
      const w =
        (1 - ease((side - 0.45) / 4.55)) * (1 - ease((Math.abs(d) - 0.85) / ((d < 0 ? 3.8 : reach) - 0.85)))
      if (w <= 0) continue
      const n = plane.normal
      const y = -(n.x * x + n.z * z + plane.constant) / n.y
      // Keep a narrow expansion joint below the deck to prevent z-fighting.
      const importance = (w * w) / (0.0025 + side * side + d * d)
      weight = Math.max(weight, w)
      total += importance
      level += (y - 0.026 + rise * Math.max(0, d - 0.35)) * importance
    }
    return clearDeck(x, z, total ? h + (level / total - h) * weight : h, id, weight)
  }
  // Keep the short paved landing continuous even when a water polygon
  // runs right up to the joint. The shoulders retain their surveyed cover.
  function apron(x, z) {
    const edges = grid.get(key(x, z))
    if (!edges) return 0
    let a = 0
    for (const e of edges) {
      const dx = x - e.a.x,
        dz = z - e.a.z
      const d = dx * e.nx + dz * e.nz,
        t = dx * e.ux + dz * e.uz
      if (d < -1 || d > 5 || t < -0.25 || t > e.len + 0.25) continue
      a = Math.max(a, (1 - ease((d - 2) / 3)) * ease((Math.min(t, e.len - t) + 0.25) * 2))
    }
    return a
  }
  return { add, grade, seams, span, apron }
}
