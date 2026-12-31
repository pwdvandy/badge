import { useMemo } from 'react'
import { claspGeometry } from './geometry/clasp.js'
import { metal, turningMetal } from './materials.js'

export default function ClaspModel() {
  const geo = useMemo(claspGeometry, [])
  return (
    <group rotation-y={0.78}>
      <mesh geometry={geo.collar} material={turningMetal} />
      <mesh geometry={geo.body} material={metal} />
      <mesh geometry={geo.gate} material={metal} />
      <mesh geometry={geo.lever} position-y={-0.222} rotation-z={0.12} material={metal} />
      {[0, Math.PI].map((turn) => (
        <group key={turn} position-y={-0.222} rotation-y={turn}>
          <mesh geometry={geo.eyelet} position-z={0.041} material={metal} />
          <mesh position-z={0.0425}>
            <circleGeometry args={[0.016, 32]} />
            <meshBasicMaterial color="#000000" />
          </mesh>
        </group>
      ))}
    </group>
  )
}
