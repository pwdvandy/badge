import { EllipseCurve, ExtrudeGeometry, LatheGeometry, Shape, Vector2 } from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { JOINT_TO_HOOK_BED, RING_TO_JOINT } from '../constants.js'

function cast(shape, thickness, bevel) {
  const flat = thickness / 2 - bevel
  const g = toCreasedNormals(
    new ExtrudeGeometry(shape, {
      depth: 2 * flat,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelOffset: -bevel,
      bevelSegments: 12,
      curveSegments: 48,
    }).translate(0, 0, -flat),
    0.7,
  )
  const { position, normal } = g.attributes
  for (let i = 0; i < position.count; i++) {
    const z = position.getZ(i)
    const nz = Math.min(1, Math.max(0, (Math.abs(z) - flat) / bevel))
    const [x, y] = [normal.getX(i), normal.getY(i)]
    const k = Math.sqrt(1 - nz * nz) / (Math.hypot(x, y) || 1)
    normal.setXYZ(i, x * k, y * k, Math.sign(z) * nz)
  }
  return g
}

function turned(radius, y0, y1, rim) {
  const arc = (cy, from) => new EllipseCurve(radius - rim, cy, rim, rim, from, from + Math.PI / 2).getPoints(10)
  return new LatheGeometry([new Vector2(0, y0), ...arc(y0 + rim, -Math.PI / 2), ...arc(y1 - rim, 0), new Vector2(0, y1)], 64)
}

export function swivelGeometry() {
  return {
    boss: turned(0.064, 0.013 - RING_TO_JOINT, 0.05, 0.012),
    pin: turned(0.042, 0.04, 0.098, 0.012),
  }
}

export function claspGeometry() {
  const at = (points) => points.map(([x, y]) => new Vector2(x, y))
  const [outer, inner] = [0.139, 0.071]
  const cy = inner - JOINT_TO_HOOK_BED

  const body = new Shape()
  body.moveTo(-0.06, -0.08)
  body.lineTo(0.06, -0.08)
  body.splineThru(
    at([
      [0.068, -0.17],
      [0.09, -0.27],
      [0.122, -0.38],
      [outer, cy],
    ]),
  )
  body.absarc(0, cy, outer, 0, 0.12 - Math.PI, true)
  body.absarc(0, cy, inner, 0.3 - Math.PI, 0, false)
  body.splineThru(
    at([
      [0.064, -0.43],
      [0.04, -0.388],
      [0, -0.358],
      [-0.045, -0.338],
    ]),
  )
  body.lineTo(-0.102, -0.3)
  body.splineThru(
    at([
      [-0.086, -0.24],
      [-0.068, -0.16],
      [-0.06, -0.08],
    ]),
  )

  const gate = new Shape()
  gate.moveTo(-0.098, -0.309)
  gate.lineTo(-0.044, -0.345)
  gate.splineThru(
    at([
      [-0.064, -0.4],
      [-0.073, -0.45],
      [-0.074, -0.508],
    ]),
  )
  gate.lineTo(-0.134, -0.494)
  gate.splineThru(
    at([
      [-0.132, -0.44],
      [-0.12, -0.375],
      [-0.098, -0.309],
    ]),
  )

  const lever = new Shape()
  lever.moveTo(0.02, -0.026)
  lever.lineTo(0.148, -0.033)
  lever.absarc(0.148, 0, 0.033, -Math.PI / 2, Math.PI / 2)
  lever.lineTo(0.02, 0.026)
  lever.closePath()

  const eyelet = new LatheGeometry(
    at([
      [0.038, 0],
      [0.038, 0.005],
      [0.035, 0.01],
      [0.029, 0.012],
      [0.023, 0.01],
      [0.019, 0.004],
      [0.017, -0.004],
      [0, -0.004],
    ]).reverse(),
    48,
  ).rotateX(Math.PI / 2)

  return {
    collar: turned(0.066, -0.098, -0.013, 0.012),
    body: cast(body, 0.082, 0.029),
    gate: cast(gate, 0.066, 0.023),
    lever: cast(lever, 0.036, 0.017),
    eyelet,
  }
}
