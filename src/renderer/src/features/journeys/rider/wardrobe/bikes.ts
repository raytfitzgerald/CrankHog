import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { BikeLook } from '@core/wardrobe'

// What changes from bike to bike: tube sizes, the bars, the wheels, the
// mountain bike's suspension fork. The rig builds the frame around the rider
// and asks here for the parts. Bike space: metres, Y up, facing +Z, wheels turning about X.

/** How thick the frame's tubes are, against the road bike's. */
export const TUBE_SCALE: Record<BikeLook['frame'], number> = {
  road: 1,
  steel: 0.7,
  aero: 1.45,
  track: 1.1,
  tt: 1.45,
  gravel: 1.1,
  chariot: 1,
  mtb: 1.35,
  // the Hogbucks shop's (shop-bikes.ts builds all but the gold-plated road bike, which is built as a road bike)
  penny: 1,
  tandem: 1,
  bmx: 1.2,
  cruiser: 1.1,
  recumbent: 1,
  unicycle: 1,
  cart: 1,
  chair: 1,
  bigwheel: 1,
  mower: 1,
  horse: 1,
  hover: 1,
  rocket: 1,
  tub: 1,
  rickshaw: 1,
  gold: 1,
  warhog: 1,
  // Operation Hoarfrost's (hoarfrost/snowmobile.ts)
  snowmobile: 1,
}

/**
 * Bikes with drop bars: not the track and TT bikes' bullhorns, the mountain bike's flat bar, the chariot's reins, or the shop's own bars,
 * reins and steering wheels (the rocket and gold-plated bikes are road bikes, drops and all).
 */
const NO_DROPS: ReadonlySet<BikeLook['frame']> = new Set(['track', 'tt', 'mtb', 'chariot', 'penny', 'bmx', 'cruiser', 'recumbent', 'unicycle', 'cart', 'chair', 'bigwheel', 'mower', 'horse', 'hover', 'tub', 'rickshaw', 'warhog', 'snowmobile'])

/** Whether the bars have drops: the track and TT bikes have bullhorns instead, the mountain bike a flat bar. */
export const hasDrops = (frame: BikeLook['frame']): boolean => !NO_DROPS.has(frame)

/** A flat bar, held at its ends: no drops and no tops to move to. */
export const isFlatBar = (frame: BikeLook['frame']): boolean => frame === 'mtb'

/** How far out from the middle the hands rest, m: a flat bar is held wide. */
export const gripHalfWidth = (frame: BikeLook['frame']): number => (isFlatBar(frame) ? 0.31 : 0.2)

/**
 * Where the bars clamp to the stem, from where the hands rest (`hood`, the wrists): ahead of and below the hoods on
 * drops, and under the palms on a flat bar, which rises and sweeps back a little to the grips.
 */
export function barClamp(frame: BikeLook['frame'], hood: THREE.Vector3): THREE.Vector3 {
  return isFlatBar(frame) ? new THREE.Vector3(0, hood.y - 0.03, hood.z + 0.075) : new THREE.Vector3(0, hood.y - 0.01, hood.z - 0.085)
}

/** How far the drops flare out past the hoods on each side, m (a gravel bar's). */
const dropsFlare = (frame: BikeLook['frame']): number => (frame === 'gravel' ? 0.035 : 0)

/**
 * The right or left half of the bars from the stem clamp (`bar`, at x = 0)
 * out and round, for a side `sx`; the hands rest at `hood` whatever the shape.
 */
export function barCurve(frame: BikeLook['frame'], sx: number, bar: THREE.Vector3): THREE.Vector3[] {
  const x = sx * 0.2
  const p = (dx: number, dy: number, dz: number) => new THREE.Vector3(x + sx * dx, bar.y + dy, bar.z + dz)
  // a riser bar out to the grips, a little up and back
  if (isFlatBar(frame)) return [p(0, 0, 0), p(0.06, 0.01, -0.004), p(0.12, 0.015, -0.012), p(0.16, 0.017, -0.017)]
  if (!hasDrops(frame)) return [p(0, 0, 0), p(0, 0, 0.07), p(0, 0.02, 0.13), p(0, 0.06, 0.17)]
  const flare = dropsFlare(frame)
  return [p(0, 0, 0), p(0, 0.005, 0.07), p(flare * 0.3, -0.05, 0.115), p(flare, -0.12, 0.075), p(flare, -0.14, 0)]
}

/** Where a hand holds the drops on side `sx`, on the bend of `barCurve`'s drop; null on bullhorns, which have none. */
export function dropsGrip(frame: BikeLook['frame'], sx: number, bar: THREE.Vector3): THREE.Vector3 | null {
  if (!hasDrops(frame)) return null
  return new THREE.Vector3(sx * (0.205 + dropsFlare(frame)), bar.y - 0.115, bar.z + 0.07)
}

/** How tall a mountain bike tyre's knobs are, m. */
const KNOB = 0.007

/** The knobs round a fat tyre of radius `r` (to the knobs' tips), `fat` thick: a row down the middle and one each side, staggered. */
function knobs(r: number, fat: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const n = 36
  for (let i = 0; i < n; i++) {
    for (const side of [-1, 0, 1]) {
      // the side rows sit between the middle row's knobs, out round the shoulder of the tyre
      const t = ((i + (side === 0 ? 0 : 0.5)) / n) * Math.PI * 2
      const g = new THREE.BoxGeometry(side === 0 ? fat * 0.9 : fat * 0.45, KNOB * 2, 0.016)
      const lean = side * 0.75
      g.rotateZ(-lean)
      const across = side * fat * 0.72
      const out = r - KNOB - fat * (1 - Math.cos(lean)) * 0.9
      g.translate(across, out, 0)
      g.rotateX(t)
      parts.push(g)
    }
  }
  const merged = mergeGeometries(parts)
  for (const g of parts) g.dispose()
  return merged
}

/** A wheel at the origin: tyre, rim (deep or a disc where the look asks), spokes and hub. */
export function buildWheel(look: BikeLook, rear: boolean, r: number, mats: { black: THREE.Material; rim: THREE.Material; metal: THREE.Material }): THREE.Group {
  const w = new THREE.Group()
  const mtb = look.frame === 'mtb'
  const fat = mtb ? 0.029 : look.frame === 'gravel' ? 0.022 : 0.013
  // a knobbly tyre's carcass sits inside its knobs, so it still stands on the ground at r
  const tireR = mtb ? r - KNOB * 0.8 : r
  const tire = new THREE.Mesh(new THREE.TorusGeometry(tireR - fat, fat, 10, 48), mats.black)
  tire.rotation.y = Math.PI / 2
  w.add(tire)
  if (mtb) w.add(new THREE.Mesh(knobs(r, fat), mats.black))
  const disc = look.wheels === 'disc' && rear
  const deep = look.wheels === 'deep' || (look.wheels === 'disc' && !rear)
  if (disc) {
    const face = new THREE.Mesh(new THREE.CircleGeometry(r - fat * 1.6, 48), mats.rim)
    face.material = (mats.rim as THREE.MeshStandardMaterial).clone()
    face.material.side = THREE.DoubleSide
    face.rotation.y = Math.PI / 2
    face.scale.set(1, 1, 1)
    const logo = new THREE.Mesh(new THREE.RingGeometry(r * 0.55, r * 0.62, 40, 1, 0.4, 1.6), new THREE.MeshStandardMaterial({ color: look.trim, roughness: 0.5, side: THREE.DoubleSide }))
    logo.rotation.y = Math.PI / 2
    for (const sx of [-1, 1]) {
      const f = face.clone()
      f.position.x = sx * 0.012
      const l = logo.clone()
      l.position.x = sx * 0.0135
      w.add(f, l)
    }
  } else {
    const rimDepth = deep ? 0.085 : 0.035
    const rim = new THREE.Mesh(new THREE.RingGeometry(tireR - fat * 2 - rimDepth, tireR - fat * 1.5, 48), (mats.rim as THREE.MeshStandardMaterial).clone())
    ;(rim.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide
    rim.rotation.y = Math.PI / 2
    for (const sx of [-1, 1]) {
      const side = rim.clone()
      side.position.x = sx * 0.011
      w.add(side)
    }
    if (deep) {
      const decal = new THREE.Mesh(new THREE.RingGeometry(r - fat * 2 - rimDepth * 0.7, r - fat * 2 - rimDepth * 0.45, 48, 1, 0.3, 1.2), new THREE.MeshStandardMaterial({ color: look.trim, roughness: 0.5, side: THREE.DoubleSide }))
      decal.rotation.y = Math.PI / 2
      for (const sx of [-1, 1]) {
        const d = decal.clone()
        d.position.x = sx * 0.0125
        w.add(d)
      }
    }
    const reach = tireR - fat * 2 - rimDepth
    const spokes: number[] = []
    const n = deep ? 16 : 20
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2
      spokes.push(i % 2 ? 0.025 : -0.025, 0, 0, 0, Math.cos(t) * reach, Math.sin(t) * reach)
    }
    const sg = new THREE.BufferGeometry()
    sg.setAttribute('position', new THREE.Float32BufferAttribute(spokes, 3))
    w.add(new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ color: look.spokes ?? '#c8cbd0' })))
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 12), mats.metal)
  hub.rotation.z = Math.PI / 2
  w.add(hub)
  return w
}

/**
 * A mountain bike's suspension fork, from the bottom of the head tube (`top`) down the steering axis to the front
 * axle: a crown, shiny stanchions, fat lowers in the frame's colour and the brace arching over the tyre.
 */
export function buildSuspensionFork(top: THREE.Vector3, axle: THREE.Vector3, look: BikeLook, mats: { black: THREE.Material; metal: THREE.Material }): THREE.Group {
  const g = new THREE.Group()
  const lowers = new THREE.MeshStandardMaterial({ color: look.trim, roughness: 0.45, metalness: 0.2 })
  const leg = axle.clone().sub(top)
  const along = leg.clone().normalize()
  const len = leg.length()
  const up = new THREE.Vector3(0, 1, 0)
  const piece = (from: THREE.Vector3, to: THREE.Vector3, r: number, mat: THREE.Material) => {
    const d = to.clone().sub(from)
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 14), mat)
    m.position.copy(from).addScaledVector(d, 0.5)
    m.quaternion.setFromUnitVectors(up, d.normalize())
    return m
  }
  const crown = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.03, 0.05), mats.black)
  crown.position.copy(top).addScaledVector(along, 0.015)
  crown.quaternion.setFromUnitVectors(up, along.clone().negate())
  g.add(crown)
  for (const sx of [-1, 1]) {
    const x = new THREE.Vector3(sx * 0.058, 0, 0)
    const a = top.clone().add(x)
    const mid = top.clone().addScaledVector(along, len * 0.42).add(x)
    const end = axle.clone().add(new THREE.Vector3(sx * 0.058, 0, 0))
    g.add(piece(a, mid.clone().addScaledVector(along, 0.03), 0.016, mats.metal), piece(mid, end, 0.022, lowers))
    const dropout = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.04, 0.035), mats.black)
    dropout.position.copy(end)
    g.add(dropout)
  }
  // the brace over the tyre, joining the lowers just below the seals
  const brace = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.009, 8, 20, Math.PI), lowers)
  brace.position.copy(top).addScaledVector(along, len * 0.47)
  brace.quaternion.setFromUnitVectors(up, along.clone().negate())
  g.add(brace)
  return g
}
