import { glove, guardPose, swingPose, sweepPose } from './glove.js'
import * as T from 'three'
import { asTexture, ball, canvas, group, matte, mesh, rng, vec } from './utils.js'
import { pickup, weapons } from './inventory.js'
import { tongsModel } from './tongs.js'
import { suitcaseModel } from './luggage.js'
import { hammerModel } from './hammer.js'
import { rulerModel, length as ruler } from './ruler.js'
import { schoolOrigin } from './venuePlan.js'

// The same maple grain, chipped enamel and cloth tape are seen up close and on the pavement.
function finish() {
  const c = canvas(384, 1536),
    rand = rng(714)
  c.fillStyle = '#c58a4e'
  c.fillRect(0, 0, 384, 1536)
  for (let i = 0; i < 850; i++) {
    const x = rand() * 430 - 22,
      y = rand() * 1650 - 130
    c.strokeStyle = i % 4 ? '#52250035' : '#ffd7987a'
    c.lineWidth = rand() * 1.9
    c.beginPath()
    c.moveTo(x, y)
    c.bezierCurveTo(x + 12, y + 50, x - 22, y + 195, x + rand() * 8, y + 390 * rand() + 160)
    c.stroke()
  }
  for (const [y, h, color] of [
    [32, 66, '#822b22'],
    [112, 12, '#67251d'],
    [505, 58, '#273333'],
    [529, 9, '#deb578'],
    [548, 5, '#d5b676'],
    [1060, 40, '#8f3321'],
  ]) {
    c.fillStyle = color
    c.fillRect(0, y, 384, h)
  }
  c.textAlign = 'center'
  for (const x of [96, 288]) {
    c.strokeStyle = c.fillStyle = '#532411'
    c.lineWidth = 5
    c.beginPath()
    c.ellipse(x, 312, 65, 83, 0, 0, 2 * Math.PI)
    c.stroke()
    c.font = 'bold 65px Georgia'
    c.fillText('SG', x, 322)
    c.font = 'bold 22px monospace'
    c.fillText('1937', x, 357)
  }
  c.fillStyle = '#1d2529'
  c.fillRect(0, 1100, 384, 392)
  for (let y = 1105; y < 1490; y += 39) {
    c.fillStyle = '#394349'
    c.fillRect(0, y, 384, 3)
    c.fillStyle = '#0a1418'
    c.fillRect(0, y + 4, 384, 4)
  }
  for (let i = 0; i < 5400; i++) {
    c.fillStyle = i % 3 ? '#211d164a' : '#f8d99575'
    c.fillRect(rand() * 384, rand() * 1536, rand() * 3, 1 + rand() ** 7 * 17)
  }
  const tex = asTexture(c)
  tex.wrapS = T.RepeatWrapping
  return tex
}

function batModel() {
  const profile = [
    [0, 0],
    [0.019, 0],
    [0.024, 0.005],
    [0.024, 0.013],
    [0.015, 0.023],
    [0.013, 0.038],
    [0.013, 0.26],
    [0.015, 0.342],
    [0.02, 0.418],
    [0.029, 0.555],
    [0.034, 0.67],
    [0.035, 0.815],
    [0.033, 0.835],
    [0.029, 0.843],
    [0.021, 0.847],
    [0, 0.848],
  ]
  const geo = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    40,
  )
  const { uv, position } = geo.attributes
  for (let i = 0; i < uv.count; i++) uv.setY(i, position.getY(i) / 0.848)
  return new T.Mesh(geo, matte(0xffffff, { map: finish(), emissive: 0x533417 }))
}

// Flat things lie on their broad side. Those with a positive value hang from the origin.
function floorItem(scene, land, bat, place, length = 0.848, flat = 0) {
  const { x, z, yaw } = place
  const dx = Math.cos(yaw),
    dz = Math.sin(yaw)
  const floor = (s) => land.ground(x + s * dx, z + s * dz)
  const low = floor(-0.41) + 0.026,
    high = floor(0.38) + 0.037
  const axis = vec(dx, (high - low) / 0.79, dz).normalize()
  const center = vec(x, low + ((high - low) * 0.41) / 0.79, z)
  const root = group(scene)
  root.add(bat)
  bat.position.copy(center).addScaledVector(axis, -length / 2)
  bat.quaternion.setFromUnitVectors(vec(0, 1, 0), axis)
  bat.rotateY(0.93)
  if (flat) {
    const up = vec(0, 1, 0).addScaledVector(axis, -axis.y).normalize()
    bat.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(axis.clone().cross(up), axis, up))
    bat.position.copy(center).addScaledVector(axis, (Math.sign(flat) * length) / 2).addScaledVector(up, Math.abs(flat))
  }
  bat.receiveShadow = true

  const ctx = canvas(512, 144)
  ctx.scale(1, 0.28)
  const glow = ctx.createRadialGradient(256, 256, 0, 256, 256, 254)
  glow.addColorStop(0, '#ffd270ad')
  glow.addColorStop(0.52, '#eeb4595a')
  glow.addColorStop(1, '#ffb35200')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 512, 512)
  const glowSurface = new T.PlaneGeometry(1.46, 0.48, 10, 4)
  glowSurface.rotateX(-Math.PI / 2).rotateY(-yaw)
  const { position } = glowSurface.attributes
  for (let i = 0; i < position.count; i++) {
    position.setY(i, land.ground(x + position.getX(i), z + position.getZ(i)) - floor(0))
  }
  const pool = mesh(
    root,
    glowSurface,
    new T.MeshBasicMaterial({
      map: asTexture(ctx),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    x,
    floor(0) + 0.019,
    z,
  )
  pool.castShadow = false
  const shade = new T.MeshBasicMaterial({
    color: 0x0c1015,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
  })
  const shadow = ball(root, shade, x, floor(0) + 0.016, z, 0.44, 0.003, 0.046)
  shadow.rotation.set(0, -yaw, Math.atan2(high - low - 0.011, 0.79), 'YZX')
  shadow.castShadow = false
  return root
}

// A separate camera keeps the carried item at a consistent scale in buildings and on the tram.
export function inventoryModel(scene, land, bag, indoors) {
  const item = batModel()
  const dropped = { bat: floorItem(scene, land, item, pickup) }
  const tongs = tongsModel(), luggage = suitcaseModel(), breaker = hammerModel(), square = rulerModel()
  const finds = { tongs: [tongs, 0.5], case: [luggage, 0.36, 0.045], hammer: [breaker, 0.37, -0.024], ruler: [square, ruler, -0.01] }
  const layer = new T.Scene()
  const eye = new T.PerspectiveCamera(55, 1, 0.02, 3)
  const hand = group(layer)
  const held = new T.Mesh(item.geometry, item.material.clone())
  // The outside scene applies its own fog to Lambert materials.
  held.material.emissive.setHex(0x090502)
  hand.add(held)
  held.position.y = -0.15
  held.rotation.y = 1.56
  const pliers = new T.Mesh(tongs.geometry, tongs.material.clone())
  pliers.material.emissive.setHex(0x060504)
  hand.add(pliers)
  pliers.position.y = -0.1
  pliers.rotation.y = 0.5
  const trunk = new T.Mesh(luggage.geometry, luggage.material.clone())
  trunk.material.emissive.setHex(0x060504)
  hand.add(trunk)
  trunk.position.y = 0.035
  const mallet = new T.Mesh(breaker.geometry, breaker.material.clone())
  mallet.material.emissive.setHex(0x040101)
  hand.add(mallet)
  mallet.position.y = -0.07
  mallet.rotation.y = 0.35
  const slat = new T.Mesh(square.geometry, square.material.clone())
  slat.material.emissive.setHex(0x0a0703)
  hand.add(slat)
  slat.position.y = -0.07
  slat.rotation.y = 0.62
  const grips = { bat: held, tongs: pliers, case: trunk, hammer: mallet, ruler: slat }
  let shown = 'bat'
  const fitArm = glove(layer, hand)
  const key = new T.DirectionalLight(0xffe1b5, 1.5)
  key.position.set(-2, 3, 1)
  const rim = new T.DirectionalLight(0x8accff, 2.05)
  rim.position.set(1, 1, -2)
  layer.add(key, rim, new T.HemisphereLight(0xc2ddff, 0x655c56, 0.87))
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let visible = 0
  return {
    update(player, attach) {
      for (const id in bag.floor)
        if (!dropped[id] && finds[id]) {
          const inside = bag.floor[id].indoors
          dropped[id] = floorItem(inside ? indoors : scene, inside ? { ground: () => schoolOrigin } : land, finds[id][0], bag.floor[id], finds[id][1], finds[id][2])
          if (!inside) attach(dropped[id])
        }
      for (const id in dropped) {
        const place = bag.floor[id]
        dropped[id].visible = !!place && !bag.has(id) && Math.hypot(player.p.x - place.x, player.p.z - place.z) < 48
      }
    },
    draw(renderer, camera, player, t, dt, { swing, raise, jolt, busy }) {
      const weapon = weapons[bag.equipped]
      const wanted = weapon && !busy ? 1 : 0
      if (weapon && !busy) shown = bag.equipped
      for (const id in grips) grips[id].visible = id === shown
      // Bat, tongs and hammer share the poses, stretched to their own contact frame.
      const wide = !!weapon?.sweep
      if (swing && weapon && !wide)
        swing = swing < weapon.contact
          ? (swing * weapons.bat.contact) / weapon.contact
          : weapons.bat.contact + ((swing - weapon.contact) * (weapons.bat.time - weapons.bat.contact)) / (weapon.time - weapon.contact)
      visible = reduced ? wanted : T.MathUtils.damp(visible, wanted, 16, dt)
      if (visible < 0.01) return
      if (eye.aspect !== camera.aspect) {
        eye.aspect = camera.aspect
        eye.updateProjectionMatrix()
      }
      const narrow = Math.min(1, eye.aspect / 1.38)
      const bob = reduced
        ? 0
        : 0.004 * Math.sin(t * 1.7) + player.lean * 0.012 * Math.sin(player.phase * Math.PI)
      hand.position.set(0.175 * narrow, -0.197 + bob - (1 - visible) * 0.95, -0.44 - (1 - narrow) * 0.095)
      hand.rotation.set(-0.8 + bob, -0.09 * narrow, -(0.3 + 0.095 * narrow) * narrow, 'YXZ')
      if (wide) sweepPose(hand, swing, narrow, reduced)
      else swingPose(hand, swing, narrow, reduced)
      guardPose(hand, raise, jolt, narrow, reduced)
      fitArm(narrow)
      const clear = renderer.autoClear
      renderer.autoClear = false
      renderer.clearDepth()
      renderer.render(layer, eye)
      renderer.autoClear = clear
    },
  }
}
