// Recorded voices of the infected: „Zombies Sound Pack“ by artisticdude, CC0,
// https://opengameart.org/content/zombies-sound-pack. Packed by voices.mjs.
// [start, length] of each recording in seconds
export const clips = [[0,0.755],[0.805,0.672],[1.527,0.525],[2.102,0.707],[2.859,0.452],[3.361,0.454],[3.865,0.546],[4.461,0.784],[5.295,0.8],[6.146,0.624],[6.819,0.463],[7.333,0.753],[8.136,0.517],[8.703,0.624],[9.376,0.798],[10.225,1.386],[11.661,1.511],[13.223,1.047],[14.32,0.897],[15.267,0.901],[16.218,1.037],[17.305,0.598],[17.953,0.713],[18.716,0.281]]
// Which recordings fit which mood, and how fast they are played. Slower is deeper.
const moods = {
  idle: { pool: [1, 9, 15, 16, 17, 18, 19, 20, 21], speed: 0.8, level: 0.8 },
  hunting: { pool: [2, 3, 4, 8, 10, 12, 14, 22, 23], speed: 0.9, level: 1 },
  attack: { pool: [3, 5, 6, 7, 13, 24], speed: 1, level: 1.15 },
  hurt: { pool: [7, 10, 11, 13], speed: 1.06, level: 1 },
  fall: { pool: [16, 18, 21], speed: 0.68, level: 1 },
}
export const hearing = 32
export const loudness = (d) => Math.max(0, 1 - d / hearing) ** 2
// Seconds until the next sound. Close and hunting figures hardly pause.
export const pause = (d, hunting, random) =>
  (1.9 + (5.5 * Math.min(d, hearing)) / hearing) * (hunting ? 0.8 : 1.4) * (0.7 + 0.6 * random())

// The narrow streets answer with a short, dull echo.
export function street(ctx, out) {
  const length = Math.floor(ctx.sampleRate * 1.3)
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch)
    let low = 0
    for (let i = 0; i < length; i++) {
      const t = i / ctx.sampleRate
      low += (Math.random() * 2 - 1 - low) * (0.5 - 0.3 * Math.min(1, t))
      data[i] = t < 0.018 ? 0 : low * Math.exp(-t * 5.2)
    }
  }
  const echo = ctx.createConvolver()
  echo.buffer = impulse
  echo.connect(out)
  return echo
}

//   near    0 far away … 1 right beside the player
//   pan     -1 left … 1 right
//   behind  duller, as the ears face forward
//   hidden  a wall or a corner lies between
let last = 0
export function groan(ctx, out, echo, buffer, { near, pan, behind, hidden, mood, kind }, random = Math.random) {
  const { pool, speed, level } = moods[mood]
  let pick = pool[Math.floor(random() * pool.length)]
  // Hearing the same recording twice in a row gives the game away.
  if (pick === last) pick = pool[(pool.indexOf(pick) + 1) % pool.length]
  last = pick
  const [start, length] = clips[pick - 1]
  // Each of the nine keeps a pitch of its own.
  const rate = speed * (0.9 + ((kind * 4) % 9) * 0.025) * (0.96 + random() * 0.08)
  const t = ctx.currentTime
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.playbackRate.setValueAtTime(rate * 1.02, t)
  source.playbackRate.linearRampToValueAtTime(rate * (mood === 'fall' ? 0.8 : 0.95), t + length / rate)
  // Distance and walls take the edge off before they take the sound away.
  const air = ctx.createBiquadFilter()
  air.type = 'lowpass'
  air.Q.value = 0.3
  air.frequency.value = (900 + 11000 * near) * (hidden ? 0.35 : 1) * (behind ? 0.6 : 1)
  const volume = level * near * (hidden ? 0.6 : 1)
  const direct = ctx.createGain(), reflected = ctx.createGain()
  direct.gain.value = volume
  // Far voices arrive mostly by way of the house fronts.
  reflected.gain.value = volume * (0.25 + 0.75 * (1 - near))
  const place = ctx.createStereoPanner()
  place.pan.value = Math.max(-0.85, Math.min(0.85, pan))
  source.connect(air)
  air.connect(direct).connect(place).connect(out)
  air.connect(reflected).connect(echo)
  source.start(t, start, length)
  return length / rate
}
