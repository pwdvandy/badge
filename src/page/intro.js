const intro = document.getElementById('intro')
const path = intro.querySelector('path')
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

let drawnShare
let target
let easeMs
let moving

export function drawIntro(share, ms = 200) {
  target = share
  easeMs = ms
  if (calm) return
  return (moving ??= new Promise((resolve) => {
    drawnShare ??= 1 - parseFloat(getComputedStyle(path).strokeDashoffset)
    let last = performance.now()
    const frame = (now) => {
      drawnShare += (target - drawnShare) * (1 - Math.exp(-Math.min(Math.max(now - last, 0), 100) / easeMs))
      last = now
      if (target - drawnShare < 0.005) drawnShare = target
      path.style.animation = 'none'
      path.style.strokeDashoffset = 1 - drawnShare
      if (drawnShare !== target) return requestAnimationFrame(frame)
      moving = undefined
      resolve()
    }
    requestAnimationFrame(frame)
  }))
}

export async function endIntro() {
  await drawIntro(1, 80)
  if (!calm) await path.animate({ fillOpacity: 1 }, { duration: 200, fill: 'forwards' }).finished
  intro.classList.add('done')
}
