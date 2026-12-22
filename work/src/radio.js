// Positions in the original mono WAV, before the audio device resamples it.
export const clips = {
  awake: [0, 84353],
  alone: [85953, 90317],
  luggage: [177870, 81951],
  driver: [261421, 99534],
  circle: [362555, 83248],
  first: [447403, 95908],
  school: [544911, 76726],
  third: [623237, 95453],
  sealed: [720290, 115117],
  minute: [837007, 72049],
  seconds: [910656, 80203],
  bus: [992459, 91560],
  count: [1085619, 78241],
  sector: [1165460, 100286],
  horn: [1267346, 49669],
  beer: [1318615, 54585],
  trousers: [1374800, 81459],
  hand: [1457859, 70368],
  shutter: [1529827, 84209],
  kickoff: [1615636, 97949],
  goal: [1715185, 59408],
  film: [1776193, 90828],
  capo: [1868621, 93107],
  home: [1963328, 58034],
  closed: [2022962, 68200],
  crypt: [2092762, 80462],
  against: [2426476, 64793],
  last: [2492869, 71707],
  streaker: [2566176, 88151],
}
// Shouts without a subtitle: three through the megaphone of the player, three from the
// leader of the choir, and the crowd itself. Played on top of everything else.
export const shouts = {
  hopp: [2174824, 24418],
  follow: [2200842, 21260],
  inside: [2223702, 24047],
  loud: [2249349, 30799],
  louder: [2281748, 24658],
  sing: [2308006, 46470],
  chant: [2356076, 68800],
}
export const radioRate = 16000

// One receiver for the currently visible subtitle. A paused source cannot be
// restarted, so resume with a new one at the playhead of the same message.
export function receiver(ctx, recordings, master, ambience, index = clips) {
  let audio, current, source, started, offset = 0
  ctx.decodeAudioData(recordings).then((buffer) => { audio = buffer }, () => {
    console.warn('Funkton nicht lesbar. Untertitel bleiben aktiv.')
  })

  function stop() {
    if (!source) return
    source.onended = null
    source.stop()
    source.disconnect()
    source = null
    ambience.gain.setTargetAtTime(1, ctx.currentTime, 0.14)
  }
  // On top of everything else, without a subtitle and as often as wanted.
  broadcast.once = (first, count, output) => {
    if (!audio) return
    const shot = ctx.createBufferSource()
    shot.buffer = audio
    shot.connect(output)
    shot.start(0, first / radioRate, count / radioRate)
  }
  return broadcast
  function broadcast(note, audible) {
    if (note !== current) {
      stop()
      current = note
      offset = note ? Math.max(0, note.duration - note.time) : 0
    }
    if (!note || !audio) return
    if (!audible) {
      if (source) {
        offset += ctx.currentTime - started
        stop()
      }
      return
    }
    if (source) return
    const [first, count] = index[note.clip]
    const duration = count / radioRate
    if (offset >= duration) return
    started = ctx.currentTime
    source = ctx.createBufferSource()
    source.buffer = audio
    source.connect(master)
    ambience.gain.setTargetAtTime(0.48, started, 0.055)
    source.onended = () => {
      offset = duration
      source.disconnect()
      source = null
      ambience.gain.setTargetAtTime(1, ctx.currentTime, 0.2)
    }
    source.start(started, first / radioRate + offset, duration - offset)
  }
}
