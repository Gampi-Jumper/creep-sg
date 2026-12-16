import * as T from 'three'
export const up = new T.Vector3(0, 1, 0)
export const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const clamp = T.MathUtils.clamp
export const mix = T.MathUtils.lerp
export const TAU = Math.PI * 2
export const angleDelta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
export const forward = (a) => vec(Math.sin(a), 0, -Math.cos(a))
export const heading = (p, q) => Math.atan2(q.x - p.x, p.z - q.z)
export function rng(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export function canvas(w, h = w) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  return el.getContext('2d')
}
export function asTexture(c) {
  const map = new T.CanvasTexture(c.canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 12
  return map
}
export async function readBinary(name) {
  const source = window.pack[name]
  let stream
  if (source.startsWith('./')) {
    const response = await fetch(source)
    if (!response.ok) throw new Error(source + ' HTTP ' + response.status)
    stream = response.body
  } else {
    const input = atob(source)
    const bytes = new Uint8Array(input.length)
    for (let i = 0; i < bytes.length; i++) bytes[i] = input.charCodeAt(i)
    stream = new Blob([bytes]).stream()
  }
  const fluid = stream.pipeThrough(new DecompressionStream('deflate'))
  return new Response(fluid).arrayBuffer()
}
export async function photo(name, repeat = false, raw = false) {
  const mime = ['facades', 'doors'].includes(name) ? 'png' : 'jpeg'
  const t = await new T.TextureLoader().loadAsync(window.pack[name].startsWith('./') ? window.pack[name] : 'data:image/' + mime + ';base64,' + window.pack[name])
  if (!raw) t.colorSpace = T.SRGBColorSpace
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 12
  t.flipY = false
  return t
}
export function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat)
  parent.add(m)
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  return m
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
export function box(parent, mat, x, y, z, w, h, d) {
  return mesh(parent, new T.BoxGeometry(w, h, d), mat, x, y, z)
}
export function tube(parent, mat, a, b, rA, rB = rA, sides = 10) {
  const delta = b.clone().sub(a)
  const m = mesh(parent, new T.CylinderGeometry(rB, rA, delta.length(), sides), mat)
  m.position.lerpVectors(a, b, 0.5)
  m.quaternion.setFromUnitVectors(up, delta.normalize())
  return m
}
export function ball(parent, mat, x, y, z, w, h = w, d = w) {
  const m = mesh(parent, new T.SphereGeometry(1, 16, 12), mat, x, y, z)
  m.scale.set(w, h, d)
  return m
}
export const matte = (color, props = {}) => new T.MeshLambertMaterial({ color, ...props })
