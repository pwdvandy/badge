import { profile } from '../content/profile.js'
import { QR_PATH, QR_SIZE } from '../content/qr.js'
import { BLACK, canvas, DIM, toTexture, WHITE } from './canvas.js'
import { CANVAS_H, ICON_R, ICON_Y, iconX, MARGIN, socials, CANVAS_W } from './cardLayout.js'
import { icons } from './icons.js'
import { loadLogoAndFonts } from './logo.js'
import { fitFont, mono, wrapMonoText } from './text.js'

const SHAPES = [
  [['half', 3], null, null, ['quarter', 2], null],
  [null, ['dot', 0], ['bars', 0], null, ['half', 0]],
]

function drawShapes(g, top, size) {
  SHAPES.forEach((row, ry) =>
    row.forEach((shape, rx) => {
      if (!shape) return
      const [kind, turns] = shape
      const h = size / 2
      g.save()
      g.translate(rx * size + h, top + ry * size + h)
      g.rotate((turns * Math.PI) / 2)
      g.fillStyle = WHITE
      g.beginPath()
      if (kind === 'quarter') {
        g.moveTo(-h, -h)
        g.arc(-h, -h, size, 0, Math.PI / 2)
      }
      if (kind === 'half') g.arc(-h, 0, h, -Math.PI / 2, Math.PI / 2)
      if (kind === 'dot') g.arc(0, 0, h * 0.6, 0, Math.PI * 2)
      if (kind === 'bars') for (let i = 0; i < 4; i++) g.rect(-h, -h + (i * size) / 4, size, size / 8)
      g.fill()
      g.restore()
    }),
  )
}

export function drawFront(logo) {
  const [c, g] = canvas(CANVAS_W, CANVAS_H)
  g.fillStyle = BLACK
  g.fillRect(0, 0, CANVAS_W, CANVAS_H)

  g.fillStyle = DIM
  g.font = mono(50)
  wrapMonoText(g, profile.role.toUpperCase(), MARGIN, 136, 460, 62, 2)
  g.textAlign = 'right'
  wrapMonoText(g, profile.location.toUpperCase(), CANVAS_W - MARGIN, 136, 460, 62, 2)
  g.textAlign = 'left'

  g.fillStyle = WHITE
  const [first, ...rest] = profile.name.split(' ')
  const lines = [first, rest.join(' ')].filter(Boolean)
  const size = fitFont(g, lines, 226, 40, CANVAS_W - 2 * MARGIN)
  g.letterSpacing = `${-size * 0.03}px`
  lines.forEach((l, i) => g.fillText(l, MARGIN - size * 0.03, 455 + i * 205))
  g.letterSpacing = '0px'

  drawShapes(g, 735, CANVAS_W / SHAPES[0].length)

  g.fillStyle = DIM
  g.font = mono(56)
  wrapMonoText(g, profile.about, MARGIN, 1405, CANVAS_W - 2 * MARGIN, 76, 4, profile.highlights, mono(56, 700))

  if (logo) {
    const s = Math.min((2 * ICON_R) / logo.height, 185 / logo.width)
    g.drawImage(logo, MARGIN, ICON_Y - (logo.height * s) / 2, logo.width * s, logo.height * s)
  }

  socials.forEach((s, i) => {
    const icon = icons[s.icon]
    g.fillStyle = '#2a2a2a'
    g.beginPath()
    g.arc(iconX(i), ICON_Y, ICON_R, 0, Math.PI * 2)
    g.fill()
    g.save()
    g.translate(iconX(i) - 42, ICON_Y - 42)
    g.scale(3.5, 3.5)
    g.fillStyle = g.strokeStyle = WHITE
    g.lineWidth = 2
    g.lineCap = 'round'
    const path = new Path2D(icon.d)
    if (icon.stroke) g.stroke(path)
    else g.fill(path)
    g.restore()
  })
  return toTexture(c)
}

const QR_LOGO_GAP = { w: 11, h: 9 }

export function drawBack(logo) {
  const [c, g] = canvas(CANVAS_W, CANVAS_H)
  g.fillStyle = BLACK
  g.fillRect(0, 0, CANVAS_W, CANVAS_H)
  const unit = 28
  g.translate((CANVAS_W - QR_SIZE * unit) / 2, (CANVAS_H - QR_SIZE * unit) / 2)
  g.scale(unit, unit)
  g.fillStyle = WHITE
  g.fill(new Path2D(QR_PATH))
  if (logo) {
    g.translate(QR_SIZE / 2, QR_SIZE / 2)
    g.fillStyle = BLACK
    g.fillRect(-QR_LOGO_GAP.w / 2, -QR_LOGO_GAP.h / 2, QR_LOGO_GAP.w, QR_LOGO_GAP.h)
    const [w, h] = [9, (9 * logo.height) / logo.width]
    g.drawImage(logo, -w / 2, -h / 2, w, h)
  }
  return toTexture(c)
}

export const drawFlat = async () => drawFront(await loadLogoAndFonts()).image
