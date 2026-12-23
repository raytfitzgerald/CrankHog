// The arena's dragons, one drawing at four ages: the hatchling (all head, a bit of shell still on), the drake, the
// dragon and the elder, gold with a beard and long horns.
import { eye, type Ink, limb, mix, oval, type Mood } from './ink'

interface Scales {
  body: string
  belly: string
  wing: string
  bone: string
  horn: string
  iris: string
  spine: string
}
const GREEN: Scales = { body: '#2fa45e', belly: '#f4e38a', wing: '#1f7f58', bone: '#3fbf74', horn: '#f4efdc', iris: '#b3301e', spine: '#e8a52c' }
const YOUNG: Scales = { ...GREEN, body: '#46b86e', wing: '#e58a3a', bone: '#56c980', spine: '#f0b43a' }
const GOLD: Scales = { body: '#d9a62a', belly: '#fff2cf', wing: '#a83226', bone: '#edc354', horn: '#fff8e4', iris: '#c0261c', spine: '#b83a2a' }

/** A wing: an arm, a wrist with a claw, three fingers and the skin between them. `f`: 1 up, -1 down. */
function wing(k: Ink, x: number, y: number, L: number, f: number, c: Scales, far: boolean): void {
  const up = -1.95 - (far ? -0.22 : 0) + f * 0.36
  const ex = x + Math.cos(up) * L * 0.42
  const ey = y + Math.sin(up) * L * 0.42
  const a2 = up - 0.55 + f * 0.3
  const wx = ex + Math.cos(a2) * L * 0.4
  const wy = ey + Math.sin(a2) * L * 0.4
  const tips = [0, 1, 2, 3].map((i) => {
    const a = a2 - 0.25 - i * (0.52 + f * 0.06)
    const l = L * (0.72 - i * 0.07)
    return [wx + Math.cos(a) * l, wy + Math.sin(a) * l] as const
  })
  const root = [x - L * 0.3, y + L * 0.1] as const
  const ends = [...tips, root]
  let d = `M${x},${y}L${ex},${ey}L${wx},${wy}L${tips[0]![0]},${tips[0]![1]}`
  for (let i = 1; i < ends.length; i++) {
    const [ax, ay] = ends[i - 1]!
    const [bx, by] = ends[i]!
    d += `Q${(ax + bx) / 2 + (wx - (ax + bx) / 2) * 0.32},${(ay + by) / 2 + (wy - (ay + by) / 2) * 0.32} ${bx},${by}`
  }
  const skin = far ? mix(c.wing, '#141a3c', 0.42) : c.wing
  const bone = far ? mix(c.bone, '#141a3c', 0.42) : c.bone
  k.body(`${d}Z`, skin, { depth: 2.2, hi: mix(skin, '#ffffff', 0.18) })
  for (const [tx, ty] of tips) k.line(`M${wx},${wy}Q${(wx + tx) / 2},${(wy + ty) / 2 - L * 0.03} ${tx},${ty}`, bone, L * 0.034)
  k.body(limb([[x, y, L * 0.075], [ex, ey, L * 0.055], [wx, wy, L * 0.04]]), bone, { depth: 1.1, edge: true })
  k.body(`M${wx - 1.4},${wy + 0.6}L${wx + 2.6},${wy - 4.4}L${wx + 1.8},${wy + 1}Z`, c.horn, { depth: 0.6 })
}

function claws(k: Ink, x: number, y: number, c: Scales, s: number): void {
  for (let i = 0; i < 3; i++) k.body(`M${x + i * 2.5 * s},${y - 1.6 * s}q${2.6 * s},${0.2 * s} ${3 * s},${2.2 * s}q${-2 * s},${0.3 * s} ${-3.4 * s},${-0.4 * s}Z`, c.horn, { depth: 0.5 })
}

/** The head, its neck's end at (0, 0), looking right. */
function head(k: Ink, m: Mood, c: Scales, age: 0 | 1 | 2 | 3): void {
  const jaw = m.hurt ? 2.6 : 0.8 + Math.max(0, Math.sin(m.t * 1.3)) * 0.8
  const horn = 9 + age * 4
  const far = mix(c.horn, '#141a3c', 0.35)
  k.body(`M1,-8Q${-horn * 0.5},${-10 - horn * 0.3} ${-horn},${-9 - horn * 0.62}Q${-horn * 0.35},${-15 - horn * 0.1} 5,-10Z`, far, { depth: 1 })
  // lower jaw, then the mouth, then the snout over them
  k.at(4, 1, jaw * 0.09, () => {
    k.body('M-3,-1Q8,1 17,0.4Q18.6,2.4 15,3.4Q5,6.4 -4,4Z', mix(c.body, '#141a3c', 0.18), { depth: 1.4 })
    k.body('M10,0.8l1,-2.8l1.4,2.8Z', '#ffffff', { depth: 0, outline: false })
  })
  if (age === 3) {
    k.body(`M4,5Q6,${13 + Math.sin(m.t * 2) * 1} 1,18Q1,11 -2,5Z`, '#f6f1e2', { depth: 1.2 })
    k.body(`M10,5Q11,${11 + Math.sin(m.t * 2 + 1)} 7,15Q7,9 6,5Z`, '#f6f1e2', { depth: 1.2 })
  }
  k.body('M-8,-2C-8,-10 -1,-14 6,-12.6C10,-11.6 12,-8.6 16,-7.8C21,-7.4 24,-5.4 24,-2.4C24,0.8 20,1.8 14,1.6C6,2.4 0,5 -4,4.4C-7,3.6 -8,1 -8,-2Z', c.body, { depth: 2.5 })
  k.line('M22,0.2Q14,1.4 7,0.4', mix(c.body, '#0b1428', 0.6), 1)
  k.mark('M15.4,1.2l1,2.6l1.2,-2.7ZM19.6,0.8l0.8,2.1l1,-2.3Z', '#ffffff')
  k.mark(oval(20.4, -5, 1.2, 0.8), mix(c.body, '#0b1428', 0.7))
  // cheek frill and the near horn
  k.body('M-3,-4L-13,-6.6L-7.4,-1.6L-13,2.6L-4,3Z', c.spine, { depth: 1.1, edge: true })
  k.body(`M4,-10.6Q${-horn * 0.4},${-13 - horn * 0.35} ${-horn * 0.85},${-12 - horn * 0.8}Q${-horn * 0.2},${-19 - horn * 0.2} 8.6,-11.4Z`, c.horn, { depth: 1.4, lo: '#b9a67c' })
  eye(k, 7.4, -6.6, 3, m, { iris: c.iris, white: '#ffe98a', lid: mix(c.body, '#141a3c', 0.18), brow: age ? 0.5 : 0.1 })
}

function grown(k: Ink, m: Mood, c: Scales, age: 1 | 2 | 3): void {
  const speed = [0, 4.2, 3.2, 2.6][age]!
  const f = Math.sin(m.t * speed)
  const y = -30 - Math.sin(m.t * speed - 0.6) * 2
  const L = [0, 37, 44, 50][age]!
  const dark = mix(c.body, '#141a3c', 0.32)
  wing(k, 5, y - 8, L * 0.94, f, c, true)
  // tail, with a spade on it
  const w = Math.sin(m.t * 2) * 3
  const tip = [-50, y - 1 + w] as const
  k.at(tip[0], tip[1], -0.35 + w * 0.05, () => k.body('M3,2Q-5,9 -15,0Q-5,-9 3,-2Q0,0 3,2Z', c.spine, { depth: 1.4 }))
  k.body(limb([[-10, y + 2, 8.6], [-24, y + 8, 6], [-38, y + 6 + w * 0.4, 3.6], [-50, y - 1 + w, 1.4]]), c.body, { depth: 2.4 })
  // far legs
  k.body(limb([[-6, y + 7, 5], [-10, y + 15, 3.4], [-7, y + 20, 2.6]]), dark, { depth: 1.4 })
  k.body(limb([[12, y + 6, 4], [15, y + 13, 2.8], [18, y + 16, 2.2]]), dark, { depth: 1.4 })
  // spines down the back
  for (let i = 0; i < 6; i++) {
    const x = -30 + i * 6.6
    const by = y + 1 - Math.sin(((i + 1) / 7) * Math.PI) * 9 + (i < 2 ? 3 - i * 2 : 0)
    k.body(`M${x - 3},${by + 3}L${x - 3.4},${by - 5}L${x + 4},${by + 2}Z`, c.spine, { depth: 1 })
  }
  k.body(`M-20,${y + 3}C-18,${y - 9} 0,${y - 14} 13,${y - 10}C22,${y - 6} 21,${y + 7} 11,${y + 11}C-1,${y + 15} -18,${y + 13} -20,${y + 3}Z`, c.body, { depth: 3.6 })
  // neck and its plates
  const neck = Math.sin(m.t * 1.6) * 1.2
  k.body(limb([[11, y - 1, 9.5], [20, y - 10, 7], [22, y - 20, 5.6], [26 + neck, y - 27, 5.4]]), c.body, { depth: 2.6 })
  k.body(`M-10,${y + 12}C2,${y + 14.6} 15,${y + 11} 20,${y + 1}C25,${y - 6} 27,${y - 12} 27.4,${y - 20}L23.6,${y - 20}C22,${y - 11} 16,${y - 3} 11,${y + 3}C6,${y + 8} -2,${y + 9} -10,${y + 12}Z`, c.belly, { depth: 1.6, outline: false, lo: mix(c.belly, '#7a4a1e', 0.4) })
  k.line(`M22.8,${y - 15}l4.6,0.8M20.6,${y - 9.6}l5,1.6M17,${y - 4.4}l4.8,2.6M12.6,${y + 1}l4.4,3.8M7,${y + 5.4}l3,4.8M0,${y + 8.6}l1.6,4.4`, mix(c.belly, '#7a4a1e', 0.55), 1)
  for (let i = 0; i < 3; i++) k.body(`M${14 + i * 2.6},${y - 13 - i * 6}l-7,-3.4l5.4,-2.4Z`, c.spine, { depth: 0.9 })
  // near legs
  k.body(limb([[-9, y + 5, 7], [-15, y + 13, 4.4], [-11, y + 20, 3]]), c.body, { depth: 1.8, edge: true })
  claws(k, -11, y + 22.4, c, 0.9)
  k.body(limb([[8, y + 6, 5], [9, y + 14, 3.4], [13, y + 18, 2.6]]), c.body, { depth: 1.6, edge: true })
  claws(k, 13, y + 20, c, 0.8)
  k.at(28 + neck, y - 31, 0.08 + neck * 0.03, () => head(k, m, c, age), 1 + age * 0.03)
  wing(k, 2, y - 8, L, f, c, false)
}

export const drake = (k: Ink, m: Mood): void => grown(k, m, YOUNG, 1)
export const dragon = (k: Ink, m: Mood): void => grown(k, m, GREEN, 2)
export const elder = (k: Ink, m: Mood): void => grown(k, m, GOLD, 3)

export function hatchling(k: Ink, m: Mood): void {
  const c = YOUNG
  const b = Math.sin(m.t * 3.2) * 0.7
  const w = Math.sin(m.t * 5) * 3
  const f = Math.sin(m.t * 6)
  wing(k, -4, -20, 15, f, c, true)
  k.at(-29, -10 - w * 0.5, -0.5, () => k.body('M2,1.4Q-3,6 -9,0Q-3,-6 2,-1.4Z', c.spine, { depth: 1 }))
  k.body(limb([[-8, -10, 7.4], [-18, -7, 4.4], [-29, -10 - w * 0.5, 1.4]]), c.body, { depth: 2 })
  k.body(limb([[6, -8, 4.6], [8, -2.6, 3.4]]), mix(c.body, '#141a3c', 0.3), { depth: 1.2 })
  k.body(`M-14,-12C-14,-22 -5,${-27 - b} 4,-26C12,-24 14,-15 11,-8C7,-1.6 -6,-1 -11,-5C-13,-7 -14,-9 -14,-12Z`, c.body, { depth: 3 })
  k.body('M-3,-3C5,-2 11,-6 12.4,-13C12,-18 10,-21 8,-22C7,-14 3,-7 -3,-3Z', c.belly, { depth: 1.4, outline: false, lo: mix(c.belly, '#7a4a1e', 0.4) })
  k.body(limb([[-6, -9, 5.8], [-7, -2.8, 4]]), c.body, { depth: 1.6, edge: true })
  claws(k, -7, 1, c, 0.8)
  claws(k, 7, 0.6, c, 0.7)
  wing(k, -5, -20, 17, f, c, false)
  k.at(7, -32 - b, Math.sin(m.t * 1.6) * 0.05, () => {
    head(k, m, c, 0)
    // the last of its egg
    k.body('M-9.6,-9C-9,-19 9,-21 13,-11L9.6,-12.6L6.4,-8.8L2.4,-12.4L-1.6,-8.2L-5.2,-11.6Z', '#f3ead2', { depth: 1.7, lo: '#c3b48e' })
    k.mark(`${oval(0, -15.2, 1.7, 1.3)}${oval(6.4, -14.6, 1.2, 1)}${oval(-5, -12.8, 1, 0.8)}`, '#7cc79a')
  }, 1.28)
}
