import { useMemo } from 'react'
import { RING_TO_JOINT, RING_BAR_HEIGHT } from './constants.js'
import { swivelGeometry } from './geometry/clasp.js'
import { ringGeometry } from './geometry/ring.js'
import { foldGeometry } from './geometry/strap.js'
import { cloth, metal, textures } from './materials.js'

export default function RingModel({ ref, strapEnd }) {
  const ring = useMemo(ringGeometry, [])
  const fold = useMemo(foldGeometry, [])
  const swivel = useMemo(swivelGeometry, [])
  return (
    <group ref={ref}>
      <mesh material={metal}>
        <cylinderGeometry args={[0.027, 0.027, 0.06, 48]} />
      </mesh>
      <group position-y={RING_TO_JOINT}>
        <mesh geometry={swivel.boss} material={metal} />
        <mesh geometry={swivel.pin} material={metal} />
        <mesh geometry={ring} material={metal} />
        <group ref={strapEnd} position-y={RING_BAR_HEIGHT}>
          <mesh geometry={fold} position-y={-0.035}>
            <meshPhysicalMaterial {...cloth} map={textures.fold} bumpMap={textures.foldRelief} />
          </mesh>
        </group>
      </group>
    </group>
  )
}
