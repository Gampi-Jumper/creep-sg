import { asTexture, canvas } from './utils.js'

// The building plan of the capsules on the screen of the Aula. It grows foil by foil.
export function cases() {
  const w = 1666, h = 952, c = canvas(w, h)
  const texture = asTexture(c)
  let shown = -1
  const ink = '#12384f', red = '#a3271d'
  const write = (text, x, y, size, color = ink, align = 'center', font = 'barlow, Arial, sans-serif', style = '600') => {
    c.fillStyle = color
    c.textAlign = align
    c.font = `${style} ${size}px ${font}`
    c.fillText(text, x, y)
  }
  const line = (points, width = 3, color = ink) => {
    c.strokeStyle = color
    c.lineWidth = width
    c.beginPath()
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
    c.stroke()
  }
  // One capsule seen from above, with somebody in it.
  function capsule(x, number, remark, crossed) {
    const y = 330
    c.strokeStyle = ink
    c.fillStyle = '#12384f18'
    for (const [r, t, width] of [[104, 190, 7], [84, 168, 3]]) {
      c.lineWidth = width
      c.beginPath()
      c.ellipse(x, y, r, t, 0, 0, 7)
      c.fill()
      c.stroke()
    }
    c.lineWidth = 4
    c.beginPath()
    c.arc(x, y - 92, 27, 0, 7)
    c.moveTo(x, y - 65)
    c.lineTo(x, y + 45)
    c.moveTo(x - 46, y + 8)
    c.lineTo(x, y - 40)
    c.lineTo(x + 46, y + 8)
    c.moveTo(x - 26, y + 128)
    c.lineTo(x, y + 45)
    c.lineTo(x + 26, y + 128)
    c.stroke()
    line([[x - 150, y - 190], [x - 150, y + 190]], 2)
    for (const s of [-1, 1]) line([[x - 162, y + s * 190], [x - 138, y + s * 190]], 2)
    c.save()
    c.translate(x - 160, y)
    c.rotate(-Math.PI / 2)
    write('2180 mm', 0, 0, 24)
    c.restore()
    write('SG/0' + number, x, y + 250, 62, ink)
    write(remark, x, y + 292, 29, crossed ? red : ink)
    if (crossed) {
      line([[x - 92, y - 158], [x + 92, y + 158]], 10, red)
      line([[x + 92, y - 158], [x - 92, y + 158]], 10, red)
    }
  }
  function draw(parts) {
    c.fillStyle = parts ? '#cfdcd6' : '#6d7a7b'
    c.fillRect(0, 0, w, h)
    const third = w / 3
    if (!parts) {
      write('Folie fehlt', w / 2, 330, 92, '#2c3a3d')
      write('Bitte 1, 2 und 3 auflegen', w / 2, 395, 40, '#2c3a3d')
      return
    }
    for (let i = parts; i < 3; i++) {
      c.fillStyle = '#7f8c8b'
      c.fillRect(i * third, 0, third, h)
      write('Folie ' + (i + 1) + ' fehlt', (i + 0.5) * third, 340, 50, '#2c3a3d')
    }
    c.save()
    c.beginPath()
    c.rect(0, 0, parts * third, h)
    c.clip()
    write('Abschlussarbeit: Schlafkapsel für drei Personen', 60, 78, 50, ink, 'left')
    write('Note 5,5', w - 60, 78, 50, red, 'right')
    line([[60, 100], [w - 60, 100]], 4)
    capsule(third * 0.55, 1, 'gesund', false)
    capsule(third * 1.5, 2, 'fährt Tram', true)
    capsule(third * 2.45, 3, 'spricht nicht, funkt', false)
    write('GBS · Abendkurs Kapselbau', 60, 680, 34, ink, 'left')
    write('Gezeichnet: SG/01', third * 2.02, 680, 32, ink, 'left')
    write('12.11.', w - 46, 622, 42, red, 'right')
    // The signature of the player. The name stays a scribble.
    c.strokeStyle = '#1b2f8f'
    c.lineWidth = 5
    c.beginPath()
    c.moveTo(third * 2.53, 676)
    c.bezierCurveTo(third * 2.57, 620, third * 2.61, 720, third * 2.65, 662)
    c.bezierCurveTo(third * 2.68, 630, third * 2.71, 712, third * 2.76, 672)
    c.bezierCurveTo(third * 2.8, 646, third * 2.82, 700, third * 2.92, 654)
    c.stroke()
    c.restore()
    for (let i = 1; i < parts; i++) line([[i * third, 0], [i * third, h]], 2, '#8fa39d')
    // Fingerprints and coffee on the glass
    c.strokeStyle = '#6b4a2430'
    c.lineWidth = 11
    c.beginPath()
    c.arc(third * 0.98, 560, 74, 0.4, 5.6)
    c.stroke()
  }
  return {
    texture,
    show(parts) {
      if (parts === shown) return
      shown = parts
      draw(parts)
      texture.needsUpdate = true
    },
  }
}
