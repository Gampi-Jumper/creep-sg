// Local -Z is the way out, facing the two cathedral towers.
export const pod = { x: 112, z: 57, yaw: -2.34, pitch: 0.12 }
const c = Math.cos(pod.yaw),
  s = Math.sin(pod.yaw)
export function localPod(x, z) {
  x -= pod.x
  z -= pod.z
  return { u: c * x + s * z, v: -s * x + c * z }
}
export const objectives = {
  sealed: ['Wo bin ich?', 'Öffne die Kapsel.'],
  opening: ['Wo bin ich?', 'Die Haube öffnet sich …'],
  exit: ['Klosterplatz', 'Verlasse die Kapsel.'],
  explore: ['Was ist mit St. Gallen passiert?', 'Erkunde die Stadt und suche nach Lebenszeichen.'],
}

export function awakening(reduced) {
  let phase = 'sealed',
    age = 0,
    hatch = 0
  const story = {
    get phase() {
      return phase
    },
    get locked() {
      return phase === 'sealed' || phase === 'opening'
    },
    get wake() {
      return reduced ? 1 : Math.min(age / 1.8, 1)
    },
    get hatch() {
      return hatch * hatch * (3 - 2 * hatch)
    },
    reset() {
      phase = 'sealed'
      age = hatch = 0
    },
    open() {
      if (phase !== 'sealed') return false
      phase = 'opening'
      return true
    },
    travel() {
      phase = 'explore'
      age = 2
      hatch = 1
    },
    tick(dt) {
      age += dt
      if (phase !== 'opening') return
      hatch = reduced ? 1 : Math.min(hatch + dt / 1.6, 1)
      if (hatch === 1) phase = 'exit'
    },
    // Expanded hull in local coordinates includes the walker's radius.
    // The entrance stays clear after the lid opens, even on return visits.
    slide(p, oldX, oldZ, base) {
      if (Math.abs(p.x - pod.x) > 3 || Math.abs(p.z - pod.z) > 3) return
      const { u, v } = localPod(p.x, p.z)
      const inside = (x, z) => Math.abs(x) < 1.32 && z > -1.22 && z < 1.27 && (Math.abs(x) > 0.51 || z > 0.38)
      let x = u,
        z = v
      if (inside(x, z)) {
        const old = localPod(oldX, oldZ)
        if (!inside(old.u, z)) x = old.u
        else if (!inside(x, old.v)) z = old.v
        else if (!inside(old.u, old.v)) {
          x = old.u
          z = old.v
        } else z = 1.28 // map destination landed in the hull
        p.x = pod.x + c * x - s * z
        p.z = pod.z + s * x + c * z
      }
      if (phase === 'exit' && z <= -1.24) phase = 'explore'
      if (Math.abs(x) < 0.82 && z >= -1.59 && z < 0.82) {
        const t = Math.min(1, (z + 1.59) / 0.62)
        return base + 0.135 * t
      }
    },
  }
  return story
}
