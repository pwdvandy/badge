import { DoubleSide } from 'three'
import { cloth, textures } from './materials.js'

const ignorePointer = () => null

export default function StrapModel({ geometry }) {
  return (
    <mesh geometry={geometry} frustumCulled={false} raycast={ignorePointer}>
      <meshPhysicalMaterial {...cloth} map={textures.strap} bumpMap={textures.strapRelief} side={DoubleSide} />
    </mesh>
  )
}
