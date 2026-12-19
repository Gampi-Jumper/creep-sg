// One voice of an infected person, built from a rough larynx, three moving
// vowel formants and breath. Works with any audio context, so it can be measured.
//   near    0 far away … 1 right beside the player
//   pan     -1 left … 1 right
//   behind  duller, as the ears face forward
//   hidden  a wall or a corner lies between
//   hunting a short snarl instead of a long, tired moan
export const hearing = 32
export const loudness = (d) => Math.max(0, 1 - d / hearing) ** 2
// Seconds until the next sound. Close and hunting figures hardly pause.
export const pause = (d, hunting, random) =>
  (1.5 + (6 * Math.min(d, hearing)) / hearing) * (hunting ? 0.75 : 1.35) * (0.75 + 0.5 * random())

// Rounds off the peaks, so that several voices at once do not distort the mix.
const curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 5))

export function groan(ctx, out, noise, { near, pan, behind, hidden, hunting, kind }, random = Math.random) {
  const t = ctx.currentTime
  const length = hunting ? 0.75 + random() * 0.45 : 1.4 + random() * 0.9
  const end = t + length
  const pitch = (58 + ((kind * 37) % 9) * 5.5) * (hunting ? 1.35 : 1) * (0.94 + random() * 0.12)
  const place = ctx.createStereoPanner()
  place.pan.value = Math.max(-0.9, Math.min(0.9, pan))
  // Distance and walls take the edge off before they take the sound away.
  const air = ctx.createBiquadFilter()
  air.type = 'lowpass'
  air.Q.value = 0.4
  air.frequency.value = (500 + 4700 * near) * (hidden ? 0.4 : 1) * (behind ? 0.65 : 1)
  const level = ctx.createGain()
  const peak = 0.5 * near * (hidden ? 0.55 : 1)
  level.gain.setValueAtTime(0.0001, t)
  level.gain.linearRampToValueAtTime(peak, t + length * (hunting ? 0.14 : 0.3))
  level.gain.linearRampToValueAtTime(peak * 0.62, t + length * 0.66)
  level.gain.linearRampToValueAtTime(0.0001, end)
  const throttle = ctx.createWaveShaper()
  throttle.curve = curve
  throttle.connect(level)
  level.connect(air).connect(place).connect(out)

  // The flutter of torn vocal cords
  const throat = ctx.createGain()
  throat.gain.value = 0.62
  const flutter = ctx.createOscillator(), depth = ctx.createGain()
  flutter.type = 'triangle'
  flutter.frequency.setValueAtTime(hunting ? 31 : 19, t)
  flutter.frequency.linearRampToValueAtTime(hunting ? 24 : 12, end)
  depth.gain.value = 0.38
  flutter.connect(depth).connect(throat.gain)
  const sources = [flutter]
  for (const ratio of [1, 1.013, 0.5]) {
    const cord = ctx.createOscillator()
    cord.type = 'sawtooth'
    const hz = pitch * ratio
    cord.frequency.setValueAtTime(hz * 0.86, t)
    cord.frequency.linearRampToValueAtTime(hz * (hunting ? 1.3 : 1.1), t + length * 0.3)
    cord.frequency.linearRampToValueAtTime(hz * 0.68, end)
    cord.connect(throat)
    sources.push(cord)
  }
  const breath = ctx.createBufferSource(), wheeze = ctx.createGain()
  breath.buffer = noise
  breath.loop = true
  wheeze.gain.value = hunting ? 0.75 : 0.4
  breath.connect(wheeze).connect(throat)
  sources.push(breath)
  // From a closed "u" to an open "a" and back
  for (const [closed, open, q, amount] of [[300, 640, 5, 1], [760, 1120, 7, 0.6], [2250, 2500, 8, 0.22]]) {
    const formant = ctx.createBiquadFilter(), part = ctx.createGain()
    formant.type = 'bandpass'
    formant.Q.value = q
    formant.frequency.setValueAtTime(closed, t)
    formant.frequency.linearRampToValueAtTime(open, t + length * 0.38)
    formant.frequency.linearRampToValueAtTime(closed * 0.92, end)
    part.gain.value = amount
    throat.connect(formant).connect(part).connect(throttle)
  }
  for (const s of sources) {
    s.start(t)
    s.stop(end)
  }
  return length
}
