// The organ of the cathedral as WebAudio, with an original chorale in D minor.
// Four voices, a few ranks of pipes, a slow tremulant and the long echo of the
// hall. wear makes it sag, slow down and lose pipes, until nobody plays it any more.
const chorale = [
  // bass, tenor, alto, soprano as MIDI notes, then beats
  [38, 57, 62, 65, 2], [46, 55, 62, 67, 2], [45, 57, 61, 64, 2], [50, 57, 62, 69, 2],
  [46, 58, 62, 70, 2], [45, 57, 60, 69, 2], [43, 58, 62, 67, 1], [48, 55, 64, 67, 1],
  [41, 57, 60, 65, 2], [41, 57, 62, 65, 1], [43, 55, 62, 70, 1], [43, 52, 58, 67, 1],
  [45, 55, 61, 64, 1], [38, 53, 57, 62, 2], [45, 52, 61, 64, 3], [0, 0, 0, 0, 1],
  [50, 57, 65, 74, 2], [49, 57, 64, 72, 1], [48, 57, 63, 70, 1], [47, 55, 62, 67, 2], [46, 55, 62, 67, 2],
  [45, 57, 61, 64, 2], [38, 57, 62, 65, 1], [43, 58, 62, 67, 1], [45, 57, 61, 64, 2], [38, 50, 57, 62, 4], [0, 0, 0, 0, 2],
]
// The bridal chorus from Lohengrin (Wagner, 1850), much too cheerful for a funeral.
const wedding = [
  [48, 55, 64, 67, 1], [48, 55, 64, 72, 0.75], [48, 55, 64, 72, 0.25], [48, 55, 64, 72, 2],
  [43, 55, 65, 67, 1], [43, 55, 65, 74, 0.75], [43, 55, 65, 71, 0.25], [48, 55, 64, 72, 2],
  [48, 55, 64, 67, 1], [41, 57, 65, 72, 0.75], [41, 57, 65, 77, 0.25], [41, 57, 65, 77, 1.5], [48, 55, 64, 76, 0.5],
  [43, 55, 65, 74, 0.75], [45, 57, 64, 72, 0.25], [43, 55, 62, 71, 0.75], [48, 55, 64, 72, 0.25], [43, 55, 62, 74, 2], [0, 0, 0, 0, 1],
]
const tunes = { dirge: [chorale, 1.25], wedding: [wedding, 0.5] }
const ranks = [[1, 0.5], [2, 0.24], [4, 0.1], [3, 0.05]]
const hz = (n) => 440 * 2 ** ((n - 69) / 12)

function impulse(ctx, seconds) {
  const n = Math.floor(ctx.sampleRate * seconds), buffer = ctx.createBuffer(2, n, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = buffer.getChannelData(ch)
    for (let i = 0; i < n; i++) {
      const t = i / ctx.sampleRate
      d[i] = (Math.random() * 2 - 1) * Math.exp(-t * 1.25) * Math.min(1, t * 60) * (t < 0.02 ? 0.3 : 1)
    }
  }
  return buffer
}

export function pipeOrgan(ctx, destination) {
  const out = ctx.createGain()
  out.gain.value = 0
  const tone = ctx.createBiquadFilter()
  tone.type = 'lowpass'
  tone.frequency.value = 5200
  const dry = ctx.createGain(), wet = ctx.createGain(), hall = ctx.createConvolver()
  dry.gain.value = 0.42
  wet.gain.value = 0.75
  hall.buffer = impulse(ctx, 5)
  out.connect(tone)
  tone.connect(dry)
  tone.connect(hall)
  hall.connect(wet)
  dry.connect(destination)
  wet.connect(destination)
  // The tremulant shakes the wind a little.
  const shake = ctx.createGain(), trem = ctx.createOscillator(), depth = ctx.createGain()
  shake.gain.value = 1
  trem.frequency.value = 5.3
  depth.gain.value = 0.07
  trem.connect(depth)
  depth.connect(shake.gain)
  trem.start()
  shake.connect(out)
  // A principal with its overtones, softer for the higher ranks.
  const real = new Float32Array([0, 1, 0.45, 0.32, 0.16, 0.12, 0.06, 0.05, 0.02])
  const pipe = ctx.createPeriodicWave(real, new Float32Array(real.length))
  let next = 0, index = 0, quiet = true, playing = 'dirge'
  function note(midi, at, length, level, wear, voice) {
    if (!midi || Math.random() < wear * 0.45) return
    for (const [ratio, amount] of ranks) {
      if (voice === 0 && ratio > 2) continue
      const osc = ctx.createOscillator(), amp = ctx.createGain()
      osc.setPeriodicWave(pipe)
      osc.frequency.value = hz(midi) * ratio
      osc.detune.value = (Math.random() - 0.5) * (6 + 110 * wear) - 90 * wear * wear
      // When the wind fails the note sinks while it sounds.
      if (wear > 0.3) osc.detune.linearRampToValueAtTime(osc.detune.value - 60 * wear, at + length)
      const peak = (level * amount) / (voice === 0 ? 1.3 : 2.2)
      amp.gain.setValueAtTime(0, at)
      amp.gain.linearRampToValueAtTime(peak, at + 0.07)
      amp.gain.setValueAtTime(peak, at + length - 0.02)
      amp.gain.linearRampToValueAtTime(0, at + length + 0.14)
      osc.connect(amp)
      amp.connect(shake)
      osc.start(at)
      osc.stop(at + length + 0.2)
    }
  }
  // level 0 to 1, wear 0 to 1, muffle 1 behind the walls, and the tune.
  return (level, wear, muffle, tune = 'dirge') => {
    const now = ctx.currentTime
    out.gain.setTargetAtTime(level * 0.55, now, level ? 0.4 : 1.6)
    tone.frequency.setTargetAtTime(muffle ? 700 : 5200 - 2600 * wear, now, 0.3)
    wet.gain.setTargetAtTime(muffle ? 0.35 : 0.75, now, 0.3)
    depth.gain.setTargetAtTime(0.07 + 0.25 * wear, now, 0.5)
    if (!level) {
      quiet = true
      return
    }
    if (quiet || tune !== playing) {
      quiet = false
      if (tune !== playing) index = 0
      playing = tune
      next = Math.max(now + 0.1, Math.min(next, now + 0.4))
    }
    const [score, beat] = tunes[playing] || tunes.dirge
    while (next < now + 0.4) {
      const [b, t, a, s, beats] = score[index]
      const length = beats * beat * (1 + 0.6 * wear) * (0.97 + 0.06 * Math.random() * wear)
      ;[b, t, a, s].forEach((m, v) => note(m, next, length - 0.05, 1, wear, v))
      next += length
      index = (index + 1) % score.length
    }
  }
}
