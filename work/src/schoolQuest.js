import { vigour } from './inventory.js'
import { angleDelta, clamp, vec } from './utils.js'
import { gap } from './streetNavigation.js'
import { schoolXY } from './venuePlan.js'
import { standIn } from './schoolPlan.js'
import { allowed, lesson, sentence } from './schulstunde.js'
import { centre, classroom, gapOf, gapZ, inAula, place, room, rows, seatAt, stage, world } from './schulzimmer.js'

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const feet = ['KeyW', 'KeyA', 'KeyS', 'KeyD']
// Letters per second on the board, and how many fit on one line.
const pen = 11
export const wide = 62
const strength = vigour.teacher
export const entrance = world(place.entrance)
export const field = { ...world(place.field), r: place.field.r }
export const reward = { ...world(place.reward), yaw: 0.5, indoors: true }
// Connects the rules of „Ruhe im Schulzimmer!“ with the Aula and its evening class.
export function schoolMission({ player, game, sound, show, tell, chime, random, open }) {
  let run = null, floor = null, teacher = null, streber = [], spots = []
  let strayed = 0, gone = 0, letters = 0, written = '', gloom = 0.55, flick = 0, chalk = null, act = 0, bell = 0, cue = 0, parts = 0, kept = null
  const me = () => player.school || schoolXY(player.p.x, player.p.z)
  const standing = () => game.guests.filter((a) => a.health && !a.calm)
  const pupils = () => game.guests.filter((a) => a.health && a.calm && a.sit === 1 && !a.leave)
  const spot = () => (run?.phase === 'lesson' && !run.carrying ? spots[run.part] : null)

  function seat() {
    floor = classroom(player.school.levels[0])
    game.besiege(true)
    game.aboard = floor
    const side = random() < 0.5 ? 1 : -1, dice = (n) => Math.floor(random() * n)
    // Out of the way, at the back on the other side, and deep inside a row.
    spots = [seatAt(3 + dice(2), side, 3 + dice(3)), seatAt(8 + dice(2), -side, 5 + dice(3)), seatAt(5 + dice(3), side, 6 + dice(2))]
    streber = []
    for (let i = 0, tries = 0; i < 12 && tries < 400; tries++) {
      const s = seatAt(dice(rows), random() < 0.5 ? 1 : -1, dice(9))
      if (!fits(s) || Math.min(dist(s, place.field), dist(s, place.door)) < 2.4) continue
      game.board(floor, s.x, s.z, dice(9), { sit: 1, yaw: floor.facing(0, -1), health: 2, seat: s, stare: 0 })
      i++
    }
    const { x, z } = place.teacher
    teacher = game.board(floor, x, z, 0, { y: stage, tutor: true, yaw: floor.facing(0, -1), health: strength, chief: true, reach: 0.14, stare: 0, writes: 1, points: 0 })
    letters = 0
    written = sentence(0)
    gone = act = flick = cue = 0
    chalk = null
  }
  // Nobody shares a chair, and the row of a foil stays free.
  const fits = (s) =>
    !spots.some((o) => o.i === s.i && o.side === s.side) && !game.guests.some((a) => a.seat && a.sit && dist(a.seat, s) < 1)
  // In the dark they change places, always a little closer.
  function shuffle() {
    const here = me(), g = gapOf(here.z)
    const movers = pupils().sort((a, b) => gap(b.p, player.p) - gap(a.p, player.p)).slice(0, 5)
    for (const a of movers) {
      const options = []
      for (let i = 0; i < rows; i++)
        for (const side of [-1, 1])
          for (let j = 0; j < 9; j++) {
            const s = seatAt(i, side, j), d = dist(s, here)
            if (d > 1.7 && d < 5.4 && i !== g && i !== g - 1 && fits(s)) options.push(s)
          }
      if (!options.length) return
      const s = options[Math.floor(random() * options.length)]
      a.seat = s
      floor.put(a.p, s.x, s.z)
    }
  }
  function rouse(a, cooldown) {
    if (!a) return
    a.stare = 0
    game.rouse(a, cooldown)
  }
  function shout(words, text) {
    show(words, text, 3)
    teacher.points = 1
    game.cry(teacher, 'attack')
  }
  function caught(words, why) {
    chime('caught')
    shout(words, `Eintrag ${run.errors} von ${allowed}. ` + (why === 'phone' ? 'Das Handy hat dich verraten.' : 'Er hat gesehen, wie du dich bewegst.'))
    written = sentence(run.errors)
    letters = 0
    chalk = { k: 0, from: teacher.p.clone().setY(teacher.p.y + 1.6) }
    if (standing().length < 2)
      rouse(pupils().filter((a) => gap(a.p, player.p) > 1.5).sort((a, b) => gap(a.p, player.p) - gap(b.p, player.p))[0], 0.5)
  }
  function hear(events) {
    for (const [what, words, why] of events) {
      if (what === 'warn' && run.plan.flicker) flick = 0.34
      else if (what === 'look' && run.plan.flicker) {
        shuffle()
        chime('flicker')
      } else if (what === 'heard') tell('«Im Schulhaus wird nicht gerannt!»', 'Rennen hört er sofort.', 3)
      else if (what === 'caught') caught(words, why)
      if (what === 'look') chime('turned')
    }
  }
  // The bell: everybody rushes out, except for him and the swots.
  function pause() {
    act = 0
    chime('gong')
    game.health = Math.min(100, game.health + 40)
    show('Pause!', 'Alle drängen hinaus. Nur die Streber bleiben sitzen. Und er.', 4)
    const list = pupils().sort((a, b) => a.p.at.z - b.p.at.z)
    streber = list.slice(0, 3)
    list.slice(3).forEach((a, i) => leave(a, 0.3 + i * 0.42))
  }
  // Out through the door and round the corner.
  function leave(a, wait) {
    const { x, z } = place.door, { at } = a.p, row = floor.at(at.x, gapZ(gapOf(at.z - 0.3)))
    a.leave = [...floor.path(row, floor.at(x, z)), floor.at(x, room.back + 1.6), floor.at(x - 3.5, room.back + 4)]
    a.wait = wait
    a.stare = 0
  }
  function finale(dt) {
    const before = act
    act += dt
    const at = (s) => before < s && act >= s
    if (at(3.4)) shout('«Die Glocke beendet die Stunde nicht!»', '«ICH beende die Stunde.»')
    if (at(5.6)) {
      const { x, z } = place.landing, other = { x: 2 * centre - x, z }
      const here = me()
      teacher.armed = true
      teacher.jump = { from: { ...teacher.p.at }, to: dist(here, place.landing) > dist(here, other) ? place.landing : other }
      teacher.hop = 0
      chime('crash')
    }
    if (act > 5.6 && teacher.hop == null && teacher.calm) rouse(teacher, 0.55)
    // Twice he calls for help.
    const calls = teacher.health <= strength * 0.25 ? 2 : teacher.health <= strength * 0.59 ? 1 : 0
    if (teacher.health && cue < calls && standing().length < 3) {
      cue++
      shout('«Streber, nach vorn!»', cue === 1 ? 'Zwei stehen auf. Freiwillig.' : 'Der Letzte wollte eigentlich nur gute Noten.')
      for (const a of streber.splice(0, 2)) rouse(a, 1.1)
    }
    if (teacher.health || standing().length) return
    streber.splice(0).forEach((a, i) => leave(a, 0.5 + i * 0.6))
    run.finish()
  }
  // Chalk, glasses, heads: everything that shows what he is up to.
  function perform(dt) {
    if (!floor) return
    const ease = (v, to, rate) => v + clamp(to - v, -rate * dt, rate * dt)
    const watching = run ? run.watching || run.phase === 'boss' : false
    const writing = !run || (run.phase !== 'boss' && (run.mood === 'write' || run.mood === 'punish'))
    if (teacher.calm && teacher.health) {
      const { at } = teacher.p
      teacher.writes = ease(teacher.writes, writing && !teacher.points ? 1 : 0, 5)
      teacher.points = chalk || (run?.mood === 'punish' && run.phase === 'lesson' && gone < 0.9) ? 1 : ease(teacher.points, 0, 4)
      gone = run?.mood === 'punish' || run?.phase === 'boss' ? gone + dt : 0
      const board = floor.facing(0, -1), class_ = Math.atan2(player.p.x - teacher.p.x, player.p.z - teacher.p.z)
      const goal = watching || teacher.points === 1 ? class_ : board
      teacher.yaw += clamp(angleDelta(teacher.yaw, goal), -13 * dt, 13 * dt)
      teacher.stare = ease(teacher.stare, watching ? 1 : 0, 8)
      if (writing && teacher.writes > 0.8) {
        letters += dt * pen
        // He follows his own sentence along the board.
        const x = centre - 1.75 + ((letters % wide) / wide) * 3.5
        const step = clamp(x - at.x, -1.7 * dt, 1.7 * dt)
        floor.put(teacher.p, at.x + step, at.z, stage)
        teacher.stride += Math.abs(step) * 5
      }
    }
    for (const a of game.guests) if (a !== teacher && a.calm && a.health && !a.leave) a.stare = ease(a.stare, watching ? 1 : 0, run?.part ? 5 : 2.6)
    if (chalk) {
      chalk.k += dt / 0.36
      if (chalk.k >= 1) {
        chalk = null
        chime('chalk')
        game.bruise(10, teacher.p)
      }
    }
    flick = Math.max(0, flick - dt)
    const level = !run ? 0.5 : run.phase === 'boss' ? 0.12 : run.plan.flicker ? 0.7 : 0.6
    gloom = flick && Math.sin(flick * 70) > -0.4 ? 0.98 : ease(gloom, level, 2.4)
    const far = gap(player.p, teacher.p)
    sound.chalk?.(writing && teacher.calm && teacher.writes > 0.8 && player.school ? clamp(1.25 - far / 26, 0.12, 1) : 0)
  }
  const atFoil = () => {
    const s = spot()
    return !!s && dist(me(), s) < 1.15
  }
  const atProjector = () => dist(me(), place.projector) < 1.25
  function clear() {
    sound.chalk?.(0)
    floor = teacher = chalk = null
    streber = []
  }
  const self = {
    get run() {
      return run
    },
    get resumes() {
      return !!kept
    },
    get strayed() {
      return strayed
    },
    get gloom() {
      return floor ? gloom : 0
    },
    get teacher() {
      return teacher
    },
    // The text on the board, and how much of it is written.
    get board() {
      return floor ? { text: written, letters: Math.floor(letters) } : null
    },
    get foil() {
      return spot()
    },
    // How many thirds of the plan are on the screen.
    get parts() {
      return run ? run.part : kept ? 2 : parts
    },
    set parts(n) {
      parts = n
    },
    get chalk() {
      if (!chalk) return null
      const to = player.p
      return vec().lerpVectors(chalk.from, vec(to.x, to.y + 1.55, to.z), Math.min(1, chalk.k))
    },
    // For the mini-map: the door of the school, then whatever comes next.
    get target() {
      if (!player.school) return entrance
      if (!run || run.phase === 'brief') return field
      if (run.phase === 'boss') return teacher.p
      return world(spot() || place.projector)
    },
    begin() {
      run = lesson(random, kept)
      kept = null
      strayed = 0
      if (!floor || !game.siege) seat()
      return run
    },
    end() {
      const won = run.phase === 'won'
      // The bell has already rung, so only the last foil has to be fetched again.
      kept = !won && (run.part === 3 || run.resumed) && player.school ? { errors: run.errors } : null
      run = null
      sound.chalk?.(0)
      if (won) {
        parts = 3
        return game.settle()
      }
      clear()
      game.dismiss()
      if (player.school) standIn(player, place.retry.x, place.retry.z)
    },
    reset() {
      run = kept = null
      parts = 0
      clear()
    },
    // The class already sits there when somebody comes into the building.
    idle(dt) {
      if (floor && !player.school) {
        kept = null
        clear()
        game.dismiss()
      }
      if (!floor && open() && player.school?.floor === 0 && !game.dying) seat()
      if (floor && game.siege) perform(dt)
    },
    tick(dt) {
      if (!player.school) return run.fail('Du hast die Stunde geschwänzt')
      strayed = inAula(player.school) ? 0 : strayed + dt
      if (strayed > 4) return run.fail('Du hast die Stunde geschwänzt')
      const pace = feet.some((k) => player.keys.has(k)) ? player.speed : 0
      hear(run.tick(dt, { pace, running: pace > 2.4 }))
      if (run.over) return
      if (run.ring && (bell -= dt) <= 0) {
        bell = 0.86
        chime('phone')
      }
      if (!run.ring) bell = 0
      if (run.phase === 'boss') finale(dt)
      perform(dt)
    },
    prompt() {
      if (run.phase === 'brief') return { line: 'Abendkurs', info: 'Er hat dich noch nicht bemerkt', verb: 'Hineinschleichen' }
      if (run.ring) return { line: 'Dein Handy klingelt!', info: run.caller, verb: 'Stummschalten' }
      if (run.phase === 'boss') return null
      if (atFoil()) return { line: 'Folie ' + (run.part + 1), info: 'Ein Teil von einem Bauplan', verb: 'Nehmen' }
      if (atProjector()) return run.carrying
        ? { line: 'Hellraumprojektor', info: 'Er läuft noch', verb: 'Folie auflegen' }
        : { line: 'Hellraumprojektor', info: 'Hier fehlt Folie ' + (run.part + 1) }
      return null
    },
    // Always uses up the key, the doors of the school have to wait.
    action() {
      if (run.phase === 'brief') {
        run.start()
        show('Ruhe im Schulzimmer!', 'Schreibt er, darfst du gehen. Dreht er sich um, stehst du still.', 5)
      } else if (run.mute()) {
        chime('mute')
        if (run.caller === 'SG/03') tell('Anruf abgelehnt', 'Auf dem Display stand: SG/03.', 5)
      } else if (atFoil() && run.take()) {
        chime('foil')
        tell('Folie ' + (run.part + 1), 'Bring sie nach vorn zum Projektor.', 4)
      } else if (atProjector()) {
        const result = run.lay()
        if (!result) return true
        chime('foil')
        chime('cleared')
        if (result === 'complete') pause()
        else if (run.part === 1) show('Noch zwei Folien', 'Er horcht jetzt genauer. Manchmal tut er nur so, als drehe er sich um.', 5)
        else show('Noch eine Folie', 'Das Licht flackert. Zähl besser nicht, wer wo sitzt.', 5)
      }
      return true
    },
    objective() {
      if (run.phase === 'brief') return 'Lies die Regeln und schleich dich mit E hinein.'
      if (strayed) return 'Zurück in die Aula!'
      if (run.phase === 'boss') return teacher.calm ? 'Die Pause beginnt. Mach dich bereit.' : 'Besiege den Lehrer.'
      if (standing().length) return 'Wehre dich! Schlagen ist erlaubt, nur gehen nicht, wenn er schaut.'
      return run.carrying ? `Leg Folie ${run.part + 1} vorn auf den Projektor.` : `Hol die leuchtende Folie ${run.part + 1} von 3.`
    },
  }
  return self
}
