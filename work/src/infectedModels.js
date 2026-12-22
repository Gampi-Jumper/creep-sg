import { floorOf } from './underNavigation.js'
import * as T from 'three'
import { ball, mesh, group, rng, canvas, asTexture } from './utils.js'
import { rulerModel } from './ruler.js'
import { features } from './skull.js'
import { head } from './infectedHead.js'
import { cloth, textile, form, cord, stitch } from './tailor.js'
import { gap } from './streetNavigation.js'
import { pose } from './infectedMotion.js'
import { capo, keeper, visitor, wardrobe } from './fanWear.js'

function boot(shin, leather, rubber, trim) {
  const foot = group(shin, 0, -0.419, 0)
  form(foot, rubber, [
    [-0.088, 0.001, 0.01, 0.053],
    [-0.087, 0.061, 0.142, 0.055],
    [-0.068, 0.064, 0.149, 0.056],
    [-0.064, 0.062, 0.142, 0.056],
  ])
  form(foot, leather, [
    [-0.067, 0.062, 0.143, 0.054],
    [-0.038, 0.065, 0.136, 0.05],
    [-0.024, 0.06, 0.124, 0.039],
    [0.008, 0.059, 0.084, 0.004],
    [0.063, 0.059, 0.072, -0.002],
    [0.073, 0.043, 0.054, 0],
  ])
  for (let i = 0; i < 4; i++) {
    const y = -0.015 + i * 0.009,
      z = 0.121 - i * 0.013
    cord(
      foot,
      trim,
      [
        [-0.038, y, z - 0.015],
        [0, y + 0.004, z],
        [0.038, y, z - 0.015],
      ],
      0.0024,
      5,
    )
  }
  stitch(foot)
  return foot
}
function leg(root, m, s) {
  const thigh = group(root, 0.102 * s, 0, 0)
  form(
    thigh,
    m.pants,
    [
      [-0.475, 0.035, 0.041, 0],
      [-0.443, 0.072, 0.077, 0.007],
      [-0.41, 0.073, 0.082, 0.011],
      [-0.39, 0.081, 0.082, -0.001],
      [-0.374, 0.073, 0.072, 0],
      [-0.29, 0.085, 0.084, 0.002],
      [-0.18, 0.098, 0.108, 0.006],
      [-0.075, 0.11, 0.114, -0.007],
      [0.034, 0.102, 0.109, -0.016],
      [0.074, 0.064, 0.081, -0.012],
    ],
    0,
    0,
    0,
    0.004,
  )
  const shin = group(thigh, 0, -0.442, 0)
  form(
    shin,
    m.pants,
    [
      [-0.418, 0.071, 0.083, 0],
      [-0.389, 0.075, 0.081, 0.001],
      [-0.365, 0.063, 0.064, 0],
      [-0.352, 0.074, 0.076, 0],
      [-0.33, 0.063, 0.067, -0.008],
      [-0.29, 0.069, 0.067, -0.01],
      [-0.18, 0.08, 0.081, -0.02],
      [-0.1, 0.076, 0.08, -0.009],
      [-0.067, 0.072, 0.064, 0],
      [-0.049, 0.079, 0.079, 0.006],
      [0, 0.069, 0.074, 0.01],
      [0.031, 0.058, 0.061, 0.004],
    ],
    0,
    0,
    0,
    0.004,
  )
  cord(
    thigh,
    m.trim,
    [
      [s * 0.104, 0, 0.025],
      [s * 0.092, -0.15, 0.023],
      [s * 0.078, -0.28, 0.022],
      [s * 0.074, -0.401, 0.038],
    ],
    0.002,
  )
  const foot = boot(shin, m.boot, m.rubber, m.trim)
  return { s, thigh, shin, foot }
}
function arm(chest, m, s) {
  const shoulder = group(chest, s * 0.201, 0.395, 0)
  form(
    shoulder,
    m.coat,
    [
      [-0.345, 0.047, 0.051, 0],
      [-0.307, 0.071, 0.068, 0.002],
      [-0.264, 0.072, 0.081, 0],
      [-0.24, 0.065, 0.074, 0],
      [-0.224, 0.076, 0.079, 0.005],
      [-0.16, 0.082, 0.087, 0.002],
      [-0.062, 0.089, 0.096, -0.003],
      [0.019, 0.088, 0.099, 0.002],
      [0.06, 0.068, 0.082, 0],
      [0.084, 0.042, 0.051, 0],
      [0.095, 0.003, 0.015],
    ],
    0,
    0,
    0,
    0.004,
  )
  shoulder.scale.x = 0.89
  const elbow = group(shoulder, 0, -0.307, 0)
  form(
    elbow,
    m.coat,
    [
      [-0.247, 0.048, 0.051, 0.004],
      [-0.222, 0.061, 0.065],
      [-0.19, 0.056, 0.057],
      [-0.167, 0.069, 0.072],
      [-0.155, 0.058, 0.069],
      [-0.105, 0.075, 0.078],
      [-0.032, 0.068, 0.07],
      [0.01, 0.066, 0.074],
      [0.038, 0.047, 0.05],
    ],
    0,
    0,
    0,
    0.004,
  )
  form(
    elbow,
    m.cuff,
    [
      [-0.269, 0.045, 0.048],
      [-0.26, 0.049, 0.052],
      [-0.223, 0.051, 0.058],
    ],
    0,
    0,
    0,
    0.002,
  )
  const hand = group(elbow, 0, -0.266, 0.001)
  form(
    hand,
    m.skin,
    [
      [-0.108, 0.017, 0.042],
      [-0.083, 0.024, 0.047],
      [-0.052, 0.025, 0.045],
      [0.012, 0.031, 0.036],
      [0.031, 0.026, 0.027],
    ],
    0,
    0,
    0,
    0.001,
  )
  for (let i = 0; i < 4; i++) {
    const z = (i - 1.5) * 0.023
    const end = -0.168 + [0.022, 0.008, 0, 0.011][i]
    const knuckle = [-s * 0.011, end + 0.024, z * 1.4]
    ball(hand, m.skin, s * 0.011, -0.084, z, 0.012, 0.014, 0.013)
    cord(
      hand,
      m.skin,
      [[s * 0.01, -0.082, z], [s * 0.006, -0.122, z * 1.19], knuckle, [-s * 0.028, end, z * 1.57]],
      0.0095,
      9,
    )
    ball(hand, m.nail, -s * 0.022, end + 0.007, z * 1.57, 0.006, 0.012, 0.007).rotation.z = -0.83 * s
  }
  cord(
    hand,
    m.skin,
    [
      [0, -0.038, 0.025],
      [-s * 0.018, -0.067, 0.064],
      [-s * 0.043, -0.091, 0.073],
    ],
    0.013,
  )
  stitch(hand)
  return { s, shoulder, elbow, hand }
}
function jacket(chest, m, id) {
  const hem = id % 3 === 0 ? -0.177 : -0.071
  form(
    chest,
    m.coat,
    [
      [hem, 0.207, 0.137],
      [hem + 0.027, 0.213, 0.147],
      [0.03, 0.206, 0.143],
      [0.09, 0.203, 0.134],
      [0.14, 0.19, 0.125],
      [0.22, 0.191, 0.132],
      [0.345, 0.222, 0.15, 0.005],
      [0.427, 0.23, 0.14],
      [0.478, 0.206, 0.113, -0.015],
      [0.492, 0.163, 0.099, -0.004],
      [0.516, 0.078, 0.072, 0.01],
    ],
    0,
    0,
    0,
    0.005,
    32,
  )
  form(
    chest,
    m.skin,
    [
      [0.43, 0.081, 0.074],
      [0.52, 0.07, 0.069, 0.041],
      [0.609, 0.061, 0.067, 0.066],
      [0.649, 0.063, 0.074, 0.08],
    ],
    0,
    0,
    0,
    0.002,
  )
  const coatFront = [
    [0, hem, 0.142],
    [0.004, 0.04, 0.153],
    [0.01, 0.16, 0.137],
    [0.004, 0.33, 0.164],
    [0, 0.41, 0.15],
  ]
  cord(chest, m.cuff, coatFront, 0.012)
  cord(
    chest,
    m.trim,
    coatFront.map(([x, y, z]) => [x, y, z + 0.011]),
    0.0026,
  )
  for (let j = 0; j < 6; j++) {
    const y = hem + 0.044 + (j * (0.36 - hem)) / 6
    ball(chest, m.trim, 0.015, y, 0.149 + 0.009 * Math.cos(y * 17), 0.008, 0.008, 0.004)
  }
  // Frayed hem, shoulder piping, collar, pockets and a dirty strip on one sleeve.
  const r = rng(5928 + id)
  for (let j = 0; j < 17; j++) {
    const a = r() * Math.PI * 2
    if (Math.abs(Math.sin(a)) < 0.38) continue
    const drop = 0.022 + r() ** 3 * 0.056
    const x = Math.sin(a) * 0.205,
      z = Math.cos(a) * 0.134
    cord(
      chest,
      m.coat,
      [
        [x, hem + 0.015, z],
        [x - 0.006, hem - 0.014, z],
        [x + 0.004, hem - drop, z + 0.003],
      ],
      0.002 + r() * 0.007,
      6,
      4,
    )
  }
  for (const s of [-1, 1]) {
    cord(
      chest,
      m.cuff,
      [
        [s * 0.022, 0.382, 0.146],
        [s * 0.087, 0.468, 0.113],
        [s * 0.101, 0.523, 0.026],
        [s * 0.085, 0.544, -0.07],
        [0, 0.556, -0.111],
      ],
      0.024,
    )
    cord(
      chest,
      m.trim,
      [
        [s * 0.038, 0.407, 0.146],
        [s * 0.089, 0.464, 0.138],
        [s * 0.109, 0.507, 0.074],
      ],
      0.003,
    )
    cord(
      chest,
      m.cuff,
      [
        [s * 0.095, 0.041, 0.133],
        [s * 0.127, 0.088, 0.11],
        [s * 0.145, 0.142, 0.093],
      ],
      0.012,
    )
    cord(
      chest,
      m.trim,
      [
        [s * 0.095, 0.041, 0.145],
        [s * 0.127, 0.088, 0.122],
        [s * 0.145, 0.142, 0.105],
      ],
      0.002,
    )
    cord(
      chest,
      m.cuff,
      [
        [s * 0.092, 0.487, -0.06],
        [s * 0.15, 0.485, -0.04],
        [s * 0.224, 0.455, 0.035],
      ],
      0.007,
    )
  }
  if (id % 3 === 0) ball(chest, m.coat, 0, 0.438, -0.109, 0.175, 0.126, 0.097)
  else {
    // Torn work pass and lanyard.
    cord(
      chest,
      m.strap,
      [
        [-0.096, 0.479, 0.085],
        [-0.08, 0.405, 0.156],
        [0.044, 0.244, 0.151],
        [0.101, 0.391, 0.142],
        [0.095, 0.477, 0.081],
      ],
      0.006,
    )
    const badge = mesh(chest, new T.BoxGeometry(0.079, 0.099, 0.005), m.trim, 0.052, 0.204, 0.146)
    badge.rotation.set(0.19, 0, 0.18)
    mesh(chest, new T.BoxGeometry(0.067, 0.017, 0.006), m.strap, 0.048, 0.224, 0.152).rotation.z = 0.18
  }
  // Work jackets and rain parkas carry different trims and pocket shapes.
  if (id === 2 || id === 7) {
    for (const side of [-1, 1]) {
      cord(
        chest,
        m.trim,
        [
          [side * 0.02, 0.29, 0.159],
          [side * 0.103, 0.294, 0.138],
          [side * 0.192, 0.301, 0.075],
          [side * 0.211, 0.299, -0.034],
        ],
        0.012,
      )
      cord(
        chest,
        m.trim,
        [
          [side * 0.041, 0.421, 0.145],
          [side * 0.116, 0.42, 0.123],
          [side * 0.169, 0.413, 0.093],
        ],
        0.004,
      )
    }
  } else if (id === 0 || id === 3 || id === 8) {
    for (const side of [-1, 1]) {
      const y = side > 0 ? 0.281 : 0.307
      const pocket = mesh(chest, new T.BoxGeometry(0.104, 0.102, 0.017), m.coat, side * 0.11, y, 0.13)
      pocket.rotation.y = side * 0.38
      const flap = mesh(chest, new T.BoxGeometry(0.106, 0.032, 0.021), m.cuff, side * 0.112, y + 0.034, 0.135)
      flap.rotation.y = side * 0.38
      ball(chest, m.trim, side * 0.118, y + 0.029, 0.149, 0.005, 0.006, 0.003)
    }
  }
  stitch(chest)
}

function character(scene, faces, id, dirt, shadow) {
  const root = group(scene)
  const scale = [1.025, 1, 0.98, 1.045, 1, 0.997, 0.942, 0.956, 0.935][id]
  root.scale.setScalar(scale)
  const m = {
    coat: cloth(
      [0x646b5f, 0x495d74, 0x979992, 0x49474a, 0x527a8c, 0x463d3a, 0x725452, 0x816c4a, 0x464b54][id],
      dirt,
      0.085,
    ),
    cuff: cloth(0x3d4143, dirt, 0.065),
    trim: cloth(0xb1a684, dirt, 0.07),
    strap: cloth(0x733229, dirt, 0.111),
    pants: cloth(id % 2 ? 0x41454b : 0x434954, dirt, 0.084),
    boot: cloth(0x453b32, dirt, 0.045),
    rubber: cloth(0x24292b, dirt),
    skin: cloth(0xbca89c, dirt, 0.14),
    nail: cloth(0x51423e, dirt),
  }
  const pelvis = group(root, 0, 0.92, 0)
  ball(pelvis, m.pants, 0, 0.016, -0.013, 0.204, 0.136, 0.119)
  const chest = group(pelvis)
  chest.scale.x = [1, 1.04, 1.038, 0.94, 1, 0.97, 0.92, 0.89, 0.88][id]
  jacket(chest, m, id)
  const skull = head(chest, id, faces, m.skin, dirt)
  skull.scale.x /= chest.scale.x
  const legs = [-1, 1].map((s) => leg(pelvis, m, s))
  const arms = [-1, 1].map((s) => arm(chest, m, s))
  // Wrist tag of somebody from a capsule, in the cold light of SG/01.
  const tag = mesh(arms[1].elbow, new T.CylinderGeometry(0.048, 0.044, 0.026, 16), new T.MeshBasicMaterial({ color: 0x62c9d6 }), 0, -0.278, 0.001)
  tag.castShadow = false
  const pool = mesh(root, new T.PlaneGeometry(1.43, 1.09), shadow, 0, 0.018, 0)
  pool.rotation.x = -Math.PI / 2
  pool.castShadow = false
  return { root, pelvis, chest, skull, legs, arms, pool, tag, scale, wear: m }
}
// One of them without a life of its own, for a scene in which every bone is set by hand.
export function figure(scene, faces, id) {
  const model = character(scene, faces, id, textile(631, true), new T.MeshBasicMaterial({ visible: false }))
  model.root.traverse((part) => (part.castShadow = part.receiveShadow = false))
  return model
}

// The teacher of the evening class: tall, tie, and round glasses that catch the light.
function dress(model) {
  const { chest, skull, arms, root } = model
  model.scale = 1.1
  root.scale.setScalar(1.1)
  const wire = new T.MeshLambertMaterial({ color: 0x1b1a18, emissive: 0x0b0a09 })
  model.lens = new T.MeshBasicMaterial({ color: 0xcfe6df, transparent: true, opacity: 0.5 })
  for (const s of [-1, 1]) {
    mesh(skull, new T.TorusGeometry(0.0255, 0.0026, 8, 28), wire, s * 0.034, -0.002, 0.109).rotation.y = s * 0.2
    mesh(skull, new T.CircleGeometry(0.0245, 24), model.lens, s * 0.034, -0.002, 0.108).rotation.y = s * 0.2
    cord(skull, wire, [[s * 0.059, 0.003, 0.1], [s * 0.08, 0.004, 0.05], [s * 0.087, 0, -0.008]], 0.0022)
  }
  cord(skull, wire, [[-0.01, 0.004, 0.111], [0, 0.009, 0.115], [0.01, 0.004, 0.111]], 0.0024, 6)
  const silk = new T.MeshLambertMaterial({ color: 0x8d2420, emissive: 0x150303 })
  ball(chest, silk, 0.004, 0.425, 0.167, 0.021, 0.019, 0.014)
  const tie = mesh(chest, new T.BoxGeometry(0.052, 0.31, 0.008), silk, 0.006, 0.262, 0.172)
  tie.rotation.set(0.04, 0, 0.05)
  const tip = mesh(chest, new T.BoxGeometry(0.038, 0.038, 0.008), silk, 0.014, 0.106, 0.166)
  tip.rotation.z = Math.PI / 4
  // Chalk for the lesson, the T-square for afterwards.
  model.chalk = mesh(arms[0].hand, new T.CylinderGeometry(0.0075, 0.0085, 0.062, 10), new T.MeshLambertMaterial({ color: 0xf4f1e6, emissive: 0x5a5850 }), 0.012, -0.145, 0.03)
  model.chalk.rotation.x = 0.9
  model.square = rulerModel()
  arms[0].hand.add(model.square)
  model.square.position.set(0.012, -0.1, -0.12)
  model.square.rotation.set(1.62, 0, 0.1)
  return model
}

// Faded cassock, collar, brass buttons, cross and the Mesmer's ring of keys.
function verger({chest,pelvis}){
  const cloth=new T.MeshLambertMaterial({color:0x282126,side:T.DoubleSide})
  const linen=new T.MeshLambertMaterial({color:0xeee2bd,emissive:0x2b2421})
  const brass=new T.MeshLambertMaterial({color:0xd4a156,emissive:0x392910})
  mesh(pelvis,new T.CylinderGeometry(.22,.316,.86,16,1,true),cloth,0,-.336,0)
  mesh(chest,new T.CylinderGeometry(.193,.211,.49,16),cloth,0,.239,0)
  mesh(chest,new T.CylinderGeometry(.125,.139,.062,16),linen,0,.495,.025)
  mesh(chest,new T.BoxGeometry(.079,.069,.067),linen,0,.465,.166)
  mesh(chest,new T.BoxGeometry(.022,.128,.017),brass,0,.324,.209)
  mesh(chest,new T.BoxGeometry(.079,.018,.02),brass,0,.348,.209)
  for(let j=0;j<4;j++)mesh(chest,new T.SphereGeometry(.012,7,5),brass,0,.216-j*.056,.211)
  mesh(pelvis,new T.TorusGeometry(.049,.007,5,14),brass,.15,-.008,.17)
  for(let j=-1;j<=1;j++)mesh(pelvis,new T.BoxGeometry(.017,.116,.012),brass,.15+j*.025,-.099,.17).rotation.z=.25*j
}

// Limit the incident light, not the printed colours of fabric and skin.
// This keeps detail under the player's very close, high-intensity torch.
// Inside a tram there is hardly any of the fog from outside.
const haze = { value: 1 }
export function expose(shader) {
  shader.uniforms.haze = haze
  shader.fragmentShader = '#define IN_CABIN\nuniform float haze;\n' + shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `vec3 incident = reflectedLight.directDiffuse / max(diffuseColor.rgb, vec3(.001));
     float peak = max(incident.r, max(incident.g, incident.b));
     outgoingLight -= reflectedLight.directDiffuse * (peak / (peak + 1.17));
     #include <opaque_fragment>`,
  )
}

// A single uniform switches the eyes on for the close-up. Work in skull
// coordinates so both sockets follow the head, including its tilt.
function apparitionEyes(model, id, faces) {
  const material = model.skull.children.find(part => part.material?.emissiveMap === faces).material
  const strength = model.apparition = { value: 0 }
  const spacing = { value: features(id).eyes }
  material.onBeforeCompile = (shader) => {
    expose(shader)
    shader.uniforms.apparition = strength
    shader.uniforms.spacing = spacing
    shader.vertexShader = 'varying vec3 skullPoint;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n skullPoint = position * 1000.;')
    shader.fragmentShader = 'varying vec3 skullPoint; uniform float apparition, spacing;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `if (apparition > 0.0 && skullPoint.z > 0.0) {
        vec2 eye = vec2(abs(skullPoint.x) - spacing, skullPoint.y);
        eye.y -= .12 * eye.x;
        float sockets = 1. - smoothstep(.57, 1.7, length(eye / vec2(20., 13.)));
        float gleam = 1. - smoothstep(1.6, 3.4, length(eye));
        float streak = (1. - smoothstep(0., 3.5, abs(eye.x-6.+sin(eye.y*.26)))) *
          smoothstep(4.,12.,-eye.y) * (1. - smoothstep(25.,58.,-eye.y));
        float gray = dot(outgoingLight,vec3(.3,.6,.1));
        vec3 ghost = mix(outgoingLight,gray * vec3(.62,.76,.84),.8);
        ghost *= (1. - sockets * .99) * (1. - .88 * streak);
        ghost += vec3(1.,.82,.57) * (gleam + .15*exp(-.13*length(eye)));
        outgoingLight = mix(outgoingLight, ghost, apparition);
      }
      #include <opaque_fragment>`)
  }
}

// mine tells whose bodies belong to this scene. The class sits in the one of the school.
export function infectedModels(scene, land, faces, attach, mine = (a) => !a.deck?.room) {
  // A handful of bodies serves the whole city: they pass on to the next one of the same kind.
  const models = new Map(), idle = Array.from({ length: 14 }, () => [])
  const dirt = textile(631, true)
  const c = canvas(128)
  const shade = c.createRadialGradient(64, 64, 3, 64, 64, 64)
  shade.addColorStop(0, '#01060be6')
  shade.addColorStop(1, '#01060b00')
  c.fillStyle = shade
  c.fillRect(0, 0, 128, 128)
  const shadow = new T.MeshBasicMaterial({ map: asTexture(c), transparent: true, depthWrite: false })
  const floors = new Map(), scarf = wardrobe(expose)
  const shape = (a) => (a.guest ? 13 : a.keeper ? 12 : a.capo ? 11 : a.mesmer ? 10 : a.tutor ? 9 : a.kind)
  return (game, player, t) => {
    haze.value = player.ride && game.guests.some((a) => a.deck) ? 0.2 : 1
    // Far down the tram the seats hide whoever sits there.
    const visible = (a) => mine(a) && !a.gone && gap(player.p, a.p) < (a.deck && !a.deck.room && a.sit === 1 ? 17 : 47) && a.fall < 15 && (!player.tunnel || game.under) && !player.bore
    for (const [a, model] of models) {
      if (game.actors[a.id] === a && visible(a)) continue
      model.root.visible = false
      idle[shape(a)].push(model)
      models.delete(a)
    }
    let built = false
    for (const a of game.actors) {
      if (!a || !visible(a)) continue
      let model = models.get(a)
      if (!model) {
        model = idle[shape(a)].pop()
        if (model) models.set(a, model)
      }
      if (!model) {
        // One new body per frame, or a full tram would stop the picture.
        if (built) continue
        built = true
        model = character(scene, faces, a.kind, dirt, shadow)
        if (a.tutor) dress(model)
        if (a.mesmer) verger(model)
        if (a.capo) capo(model)
        if (a.keeper) keeper(model)
        if (a.guest) visitor(model, a.guest)
        models.set(a, model)
        model.casters = []
        model.root.traverse((part) => {
          if (part.castShadow) model.casters.push(part)
          if (part.material?.isMeshLambertMaterial) part.material.onBeforeCompile = expose
        })
        if (a.mesmer || a.capo) apparitionEyes(model, a.kind, faces)
        attach(model.root)
      }
      if (a.scarf && !model.scarf) attach((model.scarf = scarf(model, a.id)))
      if (model.scarf) model.scarf.visible = !!a.scarf
      model.root.visible = true
      if (model.apparition) model.apparition.value = a.capo ? a.breathing || 0 : a.gesture === 'growl' ? 1 : 0
      // The painted cabin shows no shadows, so a full tram does without them.
      if (model.aboard !== !!a.deck) {
        model.aboard = !!a.deck
        for (const part of model.casters) part.castShadow = !a.deck
      }
      if (a.tunnel && !floors.has(a.tunnel)) floors.set(a.tunnel, floorOf(a.tunnel))
      pose(model, a, t, a.deck ? () => a.p.y - 0.018 : a.tunnel ? floors.get(a.tunnel) : land.ground, player.p)
    }
  }
}
