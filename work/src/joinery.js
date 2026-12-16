import { windowLayout } from './wallSupport.js'

// Only build close-up geometry when a district comes into view. Distances
// along each facade are in metres, using the same origin as the window atlas.
export function joinery(fronts, ground) {
  const pieces = []
  for (const f of fronts) {
    const { cx, cz, angle, level, span, H, levels, columns, width, door, seed, swatch, supports } = f
    if (Math.hypot(cx, cz) <= 265 || H < 2.25 || H > 4.95 || span < 2.15) continue
    const ux = Math.cos(angle),
      uz = -Math.sin(angle)
    const stone = swatch === 2 ? 0xbcb9af : 0xb8aa95
    const timber = [0x474b43, 0x543c34, 0x3b4a4c, 0x706553][seed % 4]
    const zinc = 0x5e6664
    // Every assembly below fits inside one tested rectangle. Embed each
    // piece by 35 mm, including the thin glazing bars and shutter hinges.
    function mount(u, y, w, h, projection, color) {
      const out = (projection - 0.035) / 2
      pieces.push([
        cx + ux * u - uz * out,
        level + y,
        cz + uz * u + ux * out,
        w,
        h,
        projection + 0.035,
        angle,
        color,
      ])
    }
    for (let row = 0; row < Math.min(5, levels); row++) {
      const { width: w, height: h, y, bottom, top } = windowLayout(span, H, swatch, row)
      for (let col = 0; col < columns; col++) {
        const u = (col + 0.5 - columns / 2) * span
        if (row === 0 && col === door) {
          if (supports(u, 0.02, H + 0.12, span * 0.96)) {
            for (const side of [-1, 1])
              mount(u + side * span * 0.449, H * 0.5 + 0.02, span * 0.055, H, 0.12, stone)
            mount(u, H + 0.06, span * 0.96, 0.11, 0.14, stone)
          }
          continue
        }
        if (!supports(u, bottom, top, w * 1.32)) continue
        const shutters =
          row > 0 && seed % 5 < 2 && span > 2.44 && f.kind !== 4 && supports(u, bottom, top, w * 2.08)
        mount(u, y + h * 0.53, w * 1.23, h * 0.057, 0.114, stone)
        mount(u, y, 0.042, h, 0.066, timber)
        for (const side of [-1, 1]) {
          mount(u + side * w * 0.526, y, w * 0.067, h * 1.03, 0.091, stone)
          if (shutters) {
            mount(u + side * w * 0.814, y, w * 0.435, h, 0.084, timber)
            for (const dy of [-0.34, 0.34])
              mount(u + side * w * 0.814, y + h * dy, w * 0.417, 0.061, 0.105, 0x373833)
          }
        }
        if (row >= 2 || row === levels - 1) mount(u, y - h * 0.51, w * 1.29, h * 0.069, 0.17, stone)
      }
    }
    // A fascia only spans solid wall. Stop downpipes at the local grade
    // rather than at the door level of a building on a hillside.
    const eave = levels * H + 0.22
    if (supports(0, eave - 0.16, eave + 0.15, width - 0.1)) {
      mount(0, eave, width - 0.1, 0.21, 0.27, stone)
      mount(0, eave + 0.078, width - 0.1, 0.104, 0.322, zinc)
    }
    const u = (width / 2 - 0.26) * (seed % 2 ? 1 : -1)
    const foot = ground(cx + ux * u - uz * 0.1, cz + uz * u + ux * 0.1) - level - 0.16
    if (eave > foot + 2 && supports(u, foot, eave, 0.168)) {
      mount(u, (foot + eave) / 2, 0.103, eave - foot, 0.137, zinc)
      for (let y = foot + 0.66; y < eave - 0.09; y += 2.65) mount(u, y, 0.154, 0.065, 0.157, 0x363f42)
    }
  }
  return pieces
}
