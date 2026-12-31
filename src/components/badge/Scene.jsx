import { useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Physics } from '@react-three/rapier'
import { endIntro } from '../../page/intro.js'
import Badge from './Badge.jsx'
import { CAMERA_Z, GRAVITY, PHYSICS_PRIORITY, STEP } from './constants.js'
import Lighting from './Lighting.jsx'
import Warmup from './Warmup.jsx'

export default function Scene() {
  const [ready, setReady] = useState(false)
  const [dropping, setDropping] = useState(false)
  const onReady = () => {
    setReady(true)
    endIntro().then(() => setDropping(true))
  }
  return (
    <Canvas flat dpr={[1, 2]} camera={{ position: [0, 0, CAMERA_Z], near: 1, far: 40 }} aria-hidden="true">
      <Lighting />
      <Physics gravity={[0, -GRAVITY, 0]} timeStep={STEP} interpolate updatePriority={PHYSICS_PRIORITY} paused={!dropping}>
        <Badge />
      </Physics>
      {!ready && <Warmup onReady={onReady} />}
    </Canvas>
  )
}
