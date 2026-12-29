// A small window above the cursor that says where a link goes. It grows out of the cursor, changes shape
// from one link to the next, and shrinks back to where the cursor left the link.
import { icons } from './cardTexture.js'

const DOT = 10 // size it grows from and shrinks to
const GAP = 18 // between the cursor and the window
const EDGE = 8 // kept free at the sides of the screen
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

const box = Object.assign(document.createElement('div'), { className: 'link-preview' })
box.setAttribute('aria-hidden', 'true')
document.body.append(box)

// Springs without overshoot. `speed` is higher for a faster one.
const spring = (speed) => ({ at: 0, to: 0, v: 0, speed })
const x = spring(28)
const y = spring(28)
const w = spring(20)
const h = spring(20)
const open = spring(18) // 0 is the dot, 1 the whole window
const springs = [x, y, w, h, open]

function step(s, dt) {
  const off = s.at - s.to
  const c = (s.v + s.speed * off) * dt
  const decay = Math.exp(-s.speed * dt)
  s.at = s.to + (off + c) * decay
  s.v = (s.v - s.speed * c) * decay
}
// Puts the window straight where it is going, without the way there.
const jump = () => [x, y, w, h].forEach((s) => { s.at = s.to; s.v = 0 })

let shown // url in the window now
let frame
let last

function draw(now) {
  const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05)
  last = now
  for (const s of springs) step(s, dt)
  if (calm) jump() // it only fades
  const size = calm ? 1 : open.at
  const width = DOT + (w.at - DOT) * size
  const height = DOT + (h.at - DOT) * size
  const left = Math.max(EDGE, Math.min(innerWidth - EDGE - width, x.at - width / 2))
  const top = Math.max(EDGE, y.at - GAP * size - height)
  box.style.width = `${width}px`
  box.style.height = `${height}px`
  box.style.transform = `translate(${left}px, ${top}px)`
  box.style.opacity = calm ? open.at : Math.min(1, open.at * 4)
  const still = springs.every((s) => Math.abs(s.at - s.to) < 0.002 && Math.abs(s.v) < 0.02)
  if (still && !open.to) {
    box.replaceChildren()
    box.style.opacity = 0
    shown = undefined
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

/** Shows where the link under the pointer goes. Without a link the window closes. */
export function previewLink(link, e) {
  if (e.pointerType === 'touch' || (!link && !shown)) return
  open.to = link ? 1 : 0
  // Closing keeps the last place over the link: when the pointer leaves the 3D card, its event holds an old position
  if (link) {
    x.to = e.clientX
    y.to = e.clientY
  }
  if (link && link.url !== shown) {
    fill(link)
    if (!shown) jump() // it opens at the cursor
    shown = link.url
  }
  if (frame) return
  last = performance.now()
  frame = requestAnimationFrame(draw)
}
