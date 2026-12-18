import { inventoryWheel } from './inventoryWheel.js'
import { names } from './inventory.js'
import {objectives,pod} from './awakening.js'
import { here, bank, stadiumRadius } from './arenaPlan.js'
import { mallDoor, enterMall, mallLabel } from './mallPlan.js'
import { schoolDoor, schoolLabel, useDoor } from './schoolPlan.js'
import { address } from './address'
import { schoolXY } from './venuePlan.js'
import { sites } from './sites'
import { interact, serviceName } from './passenger'
import { doorReady } from './timetable'
import { arrivalView } from './traffic'
import { stopNames, routes } from './timetable'
import { local } from './hub'
import { places } from './motion'
import { mapDisplay } from './map'

const $ = (id) => document.getElementById(id)

function district({ x, z }) {
  const q = here(x,z)
  if(q && bank(q.u,q.v)<1) return stadiumRadius(q.u,q.v)<6.7 ? 'Berit Sitterstadion · Rasen' : 'Berit Sitterstadion'
  const court = schoolXY(x, z)
  if (court.x > 30 && court.x < 80 && court.z > -54 && court.z < -3) return 'GBS · Schule für Gestaltung'
  for (const site of sites) if (Math.hypot(x-site.x,z-site.z) < site.radius) return site.label
  if (x < -350) {
    const { u, v } = local(x, z)
    if (Math.abs(u) < 132 && v >= -38 && v < 16) return 'Bahnhof · Perrons'
    if (Math.abs(u) < 134 && v >= 16 && v < 80) return 'Bahnhofplatz'
  }
  if (Math.hypot(x + 558, z - 185) < 170) return 'Bahnhof'
  if (Math.hypot(x + 65, z + 198) < 58) return 'Marktplatz'
  if (Math.hypot(x - 60, z + 39) < 66) return 'St. Laurenzen'
  if (x > -110 && x < 182 && z > 18 && z < 162) return 'Stiftsbezirk'
  if (Math.hypot(x + 92, z + 35) < 297) return 'Altstadt'
  return address(x,z)?.name || 'St. Gallen'
}
export function createHud(player, land, sound, bag, game) {
  for (const icon of document.querySelectorAll('svg:not([viewBox])'))
    icon.setAttribute('viewBox', '0 0 24 24')
  const story=player.story
  let lastPhase
  const chart = mapDisplay(player, land)
  const menu = $('menu'),
    view = $('view'),
    hint = $('hint'),
    area = $('area')
  let moving = null,
    dragging = null,
    sprint = false,
    hintsUntil = 13,
    t = 0,
    mode = null
  const press = (id, b) => $(id).setAttribute('aria-pressed', String(b))
  function centerStick() {
    moving = null
    $('pad').firstElementChild.style.transform = ''
    player.axis.set(0, 0, 0)
  }
  function release() {
    dragging = null
    centerStick()
    player.clear()
    press('sprint', (sprint = false))
  }
  let noteUntil = 0
  const wheel = inventoryWheel(bag, () => !mode && !story.locked && !game.dying, (active) => {
    release()
    noteUntil = 0
    sound.pause(active || document.hidden)
  })
  let resumeLock = false
  let cursorReleased = false
  function lockMouse() {
    // A denied lock still leaves ordinary mouse movement available.
    try {
      view.requestPointerLock?.()?.catch(() => {})
    } catch {}
  }
  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === view
    if (mode && locked) document.exitPointerLock()
    if (!mode) cursorReleased = !locked
  })
  function light() {
    player.lamp = !player.lamp
    press('torch', player.lamp)
  }
  function audio() {
    press('audio', sound.toggle())
  }
  function pause(next) {
    release()
    if (next && !mode) {
      resumeLock = document.pointerLockElement === view
      if (resumeLock) document.exitPointerLock()
    }
    mode = next
    sound.pause(!!mode || document.hidden)
    if (!mode) {
      menu.close()
      view.focus({ preventScroll: true })
      if (resumeLock) lockMouse()
      resumeLock = false
      return
    }
    const map = mode === 'map'
    $('map').hidden = !map
    $('options').hidden = map
    menu.classList.toggle('large', map)
    $('menuTitle').textContent = map ? 'Stadtkarte' : 'Pause'
    if (!menu.open) menu.showModal()
    menu.scrollTop = 0
    if (map) {
      $('destinations').open = false
      chart.draw()
    }
  }
  function travel(place) {
    player.reset(place)
    pause(null)
  }
  $('pause').onclick = () => pause('settings')
  $('resume').onclick = $('close').onclick = () => pause(null)
  $('restart').onclick = () => travel()
  $('minimap').onclick = $('choose').onclick = $('atlas').onclick = () => pause('map')
  $('torch').onclick = light
  $('audio').onclick = audio
  menu.oncancel = (e) => {
    e.preventDefault()
    pause(null)
  }
  menu.onclick = (e) => {
    if (e.target !== menu) return
    const b = menu.getBoundingClientRect()
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
      pause(null)
  }
  $('mapCanvas').onclick = (e) => {
    if (chart.dragged) return
    const to = chart.target(e)
    if (to) travel(to)
    else $('mapHint').textContent = 'Wähle einen Punkt innerhalb der Gemeindegrenze.'
  }
  const stops = $('tramStop')
  stopNames.forEach((name, i) => stops.add(new Option(i === 2 ? 'Bahnhof AB' : name, i)))
  stops.value = '3'
  $('toTrogen').onclick = () => travel(arrivalView(+stops.value, 0))
  $('toAppenzell').onclick = () => travel(arrivalView(+stops.value, 1))
  function stopLabel(p) {
    for (const [i, d] of routes[0].stops.entries()) {
      const q = routes[0].at(d)
      if (Math.hypot(p.x - q.x, p.z - q.z) < 29)
        return i === 2 ? 'St. Gallen · AB' : i === 3 ? 'Marktplatz / Bohl' : stopNames[i]
    }
  }
  for (const entry of places) {
    const button = document.createElement('button')
    button.textContent = entry.label
    button.onclick = () => travel(entry)
    $('places').appendChild(button)
  }

  view.oncontextmenu = (e) => e.preventDefault()
  view.onmousemove = (e) => {
    if (!mode && !game.dying && !wheel.active && !cursorReleased && !dragging && !e.sourceCapabilities?.firesTouchEvents)
      player.turn(e.movementX, e.movementY)
  }
  view.onpointerdown = (e) => {
    if (wheel.active || game.dying) return
    if (e.pointerType === 'mouse') {
      if (!mode && e.button === 0) {
        if (!document.pointerLockElement) lockMouse()
        game.strike()
      }
      return
    }
    if (mode || dragging || e.button === 1) return
    view.focus({ preventScroll: true })
    dragging = { id: e.pointerId, x: e.clientX, y: e.clientY }
    view.setPointerCapture(e.pointerId)
  }
  view.onpointermove = (e) => {
    if (!dragging || e.pointerId !== dragging.id || mode) return
    const k = e.pointerType === 'touch' ? 1.63 : 1
    player.turn((e.clientX - dragging.x) * k, (e.clientY - dragging.y) * k)
    dragging.x = e.clientX
    dragging.y = e.clientY
  }
  view.onlostpointercapture = (e) => {
    if (dragging?.id === e.pointerId) dragging = null
  }
  const pad = $('pad')
  function steer(e) {
    if (e.pointerId !== moving || mode) return
    const b = pad.getBoundingClientRect()
    const x = e.clientX - b.left - b.width / 2,
      z = e.clientY - b.top - b.height / 2
    const radius = Math.max(37, Math.hypot(x, z))
    player.axis.set(x / radius, 0, z / radius)
    pad.firstElementChild.style.transform =
      'translate(' + player.axis.x * 37 + 'px,' + player.axis.z * 37 + 'px)'
  }
  pad.onpointerdown = (e) => {
    if (moving != null || mode) return
    moving = e.pointerId
    pad.setPointerCapture(e.pointerId)
    steer(e)
  }
  pad.onlostpointercapture = (e) => {
    if (e.pointerId === moving) centerStick()
  }
  pad.onpointermove = steer
  $('strike').onclick = () => {
    if (!mode && !wheel.active) game.strike()
  }
  $('leap').onclick = () => player.jump()
  $('sprint').onclick = () => {
    sprint = !sprint
    press('sprint', sprint)
    if (sprint) player.keys.add('run')
    else player.keys.delete('run')
  }
  const held = new Set([
    'KeyW',
    'KeyS',
    'KeyA',
    'KeyD',
    'ShiftLeft',
    'ShiftRight',
    'ArrowLeft',
    'ArrowRight',
    'ArrowUp',
    'ArrowDown',
  ])
  function rideAction() {
    if (mode || wheel.active || game.dying) return
    if(story.locked){
      if(story.open())sound.hatch()
      release()
      view.focus({preventScroll:true})
      return
    }
    const shopping = mallDoor(player)
    const door = player.mall ? null : schoolDoor(player)
    if (bag.take(player)) noteUntil = t + 6
    else if (shopping) enterMall(player,shopping,player.shopping)
    else if (door) useDoor(player, door, player.interior.load())
    else if (!player.school && !player.mall) interact(player)
    release()
    view.focus({ preventScroll: true })
  }
  $('rideAction').onclick = rideAction
  const set = (id, text) => {
    if ($(id).textContent !== text) $(id).textContent = text
  }
  function ridePanel() {
    if(story.locked){
      $('leap').hidden=true
      $('rideBar').hidden=$('rideAction').hidden=story.phase==='opening'
      set('rideLine',game.cycle === 1 ? 'SG / 01' : 'SG / 01 · Zyklus ' + game.cycle)
      set('rideInfo','Klosterplatz')
      set('rideVerb','Kapsel öffnen')
      return true
    }
    const ride = player.ride,
      entry = player.trains.entry
    const shopping = mallDoor(player)
    const door = player.mall ? null : schoolDoor(player)
    $('leap').hidden = !!player.school || !!player.mall || !!ride
    $('sprint').hidden = !!ride
    if (bag.near(player)) {
      $('rideBar').hidden = $('rideAction').hidden = false
      set('rideLine', names.bat)
      set('rideInfo', 'Am Boden')
      set('rideVerb', 'Aufheben')
      return true
    }
    if(shopping){
      $('rideBar').hidden = $('rideAction').hidden = false
      set('rideLine','Shopping Arena')
      set('rideInfo',(player.mall ? 'Ausgang ' : 'Eingang ') + shopping.name)
      set('rideVerb',player.mall ? 'Verlassen' : 'Betreten')
      return true
    }
    if(door){
      $('rideBar').hidden = $('rideAction').hidden = false
      set('rideLine',door.name)
      set('rideInfo',player.school ? 'Eingangshof' : (door.name==='GBS' ? 'Techniktrakt' : 'Ateliers'))
      set('rideVerb',player.school ? 'Verlassen' : 'Betreten')
      return true
    }
    const run = player.school || player.mall ? null : ride?.run || entry?.run
    $('rideBar').hidden = !run || !!ride?.transition
    if ($('rideBar').hidden) return false
    const next = stopNames[run.next]
    let info, verb
    if (!ride) {
      if (!next) info = 'Letzter Halt im Stadtgebiet'
      else if (!doorReady(run)) info = 'Bitte auf die offenen Türen warten'
      else if (entry.distance > 3.85) info = 'Zur offenen Tür · ' + Math.round(entry.distance) + ' m'
      else {
        info = 'Nächster Halt · ' + next
        verb = 'Einsteigen'
      }
    } else if (doorReady(run)) {
      info = 'Halt · ' + stopNames[run.stop]
      verb = 'Aussteigen'
    } else if (ride.requested != null) {
      info = 'Ausstieg · ' + stopNames[ride.requested]
      if (run.stop !== ride.requested) verb = 'Weiterfahren'
    } else if (run.stop >= 0 && run.doors > 0) {
      info = 'Halt · ' + stopNames[run.stop]
    } else if (next) {
      info = 'Nächster Halt · ' + next
      verb = 'Ausstieg vormerken'
    } else info = 'Letzter Halt · ' + stopNames[run.stop]
    set('rideLine', serviceName(run))
    set('rideInfo', info)
    $('rideAction').hidden = !verb
    if (verb) set('rideVerb', verb)
    return true
  }
  const action = {
    KeyL: () => {
      if (document.pointerLockElement === view) document.exitPointerLock()
      else lockMouse()
    },
    KeyE: rideAction,
    KeyQ: () => game.strike(),
    KeyR: () => travel(),
    KeyF: light,
    KeyT: audio,
    Space: () => player.jump(),
    KeyH: () => {
      $('hud').hidden = !$('hud').hidden
      hintsUntil = t + 7
    },
  }
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (game.dying || wheel.key(e)) return
    const k = e.code
    if (k === 'Escape' || k === 'KeyM') {
      e.preventDefault()
      if (!e.repeat) pause(k === 'KeyM' ? (mode === 'map' ? null : 'map') : mode ? null : 'settings')
      return
    }
    if (mode) return
    if (held.has(k)) {
      e.preventDefault()
      player.keys.add(k)
    }
    if (action[k]) {
      e.preventDefault()
      if (!e.repeat) action[k]()
    }
  })
  window.addEventListener('keyup', (e) => player.keys.delete(e.code))
  window.addEventListener('blur', () => {
    release()
    sound.pause(true)
  })
  window.addEventListener('focus', () => sound.pause(!!mode || wheel.active || document.hidden))
  document.addEventListener('visibilitychange', () => {
    release()
    sound.pause(!!mode || document.hidden)
  })
  let blackout = false, wasReady = false
  function vitals() {
    const dead = !!game.dying
    if (dead !== blackout) {
      blackout = dead
      release()
      noteUntil = 0
      $('hud').inert = dead
      if (!dead) {
        $('hud').hidden = false
        press('torch', player.lamp)
        $('backpack').classList.remove('equipped')
        view.classList.remove('awake')
        void view.offsetWidth
        view.classList.add('awake')
      }
    }
    if (game.ready !== wasReady) {
      wasReady = game.ready
      set('mouseHint', game.ready ? 'Linksklick zum Schlagen' : 'Klick für 360°')
      if (game.ready) hintsUntil = Math.max(hintsUntil, t + 4)
    }
    const health = game.health
    $('pulse').hidden = story.locked || !(game.ready || game.threat || health < 100)
    $('pulse').classList.toggle('critical', health <= 25)
    $('pulse').classList.toggle('alert', game.threat)
    $('beats').style.setProperty('--health', health + '%')
    set('pulseValue', String(health))
    $('strike').hidden = !game.ready
    $('reticle').hidden = !game.ready && !game.hit
    $('reticle').classList.toggle('landed', game.hit > 0)
    $('injury').style.opacity = String(Math.min(1, game.hurt * 2 + (health <= 25 ? .17 : 0)))
    $('signal').hidden = !dead
    if (dead) $('signal').style.opacity = String(Math.min(1, game.dying * 1.8))
  }
  return {
    get paused() {
      return !!mode || wheel.active || document.hidden
    },
    paint(time) {
      t = time
      vitals()
      $('findNote').hidden = time >= noteUntil
      if(lastPhase!==story.phase){
        lastPhase=story.phase
        const [title,task]=objectives[lastPhase]
        set('question',title)
        set('goal',task)
        $('hud').classList.toggle('sealed',story.locked)
        if(lastPhase==='exit')hintsUntil=t+10
      }
      if (!$('hud').hidden) chart.mini(time)
      hint.classList.toggle('out', ridePanel() || t > hintsUntil || !!player.ride)
      const label =
        (Math.hypot(player.p.x-pod.x,player.p.z-pod.z)<20?'Klosterplatz':null) ||
        (player.mall && mallLabel(player.mall)) ||
        (player.school && schoolLabel(player.school)) ||
        (player.ride ? 'Im Tram' : null) ||
        (player.bore ? 'Ruckhaldetunnel' : null) ||
        player.tunnel?.name ||
        stopLabel(player.p) ||
        (land.spans.height(player.p.x,player.p.z,player.p.y) > land.ground(player.p.x,player.p.z)+1 ? 'Brücke' : null) ||
        (Math.hypot(player.p.x - 16, player.p.z + 246) < 35 ? 'Marktplatz / Bohl' : null) ||
        land.survey.street(player.p.x, player.p.z) ||
        district(player.p)
      if (area.textContent !== label) area.textContent = label
    },
  }
}
