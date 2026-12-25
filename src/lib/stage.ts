/**
 * The link between the page and the 3D stage. Plain mutable state, read from
 * the render loop, so scrolling never triggers a React render.
 *
 * In the markup:
 *   data-stop="planet"      the field becomes this form when the element scrolls in
 *   data-anchor="#id"       …and sits exactly over this element (default: the viewport)
 *   data-dim="0.4"          …at this opacity
 *   data-drifter            the astronaut sits here with a laptop; ="float" lets them drift and wave
 *   data-ufo                the saucer hovers here; with data-ufo="beam" it lights the element up
 */
const cache = { at: 0, stops: [] as HTMLElement[], drifters: [] as HTMLElement[], ufo: [] as HTMLElement[] }

function scan() {
  // Re-querying a few times a second is enough to survive route changes
  const now = performance.now()
  if (now - cache.at < 250) return cache
  cache.at = now
  cache.stops = [...document.querySelectorAll<HTMLElement>('main [data-stop]')]
  cache.drifters = [...document.querySelectorAll<HTMLElement>('main [data-drifter]')]
  cache.ufo = [...document.querySelectorAll<HTMLElement>('main [data-ufo]')]
  return cache
}

export const stage = {
  stops: () => scan().stops,
  drifters: () => scan().drifters,
  ufoStops: () => scan().ufo,
  /** True while the page is in its orange tone. */
  ember: false,
  /** Active layer of the tech-stack form. */
  focus: 0,
  /** Pointer in -1..1, y up. */
  pointer: { x: 0, y: 0, seen: false },
  pulse: { id: 0, x: 0, y: 0, power: 0 },
  /** True once the saucer has loaded and is flying. */
  ufo: false,
  /** The astronaut being abducted: when it began (ms) and the element they sit on. */
  abduction: null as { at: number; el: HTMLElement } | null,
}

const smooth = (from: number, to: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return k * k * (3 - 2 * k)
}

/**
 * The abduction, in seconds: the saucer flies over, the beam opens, the
 * astronaut is pulled in, the ship shakes, and they are dropped back out.
 * Both 3D canvases read this, which keeps them in step. null = not happening.
 */
export function abduction() {
  const a = stage.abduction
  if (!a) return null
  const s = (performance.now() - a.at) / 1000
  const r = a.el.getBoundingClientRect()
  // Over, or scrolled away from
  if (s > 8 || !a.el.isConnected || r.top + r.height / 2 < 0) {
    stage.abduction = null
    return null
  }
  return {
    beam: s > 1 && s < 7.2,
    panic: smooth(1.2, 1.6, s) * (1 - smooth(6.6, 7.2, s)),
    /** 0 in their seat, 1 inside the ship. */
    lift: smooth(1.7, 3.5, s) * (1 - smooth(5, 6.8, s)),
    shake: smooth(3.4, 3.6, s) * (1 - smooth(4.8, 5, s)),
    /** Where the saucer hovers, in client pixels. */
    x: r.left + r.width / 2,
    y: Math.max(62, r.top - 26),
    bottom: r.bottom,
    size: r.height,
  }
}

const ndc = (x: number, y: number) => ({ x: (x / window.innerWidth) * 2 - 1, y: 1 - (y / window.innerHeight) * 2 })

/** Sends a shockwave through the field from a point in client pixels. */
export function pulseAt(x: number, y: number, power = 0.7) {
  stage.pulse = { id: stage.pulse.id + 1, ...ndc(x, y), power }
}

export function watchPointer() {
  const move = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return
    Object.assign(stage.pointer, ndc(e.clientX, e.clientY), { seen: true })
  }
  const down = (e: PointerEvent) => pulseAt(e.clientX, e.clientY)
  window.addEventListener('pointermove', move, { passive: true })
  window.addEventListener('pointerdown', down, { passive: true })
  return () => {
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerdown', down)
  }
}
