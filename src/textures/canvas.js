import { CanvasTexture, SRGBColorSpace } from 'three'

export const WHITE = '#ffffff'
export const DIM = '#c4c4c4'
export const BLACK = '#161616'

export function canvas(w, h) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h })
  return [c, c.getContext('2d')]
}

export const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647

export function toTexture(c) {
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 16
  return t
}
