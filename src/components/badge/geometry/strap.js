import { BufferAttribute, BufferGeometry, ExtrudeGeometry, Shape, Vector3 } from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { STRAP_ASPECT } from '../../../textures/strap.js'
import { FOLD_LENGTH, STRAP_W } from '../constants.js'

const STRAP_STEPS = 48
const centre = new Vector3()
const previousCentre = new Vector3()
const tangent = new Vector3()
const facing = new Vector3()
const halfWidth = new Vector3()

export function foldGeometry() {
  const w = STRAP_W + 0.008
  const profile = new Shape()
  profile.moveTo(-0.014, FOLD_LENGTH)
  profile.bezierCurveTo(-0.016, 0.12, -0.044, 0.08, -0.044, 0.035)
  profile.absarc(0, 0.035, 0.044, Math.PI, Math.PI * 2)
  profile.bezierCurveTo(0.044, 0.08, 0.016, 0.12, 0.014, FOLD_LENGTH)
  profile.closePath()
  const g = new ExtrudeGeometry(profile, {
    depth: w - 0.016,
    bevelSize: 0.006,
    bevelThickness: 0.008,
    bevelOffset: -0.006,
    bevelSegments: 3,
    curveSegments: 24,
  })
    .translate(0, 0, -w / 2 + 0.008)
    .rotateY(Math.PI / 2)
  const { position, uv } = g.attributes
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / w + 0.5, position.getY(i) / FOLD_LENGTH)
  return toCreasedNormals(g, 0.7)
}

export function strapGeometry() {
  const n = STRAP_STEPS + 1
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(n * 6), 3))
  g.setAttribute('normal', new BufferAttribute(new Float32Array(n * 6), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(n * 4), 2))
  const index = []
  for (let i = 0; i < STRAP_STEPS; i++) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2)
  g.setIndex(index)
  return g
}

export function writeStrapVertices(geometry, centreCurve, widthCurve) {
  const { position, normal, uv } = geometry.attributes
  let length = 0
  for (let i = 0; i <= STRAP_STEPS; i++) {
    const t = i / STRAP_STEPS
    centreCurve.getPoint(t, centre)
    centreCurve.getTangent(t, tangent)
    widthCurve.getPoint(t, halfWidth)
    halfWidth.addScaledVector(tangent, -halfWidth.dot(tangent)).normalize()
    if (i) length += centre.distanceTo(previousCentre)
    previousCentre.copy(centre)
    facing.crossVectors(halfWidth, tangent)
    halfWidth.multiplyScalar(STRAP_W / 2)
    position.setXYZ(2 * i, centre.x - halfWidth.x, centre.y - halfWidth.y, centre.z - halfWidth.z)
    position.setXYZ(2 * i + 1, centre.x + halfWidth.x, centre.y + halfWidth.y, centre.z + halfWidth.z)
    normal.setXYZ(2 * i, facing.x, facing.y, facing.z)
    normal.setXYZ(2 * i + 1, facing.x, facing.y, facing.z)
    const u = -length / (STRAP_W * STRAP_ASPECT)
    uv.setXY(2 * i, u, 0)
    uv.setXY(2 * i + 1, u, 1)
  }
  position.needsUpdate = normal.needsUpdate = uv.needsUpdate = true
}
