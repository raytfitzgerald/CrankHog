import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// The parts that make a road bike look like one up close: a shaped saddle on its rails, brake hoods with levers, a
// chainring, chain, sprockets and derailleur, a bottle on the down tube and a bike computer. What's one colour is one
// mesh. Bike space: metres, Y up, facing +Z.

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const UP = V(0, 1, 0)

/** Parts of one material, made one mesh. */
function one(parts: THREE.BufferGeometry[], mat: THREE.Material): THREE.Mesh {
  const flat = parts.map((g) => {
    const f = g.index ? g.toNonIndexed() : g
    f.deleteAttribute('uv')
    return f
  })
  const m = new THREE.Mesh(mergeGeometries(flat)!, mat)
  for (const g of [...parts, ...flat]) g.dispose()
  return m
}

interface Section {
  at: THREE.Vector3
  /** Half its width, its height over the middle and its depth under it, m. */
  rx: number
  up: number
  down: number
}

/** A smooth shape through cross-sections along Z, each a rounded box. */
function loft(sections: readonly Section[], round = 18): THREE.BufferGeometry {
  const pos: number[] = []
  const idx: number[] = []
  const pull = (c: number) => Math.sign(c) * Math.abs(c) ** 0.83
  for (const { at, rx, up, down } of sections)
    for (let k = 0; k < round; k++) {
      const a = (k / round) * Math.PI * 2
      const s = pull(Math.sin(a))
      pos.push(at.x + pull(Math.cos(a)) * rx, at.y + s * (s > 0 ? up : down), at.z)
    }
  for (let i = 0; i < sections.length - 1; i++)
    for (let k = 0; k < round; k++) {
      const [a, b] = [i * round + k, i * round + ((k + 1) % round)]
      idx.push(a, b, a + round, b, b + round, a + round)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

const pipe = (points: THREE.Vector3[], r: number, steps: number, sides = 6, closed = false) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed, closed ? 'catmullrom' : 'centripetal', 0.1), steps, r, sides, closed)

/** A saddle whose top is at `top`: wide wings at the back, a slim nose, on two rails. */
export function buildSaddle(top: THREE.Vector3, black: THREE.Material, metal: THREE.Material): THREE.Mesh[] {
  const o = top.clone().add(V(0, -0.014, 0.005))
  const s = (z: number, rx: number, h: number): Section => ({ at: V(o.x, o.y + (z < -0.06 ? (0.012 * (-0.06 - z)) / 0.06 : 0), o.z + z), rx, up: h * 0.65, down: h })
  const shell = loft([s(-0.125, 0.01, 0.004), s(-0.12, 0.056, 0.014), s(-0.09, 0.071, 0.02), s(-0.05, 0.064, 0.021), s(0, 0.036, 0.02), s(0.06, 0.021, 0.018), s(0.12, 0.018, 0.015), s(0.135, 0.012, 0.01), s(0.138, 0.002, 0.003)])
  const rails = [-1, 1].map((sx) => pipe([V(sx * 0.02, -0.018, -0.09), V(sx * 0.022, -0.043, -0.04), V(sx * 0.022, -0.043, 0.03), V(sx * 0.012, -0.018, 0.1)].map((p) => p.add(o)), 0.0036, 14))
  return [one([shell], black), one(rails, metal)]
}

/** The brake hoods on drop bars clamped at `bar`, their levers curving down in front. */
export function buildHoods(bar: THREE.Vector3, black: THREE.Material): THREE.Mesh {
  const parts: THREE.BufferGeometry[] = []
  for (const sx of [-1, 1]) {
    const s = (z: number, rx: number, up: number): Section => ({ at: V(sx * 0.2, bar.y + 0.012 + (z > 0.05 ? 0.012 : 0), bar.z + 0.05 + z), rx, up, down: 0.018 })
    parts.push(loft([s(-0.02, 0.012, 0.012), s(0, 0.016, 0.017), s(0.04, 0.016, 0.018), s(0.07, 0.017, 0.026), s(0.088, 0.013, 0.032), s(0.096, 0.003, 0.01)], 14))
    parts.push(pipe([V(sx * 0.2, bar.y + 0.005, bar.z + 0.128), V(sx * 0.205, bar.y - 0.04, bar.z + 0.14), V(sx * 0.21, bar.y - 0.1, bar.z + 0.12)], 0.006, 10))
  }
  return one(parts, black)
}

/** How far out from the middle the chain runs, m (the rider's right). */
export const CHAIN_X = -0.066
const RING_R = 0.098

/** The chainring, for the crankset to carry round: a toothed ring on five arms. */
export function buildChainring(metal: THREE.Material): THREE.Mesh {
  const parts: THREE.BufferGeometry[] = []
  const ring = new THREE.CylinderGeometry(RING_R, RING_R, 0.003, 44, 1, true)
  const faces = [-1, 1].map((s) => new THREE.RingGeometry(0.078, RING_R, 44).rotateX((s * Math.PI) / 2).translate(0, -s * 0.0015, 0))
  parts.push(ring, ...faces)
  for (let i = 0; i < 5; i++) parts.push(new THREE.BoxGeometry(0.014, 0.004, 0.082).translate(0, 0, 0.041).rotateY((i / 5) * Math.PI * 2))
  for (const g of parts) g.rotateZ(Math.PI / 2).translate(CHAIN_X, 0, 0)
  return one(parts, metal)
}

/** The chain from the chainring round `bb` to the back wheel on `axle`; `geared` with a stack of sprockets and a derailleur. */
export function buildDrivetrain(bb: THREE.Vector3, axle: THREE.Vector3, geared: boolean, metal: THREE.Material, black: THREE.Material): THREE.Mesh[] {
  const steel: THREE.BufferGeometry[] = []
  const dark: THREE.BufferGeometry[] = []
  const disc = (r: number, w: number, x: number, y: number, z: number, sides = 28) => new THREE.CylinderGeometry(r, r, w, sides).rotateZ(Math.PI / 2).translate(x, y, z)
  const sprockets = geared ? 8 : 1
  for (let k = 0; k < sprockets; k++) steel.push(disc(geared ? 0.026 + k * 0.0046 : 0.033, 0.0022, CHAIN_X + 0.006 + k * 0.0035, axle.y, axle.z))
  const line: THREE.Vector3[] = []
  for (let i = 0; i <= 8; i++) {
    const t = Math.PI * (0.5 - i / 8)
    line.push(V(CHAIN_X, bb.y + Math.sin(t) * RING_R, bb.z + Math.cos(t) * RING_R))
  }
  const X = CHAIN_X
  const back = geared ? 0.043 : 0.034
  if (geared) {
    const low = V(X, axle.y - 0.115, axle.z + 0.028)
    const high = V(X, axle.y - 0.066, axle.z + 0.02)
    line.push(V(X, low.y - 0.012, low.z + 0.01), V(X, low.y, low.z - 0.016), V(X, (low.y + high.y) / 2, high.z + 0.004), V(X, high.y + 0.01, high.z + 0.014), V(X, axle.y - 0.038, axle.z - 0.012))
    for (const p of [low, high]) dark.push(disc(0.0125, 0.006, X, p.y, p.z, 14))
    const cage = new THREE.CapsuleGeometry(0.009, 0.055, 3, 8).scale(0.35, 1, 1)
    dark.push(cage.translate(X - 0.008, (low.y + high.y) / 2, (low.z + high.z) / 2), new THREE.BoxGeometry(0.02, 0.03, 0.04).translate(X - 0.006, high.y + 0.018, high.z - 0.012))
  } else line.push(V(X, axle.y - back, axle.z))
  line.push(V(X, axle.y, axle.z - back), V(X, axle.y + back, axle.z))
  steel.push(pipe(line, 0.0036, 120, 5, true))
  return [one(steel, metal), ...(dark.length ? [one(dark, black)] : [])]
}

/** A bottle in its cage on the down tube, from `bb` up toward `head`. */
export function buildBottle(bb: THREE.Vector3, head: THREE.Vector3, colour: string, black: THREE.Material): THREE.Group {
  const g = new THREE.Group()
  const lathe = (p: [number, number][]) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 20)
  const body = lathe([[0, 0], [0.033, 0], [0.036, 0.008], [0.036, 0.1], [0.031, 0.11], [0.036, 0.12], [0.036, 0.146]])
  const cap = lathe([[0.036, 0.146], [0.034, 0.153], [0.018, 0.162], [0.011, 0.166], [0.011, 0.182], [0, 0.183]])
  const cage = [0.03, 0.085].map((y) => new THREE.TorusGeometry(0.0385, 0.0022, 5, 20).rotateX(Math.PI / 2).translate(0, y, 0))
  g.add(new THREE.Mesh(body, new THREE.MeshStandardMaterial({ color: colour, roughness: 0.4 })), one([cap, ...cage], black))
  const along = head.clone().sub(bb).normalize()
  g.position.copy(bb).addScaledVector(along, 0.12).add(V(0, along.z, -along.y).multiplyScalar(0.062))
  g.quaternion.setFromUnitVectors(UP, along)
  return g
}

/** A bike computer out in front of the stem, its screen lit. */
export function buildComputer(bar: THREE.Vector3, black: THREE.Material): THREE.Group {
  const g = new THREE.Group()
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 0.058), new THREE.MeshStandardMaterial({ color: '#9fb4bd', roughness: 0.25 }))
  screen.rotation.x = -Math.PI / 2
  screen.position.y = 0.0066
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.078), black), screen)
  g.position.set(0, bar.y + 0.022, bar.z + 0.055)
  g.rotation.x = 0.14
  return g
}
