import * as T from 'three'

// Indexed scanlines in LV95 metres. Only the area around the player goes to the GPU.
const rows = 7168 * 3,
  cols = 11264 * 3,
  size = 1024
const palette = [0, 0x00550000, 0x55550000, 0x00aa0000, 0x00ff0000, 0x0055bb00, 0x0055ff00, 0x005500ff]
export function networkField(data, verges, shadows = []) {
  const rowsAt = new Uint32Array(data, 0, rows + 1)
  const ends = new Uint16Array(data, rowsAt.byteLength, rowsAt[rows])
  const codes = new Uint8Array(data, rowsAt.byteLength + ends.byteLength)
  const records = new Int16Array(verges, 4)
  const lamps = new Uint32Array(verges, 0, 1)[0]
  const pixels = new Uint32Array(size * size)
  const origin = new T.Vector2(Infinity, Infinity)
  const texture = new T.DataTexture(new Uint8Array(pixels.buffer), size, size, T.RGBAFormat)
  texture.minFilter = texture.magFilter = T.LinearFilter
  function sample(x, z) {
    const u = (x + 6656) * 3,
      v = Math.floor((z + 3584) * 3)
    if (v < 0 || v >= rows || u < 0 || u >= cols) return 0
    const begin = rowsAt[v]
    let a = begin,
      b = rowsAt[v + 1]
    while (a < b) {
      const mid = (a + b) >>> 1
      if (ends[mid] <= u) a = mid + 1
      else b = mid
    }
    return a === begin ? 0 : codes[a - 1]
  }
  function update({ x, z }) {
    if (Math.max(Math.abs(x - origin.x), Math.abs(z - origin.y)) < 54) return
    origin.set(Math.round(x), Math.round(z))
    const left = (origin.x + 6656) * 3 - size / 2,
      top = (origin.y + 3584) * 3 - size / 2
    pixels.fill(0)
    for (let row = 0; row < size; row++) {
      const v = top + row
      if (v < 0 || v >= rows) continue
      for (let i = rowsAt[v]; i < rowsAt[v + 1]; i++) {
        const start = ends[i] - left
        if (start >= size) break
        if (!codes[i]) continue
        const end = Math.min(size, ends[i + 1] - left)
        if (end > 0) pixels.fill(palette[codes[i]], row * size + Math.max(0, start), row * size + end)
      }
    }
    // The survey burns the plan of a bridge into the raster. Its paint
    // belongs on the deck, so the ground below takes the cover beside it.
    for (const { a, ux, uz, half, from, to } of shadows) {
      if (Math.hypot(a[0] - origin.x, a[1] - origin.y) > to + size / 4) continue
      const point = (s, t) => [a[0] + ux * s - uz * t, a[1] + uz * s + ux * t]
      for (let s = from; s < to; s += 0.2) {
        const side = [-1, 1].map((d) => palette[sample(...point(s, d * (half + 1)))])
        for (let t = -half; t < half; t += 0.2) {
          const [px, pz] = point(s, t)
          const i = Math.floor((px + 6656) * 3 - left), j = Math.floor((pz + 3584) * 3 - top)
          if (i < 0 || j < 0 || i >= size || j >= size) continue
          const v = pixels[j * size + i]
          if ((v & 255) === 255 || ((v >>> 8) & 255) > 180) pixels[j * size + i] = side[t < 0 ? 0 : 1]
        }
      }
    }
    // Encode a subpixel dash distance in the spare channel. Paint bends with the terrain.
    for (let i = lamps * 4; i < records.length; i += 4) {
      const u = (records[i] / 4 - origin.x) * 3 + size / 2 - 0.5
      const v = (records[i + 1] / 4 - origin.y) * 3 + size / 2 - 0.5
      if (u < 7 || v < 7 || u > size - 8 || v > size - 8) continue
      const c = Math.cos(records[i + 2] / 5000),
        s = Math.sin(records[i + 2] / 5000)
      for (let j = Math.floor(v) - 6; j <= v + 6; j++)
        for (let k = Math.floor(u) - 6; k <= u + 6; k++) {
          const dx = k - u,
            dz = j - v
          const d = Math.max(Math.abs(dx * s - dz * c), Math.abs(dx * c + dz * s) - 3.9)
          const index = j * size + k
          if (d < 1.3 && (pixels[index] & 255) === 255) pixels[index] |= Math.round(255 * (1 - d / 1.3)) << 24
        }
    }
    texture.needsUpdate = true
  }
  function drawRoads(ctx, x, z, w, h, density, buildings = false) {
    // Sample the identical survey at screen resolution for both maps.
    const first = Math.max(0, Math.floor((z + 3584) * 3))
    const last = Math.min(rows, Math.ceil((z + h + 3584) * 3))
    const stride = Math.max(1, Math.ceil(3 / density))
    const left = (x + 6656) * 3,
      right = left + w * 3
    ctx.save()
    const streets = new Path2D(),
      footprints = new Path2D()

    for (let j = first; j < last; j += stride) {
      for (let i = rowsAt[j]; i < rowsAt[j + 1]; i++) {
        if (ends[i] > right) break
        if (ends[i + 1] <= left) continue
        const path = codes[i] === 7 ? streets : buildings && codes[i] === 2 ? footprints : null
        if (path) path.rect(ends[i] / 3 - 6656, j / 3 - 3584, (ends[i + 1] - ends[i]) / 3, stride / 3 + 0.06)
      }
    }
    if (buildings) {
      ctx.fillStyle = '#172837'
      ctx.translate(0.65, 1.1)
      ctx.fill(footprints)
      ctx.translate(-0.65, -1.1)
      ctx.fillStyle = '#728795'
      ctx.fill(footprints)
    }
    ctx.fillStyle = '#bacbd2'
    ctx.fill(streets)
    ctx.restore()
  }
  return { sample, drawRoads, texture, origin, update, poles: records.subarray(0, lamps * 4) }
}
