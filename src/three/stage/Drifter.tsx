import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import gsap from 'gsap'
import { stage } from '../../lib/stage'
import { fitToSize, tuneMaterials, useClonedModel } from '../lib/useModel'
import { CAM_Z, WORLD_H } from './Field'

/** Flies in front of the particle plane, so shapes pass behind it. */
const Z = 2.4

/**
 * The astronaut. It opens the page in front of the planet and turns up again at
 * the end, circling the black hole. Position and size come from whichever
 * [data-drifter] element is nearest the middle of the screen.
 */
export default function Drifter({ still }: { still: boolean }) {
  const model = useClonedModel('astronaut', { materials: true })
  const { size } = useThree()
  const ref = useRef<THREE.Group>(null)
  const intro = useRef({ p: still ? 1 : 0 })
  const lean = useRef({ x: 0, y: 0 })

  useEffect(() => {
    fitToSize(model, 1)
    tuneMaterials(model, (m) => {
      m.envMapIntensity = 0.9
      if (m.name === 'white' || m.name === 'light') {
        m.color.set('#e9dfd0')
        m.roughness = 0.6
        m.metalness = 0.05
      } else if (m.name === 'yellow') {
        m.color.set('#ff9a3d')
        m.roughness = 0.12
        m.metalness = 1
        m.envMapIntensity = 2.4
      } else if (m.name === 'red' || m.name === 'blue') {
        m.color.set('#ff6a00')
        m.roughness = 0.45
      } else {
        m.roughness = 0.35
        m.metalness = 0.8
      }
    })
  }, [model])

  useEffect(() => {
    if (still) return
    const tw = gsap.to(intro.current, { p: 1, duration: 3, delay: 0.5, ease: 'power3.out' })
    return () => void tw.kill()
  }, [still])

  useFrame(({ clock }, dt) => {
    const g = ref.current
    if (!g) return
    const vh = size.height
    let el: HTMLElement | null = null
    let best = Infinity
    for (const d of stage.drifters()) {
      const r = d.getBoundingClientRect()
      const away = Math.abs(r.top + r.height / 2 - vh / 2)
      if (r.height && away < best) {
        best = away
        el = d
      }
    }
    g.visible = !!el && best < vh * 1.3
    if (!el || !g.visible) return

    const r = el.getBoundingClientRect()
    const t = still ? 0 : clock.elapsedTime
    const unit = (WORLD_H / vh) * ((CAM_Z - Z) / CAM_Z)
    const off = (r.top + r.height / 2 - vh / 2) / vh
    const k = intro.current.p
    const ease = 1 - Math.exp(-3 * Math.min(dt, 0.05))
    lean.current.x += (stage.pointer.x - lean.current.x) * ease
    lean.current.y += (stage.pointer.y - lean.current.y) * ease
    const move = still ? 0 : 1

    g.position.set(
      (r.left + r.width / 2 - size.width / 2) * unit + Math.sin(t * 0.31) * 0.09 + (1 - k) * 4,
      -(r.top + r.height / 2 - vh / 2) * unit + Math.sin(t * 0.47) * 0.1 - (1 - k) * 2.5,
      Z,
    )
    g.scale.setScalar(r.height * unit * (0.35 + 0.65 * k))
    g.rotation.set(
      0.18 - lean.current.y * 0.3 * move + off * 1.4 * move,
      -0.5 + lean.current.x * 0.6 * move + Math.sin(t * 0.2) * 0.22 - (1 - k) * 3,
      -0.32 + Math.sin(t * 0.26) * 0.1 + off * 0.9 * move,
    )
  })

  return (
    <group ref={ref}>
      <primitive object={model} />
    </group>
  )
}
