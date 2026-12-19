import { worn } from './wear'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { rng, vec, group, matte, canvas, asTexture, mesh } from './utils'

export const steel = matte(0xb3b9b9, { emissive: 0x11171b }),
  white = matte(0xf2f1ea, { emissive: 0x1d2326 }),
  dark = matte(0x303c43),
  rubber = matte(0x15191c),
  red = matte(0xc62e29, { emissive: 0x360404 }),
  wood = matte(0x925a39),
  stone = matte(0x8d8a84),
  line = matte(0xe3dbbe),
  slate = matte(0x51565c),
  gold = matte(0xffba36),
  blue = matte(0x142748)
export const glass = matte(0x87bace, {
  emissive: 0x2f4d51,
  side: T.DoubleSide,
  transparent: true,
  opacity: 0.34,
  depthWrite: false,
  forceSinglePass: true,
})
export const light = new T.MeshBasicMaterial({ color: 0xfff6d9 }),
  ice = new T.MeshBasicMaterial({ color: 0xaccacc }),
  warm = new T.MeshBasicMaterial({ color: 0xeeaa5a })
const cube = new T.BoxGeometry(),
  tube = new T.CylinderGeometry(1, 1, 1, 10)
export function part(g, x = 0, y = 0, z = 0, a = 0) {
  const p = group(g, x, y, z)
  p.rotation.y = a
  return p
}
export function block(g, m, x, y, z, w, h, d) {
  const b = mesh(g, cube, m, x, y, z)
  b.scale.set(w, h, d)
  return b
}
export function rod(g, m, a, b, r = 0.04, sides = 10) {
  const u = vec(...a),
    v = vec(...b),
    o = mesh(g, sides === 10 ? tube : new T.CylinderGeometry(1, 1, 1, sides), m)
  o.position.lerpVectors(u, v, 0.5)
  o.scale.set(r, u.distanceTo(v), r)
  o.quaternion.setFromUnitVectors(vec(0, 1, 0), v.sub(u).normalize())
  return o
}
export function panel(g, m, ...points) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
  geo.setIndex([0, 1, 2, 0, 2, 3])
  geo.computeVertexNormals()
  return mesh(g, geo, m)
}
export function bench(kit, g, x, z, a = 0, y = 0) {
  const b = part(g, x, y, z, a)
  for (let i = 0; i < 5; i++) block(b, wood, 0, 0.45, -0.19 + i * 0.097, 2.55, 0.048, 0.086)
  for (let i = 0; i < 3; i++) block(b, wood, 0, 0.62 + i * 0.111, -0.233 - i * 0.016, 2.55, 0.094, 0.039)
  for (const s of [-0.93, 0.93]) {
    block(b, dark, s, 0.18, 0, 0.095, 0.49, 0.4)
    rod(b, steel, [s, 0.3, -0.165], [s, 0.911, -0.265], 0.032)
    rod(b, steel, [s, 0.66, -0.19], [s, 0.66, 0.2], 0.023)
    rod(b, steel, [s, 0.45, 0.2], [s, 0.66, 0.2], 0.023)
  }
  for (const s of [-1, -0.5, 0, 0.5, 1]) kit.solid(b, s, 0, 0.26)
}

// Distress the artwork in its own atlas cell, so the print stays registered
// to moving destination boards too. Preserve the contrast of wayfinding text.
function weatherPrint(c, title, slot) {
  const poster = title.includes('|') && !title.includes(' | ')
  const vehicle = title === 'Appenzeller Bahnen' || title === 'VBSG'
  const electronic = title.startsWith('S2')
  const r = rng(1847 + slot * 611)
  c.save()
  c.translate((slot % 8) * 512, Math.floor(slot / 8) * 128)
  c.beginPath()
  c.rect(0, 0, 512, 128)
  c.clip()
  if (electronic) {
    c.fillStyle = '#040c1b46'
    for (let y = 2; y < 128; y += 4) c.fillRect(0, y, 512, 1)
  } else {
    const fade = c.createLinearGradient(0, 0, 0, 128)
    fade.addColorStop(0, '#15151099')
    fade.addColorStop(0.34, vehicle ? '#240b0c78' : '#14190f14')
    fade.addColorStop(0.79, vehicle ? '#130e0c7f' : '#21160c24')
    fade.addColorStop(1, '#21190c8f')
    c.fillStyle = fade
    c.fillRect(0, 0, 512, 128)
    for (let j = 0; j < (vehicle || poster ? 690 : 145); j++) {
      c.fillStyle = r() > 0.51 ? '#191e1970' : '#e1d6bb40'
      c.fillRect(512 * r(), 128 * r(), 0.8 + 3 * r(), 1 + r() * 2.6)
    }
    for (let j = 0; j < 31; j++) {
      c.fillStyle = '#24190933'
      c.fillRect(r() * 512, 0, 1 + 4 * r(), 5 + r() ** 3 * 81)
    }
    if (poster) {
      for (let i = 0; i < 3; i++) {
        const y = r() * 107
        c.fillStyle = i === 0 ? '#452b22' : '#b9ae8f'
        c.beginPath()
        c.moveTo(0, 128)
        for (let x = 0; x <= 512; x += 11) c.lineTo(x, y + 0.112 * x + r() * 7)
        c.lineTo(0, y + 28)
        c.fill()
      }
    }
  }
  c.restore()
}

// One shared hand-lettered atlas per district, one draw per hardware finish.
export function transitKit(scene, land, city, bulbs, rows = 16) {
  const root = group(scene),
    ctx = canvas(4096, rows * 128),
    atlas = new Map()
  const labels = new T.MeshBasicMaterial({ map: asTexture(ctx) })
  const position = (obj, x, y, z) => obj.localToWorld(vec(x, y, z))
  function ground(obj, x, z) {
    const p = position(obj, x, 0, z)
    return land.ground(p.x, p.z) - p.y
  }
  function solid(obj, x, z, r) {
    const p = position(obj, x, 0, z)
    city.obstacle(p.x, p.z, r)
  }
  function bulb(obj, x, y, z, level = 28, tint = 0xffdfb4, fadePhase = null) {
    const p = position(obj, x, y, z)
    bulbs.push({ position: p, level, axis: vec(), tint, fadePhase, underground: p.x < -390 && p.y < 18.2 })
    return bulbs.at(-1)
  }
  function sign(g, x, y, z, w, h, title, angle = 0, bg = '#0a285b', ink = '#f3f7fd') {
    const id = [title, bg, ink, Math.round((w / h) * 10)].join('|')
    if (!atlas.has(id)) {
      const slot = atlas.size
      if (slot >= rows * 8) throw new Error('Schilderatlas voll')
      atlas.set(id, slot)
      ctx.save()
      ctx.translate((slot % 8) * 512, Math.floor(slot / 8) * 128)
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, 512, 128)
      ctx.scale((4 * h) / w, 1)
      const width = (128 * w) / h
      ctx.fillStyle = ink
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'center'
      if (title === '◷') {
        ctx.translate(width / 2, 64)
        for (let i = 0; i < 60; i++) {
          ctx.rotate(Math.PI / 30)
          ctx.fillRect(i % 5 ? -1 : -2.5, 44 + (i % 5 ? 9 : 0), i % 5 ? 2 : 5, i % 5 ? 5 : 15)
        }
        ctx.rotate(-0.73)
        ctx.fillRect(-3, -34, 6, 42)
        ctx.rotate(2)
        ctx.fillRect(-2, -48, 4, 57)
        ctx.fillStyle = '#cf2520'
        ctx.rotate(1.5)
        ctx.fillRect(-1, -52, 2, 58)
      } else {
        const rows = title.split('|')
        ctx.font = 'bold ' + Math.floor(83 / rows.length) + 'px Arial'
        rows.forEach((row, i) =>
          ctx.fillText(
            row,
            width / 2,
            66 + ((i - (rows.length - 1) * 0.5) * 106) / rows.length,
            width * 0.917,
          ),
        )
      }
      ctx.restore()
      weatherPrint(ctx, title, slot)
    }
    const index = atlas.get(id)
    const plane = title === '◷' ? new T.CircleGeometry(w / 2, 48) : new T.PlaneGeometry(w, h)
    const uv = plane.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(
        i,
        ((index % 8) + 0.008 + 0.984 * uv.getX(i)) / 8,
        1 - (Math.floor(index / 8) + 0.024 + 0.952 * (1 - uv.getY(i))) / rows,
      )
    mesh(g, plane, labels, x, y, z).rotation.y = angle
  }
  function finish(branch = root) {
    branch.updateMatrixWorld(true)
    const grouped = new Map(),
      singles = new Map()
    branch.traverse((b) => {
      if (!b.isMesh) return
      const m = b.material
      if (m.isMeshLambertMaterial) worn(m, m.transparent ? 'glass' : 'metal')
      if (b.geometry === cube || b.geometry === tube) {
        const id = b.geometry.id + ':' + m.id
        if (!grouped.has(id)) grouped.set(id, { g: b.geometry, m, items: [] })
        grouped.get(id).items.push(b.matrixWorld)
      } else {
        if (!singles.has(m)) singles.set(m, [])
        singles.get(m).push(b.geometry.applyMatrix4(b.matrixWorld))
      }
    })
    branch.clear()
    for (const { g, m, items } of grouped.values()) {
      const batch = new T.InstancedMesh(g, m, items.length)
      items.forEach((mat, i) => batch.setMatrixAt(i, mat))
      batch.receiveShadow = true
      branch.add(batch)
    }
    for (const [m, b] of singles) {
      const o = mesh(branch, mergeGeometries(b), m)
      o.castShadow = false
    }
    return branch
  }
  return { root, solid, bulb, ground, sign, finish }
}
