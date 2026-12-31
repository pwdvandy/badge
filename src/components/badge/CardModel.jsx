import { useMemo } from 'react'
import { BLACK } from '../../textures/canvas.js'
import { ICON_RADIUS } from '../../textures/cardLayout.js'
import { DEPTH } from './constants.js'
import { cardGeometry } from './geometry/card.js'
import { textures } from './materials.js'

const ignorePointer = () => null

export default function CardModel({ glow, glowView }) {
  const geo = useMemo(cardGeometry, [])
  return (
    <>
      <mesh geometry={geo.core} raycast={ignorePointer}>
        <meshLambertMaterial color={BLACK} />
      </mesh>
      {[1, -1].map((side) => (
        <group key={side} rotation-y={side === 1 ? 0 : Math.PI}>
          <mesh geometry={geo.layer} position-z={DEPTH * 0.32} raycast={ignorePointer}>
            <meshLambertMaterial color="#262626" />
          </mesh>
          <mesh geometry={geo.face} position-z={DEPTH / 2 + 0.002}>
            <meshPhysicalMaterial map={side === 1 ? textures.front : textures.back} roughness={0.6} specularIntensity={0} clearcoat={0.3} clearcoatRoughness={0.12} />
          </mesh>
        </group>
      ))}
      <mesh ref={glowView} raycast={ignorePointer}>
        <circleGeometry args={[ICON_RADIUS, 48]} />
        <meshBasicMaterial ref={glow} transparent opacity={0} depthWrite={false} />
      </mesh>
    </>
  )
}
