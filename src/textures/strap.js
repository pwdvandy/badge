import { NoColorSpace, RepeatWrapping } from 'three'
import { canvas, seeded, toTexture } from './canvas.js'

export const STRAP_ASPECT = 4
const STRAP_CANVAS_W = 512 * STRAP_ASPECT
const WOVEN_EDGE = 44

export function drawWeave() {
  const size = 512
  const [c, g] = canvas(size, size)
  const image = g.createImageData(size, size)
  const random = seeded(5)
  const pitch = size / 24
  const threads = Array.from({ length: 24 }, () => 0.82 + 0.18 * random())
  const ridge = (p) => Math.sqrt(1 - (2 * (p % 1) - 1) ** 2)
  for (let y = 0; y < size; y++) {
    const edge = y < WOVEN_EDGE || y >= size - WOVEN_EDGE
    const gap = Math.min(Math.abs(y - WOVEN_EDGE), Math.abs(y - size + WOVEN_EDGE)) < 3
    const zigzag = Math.abs((y % 128) - 64)
    for (let x = 0; x < size; x++) {
      const p = edge ? x / 16 : (x + zigzag) / pitch
      const twist = 0.85 + 0.15 * Math.sin((y + x * 0.5) * (Math.PI / 4))
      const height = 255 * (gap ? 0.1 : 0.2 + 0.8 * ridge(p) * twist * threads[Math.floor(p) % 24] * (0.8 + 0.2 * random()))
      image.data.set([height, height, height, 255], (y * size + x) * 4)
    }
  }
  g.putImageData(image, 0, 0)
  return c
}

export function weaveRelief(weave, repeat) {
  const t = toTexture(weave)
  t.colorSpace = NoColorSpace
  t.wrapS = RepeatWrapping
  t.repeat.x = repeat
  return t
}

function webbing(weave, w, h, print) {
  const [c, g] = canvas(w, h)
  g.fillStyle = '#343434'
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

export function drawStrap(weave, logo) {
  const [c, g] = webbing(weave, STRAP_CANVAS_W, 512, (g) => {
    if (!logo) return
    const [w, h] = [340, (340 * logo.height) / logo.width]
    const rows = 6
    const place = (x, y) => {
      g.save()
      g.translate(x, y)
      g.rotate(-Math.PI / 2 - 0.44)
      g.drawImage(logo, -w / 2, -h / 2, w, h)
      g.restore()
    }
    g.save()
    g.beginPath()
    g.rect(0, WOVEN_EDGE, STRAP_CANVAS_W, 512 - 2 * WOVEN_EDGE)
    g.clip()
    for (let i = -1; i <= rows; i++) {
      const x = ((i + 0.5) * STRAP_CANVAS_W) / rows
      if (i % 2) [-20, 532].forEach((y) => place(x, y))
      else place(x, 256)
    }
    g.restore()
  })
  stitch(g, [
    [0, 74],
    [STRAP_CANVAS_W, 74],
  ])
  stitch(g, [
    [0, 438],
    [STRAP_CANVAS_W, 438],
  ])
  const t = toTexture(c)
  t.wrapS = t.wrapT = RepeatWrapping
  return t
}

export function drawFold(weave) {
  const [c, g] = webbing(weave, 512, 512)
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
