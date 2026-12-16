import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { cathedral } from './cathedral'
import { furnishings } from './plaza'
import { canvas, asTexture, vec, mesh, box, matte, group, ball, tube, TAU } from './utils'

function clockFace() {
  const c = canvas(512)
  c.translate(256, 256)
  function disc(radius, col) {
    c.fillStyle = col
    c.beginPath()
    c.arc(0, 0, radius, 0, TAU)
    c.fill()
  }
  disc(256, '#8f6e40')
  disc(248, '#ffd579')
  disc(236, '#17283a')
  disc(162, '#f5c665')
  disc(157, '#183042')
  c.fillStyle = '#ffdf85'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = 'bold 49px Georgia'
  for (const digit of ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']) {
    c.fillText(digit, 0, -196)
    for (let j = 0; j < 5; j++) {
      c.fillRect(-2, -235, 4, j === 0 ? 17 : 8)
      c.rotate(TAU / 60)
    }
  }
  for (const [a, len] of [
    [-0.9, 130],
    [1.05, 178],
  ]) {
    c.save()
    c.rotate(a)
    c.fillRect(-8, -len, 16, len + 48)
    c.beginPath()
    c.moveTo(0, -len - 18)
    c.lineTo(20, -len + 42)
    c.lineTo(-20, -len + 42)
    c.fill()
    c.restore()
  }
  disc(20, '#ffda72')
  return matte(0xffffff, { map: asTexture(c) })
}
function mergeDetails(parent) {
  const batches = new Map()
  parent.updateMatrixWorld()
  parent.traverse((m) => {
    if (!m.isMesh) return
    const mat = m.material
    const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    geo.applyMatrix4(m.matrixWorld)
    const colors = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) mat.color.toArray(colors, i)
    geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    const key = mat.map || null
    if (!batches.has(key)) batches.set(key, [])
    batches.get(key).push(geo)
    m.geometry.dispose()
  })
  parent.clear()
  for (const [map, geos] of batches)
    mesh(parent, mergeGeometries(geos), matte(0xffffff, { map, vertexColors: true }))
}
export function abbey(scene, ground, facade, metal, city) {
  const details = group(scene)
  const pale = matte(0xfff3d9),
    stone = matte(0xbda78b),
    sand = matte(0xd7c1a0)
  const gold = matte(0xffbf49, { emissive: 0x4a2904 })
  const copper = matte(0x46877f),
    bronze = matte(0x295657)
  const dial = clockFace()
  function band(p, y, s, h, mat) {
    box(p, mat, 0, y, 0, s, h, s)
  }
  function clock(side, y, d, size) {
    mesh(side, new T.CircleGeometry(size, 56), dial, 0, y, d + 0.19)
    mesh(side, new T.TorusGeometry(size + 0.13, 0.16, 7, 36), stone, 0, y, d + 0.08)
  }
  cathedral(details, facade, metal)
  // Portal and piers follow the main west and south faces of St. Laurenzen.
  const portal = group(details, 33.86, ground(33.86, -20.88), -20.88)
  portal.rotation.y = -1.209
  const oak = matte(0x4a2e1c),
    metalwork = matte(0x2c2722)
  box(portal, stone, 0, 0.06, 0.29, 4.68, 0.27, 1.1)
  box(portal, stone, 0, 0.27, 0.21, 4.21, 0.22, 0.89)
  box(portal, oak, 0, 1.98, 0.182, 2.55, 3.29, 0.32)
  for (let k = -6; k <= 6; k++) box(portal, metalwork, k * 0.2, 1.98, 0.353, 0.023, 3.24, 0.011)
  for (const s of [-1, 1]) {
    for (const y of [1.1, 2.88]) box(portal, metalwork, s * 0.81, y, 0.38, 0.82, 0.09, 0.06)
    ball(portal, gold, s * 0.17, 1.66, 0.409, 0.064)
  }
  const lancet = new T.Shape()
  lancet.moveTo(-1.45, 3.52)
  lancet.quadraticCurveTo(-1.41, 4.98, 0, 5.91)
  lancet.quadraticCurveTo(1.41, 4.98, 1.45, 3.52)
  lancet.closePath()
  mesh(portal, new T.ShapeGeometry(lancet), bronze, 0, 0, 0.26).rotateY(Math.PI)
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const r = 1.339 + i * 0.253,
        d = 0.38 - i * 0.088
      const curve = new T.QuadraticBezierCurve3(
        vec(side * r, 3.5, d),
        vec(side * r, 4.96 + i * 0.24, d),
        vec(0, 5.794 + i * 0.286, d),
      )
      const m = i === 1 ? stone : sand
      mesh(portal, new T.TubeGeometry(curve, 12, 0.148, 8, false), m)
      tube(portal, m, vec(side * r, 0, d), vec(side * r, 3.52, d), 0.147)
      box(portal, sand, side * r, 3.43, d, 0.347, 0.242, 0.425)
    }
  for (const y of [3.57, 6.81]) box(portal, stone, 0, y, 0.182, 4.49, 0.18, 0.56)
  for (const x of [-4.4, 4.4]) {
    box(portal, stone, x, 8.75, 0.067, 0.44, 17.79, 0.65)
    box(portal, sand, x, 14.3, 0.064, 0.543, 0.24, 0.716)
    mesh(portal, new T.ConeGeometry(0.46, 2.3, 4), bronze, x, 18.78, 0.062)
  }
  const side = group(details, 55.92, 0, -10.69)
  side.rotation.y = 0.362
  for (let i = -2; i <= 2; i++) {
    const a = i * 5.67
    box(side, stone, a, 26.68, 0.133, 0.57, 12, 0.85)
    for (const y of [23.76, 28.5, 32.75]) box(side, sand, a, y, 0.151, 0.711, 0.19, 0.97)
    mesh(side, new T.ConeGeometry(0.553, 1.5, 4), bronze, a, 33.51, 0.121)
  }
  box(side, stone, 0, 32.55, 0.066, 22.77, 0.206, 0.36)
  // The fountain on the Klosterplatz and St. Laurenzen's high clock tower.
  const laur = group(details, 61.815, 0, -41.06)
  laur.rotation.y = 0.333
  for (let j = 0; j < 4; j++) {
    const s = group(laur)
    s.rotation.y = (j * Math.PI) / 2
    clock(s, 55.23, 4.75, 2.52)
  }
  band(laur, 59.97, 10.68, 0.49, sand)
  band(laur, 62.81, 10.38, 0.53, stone)
  tube(laur, gold, vec(0, 95.2, 0), vec(0, 97.1, 0), 0.1)
  ball(laur, gold, 0, 95.62, 0, 0.45)
  const fountain = group(details, 96, ground(96, 33.5), 33.5)
  mesh(fountain, new T.CylinderGeometry(2.6, 2.6, 0.71, 12), stone, 0, 0.28, 0)
  mesh(fountain, new T.CylinderGeometry(2.3, 2.3, 0.16, 12), copper, 0, 0.62, 0)
  for (const [y, r, thickness, mat] of [
    [0.68, 2.5, 0.11, stone],
    [0.12, 2.59, 0.13, sand],
    [0.7, 1.72, 0.011, pale],
    [0.7, 1.66, 0.006, pale],
  ]) {
    mesh(fountain, new T.TorusGeometry(r, thickness, 6, 48), mat, 0, y, 0).rotation.x = -Math.PI / 2
  }
  for (let i = 0; i < 4; i++) {
    const pipe = group(fountain, 0, 0, 0)
    pipe.rotation.y = (i * Math.PI) / 2
    tube(pipe, bronze, vec(0, 1.52, 0), vec(0, 1.48, 0.91), 0.076)
    tube(pipe, matte(0xa2c8cd), vec(0, 1.48, 0.91), vec(0, 0.68, 1.12), 0.027, 0.017)
  }
  tube(fountain, pale, vec(0, 0.7, 0), vec(0, 3.25, 0), 0.34, 0.23)
  ball(fountain, gold, 0, 3.6, 0, 0.31)
  furnishings(details, ground, city)
  mergeDetails(details)
  for (const m of details.children) {
    const skin = m.material
    if (skin.map === dial.map) {
      skin.emissive.set(0xffc872)
      skin.emissiveMap = dial.map
      skin.emissiveIntensity = 0.93
    }
    if (skin.map === facade) {
      skin.onBeforeCompile = (s) => {
        s.vertexShader =
          'varying vec3 pos;\n' +
          s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n pos=position;')
        s.fragmentShader =
          'varying vec3 pos;\n' +
          s.fragmentShader.replace(
            '#include <emissivemap_fragment>',
            `
        float level=pos.y;
        float beams=pow(abs(cos((pos.x*.305+pos.z*.952-112.86)*.582)),2.);
        float uplight=(.039+.37*exp(-.045*max(0.,level-25.))*(.19+beams));
        uplight+=.18*exp(-abs(level-59.)*.14);
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.598,.275)*uplight;
        `,
          )
      }
    }
  }
  return details
}
