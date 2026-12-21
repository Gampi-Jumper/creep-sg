import * as T from 'three'
import { columns, goods, shelves } from './vending.js'
import { cellAt, drop, edge, machineInside, slot } from './machineModel.js'
import { machines } from './questSites.js'
import { clamp, vec } from './utils.js'
import { schoolOrigin } from './venuePlan.js'

// Buying at the machine itself: the camera steps up to the glass, the mouse points at a compartment.
const bare = [
  'Jemand war schneller.',
  'Nur noch Krümel.',
  'Hier hing einmal ein Nussgipfel.',
  'Ein Fingernagel liegt drin.',
  'Ein Zettel: «Tut mir leid.»',
  'Die Spirale dreht sich trotzdem.',
]
const answers = {
  hangs: ['Es klemmt', 'Geh mit E weg und schlag gegen den Automaten.'],
  full: ['Beutel voll', 'Iss zuerst etwas. Den Beutel öffnest du mit I.'],
  poor: ['Zu wenig Münzen', 'Franken gibt es für Missionen und bei Infizierten.'],
  stuck: ['Es klemmt!', 'Bezahlt, aber es hängt. Geh mit E weg und schlag gegen den Automaten. Leise ist das nicht.'],
}
const view = { y: 0.9, height: 1.46, fov: 44 }
const away = view.height / 2 / Math.tan((view.fov / 2) * (Math.PI / 180)) + 0.36
const ease = (k) => k * k * (3 - 2 * k)

export function vendingView(quest, player, sound, scene, stage) {
  const inside = machineInside(), { root, items } = inside
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const label = document.getElementById('shopLabel')
  const set = (tag, text) => (label.querySelector(tag).textContent = text)
  const mouse = new T.Vector2(), ray = new T.Raycaster(), point = vec()
  const eye = vec(), turn = new T.Quaternion(), from = new T.Quaternion(), angles = new T.Euler(0, 0, 0, 'YXZ')
  let near = null, // the machine that is filled at the moment
    last = null, // the one the camera looks at, also while it steps back
    closeness = 0,
    chosen = -1,
    moved = false,
    pushes = [], // { i, t, caught } a spiral turns
    falling = []
  const base = (m) => (m.indoors ? schoolOrigin : m.y || 0)

  function settle(m) {
    if (near === m) return
    near?.pane?.(true)
    near = m
    pushes = []
    for (const f of falling) f.mesh.removeFromParent()
    falling = []
    if (!m) return root.removeFromParent()
    m.pane?.(false)
    // The school has a scene of its own, its stage keeps the coordinates of the city.
    const parent = m.indoors ? stage : scene
    parent.add(root)
    root.position.set(m.x, base(m), m.z)
    root.rotation.y = m.yaw
    inside.fill(quest.shelf(m), m.index, true)
    inside.choose(-1)
  }
  function closest() {
    const { x, z } = player.p, floor = player.school?.floor
    const visible = (m) => (m.indoors ? floor === 0 : !player.school && !player.mall && !player.church && !player.coach)
    return machines.find((m) => Math.hypot(m.x - x, m.z - z) < 14 && visible(m)) || null
  }
  function say(title, info, price = '', word = '', tone = '') {
    label.className = tone
    set('strong', title)
    set('span', info)
    set('b', price)
    set('em', word)
  }
  function look(i, again) {
    if (i === chosen && !again) return
    chosen = i
    inside.choose(i)
    document.getElementById('view').style.cursor = i >= 0 ? 'pointer' : ''
    if (i < 0) return
    const item = quest.shelf()[i]
    if (!item) return say('Leer', bare[(i * 5 + quest.shop.index) % bare.length], '', '', 'bare')
    const { name, info, word, price } = goods[item.id]
    if (item.hangs) return say(name, answers.hangs[1], answers.hangs[0], '', 'bad')
    say(name, info, `${price} Franken · noch ${item.n}`, word)
  }
  function buy(i) {
    const { name, info } = goods[quest.shelf()[i]?.id] || {}
    const result = quest.buy(i)
    if (result === 'empty') return
    if (result === 'sold' || result === 'stuck') {
      const mesh = result === 'sold' ? inside.release(i) : null
      inside.fill(quest.shelf(), quest.shop.index)
      pushes = pushes.filter((p) => p.i !== i)
      pushes.push({ i, t: 0, stuck: !mesh })
      if (mesh) falling.push({ mesh, t: 0, i, v: 0 })
      look(i, true)
    }
    if (result === 'sold') return say(name, info, 'Gekauft. Liegt im Beutel.', quest.shelf()[i] ? '' : 'Das war die letzte Packung.', 'good')
    say(...answers[result], '', '', 'bad')
  }
  // The spiral pushes everything one place forward. What hung in front drops into the tray.
  function animate(dt) {
    for (const p of pushes) {
      p.t = still ? 1 : Math.min(1, p.t + dt / 0.5)
      inside.turn(p.i, p.t * 2 * Math.PI)
      inside.place(p.i, p.stuck ? 0 : 1 - ease(p.t), p.stuck)
      if (p.stuck) items[p.i][0]?.position.setZ(slot(p.i).z + 0.1 * ease(p.t))
    }
    pushes = pushes.filter((p) => p.t < 1)
    for (const f of falling) {
      const { mesh, i } = f, at = slot(i)
      f.t += dt
      if (f.t < 0.5 && !still) mesh.position.set(at.x, at.y, at.z + (drop.z - at.z + 0.045) * ease(f.t / 0.5))
      else if (!f.landed) {
        f.v += 9.8 * dt
        mesh.position.y -= f.v * dt
        mesh.position.z += (drop.z - mesh.position.z) * Math.min(1, dt * 9)
        mesh.rotation.x = Math.max(-1.45, mesh.rotation.x - dt * 4)
        if (mesh.position.y > drop.y + 0.03 && !still) continue
        mesh.position.set(at.x * 0.8 - 0.02, drop.y + 0.03, drop.z + 0.05)
        mesh.rotation.set(-1.3, 0, 0.25)
        f.landed = f.t
        sound.chime('drop')
      } else if (f.t - f.landed > 0.55) {
        // Taken out
        const k = (f.t - f.landed - 0.55) / 0.35
        mesh.position.z = drop.z + 0.05 + 0.55 * ease(Math.min(1, k))
        mesh.position.y = drop.y + 0.03 + 0.06 * k - 0.4 * k * k
        if (k >= 1) {
          mesh.removeFromParent()
          f.done = true
        }
      }
    }
    falling = falling.filter((f) => !f.done)
  }
  function caption(camera) {
    label.hidden = !quest.shop || chosen < 0 || closeness < 0.8
    if (label.hidden) return
    const at = slot(chosen)
    point.set(edge, at.y + 0.1, 0.36).applyAxisAngle(camera.up, last.yaw)
    point.x += last.x
    point.y += base(last)
    point.z += last.z
    point.project(camera)
    const { innerWidth: w, innerHeight: h } = window
    label.style.left = Math.min(w - label.offsetWidth - 16, (point.x * 0.5 + 0.5) * w + 14) + 'px'
    label.style.top = clamp((0.5 - point.y * 0.5) * h - label.offsetHeight / 2, 184, h - label.offsetHeight - 16) + 'px'
  }
  const onMove = (e) => {
    if (!quest.shop) return
    mouse.set((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2)
    moved = true
  }
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerdown', (e) => {
    if (!quest.shop || e.button || e.target.closest?.('button')) return
    onMove(e)
    pick()
    if (chosen >= 0) buy(chosen)
  })
  // Where the mouse meets the packets, seen from the camera as it stands right now
  const spot = new T.PerspectiveCamera()
  function pick() {
    moved = false
    if (!last || closeness < 0.9) return
    ray.setFromCamera(mouse, spot)
    const { origin: a, direction: d } = ray.ray, up = vec(0, 1, 0)
    a.x -= last.x
    a.y -= base(last)
    a.z -= last.z
    a.applyAxisAngle(up, -last.yaw)
    d.applyAxisAngle(up, -last.yaw)
    const k = (0.24 - a.z) / d.z
    look(k > 0 ? cellAt(a.x + d.x * k, a.y + d.y * k) : -1)
  }
  return {
    get closeness() {
      return closeness
    },
    open() {
      last = quest.shop
      settle(last)
      inside.fill(quest.shelf(), last.index)
      chosen = -1
      moved = false
    },
    close() {
      look(-1)
      quest.shop = null
      label.hidden = true
    },
    // Runs after the player has placed the camera, with real time: the city stands still meanwhile.
    update(camera, dt) {
      closeness = clamp(closeness + (quest.shop ? dt : -dt) / (still ? 0.01 : 0.45), 0, 1)
      if (!closeness) last = null
      settle(last || closest())
      if (!near) return
      if (!quest.shop) inside.fill(quest.shelf(near), near.index)
      animate(dt)
      if (!last) return
      const k = ease(closeness)
      eye.set(last.x + Math.sin(last.yaw) * away, base(last) + view.y, last.z + Math.cos(last.yaw) * away)
      camera.position.lerp(eye, k)
      from.copy(camera.quaternion)
      turn.setFromEuler(angles.set(0, last.yaw, 0))
      camera.quaternion.copy(from.slerp(turn, k))
      camera.fov += (view.fov - camera.fov) * k
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      spot.copy(camera)
      if (moved) pick()
      caption(camera)
    },
    key(code, repeat) {
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[code], total = columns * shelves
      if (step) look(chosen < 0 ? 0 : (chosen + step + total) % total)
      else if (code === 'Enter' || code === 'Space') {
        if (!repeat && chosen >= 0) buy(chosen)
      } else return false
      return true
    },
  }
}
