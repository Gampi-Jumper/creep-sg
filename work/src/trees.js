import { inCourt } from './venuePlan.js'
import {nearRail} from './railBed'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { rng, canvas, asTexture, vec, tube, matte } from './utils'

// Crown clusters use the same cutout in the colour and depth passes.
export function spray() {
  const c = canvas(512),
    r = rng(735)
  c.translate(256, 256)
  for (let i = 0; i < 330; i++) {
    const a = r() * Math.PI * 2,
      d = Math.sqrt(r()) * 189 * (0.83 + 0.16 * Math.cos(a * 7))
    const x = d * Math.cos(a),
      y = d * Math.sin(a)
    const tone = 1.0 - 0.34 * (d / 185) + r() * 0.28
    for (let j = 0; j < 98; j++) {
      const angle = r() * 6.283,
        offset = r() ** 0.66 * 50
      const px = x + offset * Math.cos(angle),
        py = y + offset * Math.sin(angle)
      const l = (0.48 + r() * 0.55) * tone
      c.fillStyle = 'rgb(' + [178 * l, 207 * l, 122 * l].join(',') + ')'
      c.beginPath()
      c.ellipse(px, py, 2 + r() * 4, 2 + r() * 2.5, r() * 3.14, 0, 6.29)
      c.fill()
    }
  }
  return asTexture(c)
}
function canopyModel(close) {
  const r = rng(34021)
  const parts = []
  function sprayAt(x, y, z, w, h, a, tilt) {
    const g = new T.PlaneGeometry(w, h, close ? 3 : 1, close ? 3 : 1)
      .rotateX(tilt)
      .rotateY(a)
      .translate(x, y, z)
    const { normal, position } = g.attributes
    const v = vec()
    for (let i = 0; i < normal.count; i++) {
      v.fromBufferAttribute(position, i)
      v.y = (v.y - 0.54) * 1.27 + 0.16
      v.normalize()
      normal.setXYZ(i, v.x, v.y, v.z)
    }
    parts.push(g)
  }
  for (let k = 0; k < 3; k++) sprayAt(0, 0.618, 0, 1.12, 0.872, k * 1.047, k % 2 === 0 ? -0.22 : 0.31)
  sprayAt(0, 0.72, 0, 1.1, 1.05, 0, -1.57)
  if (close) {
    for (let j = 0; j < 15; j++) {
      const angle = j * 2.4
      const d = 0.19 + r() * 0.13
      sprayAt(
        d * Math.cos(angle),
        0.42 + r() * 0.39,
        d * Math.sin(angle),
        0.45 + r() * 0.24,
        0.39 + r() * 0.15,
        1.57 - angle,
        r() * 1.54 - 0.97,
      )
    }
  }
  return mergeGeometries(parts)
}
function branches() {
  const parent = new T.Group(),
    mat = matte(0x574331)
  tube(parent, mat, vec(0, -0.03, 0), vec(0.013, 0.64, 0), 0.027, 0.007, 7)
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4
    tube(
      parent,
      mat,
      vec(0, 0.21 + i * 0.033, 0),
      vec(0.245 * Math.sin(a), 0.44 + i * 0.036, 0.23 * Math.cos(a)),
      0.014,
      0.003,
      5,
    )
  }
  parent.updateMatrixWorld()
  return mergeGeometries(parent.children.map((m) => m.geometry.applyMatrix4(m.matrixWorld)))
}
// The rail index answers up to 6 m. Wider crowns also ask from points further out.
function overTrack(x, z, r) {
  if (nearRail(x, z, Math.min(5.9, r))) return true
  for (let i = 0; r > 5.9 && i < 12; i++) {
    const a = (i * Math.PI) / 6
    if (nearRail(x + Math.cos(a) * (r - 5.9), z + Math.sin(a) * (r - 5.9), 5.9)) return true
  }
  return false
}
export function trees(scene, ground, wood, dense, district, soffit = () => Infinity) {
  const sites = new Map()
  function append(x, z, h, w) {
    if (inCourt(x,z)) return
    // Crowns keep clear of the passing tram.
    if (overTrack(x,z,1.75+w*.56)) return
    if (district.paved(x,z) || Math.hypot(x-454,z+386)<6) return
    // No crowns through a bridge deck.
    const under = soffit(x, z, 0.8 + w * 0.4)
    if (under < Infinity && ground(x, z) + h > under - 1.2) return
    const k = Math.floor(x / 200) * 1000 + Math.floor(z / 200)
    if (!sites.has(k)) sites.set(k, [])
    sites.get(k).push(x, z, h, w)
  }
  const raw = new Int16Array(wood),
    peaks = new Int16Array(dense)
  const rs = rng(829776)
  for (let i = 0; i < raw.length; i += 2) {
    const x = raw[i],
      z = raw[i + 1]
    if (x >= -1000 && x < 600 && z >= -500 && z < 700) continue
    const h = 6 + rs() * 10
    append(x, z, h, h * (0.44 + 0.27 * rs()))
  }
  for (let i = 0; i < peaks.length; i += 4)
    append(peaks[i] / 4, peaks[i + 1] / 4, peaks[i + 2] / 50, peaks[i + 3] / 50)
  const woods = []
  for (const [id, loc] of sites) {
    const ix = Math.round(id / 1000)
    woods.push({ id, loc, x: ix * 200 + 100, z: (id - ix * 1000) * 200 + 100 })
  }
  const leaves = matte(0xffffff, {
    side: T.DoubleSide,
    map: spray(),
    alphaTest: 0.34,
    alphaToCoverage: true,
  })
  leaves.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal*=faceDirection;',
    )
  }
  const bark = matte(0x655144)
  const branchesGeo = branches(),
    trunk = new T.CylinderGeometry(0.009,0.027,0.74,6).translate(0,0.31,0),
    full = canopyModel(true),
    far = canopyModel(false)
  function plant(f, level) {
    const n = f.loc.length / 4,
      r = rng(f.id + 8117)
    const crowns = new T.InstancedMesh(level === 2 ? full : far, leaves, n)
    const stems = new T.InstancedMesh(level === 2 ? branchesGeo : trunk, bark, n)
    const tmp = new T.Object3D()
    for (let i = 0; i < n; i++) {
      const k = i * 4,
        x = f.loc[k],
        z = f.loc[k + 1],
        h = f.loc[k + 2],
        w = Math.max(f.loc[k + 3], h * (0.49 + r() * 0.29))
      tmp.position.set(x, ground(x, z) - 0.14, z)
      tmp.rotation.y = r() * 6.28
      tmp.scale.set(w, h, w * (0.88 + r() * 0.22))
      tmp.updateMatrix()
      crowns.setMatrixAt(i, tmp.matrix)
      stems.setMatrixAt(i, tmp.matrix)
      const v = 0.5 + 0.48 * r()
      crowns.setColorAt(
        i,
        new T.Color().setRGB(v * (0.49 + 0.45 * r()), v * (0.65 + 0.16 * r()), v * (0.46 + 0.49 * r())),
      )
    }
    f.models = [crowns,stems]
    for (const m of f.models) {
      m.receiveShadow = true
      m.castShadow = level === 2
      scene.add(m)
    }
  }
  return (player) => {
    for (const f of woods) {
      const d = Math.hypot(f.x - player.x, f.z - player.z)
      const level = d < 193 ? 2 : d < 575 ? 1 : 0
      if (level === (f.level || 0)) continue
      for (const m of f.models || []) {
        scene.remove(m)
        m.dispose()
      }
      f.models = null
      if (level) plant(f, level)
      f.level = level
    }
  }
}
