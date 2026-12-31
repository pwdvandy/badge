import { EquirectangularReflectionMapping, NoColorSpace, RepeatWrapping } from 'three'
import { canvas, seeded, toTexture } from './canvas.js'

// The viewer is at 0.75 across, the wall behind the card at 0.25, right at 0.5 and left at 0 or 1.
export function drawStudio() {
  const [w, h] = [1024, 512]
  const [c, g] = canvas(w, h)
  const fill = (x, y, stops) => {
    const grad = g.createLinearGradient(0, 0, x, y)
    stops.forEach(([p, color]) => grad.addColorStop(p, color))
    g.fillStyle = grad
    g.fillRect(0, 0, w, h)
  }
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

export function drawWear() {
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

export function drawSides() {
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
