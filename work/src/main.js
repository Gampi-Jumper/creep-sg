import * as T from 'three'
import { createHud } from './hud'
import { soundEngine } from './sound'
import { photo } from './utils'
import { createTerrain } from './terrain'
import { createCity } from './city'
import { abbey } from './abbey'
import { mist } from './fog'
import { sky, lunar } from './sky'
import { makeRunner } from './runner'
import { roofDetails } from './roofs'
import { Movement } from './motion'
import { weather } from './rain'
import { waterPass } from './water'
import { streets } from './streets'

async function run() {
  const renderer = new T.WebGLRenderer({
    canvas: document.querySelector('#view'),
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const camera = new T.PerspectiveCamera(62, innerWidth / innerHeight, 0.067, 840)
  const quality = document.querySelector('#quality')
  try {
    const level = localStorage.getItem('nachtfall.quality')
    if (['fast', 'high', 'ultra'].includes(level)) quality.value = level
  } catch {}
  function resize() {
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    const native = window.devicePixelRatio || 1
    const [scale, ceiling] =
      quality.value === 'ultra'
        ? [Math.max(2.4, native), 9000000]
        : quality.value === 'fast'
          ? [Math.min(1.25, native), 2200000]
          : [Math.max(1.5, Math.min(2, native)), 5800000]
    renderer.setPixelRatio(Math.min(scale, Math.sqrt(ceiling / Math.max(1, innerWidth * innerHeight))))
    renderer.setSize(innerWidth, innerHeight, false)
  }
  resize()
  window.addEventListener('resize', resize)
  const scene = new T.Scene()
  const [land, city, panorama, facade, metal, moon] = await Promise.all([
    createTerrain(scene),
    createCity(scene),
    photo('sky'),
    photo('cathedral'),
    photo('render', true),
    photo('moon'),
  ])
  const atmosphere = sky(scene, panorama, moon, quality)
  quality.onchange = () => {
    try {
      localStorage.setItem('nachtfall.quality', quality.value)
    } catch {}
    resize()
  }
  delete window.pack
  city.setLand(land)
  const player = new Movement(city, land)
  const church = abbey(scene, land.ground, facade, metal, city)
  const roofs = roofDetails(scene, city)
  land.material.userData.contact = roofs.map
  const runner = makeRunner(scene)
  const contact = new T.Mesh(
    new T.PlaneGeometry(1.26, 1.04),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { alpha: { value: 0.48 } },
      vertexShader: `varying vec2 point;void main(){point=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 point;uniform float alpha;void main(){gl_FragColor=vec4(.05,.04,.03,alpha*(1.-smoothstep(.0,.5,length(point))));}`,
    }),
  )
  contact.rotation.x = -Math.PI * 0.5
  scene.add(contact)
  const streetLights = streets(scene, land, city)
  player.trains = streetLights.trains
  const rain = weather(scene, land, streetLights.bulbs)
  const haze = mist(scene, land, city, streetLights.bulbs, lunar)
  const puddles = waterPass(renderer, scene, land, quality)
  const sound = soundEngine()
  const hud = createHud(player, land, sound)
  player.onStep = (speed) => {
    const { x, z } = player.p
    sound.step(
      speed,
      player.tunnel ? 140 : land.survey.read(x, z, 2),
      player.tunnel ? 255 : land.survey.read(x, z, 3),
    )
    if (!player.tunnel) puddles.impact(player.p, t)
  }
  let last = performance.now(),
    t = 0,
    remaining = 0,
    paused = false
  const step = 1 / 120
  runner.pose(player, 0, 0)
  function render(now) {
    const dt = Math.min(0.085, Math.max(0, (now - last) / 1000))
    last = now
    if (hud.paused) {
      paused = true
      requestAnimationFrame(render)
      return
    }
    const elapsed = paused ? 0 : dt
    remaining += elapsed
    paused = false
    while (remaining >= step) {
      t += step
      player.step(step)
      remaining -= step
    }
    player.trains.tick(elapsed, player)
    const p = player.p
    const nearby = Math.hypot(p.x, p.z)
    church.visible = nearby < 1400
    roofs.details.visible = nearby < 810
    const visible = player.frame(camera, dt)
    runner.root.visible = visible && !player.firstPerson
    contact.visible = visible && player.grounded && !player.firstPerson
    if (contact.visible) {
      contact.position.copy(p)
      contact.position.y += 0.022
      contact.quaternion.copy(runner.root.quaternion)
      contact.rotateX(-Math.PI * 0.5)
    }
    runner.pose(player, dt, t)
    atmosphere(player, camera, t)
    const indoor = !!player.tunnel && p.y < 17.64
    scene.fog.density = indoor ? 0.018 : 0.044
    streetLights(camera, indoor)
    haze(player, camera, t, indoor)
    rain(p, t, indoor || !!player.ride)
    sound.shelter(indoor || !!player.ride)
    sound.rail(player)
    puddles.trains(player.trains.visible)
    if (!indoor) puddles(camera, t, dt)
    renderer.render(scene, camera)
    hud.paint(t)
    requestAnimationFrame(render)
  }
  render(last)
  document.querySelector('#loading').remove()
  document.querySelector('#hud').hidden = false
}
run().catch((e) => {
  console.error(e)
  document.querySelector('#loadText').textContent =
    '3D-Ansicht konnte nicht starten. Bitte öffne das Spiel in einem Browser mit WebGL 2. ' + e.message
})
