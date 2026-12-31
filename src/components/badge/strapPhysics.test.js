import assert from 'node:assert'
import { test } from 'vite-plus/test'
import { Matrix4, Vector3 } from 'three'
import { createStrap, moveStrap } from './strapPhysics.js'

const SLACK_HEIGHT = 1.5
const LIFT_PER_FRAME = 0.05
const PULL_TAUT_FRAME = 300

function sewnEndHeight(frame) {
  if (frame < PULL_TAUT_FRAME) return Math.min(SLACK_HEIGHT, frame * LIFT_PER_FRAME)
  return Math.max(0, SLACK_HEIGHT - (frame - PULL_TAUT_FRAME) * LIFT_PER_FRAME)
}

test('strap keeps its length, stays out of the card and hangs straight', () => {
  const strap = createStrap(1.87)
  const box = { matrix: new Matrix4(), inverse: new Matrix4(), x: 1, y0: -2, y1: -0.1, z: 0.05 }
  const [out, side, end] = [new Vector3(0, 1, 0), new Vector3(1, 0, 0), new Vector3(0, 1.87, 0)]
  const length = () => strap.points.reduce((sum, p, i) => sum + (i ? p.distanceTo(strap.points[i - 1]) : 0), 0)

  for (let i = 0; i < 400; i++) {
    const start = new Vector3(0, sewnEndHeight(i), 0)
    box.matrix.makeTranslation(0, start.y, 0)
    box.inverse.copy(box.matrix).invert()
    moveStrap(strap, 1 / 60, start, out, side, end, [box])
    assert(Math.abs(length() - 1.87) < 0.1, `length ${length()} at frame ${i}`)
    strap.points.slice(1, -1).forEach((p) => {
      const y = p.y - start.y
      assert(!(Math.abs(p.x) < 1 && y > -2 && y < -0.15 && Math.abs(p.z) < 0.03), `inside the card at frame ${i}`)
    })
  }
  assert(
    strap.points.every((p) => Math.abs(p.z) < 0.08),
    'hangs straight when taut',
  )
})
