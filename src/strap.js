import { Vector3 } from 'three'

// The strap as a chain of points between the clasp and the hidden top end. Lengths are hard limits, so it
// never stretches. It bends freely towards the viewer and only a little edgewise, like real webbing.
const N = 16 // segments
const STEPS = 8 // many small steps with a few passes each settle far better than the reverse
const PASSES = 8
const CALM = 12 // how fast the strap's own movement dies out, per second
const [GRAVITY, FORWARD] = [40, 6] // the forward push makes slack bow out in front of the card
const d = new Vector3()
const [from, to, first, last] = [0, 0, 0, 0].map(() => new Vector3())

export function createStrap(length) {
  const make = () => Array.from({ length: N + 1 }, () => new Vector3())
  return { points: make(), prev: make(), speed: make(), wide: make(), rest: length / N, started: false }
}

/**
 * Moves the strap on by dt. `start` is the sewn end, which leaves along `out` and is `side` wide. `end` is the top.
 * `boxes` are solids to stay in front of: { matrix, inverse, x, y0, y1, z, clasp }, half width x, half depth z.
 * The point next to the sewn end ignores a box marked `clasp`, because the strap starts right at its top.
 */
export function moveStrap(strap, dt, start, out, side, end, boxes) {
  const { points, wide } = strap
  if (!strap.started) {
    points.forEach((p, i) => p.lerpVectors(start, end, i / N))
    wide.forEach((w) => w.copy(side))
    strap.started = true
  }
  from.copy(points[0])
  to.copy(points[N])
  for (let i = 1; i <= STEPS; i++) {
    step(strap, dt / STEPS, first.lerpVectors(from, start, i / STEPS), out, side, last.lerpVectors(to, end, i / STEPS), boxes)
  }
}

function step({ points, prev, speed, wide, rest }, dt, start, out, side, end, boxes) {
  points.forEach((p, i) => {
    prev[i].copy(p)
    // Slow it down compared with its two ends, so it stops shivering but still moves with the card
    speed[i].lerp(d.lerpVectors(speed[0], speed[N], i / N), 1 - Math.exp(-CALM * dt))
    speed[i].y -= GRAVITY * dt
    speed[i].z += FORWARD * dt
    p.addScaledVector(speed[i], dt)
  })

  for (let pass = 0; pass < PASSES; pass++) {
    points[0].copy(start)
    points[N].copy(end)
    // The sewn end is stiff, so the strap leaves it nearly straight
    points[1].lerp(d.copy(start).addScaledVector(out, rest), 0.15)
    for (let i = 1; i < N; i++) {
      d.addVectors(points[i - 1], points[i + 1])
        .multiplyScalar(0.5)
        .sub(points[i])
      const edgewise = d.dot(wide[i])
      points[i].addScaledVector(d, 0.015).addScaledVector(wide[i], edgewise * 0.06)
    }
    for (let i = 1; i < N; i++) {
      for (const box of boxes) {
        if (i > 1 || !box.clasp) pushOut(points[i], box)
      }
    }
    for (let i = 0; i < N; i++) {
      const a = points[i]
      const b = points[i + 1]
      d.subVectors(b, a)
      d.multiplyScalar((1 - rest / (d.length() || 1)) / 2)
      a.add(d)
      b.sub(d)
    }
    // No point can be further from either end than the strap between them. This pulls it taut in one go.
    for (let i = 1; i < N; i++) {
      limit(points[i], start, i * rest)
      limit(points[i], end, (N - i) * rest)
    }
  }
  points[0].copy(start)
  points[N].copy(end)
  points.forEach((p, i) => speed[i].subVectors(p, prev[i]).divideScalar(dt).clampLength(0, 15))

  // Carry the width along the strap without ever flipping it over
  wide[0].copy(side)
  for (let i = 1; i <= N; i++) {
    d.subVectors(points[Math.min(N, i + 1)], points[i - 1]).normalize()
    wide[i]
      .copy(wide[i - 1])
      .addScaledVector(d, -wide[i - 1].dot(d))
      .normalize()
  }
}

function limit(p, centre, max) {
  const far = d.subVectors(p, centre).length()
  if (far > max) p.copy(centre).addScaledVector(d, max / far)
}

function pushOut(p, box) {
  d.copy(p).applyMatrix4(box.inverse)
  const front = box.matrix.elements[10] < 0 ? -1 : 1 // which of its sides faces the viewer
  const depth = d.z * front
  if (Math.abs(d.x) > box.x || d.y < box.y0 || d.y > box.y1 || depth > box.z || depth < -0.3) return
  d.z = box.z * front
  p.copy(d.applyMatrix4(box.matrix))
}
