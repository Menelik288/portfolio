import { useEffect, useRef, useState, type RefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { abduction, stage } from '../lib/stage'
import { glb } from './lib/glbPaths'
import { fitToSize, tuneMaterials, useClonedModel } from './lib/useModel'

useGLTF.preload(glb.ufo)

/** Size of the canvas in CSS pixels, and how wide the saucer is inside it. */
const W = 220
const H = 150
const SAUCER = 160

const damp = (cur: number, to: number, speed: number, dt: number) => cur + (to - cur) * (1 - Math.exp(-speed * dt))
const clamp = THREE.MathUtils.clamp

type Layers = { layer: RefObject<HTMLDivElement | null>; beam: RefObject<HTMLDivElement | null> }

function Saucer({ layer, beam }: Layers) {
  const model = useClonedModel('ufo', { materials: true })
  const ship = useRef<THREE.Group>(null)
  const disc = useRef<THREE.Group>(null)
  const at = useRef({ x: -200, y: -200, scale: 0.6, light: 0, length: 300, ready: false })

  useEffect(() => {
    fitToSize(model, 1)
    tuneMaterials(model, (m) => {
      m.metalness = 0.75
      m.roughness = 0.3
      if (m.name === 'glow') {
        m.emissive = new THREE.Color('#ff6a00')
        m.emissiveIntensity = 3
      }
    })
  }, [model])

  useFrame(({ clock }, delta) => {
    if (!layer.current || !beam.current || !ship.current || !disc.current) return
    const dt = Math.min(delta, 0.05)
    const t = clock.elapsedTime
    const s = at.current
    const vw = window.innerWidth
    const vh = window.innerHeight
    const px = ((stage.pointer.x + 1) / 2) * vw
    const py = ((1 - stage.pointer.y) / 2) * vh

    // The panel under the pointer wins, otherwise the one nearest the middle of the screen
    let goal: { r: DOMRect; el: HTMLElement; hover: boolean } | null = null
    let best = Infinity
    for (const el of stage.ufoStops()) {
      const r = el.getBoundingClientRect()
      if (r.bottom < 40 || r.top > vh * 0.86) continue
      const hover = stage.pointer.seen && px > r.left && px < r.right && py > r.top && py < r.bottom
      const away = hover ? -1 : Math.abs(r.top + r.height / 2 - vh / 2)
      if (away < best) {
        best = away
        goal = { r, el, hover }
      }
    }

    // With nowhere to be, it leaves over the top of the screen
    let x = s.x + 60
    let y = -160
    let scale = s.scale
    let lit = false
    if (goal) {
      const { r, el, hover } = goal
      if (el.dataset.ufo === 'beam') {
        scale = clamp(vw / 1300, 0.55, 1)
        const edge = 90 * scale
        x = hover ? clamp(px, r.left + edge, r.right - edge) : r.left + r.width * 0.74
        y = Math.max(r.top + 8, 92 * scale)
        lit = r.bottom - y > 160
        s.length = damp(s.length, Math.max(r.bottom - y, 0), 8, dt)
      } else {
        scale = r.width / SAUCER
        x = r.left + r.width / 2 + Math.sin(t * 0.5) * 26 * scale
        y = r.top + r.height / 2
      }
    }

    const taking = abduction()
    if (taking) {
      scale = clamp(taking.size / 300, 0.6, 1.25)
      x = taking.x + Math.sin(t * 34) * 5 * taking.shake
      y = taking.y + Math.cos(t * 41) * 4 * taking.shake
      lit = taking.beam
      s.length = damp(s.length, Math.max(taking.bottom - y, 0), 8, dt)
    }
    stage.ufo = true

    if (!s.ready) Object.assign(s, { x: vw * 0.2, scale, ready: true })
    const px0 = s.x
    s.x = damp(s.x, x, 3.2, dt)
    s.y = damp(s.y, y, 4.2, dt)
    s.scale = damp(s.scale, scale, 4, dt)
    const speed = (s.x - px0) / Math.max(dt, 0.001)
    // The beam opens only once it has arrived
    const arrived = lit && Math.abs(s.x - x) < 70 && Math.abs(s.y - y) < 50
    s.light = damp(s.light, arrived ? 1 : 0, arrived ? 5 : 12, dt)

    const bob = Math.sin(t * 1.9) * 4
    layer.current.style.transform = `translate3d(${s.x - W / 2}px, ${s.y + bob - H / 2}px, 0) scale(${s.scale})`
    beam.current.style.opacity = String(s.light * (0.72 + Math.sin(t * 5) * 0.06))
    beam.current.style.height = `${s.length / s.scale}px`
    beam.current.style.transform = `scaleX(${0.4 + s.light * 0.6})`

    disc.current.rotation.y = t * 1.1
    ship.current.rotation.z = damp(ship.current.rotation.z, clamp(-speed / 1400, -0.45, 0.45) + Math.sin(t * 1.3) * 0.04 + Math.sin(t * 27) * 0.3 * (taking?.shake ?? 0), 6 + 20 * (taking?.shake ?? 0), dt)
  })

  return (
    <group ref={ship} rotation={[0.28, 0, 0]}>
      <group ref={disc} scale={SAUCER}>
        <primitive object={model} />
      </group>
    </group>
  )
}

/**
 * The saucer. It hangs beside the planet, then shines its beam on whichever
 * project you are looking at: the one under the pointer, or the one in the
 * middle of the screen on a phone. Stops are the [data-ufo] elements.
 *
 * Now and then it abducts the astronaut (see abduction() in lib/stage.ts).
 *
 * Its canvas is only as big as the ship and is moved with a CSS transform, so
 * it can fly in front of the page for next to nothing.
 */
export default function Ufo() {
  const layer = useRef<HTMLDivElement>(null)
  const beam = useRef<HTMLDivElement>(null)
  const [awake, setAwake] = useState(!document.hidden)

  useEffect(() => {
    const vis = () => setAwake(!document.hidden)
    document.addEventListener('visibilitychange', vis)
    return () => document.removeEventListener('visibilitychange', vis)
  }, [])

  return (
    <div ref={layer} className="ufo" style={{ width: W, height: H, transform: 'translate3d(-400px, -400px, 0)' }} aria-hidden="true">
      <div ref={beam} className="ufo-beam" style={{ top: H / 2 + 14, opacity: 0 }} />
      <Canvas
        orthographic
        // Measure the unscaled box: the layer is resized with a CSS transform
        resize={{ offsetSize: true }}
        frameloop={awake ? 'always' : 'never'}
        dpr={[1, 2]}
        camera={{ position: [0, 0, 400], zoom: 1, near: 1, far: 1000 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      >
        <ambientLight intensity={0.8} color="#ffe0c8" />
        <directionalLight color="#fff1e0" intensity={2.6} position={[3, 6, 5]} />
        <directionalLight color="#ff6a00" intensity={2.4} position={[-4, -3, 2]} />
        <Environment resolution={64} frames={1}>
          <Lightformer form="rect" intensity={3} position={[0, 5, 2]} rotation={[Math.PI / 2, 0, 0]} scale={[8, 3, 1]} />
          <Lightformer form="rect" intensity={2} color="#7fe0c4" position={[-6, 0, 2]} rotation={[0, Math.PI / 2, 0]} scale={[6, 1.5, 1]} />
        </Environment>
        <Saucer layer={layer} beam={beam} />
      </Canvas>
    </div>
  )
}
