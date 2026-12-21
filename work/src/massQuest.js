import { clamp, angleDelta } from './utils.js'
import { aisleStart, service } from './service.js'
import { remarks } from './mesmer.js'
import {
  church,
  churchDoor,
  churchXY,
  doorstep,
  inCity,
  onFloor,
  floorPoint,
  place,
  seatAt,
  standInChurch,
  visible,
} from './cathedralPlan.js'

export const field = { ...inCity(place.field), r: place.field.r }
export const entrance = doorstep
export const reward = { ...inCity(place.reward), yaw: 0.4, indoors: 'church' }
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const smooth = (k) => {
  k = clamp(k, 0, 1)
  return k * k * (3 - 2 * k)
}
const mix = (a, b, k) => a + (b - a) * k
const pulpit = { x: -19.5, y: 5.44, z: -5.98 }
const choir = { x: -28, y: 1.95, z: 0 }
const seatedYaw = church.angle + Math.PI / 2

// The congregation is scripted throughout. Never send a guest through normal
// combat navigation, even in the half-second between standing up and turning.
export function massMission({ player, game, chime, cry, random, open, done }) {
  let run = null,
    deck = null,
    speaker = null,
    congregation = [],
    line = null,
    origin,
    duck = 0
  const local = (p) => p.at || churchXY(p.x, p.z)
  function seat() {
    deck = {
      room: true,
      church: true,
      inside: () => !!player.church,
      local,
      at: floorPoint,
      put: onFloor,
      sight: (a, b) => visible(local(a), local(b)),
      settle: () => true,
      release() {},
    }
    game.besiege(true)
    game.aboard = deck
    congregation = []
    // Rotate the eight guest portraits, keeping neighbours distinct.
    const faces = [0, 1, 2, 4, 5, 6, 7, 8]
    for (let i = faces.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[faces[i], faces[j]] = [faces[j], faces[i]]
    }
    // Leave room between neighbours. The front ends of the benches are
    // reserved for the sleeper and the climber.
    for (let row = 0; row < 10; row++)
      for (const side of [-1, 1])
        for (let j = 0; j < 2; j++) {
          const s = seatAt(15 - row, side, row === 0 ? (j === 0 ? 0 : 6) : j * 4 + Math.floor(random() * 3))
          const face = faces[(row * 3 + (side > 0 ? 2 : 0) + j) % faces.length]
          const a = game.board(deck, s.x, s.z, face, {
            seat: s,
            yaw: seatedYaw,
            sit: 1,
            stare: 0,
          })
          congregation.push(a)
        }
    speaker = game.board(deck, -18.26, 0, 3, { mesmer: true, yaw: church.angle - Math.PI / 2 })
  }
  function clear() {
    if (deck) game.dismiss()
    run = deck = speaker = line = origin = null
    congregation = []
    duck = 0
    player.sneaking = false
    player.aisle = null
  }
  function signal(kind, value) {
    if (kind === 'sound') return chime(value)
    if (kind === 'crowd') return cry(value, 0.78)
    if (kind === 'voice') {
      const clip = remarks[value]
      const duration = clip.length / 16000 + 0.13
      line = { clip: value, text: clip.text, time: duration, duration }
      return
    }
    player.sneaking = value === 'sneak'
    player.aisle = player.sneaking ? run.hazards : null
    if (value === 'intro') {
      standInChurch(player, aisleStart, Math.PI / 2)
      player.pitch = -0.33
    }
    if (value === 'ascent') {
      origin = { ...player.church, yaw: player.yaw + church.angle, pitch: player.pitch }
      player.clear()
      player.v.setScalar(0)
      game.hold(false)
    }
    if (value === 'scare') {
      game.besiege(true)
      game.aboard = deck
      speaker = game.board(deck, pulpit.x, pulpit.z, 3, { mesmer: true, yaw: church.angle + Math.atan2(8.5, -5.98) })
    }
    if (value === 'blackout' || value === 'cut') {
      line = null
      game.dismiss()
      congregation = []
      speaker = null
      if (value === 'cut') deck = null
    }
  }

  function animate(dt) {
    if (!speaker) return
    if (run?.phase === 'scare') {
      // The same Mesmer lunges into the microphone from the dark.
      const d = mix(1.32, 0.605, smooth(run.age / 0.19)) + 0.055 * smooth((run.age - 0.35) / 0.6)
      onFloor(speaker.p, pulpit.x - 0.818 * d, pulpit.z + 0.576 * d, 3.835)
      speaker.gesture = 'growl'
      speaker.lookUp = 0.2
      return
    }
    const alarm = run?.phase === 'uproar'
    const expelled = alarm && !run.atPulpit
    const up = run?.atPulpit || alarm
    const rise = run?.phase === 'ascent' ? smooth(run.age / 0.97) : up ? 1 : 0
    const focus = run?.atPulpit ? pulpit : player.church
    const waking = run?.stare > 0 || run?.phase === 'intro' || alarm
    const reacting = run?.phase === 'response'
    const event = run?.event
    const prep = event?.id === 'book'
    const error = run?.errors || 0
    const climbing = event?.id === 'climb'
    for (const [i, a] of congregation.entries()) {
      const s = a.seat
      a.sit = 1 - rise
      a.stare = up ? 0 : waking ? 1 : 0
      a.gesture = reacting
        ? run.reaction
        : run?.phase === 'chorus'
          ? 'bow'
          : event?.id === 'sing'
            ? 'sing'
            : alarm
              ? 'growl'
              : ''
      if (i === 2 && event?.id === 'sleeper') a.gesture = 'sleep'
      let x = s.x + 0.63 * rise,
        z = s.z,
        y = 0
      // The first row steps into the empty space before the banks.
      const rush = i < 4 && up && error > 0 ? 0.55 * Math.min(error, 3) : 0
      a.advance = mix(a.advance || 0, rush, 1 - Math.exp(-dt * 3.1))
      x += a.advance
      z -= a.advance * 0.36
      // Pull up on the west lip of the basket. The same guest retreats on
      // three cries, the feet and hands moving alternately during the climb.
      if (i === 1) {
        const v = climbing ? event.progress : 0
        a.climb = mix(a.climb || 0, climbing ? 1 : 0, 1 - Math.exp(-dt * 6))
        const k = a.climb
        x = mix(x, -20.54, k)
        z = mix(z, -5.22, k)
        a.height = mix(a.height || 0, v * 3.81, 1 - Math.exp(-dt * 9))
        y = a.height
        if (k > 0.12) a.gesture = 'climb'
      }
      // The inner seats empty row by row on the third noise.
      if (expelled && i % 2 === 0) {
        const k = smooth((run.age - 0.25 - (s.i - 6) * 0.055) / 0.83)
        if (Math.abs(focus.x - x) > 0.65) z = mix(z, s.side * 0.54, k)
      }
      const facing = Math.atan2(focus.x - x, focus.z - z) + church.angle
      a.yaw = seatedYaw + rise * angleDelta(seatedYaw, facing)
      a.lookUp = !run?.atPulpit ? 0 : rise * Math.atan2(pulpit.y - y - 1.65, Math.hypot(pulpit.x - x, pulpit.z - z))
      onFloor(a.p, x, z, y)
    }
    const step = run?.phase === 'ascent' ? smooth(run.age / 2.3) : run?.atPulpit ? 1 : 0
    const x = mix(-18.26, -21.7, step)
    const z = 1.07 * Math.sin(Math.PI * step)
    onFloor(speaker.p, x, z)
    speaker.yaw = church.angle + Math.atan2(focus.x - x, focus.z - z)
    speaker.lookUp = step * 0.53
    speaker.gesture = prep ? 'throw' : run?.phase === 'chorus' ? 'bow' : line ? 'point' : ''
  }
  // A continuous first-person lift from the front row into the open side
  // of the basket. From there the camera follows the interruptions.
  function shot() {
    if (!run?.atPulpit || !origin) return null
    const k = run.phase === 'ascent' ? smooth((run.age - 0.85) / 3.86) : 1
    const p = {
      x: mix(origin.x, pulpit.x, k),
      y: mix(1.68, 5.44, smooth(k * 1.66)) - duck * 0.63,
      z: mix(origin.z, pulpit.z, k),
    }
    const yaw = Math.atan2(choir.x - p.x, -(choir.z - p.z))
    const look = origin.yaw + angleDelta(origin.yaw, yaw) * smooth(k * 1.32)
    const targetPitch = Math.atan2(choir.y - p.y, Math.hypot(choir.x - p.x, choir.z - p.z))
    const level = run.phase === 'ascent' ? smooth(run.age / 0.8) : 1
    const pitch = mix(mix(origin.pitch, -0.04, level), targetPitch, k)
    const l = { x: p.x + 9 * Math.sin(look), y: p.y + 9 * Math.tan(pitch), z: p.z - 9 * Math.cos(look) }
    const climb = congregation[1]?.climb || 0
    if (climb > 0) {
      const f = climb * 0.87
      l.x = mix(l.x, -25.7, f)
      l.z = mix(l.z, -1.4, f)
      l.y = mix(l.y, 2.32, f)
    }
    if (run.phase === 'scare') l.y = p.y - 0.64
    if (run.phase === 'uproar') l.z += 0.1 * Math.sin(64 * run.age)
    return { p, l }
  }
  return {
    get replay() {
      return done() && !!player.church && dist(player.church, place.field) < place.field.r
    },
    get run() {
      return run
    },
    get line() {
      return line
    },
    get scene() {
      return shot()
    },
    get locked() {
      return !!run && !run.sneaking
    },
    get lit() {
      return Array(7).fill(!run?.dark)
    },
    get open() {
      return open()
    },
    get target() {
      if (!player.church) return entrance
      if (!run || run.phase === 'brief') return field
      return run.phase === 'intro' || run.sneaking ? inCity(run.goal) : null
    },
    begin() {
      if (!deck || !game.siege) seat()
      game.swing = 0
      game.hold(false)
      player.clear()
      player.v.setScalar(0)
      run = service(random, signal)
      return run
    },
    end() {
      const won = run.phase === 'won'
      clear()
      if (!player.church) return
      if (won) standInChurch(player, { x: 1.3, z: -2.2 }, Math.PI / 2)
      else standInChurch(player, place.retry)
    },
    reset: clear,
    idle() {
      if (deck && !player.church) clear()
      if (!deck && open() && player.church && !game.dying && !game.siege) seat()
    },
    tick(dt) {
      if (!player.church) return run.fail('Du hast die Kirche verlassen')
      if (line && (line.time -= dt) <= 0) line = null
      const sprint = (player.keys.has('ShiftLeft') || player.keys.has('ShiftRight')) && player.speed > 1.3
      run.tick(dt, player.church, sprint, player.keys.has('Space'))
      duck = mix(duck, run.event?.id === 'book' && run.event.success ? 1 : 0, 1 - Math.exp(-dt * 13))
      animate(dt)
    },
    prompt() {
      if (run.phase === 'brief') return { line: 'Ruhe bitte!', info: 'Dein Platz ist ganz vorne.', verb: 'Anfangen' }
      if (run.sneaking && churchDoor(player))
        return { line: 'Nordportal', info: 'Du verlässt den Gottesdienst', verb: 'Verlassen' }
      return null
    },
    idlePrompt() {
      if (player.church && dist(player.church, place.crypt) < 2.3)
        return {
          line: 'Krypta',
          info: done() ? 'Abgeschlossen. Unter der Tür ist es kalt.' : 'Abgeschlossen. Das Schloss ist neu.',
        }
      return null
    },
    action() {
      if (run.sneaking && churchDoor(player) && !run.event) return false
      run.key('KeyE')
      return true
    },
    objective() {
      if (run.phase === 'brief') return 'Du bist zu spät. Drücke E, um die Messe zu beginnen.'
      if (run.phase === 'intro') return 'Du stehst unter der Orgel. Vorne wartet der Mesmer.'
      if (run.phase === 'uproar')
        return run.atPulpit ? 'Die Gemeinde hat genug.' : 'Drei Geräusche. Der Mesmer wirft dich raus.'
      if (run.sneaking) return 'Bleib im Mittelgang. Schleiche um die Möbel bis zum goldenen Kreis.'
      return 'Übernimm die Sonntagspredigt auf der Kanzel.'
    },
    get organ() {
      if (run?.atPulpit || run?.phase === 'uproar' || (!run && !open())) return [0, 0, 0]
      if (player.church) return [0.85, (run?.noise || 0) * 0.28, 0]
      return [0.9 * Math.max(0, 1 - dist(player.p, entrance) / 150) ** 1.5, 0, 1]
    },
  }
}
