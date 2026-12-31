import { CanvasTexture, EquirectangularReflectionMapping, NoColorSpace, RepeatWrapping, SRGBColorSpace } from 'three'
import { profile } from './profile.js'
import { QR_PATH, QR_SIZE } from './qr.js'

const WHITE = '#ffffff'
const DIM = '#c4c4c4' // small print
export const BLACK = '#161616' // not quite black, so the light has something to fall on
// Canvas size in pixels
const W = 1400
const H = 2000
const M = 90 // margin
// Card size in scene units
export const CARD_W = 1.92
export const CARD_H = (CARD_W * H) / W
// Wide and heavy for names, monospaced for the small print
const display = (size) => `800 expanded ${size}px "Archivo Variable", system-ui, sans-serif`
const mono = (size, weight = 500) => `${weight} ${size}px "Geist Mono Variable", ui-monospace, monospace`

// 24x24 icon paths
export const icons = {
  github: {
    d: 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12',
  },
  linkedin: {
    d: 'M5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zM3.555 20.452h3.564V9H3.555zM20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455z',
  },
  email: { stroke: true, d: 'M4 4.5h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2zM2.5 7l9.5 6.5L21.5 7' },
  x: { d: 'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z' },
}

const ICON_Y = 1800
const ICON_R = 92
const ICON_STEP = 236
const socials = profile.socials.filter((s) => icons[s.icon]).slice(0, 4)
// Right-aligned, the logo has the left corner
const iconX = (i) => W - M - ICON_R - (socials.length - 1 - i) * ICON_STEP

/** Social links with their place on the card, for the flat HTML version. */
export const links = socials.map((s, i) => ({
  ...s,
  style: { left: `${(iconX(i) / W) * 100}%`, top: `${(ICON_Y / H) * 100}%`, width: `${(ICON_STEP / W) * 100}%` },
}))

/** Radius of the circle behind a social icon, in card-local units. */
export const ICON_SIZE = (ICON_R / W) * CARD_W

/** Social link under a point in card-local units, with the centre of its circle, or undefined. */
export function socialAt(x, y) {
  const px = (x / CARD_W + 0.5) * W
  const py = (0.5 - y / CARD_H) * H
  // Hit area is wider than the drawn circle so it stays tappable on phones.
  const i = socials.findIndex((_, n) => Math.hypot(px - iconX(n), py - ICON_Y) < ICON_STEP / 2)
  return socials[i] && { ...socials[i], x: (iconX(i) / W - 0.5) * CARD_W, y: (0.5 - ICON_Y / H) * CARD_H }
}

function canvas(w, h) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h })
  return [c, c.getContext('2d')]
}

// The same numbers on every load, so the random details never change.
const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647

function toTexture(c) {
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 16
  return t
}

// Shrinks the display font until every line fits, and returns the size it settled on.
function fitFont(g, lines, size, minSize, maxW) {
  do g.font = display(size)
  while (Math.max(...lines.map((l) => g.measureText(l).width)) > maxW && (size -= 4) > minSize)
  return size
}

function wrapText(g, text, x, y, maxW, lineH, maxLines, highlights = [], highlightFont = g.font) {
  // Non-breaking spaces keep each highlighted phrase on one line
  const phrases = highlights.map((p) => p.replaceAll(' ', '\u00a0'))
  highlights.forEach((p, i) => {
    text = text.replaceAll(p, phrases[i])
  })
  const lines = ['']
  for (const word of text.split(/ +/)) {
    const next = `${lines.at(-1)} ${word}`.trim()
    if (g.measureText(next).width <= maxW) lines[lines.length - 1] = next
    else lines.push(word)
  }
  if (lines.length > maxLines) lines[maxLines - 1] += '…'
  lines.slice(0, maxLines).forEach((l, i) => {
    const lineY = y + i * lineH
    let plain = l
    for (const phrase of phrases) {
      const at = l.indexOf(phrase)
      if (at < 0) continue
      const phraseX = x + g.measureText(l.slice(0, at)).width
      g.save()
      g.font = highlightFont
      g.fillStyle = WHITE
      g.fillText(phrase, phraseX, lineY)
      g.restore()
      // Blank it out of the plain text. The font is monospaced, so nothing shifts.
      plain = plain.replace(phrase, ' '.repeat(phrase.length))
    }
    g.fillText(plain, x, lineY)
  })
}

// A few shapes scattered over a grid across the card: [shape, quarter turns]. Most tiles stay empty.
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

function drawFront(logo) {
  const [c, g] = canvas(W, H)
  g.fillStyle = BLACK
  g.fillRect(0, 0, W, H)

  // Small labels either side of the hole
  g.fillStyle = DIM
  g.font = mono(50)
  wrapText(g, profile.role.toUpperCase(), M, 136, 460, 62, 2)
  g.textAlign = 'right'
  wrapText(g, profile.location.toUpperCase(), W - M, 136, 460, 62, 2)
  g.textAlign = 'left'

  // Name as the headline, one word per line
  g.fillStyle = WHITE
  const [first, ...rest] = profile.name.split(' ')
  const lines = [first, rest.join(' ')].filter(Boolean)
  const size = fitFont(g, lines, 226, 40, W - 2 * M)
  g.letterSpacing = `${-size * 0.03}px`
  lines.forEach((l, i) => g.fillText(l, M - size * 0.03, 455 + i * 205))
  g.letterSpacing = '0px'

  drawShapes(g, 735, W / SHAPES[0].length)

  g.fillStyle = DIM
  g.font = mono(56)
  wrapText(g, profile.about, M, 1405, W - 2 * M, 76, 4, profile.highlights, mono(56, 700))

  if (logo) {
    const s = Math.min((2 * ICON_R) / logo.height, 185 / logo.width)
    g.drawImage(logo, M, ICON_Y - (logo.height * s) / 2, logo.width * s, logo.height * s)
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

function drawBack(logo) {
  const [c, g] = canvas(W, H)
  g.fillStyle = BLACK
  g.fillRect(0, 0, W, H)
  // White on the card itself. Phone cameras read light codes on dark, but some older scanner apps don't.
  const unit = 28 // whole pixels, so no seams show between the squares
  g.translate((W - QR_SIZE * unit) / 2, (H - QR_SIZE * unit) / 2)
  g.scale(unit, unit)
  g.fillStyle = WHITE
  g.fill(new Path2D(QR_PATH))
  if (logo) {
    g.translate(QR_SIZE / 2, QR_SIZE / 2)
    // Clear a space for the logo. Much bigger and the code stops scanning.
    g.fillStyle = BLACK
    g.fillRect(-5.5, -4.5, 11, 9)
    const [w, h] = [9, (9 * logo.height) / logo.width]
    g.drawImage(logo, -w / 2, -h / 2, w, h)
  }
  return toTexture(c)
}

// Height of the woven threads, from dark gaps to light ridges: herringbone between two ribbed edges.
// Used twice, as shading in the strap's colours and as relief for the light to catch.
function drawWeave() {
  const size = 512
  const [c, g] = canvas(size, size)
  const image = g.createImageData(size, size)
  const random = seeded(5)
  const pitch = size / 24 // one thread
  const threads = Array.from({ length: 24 }, () => 0.82 + 0.18 * random()) // no two are equally bright
  const ridge = (p) => Math.sqrt(1 - (2 * (p % 1) - 1) ** 2)
  for (let y = 0; y < size; y++) {
    const edge = y < 44 || y >= size - 44
    const gap = Math.min(Math.abs(y - 44), Math.abs(y - size + 44)) < 3
    const zigzag = Math.abs((y % 128) - 64)
    for (let x = 0; x < size; x++) {
      const p = edge ? x / 16 : (x + zigzag) / pitch
      const twist = 0.85 + 0.15 * Math.sin((y + x * 0.5) * (Math.PI / 4)) // the strands a thread is spun from
      const height = 255 * (gap ? 0.1 : 0.2 + 0.8 * ridge(p) * twist * threads[Math.floor(p) % 24] * (0.8 + 0.2 * random()))
      image.data.set([height, height, height, 255], (y * size + x) * 4)
    }
  }
  g.putImageData(image, 0, 0)
  return c
}
let weave // made in makeTextures, because it is slow and the flat card doesn't need it

function weaveRelief(repeat) {
  const t = toTexture(weave)
  t.colorSpace = NoColorSpace
  t.wrapS = RepeatWrapping
  t.repeat.x = repeat
  return t
}

// Black webbing. The threads shade the print too, so it looks dyed into them.
function webbing(w, h, print) {
  const [c, g] = canvas(w, h)
  g.fillStyle = '#343434' // lighter than the card, because the gaps between the threads darken it
  g.fillRect(0, 0, w, h)
  print?.(g)
  g.globalCompositeOperation = 'multiply'
  g.fillStyle = g.createPattern(weave, 'repeat')
  g.fillRect(0, 0, w, h)
  g.globalCompositeOperation = 'source-over'
  return [c, g]
}

function stitch(g, points) {
  g.lineWidth = 9
  g.lineCap = 'round'
  g.setLineDash([22, 18])
  for (const [color, d] of [
    ['rgb(0 0 0 / 0.5)', 4],
    ['#4a4a4a', 0],
  ]) {
    g.strokeStyle = color
    g.beginPath()
    points.forEach(([x, y], i) => (i ? g.lineTo(x + d, y + d) : g.moveTo(x + d, y + d)))
    g.stroke()
  }
  g.setLineDash([])
}

function drawStrap(logo) {
  const [c, g] = webbing(2048, 512, (g) => {
    if (!logo) return
    // All-over print: tilted logos in staggered rows, cut off where the woven edges begin
    const [w, h] = [340, (340 * logo.height) / logo.width]
    const rows = 6 // even, so the stagger still lines up where the texture repeats
    const place = (x, y) => {
      g.save()
      g.translate(x, y)
      g.rotate(-Math.PI / 2 - 0.44) // a quarter turn to stand upright on the hanging strap, then the tilt
      g.drawImage(logo, -w / 2, -h / 2, w, h)
      g.restore()
    }
    g.save()
    g.beginPath()
    g.rect(0, 44, 2048, 424)
    g.clip()
    // One extra row at each end, for logos that cross the texture's seam
    for (let i = -1; i <= rows; i++) {
      const x = ((i + 0.5) * 2048) / rows
      if (i % 2) [-20, 532].forEach((y) => place(x, y))
      else place(x, 256)
    }
    g.restore()
  })
  stitch(g, [
    [0, 74],
    [2048, 74],
  ])
  stitch(g, [
    [0, 438],
    [2048, 438],
  ])
  const t = toTexture(c)
  t.wrapS = t.wrapT = RepeatWrapping
  return t
}

// Folded strap end, sewn with a box and a cross
function drawFold() {
  const [c, g] = webbing(512, 512)
  stitch(g, [
    [90, 90],
    [422, 90],
    [422, 422],
    [90, 422],
    [90, 90],
  ])
  stitch(g, [
    [90, 90],
    [422, 422],
  ])
  stitch(g, [
    [422, 90],
    [90, 422],
  ])
  return toTexture(c)
}

// The room the metal reflects, as a 360 degree panorama: a dark studio with one tall softbox.
// The softbox is on the left, where the scene's spotlight is. The right only gets a dim fill, and the wall behind is
// dark, because a bright one outlines every part.
// The viewer is at 0.75 across, the wall behind the card at 0.25, right at 0.5 and left at 0 or 1.
function drawStudio() {
  const [w, h] = [1024, 512]
  const [c, g] = canvas(w, h)
  const fill = (x, y, stops) => {
    const grad = g.createLinearGradient(0, 0, x, y)
    stops.forEach(([p, color]) => grad.addColorStop(p, color))
    g.fillStyle = grad
    g.fillRect(0, 0, w, h)
  }
  // Around the room. Both ends are the same, so the seam doesn't show.
  fill(w, 0, [
    [0, '#8a8a8a'],
    [0.08, '#3a3a3a'],
    [0.17, '#1c1c1c'],
    [0.33, '#1c1c1c'],
    [0.42, '#3a3a3a'],
    [0.5, '#7c7c7c'],
    [0.58, '#7c7c7c'],
    [0.66, '#4a4a4a'],
    [0.7, '#222222'],
    [0.75, '#161616'],
    [0.8, '#3c3c3c'],
    [0.85, '#ffffff'],
    [0.93, '#ffffff'],
    [1, '#8a8a8a'],
  ])
  // Bright ceiling, a horizon and a dark floor that lifts again right below
  fill(0, h, [
    [0, 'rgb(255 255 255 / 0.95)'],
    [0.2, 'rgb(255 255 255 / 0.5)'],
    [0.38, 'rgb(255 255 255 / 0)'],
    [0.52, 'rgb(13 13 13 / 0.05)'],
    [0.6, 'rgb(13 13 13 / 0.55)'],
    [0.8, 'rgb(13 13 13 / 0.45)'],
    [1, 'rgb(155 155 155 / 0.6)'],
  ])
  const t = toTexture(c)
  t.mapping = EquirectangularReflectionMapping
  return t
}

// Handling marks: cloudy patches and hairlines that change how sharply the metal reflects.
function drawWear() {
  const [c, g] = canvas(512, 512)
  g.fillStyle = 'rgb(0 140 0)' // only green is read as roughness
  g.fillRect(0, 0, 512, 512)
  const random = seeded(7)
  for (let i = 0; i < 90; i++) {
    const [x, y, r] = [random() * 512, random() * 512, 20 + random() * 70]
    const cloud = g.createRadialGradient(x, y, 0, x, y, r)
    const green = random() < 0.5 ? 255 : 70
    cloud.addColorStop(0, `rgb(0 ${green} 0 / 0.22)`)
    cloud.addColorStop(1, `rgb(0 ${green} 0 / 0)`)
    g.fillStyle = cloud
    g.fillRect(0, 0, 512, 512)
  }
  for (let i = 0; i < 260; i++) {
    const [x, y, a, l] = [random() * 512, random() * 512, random() * Math.PI, 15 + random() * 60]
    g.strokeStyle = `rgb(0 255 0 / ${0.06 + random() * 0.16})`
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l)
    g.stroke()
  }
  const t = toTexture(c)
  t.colorSpace = NoColorSpace
  t.wrapS = t.wrapT = RepeatWrapping
  t.repeat.set(3, 3)
  return t
}

// Soft light and dark sides for a round part. Goes once around it, starting at the front.
function drawSides() {
  const [c, g] = canvas(1024, 4)
  const wrap = g.createLinearGradient(0, 0, 1024, 0)
  ;[
    [0, 255],
    [0.1, 235],
    [0.17, 200],
    [0.25, 178],
    [0.33, 200],
    [0.4, 240],
    [0.5, 255],
    [0.6, 235],
    [0.67, 200],
    [0.75, 178],
    [0.83, 200],
    [0.9, 240],
    [1, 255],
  ].forEach(([p, v]) => wrap.addColorStop(p, `rgb(${v} ${v} ${v})`))
  g.fillStyle = wrap
  g.fillRect(0, 0, 1024, 4)
  return toTexture(c)
}

function loadImage(src) {
  const img = new Image()
  img.src = src
  return img.decode().then(
    () => img,
    () => null,
  )
}

// Waits for the fonts too, so the drawings can use them.
async function loadLogo() {
  const text = Object.values(profile)
    .filter((v) => typeof v === 'string')
    .join('')
  const sample = text + text.toUpperCase()
  const [logo] = await Promise.all([loadImage('/logo.svg'), document.fonts.load(display(100), sample).catch(() => {}), document.fonts.load(mono(100), sample).catch(() => {})])
  return logo
}

/** Canvas with the card's front, for the flat version. */
export const drawFlat = async () => drawFront(await loadLogo()).image

/** Calls onStep with the share that is done, and lets the page redraw in between. */
export async function makeTextures(onStep) {
  const logo = await loadLogo()
  weave = drawWeave()
  const steps = Object.entries({
    front: () => drawFront(logo),
    back: () => drawBack(logo),
    strap: () => drawStrap(logo),
    fold: drawFold,
    strapRelief: () => weaveRelief(4), // the strap's picture is four times as long as wide
    foldRelief: () => weaveRelief(1),
    studio: drawStudio,
    wear: drawWear,
    sides: drawSides,
  })
  const textures = {}
  for (const [i, [name, make]] of steps.entries()) {
    textures[name] = make()
    onStep((i + 1) / steps.length)
    await new Promise((r) => setTimeout(r))
  }
  return textures
}
