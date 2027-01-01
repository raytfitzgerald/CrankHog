import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { HOARFROST_KIT as K } from '@core/wardrobe'
import { trueEye } from '../extras-3d/pets/surface'
import { add, fused, loft, oval, painted, plain, steps, strap, tubeAlong, vec, type P3 } from '../mountaineer/stuff'
import type { ShopRig, ShopState, ShopWheel } from '../shop-bikes'
import { camoCloth, camoGlsl, WEBBED } from './camo'

// The snowmobile from Operation Hoarfrost's escape, in the outfit's snow camo: a cowl with a tinted screen and two
// lamps, skis on sprung arms, a long seat over the tunnel with a bedroll on the rack behind, and a rubber track that
// runs as fast as the ride does. The rider sits astride with their boots on the running boards, which is why the feet
// don't go round: nothing else here is pedalled by standing still. Bike space: metres, Y up, facing +Z.

const PANEL = painted(K.snow, 0.38, 'c = snowCamo(q * 0.8 + 21.0); h = 0.0;', camoGlsl('nn'))
const CHASSIS = painted('#262c31', 0.6, 'c *= 0.85 + 0.3 * nn(q * 30.0); c = mix(c, vec3(0.78, 0.84, 0.88), 0.7 * smoothstep(0.66, 0.78, nn(q * 24.0) * 0.6 + nn(q * 90.0) * 0.4)); h = 0.0004 * nn(q * 300.0);')
const SEAT = painted('#1d2125', 0.82, 'c *= 0.85 + 0.3 * nn(q * 40.0); h = 0.0008 * nn(q * 160.0);')
const DARK = plain('#1b1f23', 0.6, 0.1)
const STEEL = plain(K.steel, 0.35, 0.45)
const RUBBER = plain(K.rubber, 0.92)
const SKI = plain('#30383e', 0.5)
const LAMP = plain('#eef6fb', 0.2, 0, 0.9)
const TAIL = plain('#b3201c', 0.35, 0, 0.6)

/** The track's three rollers in z and y, and the radius it runs round each at: the back idler, the front bogie, the driver. */
const ROLLERS = [
  [-1.04, 0.165, 0.137],
  [-0.06, 0.128, 0.1],
  [0.26, 0.3, 0.08],
] as const
const TRACK_HALF = 0.185
const LUGS = 46

/** The track's run as `n` even places round it, each with the way out of it (z, y): down the front and back along the ground. */
function run(n: number): { z: number; y: number; oz: number; oy: number }[] {
  const pts: { z: number; y: number }[] = []
  for (let i = 0; i < 360; i++) {
    const a = (i / 360) * Math.PI * 2
    const [uz, uy] = [Math.cos(a), -Math.sin(a)]
    let best = -Infinity
    let p = { z: 0, y: 0 }
    for (const [z, y, r] of ROLLERS) {
      const d = z * uz + y * uy + r
      if (d > best) [best, p] = [d, { z: z + uz * r, y: y + uy * r }]
    }
    pts.push(p)
  }
  const at = [0]
  for (let i = 1; i <= pts.length; i++) at.push(at[i - 1]! + Math.hypot(pts[i % 360]!.z - pts[i - 1]!.z, pts[i % 360]!.y - pts[i - 1]!.y))
  const whole = at[360]!
  let j = 0
  return Array.from({ length: n }, (_, i) => {
    const d = (i / n) * whole
    while (at[j + 1]! < d) j++
    const [a, b] = [pts[j]!, pts[(j + 1) % 360]!]
    const l = at[j + 1]! - at[j]!
    const t = (d - at[j]!) / l
    return { z: a.z + (b.z - a.z) * t, y: a.y + (b.y - a.y) * t, oz: -(b.y - a.y) / l, oy: (b.z - a.z) / l }
  })
}
const FINE = 920
/** How long the track is, m. */
const lengthOf = (r: ReturnType<typeof run>) => r.reduce((s, p, i) => s + Math.hypot(r[(i + 1) % r.length]!.z - p.z, r[(i + 1) % r.length]!.y - p.y), 0)

/** A section of the cowl at `z`: half its width, its bottom and its top, how square it is. */
const slice = (z: number, half: number, low: number, high: number, square: number, n = 44): THREE.Vector3[] =>
  oval(0, half, (high - low) / 2, { square, n }).map((p) => {
    // narrower toward the top, so the sides lean in over the engine
    const t = p.z / (high - low) + 0.5
    return vec(p.x * (1 - 0.34 * t * t), (low + high) / 2 + p.z, z)
  })

/** The cowl's sections from the bars to the nose: where, half its width, its bottom and its top. */
const COWL = [[0.1, 0.12, 0.5, 0.7], [0.2, 0.19, 0.45, 0.785], [0.34, 0.275, 0.4, 0.845], [0.52, 0.315, 0.375, 0.84], [0.74, 0.31, 0.365, 0.765], [0.93, 0.275, 0.37, 0.67], [1.06, 0.225, 0.385, 0.595], [1.13, 0.17, 0.4, 0.54], [1.165, 0.1, 0.42, 0.5]] as const

/** One section as a folded sheet: flat under, out to a crease low on the side, then in over the shoulder to a flat top. */
const FOLDS = [[0, 0], [0.72, 0], [1, 0.3], [0.94, 0.6], [0.5, 0.95], [0, 1]] as const
const RING = (() => {
  let p: (readonly [number, number])[] = [...FOLDS.map(([x, y]) => [x, y] as const), ...FOLDS.slice(1, -1).reverse().map(([x, y]) => [-x, y] as const)]
  // its folds eased twice, so they read as pressed plastic and not as card
  for (let k = 0; k < 2; k++) p = p.flatMap(([x, y], i) => {
    const [x1, y1] = p[(i + 1) % p.length]!
    return [[x + (x1 - x) * 0.18, y + (y1 - y) * 0.18], [x + (x1 - x) * 0.82, y + (y1 - y) * 0.82]] as const
  })
  const at = [0]
  for (let i = 0; i < p.length; i++) at.push(at[i]! + Math.hypot(p[(i + 1) % p.length]![0] - p[i]![0], p[(i + 1) % p.length]![1] - p[i]![1]))
  return { p, at }
})()

/** The cowl's skin at `z`, `u` round it from the middle underneath (0) by the left side, over the top (0.5) and back. */
function cowlAt(z: number, u: number, off = 0): THREE.Vector3 {
  const { p, at } = RING
  const whole = at[p.length]!
  // the ring's first point is a little way along from the middle of the underside
  const d = ((((u % 1) + 1) % 1) * whole - p[0]![0] + whole) % whole
  let i = 0
  while (i < p.length - 1 && at[i + 1]! < d) i++
  const t = (d - at[i]!) / (at[i + 1]! - at[i]!)
  const [x0, y0] = p[i]!
  const [x1, y1] = p[(i + 1) % p.length]!
  let k = 0
  while (k < COWL.length - 2 && COWL[k + 1]![0] < z) k++
  const [a, b] = [COWL[k]!, COWL[k + 1]!]
  const f = (z - a[0]) / (b[0] - a[0])
  const mix = (n: 1 | 2 | 3) => a[n] + (b[n] - a[n]) * f
  const [nx, ny] = [y1 - y0, -(x1 - x0)]
  const nl = Math.hypot(nx, ny)
  return vec((x0 + (x1 - x0) * t) * mix(1) + (nx / nl) * off, mix(2) + (y0 + (y1 - y0) * t) * (mix(3) - mix(2)) + (ny / nl) * off, z + off * Math.max(0, (z - 0.9) * 4))
}

/**
 * A piece laid on the cowl from one z to another, between two places round it (by how far along it is), `off` proud
 * of it, swept `back` toward its sides.
 */
const patch = (zs: readonly [number, number], across: (t: number) => readonly [number, number], off: number, back = 0, fine = 3): THREE.BufferGeometry =>
  loft(steps(0, 1, fine).map((t) => {
    const zOf = (u: number) => zs[0] + (zs[1] - zs[0]) * t - back * Math.abs(u - 0.5)
    const [u0, u1] = across(t)
    const over = steps(Math.min(u0, u1), Math.max(u0, u1), fine * 2)
    // proud of the skin in the middle and sunk in it round the edge
    const edge = t === 0 || t === 1
    return [...over.map((u, i) => cowlAt(zOf(u), u, edge || i === 0 || i === over.length - 1 ? -0.004 : off)), ...[...over].reverse().map((u) => cowlAt(zOf(u), u, -0.006))]
  }))

/** The body: the cowl and its belly, the tunnel, boards and seat, the rack and the bedroll, the bars. */
function body(hoods: readonly THREE.Vector3[]): THREE.Group {
  const g = new THREE.Group()
  // the cowl, and the dark belly pan it sits in
  add(g, loft(steps(COWL[0][0], COWL[8][0], 24).map((z) => steps(0, 1, 52).slice(0, -1).map((u) => cowlAt(z, u)))), PANEL)
  const PAN = [[0.12, 0.2, 0.25, 0.42, 4], [0.4, 0.265, 0.21, 0.46, 3.4], [0.7, 0.27, 0.2, 0.46, 3.2], [0.95, 0.225, 0.24, 0.47, 3], [1.13, 0.15, 0.31, 0.47, 2.6], [1.21, 0.07, 0.37, 0.45, 2.2]] as const
  add(g, loft(PAN.map(([z, w, lo, hi, sq]) => slice(z, w, lo, hi, sq))), CHASSIS)
  // the front: one dark panel wrapped across the nose with a slanted lamp each side of it, and a grille under
  add(g, patch([1.025, 1.125], () => [0.3, 0.7], 0.004, 0.42, 7), DARK)
  for (const s of [-1, 1]) {
    const out = (u: number) => 0.5 + s * u
    add(g, patch([1.055, 1.098], (t) => [out(0.05 + 0.012 * t), out(0.17 - 0.01 * t)], 0.008, 0.42, 5), LAMP)
    // a dark side panel with its vents, and a stripe along the crease over it
    add(g, patch([0.4, 0.86], (t) => [out(0.235 + 0.03 * t), out(0.305 - 0.015 * t)], 0.003), CHASSIS)
    for (let i = 0; i < 5; i++) add(g, patch([0.46 + i * 0.07, 0.49 + i * 0.07], () => [out(0.247), out(0.292)], 0.009), STEEL)
    add(g, patch([0.34, 0.95], () => [out(0.205), out(0.217)], 0.0035), DARK)
    // a scoop on top
    add(g, new RoundedBoxGeometry(0.07, 0.03, 0.17, 3, 0.012), DARK, [s * 0.085, 0.79, 0.62], [0.28, 0, -s * 0.12])
  }
  for (let i = 0; i < 3; i++) add(g, new RoundedBoxGeometry(0.17 - i * 0.02, 0.011, 0.014, 2, 0.004), DARK, [0, 0.475 - i * 0.022, 1.15 + i * 0.006])
  // the bumper: a hoop round the nose
  add(g, tubeAlong([vec(-0.19, 0.33, 0.98), vec(-0.15, 0.36, 1.2), vec(-0.07, 0.43, 1.275), vec(0.07, 0.43, 1.275), vec(0.15, 0.36, 1.2), vec(0.19, 0.33, 0.98)], 0.0125, 48, 10), DARK)

  // the tunnel over the track, its sides, and the boards the boots stand on, edged and ribbed
  add(g, new RoundedBoxGeometry(0.42, 0.05, 1.5, 3, 0.018), PANEL, [0, 0.455, -0.49])
  for (const s of [-1, 1]) {
    add(g, new THREE.BoxGeometry(0.008, 0.2, 1.44), CHASSIS, [s * 0.207, 0.355, -0.5])
    add(g, new THREE.BoxGeometry(0.15, 0.014, 1.02), CHASSIS, [s * 0.282, 0.252, -0.29])
    add(g, tubeAlong([vec(s * 0.21, 0.252, -0.84), vec(s * 0.35, 0.254, -0.78), vec(s * 0.358, 0.254, -0.3), vec(s * 0.356, 0.262, 0.16), vec(s * 0.3, 0.3, 0.32)], 0.0115, 40, 8), DARK)
    for (let i = 0; i < 15; i++) add(g, new THREE.BoxGeometry(0.12, 0.007, 0.011), STEEL, [s * 0.282, 0.262, -0.74 + i * 0.06])
    // the toe hold at the front of each
    add(g, tubeAlong([vec(s * 0.215, 0.27, 0.27), vec(s * 0.23, 0.37, 0.25), vec(s * 0.33, 0.37, 0.25), vec(s * 0.35, 0.265, 0.2)], 0.0095, 24, 8), DARK)
  }

  // the seat: long, stepped up behind, its sides in grey with a stitched line
  const seat = [[0.16, 0.085, 0.69], [0.08, 0.1, 0.675], [-0.05, 0.118, 0.645], [-0.25, 0.142, 0.63], [-0.42, 0.15, 0.636], [-0.5, 0.147, 0.675], [-0.7, 0.14, 0.685], [-0.8, 0.125, 0.67], [-0.835, 0.1, 0.63]] as const
  add(g, loft(seat.map(([z, w, hi]) => slice(z, w * 1.16, 0.47, hi, 4.2, 36))), SEAT)
  for (const s of [-1, 1]) add(g, tubeAlong(seat.slice(0, 8).map(([z, w, hi]) => vec(s * w * 0.99, hi - 0.05, z)), 0.0035, 60, 6), plain(K.shade, 0.8))

  // the rack behind it with the bedroll strapped on, the tail lamp, the grab bar and the snow flap
  for (const s of [-1, 1]) {
    add(g, tubeAlong([vec(s * 0.15, 0.48, -0.86), vec(s * 0.165, 0.535, -0.9), vec(s * 0.17, 0.535, -1.24), vec(s * 0.12, 0.535, -1.29), vec(0, 0.535, -1.29)], 0.0105, 40, 8), DARK)
    add(g, tubeAlong([vec(s * 0.165, 0.535, -1.2), vec(s * 0.19, 0.46, -1.2)], 0.009, 2, 8), DARK)
  }
  for (const z of [-0.98, -1.07, -1.16]) add(g, tubeAlong([vec(-0.17, 0.535, z), vec(0.17, 0.535, z)], 0.007, 2, 8), DARK)
  const roll = new THREE.Group()
  roll.position.set(0, 0.625, -1.06)
  const L = 0.215
  add(roll, loft(steps(-1, 1, 24).map((t) => {
    const r = 0.082 * (1 + 0.02 * Math.sin(t * 21)) * (Math.abs(t) > 0.97 ? 0.93 : 1) - (Math.abs(Math.abs(t) - 0.5) < 0.06 ? 0.006 : 0)
    return Array.from({ length: 30 }, (_, j) => vec(t * L, Math.cos((j / 30) * Math.PI * 2) * r, Math.sin((j / 30) * Math.PI * 2) * r))
  })), camoCloth(70, 0.004))
  for (const s of [-1, 1]) {
    add(roll, new THREE.TorusGeometry(0.079, 0.0035, 8, 36).rotateY(Math.PI / 2).scale(4, 1, 1), plain(K.slate, 0.85), [s * L * 0.5, 0, 0])
    for (let i = 1; i < 6; i++) add(roll, new THREE.TorusGeometry(i * 0.0128, 0.0028, 6, 28).rotateY(Math.PI / 2), plain(K.web, 0.9), [s * (L + 0.0008), 0, 0])
  }
  g.add(roll)
  add(g, new RoundedBoxGeometry(0.2, 0.042, 0.03, 3, 0.01), TAIL, [0, 0.49, -1.245])
  add(g, tubeAlong([vec(-0.2, 0.42, -1.2), vec(-0.19, 0.42, -1.33), vec(0.19, 0.42, -1.33), vec(0.2, 0.42, -1.2)], 0.0125, 40, 10), DARK)
  const flap = [[0.42, -1.25], [0.32, -1.29], [0.2, -1.33], [0.12, -1.345]] as const
  add(g, loft(flap.map(([y, z]) => [vec(-0.19, y, z), vec(0.19, y, z), vec(0.19, y, z - 0.008), vec(-0.19, y, z - 0.008)])), RUBBER)
  // a coil of rope hung off the left of the tunnel
  for (let i = 0; i < 5; i++) add(g, new THREE.TorusGeometry(0.075 + 0.003 * (i % 2), 0.0065, 6, 32).scale(1, 1.25, 1).rotateY(Math.PI / 2), plain(i % 2 ? K.straw : K.web, 0.95), [0.222 + i * 0.007, 0.385, -0.92 + 0.006 * (i % 3)])

  // the console, the steering post, and the bar out to the hands with grips, levers, guards and mirrors
  const [l, r] = [hoods.find((h) => h.x > 0)!, hoods.find((h) => h.x < 0)!]
  const mid = l.clone().add(r).multiplyScalar(0.5).add(vec(0, -0.035, 0.055))
  add(g, tubeAlong([vec(0, 0.74, 0.3), mid.clone().add(vec(0, 0.005, 0.01))], 0.021, 2, 14), DARK)
  add(g, new RoundedBoxGeometry(0.15, 0.03, 0.09, 3, 0.012), DARK, [0, 0.845, 0.4], [-0.55, 0, 0])
  for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(0.03, 0.03, 0.006, 24), plain('#cfe3ec', 0.3, 0, 0.5), [s * 0.036, 0.862, 0.391], [-0.55, 0, 0])
  add(g, new RoundedBoxGeometry(0.1, 0.045, 0.06, 3, 0.014), DARK, [mid.x, mid.y + 0.012, mid.z])
  for (const h of [l, r]) {
    const s = Math.sign(h.x)
    // (the hands are the wrists: the grip lies under the palm, ahead of them)
    const inner = vec(h.x - s * 0.07, h.y - 0.018, h.z + 0.07)
    const outer = vec(h.x + s * 0.055, h.y - 0.026, h.z + 0.05)
    add(g, tubeAlong([mid, mid.clone().lerp(inner, 0.45).add(vec(0, 0.008, 0)), inner, outer], 0.0115, 24, 10), STEEL)
    add(g, tubeAlong([inner, outer], 0.0165, 2, 14), RUBBER)
    add(g, new RoundedBoxGeometry(0.04, 0.045, 0.045, 3, 0.01), DARK, [inner.x - s * 0.015, inner.y, inner.z])
    add(g, tubeAlong([inner.clone().add(vec(0, 0, 0.03)), vec(h.x + s * 0.05, h.y - 0.03, h.z + 0.115)], 0.0045, 2, 6), STEEL)
    const guard = ([[-0.085, 0.13, 0.02], [-0.02, 0.15, 0.045], [0.05, 0.14, 0.045], [0.095, 0.085, 0.03]] as const).map(([x, z, tall]) => [vec(h.x + s * x, h.y - 0.02 + tall, h.z + z - 0.012), vec(h.x + s * x, h.y - 0.02 - tall, h.z + z), vec(h.x + s * x, h.y - 0.02 - tall, h.z + z + 0.008), vec(h.x + s * x, h.y - 0.02 + tall, h.z + z - 0.004)])
    add(g, loft(guard), PANEL)
    const top = vec(s * 0.33, 0.985, 0.42)
    add(g, tubeAlong([vec(s * 0.19, 0.79, 0.5), vec(s * 0.27, 0.9, 0.45), top], 0.006, 16, 6), DARK)
    add(g, new RoundedBoxGeometry(0.115, 0.066, 0.022, 4, 0.01), DARK, [top.x, top.y + 0.02, top.z], [0, -s * 0.2, 0])
    add(g, new RoundedBoxGeometry(0.1, 0.053, 0.004, 3, 0.0015), plain('#a9c0cf', 0.12, 0.5), [top.x + s * 0.002, top.y + 0.02, top.z - 0.0115], [0, -s * 0.2, 0])
  }
  // a cargo strap over the cowl
  add(g, strap([vec(-0.285, 0.5, 0.74), vec(-0.24, 0.68, 0.74), vec(-0.12, 0.748, 0.745), vec(0.12, 0.748, 0.745), vec(0.24, 0.68, 0.74), vec(0.285, 0.5, 0.74)], (p) => vec(p.x, p.y - 0.5, 0.1).normalize(), 0.026, 0.004, false, 40), WEBBED)
  return fused(g)
}

/** The skis on their arms and springs, and the rails and rollers inside the track. */
function runningGear(): THREE.Group {
  const g = new THREE.Group()
  for (const s of [-1, 1]) {
    const x = s * 0.5
    // the ski: a shallow channel, its tip turned up, a keel under it and a loop to pull it by
    const line = [[0.5, 0.05, 0.05], [0.56, 0.03, 0.062], [0.8, 0.022, 0.068], [1.1, 0.022, 0.068], [1.28, 0.034, 0.066], [1.4, 0.075, 0.06], [1.48, 0.13, 0.046], [1.52, 0.175, 0.022]] as const
    add(g, loft(line.map(([z, y, w]) => [vec(x - w, y + 0.014, z), vec(x - w * 0.72, y, z), vec(x + w * 0.72, y, z), vec(x + w, y + 0.014, z), vec(x + w, y + 0.024, z), vec(x + w * 0.66, y + 0.01, z), vec(x - w * 0.66, y + 0.01, z), vec(x - w, y + 0.024, z)])), SKI)
    add(g, new THREE.BoxGeometry(0.016, 0.02, 0.62), STEEL, [x, 0.012, 0.88])
    add(g, tubeAlong([vec(x - 0.045, 0.09, 1.38), vec(x - 0.04, 0.17, 1.42), vec(x, 0.2, 1.49), vec(x + 0.04, 0.17, 1.42), vec(x + 0.045, 0.09, 1.38)], 0.008, 28, 8), DARK)
    for (const [z, w] of [[0.66, 0.05], [1.18, 0.05]] as const) add(g, new RoundedBoxGeometry(w * 2, 0.01, 0.1, 2, 0.004), PANEL, [x, 0.04, z])
    // the saddle it pivots on, the spindle, two arms in to the chassis, and a coil over its damper
    add(g, new RoundedBoxGeometry(0.06, 0.085, 0.13, 3, 0.012), DARK, [x, 0.075, 0.88])
    add(g, tubeAlong([vec(x, 0.09, 0.88), vec(s * 0.465, 0.36, 0.83)], 0.018, 2, 12), STEEL)
    for (const [y0, y1] of [[0.19, 0.25], [0.33, 0.37]] as const) for (const z of [0.68, 0.95]) add(g, tubeAlong([vec(s * 0.485, y0, 0.865), vec(s * 0.2, y1, z)], 0.0115, 2, 10), DARK)
    const [low, high] = [vec(s * 0.44, 0.215, 0.85), vec(s * 0.235, 0.545, 0.78)]
    add(g, tubeAlong([low, high], 0.013, 2, 10), STEEL)
    const d = high.clone().sub(low)
    const [u, w] = [vec(0, 0, 1), vec()]
    w.crossVectors(d.clone().normalize(), u).normalize()
    u.crossVectors(w, d).normalize()
    add(g, tubeAlong(steps(0, 1, 90).map((t) => low.clone().addScaledVector(d, 0.18 + 0.66 * t).addScaledVector(u, Math.cos(t * 50) * 0.028).addScaledVector(w, Math.sin(t * 50) * 0.028)), 0.0052, 120, 5), plain(K.snow, 0.45))
    // the slide rail and its arms
    add(g, tubeAlong([vec(s * 0.115, 0.068, -1.0), vec(s * 0.115, 0.06, -0.2), vec(s * 0.115, 0.085, -0.02), vec(s * 0.115, 0.15, 0.1)], 0.013, 24, 8), STEEL)
    for (const [a, b] of [[-0.25, 0.02], [-0.82, -0.5]] as const) add(g, tubeAlong([vec(s * 0.12, 0.075, a), vec(s * 0.19, 0.33, b)], 0.011, 2, 8), DARK)
  }
  // the belt itself
  const belt = run(100)
  const ring = (x: number, off: number) => belt.map((p) => vec(x, p.y + p.oy * off, p.z + p.oz * off))
  add(g, loft([ring(-TRACK_HALF, -0.006), ring(-TRACK_HALF, 0.005), ring(TRACK_HALF, 0.005), ring(TRACK_HALF, -0.006), ring(-TRACK_HALF, -0.006)], false), RUBBER)
  return fused(g)
}

/** A roller: a dished wheel with a rubber rim, at the origin. */
function roller(r: number): THREE.Group {
  const g = new THREE.Group()
  add(g, new THREE.TorusGeometry(r - 0.014, 0.014, 8, 28).rotateY(Math.PI / 2), RUBBER)
  add(g, new THREE.CylinderGeometry(r - 0.02, r - 0.02, 0.014, 28).rotateZ(Math.PI / 2), plain(K.snow, 0.5))
  for (let i = 0; i < 5; i++) add(g, new THREE.CylinderGeometry(r * 0.17, r * 0.17, 0.0155, 12).rotateZ(Math.PI / 2).translate(0, r * 0.52, 0).rotateX((i / 5) * Math.PI * 2), DARK)
  add(g, new THREE.CylinderGeometry(0.018, 0.018, 0.03, 12).rotateZ(Math.PI / 2), STEEL)
  return fused(g)
}

/** The tinted screen, wrapped round the front of the bars. */
function screen(): THREE.Mesh {
  const rows = ([[0.79, 0.66, 0.2], [0.86, 0.615, 0.215], [0.95, 0.56, 0.205], [1.03, 0.515, 0.17], [1.065, 0.497, 0.11]] as const).map(([y, z, half]) =>
    Array.from({ length: 25 }, (_, j) => {
      const t = j / 12 - 1
      return vec(half * Math.sin(t * 1.35) / Math.sin(1.35), y - 0.03 * t * t, z - 0.17 * t * t)
    }),
  )
  const m = new THREE.MeshStandardMaterial({ color: '#33485a', roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })
  m.onBeforeCompile = (s) => void trueEye(s)
  m.customProgramCacheKey = () => 'crankhog-snowmobile-screen'
  return new THREE.Mesh(loft(rows, false, false), m)
}

/** Where a boot stands, from the middle and along. */
const BOARD: P3 = [0.285, 0.275, 0.1]

export const snowmobile: ShopRig = {
  fit: ({ leg }) => {
    const hip = vec(0, 0.72, -0.3)
    const seat = { pelvis: 16, spine: [7, 6, 4] as const, neck: -14, head: -14 }
    return {
      hip,
      standHips: null,
      seated: seat,
      standing: seat,
      bb: vec(0, BOARD[1], BOARD[2]),
      crank: 0.01,
      q: BOARD[0],
      knee: vec(0.5, 0.55, 1),
      footPitch: 0,
      hands: 'bars',
      grip: (_sh, sx) => vec(sx * 0.3, 0.985, 0.17),
      // boots flat on the boards, the heels easing up in turn with the cranks
      foot: (angle, sx, out) => {
        out.set(sx * BOARD[0], BOARD[1], BOARD[2] + 0.1 * (leg - 0.85))
        return 2 + 5 * Math.max(0, Math.sin(angle))
      },
    }
  },
  build: ({ hoods }) => {
    const g = new THREE.Group()
    g.add(body(hoods), runningGear(), screen())
    const wheels: ShopWheel[] = []
    const put = (x: number, y: number, z: number, r: number) => {
      const o = roller(r)
      o.position.set(x, y, z)
      g.add(o)
      wheels.push({ obj: o, r, direct: false })
    }
    for (const s of [1, -1]) {
      put(s * 0.15, ROLLERS[0][1], ROLLERS[0][0], ROLLERS[0][2] - 0.03)
      put(s * 0.15, ROLLERS[1][1], ROLLERS[1][0], ROLLERS[1][2] - 0.01)
      put(s * 0.15, 0.105, -0.72, 0.07)
      put(s * 0.15, 0.105, -0.4, 0.07)
    }

    // the track's lugs, run round it by the road
    const places = run(FINE)
    const long = lengthOf(places)
    const lugs = new THREE.InstancedMesh(new THREE.BoxGeometry(TRACK_HALF * 2, 0.027, 0.014), new THREE.MeshStandardMaterial({ color: '#2b3034', roughness: 0.95 }), LUGS)
    lugs.frustumCulled = false
    const m = new THREE.Matrix4()
    const lay = (gone: number) => {
      for (let i = 0; i < LUGS; i++) {
        const p = places[Math.floor((((i / LUGS + gone) % 1) + 1) * FINE) % FINE]!
        // turned about x so its height points out of the track
        m.makeRotationX(Math.atan2(p.oz, p.oy))
        m.setPosition(0, p.y + p.oy * 0.017, p.z + p.oz * 0.017)
        lugs.setMatrixAt(i, m)
      }
      lugs.instanceMatrix.needsUpdate = true
    }
    lay(0)
    g.add(lugs)
    let gone = 0
    return {
      group: g,
      wheels,
      cranks: [],
      // nothing to pedal: the rig still wants something under each foot
      pedals: [0, 1].map(() => new THREE.Mesh(new THREE.BufferGeometry())),
      contacts: [-1.04, 0.88],
      saddle: vec(0, 0.66, -0.3),
      bar: hoods[0]!.clone().add(hoods[1]!).multiplyScalar(0.5),
      handRest: vec(0, 0.7, -0.62),
      petSeat: null,
      shadow: { z: 0.05, length: 2.9, width: 1.25 },
      update: (dt: number, s: ShopState) => {
        if (s.still || !s.moving) return 0
        gone = (gone + (s.speedMps * dt) / long) % 1
        lay(gone)
        return 0
      },
    }
  },
}
