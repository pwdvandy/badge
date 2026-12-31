import { ExtrudeGeometry, Path, Shape, ShapeGeometry } from 'three'
import { CARD_H, CARD_W } from '../../../textures/cardLayout.js'
import { DEPTH, HOLE_R, HOLE_Y } from '../constants.js'

const BEVEL = 0.008

function roundedRect(w, h, r) {
  const target = new Shape()
  const x = -w / 2
  const y = -h / 2
  target.moveTo(x + r, y)
  target.lineTo(x + w - r, y)
  target.absarc(x + w - r, y + r, r, -Math.PI / 2, 0)
  target.lineTo(x + w, y + h - r)
  target.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2)
  target.lineTo(x + r, y + h)
  target.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI)
  target.lineTo(x, y + r)
  target.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5)
  return target
}

function cardShape(inset = 0) {
  const shape = roundedRect(CARD_W - 2 * inset, CARD_H - 2 * inset, 0.1 - inset)
  shape.holes.push(new Path().absarc(0, HOLE_Y, HOLE_R + inset, 0, Math.PI * 2))
  return shape
}

function slab(shape, thickness, bevel = BEVEL) {
  const depth = thickness - 2 * bevel
  return new ExtrudeGeometry(shape, {
    depth,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelOffset: -bevel,
    bevelSegments: 5,
    curveSegments: 24,
  }).translate(0, 0, -depth / 2)
}

export function cardGeometry() {
  const face = new ShapeGeometry(cardShape(BEVEL), 24)
  const { position, uv } = face.attributes
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, position.getX(i) / CARD_W + 0.5, position.getY(i) / CARD_H + 0.5)
  }
  return {
    face,
    layer: slab(cardShape(), DEPTH * 0.36),
    core: slab(cardShape(0.006), DEPTH * 0.3, 0.002),
  }
}
