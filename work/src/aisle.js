// Coordinates in metres along the aisle (+x), across it (+z to the right).
// The same dimensions drive motion, contact shadows and the mini-map.
const sizes = {
  trolley: [0.58, 1.13],
  crate: [0.55, 0.96],
  kneeler: [0.82, 0.88],
}
export const stand = { pivot: 0.7, radius: 0.195, height: 1.135, arm: 0.335 }
export const tipTime = 1.18

export function aisleRoute(random) {
  const side = random() < 0.5 ? 1 : -1
  const kinds =
    random() < 0.5
      ? ['trolley', 'crate', 'kneeler', 'stand', 'trolley', 'kneeler', 'crate']
      : ['kneeler', 'trolley', 'crate', 'stand', 'crate', 'trolley', 'kneeler']
  return [-39.8, -36.97, -34.12, -30.8, -27.43, -24.6, -21.88].map((x, i) => {
    const kind = kinds[i],
      s = i % 2 ? -side : side
    const [depth, width] = sizes[kind] || [stand.arm * 2, stand.radius * 2]
    const z = s * (kind === 'stand' ? stand.pivot + stand.radius : 0.91 + 0.15 * random() - width / 2)
    return { x, z, kind, side: s, depth, width, center: z, spent: false, touched: false, elapsed: 0, angle: 0 }
  })
}

export function tipStand(h, dt, at, chime) {
  if (!dt || h.landed || (!h.elapsed && (Math.abs(at.x - h.x) > 1.76 || Math.abs(at.z) > 1.65))) return
  if (!h.elapsed) chime('rattle')
  const old = h.elapsed
  h.elapsed += dt
  const t = h.elapsed
  if (t < 0.49) {
    h.angle = 0.045 * (1 - Math.cos(t * 25))
  } else if (t < tipTime) {
    const k = (t - 0.49) / (tipTime - 0.49)
    h.angle = 0.008 + (Math.PI * 0.5 - 0.008) * (0.17 * k + 0.83 * k * k)
  } else {
    if (old < tipTime) {
      chime('brass')
      chime('thud')
    }
    const after = t - tipTime
    // Two small rebounds, settling back onto the rim and the foot.
    h.angle =
      Math.PI * 0.5 -
      (after < 0.18
        ? 0.11 * Math.sin((after * Math.PI) / 0.18)
        : after < 0.29
          ? 0.036 * Math.sin(((after - 0.18) * Math.PI) / 0.11)
          : 0)
    if (after >= 0.29) h.landed = true
  }
  h.impact = t >= tipTime
  const reach = stand.height * Math.sin(h.angle)
  const back = stand.radius * 2 * Math.cos(h.angle)
  h.center = h.side * (stand.pivot + (back - reach) * 0.5)
  h.width = reach + back
}

// Sweep the player's round footprint past the furniture one axis at a time.
// A contact counts once. The solid stays in the way even after it has rattled.
const radius = 0.235
function clearance(offset, half) {
  const d = Math.max(0, Math.abs(offset) - half)
  return d >= radius ? 0 : Math.sqrt(radius * radius - d * d)
}
export function slidePast(hazards, from, to) {
  for (const h of hazards) {
    const dx = h.depth / 2,
      dz = h.width / 2
    if (Math.abs(to.x - h.x) >= dx + radius || Math.abs(to.z - h.center) >= dz + radius) continue
    const xGap = clearance(from.z - h.center, dz)
    if (xGap && Math.abs(to.x - h.x) < dx + xGap) {
      // A falling stand can catch a stationary player. Keep them on their side.
      to.x = h.x + (from.x > h.x ? 1 : -1) * (dx + xGap + 0.0001)
      h.touched = true
    }
    const zGap = clearance(to.x - h.x, dx)
    if (zGap && Math.abs(to.z - h.center) < dz + zGap) {
      to.z = h.center + (from.z > h.center ? 1 : -1) * (dz + zGap + 0.0001)
      h.touched = true
    }
  }
  return to
}
