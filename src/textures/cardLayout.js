import { profile } from '../content/profile.js'
import { icons } from './icons.js'

export const CANVAS_W = 1400
export const CANVAS_H = 2000
export const MARGIN = 90
export const CARD_W = 1.92
export const CARD_H = (CARD_W * CANVAS_H) / CANVAS_W

export const ICON_Y = 1800
export const ICON_R = 92
const ICON_STEP = 236
const HIT_RADIUS = ICON_STEP / 2
export const socials = profile.socials.filter((s) => icons[s.icon]).slice(0, 4)
export const iconX = (i) => CANVAS_W - MARGIN - ICON_R - (socials.length - 1 - i) * ICON_STEP

export const links = socials.map((s, i) => ({
  ...s,
  style: { left: `${(iconX(i) / CANVAS_W) * 100}%`, top: `${(ICON_Y / CANVAS_H) * 100}%`, width: `${(ICON_STEP / CANVAS_W) * 100}%` },
}))

export const ICON_RADIUS = (ICON_R / CANVAS_W) * CARD_W

export function socialAt(x, y) {
  const px = (x / CARD_W + 0.5) * CANVAS_W
  const py = (0.5 - y / CARD_H) * CANVAS_H
  const i = socials.findIndex((_, n) => Math.hypot(px - iconX(n), py - ICON_Y) < HIT_RADIUS)
  return socials[i] && { ...socials[i], x: (iconX(i) / CANVAS_W - 0.5) * CARD_W, y: (0.5 - ICON_Y / CANVAS_H) * CARD_H }
}
