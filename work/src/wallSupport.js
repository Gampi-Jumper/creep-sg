// A facade plane can contain several separate pieces. Subtract the actual
// triangles from each proposed footprint. Testing only the centre or corners
// would miss a notch, a gap between wings, or a hole in the middle.
function area(poly) {
  let a = 0
  for (let i = 2; i < poly.length; i++) {
    const p = poly[0],
      q = poly[i - 1],
      r = poly[i]
    a += (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)
  }
  return a * 0.5
}

function subtract(poly, tri, rest) {
  // Both the projected wall triangles and the rectangle are counter-clockwise.
  for (let j = 0; j < 3; j++) {
    const a = tri[j],
      b = tri[(j + 1) % 3],
      dx = b.x - a.x,
      dy = b.y - a.y
    const inside = [],
      outside = []
    let p = poly[poly.length - 1],
      d = dx * (p.y - a.y) - dy * (p.x - a.x)
    for (const q of poly) {
      const e = dx * (q.y - a.y) - dy * (q.x - a.x)
      if (d < 0 !== e < 0) {
        const t = d / (d - e),
          at = { x: p.x + t * (q.x - p.x), y: p.y + t * (q.y - p.y) }
        inside.push(at)
        outside.push(at)
      }
      if (e < 0) outside.push(q)
      else inside.push(q)
      p = q
      d = e
    }
    if (area(outside) > 1e-9) rest.push(outside)
    if (inside.length < 3) return
    poly = inside
  }
}

// Coordinates are local metres along the wall and above its texture baseline.
// Limit the depth mismatch to the amount embedded into the wall by the mounts.
export function wallSupport({ pts, cx, cz, ux, uz, center, level }) {
  const faces = []
  for (let k = 0; k < pts.length; k += 9) {
    const tri = []
    for (let i = k; i < k + 9; i += 3) {
      const x = pts[i],
        z = pts[i + 2]
      if (Math.abs((z - cz) * ux - (x - cx) * uz) > 0.024) break
      tri.push({ x: x * ux + z * uz - center, y: pts[i + 1] - level })
    }
    if (tri.length !== 3 || area(tri) < 1e-9) continue
    const [a, b, c] = tri
    faces.push({
      tri,
      lo: Math.min(a.x, b.x, c.x),
      hi: Math.max(a.x, b.x, c.x),
      bottom: Math.min(a.y, b.y, c.y),
      top: Math.max(a.y, b.y, c.y),
    })
  }
  return (along, bottom, top, width) => {
    const lo = along - width / 2,
      hi = along + width / 2
    if (width <= 0 || top <= bottom) return false
    let gaps = [
      [
        { x: lo, y: bottom },
        { x: hi, y: bottom },
        { x: hi, y: top },
        { x: lo, y: top },
      ],
    ]
    for (const f of faces) {
      if (f.hi <= lo || f.lo >= hi || f.top <= bottom || f.bottom >= top) continue
      const rest = []
      for (const g of gaps) subtract(g, f.tri, rest)
      if (!rest.length) return true
      gaps = rest
    }
    return false
  }
}

export function windowLayout(span, H, swatch, storey) {
  const width = span * ([0, 6].includes(swatch) ? 0.412 : 0.348)
  const y = 0.24 + (storey + 0.478 - (swatch === 2 ? 0.048 : 0)) * H
  const height = H * 0.557
  return { width, y, height, bottom: y - height * 0.55, top: y + height * 0.59 }
}
