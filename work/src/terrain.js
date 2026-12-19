import { arenaGround } from './arenaPlan.js'
import { portalCut } from './ruckhalde.js'
import decks from '../assets/decks.json'
import { bridges } from './bridges'
import { crossings, shadows } from './crossings.js'
import { portals, portalModels, mouthCut, mouthUniform } from './portals.js'
import { worn } from './wear'
import tracks from '../assets/tracks.json'
import { networkField } from './network'
import { districtField } from './districts'
import { stationCut } from './hub'
import * as T from 'three'
import { streetField, roadGLSL } from './paving'
import { wetPrelude, wetGround } from './water'
import { trees } from './trees'
import { clamp, mix, matte, mesh, readBinary, photo } from './utils'
import boundary from '../assets/edge.json'
import { paving, turf } from './plaza'

// Heights are orthometric metres (LN02), centred in LV95 pixels.
function elevation(data, core, relief, grades) {
  const city = new Int16Array(grades)
  for (let i = 1; i < city.length; i++) if (i % 5632) city[i] += city[i - 1]
  const extended = new Int16Array(relief)
  for (let i = 1; i < extended.length; i++) if (i % 1470) extended[i] += extended[i - 1]
  const local = new Int16Array(core)
  for (let k = 0; k < local.length; k++) if (k % 3200) local[k] += local[k - 1]
  const values = new Int16Array(data)
  const nearOffset = 1625 * 1125
  for (let j = 0; j < values.length; j++) {
    const column = j < nearOffset ? j % 1625 : (j - nearOffset) % 800
    if (column) values[j] += values[j - 1]
  }
  function interp(x, z, w, h, offset, grid = values, scale = 25) {
    x = clamp(x, 0, w - 1.001)
    z = clamp(z, 0, h - 1.001)
    const c = Math.floor(x),
      r = Math.floor(z)
    const i = offset + w * r + c
    return mix(mix(grid[i], grid[i + 1], x - c), mix(grid[i + w], grid[i + w + 1], x - c), z - r) / scale
  }
  function background(x, z) {
    let radius = Math.max(Math.abs(x), Math.abs(z))
    if (radius < 780) return interp((x + 799) / 2, (z + 799) / 2, 800, 800, nearOffset)
    const far = interp((x + 7195) / 8, (z + 4595) / 8, 1625, 1125, 0)
    return radius >= 798
      ? far
      : mix(interp((x + 799) / 2, (z + 799) / 2, 800, 800, nearOffset), far, (radius - 780) / 18)
  }
  function district(x, z) {
    const margin = Math.min(1470 - Math.abs(x + 42), 1104 - Math.abs(z + 240))
    const radius = Math.max(Math.abs(x), Math.abs(z))
    if (radius <= 750) return background(x, z)
    const u = (x + 6655) / 2,
      v = (z + 3583) / 2
    const index = Math.floor(u) + 5632 * Math.floor(v)
    const valid =
      u >= 0 &&
      u < 5631 &&
      v >= 0 &&
      v < 3583 &&
      Math.min(city[index], city[index + 1], city[index + 5632], city[index + 5633]) > -32768
    const outer = valid ? interp(u, v, 5632, 3584, 0, city, 16) : background(x, z)
    if (margin <= 0) return outer
    const h = interp((x + 1511) / 2, (z + 1343) / 2, 1470, 1104, 0, extended)
    const districtHeight = margin >= 20 ? h : mix(outer, h, T.MathUtils.smoothstep(margin, 0, 20))
    return radius >= 780
      ? districtHeight
      : mix(background(x, z), districtHeight, T.MathUtils.smoothstep(radius, 750, 780))
  }
  return function ground(x, z) {
    const edge = Math.min(800 - Math.abs(x + 200), 600 - Math.abs(z - 100))
    if (edge <= 0) return district(x, z)
    const y = interp((x + 1000) * 2 - 0.5, (z + 500) * 2 - 0.5, 3200, 2400, 0, local, 50)
    return edge > 16 ? y : mix(district(x, z), y, edge / 16)
  }
}
export function inTown(x, z) {
  let isIn = false
  for (let i = 0, j = boundary.length - 1; i < boundary.length; j = i++) {
    const [a, b] = boundary[i],
      [c, d] = boundary[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) isIn = !isIn
  }
  return isIn
}
function landMaterial(hill, maps) {
  const mat = matte(0xffffff, { map: hill })
  const square = paving()
  mat.onBeforeCompile = (s) => {
    for (const [key, value] of Object.entries({ ...maps, square, contact: mat.userData.contact }))
      s.uniforms[key] = { value }
    s.uniforms.mouthCuts = mouthUniform
    Object.assign(s.uniforms, mat.userData.water)
    s.vertexShader =
      'attribute float apron; varying float vApron;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvApron=apron;')
    s.fragmentShader =
      'varying float vApron;\n' +
      wetPrelude +
      `
      uniform vec2 networkOrigin;
      uniform vec4 mouthCuts[8];
      uniform sampler2D networkMap, court, square, contact, horizon, stone, stoneN, lawn, routes, asphaltTex, asphaltN;
      ` +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      vec2 world = vMapUv*vec2(13000.,9000.)-vec2(7200.,4600.);
      ${stationCut}
      ${portalCut}
      ${mouthCut}
      vec2 local = (world+vec2(1000.,500.))/vec2(1600.,1200.);
      float edge = max(abs(local.x-.5),abs(local.y-.5));
      float blend=1.-smoothstep(.48,.5,edge);
      vec3 c=mix(texture2D(map,vMapUv).rgb,texture2D(court,local).rgb,blend);
      float grey=dot(c, vec3(.28,.58,.14));
      float veg=smoothstep(.002,.024,c.g-max(c.r*.99,c.b*1.08));
      vec3 base=vec3(.122,.132,.141)+.84*c;
      vec3 field=mix(vec3(.04,.095,.049),vec3(.4,.55,.16),min(1.,grey*2.6));
      base=mix(base,field,veg*.86);
      vec2 uvAO=world/1024.+.5;
      float ao=mix(1.,.56+.44*texture2D(contact,uvAO).r,1.-smoothstep(.45,.5,max(abs(uvAO.x-.5),abs(uvAO.y-.5))));
      ao*=mix(1.,texture2D(horizon,local).r,blend);
      float detail=1.-smoothstep(195.,440.,length(vViewPosition));
      vec2 raw=mat2(.952,.305,-.305,.952)*world;
      vec2 stones=raw*vec2(.479,.501);
      vec3 paver=texture2D(stone,stones).rgb;
      float worn=dot(texture2D(stone,raw*.055).rgb,vec3(.32,.56,.12));
      vec3 stoneColor=pow(paver,vec3(.982))*vec3(1.68,1.87,2.07)*(.82+1.12*worn);
      vec3 grassSample=texture2D(lawn,world*.36).rgb;
      vec3 aerial=texture2D(court,local).rgb;
      vec3 natural=texture2D(lawn,raw*.042).rgb;
      float mower=.04*sin(.88*raw.x)+.03*sin(1.05*raw.x+.34);
      float patchwork=mix(.99,clamp(aerial.g*2.4+.58,.75,1.24),.55);
      vec3 pigment=mix(vec3(.097,.198,.049),vec3(.221,.266,.076),smoothstep(.11,.39,natural.r));
      vec3 grassColor=pigment*(.48+1.54*grassSample.r+.51*worn+.62*natural.r+mower)*patchwork;
      vec2 puv=(world+vec2(40.,41.))/vec2(240.,200.);
      vec4 piazza=texture2D(square,puv);
      float mask=piazza.a*step(max(abs(puv.x-.5),abs(puv.y-.5)),.5);
      vec3 cobbles=mix(stoneColor*1.24+vec3(.022,.020,.017),grassColor,piazza.g);
      cobbles=mix(cobbles,vec3(.55,.49,.41)*(.8+1.2*worn),piazza.r);
      cobbles*=1.-.65*piazza.b;
      float town=1.-smoothstep(265.,470.,length(world-vec2(-70.,-24.)));
      veg*=smoothstep(.08,.176,c.g-max(c.r,c.b));
      float rock=town*(1.-veg)*detail;
      vec3 pavement=mix(base,stoneColor*(.68+min(.25,1.35*grey)),.97*rock);
      pavement*=mix(1.,.69+1.58*grassSample.r,detail*veg*.8);
      pavement*=mix(1.,.82+1.06*worn,detail*.8);
      ${roadGLSL}
      // Vertical faces get rock and damp soil instead of stretched paving.
      float incline=1.-abs(dot(normalize(vNormal),viewMatrix[1].xyz));
      float bank=smoothstep(.095,.42,incline)*(1.-pond);
      if(bank>.001){
        vec2 strata=vec2(dot(world,vec2(.77,.59))*.38,altitude*.66+.18*worn);
        vec3 grit=texture2D(stone,strata).rgb;
        vec3 soil=mix(grassColor*.64,grit*vec3(.92,.84,.74),smoothstep(.12,.62,incline+.13*grit.r));
        pavement=mix(pavement,soil,bank);
        asphalt*=1.-bank;
        veg=max(veg,bank*.9);
      }
      diffuseColor.rgb*=mix(pavement,cobbles,mask)*ao;
      `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      #include <normal_fragment_maps>
      vec2 bump=micro*detail*mix(max(1.24*rock,impervious),1.12*(1.-piazza.g),mask);
      normal=normalize(normal+mat3(viewMatrix)*vec3(bump.x,0.,bump.y));
      `,
        )
        .replace('#include <opaque_fragment>', wetGround + '\n#include <opaque_fragment>')
  }
  return mat
}
// Where a pier may not stand: 2 on a carriageway or close to a track, 1 in the water.
function obstruction(network) {
  const cells = new Map()
  for (const [id, kind, narrow, ...xy] of tracks) {
    if (kind) continue
    for (let i = 2; i < xy.length; i += 2) {
      const [x, z, u, v] = [xy[i - 2], xy[i - 1], xy[i], xy[i + 1]].map((n) => n / 100)
      const n = Math.max(1, Math.ceil(Math.hypot(u - x, v - z) / 2))
      for (let k = 0; k <= n; k++) {
        const a = x + ((u - x) * k) / n, b = z + ((v - z) * k) / n, id = Math.floor(a / 4) * 8192 + Math.floor(b / 4)
        if (!cells.has(id)) cells.set(id, [])
        cells.get(id).push(a, b)
      }
    }
  }
  return (x, z) => {
    for (const i of [-4, 0, 4]) for (const j of [-4, 0, 4]) {
      const near = cells.get(Math.floor((x + i) / 4) * 8192 + Math.floor((z + j) / 4))
      for (let k = 0; k < (near?.length || 0); k += 2) if ((near[k] - x) ** 2 + (near[k + 1] - z) ** 2 < 6.5) return 2
    }
    const code = network.sample(x, z)
    return code === 7 ? 2 : code === 4 ? 1 : 0
  }
}
export async function createTerrain(scene) {
  const [
    grid,
    core,
    hill,
    court,
    skyMask,
    stone,
    stoneN,
    lawn,
    wood,
    canopy,
    roadData,
    coverage,
    streets,
    poles,
    grades,
    relief,
    asphaltTex,
    asphaltN,
  ] = await Promise.all([
    readBinary('height'),
    readBinary('center'),
    photo('hill'),
    photo('court'),
    readBinary('horizon'),
    photo('paving', true),
    photo('pavingDetail', true, true),
    photo('lawn', true),
    readBinary('trees'),
    readBinary('canopy'),
    readBinary('roads'),
    readBinary('districts'),
    readBinary('network'),
    readBinary('verges'),
    readBinary('grades'),
    readBinary('relief'),
    photo('asphalt', true),
    photo('asphaltN', true, true),
  ])
  const network = networkField(streets, poles, shadows)
  const district = districtField(coverage, network)
  const base = elevation(grid, core, relief, grades)
  const survey = streetField(roadData, (x, z) => district.grade(x, z, base(x, z)))
  const { routes } = survey
  const spans = bridges(scene, survey.ground, [...decks, ...crossings], asphaltTex, { wear: worn, free: obstruction(network) })
  const mouths = portals(survey.ground)
  const ground = (x,z) => arenaGround(x,z,mouths.grade(x,z,spans.terrain(x,z)))
  const bores = portalModels(scene, mouths, survey.ground)
  const overhead = spans.height, rails = spans.slide
  spans.height = (x, z, from) => Math.max(overhead(x, z, from), mouths.height(x, z, from))
  spans.slide = (p, v) => {
    rails(p, v)
    mouths.slide(p, v)
  }
  const lights = [...bores.lights, ...spans.lights.map((l) => ({ scale: 1, ...l, position: new T.Vector3(...l.position), axis: new T.Vector3() }))]
  const horizon = new T.DataTexture(new Uint8Array(skyMask), 1600, 1200, T.RedFormat)
  horizon.minFilter = T.LinearMipmapLinearFilter
  horizon.magFilter = T.LinearFilter
  horizon.generateMipmaps = horizon.needsUpdate = true
  const material = landMaterial(hill, {
    networkOrigin: network.origin,
    networkMap: network.texture,
    court,
    horizon,
    stone,
    stoneN,
    lawn,
    routes,
    asphaltTex,
    asphaltN,
  })
  const blades = turf(scene, ground)
  const updateTrees = trees(scene, ground, wood, canopy, district, spans.soffit)
  const patches = [],
    coreTiles = new Map()
  for (let x = -7200; x < 6000; x += 400)
    for (let z = -4800; z < 4400; z += 400) {
      if (x >= -6800 && x < 4800 && z >= -3600 && z < 3600) {
        for (let i = 0; i < 400; i += 100)
          for (let j = 0; j < 400; j += 100) {
            const p = { x: x + i + 50, z: z + j + 50, w: 100, step: 10 }
            patches.push(p)
            coreTiles.set(p.x * 5000 + p.z, p)
          }
      } else patches.push({ x: x + 200, z: z + 200, w: 400, step: 10 })
    }
  // Match the fine grid edge to the adjacent coarser triangles.
  for (const p of coreTiles.values()) {
    const k = p.x * 5000 + p.z
    p.neighbours = [-500000, 500000, -100, 100].map((d) => coreTiles.get(k + d))
  }
  function patch({ x, z, w, step }, edges) {
    const n = w / step
    const g = new T.PlaneGeometry(w, w, n, n).rotateX(-Math.PI / 2).translate(x, 0, z)
    const { position, uv } = g.attributes
    const apron = new T.BufferAttribute(new Uint8Array(position.count), 1, true)
    g.setAttribute('apron', apron)
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        const k = j * (n + 1) + i
        const px = x - w / 2 + i * step,
          pz = z - w / 2 + j * step
        let y = ground(px, pz)
        const sx = i === 0 ? edges[0] : i === n ? edges[1] : 0
        const sz = j === 0 ? edges[2] : j === n ? edges[3] : 0
        if (sx > step) {
          const base = Math.floor(pz / sx) * sx
          y = mix(ground(px, base), ground(px, base + sx), (pz - base) / sx)
        } else if (sz > step) {
          const base = Math.floor(px / sz) * sz
          y = mix(ground(base, pz), ground(base + sz, pz), (px - base) / sz)
        }
        apron.setX(k, spans.apron(px, pz))
        position.setXYZ(k, px, y, pz)
        uv.setXY(k, (px + 7200) / 13000, (pz + 4600) / 9000)
      }
    g.computeVertexNormals()
    const m = mesh(scene, g, material)
    m.castShadow = false
    return m
  }
  function update(player) {
    network.update(player)
    spans.update(player)
    bores.update(player)
    for (const p of patches) {
      const d = Math.hypot(p.x - player.x, p.z - player.z)
      p.show = d < 756
      if (p.w === 100) p.step = d < 128 ? 0.5 : d < 201 ? 1 : d < 360 ? 2 : 10
    }
    for (const p of patches) {
      // Teleports must not retain every high-resolution mesh visited.
      if (!p.show) {
        if (p.obj) {
          scene.remove(p.obj)
          p.obj.geometry.dispose()
          p.obj = null
        }
        continue
      }
      const edges = p.neighbours?.map((t) => Math.max(t?.step || 10, p.step)) || []
      const key = p.step + ':' + edges.join(',')
      if (p.obj && p.key === key) continue
      if (p.obj) {
        scene.remove(p.obj)
        p.obj.geometry.dispose()
      }
      p.key = key
      p.obj = patch(p, edges)
    }
    updateTrees(player)
    for (const patch of blades)
      patch.visible =
        Math.hypot(patch.position.x - player.x, patch.position.z - player.z, patch.position.y - player.y) < 46
  }
  return { survey, district, network, spans, mouths, lights, ground, update, hill: hill.image, material, horizon, court }
}
