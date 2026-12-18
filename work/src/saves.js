// Saved games stay in this browser. The format is versioned so later builds
// can add fields such as explored map areas without losing older games.
const version = 1
export const slotCount = 3
const key = (i) => 'creep-sg.save.' + (i + 1)
const { isFinite, isInteger } = Number

function validPose(p) {
  if (p === null) return true
  if (typeof p !== 'object') return false
  if ('stop' in p) return isInteger(p.stop) && p.stop >= 0 && p.stop < 9 && (p.side === 0 || p.side === 1)
  return [p.x, p.y, p.z, p.yaw, p.pitch].every(isFinite) && (p.tunnel == null || typeof p.tunnel === 'string')
}
function parse(text) {
  try {
    const s = JSON.parse(text)
    const valid =
      s?.v === version &&
      isFinite(s.time) &&
      typeof s.place === 'string' &&
      isInteger(s.cycle) &&
      s.cycle > 0 &&
      s.health > 0 &&
      s.health <= 100 &&
      Array.isArray(s.items) &&
      Array.isArray(s.fallen) &&
      s.pose !== undefined &&
      validPose(s.pose)
    return valid ? s : null
  } catch {
    return null
  }
}

// Reading localStorage itself can throw when the browser blocks site data.
export function browserStorage() {
  try {
    const { localStorage } = window
    localStorage.setItem('creep-sg.probe', '1')
    localStorage.removeItem('creep-sg.probe')
    return localStorage
  } catch {
    return null
  }
}

export function saves(storage) {
  function read(i) {
    try {
      return parse(storage.getItem(key(i)))
    } catch {
      return null
    }
  }
  const list = () => Array.from({ length: slotCount }, (_, i) => read(i))
  return {
    available: !!storage,
    read,
    list,
    latest() {
      let best = -1
      const all = list()
      all.forEach((s, i) => {
        if (s && (best < 0 || s.time > all[best].time)) best = i
      })
      return best
    },
    write(i, state) {
      try {
        storage.setItem(key(i), JSON.stringify({ v: version, time: Date.now(), ...state }))
        return true
      } catch {
        return false
      }
    },
  }
}
