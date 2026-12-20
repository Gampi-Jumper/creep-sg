import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { vec, canvas, asTexture, rng } from './utils'
import { ends, doorAt, stopNames, dest } from './timetable'
import { wearSheet } from './wear'
import { benches, offsets, saloon } from './seats.js'

// Baked local lighting keeps the pool of each ceiling diffuser on the correct
// seat, including when the train goes below the terrain.
const lining = new T.MeshBasicMaterial({ vertexColors: true, fog: false, side: T.DoubleSide })
// The ceiling lights of all trams from 0 to 1, and the torch, as no lamp reaches baked light.
const mains = { value: 1 }, torch = { value: 0 }
// Other unlit materials on the same circuit.
export const fixtures = []
export function power(level, lamp) {
  mains.value = 0.035 + 0.965 * level
  torch.value = lamp ? 1 : 0
  for (const m of fixtures) m.color.setScalar(0.1 + 0.9 * level)
}
lining.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, { wear: { value: wearSheet() }, mains, torch })
  s.vertexShader =
    'attribute float finish; varying vec3 site,face,beam; varying float kind;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `
   #include <begin_vertex>
   site=position;face=normal;kind=finish;
   beam=(modelViewMatrix*vec4(position,1.)).xyz;
 `,
    )
  s.fragmentShader =
    'uniform sampler2D wear; uniform float mains,torch; varying vec3 site,face,beam; varying float kind;\n' +
    s.fragmentShader.replace(
      '#include <color_fragment>',
      `
   #include <color_fragment>
   vec3 n=normalize(face);
   vec2 q=abs(n.y)>.63 ? site.xz : vec2(abs(n.x)>.72?site.z:site.x,site.y);
   vec4 damp=texture2D(wear,q*.51);
   vec4 fleck=texture2D(wear,q*1.8);
   float grime=smoothstep(.43,.85,.56*damp.r+.31*fleck.r+.13*fleck.b);
   float runs=smoothstep(.42,.84,damp.g);
   float aisle=abs(site.z);
   float high=site.y-.43;
   float cove=1.-smoothstep(.0,.55,abs(aisle-.71));
   float wash=.61+.17*sin(site.x*2.6+.78)+.07*cos(2.58*site.z+site.x);
   float light=.51+.36*n.y+.14*abs(n.z);
   light*=.54+.59*wash+.23*cove;
   light*=mix(.29,1.,smoothstep(.0,1.03,high));
   light*=1.-.47*smoothstep(.92,1.17,aisle);
   float dirt=.29*grime+.11*runs+.14*fleck.a;
   if(kind<.5){
     // Dull rubber floor, tracked-in grit and the wet reflection of the light strips.
     light=(.39+.71*wash)*(1.-.84*smoothstep(.18,.58,aisle));
     dirt+=.29*grime+.16*fleck.b+.18*damp.a;
     diffuseColor.rgb+=vec3(.17,.177,.16)*pow(1.-smoothstep(.05,.53,aisle),2.)*wash*wash*(.52+.42*damp.r);
     diffuseColor.rgb+=.06*smoothstep(.88,.98,abs(fleck.b));
   }else if(kind<1.5){
     // Mottled upholstery with a repeating blue and silver weave.
     vec2 stitch=fract(q*vec2(26.,41.));
     float dash=1.-smoothstep(.12,.26,abs(stitch.y-.37-.24*stitch.x));
     diffuseColor.rgb+=vec3(.034,.071,.073)*dash*step(.5,stitch.x);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.227,.20),.27*grime+.11*fleck.b);
     light*=.88+.25*fleck.b;
   }else if(kind<2.5){
     float abrasion=clamp(fleck.a+damp.a*.74+.16*grime,0.,1.);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.19,.14),abrasion);
     light=.58+.28*n.y+.27*n.x;
     diffuseColor.rgb+=.32*pow(abs(n.z*.47+n.y*.81+n.x*.34),17.);
   }else if(kind<3.5){
     light=.61+.22*wash+.16*cove;
     dirt+=.16*runs+.12*grime;
   }else if(kind<4.5){
     light=1.34;
     dirt*=.23;
   }else{
     light=.69+.25*wash;
     dirt+=.20*grime+.24*runs;
   }
   float cone=torch*smoothstep(.86,.985,-normalize(beam).z)/(1.+.07*dot(beam,beam));
   diffuseColor.rgb*=(light*mains+cone*vec3(1.25,1.1,.86))*max(.17,1.-dirt)*vec3(.77,.835,.805);
 `,
    )
}
const shapes = new Map()
const gray = 0x787976,
  coal = 0x20282b,
  shell = 0x90968d,
  teal = 0x204758,
  gold = 0xd3a043,
  bone = 0xb5b6a9
function build(i) {
  const parts = []
  const { half, end, door, lo, hi, runs } = saloon(i)
  const length = hi - lo,
    mid = (lo + hi) / 2
  function add(shape, col, k, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = shape.index ? shape.toNonIndexed() : shape.clone()
    g.deleteAttribute('uv')
    g.rotateX(rx)
    g.rotateY(ry)
    g.rotateZ(rz)
    g.translate(x, y, z)
    const color = new T.Color(col),
      n = g.attributes.position.count
    const rgb = new Float32Array(n * 3)
    for (let j = 0; j < n; j++) color.toArray(rgb, 3 * j)
    g.setAttribute('color', new T.BufferAttribute(rgb, 3))
    g.setAttribute('finish', new T.BufferAttribute(new Float32Array(n).fill(k), 1))
    parts.push(g)
  }
  function box(c, k, x, y, z, w, h, d, rad = 0, rz = 0) {
    const key = [w, h, d, rad].join(':')
    if (!shapes.has(key))
      shapes.set(key, rad ? new RoundedBoxGeometry(w, h, d, 1, rad) : new T.BoxGeometry(w, h, d))
    add(shapes.get(key), c, k, x, y, z, 0, 0, rz)
  }
  function bar(c, a, b, r = 0.02, k = 2) {
    const diff = vec(...b).sub(vec(...a))
    const m = vec(...a).lerp(vec(...b), 0.5)
    const g = new T.CylinderGeometry(r, r, diff.length(), 9)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0, 1, 0), diff.normalize()))
    add(g, c, k, m.x, m.y, m.z)
  }
  const random = rng(751 + i * 413)
  box(0x4e5456, 0, mid, 0.423, 0, length, 0.027, 2.32)
  box(bone, 3, mid, 2.949, 0, length, 0.055, 2.31)
  for (let z = -0.35; z < 0.42; z += 0.175) box(gray, 3, mid, 2.916, z, length, 0.02, 0.009)
  const panels = Math.ceil(length / 1.8)
  for (let j = 0; j < panels; j++) {
    const x = lo + ((j + 0.5) * length) / panels
    box(0x6b726c, 3, x, 2.908, 0, 0.016, 0.024, 2.296)
    box(0x343938, 0, x, 0.438, 0, 0.008, 0.003, 2.26)
    for (const s of [-1, 1]) {
      box(coal, 3, x, 2.892, s * 0.71, length / panels - 0.024, 0.074, 0.211)
      box(
        (i + j + (s === 1 ? 2 : 0)) % 9 === 0 ? 0x737562 : 0xfff5df,
        4,
        x,
        2.847,
        s * 0.71,
        length / panels - 0.069,
        0.03,
        0.167,
        0.009,
      )
      for (let k = -5; k <= 5; k++) box(coal, 3, x + k * 0.056, 2.911, s * 0.49, 0.023, 0.036, 0.116)
    }
  }
  for (const s of [-1, 1]) {
    const z = s * 1.116
    for (const [a, b] of runs) {
      const w = b - a,
        center = (a + b) / 2
      box(shell, 5, center, 0.801, z, w, 0.72, 0.063)
      box(coal, 3, center, 0.534, s * 1.061, w, 0.182, 0.096)
      box(gray, 2, center, 1.13, s * 1.089, w, 0.054, 0.132)
      box(bone, 5, center, 2.798, z, w, 0.224, 0.083)
      box(coal, 3, center, 2.678, s * 1.104, w, 0.044, 0.11)
      box(0x812728, 5, center, 2.728, s * 1.071, w, 0.036, 0.012)
      const count = Math.max(1, Math.round(w / 1.67))
      for (let j = 0; j < count; j++) {
        const x = a + (j * w) / count
        box(bone, 5, x + 0.048, 1.89, z, 0.105, 1.54, 0.098, 0.016)
        box(gray, 2, x + 0.113, 1.91, s * 1.114, 0.018, 1.54, 0.029)
      }
      // Facing pairs around a clear central aisle, moulded shells and separate cushions.
      for (const { x, dir } of benches([a, b])) {
        box(coal, 3, x, 0.64, s * 0.848, 0.253, 0.39, 0.375, 0.043)
        box(gray, 2, x, 0.771, s * 0.749, 0.48, 0.08, 0.767)
        for (const off of offsets) {
          const color = random() < 0.16 ? 0x4f5f63 : teal
          box(coal, 3, x, 0.807, s * off, 0.49, 0.083, 0.371, 0.029)
          box(color, 1, x + dir * 0.018, 0.882, s * off, 0.479, 0.117, 0.363, 0.051)
          box(shell, 3, x - dir * 0.261, 1.303, s * off, 0.081, 1.002, 0.376, 0.037, dir * 0.092)
          box(color, 1, x - dir * 0.206, 1.31, s * off, 0.112, 0.84, 0.358, 0.049, dir * 0.092)
          box(0x242f34, 1, x - dir * 0.235, 1.706, s * off, 0.148, 0.216, 0.36, 0.045, dir * 0.092)
          // Recessed rear cover, catch and lip of the folding tray.
          box(0x505555, 3, x - dir * 0.321, 1.359, s * off, 0.034, 0.449, 0.311, 0.016, dir * 0.092)
          box(0x868983, 3, x - dir * 0.34, 1.344, s * off, 0.034, 0.373, 0.291, 0.015, dir * 0.092)
          box(coal, 2, x - dir * 0.376, 1.557, s * off, 0.048, 0.04, 0.085, 0.009)
          box(0x5b6868, 2, x - dir * 0.31, 1.808, s * off, 0.071, 0.033, 0.25, 0.016)
        }
        const edge = s * 0.354
        bar(gray, [x - dir * 0.21, 0.907, edge], [x - dir * 0.21, 1.077, edge], 0.019)
        box(coal, 3, x, 1.092, edge, 0.447, 0.062, 0.056, 0.021)
        bar(gold, [x - dir * 0.258, 1.6, edge], [x - dir * 0.27, 1.811, edge], 0.018)
        bar(gold, [x - dir * 0.27, 1.811, edge], [x - dir * 0.27, 1.811, s * 0.488], 0.018)
      }
    }
    bar(gray, [lo, 2.44, s * 0.501], [hi, 2.44, s * 0.501], 0.023)
    for (let j = 0; j < panels; j++) {
      const x = lo + ((j + 0.49) * length) / panels
      bar(gray, [x, 2.44, s * 0.501], [x, 2.92, s * 0.501])
      if ((j + i) % 3 !== 1) {
        const a = x + 0.29
        bar(coal, [a, 2.45, s * 0.501], [a, 2.283, s * 0.501], 0.017)
        for (const d of [-1, 1])
          bar(0x35312e, [a, 2.31, s * 0.501], [a + d * 0.083, 2.156, s * 0.501], 0.014)
        bar(gold, [a - 0.083, 2.156, s * 0.501], [a + 0.083, 2.156, s * 0.501], 0.017)
      }
    }
    if (door != null) {
      box(0x343839, 0, door, 0.441, s * 0.81, 1.349, 0.012, 0.742)
      for (let j = -6; j <= 6; j++) box(gold, 2, door + 0.101 * j, 0.45, s * 1.099, 0.075, 0.009, 0.042)
      box(bone, 3, door, 2.77, s * 1.041, 1.459, 0.31, 0.206)
      box(0x962d29, 3, door, 2.695, s * 0.93, 0.34, 0.143, 0.025, 0.012)
      for (const d of [-1, 1]) {
        const x = door + d * 0.79
        bar(gold, [x, 0.44, s * 0.54], [x, 2.44, s * 0.501], 0.029)
        box(coal, 3, x, 1.382, s * 0.52, 0.093, 0.205, 0.089, 0.018)
        box(0xcc3728, 2, x, 1.394, s * 0.467, 0.068, 0.109, 0.04, 0.012)
        bar(gray, [x, 0.64, s * 0.54], [x, 0.64, s * 1.1], 0.024)
      }
    }
  }
  for (const d of [-1, 1]) {
    const x = d === -1 ? lo : hi
    for (const s of [-1, 1]) {
      box(0x777d74, 3, x, 1.68, s * 0.85, 0.073, 2.5, 0.56)
      bar(gold, [x, 0.53, s * 0.48], [x, 2.42, s * 0.48], 0.024)
    }
    box(bone, 3, x, 2.683, 0, 0.09, 0.496, 1.591)
    box(
      coal,
      3,
      d * (half - (end === d ? 1.27 : 0.396)),
      2.655,
      0,
      end === d ? 0.117 : 0.3,
      0.471,
      1.42,
      0.024,
    )
    if (end === d) {
      box(0x444b49, 5, x, 1.45, 0, 0.095, 2.07, 1.29)
      box(coal, 3, x - d * 0.064, 1.818, 0, 0.053, 0.79, 0.874)
      box(0x232f33, 3, x - d * 0.101, 1.818, 0, 0.022, 0.682, 0.783)
    }
  }
  if (door != null) {
    // A discarded ticket stub and a creased, printed newspaper.
    const a = door + (door > 0 ? -1 : 1) * 2.6
    box(0x968f79, 3, a, 0.446, 0.199, 0.31, 0.009, 0.28)
    for (let i = 0; i < 11; i++)
      box(
        i === 0 ? 0x763524 : 0x343e3a,
        3,
        a - 0.123 + i * 0.024,
        0.452,
        0.19,
        i === 0 ? 0.023 : 0.007,
        0.004,
        0.168 + random() * 0.064,
      )
    box(0xb8ac84, 3, door + 0.248, 0.449, -0.476, 0.097, 0.004, 0.055)
  }
  return new T.Mesh(mergeGeometries(parts), lining)
}

const cabins = []
export function displays() {
  const ctx = canvas(1024, 304)
  const texture = asTexture(ctx)
  const title = new T.MeshBasicMaterial({ map: texture, fog: false })
  const route = canvas(1792, 184)
  route.fillStyle = '#d0caba'
  route.fillRect(0, 0, 1792, 184)
  route.lineWidth = 8
  route.strokeStyle = '#a32d26'
  route.beginPath()
  route.moveTo(87, 88)
  route.lineTo(1692, 88)
  route.stroke()
  route.font = 'bold 26px Arial'
  route.textAlign = 'center'
  stopNames.forEach((name, i) => {
    const x = 96 + i * 200
    route.fillStyle = '#f1e8cf'
    route.beginPath()
    route.arc(x, 88, 9, 0, Math.PI * 2)
    route.fill()
    route.stroke()
    route.fillStyle = '#1a2725'
    route.fillText(name, x, i % 2 ? 139 : 55, 191)
  })
  const strip = new T.MeshBasicMaterial({ map: asTexture(route), fog: false })
  const small = canvas(256, 320)
  small.fillStyle = '#c8c5b3'
  small.fillRect(0, 0, 256, 320)
  small.fillStyle = '#90372c'
  small.fillRect(0, 0, 256, 90)
  small.fillStyle = '#f1eedf'
  small.font = 'bold 39px Arial'
  small.fillText('Türbereich', 16, 57, 224)
  small.fillStyle = '#192729'
  small.font = 'bold 31px Arial'
  small.fillText('Bitte freihalten', 14, 134, 227)
  small.lineWidth = 10
  small.strokeStyle = '#41494b'
  small.strokeRect(75, 168, 106, 127)
  small.fillRect(123, 170, 9, 125)
  small.fillRect(44, 222, 168, 8)
  const sticker = new T.MeshBasicMaterial({ map: asTexture(small), fog: false })
  let last = ''
  function update(run, request) {
    const i = run.stop < 0 ? run.next : run.stop
    const key = [i, run.stop, run.line, run.side, request].join()
    if (key === last) return
    last = key
    ctx.fillStyle = '#081417'
    ctx.fillRect(0, 0, 1024, 304)
    ctx.fillStyle = '#9b2522'
    ctx.fillRect(12, 11, 173, 84)
    ctx.font = 'bold 65px Arial'
    ctx.fillStyle = '#fbf6e3'
    ctx.fillText('S2' + (run.line + 1), 29, 76)
    ctx.font = '55px Arial'
    ctx.fillText(dest(run.side, run.line), 212, 73)
    ctx.font = '45px Arial'
    ctx.textAlign = 'right'
    ctx.fillStyle = '#aec5c2'
    ctx.fillText(run.stop >= 0 ? 'Halt' : i < 0 ? 'Weiterfahrt' : 'Nächster Halt', 991, 69)
    ctx.textAlign = 'left'
    ctx.fillStyle = '#e5a94a'
    ctx.fillRect(15, 108, 994, 5)
    ctx.font = 'bold 122px Arial'
    ctx.fillStyle = '#ffce6f'
    ctx.fillText(stopNames[i] || dest(run.side, run.line), 22, 233, 970)
    ctx.fillStyle = request === i ? '#dc5d45' : '#b4d1c5'
    ctx.font = 'bold 34px Arial'
    ctx.fillText(request === i ? 'HALT GEWÜNSCHT' : 'APPENZELLER BAHNEN', 27, 285)
    texture.needsUpdate = true
  }
  return { update, title, strip, sticker }
}
export function cabin(i, signs) {
  if (!cabins[i]) cabins[i] = build(i)
  const g = cabins[i].clone(),
    half = (ends[i + 1] - ends[i]) / 2
  // Independent power circuits. Keep the route displays on emergency power.
  if (doorAt[i] == null) {
    g.material = lining.clone()
    g.material.onBeforeCompile = lining.onBeforeCompile
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dip = (t, centre, span) => Math.max(0, 1 - Math.abs(t - centre) / span) ** 2
    g.power = (time) => {
      const t = time + i * 3.72
      const period = i === 1 ? 8.7 : 11.4
      const phase = ((t % period) + period) % period
      const sag = reduced ? 0 : 0.41 * dip(phase, 1, 0.28) + 0.58 * dip(phase, 1.62, 0.48)
        + 0.36 * dip(phase, 5.1 + 0.65 * Math.sin(t * 0.11), 0.68)
      const power = 0.71 - sag
      g.material.color.setRGB(power * 0.88, power, power * 1.05 + 0.04)
    }
  }
  const graphic = (w, h, mat, x, y, z, a) => {
    const sign = new T.Mesh(new T.PlaneGeometry(w, h), mat)
    sign.rotation.y = a
    sign.position.set(x, y, z)
    g.add(sign)
  }
  for (const d of [-1, 1]) {
    const end = (i === 0 && d === -1) || (i === 5 && d === 1)
    graphic(1.332, 0.396, signs.title, d * (half - (end ? 1.34 : 0.557)), 2.655, 0, (-d * Math.PI) / 2)
    if (doorAt[i] != null) {
      graphic(1.343, 0.149, signs.strip, doorAt[i], 2.795, d * 0.912, d > 0 ? Math.PI : 0)
      graphic(0.139, 0.176, signs.sticker, doorAt[i] + 0.825, 1.522, d * 1.062, d > 0 ? Math.PI : 0)
    }
  }
  return g
}
