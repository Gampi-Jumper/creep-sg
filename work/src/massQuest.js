import { vigour } from './inventory.js'
import { angleDelta, clamp } from './utils.js'
import { coffinRules, nails } from './coffin.js'
import {
  church, churchDoor, churchFloor, churchXY, coffin, doorstep, easel, holes, inCity, onFloor, floorPoint, pews, place, plate, seatAt, seatsPerRow,
  slide, spacious, standInChurch, straight, visible, wayTo, free,
} from './cathedralPlan.js'

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const field = { ...inCity(place.field), r: place.field.r }
export const entrance = doorstep
export const reward = { ...inCity(place.reward), yaw: 0.4, indoors: 'church' }
// Half of what the camera shows, in radians, and the cone of the torch in the dark.
export const view = { wide: 0.78, high: 0.54, torch: 0.42, far: 34 }
// Metres per second while nobody looks, seconds to pull a nail, distance of a grab.
export const stalk = { pace: 2.4, pull: 2.6, reach: 1.6, most: 6 }
// The scene after the last nail, in seconds from reading the plate.
export const scare = { lean: 1.7, knock: 2.5, burst: 3.1, hold: 0.8, black: 0.35 }
const strength = 1000

// Connects the rules of „Wer ist im Sarg?“ with the cathedral, its mourners and the dead.
export function massMission({ player, game, show, tell, chime, cry, random, open, done }) {
  let run = null, deck = null, dead = null, hits = 0, aim = -1, scene = null, wedding = 0, echo = [], warned = 0, empty = 0
  let mirror = false, glances = 0, looking = false, behind = 0
  const loose = []
  const me = () => player.church || churchXY(player.p.x, player.p.z)
  const local = (p) => p.at || churchXY(p.x, p.z)
  const eyeY = () => player.eyeY + 1.662 - churchFloor
  const yaw = () => player.yaw + church.angle
  const seated = () => game.guests.filter((a) => a.health && a.calm && a.sit === 1 && !a.dead)
  const standing = () => game.guests.filter((a) => a.health && !a.calm && !a.dead)
  // Direction from the eye in the frame of the church: 0 is straight ahead.
  const bearing = (to) => {
    const you = me()
    return angleDelta(yaw(), Math.atan2(to.x - you.x, -(to.z - you.z)))
  }
  // Whether the player sees a body at this place right now.
  function seen(at) {
    const you = me(), d = dist(at, you)
    if (d < 0.8) return true
    if (d > view.far || !visible(at, you)) return false
    const e = eyeY(), lo = Math.atan2(0.2 - e, d), hi = Math.atan2(1.75 - e, d)
    const across = Math.abs(bearing(at))
    if (run?.dark > 0) {
      if (d < 1.6) return true
      return player.lamp && across < view.torch && player.pitch - view.torch < hi && player.pitch + view.torch > lo
    }
    return across < view.wide && player.pitch - view.high < hi && player.pitch + view.high > lo
  }
  // The glass of the photograph shows what stands behind the player.
  function glancing() {
    if (!mirror || run?.dark > 0) return false
    const you = me(), at = { x: easel.glass, z: easel.z }
    if (you.x > easel.glass - 0.3 || dist(you, at) > 5.5) return false
    const e = eyeY(), up = Math.atan2((easel.low + easel.high) / 2 - e, dist(you, at))
    return Math.abs(bearing(at)) < 0.32 && Math.abs(player.pitch - up) < 0.4
  }
  function inGlass(at) {
    if (!looking || at.x > easel.glass) return false
    const you = me(), rx = 2 * easel.glass - you.x, k = (easel.glass - rx) / (at.x - rx)
    return Math.abs(you.z + k * (at.z - you.z) - easel.z) < easel.half
  }
  function rise(a, dt) {
    a.sit = Math.max(0, a.sit - dt / 0.7)
    onFloor(a.p, a.seat.x + 0.64 * (1 - a.sit), a.seat.z)
  }
  function walk(a, at, goal, speed, dt) {
    const [next] = wayTo(at, goal)
    const l = dist(at, next), step = Math.min(l, speed * dt)
    if (l > 0.01) {
      const { x, z } = slide(at.x, at.z, at.x + ((next.x - at.x) * step) / l, at.z + ((next.z - at.z) * step) / l, 0.24)
      onFloor(a.p, x, z)
      a.yaw += clamp(angleDelta(a.yaw, Math.atan2(next.x - at.x, next.z - at.z) + church.angle), -6 * dt, 6 * dt)
      a.stride += (step * Math.PI) / 0.62
    }
    a.pace = speed
  }
  const toward = (a, to, rate, dt) =>
    (a.yaw += clamp(angleDelta(a.yaw, Math.atan2(to.x - a.p.at.x, to.z - a.p.at.z) + church.angle), -rate * dt, rate * dt))
  // Where somebody stands to work at hole i: beside the coffin, on its side.
  const beside = (i) => ({ x: holes[i].x, z: Math.sign(holes[i].z) * (coffin.width / 2 + 0.42) })
  // The mourners: frozen while watched, quick while not. At the coffin they pull nails.
  function creep(a, dt) {
    const at = local(a.p), you = me()
    if (a.health < a.was) a.struck = 0.45
    a.was = a.health
    a.struck = Math.max(0, (a.struck || 0) - dt)
    if (seen(at) || inGlass(at)) {
      a.statue = !a.struck
      a.pace = 0
      a.action = null
      a.attack = 0
      // Only the head follows you, very slowly.
      toward(a, local(player.p), 0.5, dt)
      return true
    }
    a.statue = false
    if (run.phase !== 'mass') return true
    if (dist(at, you) < stalk.reach) {
      a.slot = -1
      return false
    }
    behind = Math.max(behind, 1 - dist(at, you) / 7)
    if (a.slot >= 0 && run.holes[a.slot] == null) a.slot = -1
    if (!(a.slot >= 0)) {
      let best = Infinity
      a.slot = -1
      a.work = 0
      run.holes.forEach((d, i) => {
        const taken = game.guests.some((b) => b !== a && b.health && b.slot === i)
        if (d != null && !taken && dist(at, beside(i)) < best) {
          best = dist(at, beside(i))
          a.slot = i
        }
      })
    }
    if (a.slot < 0) {
      walk(a, at, you, stalk.pace, dt)
      return true
    }
    const spot = beside(a.slot)
    if (dist(at, spot) > 0.3) {
      a.work = 0
      walk(a, at, spot, stalk.pace, dt)
      return true
    }
    a.pace = 0
    toward(a, holes[a.slot], 6, dt)
    a.work = (a.work || 0) + dt
    if (a.work >= stalk.pull) {
      a.work = 0
      const i = a.slot
      if (run.pull(i)) {
        fling(i)
        chime('pop')
        tell('Ein Nagel weniger', 'Jemand hat ihn herausgezogen, während du weggeschaut hast. ' + run.whisper(), 3.5)
      }
      a.slot = -1
    }
    return true
  }
  const settle = (a, dt) => {
    // Whoever dies while watched falls like everybody else.
    if (!a.health) return (a.statue = false)
    if (a.dead) return run?.phase !== 'boss'
    if (a.sit > 0) {
      if (!a.calm) rise(a, dt)
      return true
    }
    if (a.calm) return true
    return creep(a, dt)
  }
  // A nail flies from its hole to the floor nearby, where it can be picked up.
  function fling(i) {
    for (let n = 0; n < 12; n++) {
      const a = random() * Math.PI * 2, r = 1.4 + random() * 2.4
      const x = holes[i].x + Math.cos(a) * r, z = holes[i].z + Math.sin(a) * r
      if (!free(x, z, 0.3)) continue
      loose.push({ x, z, from: holes[i], age: 0 })
      return
    }
    loose.push({ x: holes[i].x, z: Math.sign(holes[i].z || 1) * 1.3, from: holes[i], age: 0 })
  }
  function nave() {
    return {
      room: true,
      church: true,
      inside: () => !!player.church,
      local,
      free: spacious,
      walk: (a, b) => straight(local(a), local(b)),
      path: (a, b) => wayTo(local(a), local(b)).map(({ x, z }) => floorPoint(x, z)),
      at: floorPoint,
      put: onFloor,
      facing: (dx, dz) => Math.atan2(dx, dz) + church.angle,
      move(p, dx, dz) {
        const a = local(p), b = churchXY(p.x + dx, p.z + dz)
        let { x, z } = a
        const stuck = !spacious(x, z)
        if (stuck || spacious(b.x, z)) x = b.x
        if (stuck || spacious(x, b.z)) z = b.z
        if (Math.hypot(x - a.x, z - a.z) < 1e-5) return false
        onFloor(p, x, z)
        return true
      },
      sight: (a, b) => visible(local(a), local(b)),
      release() {},
      *route(a, b) {
        return this.path(a, b)
      },
      settle,
    }
  }
  // The mourners sit in the pews and look at the coffin. Nobody shares a seat.
  function seat() {
    deck = nave()
    game.besiege(true)
    game.aboard = deck
    const taken = new Set()
    for (let n = 0, tries = 0; n < 16 && tries < 300; tries++) {
      // The front rows fill first, as at every funeral.
      const i = pews.rows - 1 - Math.floor(random() ** 1.6 * 9), side = random() < 0.5 ? 1 : -1, j = Math.floor(random() * seatsPerRow)
      if (taken.has(i + side * 100 + j * 1000) || taken.has(i + side * 100 + (j + 1) * 1000) || taken.has(i + side * 100 + (j - 1) * 1000)) continue
      taken.add(i + side * 100 + j * 1000)
      const s = seatAt(i, side, j)
      game.board(deck, s.x, s.z, Math.floor(random() * 9), { sit: 1, yaw: deck.facing(1, 0), health: vigour.infected, seat: s, stare: 0, slot: -1 })
      n++
    }
    dead = null
  }
  function clear() {
    deck = dead = null
    loose.length = 0
    mirror = false
    glances = 0
  }
  function wake(n) {
    const room = Math.max(0, stalk.most + (run?.best >= 5 ? 2 : 0) - standing().length)
    const list = seated().sort(() => random() - 0.5).slice(0, Math.min(n, room))
    for (const a of list) {
      a.slot = -1
      a.was = a.health
      game.rouse(a, 0.8)
    }
    return list.length
  }
  function omen(e) {
    if (e === 'mourners') {
      wake(2)
      show('Sie haben es gehört', 'Zwei aus der Trauergemeinde stehen auf. Sie bewegen sich nur, wenn du nicht hinsiehst.', 6)
    } else if (e === 'mirror') {
      mirror = true
      wake(1)
      show('Das Totenbild spiegelt', 'Im Glas siehst du die Kirche hinter dir. Nur dich selbst nicht.', 6)
    } else if (e === 'blackout') {
      run.blackout()
      chime('blackout')
      wake(1)
      show('Alle Kerzen aus', 'Im Dunkeln siehst du sie nicht kommen. Taschenlampe mit F.', 5)
    } else if (e === 'wedding') {
      wedding = 15
      wake(2)
      for (const a of seated()) a.stare = 1
      show('Falsches Lied', 'Die Orgel spielt den Hochzeitsmarsch. Aus dem Sarg sagt jemand leise: «Ja, ich will.»', 6)
    } else if (e === 'rise') {
      wake(4)
      show('«Bitte erheben Sie sich.»', 'Die ganze Gemeinde steht. Schau dich um, bevor du weiterhämmerst.', 5)
    } else if (e === 'complete') {
      chime('organ')
      for (const a of game.guests) if (!a.dead && a.health) Object.assign(a, { calm: true, statue: false, stare: 1, alert: false, action: null, attack: 0, slot: -1 })
      show('Sechs Nägel', 'Die Orgel bricht ab. Es klopft nicht mehr. Am Kopfende glänzt ein Namensschild.', 6)
    }
  }
  function hammer(dt) {
    if (!player.keys.has('KeyE') || aim < 0 || loose.some((n) => dist(n, me()) < 1)) return
    const events = run.strike(aim, dt)
    for (const e of events) {
      if (e === 'empty') {
        if (empty <= 0) tell('Kein Nagel', 'Der Nagel liegt irgendwo am Boden. Er glänzt im Licht.', 3)
        empty = 4
      } else if (e === 'blow') chime('hammer')
      else if (e === 'driven') {
        // The one inside answers in the rhythm of the hammer.
        echo = [0.7, 0.95, 1.2, 1.45]
        if (run.count < nails && random() < 0.6) tell('Aus dem Sarg', run.whisper(), 3.5)
      } else if (e !== 'set') omen(e)
    }
  }
  function lid(events) {
    for (const e of events) {
      if (e === 'creak') chime('creak')
      else if (e === 'push') chime('push')
      else if (e === 'held') chime('held')
      else if (e === 'popped') {
        chime('pop')
        fling(run.last)
        show('Der Deckel hebt sich', 'Ein Nagel ist herausgesprungen. Halt den Deckel mit der rechten Maustaste zu. ' + run.whisper(), 4)
      }
    }
  }
  // Whether the player presses the lid down: close, blocking and facing the coffin.
  function pressing() {
    const you = me()
    const near = Math.abs(you.x - coffin.x) < coffin.length / 2 + 0.9 && Math.abs(you.z - coffin.z) < coffin.width / 2 + 0.95
    return near && game.blocking && Math.abs(bearing(coffin)) < 1
  }
  // The hole under the crosshair, on the lid, within reach.
  function aiming() {
    const you = me(), e = eyeY(), k = Math.cos(player.pitch)
    if (player.pitch > -0.12) return -1
    const along = (e - coffin.top) / -Math.sin(player.pitch)
    const x = you.x + Math.sin(yaw()) * k * along, z = you.z - Math.cos(yaw()) * k * along
    let best = -1, d = 0.42
    holes.forEach((h, i) => {
      if (Math.hypot(h.x - x, h.z - z) < d && dist(h, you) < 1.6) {
        d = Math.hypot(h.x - x, h.z - z)
        best = i
      }
    })
    return best
  }
  // The camera of the last scene, in the frame of the church.
  function shot(t) {
    const from = scene.from
    const to = { x: plate.x - 0.32, y: coffin.top + 0.5, z: plate.z }
    const look = { x: plate.x + 0.05, y: coffin.top, z: plate.z }
    const k = Math.min(1, t / scare.lean), ease = k * k * (3 - 2 * k)
    const p = { x: from.x + (to.x - from.x) * ease, y: from.y + (to.y - from.y) * ease, z: from.z + (to.z - from.z) * ease }
    const f = { x: from.x + Math.sin(from.yaw) * 2, y: from.y - 0.4, z: from.z - Math.cos(from.yaw) * 2 }
    const l = { x: f.x + (look.x - f.x) * ease, y: f.y + (look.y - f.y) * ease, z: f.z + (look.z - f.z) * ease }
    // A slow breath while leaning over the plate.
    p.y += 0.006 * Math.sin(t * 2.2)
    const after = t - scare.burst
    // The head jerks up from the plate to the face that comes out of the coffin.
    const face = { x: p.x + (look.x - to.x), y: p.y, z: p.z + (look.z - to.z) }
    if (after > 0) {
      const k = Math.min(1, after * 9)
      l.x += (face.x - l.x) * k
      l.y += (face.y - l.y) * k
      l.z += (face.z - l.z) * k
      const shake = 0.03 * Math.exp(-after * 2.5)
      p.x += shake * Math.sin(t * 91)
      p.y += shake * Math.sin(t * 77) + 0.04 * k
      p.z += shake * Math.sin(t * 103)
    }
    return { p, l }
  }
  // Read the plate: the camera leans in, then the lid bursts open.
  function reveal() {
    const you = me()
    run.reveal()
    scene = { t: 0, from: { ...you, y: eyeY(), yaw: yaw() }, burst: false, side: Math.sign(you.z - coffin.z) || 1 }
    player.keys.clear()
    chime('heart')
  }
  function climax(dt) {
    scene.t += dt
    player.keys.clear()
    player.v.setScalar(0)
    const t = scene.t
    if (t >= scare.knock && !scene.knocked) {
      scene.knocked = true
      chime('knock')
    }
    if (t >= scare.burst && !scene.burst) {
      scene.burst = true
      chime('scare')
      cry('attack', 1)
      run.holes.fill(null)
    }
    if (t >= scare.burst + scare.hold + scare.black) awake()
  }
  // After the scare the dead stands beside the coffin, and the fight begins.
  function awake() {
    const side = scene.side
    scene = null
    standInChurch(player, { x: coffin.x + 0.2, z: side * 2.4 }, side > 0 ? 0 : Math.PI)
    const { x, z } = { x: plate.x + 0.3, z: side * 0.9 }
    dead = game.board(deck, x, z, 3, { dead: true, yaw: deck.facing(0, side), health: vigour.dead, chief: true, reach: 0.4 })
    dead.calm = false
    game.rouse(dead, 0.5)
    cry('attack', 0.8)
    run.fight()
    show('Er ist wach', 'Wer im Sarg lag, trägt deine Handschuhe. Besiege ihn.', 5)
  }
  const near = (p, r) => dist(me(), p) < r
  const nail = () => loose.findIndex((n) => near(n, 1.1))
  const self = {
    get run() {
      return run
    },
    get dead() {
      return dead
    },
    get loose() {
      return loose
    },
    get aim() {
      return run?.phase === 'mass' ? aim : -1
    },
    get mirror() {
      return mirror && !!run
    },
    // How many times the player has looked into the glass, for the figure in it.
    get glances() {
      return glances
    },
    // Something moves close behind the player, 0 to 1.
    get behind() {
      return behind
    },
    get scene() {
      return scene && { ...scene, ...shot(scene.t) }
    },
    // The candles in the church: all burn, except when the light goes out.
    get lit() {
      const on = !(run?.dark > 0) && !(run?.phase === 'reveal')
      return [0, 1, 2, 3, 4, 5, 6].map(() => on)
    },
    get open() {
      return open()
    },
    get target() {
      if (!player.church) return entrance
      if (!run || run.phase === 'brief') return field
      if (run.phase === 'boss') return dead.p
      if (run.phase === 'still') return inCity(plate)
      const free = run.holes.findIndex((d) => d != null && d < 1)
      if (free < 0 && run.spare === 0 && loose.length) return inCity(loose.reduce((a, b) => (dist(me(), a) < dist(me(), b) ? a : b)))
      return inCity(coffin)
    },
    begin() {
      run = coffinRules(random)
      hits = game.hits
      loose.length = 0
      echo = []
      wedding = 0
      mirror = false
      glances = 0
      if (!deck || !game.siege) seat()
      return run
    },
    end() {
      const won = run.phase === 'won'
      run = null
      scene = null
      if (won) return game.settle()
      clear()
      game.dismiss()
      if (player.church) standInChurch(player, place.retry)
    },
    reset() {
      run = null
      scene = null
      clear()
    },
    idle() {
      if (deck && !player.church) {
        clear()
        game.dismiss()
      }
      if (!deck && open() && player.church && !game.dying) seat()
    },
    tick(dt) {
      if (!player.church) return run.fail('Du hast die Beerdigung verlassen')
      if (run.phase === 'reveal') return climax(dt)
      if (game.hits > hits) hits = game.hits
      behind = Math.max(0, behind - dt * 2)
      empty -= dt
      wedding = Math.max(0, wedding - dt)
      const was = looking
      looking = glancing()
      if (looking && !was) glances++
      if (looking && glances === 1 && warned < 1) {
        warned = 1
        tell('Im Glas', 'Hinter dir steht jemand. Dreh dich nicht um. Oder doch.', 4)
      }
      if (echo.length) {
        echo = echo.map((e) => e - dt)
        if (echo[0] <= 0) {
          echo.shift()
          chime('knock')
        }
      }
      for (const n of loose) n.age += dt
      if (run.phase === 'mass') {
        aim = aiming()
        hammer(dt)
        lid(run.tick(dt, { held: pressing() }))
      }
      if (run.phase === 'boss' && dead && !dead.health) run.finish()
    },
    prompt() {
      if (run.phase === 'brief') return { line: 'Wer ist im Sarg?', info: 'Von innen klopft es', verb: 'Anfangen' }
      if (run.phase === 'boss' || run.phase === 'reveal') return null
      if (churchDoor(player)) return { line: 'Nordportal', info: 'Wer hinausgeht, bricht die Beerdigung ab', verb: 'Verlassen' }
      if (run.phase === 'still') return near(plate, 1.7) ? { line: 'Namensschild', info: 'Messing, frisch graviert', verb: 'Lesen' } : null
      if (nail() >= 0) return { line: 'Nagel', info: 'Vom Sarg', verb: 'Aufheben' }
      if (aim < 0) return null
      const d = run.holes[aim]
      if (d == null) return run.spare ? { line: 'Nagel ' + (aim + 1), info: 'Fehlt. Du hast einen dabei.', verb: 'E halten' } : { line: 'Nagel ' + (aim + 1), info: 'Fehlt. Er liegt am Boden.' }
      if (d >= 1) return { line: 'Nagel ' + (aim + 1), info: 'Sitzt' }
      return { line: 'Nagel ' + (aim + 1), info: d > 0 ? 'Halb drin' : 'Locker', verb: 'E halten' }
    },
    // Without a run the locked door of the crypt still has something to say.
    idlePrompt() {
      if (!player.church) return null
      if (near(place.crypt, 2.3)) return { line: 'Krypta', info: done() ? 'Abgeschlossen. Unter der Tür ist es kalt.' : 'Abgeschlossen. Das Schloss ist neu.' }
      if (done() && near(coffin, 1.8)) return { line: 'Sarg', info: 'Leer. Innen Kratzspuren, und ein Abdruck von Handschuhen.' }
      return null
    },
    // Uses up the key, except at the portal.
    action() {
      if (run.phase === 'brief') {
        run.start()
        chime('start')
        show('Wer ist im Sarg?', 'Schlag die sechs Nägel in den Deckel. E gedrückt halten. Und schau dich ab und zu um.', 5)
        return true
      }
      if (run.phase === 'still') {
        if (near(plate, 1.7)) reveal()
        else if (churchDoor(player)) return false
        return true
      }
      if (run.phase !== 'mass') return true
      const i = nail()
      if (i >= 0) {
        loose.splice(i, 1)
        run.pick()
        chime('pick')
        return true
      }
      // At the portal the key opens the door, and the funeral is over.
      if (churchDoor(player)) return false
      return true
    },
    objective() {
      if (run.phase === 'brief') return 'Lies die Regeln und fang mit E an.'
      if (run.phase === 'boss') return 'Der Tote aus dem Sarg will hinaus. Besiege ihn.'
      if (run.phase === 'still' || run.phase === 'reveal') return 'Lies das Namensschild am Kopfende des Sargs.'
      if (run.spare) return `Schlag den Nagel ein. ${run.count} von ${nails} sitzen.`
      return `Schlag die Nägel in den Sargdeckel. ${run.count} von ${nails} sitzen.`
    },
    // How loud the organ plays, how worn it is, whether a wall is in between, and which tune.
    get organ() {
      const tune = wedding > 0 ? 'wedding' : 'dirge'
      if (run && (run.phase === 'boss' || run.phase === 'still' || run.phase === 'reveal' || run.over)) return [0, 0, 0, tune]
      if (!open()) return [0, 0, 0, tune]
      if (player.church) return [run?.dark > 0 ? 0.35 : 1, run?.wear || 0, 0, tune]
      const d = dist(player.p, entrance)
      return [0.9 * Math.max(0, 1 - d / 150) ** 1.5, 0, 1, tune]
    },
    // What happens around the coffin, for the panel.
    get errand() {
      if (!run || run.phase !== 'mass') return ''
      const pulling = game.guests.find((a) => a.health && !a.calm && a.slot >= 0 && a.work > 0.2)
      if (pulling) return 'Jemand zieht an Nagel ' + (pulling.slot + 1)
      if (run.spare) return run.spare === 1 ? '1 Nagel in der Hand' : run.spare + ' Nägel in der Hand'
      if (loose.length) return loose.length === 1 ? '1 Nagel am Boden' : loose.length + ' Nägel am Boden'
      return ''
    },
  }
  return self
}
