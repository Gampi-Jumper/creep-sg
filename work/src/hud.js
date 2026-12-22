import { inventoryWheel } from './inventoryWheel.js'
import { names } from './inventory.js'
import {objectives,pod} from './awakening.js'
import { here, bank, stadiumRadius } from './arenaPlan.js'
import { mallDoor, enterMall, mallLabel } from './mallPlan.js'
import { schoolDoor, schoolLabel, useDoor } from './schoolPlan.js'
import { churchDoor, churchLabel, useChurch } from './cathedralPlan.js'
import { servicePanel } from './servicePanel.js'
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
import { boosts } from './vending.js'
import { packet } from './packets.js'
import { bite } from './quest.js'
import { allowed, waves } from './bratwurst.js'
import { allowed as slips } from './kontrolle.js'
import { allowed as entries } from './schulstunde.js'
import { crowd, spirit } from './fanmarsch.js'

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
export function createHud(player, land, sound, bag, game, quest, explored, onMenu, saveStatus, vending) {
  for (const icon of document.querySelectorAll('svg:not([viewBox])'))
    icon.setAttribute('viewBox', '0 0 24 24')
  const story=player.story
  let lastPhase, lastGoal
  const chart = mapDisplay(player, land, explored, game, quest)
  const menu = $('menu'),
    view = $('view'),
    hint = $('hint'),
    area = $('area')
  let hintsUntil = 13,
    t = 0,
    mode = 'title'
  const press = (id, b) => $(id).setAttribute('aria-pressed', String(b))
  function release() {
    player.clear()
    game.hold(false)
  }
  let noteUntil = 0
  const wheel = inventoryWheel(bag, quest, () => !mode && !story.locked && !game.dying && !quest.mass.run && !quest.locked && !player.coach, (active, back) => {
    release()
    noteUntil = 0
    sound.pause(active || document.hidden)
    if (back) lockMouse()
  })
  let resumeLock = false
  // The machine needs the cursor too. Its own noises go on while the city waits.
  function leave() {
    mode = null
    vending.close()
    view.focus({ preventScroll: true })
    if (resumeLock) lockMouse()
    resumeLock = false
  }
  function shopping() {
    release()
    resumeLock = document.pointerLockElement === view
    if (resumeLock) document.exitPointerLock()
    mode = 'shop'
    vending.open()
  }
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
  // On with the first start, whose click allows it. After that the player decides.
  let greeted = false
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
    $('saveState').textContent = saveStatus()
    if (!menu.open) menu.showModal()
    menu.scrollTop = 0
    if (map) {
      $('destinations').open = false
      listDestinations()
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
  $('mainMenu').onclick = () => {
    resumeLock = false
    pause(null)
    mode = 'title'
    sound.pause(true)
    $('hud').hidden = true
    $('radioCaption').hidden = true
    onMenu()
  }
  function wake() {
    view.classList.remove('awake')
    void view.offsetWidth
    view.classList.add('awake')
  }
  function enter() {
    resumeLock = false
    pause(null)
    lastPhase = lastGoal = null
    noteUntil = 0
    hintsUntil = t + 13
    $('hud').hidden = false
    press('torch', player.lamp)
    if (!greeted) audio()
    greeted = true
    $('backpack').classList.toggle('equipped', bag.equipped !== 'hands')
    wake()
  }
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
    if (to && !explored.known(to.x, to.z))
      $('mapHint').textContent = 'Dieses Gebiet kennst du noch nicht. Erkunde es zuerst zu Fuss oder mit dem Tram.'
    else if (to) travel(to)
    else $('mapHint').textContent = 'Wähle einen Punkt innerhalb der Gemeindegrenze.'
  }
  const stops = $('tramStop')
  $('toTrogen').onclick = () => travel(arrivalView(+stops.value, 0))
  $('toAppenzell').onclick = () => travel(arrivalView(+stops.value, 1))
  function stopLabel(p) {
    for (const [i, d] of routes[0].stops.entries()) {
      const q = routes[0].at(d)
      if (Math.hypot(p.x - q.x, p.z - q.z) < 29)
        return i === 2 ? 'St. Gallen · AB' : i === 3 ? 'Marktplatz / Bohl' : stopNames[i]
    }
  }
  const destinations = places.map((entry) => {
    const button = document.createElement('button')
    button.textContent = entry.label
    button.onclick = () => travel(entry)
    $('places').appendChild(button)
    return { entry, button }
  })
  // Only explored places can be reached from the map, the others stay a secret.
  function listDestinations() {
    let found = 0
    for (const { entry, button } of destinations) {
      const known = explored.known(entry.x, entry.z)
      button.hidden = !known
      found += known
    }
    set('found', found + ' von ' + places.length + ' entdeckt')
    const chosen = stops.value || '3'
    stops.replaceChildren()
    routes[0].stops.forEach((distance, i) => {
      const { x, z } = routes[0].at(distance)
      if (explored.known(x, z)) stops.add(new Option(i === 2 ? 'Bahnhof AB' : stopNames[i], i, false, String(i) === chosen))
    })
    $('arrivals').hidden = !stops.length
  }

  view.oncontextmenu = (e) => e.preventDefault()
  view.onmousemove = (e) => {
    if (!mode && !game.dying && !wheel.active && !cursorReleased && !quest.locked)
      player.turn(e.movementX, e.movementY)
  }
  view.onmousedown = (e) => {
    if (mode || wheel.active || game.dying || (e.button !== 0 && e.button !== 2)) return
    if (!document.pointerLockElement) lockMouse()
    if (quest.mass.run) return
    if (e.button) game.hold(true)
    else game.strike()
  }
  window.addEventListener('mouseup', (e) => {
    if (e.button === 2) game.hold(false)
    else if (!e.button) game.release()
  })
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
    if (mode === 'shop') return leave()
    if (mode || wheel.active || game.dying) return
    if(story.locked){
      if(story.open())sound.hatch()
      release()
      view.focus({preventScroll:true})
      return
    }
    const mall = mallDoor(player)
    const door = player.mall ? null : schoolDoor(player)
    const nave = !player.mall && !player.school && churchDoor(player)
    const found = !quest.run && bag.near(player)
    if (quest.action()) ;
    else if (found && bag.take(player)) {
      noteUntil = t + 6
      set('noteTitle', names[found] + ' aufgehoben')
      set('noteText', 'Zum Ausrüsten die mittlere Maustaste halten oder I drücken.')
    }
    else if (mall) enterMall(player,mall,player.shopping)
    else if (door) useDoor(player, door, player.interior.load())
    else if (nave) {
      player.cathedral.load()
      useChurch(player)
    } else if (!player.school && !player.mall && !player.church) interact(player)
    // Both hands stay on the trolley, and the keys stay pressed.
    if (quest.shop) return shopping()
    if (!game.busy && !quest.mass.run?.sneaking) release()
    view.focus({ preventScroll: true })
  }
  $('rideAction').onclick = rideAction
  const set = (id, text) => {
    if ($(id).textContent !== text) $(id).textContent = text
  }
  function ridePanel() {
    if(story.locked){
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
    const nave = !player.mall && !player.school && churchDoor(player)
    const offer = quest.prompt()
    if (offer || quest.run || player.coach) {
      $('rideBar').hidden = !offer
      $('rideAction').hidden = !offer?.verb
      if (!offer) return true
      set('rideLine', offer.line)
      set('rideInfo', offer.info)
      if (offer.verb) set('rideVerb', offer.verb)
      return true
    }
    const found = bag.near(player)
    if (found) {
      $('rideBar').hidden = $('rideAction').hidden = false
      set('rideLine', names[found])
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
    if (nave) {
      $('rideBar').hidden = $('rideAction').hidden = false
      set('rideLine', 'Kathedrale')
      set('rideInfo', 'Nordportal')
      set('rideVerb', player.church ? 'Verlassen' : 'Betreten')
      return true
    }
    if(door){
      $('rideBar').hidden = $('rideAction').hidden = false
      set('rideLine',door.name)
      set('rideInfo',player.school ? 'Eingangshof' : (door.name==='GBS' ? 'Techniktrakt' : 'Ateliers'))
      set('rideVerb',player.school ? 'Verlassen' : 'Betreten')
      return true
    }
    const run = player.school || player.mall || player.church ? null : ride?.run || entry?.run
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
    if (mode === 'title') return
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (game.dying || wheel.key(e)) return
    const k = e.code
    if (mode === 'shop') {
      if (k === 'KeyE' || k === 'Escape') {
        e.preventDefault()
        if (!e.repeat) leave()
      } else if (vending.key(k, e.repeat)) e.preventDefault()
      return
    }
    const digit = !mode && /^(?:Digit|Numpad)([1-4])$/.exec(k)
    const sermonKey = /^(Digit|Numpad)[0-9]$/.test(k) || ['ArrowLeft','ArrowRight','Backspace'].includes(k)
    if (!mode && quest.mass.run && ((sermonKey && quest.mass.run.atPulpit) || digit || k==='KeyQ' || k==='Space' || k==='KeyH')) {
      e.preventDefault()
      if (!e.repeat) {
        if(k==='Space')player.keys.add(k)
        quest.mass.run.key(k)
      }
      return
    }
    if (digit) {
      e.preventDefault()
      if (!e.repeat) quest.eat(digit[1] - 1)
      return
    }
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
  window.addEventListener('keyup', (e) => {
    player.keys.delete(e.code)
    if (e.code === 'KeyQ') game.release()
  })
  window.addEventListener('blur', () => {
    release()
    sound.pause(true)
  })
  window.addEventListener('focus', () => sound.pause((!!mode && mode !== 'shop') || wheel.active || document.hidden))
  document.addEventListener('visibilitychange', () => {
    release()
    sound.pause((!!mode && mode !== 'shop') || document.hidden)
  })
  let blackout = false, wasReady = false
  function vitals() {
    const dead = !!game.dying
    if (dead !== blackout) {
      blackout = dead
      release()
      noteUntil = 0
      $('hud').inert = dead
      $('rideBar').inert = dead
      if (!dead) {
        $('hud').hidden = false
        press('torch', player.lamp)
        $('backpack').classList.remove('equipped')
        wake()
      }
    }
    if (game.ready !== wasReady) {
      wasReady = game.ready
      set('mouseHint', game.ready ? 'Links schlagen · Rechts halten zum Blocken' : 'Klick für 360°')
      if (game.ready) hintsUntil = Math.max(hintsUntil, t + 4)
    }
    const health = game.health
    $('pulse').setAttribute('aria-valuenow', String(health))
    $('pulse').classList.toggle('critical', health <= 25)
    $('pulse').classList.toggle('alert', game.threat)
    $('beats').style.setProperty('--health', health + '%')
    set('pulseValue', String(health))
    const guard = $('guard')
    guard.hidden = !game.ready || (game.guard === 1 && !game.raise)
    guard.classList.toggle('spent', game.spent)
    guard.style.setProperty('--guard', Math.round(game.guard * 100) + '%')
    set('guardText', game.spent ? 'Deckung gebrochen' : 'Deckung')
    $('reticle').classList.toggle('guarding', game.blocking)
    const { aim } = quest.fans
    $('reticle').hidden = mode === 'shop' || (!game.ready && !game.hit && !aim)
    // How far the shot is loaded, right below the crosshair.
    $('charge').hidden = !!mode || aim?.charge == null
    if (aim?.charge != null) {
      $('charge').style.setProperty('--at', Math.min(100, (aim.charge / aim.most) * 100) + '%')
      $('charge').dataset.level = aim.charge < aim.gold[0] ? 'low' : aim.charge <= aim.gold[1] ? 'gold' : 'high'
    }
    $('reticle').classList.toggle('landed', game.hit > 0)
    $('injury').style.opacity = String(Math.min(1, game.hurt * 2 + (health <= 25 ? .17 : 0)))
    $('signal').hidden = !dead
    if (dead) $('signal').style.opacity = String(Math.min(1, game.dying * 1.8))
  }
  // Panels of the mission, the purse and the machine. Text only changes when needed.
  let packed = ''
  function provisions() {
    const { food, meal } = quest, key = JSON.stringify(food.save())
    if (key !== packed) {
      packed = key
      $('provisions').innerHTML = food.cells
        .map((c, i) => (c ? `<li><kbd>${i + 1}</kbd>${packet(c.id)}${c.n > 1 ? `<b>${c.n}</b>` : ''}</li>` : ''))
        .join('')
    }
    $('provisions').hidden = food.empty || story.phase !== 'explore'
    $('meal').hidden = !meal
    if (!meal) return
    $('meal').firstElementChild.textContent = ['energy', 'coffee'].includes(meal.id) ? 'Trinken …' : 'Essen …'
    $('meal').style.setProperty('--done', (1 - meal.left / bite) * 100 + '%')
  }
  const count = (n, one, many) => n + ' ' + (n === 1 ? one : many)
  function warn(text) {
    $('grillWarning').hidden = !text
    set('grillWarning', text)
  }
  // Only track and time. The suitcases are on the trolley, in plain sight.
  function stationPanel(run, brief) {
    const { station } = quest, left = Math.ceil(run.clock)
    set('grillWave', brief ? 'So geht es' : 'Gleis ' + run.track + (run.phase === 'platform' ? ' · Sektor ' + run.sector : ''))
    set('grillLeft', '')
    set('grillScore', brief ? '' : Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'))
    $('grillScore').classList.toggle('tight', left <= 30)
    warn(
      quest.strayed
        ? 'Zurück zum Gepäck! ' + Math.ceil(6 - quest.strayed)
        : station.thief
          ? 'Jemand klaut Koffer! Schlag zu!'
          : station.hasty
            ? 'Zu schnell! Die Koffer rutschen.'
            : '',
    )
  }
  // Rules of the day, what is left to do and the time until the next stop.
  let listed = ''
  function tramPanel(run, brief) {
    const { tram } = quest, left = tram.left
    set('grillWave', brief ? 'So geht es' : run.phase === 'boss' ? 'Endstation' : run.plan.name)
    set('grillLeft', brief ? '' : (run.checking ? 'Noch ' + count(run.open, 'Fahrgast', 'Fahrgäste') + ' · ' : '') + 'Fehler ' + run.errors + ' von ' + slips)
    set('grillScore', left == null ? '' : Math.floor(left / 60) + ':' + String(Math.ceil(left) % 60).padStart(2, '0'))
    $('grillScore').classList.toggle('tight', left != null && left <= 20)
    const rules = brief || !run.checking ? [] : tram.rules
    const key = rules.join()
    if (key !== listed) {
      $('tramRules').innerHTML = rules.map(([name, value], i) => `<li${i > 3 ? ' class="fresh"' : ''}>${name}<b>${value}</b></li>`).join('')
      listed = key
    }
    $('tramRules').hidden = !rules.length
    warn(run.errors >= slips && !brief ? 'Kein Fehler mehr erlaubt!' : '')
  }
  // What he is doing right now, in words, so that nobody depends on the sound.
  const moods = {
    write: ['go', 'Er schreibt. Geh!'],
    punish: ['go', 'Er schreibt deinen Eintrag. Geh!'],
    warn: ['wait', 'Die Kreide schweigt …'],
    look: ['stop', 'Nicht bewegen!'],
  }
  function schoolPanel(run, brief) {
    const left = Math.ceil(run.clock), lesson = run.phase === 'lesson'
    set('grillWave', brief ? 'So geht es' : lesson ? (run.carrying ? `Folie ${run.part + 1} in der Hand` : `Folie ${run.part + 1} von 3`) : 'Pause')
    set('grillLeft', brief ? '' : 'Einträge ' + run.errors + ' von ' + entries)
    set('grillScore', lesson ? 'Pause in ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') : '')
    $('grillScore').classList.toggle('tight', lesson && left <= 30)
    $('gaze').hidden = !lesson
    if (lesson) {
      const [name, text] = moods[run.mood]
      if ($('gaze').className !== name) $('gaze').className = name
      set('gaze', text)
    }
    warn(
      quest.strayed || quest.school.strayed
        ? 'Zurück in die Aula! ' + Math.ceil(4 - quest.school.strayed)
        : run.errors >= entries && lesson
          ? 'Beim nächsten Eintrag fliegst du raus!'
          : '',
    )
  }
  // How the crowd feels, how many of them follow, and later how much the Capo can still take.
  function fanPanel(run, brief) {
    const { fans } = quest, hall = run.phase === 'hall', match = run.phase === 'match', duel = run.phase === 'capo' && fans.capo
    const left = Math.ceil(run.clock)
    set('grillWave', brief ? (run.stage ? 'Fanmarsch · Zweiter Anlauf' : 'Fanmarsch · So geht es') : hall ? fans.following + ' von ' + crowd + ' folgen dir' : duel ? 'Der Capo' : ['flight', 'shut'].includes(run.phase) ? 'Zum Spielertunnel' : 'Nachspielzeit')
    set('grillLeft', match || run.phase === 'cheer' ? 'FCSG ' + run.goals + ' : ' + run.away + ' Gäste' : '')
    set('grillScore', hall || match ? Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') : '')
    $('grillScore').classList.toggle('tight', left <= 30)
    $('mood').hidden = !hall && !duel
    $('mood').classList.toggle('foe', !!duel)
    $('mood').style.setProperty('--at', (hall ? run.mood : duel ? duel.health / duel.full : 0) * 100 + '%')
    if (hall) {
      const word = run.mood > spirit.high ? 'Zu laut' : run.mood < spirit.low ? 'Zu leise' : 'Gute Stimmung'
      set('moodText', word)
      $('mood').dataset.level = run.mood > spirit.high ? 'high' : run.mood < spirit.low ? 'low' : 'good'
    } else set('moodText', '')
    warn(brief ? '' : fans.warning())
    if (['dark', 'film', 'hush', 'shut'].includes(run.phase)) $('grill').hidden = true
  }
  const drawService = servicePanel($, set)
  function massPanel(run, brief) {
    $('grill').hidden = !brief
    $('gaze').hidden = true
    set('grillWave', 'Ruhe bitte! Der Gottesdienst läuft.')
    set('grillLeft', '')
    set('grillScore', '')
    warn('')
  }
  function missionPanels(unseen) {
    const { run, banner, broadcast, note } = quest
    const caption = mode || quest.mass.line ? null : broadcast
    if (caption) {
      set('radioSource', caption.title)
      // Keep call signs like SG-01 on one line.
      set('radioText', caption.text.replaceAll('SG-', 'SG-\u2060'))
    }
    $('radioCaption').hidden = !caption
    provisions()
    if (note) {
      set('noteTitle', note.title)
      set('noteText', note.text)
    }
    $('findNote').hidden = !!broadcast || (!note && t >= noteUntil)
    $('banner').hidden = !banner
    if (banner) {
      set('bannerTitle', banner.title)
      set('bannerText', banner.text)
    }
    const active = Object.entries(quest.boosts).filter(([, left]) => left > 0)
    $('purse').hidden = story.phase !== 'explore' || (!quest.coins && !quest.medals.mass && !quest.medals.grill && !quest.medals.train && !quest.medals.tram && !quest.medals.school && !quest.medals.fans && !active.length)
    set('coins', quest.coins + ' Fr.')
    set('boosts', active.map(([key, left]) => boosts[key].name + ' ' + Math.ceil(left) + ' s').join(' · '))
    $('grill').hidden = !run
    if (run?.kind !== 'school' && run?.kind !== 'mass') $('gaze').hidden = true
    if (!run) return
    const brief = run.phase === 'brief', train = run.kind === 'train', tram = run.kind === 'tram', school = run.kind === 'school', mass = run.kind === 'mass', fans = run.kind === 'fans'
    $('grillSteps').hidden = !brief || train || tram || school || mass || fans
    $('fanSteps').hidden = !brief || !fans || !!run.stage
    $('mood').hidden = !fans
    $('schoolSteps').hidden = !brief || !school
    $('massSteps').hidden = !brief || !mass
    $('trainSteps').hidden = !brief || !train
    $('tramSteps').hidden = !brief || !tram
    $('grill').classList.toggle('board', (train || tram || school || mass || fans) && !brief)
    if (!tram) $('tramRules').hidden = true
    if (train) return stationPanel(run, brief)
    if (tram) return tramPanel(run, brief)
    if (school) return schoolPanel(run, brief)
    if (mass) return massPanel(run, brief)
    if (fans) return fanPanel(run, brief)
    set('grillWave', brief ? 'So geht es' : 'Welle ' + (run.wave + 1) + ' von ' + waves.length)
    const open = run.sausages.filter((s) => s.state === 'raw' || s.state === 'cooking').length
    const foes = run.plan.foes - run.sent + game.guests.filter((a) => a.health).length
    set('grillLeft', run.phase === 'wave' ? 'Noch ' + count(open, 'Wurst', 'Würste') + ' · ' + count(foes, 'Infizierter', 'Infizierte') : '')
    set('grillScore', brief ? '' : 'Verloren ' + run.lost + ' von ' + allowed)
    $('grillScore').classList.toggle('tight', run.lost >= allowed - 1)
    const warning = quest.strayed
      ? 'Zurück zum Grill! ' + Math.ceil(5 - quest.strayed)
      : quest.thief
        ? 'Jemand klaut am Grill! Schlag zu!'
        : unseen
          ? 'Zum Grill! Eine Wurst ist golden.'
          : ''
    warn(warning)
  }
  return {
    enter,
    get place() {
      return area.textContent
    },
    get paused() {
      return (!!mode && mode !== 'shop') || wheel.active || document.hidden
    },
    // At the machine the picture goes on, but nothing in it moves.
    get frozen() {
      return mode === 'shop'
    },
    paint(time, unseen = false) {
      t = time
      vitals()
      missionPanels(unseen)
      $('veil').style.opacity = String(quest.veil)
      $('hud').classList.toggle('watching', !!quest.fans.scene)
      if (quest.mass.run) $('hud').hidden=false
      drawService(quest.mass)
      const [title,task]=story.phase==='explore'?quest.objective:objectives[story.phase]
      if(lastGoal!==task){
        lastGoal=task
        set('question',title)
        set('goal',task)
      }
      if(lastPhase!==story.phase){
        lastPhase=story.phase
        $('hud').classList.toggle('sealed',story.locked)
        if(lastPhase==='exit')hintsUntil=t+10
      }
      if (!$('hud').hidden) chart.mini(time)
      hint.classList.toggle('out', ridePanel() || !!quest.broadcast || t > hintsUntil || !!player.ride)
      const label =
        (Math.hypot(player.p.x-pod.x,player.p.z-pod.z)<20?'Klosterplatz':null) ||
        (player.mall && mallLabel(player.mall)) ||
        (player.school && schoolLabel(player.school)) ||
        (player.church && churchLabel(player.church)) ||
        (player.ride ? 'Im Tram' : null) ||
        (player.coach ? 'Im Extrabus' : null) ||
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
