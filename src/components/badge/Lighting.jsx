import { Environment, Lightformer } from '@react-three/drei'

export default function Lighting() {
  return (
    <>
      <ambientLight intensity={0.15} />
      <spotLight position={[-4, 6, 8]} angle={0.23} penumbra={1} decay={0} intensity={3.6} />
      <Environment resolution={512} frames={1} environmentIntensity={0.25}>
        <color attach="background" args={['#0d0d0d']} />
        <Lightformer intensity={2} position={[0, -1, 5]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.12, 1]} />
        <Lightformer intensity={3} position={[-1, -1, 1]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.1, 1]} />
        <Lightformer intensity={3} position={[1, 1, 1]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.1, 1]} />
        <Lightformer intensity={5} position={[-10, 0, 14]} rotation={[0, Math.PI / 2, Math.PI / 3]} scale={[100, 10, 1]} />
      </Environment>
    </>
  )
}
