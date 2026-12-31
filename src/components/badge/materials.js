import { MeshStandardMaterial } from 'three'
import { drawIntro } from '../../page/intro.js'
import { makeTextures } from '../../textures/makeTextures.js'

export const textures = await makeTextures((done) => drawIntro(0.5 + done * 0.35))
drawIntro(0.95, 800)
const nickel = { color: '#e6e6e6', metalness: 1, roughness: 0.34, envMap: textures.studio, envMapIntensity: 0.35, roughnessMap: textures.wear }
export const metal = new MeshStandardMaterial(nickel)
const SIDES_MAP_COMPENSATION = 1.2
export const turningMetal = new MeshStandardMaterial({ ...nickel, map: textures.sides })
turningMetal.color.multiplyScalar(SIDES_MAP_COMPENSATION)
// Three.js adds the scene's flat ambient light to metal too, which turns its dark reflections grey.
for (const m of [metal, turningMetal]) {
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_maps>', 'radiance = vec3(0.0);\n#include <lights_fragment_maps>')
  }
}
export const cloth = { roughness: 1, bumpScale: 2.5, sheen: 1, sheenRoughness: 0.6, sheenColor: '#3a3a3a', envMapIntensity: 0.2 }
