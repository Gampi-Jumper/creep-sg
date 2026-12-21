import { angleDelta, clamp } from './utils.js'
import { gap } from './streetNavigation.js'

// Metres per step. The legs of the rig are timed by the distance covered.
export const paces = { walk: 0.52, chase: 0.95 }

// The contact frame is shared by simulation and rig. Each move has exactly
// one damage event. Turning stops before contact, leaving room to dodge.
const swipe = { kind: 'swipe', wind: 0.12, contact: 0.295, end: 0.64, lock: 0.085, reach: 1.54, arc: 1.08 }
const hook = { kind: 'hook', wind: 0.29, contact: 0.49, end: 0.87, lock: 0.3, reach: 1.62, arc: 0.93 }
const rush = { kind: 'rush', wind: 0.17, contact: 0.435, end: 0.91, lock: 0.145, reach: 1.54, arc: 0.65 }

export function beginAttack(a, p, d, nav) {
  const far = d > 1.43
  if (far && (d < 1.81 || d > 2.61 || a.previous === rush || !nav.walk(a.p, p))) return false
  // After a miss or a stagger the next close attack is the faster one.
  const move = far
    ? rush
    : a.counter || a.previous === hook
      ? swipe
      : a.previous === swipe || a.random() < 0.44
        ? hook
        : swipe
  a.counter = false
  a.action = move
  a.previous = move
  a.side = a.side ? -a.side : a.id % 2 ? 1 : -1
  a.attack = 0.001
  // With a drum in front of the belly it takes longer to get ready again.
  a.cooldown = (1.28 + a.random() * 0.22) * (a.heavy || 1)
  a.route = []
  a.search = null
  return true
}

// daze is the time of the weapon's swing.
export function interrupt(a, daze = 0) {
  if (!a.health) {
    a.stagger = a.cooldown = a.attack = a.shocked = 0
    a.action = null
    return
  }
  // Paralysed already. A lighter blow must not end it early.
  if (a.shocked > 0) return
  // Late interruptions used to cancel every attack, even during its recovery.
  // Let the committed part finish; only an early hit stops the wind-up.
  if (a.action && a.attack >= a.action.lock && a.attack < a.action.contact) return
  a.attack = 0
  a.action = null
  // Somebody who has just been caught without a ticket leaves time for a second blow.
  a.stagger = a.recoilTime = a.startled ? Math.max(0.8, daze) : a.health === 2 ? 0.205 : 0.138
  a.startled = false
  a.cooldown = a.stagger + 0.035
  a.counter = true
}

// Nobody moves with the current in their body, not even in the middle of a blow.
export function paralyse(a, time) {
  if (!time) return
  Object.assign(a, { shocked: time, stagger: time, recoilTime: time, action: null, attack: 0, cooldown: time + 0.25, counter: true, startled: false, route: [], search: null, pace: 0 })
}

function movePart(a, dt, nav, p, forward, across) {
  const s = Math.sin(a.yaw),
    c = Math.cos(a.yaw)
  const x = (s * forward + c * across) * dt,
    z = (c * forward - s * across) * dt
  if (Math.hypot(a.p.x + x - p.x, a.p.z + z - p.z) < 1.095) return
  if (nav.move(a.p, x, z)) a.stride += (Math.hypot(x, z) * Math.PI) / paces.chase
}

export function advanceAttack(a, p, dt, nav, safe, damage) {
  const m = a.action
  const last = a.attack
  a.attack += dt
  if (!safe) {
    const t = a.attack
    const facing = () => angleDelta(a.yaw, Math.atan2(p.x - a.p.x, p.z - a.p.z))
    if (t < m.lock && nav.sight(a.p, p)) a.yaw += clamp(facing(), -5.8 * dt, 5.8 * dt)
    // Integrate the portion of a simulation tick inside each footwork window.
    const span = (lo, hi) => Math.max(0, Math.min(t, hi) - Math.max(last, lo))
    if (m === rush) {
      const stride = span(m.wind, m.contact)
      if (stride > 0) movePart(a, stride, nav, p, 4.8, 0)
    } else if (m === hook) {
      const sidestep = span(0.03, m.wind)
      if (sidestep > 0) movePart(a, sidestep, nav, p, 0.38, 2.25 * a.side)
    }
    if (last < m.contact && t >= m.contact) {
      if (
        gap(a.p, p) < m.reach + (a.reach || 0) &&
        Math.abs(facing()) < m.arc &&
        Math.abs(p.y - a.p.y) < 0.8 &&
        nav.sight(a.p, p)
      )
        damage(a)
      else {
        // A first miss can lead to a fast follow-up, never two hits in one animation.
        a.cooldown = m.end - t + 0.075
        a.counter = true
      }
    }
    const recover = span(m.contact + 0.09, m.end - 0.05)
    if (recover > 0 && m !== rush) movePart(a, recover, nav, p, -0.08, -1.12 * a.side)
  }
  if (safe || a.attack >= m.end) {
    a.action = null
    a.attack = 0
    a.think = 0
  }
}
