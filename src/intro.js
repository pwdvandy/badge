// The logo in index.html is the loading bar: its outline is drawn as far as the card has loaded.
// The CSS there covers the download, up to half. The steps after it call drawIntro.
const intro = document.getElementById('intro')
const path = intro.querySelector('path')
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches // the logo is there from the start

let drawn // share of the outline, from 0 to 1
let target
let ease // ms to cover about two thirds of what is left
let moving

/** Moves the line on to a share of the outline. Resolves when the line stops, even if a later call moved the target. */
export function drawIntro(share, ms = 200) {
  target = share
  ease = ms
  if (calm) return
  return (moving ??= new Promise((resolve) => {
    // Take over from the CSS, wherever it got to
    drawn ??= 1 - parseFloat(getComputedStyle(path).strokeDashoffset)
    let last = performance.now()
    const frame = (now) => {
      // A frame that took long counts as 100 ms, so the line doesn't jump after it
      drawn += (target - drawn) * (1 - Math.exp(-Math.min(Math.max(now - last, 0), 100) / ease))
      last = now
      if (target - drawn < 0.005) drawn = target
      path.style.animation = 'none'
      path.style.strokeDashoffset = 1 - drawn
      if (drawn !== target) return requestAnimationFrame(frame)
      moving = undefined
      resolve()
    }
    requestAnimationFrame(frame)
  }))
}

/** Closes the outline, fills the logo and fades it out. Resolves when the card can drop. */
export async function endIntro() {
  await drawIntro(1, 80)
  if (!calm) await path.animate({ fillOpacity: 1 }, { duration: 200, fill: 'forwards' }).finished
  intro.classList.add('done')
}
