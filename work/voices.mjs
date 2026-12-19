// node voices.mjs <folder with zombie-1.wav … zombie-24.wav>
// Packs the CC0 recordings into assets/voices.bin, one after the other, and
// prints the start times for src/groan.js.
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const rate = 44100, gap = 2205, clips = [], table = []
let total = 0
for (let k = 1; k <= 24; k++) {
  const b = fs.readFileSync(path.join(process.argv[2], `zombie-${k}.wav`))
  let p = 12
  while (b.toString('latin1', p, p + 4) !== 'data') p += 8 + b.readUInt32LE(p + 4)
  if (b.readUInt16LE(22) !== 2 || b.readUInt32LE(24) !== rate || b.readUInt16LE(34) !== 24) throw new Error('Format ' + k)
  const n = Math.floor(b.readUInt32LE(p + 4) / 6)
  const x = Float32Array.from({ length: n }, (_, i) => (b.readIntLE(p + 8 + i * 6, 3) + b.readIntLE(p + 11 + i * 6, 3)) / 2 ** 24)
  const peak = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
  const from = x.findIndex((v) => Math.abs(v) > peak * 0.015)
  let to = n
  while (Math.abs(x[to - 1]) < peak * 0.015) to--
  const part = x.slice(Math.max(0, from - 200), to)
  // Same loudness for all, short fades against clicks.
  const rms = Math.sqrt(part.reduce((s, v) => s + v * v, 0) / part.length)
  const gain = Math.min(0.15 / rms, 0.98 / peak)
  for (let i = 0; i < part.length; i++) part[i] *= gain * Math.min(1, i / 180, (part.length - i) / 1600)
  table.push([+(total / rate).toFixed(3), +(part.length / rate).toFixed(3)])
  clips.push([total, part])
  total += part.length + gap
}
const wav = Buffer.alloc(44 + total * 2)
wav.write('RIFF')
wav.writeUInt32LE(36 + total * 2, 4)
wav.write('WAVEfmt ', 8)
wav.writeUInt32LE(16, 16)
wav.writeUInt16LE(1, 20)
wav.writeUInt16LE(1, 22)
wav.writeUInt32LE(rate, 24)
wav.writeUInt32LE(rate * 2, 28)
wav.writeUInt16LE(2, 32)
wav.writeUInt16LE(16, 34)
wav.write('data', 36)
wav.writeUInt32LE(total * 2, 40)
for (const [at, part] of clips) part.forEach((v, i) => wav.writeInt16LE(Math.round(v * 32767), 44 + (at + i) * 2))
fs.writeFileSync('assets/voices.bin', zlib.deflateSync(wav, { level: 9 }))
console.log(JSON.stringify(table))
