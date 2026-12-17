import { times } from './timetable.js'
// Procedural stereo rain and shoe impacts. An explicit user gesture starts audio.
export function soundEngine() {
  let ctx,
    bed,
    rainVolume,
    indoors = false,
    school = false,
    hum,
    lastLanding = 0,
    out,
    noise,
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
    out.gain.value = 0
    out.connect(ctx.destination)
    noise = ctx.createBuffer(2, ctx.sampleRate * 6, ctx.sampleRate)
    for (let ch = 0; ch < 2; ch++) {
      const samples = noise.getChannelData(ch)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    }
    bed = ctx.createBufferSource()
    bed.buffer = noise
    bed.loop = true
    rainVolume = ctx.createGain()
    rainVolume.gain.value = indoors ? 0.089 : 1
    bed.connect(rainVolume)
    filtered(rainVolume, 'lowpass', 410, 0.45, 0.163)
    filtered(rainVolume, 'bandpass', 1770, 0.67, 0.065)
    const high = filtered(rainVolume, 'highpass', 4380, 0.62, 0.014)
    const wind = ctx.createOscillator()
    wind.frequency.value = 0.084
    const depth = ctx.createGain()
    depth.gain.value = 0.003
    wind.connect(depth)
    depth.connect(high)
    wind.start()
    bed.start()
    const ballast = ctx.createOscillator()
    ballast.frequency.value = 100
    ballast.type = 'triangle'
    hum = filtered(ballast, 'lowpass', 440, 0.7, school ? 0.014 : 0)
    ballast.start()
    trains.push(voice(0), voice(1))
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
    out.gain.setTargetAtTime(audible ? 0.67 : 0, ctx.currentTime, 0.1)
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
  return {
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
      if (ctx) rainVolume.gain.setTargetAtTime(value ? 0.089 : 1, ctx.currentTime, 0.28)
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
