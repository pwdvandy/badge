import { CatmullRomCurve3, EllipseCurve, TubeGeometry, Vector3 } from 'three'
import { RING_BAR_HEIGHT, STRAP_W } from '../constants.js'

export function ringGeometry() {
  const [rx, corner] = [STRAP_W / 2 + 0.055, 0.05]
  const arc = (cx, cy, ax, ay, from, to, n) => new EllipseCurve(cx, cy, ax, ay, from, to).getPoints(n)
  const points = [
    ...arc(0, 0.17, rx, 0.17, Math.PI, Math.PI * 2, 24),
    ...arc(rx - corner, RING_BAR_HEIGHT - corner, corner, corner, 0, Math.PI / 2, 6),
    ...arc(corner - rx, RING_BAR_HEIGHT - corner, corner, corner, Math.PI / 2, Math.PI, 6),
  ].map((p) => new Vector3(p.x, p.y, 0))
  const curve = new CatmullRomCurve3(points, true)
  const [along, around] = [200, 24]
  const g = new TubeGeometry(curve, along, 0.024, around, true)
  const { position } = g.attributes
  const v = new Vector3()
  for (let i = 0; i <= along; i++) {
    const c = curve.getPointAt((i % along) / along)
    const t = c.y < 0.1 ? Math.max(0, 1 - Math.abs(c.x) / 0.13) : 0
    for (let j = 0; j <= around; j++) {
      const k = i * (around + 1) + j
      v.fromBufferAttribute(position, k)
        .sub(c)
        .multiplyScalar(1 + 0.7 * t * t)
        .add(c)
      position.setXYZ(k, v.x, v.y, v.z)
    }
  }
  return g
}
