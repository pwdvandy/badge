import { drawBack, drawFront } from './cardFaces.js'
import { loadLogoAndFonts } from './logo.js'
import { drawSides, drawStudio, drawWear } from './metal.js'
import { drawFold, drawStrap, drawWeave, STRAP_ASPECT, weaveRelief } from './strap.js'

export async function makeTextures(onStep) {
  const logo = await loadLogoAndFonts()
  const weave = drawWeave()
  const steps = Object.entries({
    front: () => drawFront(logo),
    back: () => drawBack(logo),
    strap: () => drawStrap(weave, logo),
    fold: () => drawFold(weave),
    strapRelief: () => weaveRelief(weave, STRAP_ASPECT),
    foldRelief: () => weaveRelief(weave, 1),
    studio: drawStudio,
    wear: drawWear,
    sides: drawSides,
  })
  const textures = {}
  for (const [i, [name, make]] of steps.entries()) {
    textures[name] = make()
    onStep((i + 1) / steps.length)
    await new Promise((r) => setTimeout(r))
  }
  return textures
}
