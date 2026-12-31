import { profile } from '../content/profile.js'
import { display, mono } from './text.js'

function loadImage(src) {
  const img = new Image()
  img.src = src
  return img.decode().then(
    () => img,
    () => null,
  )
}

export async function loadLogoAndFonts() {
  const text = Object.values(profile)
    .filter((v) => typeof v === 'string')
    .join('')
  const sample = text + text.toUpperCase()
  const [logo] = await Promise.all([loadImage('/logo.svg'), document.fonts.load(display(100), sample).catch(() => {}), document.fonts.load(mono(100), sample).catch(() => {})])
  return logo
}
