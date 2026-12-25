/**
 * Every shape the particle field can take. Each form is a list of points in a
 * roughly -1..1 box (y is up, 1 = half the height of its anchor element), with
 * a fourth value 0..1 that picks the colour from the ramp in the shader.
 */
export const FORMS = {
  planet: { layer: 0, kind: 0, tilt: [0.32, 0, 0.3], spin: 0.09, sway: 0 },
  portrait: { layer: 1, kind: 4, tilt: [0, 0, 0], spin: 0, sway: 0 },
  browser: { layer: 2, kind: 5, tilt: [0.12, -0.24, 0], spin: 0, sway: 0.2, half: 1.55 },
  phone: { layer: 3, kind: 6, tilt: [0.08, 0.35, 0.08], spin: 0, sway: 0.35, half: 1.05 },
  database: { layer: 4, kind: 7, tilt: [0.42, 0, 0], spin: 0.25, sway: 0, half: 1.12 },
  hub: { layer: 5, kind: 8, tilt: [0.25, 0, 0.12], spin: 0.2, sway: 0, half: 1.15 },
  wave: { layer: 6, kind: 1, tilt: [0.32, 0, 0], spin: 0, sway: 0.03 },
  tower: { layer: 7, kind: 0, tilt: [0.16, 0.5, 0], spin: 0.16, sway: 0 },
  slabs: { layer: 8, kind: 3, tilt: [0.5, 0.7, 0], spin: 0, sway: 0.16 },
  disk: { layer: 9, kind: 2, tilt: [0.3, 0, 0.2], spin: 0, sway: 0.03 },
} as const

export type FormName = keyof typeof FORMS
export const LAYERS = Object.keys(FORMS).length

type P = [number, number, number, number]
type V3 = [number, number, number]
type Prim = { w: number; at: () => P }

const R = Math.random
const TAU = Math.PI * 2
const jit = (s: number) => (R() - 0.5) * s

const line = (a: V3, b: V3, v: number, gain = 1): Prim => ({
  w: Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * gain,
  at: () => {
    const t = R()
    return [a[0] + (b[0] - a[0]) * t + jit(0.012), a[1] + (b[1] - a[1]) * t + jit(0.012), a[2] + (b[2] - a[2]) * t + jit(0.012), v]
  },
})

/** Filled rectangle facing the viewer. */
const panel = (x: number, y: number, w: number, h: number, z: number, v: number, gain = 4): Prim => ({
  w: w * h * gain,
  at: () => [x + R() * w, y + R() * h, z + jit(0.01), v],
})

const outline = (x: number, y: number, w: number, h: number, z: number, v: number, gain = 1): Prim[] => [
  line([x, y, z], [x + w, y, z], v, gain),
  line([x, y + h, z], [x + w, y + h, z], v, gain),
  line([x, y, z], [x, y + h, z], v, gain),
  line([x + w, y, z], [x + w, y + h, z], v, gain),
]

const ring = (y: number, r: number, v: number, gain = 1): Prim => ({
  w: TAU * r * gain,
  at: () => {
    const a = R() * TAU
    return [Math.cos(a) * r + jit(0.012), y + jit(0.012), Math.sin(a) * r + jit(0.012), v]
  },
})

const ball = (c: V3, r: number, v: number, gain = 3): Prim => ({
  w: 4 * Math.PI * r * r * gain,
  at: () => {
    const u = R() * 2 - 1
    const a = R() * TAU
    const s = Math.sqrt(1 - u * u)
    return [c[0] + r * s * Math.cos(a), c[1] + r * u, c[2] + r * s * Math.sin(a), v]
  },
})

/** Tags prims with a part number, which the shader uses to move them on their own. */
const part = (id: number, ...prims: Prim[]): Prim[] =>
  prims.map(({ w, at }) => ({ w, at: () => { const [x, y, z, v] = at(); return [x, y, z, v + id * 2] } }))

function fill(out: Float32Array, layer: number, n: number, prims: Prim[]) {
  const cum: number[] = []
  let total = 0
  for (const p of prims) cum.push((total += p.w))
  for (let i = 0; i < n; i++) {
    const pick = R() * total
    let k = 0
    while (cum[k] < pick) k++
    out.set(prims[k].at(), (layer * n + i) * 4)
  }
}

/* Cheap value noise, only used to give the planet its continents. */
const hash = (x: number, y: number, z: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
  return s - Math.floor(s)
}
function noise(x: number, y: number, z: number) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)]
  const f = (t: number) => t * t * (3 - 2 * t)
  const [u, v, w] = [f(x - i), f(y - j), f(z - k)]
  const l = (a: number, b: number, t: number) => a + (b - a) * t
  const c = (a: number, b: number, d: number) => hash(i + a, j + b, k + d)
  return l(
    l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v),
    l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v),
    w,
  )
}

function planet(): Prim[] {
  const surface: Prim = {
    w: 78,
    at: () => {
      // Rejection sampling: land is dense and hot, sea is sparse and cool.
      for (;;) {
        const u = R() * 2 - 1
        const a = R() * TAU
        const s = Math.sqrt(1 - u * u)
        const [x, y, z] = [s * Math.cos(a), u, s * Math.sin(a)]
        const h = noise(x * 1.9 + 7, y * 1.9 + 3, z * 1.9) * 0.68 + noise(x * 5, y * 5 + 9, z * 5) * 0.32
        const land = h > 0.52
        if (!land && R() > 0.3) continue
        const r = 0.86 + (land ? 0.008 + (h - 0.52) * 0.04 : 0)
        return [x * r, y * r, z * r, land ? 0.42 + (h - 0.52) * 2.6 : 0.08]
      }
    },
  }
  const belt = (r0: number, r1: number, w: number, v: number): Prim => ({
    w,
    at: () => {
      const a = R() * TAU
      const r = r0 + R() * (r1 - r0)
      return [Math.cos(a) * r, jit(0.012), Math.sin(a) * r, v + R() * 0.2]
    },
  })
  return [surface, belt(1.12, 1.2, 9, 0.6), belt(1.27, 1.29, 4, 0.3), belt(1.36, 1.5, 9, 0.25)]
}

function browser(): Prim[] {
  const p: Prim[] = []
  for (const z of [-0.05, 0.05]) p.push(...outline(-1.25, -0.82, 2.5, 1.64, z, 0.95, 2.2))
  p.push(panel(-1.25, 0.62, 2.5, 0.2, 0.05, 0.6, 6))
  for (let i = 0; i < 3; i++) p.push(...part(7, ball([-1.13 + i * 0.12, 0.72, 0.08], 0.034, 0.98, 14)))
  p.push(panel(-1.25, -0.82, 2.5, 1.44, -0.05, 0.06, 0.5))
  p.push(...part(1, ...outline(-1.13, 0.0, 1.35, 0.5, 0.2, 0.95, 1.4), panel(-1.13, 0.0, 1.35, 0.5, 0.2, 0.5, 6)))
  for (let i = 0; i < 4; i++) p.push(...part(2, panel(0.38, 0.42 - i * 0.13, 0.7 - (i % 2) * 0.2, 0.045, 0.14, 0.95, 12)))
  for (let i = 0; i < 3; i++) {
    const x = -1.13 + i * 0.77
    p.push(...part(3 + i, ...outline(x, -0.68, 0.68, 0.54, 0.25, 1, 1.6), panel(x, -0.68, 0.68, 0.54, 0.25, 0.6, 6)))
  }
  // Cursor arrow, tip at the origin
  p.push(...part(6, { w: 1.1, at: () => {
    const t = Math.sqrt(R())
    const q = R()
    return [t * q * 0.28, -t * (0.4 - q * 0.12), jit(0.02), 1]
  } }, line([0.1, -0.3, 0], [0.18, -0.48, 0], 1, 3), line([0.12, -0.3, 0], [0.2, -0.47, 0], 1, 3)))
  return p
}

function phone(): Prim[] {
  const p: Prim[] = []
  for (const z of [-0.07, 0.07]) p.push(...outline(-0.52, -1, 1.04, 2, z, 0.95, 2.6))
  for (const [x, y] of [[-0.52, -1], [0.52, -1], [-0.52, 1], [0.52, 1]]) p.push(line([x, y, -0.07], [x, y, 0.07], 0.95, 3))
  p.push(panel(-0.5, -1, 1, 2, -0.07, 0.08, 1))
  p.push(panel(-0.14, 0.87, 0.28, 0.05, 0.08, 0.95, 14))
  // The feed: three posts, 0.5 apart, that the shader scrolls in a loop
  for (let i = 0; i < 3; i++) {
    const y = -0.7 + i * 0.5
    p.push(...part(1,
      panel(-0.42, y + 0.12, 0.84, 0.24, 0.1, 0.6 + i * 0.12, 12),
      ball([-0.35, y + 0.045, 0.1], 0.045, 1, 12),
      panel(-0.25, y + 0.055, 0.6, 0.03, 0.1, 0.95, 12),
      panel(-0.25, y + 0.005, 0.38, 0.03, 0.1, 0.6, 12),
    ))
  }
  for (let i = 0; i < 4; i++) p.push(...part(i ? 0 : 4, ball([-0.33 + i * 0.22, -0.87, 0.1], 0.042, 0.8, 12)))
  // Notifications lifting off the glass
  p.push(...part(2, ...outline(0.02, 0.42, 0.9, 0.3, 0.46, 1, 1.6), panel(0.02, 0.42, 0.9, 0.3, 0.46, 0.7, 8)))
  p.push(...part(3, ...outline(-0.95, -0.45, 0.82, 0.28, 0.52, 1, 1.6), panel(-0.95, -0.45, 0.82, 0.28, 0.52, 0.7, 8)))
  return p
}

function database(): Prim[] {
  const p: Prim[] = []
  for (let i = 0; i < 3; i++) {
    const y = -0.62 + i * 0.62
    const h = 0.38
    const r = 0.68
    p.push(...part(i + 1,
      ring(y - h / 2, r, 0.95, 2.4), ring(y + h / 2, r, 1, 2.8), ring(y + h / 2, r * 0.55, 0.7, 1.4),
      { w: 6, at: () => { const a = R() * TAU; return [Math.cos(a) * r, y + jit(h), Math.sin(a) * r, Math.sin(a * 16) > 0.2 ? 0.85 : 0.3] } },
      { w: 2.2, at: () => { const a = R() * TAU; const q = Math.sqrt(R()) * r; return [Math.cos(a) * q, y + h / 2, Math.sin(a) * q, Math.sin(a * 6) > 0 ? 0.6 : 0.2] } },
    ))
  }
  // Requests in orbit, one ring each way
  for (const [id, y] of [[4, -0.31], [5, 0.31]]) {
    p.push(...part(id, ring(y, 1.05, 0.5, 0.9)))
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; p.push(...part(id, ball([Math.cos(a) * 1.05, y, Math.sin(a) * 1.05], 0.055, 1, 14))) }
  }
  // Packets climbing through the middle and up the sides
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU
    const y = ((i * 0.618) % 1) * 2.1 - 1.05
    p.push(...part(6, line([Math.cos(a) * 0.84, y, Math.sin(a) * 0.84], [Math.cos(a) * 0.84, y + 0.22, Math.sin(a) * 0.84], 1, 2.2)))
  }
  return p
}

function hub(): Prim[] {
  const gyro = (id: number, r: number) => part(id, ring(0, r, 0.9, 1.8))
  const p: Prim[] = [...part(3, ball([0, 0, 0], 0.25, 1, 5)), ...gyro(5, 0.4), ...gyro(6, 0.5)]
  const node = (i: number): V3 => {
    const u = 1 - (2 * (i + 0.5)) / 9
    const s = Math.sqrt(1 - u * u)
    return [s * Math.cos(i * 2.39996) * 0.98, u * 0.9, s * Math.sin(i * 2.39996) * 0.98]
  }
  for (let i = 0; i < 9; i++) {
    const c = node(i)
    p.push(...part(1, line([0, 0, 0], c, 0.75, 1.8)), ...part(2, ball(c, 0.1 + (i % 3) * 0.035, 0.9, 6)))
    p.push(line(c, node((i + 3) % 9), 0.45, 0.8))
  }
  return p
}

const wave = (): Prim[] => [{
  w: 1,
  at: () => {
    const x = Math.round(jit(7.2) * 26) / 26
    const z = jit(5)
    return [R() < 0.5 ? x : jit(7.2), -0.62, z, 0.12 + R() * R() * 0.6]
  },
}]

/** A tower mid-construction: finished floors below, bare frame and a crane above. */
function tower(): Prim[] {
  const p: Prim[] = []
  const r = 0.36
  const corners: [number, number][] = [[-r, -r], [r, -r], [r, r], [-r, r]]
  const floors = 9
  const y = (f: number) => -1 + f * 0.17
  for (let f = 0; f <= floors; f++) {
    corners.forEach(([x, z], i) => {
      const [nx, nz] = corners[(i + 1) % 4]
      p.push(line([x, y(f), z], [nx, y(f), nz], f > 6 ? 0.95 : 0.55, 1.2))
      if (f < floors) {
        p.push(line([x, y(f), z], [x, y(f + 1), z], 0.7, 1.2))
        if (f > 5) p.push(line([x, y(f), z], [nx, y(f + 1), nz], 0.35, 0.8))
        else p.push({ w: 0.32, at: () => { const t = R(); return [x + (nx - x) * t, y(f) + (0.25 + 0.5 * R()) * 0.17, z + (nz - z) * t, Math.floor(t * 6) % 2 ? 0.9 : 0.1] } })
      }
    })
    if (f < 7) p.push({ w: 0.2, at: () => [jit(r * 2), y(f), jit(r * 2), 0.12] })
  }
  const top = 1
  p.push(line([0.1, y(floors) - 0.2, 0], [0.1, top, 0], 1, 2), line([-0.42, top - 0.1, 0], [0.98, top - 0.1, 0], 1, 2))
  p.push(line([0.1, top, 0], [0.98, top - 0.1, 0], 0.6), line([0.1, top, 0], [-0.42, top - 0.1, 0], 0.6))
  p.push(line([0.8, top - 0.1, 0], [0.8, 0.3, 0], 0.4, 1), ball([0.8, 0.26, 0], 0.07, 1, 12))
  p.push(ring(-1, 0.75, 0.25, 0.8), ring(-1, 0.98, 0.12, 0.8))
  return p
}

/** Five layers, one per group in the tech stack. The shader lifts the active one. */
function slabs(): Prim[] {
  const p: Prim[] = []
  const r = 0.72
  for (let i = 0; i < 5; i++) {
    const y = 0.8 - i * 0.4
    const edge: V3[] = [[-r, y, -r], [r, y, -r], [r, y, r], [-r, y, r]]
    edge.forEach((a, k) => p.push(line(a, edge[(k + 1) % 4], 0.95, 1.6)))
    p.push({ w: 6, at: () => {
      const g = R() < 0.6
      const a = jit(r * 2)
      const b = Math.round(jit(r * 2) * 7) / 7
      return R() < 0.5 ? [a, y, g ? b : jit(r * 2), 0.5] : [g ? b : jit(r * 2), y, a, 0.5]
    } })
  }
  return p
}

function disk(): Prim[] {
  const [tx, , tz] = FORMS.disk.tilt
  return [
    { w: 80, at: () => {
      const a = R() * TAU
      const r = 0.62 + Math.pow(R(), 1.9) * 1.75
      return [Math.cos(a) * r, jit(0.03 + r * 0.02), Math.sin(a) * r, Math.max(0.04, 1.15 - (r - 0.55) * 0.95)]
    } },
    // The lensed halo faces the viewer, so undo the disk's tilt here. Values
    // above 1.5 tell the shader not to spin the point round the disk.
    { w: 20, at: () => {
      const a = R() * TAU
      const r = 0.58 + Math.pow(R(), 3) * 0.14
      const [x, y] = [Math.cos(a) * r, Math.sin(a) * r]
      const x1 = x * Math.cos(tz) + y * Math.sin(tz)
      const y1 = -x * Math.sin(tz) + y * Math.cos(tz)
      return [x1, y1 * Math.cos(tx), -y1 * Math.sin(tx), 2.75 + R() * 0.2]
    } },
  ]
}

export function buildForms(n: number) {
  const out = new Float32Array(LAYERS * n * 4)
  const all: [FormName, Prim[]][] = [
    ['planet', planet()], ['browser', browser()], ['phone', phone()], ['database', database()], ['hub', hub()],
    ['wave', wave()], ['tower', tower()], ['slabs', slabs()], ['disk', disk()],
    // Stand-in until the photo has been read
    ['portrait', [ball([0, 0, 0], 0.8, 0.4)]],
  ]
  for (const [name, prims] of all) fill(out, FORMS[name].layer, n, prims)
  return out
}

/** Outline of the person in public/profile.jpeg, as fractions of the image. */
const SILHOUETTE: [number, number][] = [
  [0.0, 1], [0.0, 0.88], [0.09, 0.8], [0.2, 0.64], [0.27, 0.54], [0.37, 0.5], [0.45, 0.48], [0.465, 0.44], [0.43, 0.38],
  [0.41, 0.33], [0.4, 0.27], [0.4, 0.2], [0.44, 0.15], [0.52, 0.125], [0.6, 0.145], [0.645, 0.2], [0.65, 0.28], [0.665, 0.31],
  [0.65, 0.36], [0.62, 0.375], [0.61, 0.44], [0.61, 0.5], [0.68, 0.55], [0.76, 0.6], [0.82, 0.7], [0.88, 0.8], [0.95, 0.93], [0.97, 1],
]

/** Turns the photo into a relief of points, brightness mapped to colour. */
export async function writePortrait(out: Float32Array, n: number, src: string) {
  const img = new Image()
  img.src = src
  await img.decode()
  const W = 360
  const H = Math.round((W * img.height) / img.width)
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.drawImage(img, 0, 0, W, H)
  const px = g.getImageData(0, 0, W, H).data.slice()
  g.clearRect(0, 0, W, H)
  g.filter = 'blur(3px)'
  g.beginPath()
  SILHOUETTE.forEach(([x, y], i) => (i ? g.lineTo(x * W, y * H) : g.moveTo(x * W, y * H)))
  g.fill()
  const mask = g.getImageData(0, 0, W, H).data

  const at = FORMS.portrait.layer * n
  const aspect = W / H
  // An even (R2) sequence rather than random picks: far less grain in the face
  let q = 0
  for (let i = 0; i < n; i++) {
    let x = 0
    let y = 0
    let k = 0
    do {
      q++
      x = (q * 0.7548776662466927) % 1
      y = (q * 0.5698402909980532) % 1
      k = (Math.floor(y * H) * W + Math.floor(x * W)) * 4
    } while (mask[k + 3] < R() * 255)
    const luma = (px[k] * 0.3 + px[k + 1] * 0.59 + px[k + 2] * 0.11) / 255
    out.set([(x * 2 - 1) * aspect, 1 - y * 2, (luma - 0.4) * 0.16, Math.min(1, Math.pow(Math.max(0, luma - 0.09) * 1.25, 0.85))], (at + i) * 4)
  }
}
