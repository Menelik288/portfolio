import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import gsap from 'gsap'
import { FIDEL } from '../../lib/fidel'
import { stage } from '../../lib/stage'
import { buildForms, FORMS, LAYERS, writePortrait, type FormName } from './forms'
import { fragment, vertex } from './shaders'

export const CAM_Z = 10
export const FOV = 35
/** World height of the plane z = 0, which maps exactly onto the viewport. */
export const WORLD_H = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAM_Z

const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return new THREE.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}
const NIGHT = [rgb('#1f7a63'), rgb('#ff6a00'), rgb('#ffe6bd')]
const EMBER = [rgb('#d04f00'), rgb('#6b2400'), rgb('#160800')]

/** 8×8 sheet of Ge'ez letters and code punctuation, one per large particle. */
function drawAtlas() {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')!
  g.fillStyle = '#000'
  g.fillRect(0, 0, 512, 512)
  g.fillStyle = '#fff'
  g.font = '700 46px "Noto Sans Ethiopic", Kefa, Nyala, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  const code = ['{', '}', '<', '>', '/', ';', '=', '#']
  for (let i = 0; i < 64; i++) {
    g.fillText(i % 8 === 7 ? code[i >> 3] : FIDEL[i % FIDEL.length], (i % 8) * 64 + 32, (i >> 3) * 64 + 34)
  }
  return c
}

type Slot = 'A' | 'B'

export default function Field({ grid, still }: { grid: [number, number]; still: boolean }) {
  const { size, gl } = useThree()
  const n = grid[0] * grid[1]
  const last = useRef({ focus: 0, tone: stage.ember ? 1 : 0, energy: 0, pointer: new THREE.Vector2(99, 99), seenPulse: 0 })

  const { geometry, material, forms, atlas } = useMemo(() => {
    const data = buildForms(n)
    const forms = new THREE.DataArrayTexture(data, grid[0], grid[1], LAYERS)
    forms.format = THREE.RGBAFormat
    forms.type = THREE.FloatType
    forms.needsUpdate = true

    const atlas = new THREE.CanvasTexture(drawAtlas())
    const geometry = new THREE.BufferGeometry()
    const seeds = new Float32Array(n * 4).map(() => Math.random())
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4))

    const slot = (s: Slot) => ({
      [`uLayer${s}`]: { value: 0 },
      [`uKind${s}`]: { value: 0 },
      [`uPos${s}`]: { value: new THREE.Vector3() },
      [`uRot${s}`]: { value: new THREE.Matrix3() },
      [`uScale${s}`]: { value: 1 },
      [`uDim${s}`]: { value: 1 },
    })
    const material = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: {
        uForms: { value: forms },
        uAtlas: { value: atlas },
        uGrid: { value: new THREE.Vector2(...grid) },
        ...slot('A'),
        ...slot('B'),
        uMix: { value: 0 },
        uIntro: { value: still ? 1 : 0 },
        uFade: { value: 1 },
        uTime: { value: 0 },
        uTone: { value: 0 },
        uDpr: { value: 1 },
        uFocus: { value: 0 },
        uEnergy: { value: 0 },
        uPointer: { value: new THREE.Vector3(99, 99, 0) },
        uPulse: { value: new THREE.Vector4(0, 0, 9, 0) },
        uLow: { value: new THREE.Vector3() },
        uMid: { value: new THREE.Vector3() },
        uHigh: { value: new THREE.Vector3() },
      },
    })
    return { geometry, material, forms, atlas }
  }, [n, grid, still])

  useEffect(() => {
    let live = true
    writePortrait(forms.image.data as Float32Array, n, '/profile.jpeg')
      .then(() => live && (forms.needsUpdate = true))
      .catch(() => {})
    // Redraw once the Ethiopic webfont is in; the first pass uses a system face
    document.fonts
      .load('700 46px "Noto Sans Ethiopic"', FIDEL.join(''))
      .then(() => {
        if (!live) return
        atlas.image = drawAtlas()
        atlas.needsUpdate = true
      })
      .catch(() => {})
    const intro = still ? null : gsap.to(material.uniforms.uIntro, { value: 1, duration: 2.8, ease: 'power2.inOut', delay: 0.1 })
    return () => {
      live = false
      intro?.kill()
    }
  }, [forms, atlas, material, n, still])

  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
      forms.dispose()
      atlas.dispose()
    },
    [geometry, material, forms, atlas],
  )

  const tmp = useMemo(() => ({ e: new THREE.Euler(), m: new THREE.Matrix4() }), [])

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const u = material.uniforms
    const s = last.current
    const vh = size.height
    const unit = WORLD_H / vh
    if (!still) u.uTime.value += dt
    const t = u.uTime.value

    /* Which two shapes are in play: the last stop to have entered, and the one before it */
    const stops = stage.stops()
    let i = 0
    let topI = 0
    stops.forEach((el, k) => {
      const top = el.getBoundingClientRect().top
      if (k === 0 || top <= vh * 0.92) {
        i = k
        topI = top
      }
    })
    const cur = stops[i]
    const prev = stops[Math.max(0, i - 1)]
    // Service figures are whole by the time their text is comfortably in view
    const span = 'half' in (FORMS[cur?.dataset.stop as FormName] ?? {}) ? 0.46 : 0.72
    let mix = i === 0 ? 1 : THREE.MathUtils.clamp((vh * 0.92 - topI) / (vh * span), 0, 1)
    u.uFade.value = 1
    if (still) {
      // Reduced motion: cross-fade in place, nothing travels
      u.uFade.value = Math.abs(mix * 2 - 1)
      mix = mix < 0.5 ? 0 : 1
    }
    u.uMix.value = mix

    const set = (slot: Slot, el: HTMLElement | undefined) => {
      const form = FORMS[(el?.dataset.stop as FormName) ?? 'wave'] ?? FORMS.wave
      const sel = el?.dataset.anchor
      const box = sel ? document.querySelector(sel)?.getBoundingClientRect() : undefined
      const cx = box ? box.left + box.width / 2 : size.width / 2
      const cy = box ? box.top + box.height / 2 : vh / 2
      u[`uLayer${slot}`].value = form.layer
      u[`uKind${slot}`].value = form.kind
      u[`uDim${slot}`].value = Number(el?.dataset.dim ?? (box ? 0.9 : 0.4))
      // Service figures state their half-width, so they never run off a narrow anchor
      const fit = 'half' in form && box ? Math.min(box.height, box.width / form.half) : box ? box.height : vh
      u[`uScale${slot}`].value = (fit / 2) * unit
      u[`uPos${slot}`].value.set((cx - size.width / 2) * unit, -(cy - vh / 2) * unit, 0)
      const works = form.kind >= 5
      const lean = still || form.kind === 4 ? 0.06 : works ? 0.38 : 0.16
      // The service figures also swing round as their text scrolls past
      const r = works && !still ? el!.getBoundingClientRect() : undefined
      const swing = r ? THREE.MathUtils.clamp((r.top + r.height / 2 - vh / 2) / r.height, -1, 1) * 0.8 : 0
      tmp.e.set(
        form.tilt[0] + (still ? 0 : -stage.pointer.y * lean),
        form.tilt[1] + swing + form.spin * t + Math.sin(t * 0.5) * form.sway + (still ? 0 : stage.pointer.x * lean),
        form.tilt[2],
        'ZXY',
      )
      u[`uRot${slot}`].value.setFromMatrix4(tmp.m.makeRotationFromEuler(tmp.e))
    }
    set('A', prev)
    set('B', cur)

    /* Colour follows the page */
    s.tone += ((stage.ember ? 1 : 0) - s.tone) * (1 - Math.exp(-4.5 * dt))
    u.uTone.value = s.tone
    ;(['uLow', 'uMid', 'uHigh'] as const).forEach((key, k) => u[key].value.lerpVectors(NIGHT[k], EMBER[k], s.tone))

    s.focus += (stage.focus - s.focus) * (1 - Math.exp(-6 * dt))
    u.uFocus.value = s.focus
    u.uDpr.value = gl.getPixelRatio()

    /* Pointer wake: strongest while moving, never quite gone */
    const px = (stage.pointer.x * size.width * unit) / 2
    const py = (stage.pointer.y * WORLD_H) / 2
    const speed = s.pointer.x > 90 ? 0 : Math.hypot(px - s.pointer.x, py - s.pointer.y) / Math.max(dt, 0.001)
    s.pointer.set(px, py)
    const want = still || !stage.pointer.seen ? 0 : Math.min(1.25, 0.25 + speed * 0.16)
    s.energy += (want - s.energy) * (1 - Math.exp(-(want > s.energy ? 9 : 1.8) * dt))
    u.uEnergy.value = s.energy
    const p = u.uPointer.value as THREE.Vector3
    if (p.x > 90) p.set(px, py, 0)
    p.x += (px - p.x) * (1 - Math.exp(-10 * dt))
    p.y += (py - p.y) * (1 - Math.exp(-10 * dt))

    const pulse = u.uPulse.value as THREE.Vector4
    if (stage.pulse.id !== s.seenPulse && !still) {
      s.seenPulse = stage.pulse.id
      pulse.set((stage.pulse.x * size.width * unit) / 2, (stage.pulse.y * WORLD_H) / 2, 0, stage.pulse.power)
    }
    pulse.z += dt
    pulse.w *= Math.exp(-1.5 * dt)
  })

  return <points geometry={geometry} material={material} frustumCulled={false} />
}
