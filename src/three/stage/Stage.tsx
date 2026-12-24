import { Suspense, useEffect, useMemo, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Environment, Lightformer, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { prefersReducedMotion } from '../../lib/env'
import { glb } from '../lib/glbPaths'
import { detectTier } from '../lib/quality'
import Drifter from './Drifter'
import Field, { CAM_Z, FOV } from './Field'

useGLTF.preload(glb.astronaut)

/** The one canvas on the site: fixed behind every page, purely decorative. */
export default function Stage() {
  const still = useMemo(prefersReducedMotion, [])
  const high = useMemo(() => detectTier((navigator.hardwareConcurrency ?? 8) <= 4) === 'high', [])
  const grid = useMemo<[number, number]>(() => (high ? [256, 192] : [160, 128]), [high])
  const [awake, setAwake] = useState(!document.hidden)

  useEffect(() => {
    const vis = () => setAwake(!document.hidden)
    document.addEventListener('visibilitychange', vis)
    return () => document.removeEventListener('visibilitychange', vis)
  }, [])

  return (
    <div className="stage" aria-hidden="true">
      <Canvas
        frameloop={awake ? 'always' : 'never'}
        dpr={high ? [1, 1.75] : [1, 1.4]}
        camera={{ position: [0, 0, CAM_Z], fov: FOV, near: 0.1, far: 60 }}
        gl={{ antialias: high, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          document.documentElement.classList.add('has-stage')
        }}
      >
        <ambientLight intensity={0.25} color="#bfe6d8" />
        <directionalLight color="#fff0da" intensity={2.6} position={[-3, 5, 6]} />
        <directionalLight color="#ff6a00" intensity={5} position={[6, -1, -3]} />
        <directionalLight color="#2fb893" intensity={2.2} position={[-6, -3, -2]} />
        <Field grid={grid} still={still} />
        <Suspense fallback={null}>
          <Environment resolution={128} frames={1}>
            <Lightformer form="rect" intensity={3} position={[0, 5, 2]} rotation={[Math.PI / 2, 0, 0]} scale={[8, 3, 1]} />
            <Lightformer form="rect" intensity={4} color="#ff6a00" position={[6, 0, -1]} rotation={[0, -Math.PI / 2, 0]} scale={[6, 2, 1]} />
            <Lightformer form="rect" intensity={2} color="#7fe0c4" position={[-6, 0, 2]} rotation={[0, Math.PI / 2, 0]} scale={[6, 1.5, 1]} />
          </Environment>
          <Drifter still={still} />
        </Suspense>
      </Canvas>
    </div>
  )
}
