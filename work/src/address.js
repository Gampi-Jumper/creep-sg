import * as T from 'three'
import labels from '../assets/names.json'
import { canvas, asTexture, mesh } from './utils'

// AV text positions describe neighbourhoods of streets, not surveyed sign locations.
const grid = new Map()
const cell = (x, z) => Math.floor(x / 50) * 1024 + Math.floor(z / 50)
for (const [x, z, degrees, name] of labels) {
  const a = (degrees * Math.PI) / 180
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const key = cell(x + i * 50, z + j * 50)
      if (!grid.has(key)) grid.set(key, [])
      grid.get(key).push({ x, z, name, c: Math.cos(a), s: Math.sin(a) })
    }
}
export function address(x, z, limit = 46) {
  let best = limit * limit,
    place
  for (const entry of grid.get(cell(x, z)) || []) {
    const dx = x - entry.x,
      dz = z - entry.z
    const off = dx * entry.s + dz * entry.c
    const score = dx * dx + dz * dz + 4 * off * off
    if (score < best) {
      best = score
      place = entry
    }
  }
  return place
}

// Reuse a small set of signs around the player, one atlas for all nearby names.
export function streetSigns(scene, lights) {
  const atlas = canvas(1024, 1024)
  const texture = asTexture(atlas)
  const material = new T.MeshBasicMaterial({ map: texture })
  const positions = [],
    uv = []
  const geometry = new T.BufferGeometry()
  const plate = mesh(scene, geometry, material)
  // The lamp reference point lies 1.52 m out from the mast. Recess
  // the rear of the enamel plate into the pole, just behind its lettering.
  const mounts = new T.InstancedMesh(
    new T.BoxGeometry(1.9, 0.292, 0.085),
    new T.MeshLambertMaterial({ color: 0x51565a }),
    32,
  )
  const mount = new T.Object3D()
  scene.add(mounts)
  mounts.frustumCulled = false
  plate.frustumCulled = false
  plate.castShadow = false
  const seen = new Set()
  const signs = []
  for (const lamp of lights) {
    if (!lamp.address || seen.has(lamp.address)) continue
    signs.push(lamp)
    seen.add(lamp.address)
  }
  let previous = ''
  return (p) => {
    const near = signs.filter((l) => l.position.distanceToSquared(p) < 78 ** 2).slice(0, 32)
    const key = near.map((l) => l.address.x + ',' + l.address.z).join('/')
    mounts.visible = plate.visible = near.length > 0
    if (!plate.visible || key === previous) return
    previous = key
    positions.length = uv.length = 0
    mounts.count = near.length
    near.forEach(({ position, axis, address }, i) => {
      mount.position.copy(position).addScaledVector(axis, -1.446)
      mount.position.y -= 3.85
      mount.rotation.y = Math.atan2(axis.x, axis.z)
      mount.updateMatrix()
      mounts.setMatrixAt(i, mount.matrix)
      const u = (i % 2) * 512,
        v = Math.floor(i / 2) * 64
      atlas.fillStyle = '#142e4c'
      atlas.fillRect(u, v, 512, 64)
      atlas.lineWidth = 3
      atlas.strokeStyle = atlas.fillStyle = '#e0ded3'
      atlas.strokeRect(u + 5, v + 5, 502, 54)
      atlas.font = 'bold 40px Arial'
      atlas.textAlign = 'center'
      atlas.fillText(address.name, u + 256, v + 46, 475)
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        positions.push(
          position.x - 1.401 * axis.x + a * 0.94 * axis.z,
          position.y - 3.85 + b * 0.135,
          position.z - 1.401 * axis.z - a * 0.94 * axis.x,
        )
        uv.push((u + 256 + a * 255) / 1024, 1 - (v + 32 - b * 31) / 1024)
      }
    })
    mounts.instanceMatrix.needsUpdate = true
    texture.needsUpdate = true
    geometry.dispose()
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  }
}
