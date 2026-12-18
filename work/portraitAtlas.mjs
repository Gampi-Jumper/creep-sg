// Optional texture bake. The Web and offline builds use the checked-in UV atlas.
// Run from work/ with the original nine local sources numbered 01 through 09.
import { chromium } from 'playwright-core'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { portraitWidth, longitude, hair } from './src/skull.js'

// Left & right eyes in the source image, crown, chin, half-width, horizontal drift at temples and jaw.
const marks = [
  [262, 195, 352, 195, 34, 398, 100, -5, 1],
  [293, 211, 376, 209, 66, 387, 107, 10, -7],
  [164, 161, 225, 162, 83, 259, 60, 5, 1],
  [92, 66, 119, 67, 14, 120, 31, 5, -3],
  [457, 380, 606, 366, 34, 680, 178, -17, 2],
  [555, 406, 691, 384, 108, 655, 165, -30, 26],
  [150, 202, 249, 198, 16, 380, 107, -4, 0],
  [44, 37, 65, 36, 4, 78, 24, 0, 1],
  [37, 40, 59, 45, 5, 84, 23, 4, -5],
]
const dir = '../Zombie-Pics/'
const sources = marks.map((_, i) => {
  const file = readdirSync(dir).find((f) => f.startsWith('0' + (i + 1) + '_') && /\.(png|jpe?g)$/i.test(f))
  if (!file) throw new Error('Missing portrait number ' + (i + 1))
  return (
    'data:image/' +
    (file.endsWith('.png') ? 'png' : 'jpeg') +
    ';base64,' +
    readFileSync(dir + file).toString('base64')
  )
})
const w = 832,
  h = 576
const widths = marks.map((_, i) =>
  Array.from({ length: h }, (_, y) => portraitWidth(i, (2 * y) / (h - 1) - 1)),
)
const angles = Array.from({ length: w }, (_, x) => longitude(x / (w - 1)))
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  args: ['--disable-background-networking'],
})
try {
  const page = await browser.newPage({ offline: true })
  const data = await page.evaluate(
    async ({ sources, marks, widths, angles, hair, w, h }) => {
      const context = (width, height) => {
        const el = document.createElement('canvas')
        el.width = width
        el.height = height
        return el.getContext('2d')
      }
      const atlas = context(3 * w, 3 * h)
      let seed = 35427
      const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
      const clamp = (x) => Math.min(1, Math.max(0, x))
      const mix = (a, b, t) => a + (b - a) * clamp(t)
      const pattern = Float32Array.from({ length: 65536 }, () => rand() - 0.5)
      const noise = (x, y, k) => {
        x /= k
        y /= k
        const u = Math.floor(x),
          v = Math.floor(y)
        const f = (i, j) => pattern[((u + i) & 255) + 256 * ((v + j) & 255)]
        return mix(mix(f(0, 0), f(1, 0), x - u), mix(f(0, 1), f(1, 1), x - u), y - v)
      }
      for (let n = 0; n < sources.length; n++) {
        const img = new Image()
        img.src = sources[n]
        await img.decode()
        const sw = img.width,
          sh = img.height
        const ctx = context(sw, sh)
        ctx.drawImage(img, 0, 0)
        const src = ctx.getImageData(0, 0, sw, sh).data
        const [lx, ly, rx, ry, top, chin, wide, dx, db] = marks[n]
        const cx = (lx + rx) * 0.5,
          cy = (ly + ry) * 0.5
        const skin = context(w, h),
          map = skin.createImageData(w, h)
        const hairColor = hair[n] || 0x998276
        const base = [hairColor >> 16, (hairColor >> 8) & 255, hairColor & 255]
        for (let y = 0; y < h; y++) {
          const t = (y / (h - 1)) * 2 - 1
          for (let x = 0; x < w; x++) {
            const a = angles[x],
              front = Math.cos(a)
            const side = Math.sin(a) * widths[n][y]
            const jawInset = n === 5 ? 42 * Math.max(0, -side - 0.25) * clamp((t - 0.25) * 3.4) : 0
            const sx = cx + wide * side + Math.abs(t) * (t < 0 ? dx : db) + jawInset
            const sy = cy + t * (t < 0 ? cy - top : chin - cy) + (side * wide * (ry - ly)) / (rx - lx)
            const i = Math.max(0, Math.min(sw - 2, Math.floor(sx))),
              j = Math.max(0, Math.min(sh - 2, Math.floor(sy)))
            const xx = sx - i,
              yy = sy - j
            const lum = []
            for (let c = 0; c < 3; c++) {
              const k = 4 * (i + sw * j) + c
              lum[c] = mix(mix(src[k], src[k + 4], xx), mix(src[k + 4 * sw], src[k + 4 * sw + 4], xx), yy)
            }
            const g = 0.28 * lum[0] + 0.55 * lum[1] + 0.17 * lum[2]
            const mottling =
              noise(x, y, 29) * 0.57 +
              noise(x, y, 12) * 0.48 +
              noise(x, y, 4) * 0.31 +
              noise(x, y, 1.9) * 0.22
            // Keep features, skin contrast, glasses and natural pupils intact.
            // Oxidation is concentrated at the hairline, temples and jaw.
            const rim = clamp((Math.max(Math.abs(side), Math.abs(t) * 0.94) - 0.54) * 3.4)
            const dirt = Math.max(0, mottling - 0.115) * (0.12 + 0.88 * rim)
            const eyeDistance = Math.abs(sx - cx) / (rx - lx) - 0.5
            const eyeHeight = (sy - cy - ((sx - cx) * (ry - ly)) / (rx - lx)) / (rx - lx)
            const shadow = Math.exp(-19 * eyeDistance ** 2 - 68 * (eyeHeight - 0.145) ** 2)
            const shade = clamp(1 - 0.116 * shadow - dirt * 0.79 + 0.046 * mottling)
            const jawShadow = clamp(0.9 * front + 0.6)
            const scalp = hair[n] && (n >= 6 || t < 0.08 - 0.28 * front + noise(x, y, 13) * 0.11)
            const edge =
              clamp((front - 0.12) / 0.33) *
              clamp(Math.min(1 - Math.abs(t), 1 - Math.abs(side) * 0.96) / 0.048)
            const speck = rand() ** 12 * (2 + 10 * rim)
            for (let c = 0; c < 3; c++) {
              const pale = (g - 123) * 1.12 + 120
              let value =
                mix(lum[c], pale, 0.24 + 0.36 * rim) * [0.965, 0.99, 0.974][c] * (n === 2 ? 1.16 : 1)
              value = value * shade + [0, -10, -4][c] * dirt * 5
              const back = scalp
                ? base[c] * 0.8 + rand() * 18
                : [154, 139, 125][c] * (n === 0 && t > 0.44 ? 0.44 : 1)
              map.data[(y * w + x) * 4 + c] = mix(back, value, edge) * jawShadow + speck
            }
            map.data[(y * w + x) * 4 + 3] = 255
          }
        }
        skin.putImageData(map, 0, 0)
        // Thin branching discolouration and dried streaks follow the UVs.
        function trace(x, y, angle, len, r) {
          skin.lineWidth = r
          skin.beginPath()
          skin.moveTo(x, y)
          for (let i = 0; i < len; i++) {
            angle += (rand() - 0.5) * 0.67
            x += Math.cos(angle) * 3
            y += Math.sin(angle) * 3
            skin.lineTo(x, y)
            if (r > 1 && rand() < 0.12) trace(x, y, angle - 0.8, 7, 0.72)
          }
          skin.stroke()
        }
        for (const s of [-1, 1]) {
          skin.strokeStyle = '#38212c41'
          for (let k = 0; k < 14; k++)
            trace(
              w / 2 + s * (0.278 + rand() * 0.052) * w,
              h * (0.41 + rand() * 0.29),
              rand() * Math.PI,
              6 + rand() * 13,
              rand() * 1.38 + 0.44,
            )
          for (let k = 0; k < 13; k++) {
            const xx = w / 2 + s * (0.238 + rand() * 0.06) * w,
              yy = h * (0.55 + rand() * 0.13)
            const line = skin.createLinearGradient(xx, yy, xx, yy + 70)
            line.addColorStop(0, '#33222465')
            line.addColorStop(1, '#3f343100')
            skin.fillStyle = line
            skin.fillRect(xx, yy, 1 + rand() * 4, 42 + rand() * 42)
          }
        }
        atlas.drawImage(skin.canvas, (n % 3) * w, Math.floor(n / 3) * h)
      }
      return atlas.canvas.toDataURL('image/jpeg', 0.965).split(',')[1]
    },
    { sources, marks, widths, angles, hair, w, h },
  )
  const bytes = Buffer.from(data, 'base64')
  writeFileSync('assets/infected.jpg', bytes)
  console.log('9 UV tiles', bytes.length)
} finally {
  await browser.close()
}
