import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import gsap from 'gsap'
import { stage } from '../../lib/stage'
import { rigAstronaut } from '../lib/astronautRig'
import { tuneMaterials, useModel } from '../lib/useModel'
import { CAM_Z, WORLD_H } from './Field'
import Laptop from './Laptop'

/** Flies in front of the particle plane, so shapes pass behind it. */
const Z = 2.4
/** Seconds between looking up from the laptop, and how long the wave lasts. */
const EVERY = 11
const WAVE = 3.2

const vec = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const mix = THREE.MathUtils.lerp

/**
 * The astronaut. In the hero they sit in front of the planet, coding on a
 * laptop, and look up to wave every so often or when you point at them. At the
 * end of the page (data-drifter="float") they drift by the black hole and wave.
 * Position and size come from the [data-drifter] element nearest the middle of
 * the screen.
 */
export default function Drifter({ still }: { still: boolean }) {
  const { scene } = useModel('astronaut')
  const { size } = useThree()
  const ref = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const laptop = useRef<THREE.Group>(null)
  const intro = useRef({ p: still ? 1 : 0 })
  const lean = useRef({ x: 0, y: 0 })
  const act = useRef({ hello: 0, sit: 1, next: 4, until: 0 })

  const rig = useMemo(() => {
    const r = rigAstronaut(scene)
    tuneMaterials(r.root, (m) => {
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
    return r
  }, [scene])
  useEffect(() => () => rig.dispose(), [rig])

  useEffect(() => {
    if (still) return
    const tw = gsap.to(intro.current, { p: 1, duration: 3, delay: 0.5, ease: 'power3.out' })
    return () => void tw.kill()
  }, [still])

  useFrame(({ clock }, dt) => {
    const g = ref.current
    if (!g || !body.current || !laptop.current) return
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
    const wasVisible = g.visible
    g.visible = !!el && best < vh * 1.3
    if (!el || !g.visible) return

    const r = el.getBoundingClientRect()
    const t = still ? 0 : clock.elapsedTime
    const unit = (WORLD_H / vh) * ((CAM_Z - Z) / CAM_Z)
    const off = (r.top + r.height / 2 - vh / 2) / vh
    const k = intro.current.p
    const step = Math.min(dt, 0.05)
    const ease = 1 - Math.exp(-3 * step)
    lean.current.x += (stage.pointer.x - lean.current.x) * ease
    lean.current.y += (stage.pointer.y - lean.current.y) * ease
    const move = still ? 0 : 1

    // What they are doing: `sit` is 1 at the laptop and 0 floating, `hello` rises for a wave
    const a = act.current
    const floating = el.dataset.drifter === 'float'
    a.sit = wasVisible ? mix(a.sit, floating ? 0 : 1, ease) : floating ? 0 : 1
    const px = ((stage.pointer.x + 1) / 2) * size.width
    const py = ((1 - stage.pointer.y) / 2) * vh
    const pointed =
      stage.pointer.seen && Math.abs(px - r.left - r.width / 2) < r.height * 0.4 && Math.abs(py - r.top - r.height / 2) < r.height * 0.5
    if (t > a.next || pointed) {
      a.until = Math.max(a.until, t + (pointed ? 0.8 : WAVE))
      a.next = a.until + (floating ? 3 : EVERY)
    }
    a.hello = mix(a.hello, t < a.until ? 1 : 0, 1 - Math.exp(-5 * step))
    const { sit, hello } = a

    // Hands: typing on the laptop, resting out in space, or up in the air
    for (const s of [1, -1] as const) {
      const tap = Math.max(0, Math.sin(t * (s === 1 ? 13 : 11.3) + s) * Math.sin(t * 1.7 + s)) * 0.035
      const type = vec(s * (0.13 + Math.sin(t * 2.3 + s * 2) * 0.03), -0.25 + tap, 0.36)
      const drift = vec(s * (0.72 + Math.sin(t * 0.7 + s) * 0.05), -0.12 + Math.sin(t * 0.9 + s * 2) * 0.1, 0.3)
      const hand = drift.lerp(type, sit)
      const pole = vec(s, -0.75, -0.35)
      if (s === 1) {
        hand.lerp(vec(0.6 + Math.sin(t * 8.5) * 0.16, 0.72, 0.16), hello)
        pole.lerp(vec(1, -0.6, 0.1), hello)
      }
      rig.reach(s, hand, pole)
      // Legs swing under an invisible seat, or tread space
      const kick = Math.sin(t * 1.5 + (s === 1 ? 0 : 1.9))
      const paddle = Math.sin(t * 1.9 + (s === 1 ? 0 : Math.PI))
      rig.legs(
        s,
        vec(s * 0.22, -0.95, 0.3 + paddle * 0.3).lerp(vec(s * 0.36, -0.12, 0.92), sit),
        vec(s * 0.08, -0.9, -0.45 + paddle * 0.25).lerp(vec(s * -0.08, -0.95, -0.05 + kick * 0.3), sit),
      )
    }
    // Eyes on the screen while working, on you while waving
    rig.head.rotation.set(
      mix(0.34 * sit + Math.sin(t * 0.8) * 0.03, mix(-0.06, -0.4, sit) - lean.current.y * 0.2, hello),
      mix(Math.sin(t * 0.55) * 0.1 * sit, 0.42 + lean.current.x * 0.25, hello),
      Math.sin(t * 2.2) * 0.07 * hello,
    )
    laptop.current.scale.setScalar(Math.max(sit, 0.0001))
    laptop.current.visible = sit > 0.02
    // The statue was 2 units tall; seated they are shorter, so they come closer
    body.current.scale.setScalar(mix(0.5, 0.6, sit))
    body.current.position.y = mix(0.14, 0.1, sit)

    g.position.set(
      (r.left + r.width / 2 - size.width / 2) * unit + Math.sin(t * 0.31) * 0.09 + (1 - k) * 4,
      -(r.top + r.height / 2 - vh / 2) * unit + Math.sin(t * 0.47) * 0.1 - (1 - k) * 2.5,
      Z,
    )
    g.scale.setScalar(r.height * unit * (0.35 + 0.65 * k))
    g.rotation.set(
      // Seated, they tip forward so the lap and laptop show
      mix(0.18, 0.5, sit) - lean.current.y * 0.3 * move + off * 1.4 * move,
      -0.5 + lean.current.x * 0.6 * move + Math.sin(t * 0.2) * 0.22 - (1 - k) * 3,
      mix(-0.32, -0.1, sit) + Math.sin(t * 0.26) * 0.1 + off * 0.9 * move,
    )
  })

  return (
    <group ref={ref}>
      <group ref={body}>
        <primitive object={rig.root} />
        <group ref={laptop} position={[0, -0.315, 0.34]}>
          <Laptop />
        </group>
      </group>
    </group>
  )
}
