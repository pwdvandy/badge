import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'

const SMOOTH_FRAME_SECONDS = 0.04
const SMOOTH_FRAMES = 5
const MAX_WAIT_SECONDS = 2

function drawOffscreenParts(scene) {
  scene.traverse((o) => {
    o.frustumCulled = false
  })
}

export default function Warmup({ onReady }) {
  const smooth = useRef(0)
  const waited = useRef(0)
  useFrame(({ scene }, delta) => {
    drawOffscreenParts(scene)
    smooth.current = delta < SMOOTH_FRAME_SECONDS ? smooth.current + 1 : 0
    waited.current += delta
    if (smooth.current >= SMOOTH_FRAMES || waited.current > MAX_WAIT_SECONDS) onReady()
  })
  return null
}
