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
  return function broadcast(note, audible) {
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
