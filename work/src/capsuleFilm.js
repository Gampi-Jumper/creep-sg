import * as T from 'three'
import { asTexture, canvas, clamp, group, matte, mesh, mix, rng, vec } from './utils.js'
import { capsule } from './capsule.js'
import { figure } from './infectedModels.js'
import { hood } from './fanWear.js'

// The recording on the video wall: a camera at the Klosterplatz, five nights in a row.
// The voice from the radio carries somebody back into the capsule and shuts it from outside.
const { sin, cos, max, min, abs, PI, floor } = Math
const smooth = (a, b, v) => T.MathUtils.smoothstep(v, a, b)
export const cuts = [
  { at: 0.7, name: 'NACHT 3', clock: '03:12' },
  { at: 4.7, name: 'NACHT 11', clock: '03:09' },
  { at: 8.1, name: 'NACHT 19', clock: '03:14' },
  { at: 11.6, name: 'HEUTE NACHT', clock: '03:11' },
  { at: 15.3, name: 'WARTET AUF SG-01', clock: 'JETZT' },
]
const width = 960, height = 351

function square() {
  const c = canvas(1024, 512), r = rng(612)
  const sky = c.createLinearGradient(0, 0, 0, 512)
  sky.addColorStop(0, '#0d141a')
  sky.addColorStop(1, '#2a363c')
  c.fillStyle = sky
  c.fillRect(0, 0, 1024, 512)
  // The two towers and the long roof of the cathedral
  c.fillStyle = '#4b5458'
  c.fillRect(0, 250, 1024, 262)
  c.fillStyle = '#272f33'
  c.beginPath()
  c.moveTo(-10, 252)
  c.lineTo(90, 176)
  c.lineTo(960, 176)
  c.lineTo(1034, 252)
  c.fill()
  for (const x of [330, 560]) {
    c.fillStyle = '#596367'
    c.fillRect(x, 60, 118, 452)
    c.fillStyle = '#22292d'
    c.beginPath()
    c.moveTo(x - 8, 62)
    c.bezierCurveTo(x + 4, 8, x + 34, 22, x + 59, -30)
    c.bezierCurveTo(x + 84, 22, x + 114, 8, x + 126, 62)
    c.fill()
    c.fillStyle = '#0d1215'
    for (const y of [92, 220, 350]) {
      c.fillRect(x + 42, y + 16, 34, 74)
      c.beginPath()
      c.arc(x + 59, y + 16, 17, PI, 0)
      c.fill()
    }
  }
  c.fillStyle = '#10161a'
  for (let x = 30; x < 1010; x += 74) if (abs(x - 505) > 200) c.fillRect(x, 300, 30, 96)
  for (let i = 0; i < 900; i++) {
    c.fillStyle = r() < 0.5 ? '#00000022' : '#ffffff0c'
    c.fillRect(r() * 1024, r() * 512, 2 + r() * 26, 1 + r() * 8)
  }
  return asTexture(c)
}
function cobbles() {
  const c = canvas(512), r = rng(88)
  c.fillStyle = '#23292b'
  c.fillRect(0, 0, 512, 512)
  for (let y = 0; y < 512; y += 26)
    for (let x = (y / 26) % 2 ? -14 : 0; x < 512; x += 30) {
      const v = 66 + r() * 38
      c.fillStyle = `rgb(${v},${v + 4},${v + 3})`
      c.fillRect(x + 2, y + 2, 26, 22)
    }
  const map = asTexture(c)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(9, 9)
  return map
}
// Bones of a figure by hand: angles as in infectedMotion.js.
function stand({ pelvis, chest, skull, arms, legs }, { y = 0.9, hips = 0, lean = 0, turn = 0, nod = 0, look = 0, tilt = 0, left, right, step = [0, 0, 0, 0] }) {
  pelvis.position.set(0, y, 0)
  pelvis.rotation.set(hips, 0, 0)
  chest.rotation.set(lean, turn, 0)
  skull.position.set(0, 0.647, 0.09)
  skull.rotation.set(nod, look, tilt)
  legs.forEach(({ thigh, shin, foot }, i) => {
    thigh.rotation.set(step[i * 2], 0, 0)
    shin.rotation.set(step[i * 2 + 1], 0, 0)
    foot.rotation.set(-step[i * 2] - step[i * 2 + 1], 0, 0)
  })
  arms.forEach(({ s, shoulder, elbow, hand }, i) => {
    const [raise = 0, round = 0, out = 0.1, bend = 0, wrist = 0.2] = i ? left : right
    shoulder.rotation.set(raise, s * round, s * out)
    elbow.rotation.set(bend, 0, 0)
    hand.rotation.set(wrist, -s * 0.4, 0)
  })
}

export function capsuleFilm(renderer, faces) {
  const options = { type: T.HalfFloatType, generateMipmaps: false }
  let set = null, last = -1
  const film = { texture: null, light: 0.5, render }
  function build() {
    const scene = new T.Scene()
    scene.background = new T.Color(0x0a0f12)
    const stage = group(scene), story = { hatch: 1, wake: 1 }
    const update = capsule(stage, 0, story), pod = stage.children[0], home = pod.position.clone()
    pod.position.set(0, 0, 0)
    pod.rotation.y = 0
    const ground = mesh(scene, new T.PlaneGeometry(60, 60).rotateX(-PI / 2), matte(0xffffff, { map: cobbles() }), 0, -0.15, 0)
    const back = mesh(scene, new T.PlaneGeometry(64, 32), new T.MeshBasicMaterial({ map: square() }), 0, 11.5, 25)
    back.rotation.y = PI
    for (const m of [ground, back]) m.castShadow = m.receiveShadow = false
    // The one who shuts it. Tall, a hood, nothing below it but two reflections.
    const carrier = figure(scene, faces, 3), you = figure(scene, faces, 4)
    hood(carrier)
    for (const part of ['coat', 'pants', 'cuff', 'skin']) carrier.wear[part].color.setHex(part === 'cuff' ? 0x1b2022 : 0x20262a)
    for (const part of ['coat', 'pants', 'cuff']) you.wear[part].color.setHex(part === 'cuff' ? 0x9fb0b3 : 0xc3cdcc)
    carrier.root.scale.setScalar(1.09)
    for (const one of [carrier, you]) one.tag.visible = true
    stage.traverse((m) => (m.castShadow = m.receiveShadow = false))
    // The infrared lamp of the camera, and the glow of the square.
    const ray = new T.SpotLight(0xffffff, 190, 30, 0.62, 0.8, 1.55)
    const sky = new T.HemisphereLight(0x9fb2ba, 0x30302c, 0.75)
    scene.add(ray, ray.target, sky)
    const eye = new T.PerspectiveCamera(30, width / height, 0.1, 80)
    const raw = new T.WebGLRenderTarget(width / 2, floor(height / 2), options)
    const target = new T.WebGLRenderTarget(width, height, options)
    const words = canvas(width, height), text = asTexture(words)
    text.generateMipmaps = false
    text.minFilter = T.LinearFilter
    const look = new T.ShaderMaterial({
      uniforms: { picture: { value: raw.texture }, words: { value: text }, time: { value: 0 }, snow: { value: 1 }, roll: { value: 0 } },
      vertexShader: 'varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 at;uniform sampler2D picture,words;uniform float time,snow,roll;
        float hash(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23))+time*7.13)*43758.55);}
        void main(){
          vec2 p=at;
          float line=floor(p.y*176.);
          float tear=step(.86,hash(vec2(line*.13,3.)))*snow+.12*snow;
          p.x+=(hash(vec2(line,1.))-.5)*(.004+.16*tear);
          p.y=fract(p.y+roll);
          vec3 c=texture2D(picture,p).rgb;
          float l=dot(c,vec3(.32,.55,.13));
          l=pow(max(l,0.),.8)*1.35;
          float n=hash(floor(at*vec2(480.,176.)));
          l=mix(l,n*n*.95,snow*.92)+(n-.5)*.055;
          l*=.86+.14*sin(at.y*702.);
          l*=1.+.35*exp(-pow((fract(at.y*1.-time*.13)-.5)*14.,2.));
          l*=1.-.62*pow(length((at-.5)*vec2(1.05,1.2)),2.4);
          vec3 tone=mix(vec3(.42,.62,.6),vec3(.93,1.,.96),clamp(l,0.,1.));
          vec4 ink=texture2D(words,at);
          vec3 show=tone*max(l,0.);
          show=mix(show,ink.rgb*(.86+.14*n),ink.a*(1.-snow*.75));
          gl_FragColor=vec4(show,1.);
        }`,
      depthTest: false, depthWrite: false,
    })
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), look)
    quad.frustumCulled = false
    const flat = new T.Scene()
    flat.add(quad)
    film.texture = target.texture
    return { scene, story, update, home, carrier, you, ray, eye, raw, target, look, flat, words, text, label: '' }
  }
  function letters({ words: c, text }, cut, blink) {
    c.clearRect(0, 0, width, height)
    c.textBaseline = 'middle'
    c.shadowColor = '#000'
    c.shadowBlur = 7
    c.fillStyle = '#e9f5ef'
    c.font = 'bold 24px monospace'
    c.textAlign = 'left'
    c.fillText('KLOSTERPLATZ  KAMERA 2', 30, 34)
    c.textAlign = 'right'
    c.fillText(cut?.clock || '--:--', width - 56, 34)
    if (blink) {
      c.fillStyle = '#ff4b33'
      c.beginPath()
      c.arc(width - 36, 33, 8, 0, 7)
      c.fill()
    }
    if (cut) {
      const now = cut === cuts.at(-1)
      c.textAlign = now ? 'center' : 'left'
      c.fillStyle = now ? '#ffd27c' : '#e9f5ef'
      c.font = `bold ${now ? 66 : 54}px Barlow, sans-serif`
      c.fillText(cut.name, now ? width / 2 : 30, height - 46)
    }
    c.shadowBlur = 0
    text.needsUpdate = true
  }
  const basis = new T.Matrix4().makeBasis(vec(0, 0, -1), vec(-1, 0, 0), vec(0, 1, 0))
  const lying = new T.Quaternion().setFromRotationMatrix(basis), turn = new T.Quaternion(), up = vec(0, 1, 0), spot = vec()
  // Everybody in front of the camera at this second of the recording.
  function act({ story, carrier, you, eye, ray }, index, t, age) {
    const lit = { left: [0.05, 0.1, 0.12, -0.12], right: [0.05, 0.1, 0.12, -0.12] }
    carrier.root.visible = index < 4
    you.root.visible = index < 4
    story.hatch = 1
    story.wake = 1
    let from = [-4.6, 2.75, -6.1], to = [-0.2, 1.05, -0.9], fov = 25
    const place = (one, x, y, z, yaw) => {
      one.root.position.set(x, y, z)
      one.root.quaternion.setFromAxisAngle(up, yaw)
    }
    if (index <= 0) {
      // Night 3: out of the dark, with somebody in his arms.
      const k = clamp(t / 4, 0, 1), x = mix(4.6, 0.25, k), z = mix(-3.6, -2.3, k), yaw = -PI / 2 + 0.3, phase = t * 5.4, s = sin(phase)
      place(carrier, x, -0.15, z, yaw)
      stand(carrier, { y: 0.89 + 0.018 * cos(phase * 2), lean: 0.06, turn: 0.06 * s, nod: 0.16, left: [-0.42, 0.2, 0.05, -1.32], right: [-0.42, 0.2, 0.05, -1.32], step: [-0.42 * s, 0.1 + 0.55 * max(0, cos(phase)), 0.42 * s, 0.1 + 0.55 * max(0, -cos(phase))] })
      spot.set(0.95, 1.13, 0.43).applyAxisAngle(up, yaw)
      you.root.position.set(x + spot.x, -0.15 + spot.y + 0.018 * cos(phase * 2), z + spot.z)
      you.root.quaternion.setFromAxisAngle(up, yaw).multiply(lying)
      const sway = 0.09 * sin(phase)
      stand(you, { y: 0.92, hips: 0.12, lean: -0.1, nod: -0.85 + sway, look: 0.3, left: [1.25 + sway, 0, 0.25, -0.2], right: [0.3, 0.4, 0.05, -1.1], step: [-0.55, 1.25 + sway, -0.42, 1.1 - sway] })
    } else if (index === 1) {
      // Night 11: propped up like a coat on a hook. He straightens the collar.
      const lean = 1 - smooth(2.1, 3, t), fix = sin(t * 5) * 0.05 * lean
      place(you, 0, 0.15, -0.05, PI)
      stand(you, { y: 0.86, lean: 0.12, nod: 0.62 - 0.1 * lean + fix, tilt: 0.22, left: [0.08, 0, 0.1, -0.1], right: [0.08, 0, 0.1, -0.1], step: [-0.28, 0.5, -0.22, 0.42] })
      place(carrier, -0.05, -0.1, mix(-2.15, -1.2, lean), 0.05)
      stand(carrier, { y: 0.9, lean: 0.1 + 0.12 * lean, nod: 0.2, tilt: 0.12, left: [mix(0, -1.35, lean) + fix, -0.05, 0.05, -0.35 * lean], right: [mix(0, -1.42, lean) - fix, -0.05, 0.05, -0.3 * lean], step: [0.1 * lean, 0.05, -0.15 * lean, 0.1] })
      from = [-3.9, 2.5, -4.9]
      fov = 24
    } else if (index === 2) {
      // Night 19: the lid.
      const k = smooth(0.5, 2, t)
      story.hatch = 1 - k
      place(you, 0, 0.15, -0.05, PI)
      stand(you, { y: 0.86, lean: 0.12, nod: 0.62, tilt: -0.2, left: [0.08, 0, 0.1, -0.1], right: [0.08, 0, 0.1, -0.1], step: [-0.28, 0.5, -0.22, 0.42] })
      place(carrier, 0.35, -0.15, mix(-2.65, -1.75, k), 0)
      stand(carrier, { y: 0.9, lean: 0.12 * k, nod: 0.1, ...lit, right: [mix(-2.75, -1.35, k), 0, 0.05, -0.15], left: [mix(-2.65, -1.25, k), 0, 0.05, -0.2] })
      from = [-3.6, 2.6, -5.6]
      fov = 27
    } else if (index === 3) {
      // Tonight: he knows about the camera.
      story.hatch = 0
      const turned = smooth(0.7, 1.7, t), wave = smooth(1.75, 2.3, t)
      place(you, 0, 0.15, -0.05, PI)
      stand(you, { y: 0.86, lean: 0.1, nod: 0.6, ...lit, step: [-0.28, 0.5, -0.22, 0.42] })
      const yaw = Math.atan2(-3.3 - 0.55, -5 + 1.9)
      place(carrier, 0.55, -0.15, -1.9, mix(0.2, yaw, turned * 0.62))
      stand(carrier, { y: 0.92, lean: 0.03, nod: -0.16 * turned, look: turned * -0.72, tilt: 0.3 * wave, ...lit, right: [mix(0.05, -2.25, wave), 0.1, 0.12 + 0.22 * wave + 0.17 * wave * sin(t * 6), mix(-0.12, -0.75, wave)] })
      from = [-3.3, 2.35, -5]
      to = [0.42, 1.35, -1.5]
      fov = mix(27, 17, smooth(0.9, 2.4, t))
    } else {
      // Nobody. The lid is open.
      story.wake = sin(age * 23) > 0.75 ? 0.1 : 1
      from = [-2.4, 2.1, -5.6]
      to = [0, 1.1, -0.6]
      fov = mix(29, 23, smooth(0, 3.7, t))
    }
    eye.position.set(...from)
    eye.fov = fov
    eye.lookAt(...to)
    eye.updateProjectionMatrix()
    ray.position.set(from[0], from[1] + 0.3, from[2])
    ray.target.position.set(...to)
  }
  function render(age) {
    set ||= build()
    // Worn tape: thirteen pictures a second are enough.
    const frame = floor(age * 13)
    if (frame === last) return
    last = frame
    let index = -1
    while (index < cuts.length - 1 && age >= cuts[index + 1].at) index++
    const cut = cuts[index], t = cut ? age - cut.at : 0
    const next = cuts[index + 1]?.at ?? 99
    // Snow at the start, between the nights, and for good at the end.
    const snow = max(index < 0 ? 1 : 0, 1 - smooth(0.05, 0.3, t), smooth(next - 0.16, next - 0.04, age), 0.5 * max(0, sin(age * 1.7) - 0.93) * 10)
    act(set, index, t, age)
    set.update(set.home)
    const label = index + '|' + (floor(age * 1.6) % 2)
    if (label !== set.label) {
      set.label = label
      letters(set, cut, floor(age * 1.6) % 2 === 0)
    }
    const { uniforms } = set.look
    uniforms.time.value = age % 17
    uniforms.snow.value = clamp(snow, 0, 1)
    uniforms.roll.value = snow > 0.4 ? 0.3 * sin(age * 9) * snow : 0
    film.light = 0.4 + 0.6 * uniforms.snow.value
    const before = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate
    renderer.shadowMap.autoUpdate = false
    renderer.setRenderTarget(set.raw)
    renderer.render(set.scene, set.eye)
    renderer.setRenderTarget(set.target)
    renderer.render(set.flat, set.eye)
    renderer.setRenderTarget(before)
    renderer.shadowMap.autoUpdate = auto
  }
  return film
}
