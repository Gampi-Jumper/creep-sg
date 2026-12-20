import { vigour } from './inventory.js'
import { angleDelta, clamp } from './utils.js'
import { gap } from './streetNavigation.js'
import { messe, sayings, total } from './messe.js'
import {
  candles, church, churchDoor, churchXY, doorstep, slide, floorPoint, inCity, onFloor, pews, pewX, place, seatAt, seatsPerRow, spacious, standInChurch,
  straight, visible, wayTo,
} from './cathedralPlan.js'

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const field = { ...inCity(place.field), r: place.field.r }
export const entrance = doorstep
export const reward = { ...inCity(place.reward), yaw: 0.4, indoors: 'church' }
// Real fire keeps them at a distance, in metres. The torch does not count.
// The own flame only keeps them at arm's length: from there they still lunge.
export const glare = { flame: 2.3, candle: 5, source: 3.4 }
const strength = 1000
// Seconds he needs at a wick and at the player's flame, and how long a blow keeps him down.
const busy = { snuff: 2.2, douse: 0.9 }
// A blow sends him stumbling back to the sacristy, where he catches his breath.
export const daze = { stagger: 1.2, flee: 1.5, rest: 6, less: 0.5, least: 3 }

// Connects the rules of „Letzte Messe“ with the cathedral and its congregation.
export function massMission({ player, game, show, tell, chime, random, open, done }) {
  let run = null, deck = null, sexton = null, aim = null, work = 0, rest = 0, dazes = 0, hits = 0, said = 0, kept = []
  const me = () => player.church || churchXY(player.p.x, player.p.z)
  const local = (p) => churchXY(p.x, p.z)
  const seated = () => game.guests.filter((a) => a.health && a.calm && a.sit === 1 && !a.sexton)
  const standing = () => game.guests.filter((a) => a.health && !a.calm && !a.sexton)
  const say = () => sayings[said++ % sayings.length]

  // Everything that burns, with the distance it keeps them away.
  function lights() {
    const list = [{ ...place.source, r: glare.source }]
    candles.forEach((c, i) => run?.lit[i] && list.push({ ...c, r: glare.candle }))
    if (run?.flame && player.church) list.push({ ...me(), r: glare.flame, own: true })
    return list
  }
  function shy(a, dt) {
    const at = local(a.p), you = me()
    let from = null, over = 0
    for (const s of lights()) {
      const d = dist(at, s)
      if (s.r - d > over) {
        over = s.r - d
        from = s
      }
    }
    const face = () => (a.yaw += clamp(angleDelta(a.yaw, Math.atan2(player.p.x - a.p.x, player.p.z - a.p.z)), -4 * dt, 4 * dt))
    if (!from) {
      // At the edge of the light the player stands in, they wait and sway.
      const edge = lights().find((s) => !s.own && dist(at, s) < s.r + 0.7 && dist(you, s) < s.r)
      if (!edge) return false
      a.pace *= Math.exp(-dt * 8)
      face()
      return true
    }
    const d = dist(at, from) || 1, speed = 1.35 * dt
    const { x, z } = slide(at.x, at.z, at.x + ((at.x - from.x) / d) * speed, at.z + ((at.z - from.z) / d) * speed, 0.24)
    onFloor(a.p, x, z)
    a.pace = 1.35
    a.stride += (speed * Math.PI) / 0.95
    a.alert = true
    a.route = []
    a.search = null
    face()
    return true
  }
  function rise(a, dt) {
    a.sit = Math.max(0, a.sit - dt / 0.7)
    onFloor(a.p, a.seat.x + 0.64 * (1 - a.sit), a.seat.z)
  }
  // Until the last candle the sexton follows his own round.
  function drive(a, dt) {
    const at = local(a.p), you = me()
    a.snuffs = clamp(a.snuffs + (work ? dt : -dt) * 3, 0, 1)
    if (a.dazed > 0) {
      a.dazed -= dt
      a.pace *= Math.exp(-dt * 10)
      work = 0
      return true
    }
    rest -= dt
    if (a.fleeing) {
      const home = place.sacristy
      if (dist(at, home) < 1.1) {
        a.fleeing = false
        // Each time he hides a little shorter.
        a.dazed = Math.max(daze.least, daze.rest - daze.less * (dazes - 1))
        aim = null
        return true
      }
      walk(a, at, home, daze.flee, dt)
      return true
    }
    const mine = run.flame && player.church && dist(you, at) < 4.6 && visible(at, you)
    if (aim != null && aim >= 0 && !run.lit[aim]) aim = null
    if (mine) aim = -1
    else if (aim === -1 || aim == null) {
      let best = Infinity
      aim = null
      candles.forEach((c, i) => {
        if (run.lit[i] && dist(c, at) < best) {
          best = dist(c, at)
          aim = i
        }
      })
    }
    const goal = aim == null ? you : aim < 0 ? you : candles[aim]
    const d = dist(at, goal)
    const close = aim == null ? 2.4 : aim < 0 ? 1.9 : 1.05
    if (d < close && (aim == null || rest <= 0)) {
      if (aim == null) {
        work = 0
        a.pace *= Math.exp(-dt * 8)
        return true
      }
      a.yaw += clamp(angleDelta(a.yaw, Math.atan2(goal.x - at.x, goal.z - at.z) + church.angle), -5 * dt, 5 * dt)
      a.pace *= Math.exp(-dt * 10)
      work += dt
      if (aim >= 0 && work >= busy.snuff) {
        work = 0
        if (run.snuff(aim)) {
          chime('snuff')
          tell(candles[aim].name + ' gelöscht', say(), 3)
        }
        aim = null
      } else if (aim < 0 && work >= busy.douse) {
        work = 0
        rest = 1.6
        const facing = Math.abs(angleDelta(player.yaw, Math.atan2(a.p.x - player.p.x, player.p.z - a.p.z))) < 0.9
        if (dist(you, local(a.p)) < 2.4 && !(game.blocking && facing) && run.douse()) {
          chime('snuff')
          show('Ausgelöscht!', 'Der Mesmer hat deine Flamme erwischt. ' + say(), 3)
        } else chime('mute')
      }
      return true
    }
    work = 0
    // Almost as quick as a walking player once a few candles burn.
    walk(a, at, goal, 1.05 + 0.06 * run.count + (run.best >= 5 ? 0.1 : 0), dt)
    return true
  }
  function walk(a, at, goal, speed, dt) {
    const [next] = wayTo(at, goal)
    const l = dist(at, next), step = Math.min(l, speed * dt)
    if (l > 0.01) {
      const { x, z } = slide(at.x, at.z, at.x + ((next.x - at.x) * step) / l, at.z + ((next.z - at.z) * step) / l, 0.24)
      onFloor(a.p, x, z)
      a.yaw += clamp(angleDelta(a.yaw, Math.atan2(next.x - at.x, next.z - at.z) + church.angle), -4 * dt, 4 * dt)
      a.stride += (step * Math.PI) / 0.52
    }
    a.pace = speed
  }
  const settle = (a, dt) => {
    if (!a.health) return false
    if (a.sexton) return run?.phase === 'mass' ? drive(a, dt) : !run
    if (a.sit > 0) {
      if (!a.calm) rise(a, dt)
      return true
    }
    if (a.calm) return true
    return shy(a, dt)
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
  // The congregation sits in the pews. Nobody shares a seat.
  function seat() {
    deck = nave()
    game.besiege(true)
    game.aboard = deck
    const taken = new Set()
    for (let n = 0, tries = 0; n < 18 && tries < 300; tries++) {
      const i = Math.floor(random() * pews.rows), side = random() < 0.5 ? 1 : -1, j = Math.floor(random() * seatsPerRow)
      if (taken.has(i + side * 100 + j * 1000) || taken.has(i + side * 100 + (j + 1) * 1000) || taken.has(i + side * 100 + (j - 1) * 1000)) continue
      taken.add(i + side * 100 + j * 1000)
      const s = seatAt(i, side, j)
      game.board(deck, s.x, s.z, Math.floor(random() * 9), { sit: 1, yaw: deck.facing(1, 0), health: vigour.infected, seat: s, stare: 0 })
      n++
    }
    sexton = null
    kept = []
  }
  function clear() {
    deck = sexton = null
    aim = null
  }
  // From the sacristy, with a long snuffer.
  function summon() {
    const { x, z } = place.sacristy
    sexton = game.board(deck, x, z, 4, { sexton: true, yaw: deck.facing(-1, 0), health: strength, chief: true, snuffs: 0, dazed: 0, stare: 0 })
    sexton.calm = false
    sexton.alert = true
    game.cry(sexton, 'hunting')
    dazes = 0
  }
  function wake(n) {
    const list = seated().sort(() => random() - 0.5).slice(0, Math.max(0, Math.min(n, 8 - standing().length)))
    for (const a of list) {
      a.stare = 0
      game.rouse(a, 0.8)
    }
    return list.length
  }
  function hear(events) {
    for (const e of events) {
      if (e === 'flicker') tell('Langsam!', 'Die Flamme flackert. Rennen bläst sie aus.', 2)
      else if (e === 'ran') {
        chime('snuff')
        show('Zu schnell!', 'Beim Rennen ist die Flamme ausgegangen.', 3)
      } else if (e === 'draught') {
        chime('draught')
        show('Durchzug!', 'Halte die rechte Maustaste, um die Flamme zu schützen.', 2.6)
      } else if (e === 'gust') chime('gust')
      else if (e === 'blown') {
        chime('snuff')
        show('Ausgeblasen', 'Der Durchzug war stärker. Schütze die Flamme mit der rechten Maustaste.', 3)
      }
    }
  }
  function light(i) {
    for (const e of run.light(i)) {
      if (e === 'lit') chime('kindle')
      else if (e === 'sexton') {
        summon()
        wake(2)
        show('«Wer macht hier Licht?»', 'Hinten im Chor schlurft der Mesmer aus der Sakristei. Er löscht jede Kerze, die er erreicht.', 6)
      } else if (e === 'draughts') show('Es zieht', 'Irgendwo steht eine Tür offen. Achte auf die Orgel.', 4)
      else if (e === 'rise') {
        wake(3)
        show('«Bitte erheben Sie sich.»', 'Die Gemeinde steht auf. Bleib im Licht.', 5)
      } else if (e === 'complete') finale()
    }
    if (run.phase === 'mass' && run.best > 1 && run.count === run.best) wake(1)
  }
  // All seven burn. The organ stops, the sexton drops his snuffer and comes himself.
  function finale() {
    chime('organ')
    show('Sieben Kerzen', 'Die Orgel verstummt. Die Gemeinde kniet nieder. Nur einer steht noch.', 5)
    for (const a of game.guests) if (!a.sexton && a.health) Object.assign(a, { calm: true, stare: 1, alert: false, action: null, attack: 0 })
    if (!sexton) summon()
    Object.assign(sexton, { health: vigour.sexton, reach: 0.5, dazed: 0, snuffs: 0, calm: false })
    game.rouse(sexton, 0.6)
    game.cry(sexton, 'attack')
  }
  function guard(dt) {
    if (!sexton) return
    if (run.phase === 'mass' && sexton.health < strength) {
      sexton.health = strength
      // Once on the run, more blows change nothing.
      if (sexton.fleeing) return
      // He staggers, then flees to the sacristy and waits there a while.
      sexton.dazed = daze.stagger
      sexton.fleeing = true
      dazes++
      work = 0
      game.cry(sexton, 'hurt')
      if (dazes === 1) tell('Getroffen!', 'Der Mesmer flieht in die Sakristei. Er kommt wieder.', 4)
    }
    if (run.phase === 'boss' && !sexton.health) run.finish()
  }
  const near = (p, r) => dist(me(), p) < r
  const nearest = (list) => list.reduce((best, c) => (!best || dist(me(), c) < dist(me(), best) ? c : best), null)
  const at = () => candles.findIndex((c) => near(c, 1.45))
  const self = {
    get run() {
      return run
    },
    get sexton() {
      return sexton
    },
    // How bright each candle burns, also after the mass.
    get lit() {
      return run ? run.lit : done() ? candles.map(() => true) : candles.map(() => false)
    },
    get flame() {
      return !!run?.flame
    },
    get open() {
      return open()
    },
    get target() {
      if (!player.church) return entrance
      if (!run || run.phase === 'brief') return field
      if (run.phase === 'boss') return sexton.p
      const goal = run.flame ? nearest(candles.filter((c, i) => !run.lit[i])) : nearest([place.source, ...candles.filter((c, i) => run.lit[i])])
      return inCity(goal || place.source)
    },
    begin() {
      run = messe(random)
      hits = game.hits
      if (!deck || !game.siege) seat()
      return run
    },
    end() {
      const won = run.phase === 'won'
      run = null
      if (won) return game.settle()
      clear()
      game.dismiss()
      if (player.church) standInChurch(player, place.retry)
    },
    reset() {
      run = null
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
      if (!player.church) return run.fail('Du hast die Messe verlassen')
      if (game.hits > hits) {
        hits = game.hits
        if (run.douse()) show('Getroffen', 'Der Schlag hat deine Flamme ausgelöscht.', 2.5)
      }
      const moving = ['KeyW', 'KeyA', 'KeyS', 'KeyD'].some((k) => player.keys.has(k))
      hear(run.tick(dt, { pace: moving ? player.speed : 0, shielded: game.blocking }))
      guard(dt)
    },
    prompt() {
      if (run.phase === 'brief') return { line: 'Letzte Messe', info: 'Die Orgel spielt von selbst', verb: 'Anfangen' }
      if (run.phase === 'boss') return null
      if (churchDoor(player)) return { line: 'Nordportal', info: 'Wer hinausgeht, bricht die Messe ab', verb: 'Verlassen' }
      if (near(place.source, 1.6)) return run.flame ? { line: 'Ewiges Licht', info: 'Deine Flamme brennt' } : { line: 'Ewiges Licht', info: 'Brennt seit Wochen', verb: 'Flamme nehmen' }
      const i = at()
      if (i < 0) return null
      const { name } = candles[i]
      if (run.lit[i]) return run.flame ? { line: name, info: 'Brennt' } : { line: name, info: 'Brennt', verb: 'Flamme nehmen' }
      return run.flame ? { line: name, info: 'Kerze ' + (run.count + 1) + ' von ' + total, verb: 'Anzünden' } : { line: name, info: 'Du hast keine Flamme' }
    },
    // Without a run the locked door of the crypt still has something to say.
    idlePrompt() {
      if (!player.church || !near(place.crypt, 2.3)) return null
      return { line: 'Krypta', info: done() ? 'Abgeschlossen. Unter der Tür ist es kalt.' : 'Abgeschlossen. Das Schloss ist neu.' }
    },
    // Uses up the key, except at the portal.
    action() {
      if (run.phase === 'brief') {
        run.start()
        chime('start')
        show('Letzte Messe', 'Hol am Ewigen Licht eine Flamme und zünde alle sieben Kerzen an.', 5)
        return true
      }
      if (run.phase !== 'mass') return true
      const i = at()
      if ((near(place.source, 1.6) || (i >= 0 && run.lit[i])) && run.kindle()) {
        chime('kindle')
        tell('Flamme', 'Nur gehen, nicht rennen. Halte sie von Schlägen fern.', 3)
      } else if (i >= 0 && !run.lit[i]) light(i)
      // At the portal the key opens the door, and the mass is over.
      else if (churchDoor(player)) return false
      return true
    },
    objective() {
      if (run.phase === 'brief') return 'Lies die Regeln und fang mit E an.'
      if (run.phase === 'boss') return 'Der Mesmer will seine Kirche zurück. Besiege ihn.'
      if (!run.flame) return run.best ? 'Deine Flamme ist aus. Hol sie an einer brennenden Kerze oder am Ewigen Licht.' : 'Hol am Ewigen Licht unter der Kuppel eine Flamme.'
      return `Zünde alle sieben Kerzen an. ${run.count} von ${total} brennen.`
    },
    // How loud the organ plays, how worn it is, and whether a wall is in between.
    get organ() {
      if (run?.phase === 'boss' || run?.over || !open()) return [0, run?.wear || 0, 0]
      if (player.church) return [1, run?.wear || 0, 0]
      const d = dist(player.p, entrance)
      return [0.9 * Math.max(0, 1 - d / 150) ** 1.5, 0, 1]
    },
    // What the sexton is up to, for the panel.
    get errand() {
      if (!sexton || run?.phase !== 'mass') return ''
      if (sexton.fleeing) return 'Mesmer flieht'
      if (sexton.dazed > 0) return 'Mesmer in der Sakristei'
      if (aim >= 0 && aim != null) return 'Mesmer → ' + candles[aim].name
      return aim === -1 ? 'Mesmer hinter dir' : 'Mesmer sucht'
    },
  }
  return self
}
