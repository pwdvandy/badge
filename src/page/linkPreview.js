import { icons } from '../textures/icons.js'

const COLLAPSED_SIZE = 10
const CURSOR_GAP = 18
const SCREEN_MARGIN = 8
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

const box = Object.assign(document.createElement('div'), { className: 'link-preview' })
box.setAttribute('aria-hidden', 'true')
document.body.append(box)

const criticallyDampedSpring = (speed) => ({ at: 0, to: 0, v: 0, speed })
const x = criticallyDampedSpring(28)
const y = criticallyDampedSpring(28)
const w = criticallyDampedSpring(20)
const h = criticallyDampedSpring(20)
const openness = criticallyDampedSpring(18)
const springs = [x, y, w, h, openness]

function step(s, dt) {
  const off = s.at - s.to
  const c = (s.v + s.speed * off) * dt
  const decay = Math.exp(-s.speed * dt)
  s.at = s.to + (off + c) * decay
  s.v = (s.v - s.speed * c) * decay
}
const snapToTarget = () =>
  [x, y, w, h].forEach((s) => {
    s.at = s.to
    s.v = 0
  })

let shownUrl
let frame
let last

function draw(now) {
  const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05)
  last = now
  for (const s of springs) step(s, dt)
  if (calm) snapToTarget()
  const size = calm ? 1 : openness.at
  const width = COLLAPSED_SIZE + (w.at - COLLAPSED_SIZE) * size
  const height = COLLAPSED_SIZE + (h.at - COLLAPSED_SIZE) * size
  const left = Math.max(SCREEN_MARGIN, Math.min(innerWidth - SCREEN_MARGIN - width, x.at - width / 2))
  const top = Math.max(SCREEN_MARGIN, y.at - CURSOR_GAP * size - height)
  box.style.width = `${width}px`
  box.style.height = `${height}px`
  box.style.transform = `translate(${left}px, ${top}px)`
  box.style.opacity = calm ? openness.at : Math.min(1, openness.at * 4)
  const still = springs.every((s) => Math.abs(s.at - s.to) < 0.002 && Math.abs(s.v) < 0.02)
  if (still && !openness.to) {
    box.replaceChildren()
    box.style.opacity = 0
    shownUrl = undefined
  }
  frame = still ? undefined : requestAnimationFrame(draw)
}

function fill({ label, icon, url }) {
  const blur = calm ? 'none' : 'blur(6px)'
  for (const old of box.children) {
    old.animate({ opacity: 0, filter: blur }, { duration: 120, fill: 'forwards' }).finished.then(() => old.remove())
  }
  const { d, stroke } = icons[icon]
  const row = document.createElement('div')
  row.innerHTML = `<svg viewBox="0 0 24 24"><path d="${d}" ${stroke ? 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"' : 'fill="currentColor"'} /></svg><p><b></b><span></span></p>`
  row.querySelector('b').textContent = label
  row.querySelector('span').textContent = url.replace(/^(https?:\/\/(www\.)?|mailto:|tel:)/, '').replace(/\/$/, '')
  box.append(row)
  row.animate({ opacity: [0, 1], filter: [blur, 'none'] }, { duration: 220, easing: 'ease-out' })
  w.to = row.offsetWidth
  h.to = row.offsetHeight
}

function animate() {
  if (frame) return
  last = performance.now()
  frame = requestAnimationFrame(draw)
}

export function showPreview(link, e) {
  if (e.pointerType === 'touch') return
  openness.to = 1
  x.to = e.clientX
  y.to = e.clientY
  if (link.url !== shownUrl) {
    fill(link)
    if (!shownUrl) snapToTarget()
    shownUrl = link.url
  }
  animate()
}

export function hidePreview() {
  if (!shownUrl) return
  openness.to = 0
  animate()
}
