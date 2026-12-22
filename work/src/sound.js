import { remarks } from './mesmer.js'
import { receiver, shouts } from './radio.js'
import { pipeOrgan } from './organ.js'
import { times } from './timetable.js'
import { groan, street } from './groan.js'
// Procedural wind and shoe impacts, recorded voices. An explicit user gesture starts audio.
export function soundEngine(recordings, radio, mesmer) {
  let ctx,
    bed,
    windVolume,
    indoors = false,
    school = false,
    hum,
    lastLanding = 0,
    out,
    master,
    play,
    speech,
    sermon,
    message,
    noise,
    voices,
    crowd,
    echo,
    enabled = false,
    paused = false,
    suspendTimer
  const trains = []
  function filtered(source, kind, hz, q, volume, destination = out) {
    const eq = ctx.createBiquadFilter()
    eq.type = kind
    eq.frequency.value = hz
    eq.Q.value = q
    const gain = ctx.createGain()
    gain.gain.value = volume
    source.connect(eq)
    eq.connect(gain)
    gain.connect(destination)
    return gain.gain
  }
  function init() {
    ctx = new AudioContext()
    out = ctx.createGain()
    master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
    out.connect(master)
    if (radio) play = receiver(ctx, radio, master, out)
    if (mesmer) {
      const index = Object.fromEntries(Object.entries(remarks).map(([key,c]) => [key,[c.start,c.length]]))
      speech = receiver(ctx, mesmer, master, out, index)
    }
    noise = ctx.createBuffer(2, ctx.sampleRate * 6, ctx.sampleRate)
    for (let ch = 0; ch < 2; ch++) {
      const samples = noise.getChannelData(ch)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    }
    bed = ctx.createBufferSource()
    bed.buffer = noise
    bed.loop = true
    windVolume = ctx.createGain()
    windVolume.gain.value = indoors ? 0.089 : 1
    bed.connect(windVolume)
    // A faint wind between the houses, quiet enough to hear who is coming.
    const gusts = filtered(windVolume, 'lowpass', 230, 0.5, 0.05)
    const wind = ctx.createOscillator()
    wind.frequency.value = 0.084
    const depth = ctx.createGain()
    depth.gain.value = 0.022
    wind.connect(depth)
    depth.connect(gusts)
    wind.start()
    bed.start()
    const ballast = ctx.createOscillator()
    ballast.frequency.value = 100
    ballast.type = 'triangle'
    hum = filtered(ballast, 'lowpass', 440, 0.7, school ? 0.014 : 0)
    ballast.start()
    trains.push(voice(0), voice(1))
    // Several voices at once are held together instead of distorting.
    crowd = ctx.createDynamicsCompressor()
    crowd.threshold.value = -15
    crowd.ratio.value = 5
    crowd.attack.value = 0.004
    crowd.connect(out)
    echo = street(ctx, crowd)
    if (recordings) ctx.decodeAudioData(recordings.slice(0)).then((buffer) => (voices = buffer), () => {})
  }
  function voice(offset) {
    const pan = ctx.createStereoPanner(),
      level = ctx.createGain()
    pan.connect(level)
    level.gain.value = 0
    level.connect(out)
    const roll = ctx.createBufferSource()
    roll.buffer = noise
    roll.loop = true
    const rumble = filtered(roll, 'bandpass', 231, 0.84, 0, pan)
    const hiss = filtered(roll, 'bandpass', 2420, 1.6, 0, pan)
    roll.start(0, offset)
    function tone(type) {
      const src = ctx.createOscillator(),
        amp = ctx.createGain()
      src.type = type
      amp.gain.value = 0
      src.connect(amp)
      amp.connect(pan)
      src.start()
      return { hz: src.frequency, v: amp.gain }
    }
    const motor = tone('triangle'),
      chime = tone('sine')
    return (train, player) => {
      const t = ctx.currentTime
      const fade = (p, v, delay = 0.075) => p.setTargetAtTime(v, t, delay)
      if (!train) {
        if (level.gain.value > 0.0001) fade(level.gain, 0)
        return
      }
      // Localise sound at the closest point on a body as the cab passes.
      const { p, yaw } = player
      let distance = Infinity,
        panValue = 0
      for (let i = 1; i < train.points.length; i++) {
        const a = train.points[i - 1],
          b = train.points[i]
        const dx = b.x - a.x,
          dz = b.z - a.z
        const u = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)))
        const x = a.x + u * dx - p.x,
          z = a.z + u * dz - p.z
        const d = Math.hypot(x, z, a.y + (b.y - a.y) * u - p.y)
        if (d < distance) {
          distance = d
          panValue = (x * Math.cos(yaw) + z * Math.sin(yaw)) / (d + 2)
        }
      }
      const { speed, doors, side, stop, time } = train
      const intensity = Math.min(1, speed / 11)
      const left = stop < 0 ? Infinity : (side ? -times[stop][0] : times[stop][1]) - time
      const onboard = player.ride?.matches(train)
      fade(
        level.gain,
        onboard ? 0.78 : ((indoors ? 0.095 : 1) * Math.max(0, 1 - distance / 111)) / (1 + 0.092 * distance),
      )
      fade(pan.pan, onboard ? 0 : panValue)
      fade(roll.playbackRate, 0.69 + 0.063 * speed)
      fade(rumble, 0.079 + (onboard ? 0.93 : 0.74) * intensity)
      fade(hiss, 0.065 * intensity + 0.19 * doors * (1 - doors))
      fade(motor.hz, 83 + 21 * speed)
      fade(motor.v, 0.006 + 0.043 * Math.sqrt(intensity))
      const beep = (left > 3.31 && left < 3.5) || (left > 2.91 && left < 3.1)
      fade(chime.hz, left > 3.18 ? 987 : 831, 0.012)
      fade(chime.v, beep ? 0.057 : 0, 0.021)
    }
  }
  function gain() {
    if (!ctx) return
    const audible = enabled && !paused
    clearTimeout(suspendTimer)
    if (audible) ctx.resume()
    else suspendTimer = setTimeout(() => ctx.suspend(), 610)
    if (!audible) {
      play?.(enabled ? message : null, false)
      speech?.(enabled ? sermon : null, false)
    }
    master.gain.setTargetAtTime(audible ? 0.67 : 0, ctx.currentTime, 0.1)
  }
  function step(speed, finish, distance, timber, corridor = false) {
    if (!enabled || paused) return
    const t = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = noise
    src.playbackRate.value = 0.82 + Math.random() * 0.38
    function hit(hz, q, at, peak, duration) {
      const v = filtered(src, 'bandpass', hz, q, 0.0001)
      v.setValueAtTime(0.0001, at)
      v.linearRampToValueAtTime(peak, at + 0.011)
      v.exponentialRampToValueAtTime(0.0001, at + duration)
    }
    const grass = !timber && finish < 34,
      stone = finish > 117 && finish < 185
    const k = (0.6 + Math.random() * 0.24 + speed * 0.097) * (grass ? 0.37 : stone ? 1 : 0.79)
    hit(156 + Math.random() * 44, 0.89, t, 1.45 * k, 0.249)
    hit(800 + Math.random() * 246, 0.73, t + 0.018, 0.19 * k, 0.167)
    hit(2910 + Math.random() * 381, 0.54, t + 0.051, 0.074 * k, 0.149)
    if (timber) {
      // Two short, resonant knocks from the boards and the hollow frame underneath.
      hit(272 + Math.random() * 25, 9, t, 1.06 * k, 0.29)
      hit(447, 12, t + 0.054, 0.54 * k, 0.24)
    } else if (stone) {
      hit(528, 0.7, t + 0.091, 0.115 * k, 0.212)
      hit(910, 0.52, t + 0.143, 0.067 * k, 0.231)
    }
    if (distance < 27) hit(4260, 0.85, t + 0.029, 0.146 * k, 0.294)
    if (corridor) {
      hit(420, 0.88, t + 0.17, 0.155 * k, 0.45)
      hit(660, 1.4, t + 0.31, 0.085 * k, 0.63)
      hit(218, 1.93, t + 0.49, 0.072 * k, 0.88)
    }
    src.start(t, Math.random() * 4, corridor ? 0.91 : 0.37)
  }
  // Filtered noise, with a pair of low harmonics for a hit on the player.
  function effect(kind, volume = 1) {
    if (!enabled || paused || volume <= 0) return
    const [hz, level, duration] = {
      step: [163, 0.63, 0.23],
      swing: [930, 0.41, 0.235],
      hurt: [126, 1.46, 0.43],
      impact: [228, 1.84, 0.25],
      block: [690, 1.5, 0.15],
      break: [310, 1.9, 0.42],
    }[kind]
    const t = ctx.currentTime,
      end = t + duration
    const envelope = (amp, peak, rise) => {
      amp.setValueAtTime(0.0001, t)
      amp.linearRampToValueAtTime(peak * volume, t + rise)
      amp.exponentialRampToValueAtTime(0.0001, end)
    }
    const src = ctx.createBufferSource()
    src.buffer = noise
    const wind = kind === 'swing'
    src.playbackRate.setValueAtTime(wind ? 0.49 : 1, t)
    src.playbackRate.linearRampToValueAtTime(wind ? 1.37 : 0.56, end)
    envelope(filtered(src, 'bandpass', hz, 0.72, 0), level, wind ? 0.073 : 0.009)
    src.start(t, Math.random() * 3)
    src.stop(end)
    if (kind === 'hurt') {
      const pitch = 64 * (1 + Math.random() * 0.12)
      for (const ratio of [1, 1.034]) {
        const osc = ctx.createOscillator()
        osc.type = 'sawtooth'
        osc.frequency.setValueAtTime(pitch * ratio, t)
        osc.frequency.exponentialRampToValueAtTime(pitch * ratio * 0.54, end)
        envelope(filtered(osc, 'lowpass', 132, 2.7, 0), 0.12, 0.018)
        osc.start(t)
        osc.stop(end)
      }
    }
  }
  // Short signals for the missions and the machines: [Hz, start, length, level, wave].
  const signals = {
    start: [[392, 0, 0.5, 0.05, 'triangle'], [294, 0.18, 0.9, 0.06, 'triangle']],
    wave: [[196, 0, 0.5, 0.07, 'sawtooth'], [185, 0.02, 0.7, 0.06, 'sawtooth']],
    cleared: [[392, 0, 0.25, 0.04, 'triangle'], [523, 0.14, 0.5, 0.05, 'triangle']],
    golden: [[988, 0, 0.16, 0.05, 'sine'], [1319, 0.09, 0.34, 0.05, 'sine']],
    turn: [[440, 0, 0.09, 0.04, 'triangle']],
    serve: [[659, 0, 0.14, 0.05, 'triangle'], [880, 0.08, 0.3, 0.05, 'triangle']],
    early: [[233, 0, 0.2, 0.05, 'square'], [220, 0.1, 0.24, 0.04, 'square']],
    burnt: [[165, 0, 0.5, 0.06, 'sawtooth']],
    stolen: [[311, 0, 0.18, 0.05, 'square'], [208, 0.14, 0.4, 0.05, 'square']],
    won: [[523, 0, 0.3, 0.06, 'triangle'], [659, 0.16, 0.3, 0.06, 'triangle'], [784, 0.32, 0.3, 0.06, 'triangle'], [1047, 0.48, 0.9, 0.06, 'triangle']],
    fail: [[294, 0, 0.4, 0.06, 'triangle'], [247, 0.26, 0.4, 0.06, 'triangle'], [196, 0.52, 1, 0.07, 'triangle']],
    turned: [[139, 0, 0.5, 0.075, 'sawtooth'], [147, 0.01, 0.6, 0.06, 'sawtooth'], [1661, 0, 0.12, 0.018, 'sine']],
    caught: [[233, 0, 0.16, 0.06, 'sawtooth'], [156, 0.1, 0.5, 0.07, 'sawtooth'], [165, 0.12, 0.6, 0.06, 'sawtooth']],
    phone: [[1319, 0, 0.1, 0.05, 'square'], [1568, 0.11, 0.1, 0.05, 'square'], [1319, 0.22, 0.1, 0.05, 'square'], [1760, 0.33, 0.2, 0.05, 'square'], [1047, 0.55, 0.12, 0.04, 'square']],
    mute: [[880, 0, 0.06, 0.04, 'triangle'], [587, 0.06, 0.12, 0.04, 'triangle']],
    gong: [[698, 0, 1.1, 0.06, 'sine'], [587, 0.4, 1.1, 0.06, 'sine'], [466, 0.8, 1.7, 0.06, 'sine']],
    slide: [[86, 0, 0.3, 0.09, 'triangle']],
    volley: [[118, 0, 0.1, 0.24, 'sine'], [66, 0.015, 0.22, 0.22, 'sine'], [988, 0, 0.16, 0.022, 'triangle']],
    whistle: [[2310, 0, 1, 0.034, 'square'], [2440, 0.02, 1, 0.03, 'square']],
    punch: [[1245, 0, 0.07, 0.05, 'square'], [784, 0.1, 0.22, 0.05, 'triangle'], [988, 0.2, 0.4, 0.05, 'triangle']],
    power: [[190, 0, 0.5, 0.07, 'sawtooth'], [95, 0.18, 0.9, 0.08, 'sawtooth'], [47, 0.5, 1.6, 0.1, 'triangle']],
    zap: [[100, 0, 0.5, 0.09, 'sawtooth'], [203, 0.02, 0.34, 0.05, 'square'], [3100, 0, 0.05, 0.03, 'square'], [2600, 0.09, 0.04, 0.025, 'square'], [2900, 0.2, 0.05, 0.02, 'square']],
    charged: [[1480, 0, 0.06, 0.022, 'triangle'], [1976, 0.07, 0.12, 0.022, 'triangle']],
    crash: [[92, 0, 0.3, 0.12, 'triangle']],
    ram: [[74, 0, 0.34, 0.16, 'triangle']],
    coin: [[1568, 0, 0.09, 0.04, 'sine'], [2093, 0.06, 0.35, 0.045, 'sine']],
    drink: [[310, 0.12, 0.1, 0.05, 'sine'], [350, 0.3, 0.1, 0.05, 'sine'], [390, 0.48, 0.12, 0.05, 'sine']],
    deny: [[196, 0, 0.14, 0.05, 'square'], [196, 0.18, 0.2, 0.05, 'square']],
    kindle: [[1760, 0.05, 0.25, 0.012, 'sine']],
    snuff: [[131, 0, 0.35, 0.03, 'triangle']],
    // Interruptions and short organ cadences in the nave.
    rattle: [[644,0,.35,.038,'triangle'],[1530,.1,.43,.054,'sine'],[932,.27,.28,.042,'sine']],
    brass: [[166,0,.62,.105,'triangle'],[544,.01,1.68,.084,'sine'],[932,.013,1.38,.055,'sine'],[1530,.018,1.06,.037,'sine'],[544,.18,.76,.044,'sine'],[932,.29,.55,.021,'sine']],
    hiccup: [[174,0,.071,.084,'triangle'],[361,.059,.12,.079,'triangle']],
    snore: [[82,0,1.14,.086,'sawtooth'],[81,.06,1.27,.065,'triangle'],[426,1.3,.42,.024,'sine']],
    glass: [[1840,0,.42,.04,'sine'],[2391,.024,.26,.033,'sine'],[953,.22,.46,.065,'triangle']],
    thud: [[129,0,.15,.1,'triangle']],
    major: [[131,0,1.75,.048,'sawtooth'],[330,.07,1.32,.074,'triangle'],[392,.13,1.53,.06,'triangle'],[523,.18,1.5,.065,'triangle']],
    minor: [[98,0,1.7,.056,'sawtooth'],[138,.01,1.42,.045,'sawtooth'],[311,.16,1.52,.066,'triangle']],
    choir: [[196,0,1.4,.054,'triangle'],[293,.04,1.36,.048,'sine'],[220,.87,1,.05,'triangle'],[330,.89,1.03,.055,'sine'],[247,1.6,1.6,.061,'triangle'],[370,1.62,1.6,.048,'sine']],
    creak: [[61, 0, 1.5, 0.035, 'sawtooth'], [67, 0.3, 1.3, 0.03, 'sawtooth']],
    // The march of the fans: the ball, the shutters, and two megaphones against each other.
    kick: [[118, 0, 0.09, 0.2, 'sine'], [74, 0.015, 0.16, 0.17, 'sine']],
    touch: [[142, 0, 0.05, 0.07, 'sine']],
    post: [[811, 0, 0.7, 0.07, 'triangle'], [1623, 0, 0.45, 0.03, 'sine'], [2390, 0.01, 0.3, 0.02, 'sine']],
    goal: [[466, 0, 1.5, 0.055, 'sawtooth'], [349, 0, 1.5, 0.05, 'sawtooth'], [587, 0.02, 1.4, 0.035, 'sawtooth'], [466, 1.65, 0.9, 0.05, 'sawtooth'], [349, 1.65, 0.9, 0.045, 'sawtooth']],
    crank: [[96, 0, 0.13, 0.11, 'square'], [84, 0.17, 0.12, 0.1, 'square'], [101, 0.34, 0.12, 0.1, 'square']],
    inhale: [[1180, 0, 1.25, 0.012, 'sine'], [2950, 0.2, 1.05, 0.01, 'sine']],
    drum: [[71, 0, 0.3, 0.26, 'sine'], [108, 0, 0.09, 0.16, 'triangle']],
    blast: [[233, 0, 0.75, 0.1, 'sawtooth'], [247, 0, 0.8, 0.1, 'sawtooth'], [1870, 0, 0.35, 0.035, 'square'], [52, 0, 0.9, 0.2, 'triangle']],
    parry: [[1976, 0, 0.5, 0.05, 'square'], [2637, 0.03, 0.7, 0.045, 'sine'], [988, 0, 0.9, 0.055, 'triangle'], [61, 0, 0.5, 0.2, 'triangle']],
    silence: [[220, 0, 2.6, 0.05, 'sine'], [58, 0, 1.4, 0.16, 'triangle']],
    empty: [[330, 0, 0.05, 0.035, 'square']],
    stare: [[1244, 0, 1.5, 0.035, 'sawtooth'], [1319, 0, 1.5, 0.035, 'sawtooth'], [1397, 0.02, 1.4, 0.03, 'sawtooth'], [55, 0, 1.1, 0.24, 'sine']],
    coachdoor: [[78, 0.1, 0.5, 0.07, 'triangle'], [740, 0, 0.09, 0.025, 'sine'], [740, 0.16, 0.09, 0.025, 'sine']],
    push: [[88, 0, 0.12, 0.15, 'triangle'], [95, 0.15, 0.12, 0.15, 'triangle'], [84, 0.3, 0.12, 0.15, 'triangle'], [90, 0.45, 0.12, 0.15, 'triangle'], [86, 0.6, 0.14, 0.16, 'triangle']],
    held: [[70, 0, 0.3, 0.13, 'triangle']],
    pop: [[1760, 0, 0.08, 0.04, 'square'], [880, 0.03, 0.2, 0.03, 'triangle']],
    pick: [[1975, 0, 0.06, 0.03, 'sine'], [2637, 0.05, 0.12, 0.03, 'sine']],
    blackout: [[55, 0, 2, 0.08, 'sawtooth'], [58, 0, 2, 0.06, 'sawtooth']],
    heart: [[52, 0, 0.16, 0.17, 'sine'], [49, 0.24, 0.2, 0.15, 'sine'], [52, 1.05, 0.16, 0.17, 'sine'], [49, 1.29, 0.2, 0.15, 'sine'], [52, 2.0, 0.16, 0.19, 'sine'], [49, 2.22, 0.2, 0.17, 'sine']],
    scare: [[138, 0, 1.6, 0.13, 'sawtooth'], [146, 0, 1.6, 0.13, 'sawtooth'], [207, 0, 1.4, 0.11, 'sawtooth'], [220, 0, 1.4, 0.11, 'sawtooth'], [1245, 0, 0.9, 0.06, 'square'], [1318, 0, 0.9, 0.06, 'square'], [41, 0, 2.4, 0.22, 'triangle']],
    organ: [[73, 0, 3.2, 0.07, 'sawtooth'], [110, 0, 2.8, 0.05, 'sawtooth'], [147, 0.05, 2.4, 0.035, 'triangle'], [69, 0.3, 3, 0.05, 'sawtooth']],
  }
  // Noise bursts: [filter Hz, length, level].
  const rustle = { slide: [1450, 0.42, 1.5], volley: [620, 0.12, 2], kick: [560, 0.09, 1.5], touch: [700, 0.05, 0.5], post: [2400, 0.08, 0.5], goal: [900, 2.6, 0.7], crank: [2100, 0.46, 0.8], static: [3600, 1.7, 0.75], inhale: [1500, 1.25, 1.3], drum: [240, 0.16, 1.1], blast: [1250, 0.8, 2.2], parry: [2900, 0.5, 1.3], silence: [180, 1.1, 1.1], coachdoor: [1900, 0.9, 0.75], thud:[460,.12,1.5],glass:[3200,.35,.67],snore:[460,1.2,.96],sneeze:[3800,.55,1.53],zap: [5600, 0.45, 1.5], eat: [2900, 0.5, 0.8], drink: [520, 0.55, 0.9], ticket: [3900, 0.16, 0.7], foil: [5200, 0.22, 0.9], chalk: [2600, 0.07, 1.8], flicker: [7400, 0.14, 0.5], punch: [1900, 0.06, 1.6], power: [240, 0.9, 0.9], crash: [520, 0.5, 1.7], clunk: [250, 0.13, 0.9], heave: [170, 0.17, 0.6], ram: [185, 0.34, 2.2], sizzle: [4800, 1.5, 0.3], turn: [4300, 0.7, 0.34], burnt: [3600, 1.2, 0.4], bang: [145, 0.4, 2.1], drop: [310, 0.22, 1.3], kindle: [3300, 0.4, 0.55], snuff: [850, 0.5, 0.9], draught: [380, 2.2, 1.1], gust: [520, 1.5, 1.9], hammer: [1400, 0.09, 1.5], knock: [420, 0.42, 1.1], creak: [260, 1.6, 1.4], push: [300, 0.9, 1.8], held: [200, 0.3, 1.2], pop: [2600, 0.18, 1.4], blackout: [700, 1.2, 1.4], scare: [900, 1.3, 3.4] }
  function chime(kind) {
    if (!enabled || paused) return
    const t = ctx.currentTime
    const fade = (amp, at, length, level) => {
      amp.setValueAtTime(0.0001, at)
      amp.linearRampToValueAtTime(level, at + 0.012)
      amp.exponentialRampToValueAtTime(0.0001, at + length)
    }
    for (const [hz, delay, length, level, type] of signals[kind] || []) {
      const osc = ctx.createOscillator()
      osc.type = type
      osc.frequency.value = hz
      fade(filtered(osc, 'lowpass', 3800, 0.6, 0), t + delay, length, level)
      osc.start(t + delay)
      osc.stop(t + delay + length)
    }
    if (kind==='applause') {
      for (let i=0;i<28;i++) {
        const at=t+.11*(i%4)+.34*Math.floor(i/4)+Math.random()*.078
        const tap=ctx.createBufferSource()
        tap.buffer=noise
        fade(filtered(tap,'bandpass',960+Math.random()*1300,.7,0),at,.095,.23)
        tap.start(at,Math.random()*2)
        tap.stop(at+.1)
      }
    }
    if (!rustle[kind]) return
    const [hz, length, level] = rustle[kind]
    const src = ctx.createBufferSource()
    src.buffer = noise
    fade(filtered(src, 'bandpass', hz, 0.8, 0), t, length, level)
    src.start(t, Math.random() * 2)
    src.stop(t + length)
  }
  // Endless noise, as loud as the thing that makes it moves.
  const loops = {}
  function loop(name, bands, level, rate = 1) {
    if (!ctx || (!level && !loops[name])) return
    if (!loops[name]) {
      const src = ctx.createBufferSource()
      src.buffer = noise
      src.loop = true
      src.start()
      loops[name] = { src, gains: bands.map(([kind, hz, q]) => filtered(src, kind, hz, q, 0)) }
    }
    const { src, gains } = loops[name]
    src.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.08)
    gains.forEach((g, i) => g.setTargetAtTime(level * bands[i][3], ctx.currentTime, 0.06))
  }
  let pipes = null
  return {
    effect,
    chime,
    // Megaphones and the crowd. The recordings already carry the sound of the horn.
    shout(name, level = 1) {
      if (!enabled || paused || !play) return
      const voice = ctx.createGain()
      voice.gain.value = level * (name === 'chant' ? 0.7 : 0.9)
      voice.connect(out)
      play.once(...shouts[name], voice)
      // Once more from the walls.
      const back = ctx.createDelay(1), far = ctx.createGain()
      back.delayTime.value = 0.21
      far.gain.value = 0.24
      voice.connect(back)
      back.connect(far)
      far.connect(out)
    },
    // The organ of the cathedral, see organ.js.
    organ(level, wear = 0, muffle = 0, tune = 'dirge') {
      if (!ctx || (!level && !pipes)) return
      pipes ||= pipeOrgan(ctx, out)
      pipes(enabled && !paused ? level : 0, wear, muffle, tune)
    },
    broadcast(note, frozen, line) {
      message = line ? null : note
      sermon = line
      play?.(enabled ? message : null, !paused && !frozen)
      speech?.(enabled ? line : null, !paused && !frozen)
    },
    // Small hard wheels on tiles
    roll(level, stairs = false) {
      const beat = 0.75 + 0.25 * Math.sin((ctx?.currentTime || 0) * 41)
      loop('roll', [['bandpass', 310, 0.8, 0.85], ['bandpass', 1650, 1.1, 0.4]], level * (stairs ? 0.45 : 1) * beat, 0.6 + 0.7 * level)
    },
    // Strokes of chalk on a blackboard. The silence in between is the warning.
    chalk(level) {
      const t = ctx?.currentTime || 0
      const stroke = Math.max(0, Math.sin(t * 13) + 0.6 * Math.sin(t * 21.7)) * (Math.sin(t * 2.9) > -0.82 ? 1 : 0)
      loop('chalk', [['bandpass', 3100, 2.2, 0.42], ['bandpass', 5600, 5, 0.3], ['bandpass', 720, 1.4, 0.16]], level * Math.min(1, 0.15 + stroke), 1.25)
    },
    train(level) {
      loop('train', [['lowpass', 120, 0.7, 2.1], ['bandpass', 420, 0.8, 0.5]], level, 0.7 + 0.5 * level)
    },
    groan(voice) {
      if (enabled && !paused && voices) groan(ctx, crowd, echo, voices, voice)
    },
    step,
    hatch(){
      if (!enabled || paused)return
      const t=ctx.currentTime
      const air=ctx.createBufferSource()
      air.buffer=noise
      const amp=filtered(air,'bandpass',1560,.65,.001)
      amp.linearRampToValueAtTime(.17,t+.07)
      amp.exponentialRampToValueAtTime(.001,t+1.5)
      air.start(t,0,1.52)
      const motor=ctx.createOscillator()
      motor.frequency.setValueAtTime(78,t)
      motor.frequency.linearRampToValueAtTime(142,t+.52)
      motor.frequency.linearRampToValueAtTime(53,t+1.56)
      const gain=filtered(motor,'lowpass',390,.6,.001)
      gain.linearRampToValueAtTime(.038,t+.21)
      gain.linearRampToValueAtTime(0,t+1.56)
      motor.start(t)
      motor.stop(t+1.58)
    },
    rail(player) {
      const landing = player.school?.floor ?? 0
      if (landing !== lastLanding) {
        lastLanding = landing
        // A single distant, slightly detuned school chime on the second landing.
        if (landing === 2 && enabled && !paused) {
          const t = ctx.currentTime
          for (const [hz, delay] of [
            [659, 0],
            [663, 0.026],
            [493, 0.86],
            [497, 0.89],
          ]) {
            const src = ctx.createOscillator(),
              amp = ctx.createGain()
            src.frequency.value = hz
            amp.gain.setValueAtTime(0.00001, t + delay)
            amp.gain.linearRampToValueAtTime(0.015, t + delay + 0.035)
            amp.gain.exponentialRampToValueAtTime(0.00001, t + delay + 2.94)
            src.connect(amp)
            amp.connect(out)
            src.start(t + delay)
            src.stop(t + delay + 3)
          }
        }
      }
      if (enabled && !paused) trains.forEach((voice, i) => voice(player.trains.visible[i], player))
    },
    shelter(value, inSchool = false) {
      if (school !== inSchool) {
        school = inSchool
        if (ctx) hum.setTargetAtTime(school ? 0.014 : 0, ctx.currentTime, 0.25)
      }
      if (indoors === value) return
      indoors = value
      if (ctx) windVolume.gain.setTargetAtTime(value ? 0.089 : 1, ctx.currentTime, 0.28)
    },
    toggle() {
      if (!ctx) init()
      enabled = !enabled
      gain()
      return enabled
    },
    pause(value) {
      paused = value
      gain()
    },
  }
}
