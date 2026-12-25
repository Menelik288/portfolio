import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

/** The Apple logo, on a 24 × 24 grid. */
const APPLE =
  'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701'

function drawLogo() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  g.translate(8, 8)
  g.scale(10, 10)
  g.fillStyle = '#fff'
  g.fill(new Path2D(APPLE))
  const map = new THREE.CanvasTexture(c)
  map.anisotropy = 4
  return map
}

/** The astronaut's laptop, in the astronaut's own units. Its origin is the middle of the keyboard. */
export default function Laptop() {
  const logo = useMemo(() => drawLogo(), [])
  useEffect(() => () => logo.dispose(), [logo])
  return (
    <>
      <mesh>
        <boxGeometry args={[0.46, 0.022, 0.29]} />
        <meshStandardMaterial color="#c9cfca" metalness={0.4} roughness={0.4} />
      </mesh>
      <group position={[0, 0.005, 0.145]} rotation={[0.32, 0, 0]}>
        <mesh position={[0, 0.15, 0]}>
          <boxGeometry args={[0.46, 0.3, 0.016]} />
          <meshStandardMaterial color="#ff6a00" metalness={0.25} roughness={0.45} emissive="#ff6a00" emissiveIntensity={0.18} />
        </mesh>
        <mesh position={[0, 0.15, -0.0095]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.43, 0.27]} />
          <meshBasicMaterial color="#ffd9a0" toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.15, 0.0095]}>
          <planeGeometry args={[0.13, 0.13]} />
          <meshBasicMaterial map={logo} color="#fff3df" transparent toneMapped={false} />
        </mesh>
      </group>
      {/* The screen lights the suit */}
      <pointLight position={[0, 0.2, 0.02]} color="#ffb45e" intensity={0.5} distance={1.4} decay={1.6} />
    </>
  )
}
