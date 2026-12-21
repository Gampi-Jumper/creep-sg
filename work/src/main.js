import { createLauncher } from './launcher.js'
import { browserStorage, saves } from './saves.js'
import { session } from './session.js'
import { arrivalView } from './traffic'
import { stopNames } from './timetable.js'
import { tunnels } from './hub.js'
import { quest as createQuest } from './quest.js'
import { glowField, questModels } from './questModels.js'
import { schoolModels } from './schoolModels.js'
import { grillLabels } from './grillLabels.js'
import { ticketView } from './ticketView.js'
import { impacts } from './impacts.js'
import { shocks } from './shock.js'
import { encounters } from './encounters.js'
import { patrols } from './patrols.js'
import names from '../assets/names.json'
import { infectedModels } from './infectedModels.js'
import { churchFloor, inCity } from './cathedralPlan.js'
import { inventory, weapons } from './inventory.js'
import { lunge } from './glove.js'
import { inventoryModel } from './inventoryModel.js'
import { capsule } from './capsule.js'
import { railNetwork } from './railNetwork.js'
import { stadium } from './arena'
import { arenaAir } from './arenaPlan.js'
import { mallInterior } from './mall.js'
import { schoolInterior } from './school.js'
import { churchInterior, churchArt } from './nave.js'
import { naveModels, portalModel } from './naveModels.js'
import { incense } from './censer.js'
import { coachInterior } from './coach.js'
import { busStops, hallModels, pitchModels } from './fanModels.js'
import { inBore } from './ruckhalde.js'
import * as T from 'three'
import { createHud } from './hud'
import { vendingView } from './vendingView.js'
import { exploration } from './exploration.js'
import { deckHeight } from './districts'
import { soundEngine } from './sound'
import { photo, readBinary } from './utils'
import { createTerrain } from './terrain'
import { createCity } from './city'
import { abbey } from './abbey'
import { mist } from './fog'
import { sky, lunar } from './sky'
import { roofDetails } from './roofs'
import { Movement } from './motion'
import { vapour } from './vapour'
import { waterPass } from './water'
import { streets } from './streets'
import { quarters } from './quarters'

const store = saves(browserStorage())
const launcher = createLauncher(store)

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
  const [land, city, panorama, facade, metal, moon, faces, objects, voices, radio, paintings, mesmer] = await Promise.all([
    createTerrain(scene),
    createCity(scene),
    photo('sky'),
    photo('cathedral'),
    photo('render', true),
    photo('moon'),
    photo('infected'),
    readBinary('objects'),
    readBinary('voices'),
    readBinary('radio').catch(() => null),
    churchArt(),
    readBinary('mesmer').catch(() => null),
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
  const streetLights = streets(scene, land, city)
  player.trains = streetLights.trains
  streetLights.bulbs.push(...land.lights)
  const neighbourhood = quarters(scene, land, city, streetLights.bulbs, objects)
  const drawQuest = questModels(scene, land, city, streetLights.bulbs)
  const updateCapsule=capsule(scene,player.podBase,player.story)
  const bag = inventory()
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const school = schoolInterior()
  const nave = churchInterior(paintings)
  const mall = mallInterior()
  const coach = coachInterior()
  // The place with a scene of its own, for a player and for the deck of an infected.
  const placeOf = (p) => (p.church ? nave : p.school ? school : p.mall ? mall : p.coach ? coach : null)
  const sceneOf = (deck) => (deck?.church ? nave : deck?.mall ? mall : deck?.coach ? coach : deck?.room ? school : null)
  const room = (p) => placeOf(p)?.stage
  const gear = inventoryModel(scene, land, bag, (inside) => (inside === 'church' ? nave.stage : school.stage))
  const sound = soundEngine(voices, radio, mesmer)
  const game = encounters(player, bag, sound, undefined, undefined, (seed) => patrols(seed, names))
  const quest = createQuest({ player, bag, game, sound })
  const labels = grillLabels(document.getElementById('sausages'), drawQuest.meat)
  const tickets = ticketView(document.getElementById('sausages'))
  const updateImpacts = impacts(scene, land, game, player, room)
  const updateShocks = shocks(scene, game, player, room)
  const smoke = incense((a) => sceneOf(a.deck)?.stage || scene)
  const drift = vapour(scene, land)
  const haze = mist(scene, land, city, streetLights.bulbs, lunar)
  const tracks = railNetwork(scene, land, haze.attach)
  const arena = stadium(scene, land, city, streetLights.bulbs, haze.attach)
  const puddles = waterPass(renderer, scene, land, quality)
  player.interior = school
  player.cathedral = nave
  player.shopping = mall
  const animateInfected = infectedModels(scene, land, faces, haze.attach)
  const crowds = new Map([school, nave, mall, coach].map((one) => [one, infectedModels(one.stage, land, faces, () => {}, (a) => sceneOf(a.deck) === one)]))
  const drawSchool = schoolModels(school, glowField)
  const drawNave = naveModels(nave, glowField)
  const drawPortal = portalModel(scene, land, glowField, streetLights.bulbs, haze.attach)
  const drawStops = busStops(scene, land, city, streetLights.bulbs, haze.attach)
  const drawHall = hallModels(mall)
  const drawPitch = pitchModels(scene, land, arena, haze.attach, renderer, faces)
  const explored = exploration()
  const vending = vendingView(quest, player, sound, scene, school.stage)
  const hud = createHud(player, land, sound, bag, game, quest, explored, () => {
    journey.stop()
    launcher.show()
  }, () => journey.status, vending)
  const journey = session({
    player, bag, game, explored, quest, store, stopNames, tunnels, arrivalView,
    where: () => hud.place,
  })
  launcher.onStart = (slot, state) => {
    journey.start(slot, state)
    hud.enter()
  }
  window.addEventListener('pagehide', journey.save)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) journey.save()
  })
  player.onStep = (speed) => {
    if (placeOf(player)) return sound.step(speed, 140, 255, false, true)
    const { x, z } = player.p
    const inner = x >= -704 && x < 320 && Math.abs(z) < 384
    const finish = inner ? land.survey.read(x, z, 2) : land.district.finish(x, z)
    sound.step(
      speed,
      player.tunnel || player.bore ? 140 : finish,
      player.tunnel || player.bore ? 255 : land.survey.read(x, z, 3),
      deckHeight(x, z) != null,
    )
    if (!player.tunnel && !player.bore) puddles.impact(player.p, t)
  }
  let last = performance.now(),
    t = 0,
    remaining = 0,
    paused = false,
    prepared = false
  const step = 1 / 120
  function render(now) {
    const dt = Math.min(0.085, Math.max(0, (now - last) / 1000))
    last = now
    // One frame behind the launcher compiles the shaders before the game starts.
    if (hud.paused && prepared) {
      paused = true
      requestAnimationFrame(render)
      return
    }
    const elapsed = paused || !prepared || hud.frozen ? 0 : dt
    prepared = true
    remaining += elapsed
    paused = false
    while (remaining >= step) {
      t += step
      if (!game.dying && !quest.locked) player.step(step)
      remaining -= step
    }
    player.trains.tick(elapsed, player)
    // Physics contact and short animation events survive slow render frames.
    const steps = Math.ceil(elapsed * 30)
    for (let i = 0; i < steps; i++) game.step(elapsed / steps)
    quest.tick(elapsed)
    sound.broadcast(quest.broadcast, hud.frozen, quest.mass.line)
    sound.organ(...quest.mass.organ)
    animateInfected(game, player, t)
    journey.tick(elapsed)
    const p = player.p
    const nearby = Math.hypot(p.x, p.z)
    church.visible = nearby < 1400
    roofs.details.visible = nearby < 810
    player.lunge = still ? 0 : lunge(game.swing, weapons[bag.equipped])
    player.frame(camera)
    // The pulpit sequence takes over the first-person camera.
    const shot = player.church && quest.mass.scene
    if (shot) film(camera, shot)
    if (quest.fans.scene) stare(camera, quest.fans.scene)
    updateImpacts(elapsed)
    updateShocks(elapsed, camera)
    smoke(game, t)
    vending.update(camera, dt)
    gear.update(player, haze.attach)
    const interior = placeOf(player)
    if (interior) {
      sound.shelter(true, true)
      sound.rail(player)
      crowds.get(interior)(game, player, t)
      if (player.school) drawSchool(quest, player, t)
      if (player.church) drawNave(quest, player, t, camera)
      if (player.mall) drawHall(quest, player, t)
      interior.render(renderer, camera, player, t)
      if (!vending.closeness && !quest.mass.run && !player.coach) gear.draw(renderer, camera, player, t, elapsed, game, quest.fans)
      hud.paint(t)
      requestAnimationFrame(render)
      return
    }
    updateCapsule(p)
    drawQuest(quest, player, t)
    drawPortal(quest, p, t)
    drawStops(quest, p, t)
    tracks(p)
    arena(p)
    drawPitch(quest, player, t, elapsed)
    const air = arenaAir(p)
    const bore = player.bore || (!!player.ride && inBore(p))
    const indoor = bore || (!!player.tunnel && p.y < 17.64)
    scene.fog.density = indoor ? 0.018 : (air?.density ?? 0.044)
    atmosphere(player, camera, t)
    if (!indoor) neighbourhood(p, t)
    streetLights(camera, indoor, t, bore)
    haze(player, camera, t, indoor)
    drift(p, t, indoor || !!player.ride || air?.cover)
    sound.shelter(indoor || !!player.ride || air?.cover || player.story.locked,player.story.locked)
    sound.rail(player)
    puddles.trains(player.trains.visible)
    if (!indoor) puddles(camera, t, dt)
    renderer.render(scene, camera)
    if (!vending.closeness) gear.draw(renderer, camera, player, t, elapsed, game, quest.fans)
    tickets(quest, camera)
    hud.paint(t, labels(quest, camera))
    requestAnimationFrame(render)
  }
  render(last)
  launcher.ready()
}
run().catch((e) => {
  console.error(e)
  launcher.fail(
    '3D-Ansicht konnte nicht starten. Bitte öffne das Spiel in einem Browser mit WebGL 2. ' + e.message,
  )
})

// Draws the eyes of the player towards a place, and closer to it.
const gaze = new T.Matrix4(), aim = new T.Quaternion(), focus = new T.Vector3()
function stare(camera, { x, y, z, k, zoom, wide }) {
  gaze.lookAt(camera.position, focus.set(x, y, z), camera.up)
  camera.quaternion.slerp(aim.setFromRotationMatrix(gaze), k)
  // As close as it takes to see the whole width.
  const fov = 2 * T.MathUtils.RAD2DEG * Math.atan(wide / camera.aspect / camera.position.distanceTo(focus))
  camera.fov = T.MathUtils.lerp(camera.fov, fov, zoom)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
// Places the camera of a scripted shot, given in the frame of the church.
function film(camera, { p, l }) {
  const at = inCity(p), to = inCity(l)
  camera.position.set(at.x, p.y + churchFloor, at.z)
  camera.lookAt(to.x, l.y + churchFloor, to.z)
  camera.updateMatrixWorld()
}
