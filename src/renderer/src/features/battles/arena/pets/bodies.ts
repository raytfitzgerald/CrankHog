// The bodies of the wild Hoggeymon (dex/text-wild.ts): jellies, crocs, bats, golems, sea serpents and the rest, on the
// same 32-square grid as parts.ts (feet on row 30, facing right), which draws each one's face and features on top.
import { eye, type Ink, limb, mix, type Mood, oval } from './ink'

/** Where the head is, for the face and whatever is worn on it. */
export interface Head {
  x: number
  y: number
  r: number
}

export interface BodyKit {
  readonly k: Ink
  readonly m: Mood
  /** Its breathing, up and down. */
  readonly bob: number
  readonly main: string
  readonly accent: string
  readonly dark: string
  readonly light: string
  readonly lid: string
}

export interface WildBody {
  /** Where a tail joins on. */
  readonly back: readonly [number, number]
  /** The row its back is on. */
  readonly top: number
  readonly flies?: boolean
  /** Its drawing has its own eyes. */
  readonly ownEyes?: boolean
  /** The row a crown or a cap sits on, where that isn't the top of the face. */
  readonly wear?: number
  readonly draw: (b: BodyKit) => Head
}

const NIGHT = '#0b1428'
const BONE = '#f4f1e6'

const foot = (b: BodyKit, x: number, y0: number, y1: number, r: number, c: string, i: number) => {
  const lift = Math.max(0, Math.sin(b.m.t * 5 + i * 1.7)) * 0.6
  b.k.body(
    limb([
      [x, y0, r],
      [x + 0.4, y1 - r * 0.8 - lift, r * 0.92],
    ]),
    c,
    { depth: 0.6 },
  )
}
const lit = (b: BodyKit, depth = 1.2) => ({ depth, hi: b.light, lo: b.dark })
const stalkEye = (b: BodyKit, x0: number, y0: number, x: number, y: number, r = 1.3) => {
  b.k.body(
    limb([
      [x0, y0, 0.8],
      [x, y, 0.7],
    ]),
    b.main,
    { depth: 0.3 },
  )
  b.k.body(oval(x, y, r + 0.5), b.main, { depth: 0.4 })
  eye(b.k, x + 0.2, y, r, b.m, { lid: b.lid })
}
/** A pincer, opening and shutting, its hinge at (x, y). */
const claw = (b: BodyKit, x: number, y: number, size: number, turn: number, mirror = 1) => {
  const open = 0.18 + Math.max(0, Math.sin(b.m.t * 3 + x)) * 0.22
  b.k.at(
    x,
    y,
    turn,
    () => {
      b.k.at(0, 0, open, () => b.k.body('M-1.4,0C0,2.6 4,3.2 6.6,0.4C4.4,0.8 2.4,0.4 0.6,-0.8Z', b.main, { depth: 0.7, hi: b.light, lo: b.dark }))
      b.k.at(0, 0, -open, () => b.k.body('M-1.6,0.6C-1.4,-3.4 3.4,-4.8 7,-1.2C4.6,-1.6 2.6,-1 0.8,0.8Z', b.main, { depth: 0.8, hi: b.light, lo: b.dark }))
    },
    size * mirror,
    size,
  )
}

export const WILD_BODIES: Readonly<Record<string, WildBody>> = {
  jelly: {
    back: [8, 15],
    top: 6,
    flies: true,
    draw: (b) => {
      const { k, m, bob } = b
      for (let i = 0; i < 6; i++) {
        const x = 8.5 + i * 3
        const w = Math.sin(m.t * 2.6 + i) * 1.6
        const pts: [number, number, number][] = [
          [x, 14, 1.2],
          [x + w * 0.6, 20, 1],
          [x - w, 25 + (i % 2) * 3, 0.5],
        ]
        k.body(limb(pts), i % 2 ? b.accent : b.dark, { depth: 0.4 })
      }
      const p = 1 + Math.sin(m.t * 3) * 0.03
      k.at(16, 15 + bob, 0, () => k.body('M-10.5,1C-11,-11.5 11,-11.5 10.5,1Q8,3.6 5.2,1.4Q2.6,3.8 0,1.4Q-2.6,3.8 -5.2,1.4Q-8,3.6 -10.5,1Z', b.main, lit(b, 1.6)), p, 2 - p)
      k.mark(oval(11, 8.4 + bob, 2.6, 1.3), '#ffffff', 0.45)
      return { x: 17, y: 11.5 + bob, r: 6 }
    },
  },
  ray: {
    back: [7, 19],
    top: 11,
    flies: true,
    draw: (b) => {
      const { k, m, bob } = b
      const flap = Math.sin(m.t * 2.6) * 1.6
      k.line(`M8,${19 + bob}Q2,${20 + flap} -3,${24 + flap}`, b.dark, 1.2)
      k.body(`M22,${20 + bob}C22,${26 - flap} 18,${30 - flap} 13,${30 - flap}C13,26 11,23 9,${20 + bob}Z`, b.dark, { depth: 0.8 })
      k.body(`M31,${18 + bob}C28,${13 + bob} 22,${12 + bob} 19,${13 + bob}C15,${5 + flap} 9,${2 + flap} 3,${3 + flap}C7,8 7,13 7,${18 + bob}C10,${23 + bob} 17,${24 + bob} 23,${23 + bob}C28,${23 + bob} 31,${21 + bob} 31,${18 + bob}Z`, b.main, lit(b, 1.5))
      k.mark(`M30,${20 + bob}C26,${23 + bob} 18,${23.4 + bob} 12,${21.6 + bob}C18,${22 + bob} 25,${21 + bob} 30,${20 + bob}Z`, b.accent)
      for (const [x, y] of [
        [12, 10],
        [15, 14],
        [11, 16],
      ] as const)
        k.mark(oval(x, y + bob, 1.1, 0.9), b.accent, 0.8)
      return { x: 25, y: 17 + bob, r: 4.4 }
    },
  },
  squid: {
    back: [3, 14],
    top: 10,
    flies: true,
    draw: (b) => {
      const { k, m, bob } = b
      for (let i = 0; i < 6; i++) {
        const w = Math.sin(m.t * 3 + i * 1.1) * 1.8
        k.body(
          limb([
            [19 + (i % 3), 19 + bob, 1.5],
            [23 + i * 0.7, 24 + w * 0.4 - (i % 2), 1.2],
            [19 + i * 2.4, 29 + w * 0.5 - i * 0.7, 0.6],
          ]),
          i % 2 ? b.dark : b.main,
          { depth: 0.4 },
        )
      }
      const fl = Math.sin(m.t * 5) * 0.8
      k.body(`M7,${11 + bob}L1,${5 + fl}Q-1,${11 + bob} 3,${14 + bob}Q-1,${19 + bob} 3,${22 - fl}L9,${19 + bob}Z`, b.accent, { depth: 0.7 })
      k.body(
        limb([
          [3, 12 + bob, 1.4],
          [8, 13.5 + bob, 5],
          [15, 15 + bob, 6.4],
          [21, 17 + bob, 5.2],
        ]),
        b.main,
        lit(b, 1.4),
      )
      return { x: 20, y: 16 + bob, r: 5.4 }
    },
  },
  frog: {
    back: [5, 22],
    top: 15,
    ownEyes: true,
    draw: (b) => {
      const { k, m, bob } = b
      const croak = Math.max(0, Math.sin(m.t * 2.2)) * 1.4
      k.body(oval(6.5, 29, 4.2, 1.2), b.dark, { depth: 0.3 })
      k.body(oval(12.5, 21.5 + bob, 9, 6.8), b.main, lit(b, 1.4))
      k.body(oval(8, 25, 5.4, 4.2), b.main, { depth: 1, edge: true, hi: b.light, lo: b.dark })
      foot(b, 19, 22, 29.4, 1.6, b.main, 1)
      k.body(oval(20.6, 29.2, 3, 1), b.main, { depth: 0.3 })
      k.body(oval(20, 21.8 + bob, 5.4 + croak * 0.4, 3.6 + croak), b.accent, { depth: 0.6 })
      k.body(oval(20.5, 17.5 + bob, 7.4, 5), b.main, lit(b, 1.2))
      for (const x of [17.6, 23.8]) {
        k.body(oval(x, 12.6 + bob, 2.6), b.main, { depth: 0.6 })
        eye(k, x + 0.3, 12.5 + bob, 1.7, m, { lid: b.lid })
      }
      k.line(`M14.4,${18.6 + bob}Q20.5,${22 + bob} 27.2,${17.8 + bob}`, NIGHT, 0.6)
      return { x: 20.5, y: 16 + bob, r: 6 }
    },
  },
  croc: {
    back: [3, 23],
    top: 17,
    draw: (b) => {
      const { k, m, bob } = b
      const sw = Math.sin(m.t * 2.4) * 1.2
      foot(b, 9, 23, 30, 1.7, b.dark, 0)
      foot(b, 19, 23, 30, 1.7, b.dark, 1)
      for (let x = 2; x < 21; x += 2.6) k.body(`M${x},${19.6 + bob}l1.2,-3.4l1.4,3.2Z`, b.accent, { depth: 0.3 })
      k.body(
        limb([
          [-2, 26 + sw, 0.4],
          [4, 24 + bob, 2.2],
          [11, 22 + bob, 4.4],
          [18, 21.6 + bob, 4.2],
          [22, 20 + bob, 3.6],
        ]),
        b.main,
        lit(b, 1.3),
      )
      foot(b, 12, 24, 30, 1.8, b.main, 2)
      foot(b, 21, 23.5, 30, 1.8, b.main, 3)
      const gape = m.hurt ? 1.6 : Math.max(0, Math.sin(m.t * 1.7)) * 1.2
      k.body(`M21,${21 + bob}L31,${22.6 + bob + gape}Q32,${24 + bob + gape} 30,${24.4 + bob + gape}L20,${24 + bob}Z`, b.accent, { depth: 0.6 })
      k.body(`M19,${15.4 + bob}Q24,${13.4 + bob} 26.4,${17.4 + bob}L32,${18.6 + bob}Q33.6,${20.4 + bob} 32,${21.6 + bob}L20,${22.4 + bob}Z`, b.main, lit(b, 1))
      for (let i = 0; i < 4; i++) k.mark(`M${23.4 + i * 2.2},${21.8 + bob}l0.8,1.9l0.8,-1.9Z`, BONE)
      k.mark(oval(31.4, 19.2 + bob, 0.5), NIGHT)
      return { x: 22, y: 17.4 + bob, r: 3.6 }
    },
  },
  crab: {
    back: [7, 22],
    top: 17,
    ownEyes: true,
    draw: (b) => {
      const { k, m, bob } = b
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++) {
          const st = Math.max(0, Math.sin(m.t * 6 + i * 2 + s)) * 1.2
          k.line(`M${16 + s * 6},${23 + bob}L${16 + s * (11 + i * 1.6)},${21 + i * 1.6 + bob}L${16 + s * (12 + i * 1.2)},${29.6 - st}`, NIGHT, 2.3)
          k.line(`M${16 + s * 6},${23 + bob}L${16 + s * (11 + i * 1.6)},${21 + i * 1.6 + bob}L${16 + s * (12 + i * 1.2)},${29.4 - st}`, b.dark, 1.2)
        }
      claw(b, 6, 16 + bob, 1.05, 0.5, -1)
      k.body(`M4,${22 + bob}C5,${14.6 + bob} 27,${14.6 + bob} 28,${22 + bob}C26,${29 + bob} 6,${29 + bob} 4,${22 + bob}Z`, b.main, lit(b, 1.6))
      claw(b, 26, 17 + bob, 1.35, -0.7)
      stalkEye(b, 13.6, 17 + bob, 13, 12.6 + bob, 1.5)
      stalkEye(b, 19, 17 + bob, 19.8, 12.6 + bob, 1.5)
      k.line(`M12,${23.4 + bob}Q16.4,${25.6 + bob} 21,${23 + bob}`, NIGHT, 0.6)
      return { x: 16.5, y: 18 + bob, r: 5 }
    },
  },
  snail: {
    back: [4, 27],
    top: 10,
    ownEyes: true,
    draw: (b) => {
      const { k, m, bob } = b
      const cr = Math.sin(m.t * 2) * 0.6
      k.body(`M${1 + cr},30Q3,25.4 11,25.6H20Q22,19 24.6,${16.6 + bob}Q28.6,${15.4 + bob} 29.4,${19 + bob}Q29.6,25 26.8,30Z`, b.accent, { depth: 1, lo: mix(b.accent, NIGHT, 0.3) })
      k.body(oval(11.6, 18.2 + bob * 0.5, 9.4, 9), b.main, lit(b, 1.7))
      k.line(`M11.6,${18.4 + bob * 0.5}q2.2,-2.6 3.6,0.6q0.4,4 -3.8,4q-5.2,-0.4 -5,-5.4q0.8,-5.6 6.6,-5.4q5.8,0.8 6,6.4`, b.dark, 1.2)
      stalkEye(b, 25.4, 17.6 + bob, 23.6 + cr * 0.4, 10.6 + bob)
      stalkEye(b, 27.6, 17.6 + bob, 28.8 + cr * 0.4, 11.4 + bob)
      k.line(`M26.6,${22 + bob}q1.6,0.8 2.8,-0.4`, NIGHT, 0.5)
      return { x: 26.4, y: 19 + bob, r: 3.4 }
    },
  },
  bat: {
    back: [11, 18],
    top: 11,
    flies: true,
    draw: (b) => {
      const { k, m, bob } = b
      const flap = Math.sin(m.t * 6) * 0.28
      const wing = 'M0,0C-4,-9 -8,-11 -12.6,-8.4C-11,-6 -11,-3 -11,0C-9.4,-2 -8,-1 -7,2C-5,0 -3,1 -1,5Z'
      k.at(12.5, 15 + bob, -flap, () => k.body(wing, b.accent, { depth: 1 }))
      k.at(20.5, 15 + bob, flap, () => k.body(wing, b.accent, { depth: 1 }), -1, 1)
      k.line(`M14.6,${20 + bob}v3M18.6,${20 + bob}v3`, NIGHT, 1.1)
      k.body(oval(16.5, 16 + bob, 6, 5.8), b.main, lit(b, 1.3))
      k.mark(`M17.6,${19.2 + bob}l0.7,2l0.8,-2ZM20,${19 + bob}l0.7,1.9l0.7,-2.1Z`, BONE)
      return { x: 17, y: 15 + bob, r: 5.4 }
    },
  },
  worm: {
    back: [9, 26],
    top: 11,
    draw: (b) => {
      const { k, m, bob } = b
      const sw = Math.sin(m.t * 1.8) * 1.2
      const pts: [number, number, number][] = [
        [11, 27.4, 4.4],
        [10.6, 25, 4.6],
        [12 + sw * 0.4, 18, 4.3],
        [18 + sw, 12.4 + bob, 4],
      ]
      k.body(limb(pts), b.main, lit(b, 1.3))
      for (const [x, y, a] of [
        [11, 26, 0],
        [11.2, 22.4, 0.1],
        [12.6 + sw * 0.4, 18.4, 0.5],
        [15 + sw * 0.6, 15, 0.9],
      ] as const)
        k.at(x, y, a, () => k.line('M-4,0Q0,1.6 4,0', b.accent, 0.9))
      k.body(oval(20.4 + sw, 11.6 + bob, 5.2, 4.8), b.main, lit(b))
      k.body('M-2,30.6Q0,26.6 5,27Q11,24.8 17,27Q23,26.2 26,30.6Q12,33.4 -2,30.6Z', '#6b4c33', { depth: 0.8 })
      k.mark(oval(5, 28.8, 1, 0.7), '#8d6847')
      k.mark(oval(17, 28.6, 1.2, 0.7), '#8d6847')
      return { x: 20.8 + sw, y: 11.4 + bob, r: 5 }
    },
  },
  shroom: {
    back: [9, 24],
    top: 9,
    wear: 7.4,
    draw: (b) => {
      const { k, bob } = b
      k.body(oval(12, 29, 2.6, 1.2), b.dark, { depth: 0.3 })
      k.body(oval(20.4, 29, 2.6, 1.2), b.dark, { depth: 0.3 })
      k.body('M10,17C8.6,22 8.4,26 10,29H22.4C24,26 23.8,22 22,17Z', b.accent, { depth: 1.2, lo: mix(b.accent, NIGHT, 0.28) })
      k.body(`M1.6,${18 + bob}C2,${4 + bob} 30,${4 + bob} 30.6,${18 + bob}C24,${21.4 + bob} 8,${21.4 + bob} 1.6,${18 + bob}Z`, b.main, lit(b, 1.8))
      for (const [x, y, r] of [
        [8, 14, 2],
        [15, 10, 2.4],
        [22.6, 13.4, 1.9],
        [27, 16.8, 1.1],
      ] as const)
        k.mark(oval(x, y + bob, r, r * 0.8), b.light)
      return { x: 16.6, y: 24, r: 4.4 }
    },
  },
  golem: {
    back: [7, 17],
    top: 10,
    draw: (b) => {
      const { k, m, bob } = b
      const sw = Math.sin(m.t * 1.8) * 0.8
      k.body(`M24,${12 + bob}L30,${15 + bob}L32,${22 + sw}L29,${27 + sw}L25,${24 + sw}L25,${18 + bob}Z`, b.dark, { depth: 0.8 })
      k.body('M8,22L14.6,23L14,30H7Z', b.dark, { depth: 0.6 })
      k.body('M17,23L24,22L25,30H17.6Z', b.main, { depth: 0.8 })
      k.body(`M5.6,${13 + bob}L12,${8 + bob}L23,${8.6 + bob}L27,${14 + bob}L24,${23.4 + bob}L10,${24 + bob}Z`, b.main, lit(b, 1.6))
      k.line(`M11,${11 + bob}l3,4l-2,4M21,${20 + bob}l-3,-2`, b.dark, 0.7)
      k.body(`M7,${12 + bob}L1.6,${15 + bob}L-0.6,${22 - sw}L1,${28 - sw}L7,${28 - sw}L7.6,${21 - sw}L10,${17 + bob}Z`, b.main, { depth: 1.2, edge: true, hi: b.light, lo: b.dark })
      k.body(`M14.4,${5 + bob}L18,${2 + bob}L23.6,${3 + bob}L25,${8 + bob}L21.6,${11.4 + bob}L15.4,${10.6 + bob}Z`, b.main, { depth: 1, edge: true, hi: b.light, lo: b.dark })
      return { x: 19.6, y: 6.8 + bob, r: 4 }
    },
  },
  crystal: {
    back: [7, 24],
    top: 10,
    wear: 6,
    draw: (b) => {
      const { k, m, bob } = b
      const shard = (x: number, y: number, a: number, w: number, h: number, c: string) =>
        k.at(x, y, a, () => {
          k.body(`M${-w},0L${-w * 0.9},${-h * 0.72}L0,${-h}L${w * 0.9},${-h * 0.72}L${w},0Z`, c, { depth: 0.7, hi: b.light })
          k.mark(`M${-w * 0.1},${-h * 0.97}L${w * 0.84},${-h * 0.72}L${w * 0.94},0H${w * 0.2}Z`, mix(c, NIGHT, 0.22), 0.7)
        })
      shard(8, 29, -0.62, 2.6, 13, b.dark)
      shard(24, 29, 0.62, 2.6, 13, b.dark)
      shard(10.6, 29.6, -0.24, 3.4, 19, b.accent)
      shard(22, 29.6, 0.26, 3, 16, b.accent)
      shard(16.2, 30, 0, 5.4, 26 + bob, b.main)
      k.mark(oval(13.6, 13, 0.7, 2.6), '#ffffff', 0.4 + 0.3 * Math.sin(m.t * 2))
      return { x: 16, y: 19.6, r: 4.4 }
    },
  },
  spider: {
    back: [4, 18],
    top: 13,
    ownEyes: true,
    draw: (b) => {
      const { k, m, bob } = b
      for (let i = 0; i < 4; i++) {
        const st = Math.max(0, Math.sin(m.t * 6 + i * 1.6)) * 1.2
        const x = 4 + i * 8
        const p = `M${14 + i * 1.6},${20 + bob}L${(14 + x) / 2 + (i > 1 ? 3 : -2)},${9 + Math.abs(i - 1.5) * 1.4 + bob}L${x + (i > 1 ? 2 : -3)},${29.6 - st}`
        k.line(p, NIGHT, 2.4)
        k.line(p, b.dark, 1.3)
      }
      k.body(oval(10, 18 + bob, 7.4, 6.8), b.main, lit(b, 1.6))
      k.mark(`M9,${13 + bob}l2.4,3.4l-2.4,2.6l2.4,3.4h-4l1.8,-3.4l-2,-2.6Z`, b.accent)
      k.body(oval(19.6, 20 + bob, 4.8, 4.2), b.main, lit(b))
      eye(k, 20.6, 19 + bob, 1.5, m, { lid: b.lid })
      eye(k, 23, 20 + bob, 1, m, { lid: b.lid })
      eye(k, 18, 17.6 + bob, 0.8, m, { lid: b.lid })
      k.mark(`M20.6,${23.2 + bob}l0.6,2.2l0.8,-2.2ZM22.4,${22.6 + bob}l0.8,2l0.6,-2.4Z`, BONE)
      return { x: 19.8, y: 19.6 + bob, r: 4.4 }
    },
  },
  ape: {
    back: [6, 21],
    top: 11,
    draw: (b) => {
      const { k, m, bob } = b
      const sw = Math.sin(m.t * 1.9) * 0.7
      k.body(
        limb([
          [20, 13 + bob, 2.8],
          [26.6, 19 + sw, 2.4],
          [26, 26 + sw, 2.8],
        ]),
        b.dark,
        { depth: 0.8 },
      )
      foot(b, 9, 22, 30, 2.6, b.dark, 0)
      foot(b, 17, 22, 30, 2.7, b.main, 1)
      k.body(`M4,${20 + bob}C4,${11 + bob} 12,${7 + bob} 19,${9 + bob}C25,${12 + bob} 23,${23 + bob} 17,${25.4 + bob}C9,${27 + bob} 4,${25 + bob} 4,${20 + bob}Z`, b.main, lit(b, 1.7))
      k.mark(oval(16, 18.6 + bob, 4, 5), b.accent, 0.9)
      k.body(oval(20.6, 8.6 + bob, 5.6, 5), b.main, { depth: 1.1, edge: true, hi: b.light, lo: b.dark })
      k.body(oval(23.8, 10.6 + bob, 3, 2.3), b.accent, { depth: 0.5 })
      k.mark(oval(25.2, 9.6 + bob, 0.6, 0.4), NIGHT)
      k.body(
        limb([
          [9, 13 + bob, 3.2],
          [6.4, 20 - sw, 2.6],
          [9.4, 26.6 - sw, 3],
        ]),
        b.main,
        { depth: 1, edge: true, hi: b.light, lo: b.dark },
      )
      return { x: 21, y: 8 + bob, r: 5 }
    },
  },
  serpent: {
    back: [5, 24],
    top: 12,
    draw: (b) => {
      const { k, m, bob } = b
      const sw = Math.sin(m.t * 1.8) * 1
      k.body(
        limb([
          [-3, 28, 1],
          [-1, 23.4, 2],
          [3, 23.6, 2.4],
          [4, 28, 2.4],
        ]),
        b.dark,
        { depth: 0.8 },
      )
      const neck: [number, number, number][] = [
        [12, 27, 5],
        [9.6, 24, 5.2],
        [11 + sw * 0.4, 16, 4.7],
        [18 + sw, 9 + bob, 3.8],
      ]
      for (const [x, y, a] of [
        [4.6, 24, -0.2],
        [5.4 + sw * 0.3, 18, 0.1],
        [8 + sw * 0.5, 12, 0.5],
        [12.6 + sw * 0.8, 7.6, 0.9],
      ] as const)
        k.at(x, y, a, () => k.body('M2,-3C-0.6,-2.8 -3.4,-3.2 -6,-5.2C-4.6,-1.6 -2,1.8 2,3.2Z', b.accent, { depth: 0.4 }))
      k.body(limb(neck), b.main, lit(b, 1.7))
      for (const [x, y, a] of [
        [12.6, 27.6, 0.1],
        [12, 23.6, 0.15],
        [13 + sw * 0.4, 19.4, 0.5],
        [15.4 + sw * 0.6, 15.6, 0.9],
      ] as const)
        k.at(x, y, a, () => k.mark('M-1.4,-0.9Q2,0.8 5,-0.8L5,1.6Q1.6,2.6 -1.4,-0.9Z', mix(b.accent, '#fff4d8', 0.35)))
      k.body(`M-6,${28.6}Q-2,${26.4 + sw * 0.3} 3,28Q9,${25.6 - sw * 0.3} 15,28Q21,${26 + sw * 0.3} 25,${28.6}Q22,32 10,32Q-3,32 -6,${28.6}Z`, '#3f86c8', { depth: 0.8, hi: '#c9ecff', hide: 'water' })
      k.body(`M${15 + sw},${4 + bob}Q${21 + sw},${1 + bob} ${25 + sw},${5 + bob}L${32 + sw},${7.6 + bob}Q${33 + sw},${10 + bob} ${30.6 + sw},${10.8 + bob}L${18 + sw},${13.4 + bob}Q${13 + sw},${10 + bob} ${15 + sw},${4 + bob}Z`, b.main, lit(b, 1.3))
      k.line(`M${31.6 + sw},${10 + bob}Q${27 + sw},${10.4 + bob} ${22.6 + sw},${10 + bob}`, NIGHT, 0.6)
      k.mark(oval(30.4 + sw, 7.8 + bob, 0.5), NIGHT)
      return { x: 21 + sw, y: 7 + bob, r: 4.8 }
    },
  },
  wisp: {
    back: [9, 24],
    top: 10,
    wear: 7,
    flies: true,
    draw: (b) => {
      const { k, m, bob } = b
      const l = Math.sin(m.t * 5) * 1.6
      const q = Math.cos(m.t * 4) * 1.2
      k.body(
        `M${15 + l},${1 + bob}C17,${8 + bob} 26,${10 + bob} 25.4,${18 + bob}C25,${25 + bob} ${21 + q},25 ${20 + q},31C18,28 16,28 ${14 - q},30C12.6,26 6.8,26 6.6,${18.6 + bob}C6.6,${11 + bob} ${14 + l},${9 + bob} ${15 + l},${1 + bob}Z`,
        b.main,
        { depth: 1.6, hi: b.light, lo: b.accent },
      )
      k.mark(`M${15.6 + l * 0.6},${8 + bob}C17,${13 + bob} 22.6,${14 + bob} 22,${19 + bob}C21,${25 + bob} 11,${25 + bob} 10.2,${19 + bob}C10,${14 + bob} 15,${13 + bob} ${15.6 + l * 0.6},${8 + bob}Z`, b.light, 0.65)
      return { x: 17, y: 18 + bob, r: 5.6 }
    },
  },
  sprout: {
    back: [6, 23],
    top: 15,
    draw: (b) => {
      const { k, m, bob } = b
      const sw = Math.sin(m.t * 2) * 0.12
      k.body(oval(11.4, 29, 2.4, 1.2), b.dark, { depth: 0.3 })
      k.body(oval(20, 29, 2.4, 1.2), b.dark, { depth: 0.3 })
      const leaf = 'M0,0C-5,-3 -6,-10 -2,-14C2,-10 3,-4 0,0Z'
      for (const [a, s] of [
        [-0.85, 0.85],
        [0.95, 0.85],
        [0.05, 1.05],
      ] as const)
        k.at(15.6, 17 + bob, a + sw, () => (k.body(leaf, b.accent, { depth: 0.8 }), k.line('M-0.4,-2Q-1.6,-7 -1.8,-11', mix(b.accent, NIGHT, 0.35), 0.5)), s)
      k.body(`M6,${23 + bob}C6,${17 + bob} 12,${15.4 + bob} 15.6,${15 + bob}C20,${15.4 + bob} 26,${17 + bob} 26,${23 + bob}C25,${30.6 + bob} 7,${30.6 + bob} 6,${23 + bob}Z`, b.main, lit(b, 1.6))
      return { x: 18.4, y: 22 + bob, r: 6.4 }
    },
  },
  seahorse: {
    back: [8, 20],
    top: 13,
    draw: (b) => {
      const { k, m, bob } = b
      const fl = Math.sin(m.t * 9) * 0.7
      k.body(`M8,${15 + bob}L${2 + fl},${13 + bob}Q${3 + fl},${19 + bob} 9,${22 + bob}Z`, b.accent, { depth: 0.6 })
      const curl = `M12,${23 + bob}Q10,29 14,30Q19,30 18,26.6Q16.4,24.6 15,26.6`
      k.line(curl, NIGHT, 4.4)
      k.line(curl, b.main, 2.6)
      k.body(
        limb([
          [11.4, 25 + bob, 2],
          [11, 19 + bob, 4.4],
          [14.4, 13 + bob, 4],
          [17.4, 8 + bob, 3.4],
        ]),
        b.main,
        lit(b, 1.3),
      )
      for (let i = 0; i < 4; i++) k.line(`M${12.6 - i * 0.3},${14.4 + i * 2.8 + bob}q2,0.8 4,-0.4`, b.accent, 0.9)
      k.body(
        limb([
          [21, 8 + bob, 2],
          [28.6, 10.6 + bob, 1.2],
        ]),
        b.main,
        { depth: 0.6 },
      )
      k.body(oval(19, 7.4 + bob, 4.4, 4), b.main, lit(b, 1))
      for (let i = 0; i < 3; i++) k.body(`M${14.4 + i * 2},${5.4 - i * 0.9 + bob}l-1.8,-3.4l3.4,2Z`, b.accent, { depth: 0.3 })
      return { x: 19, y: 7.4 + bob, r: 4 }
    },
  },
  urchin: {
    back: [8, 21],
    top: 13,
    draw: (b) => {
      const { k, m, bob } = b
      for (let i = 0; i < 17; i++) {
        const a = (i / 17) * 6.283 + Math.sin(m.t * 1.5) * 0.06
        const len = 14.6 + (i % 2) * 2 + Math.sin(m.t * 3 + i) * 0.5
        if (20 + Math.sin(a) * len > 31.5) continue
        k.at(16, 20 + bob, a, () => k.body(`M6,-1.7L${len},0L6,1.7Z`, i % 2 ? b.accent : b.dark, { depth: 0.3 }))
      }
      k.body(oval(16, 20.6 + bob, 8.6, 8.2), b.main, lit(b, 1.6))
      return { x: 17.4, y: 19.6 + bob, r: 6 }
    },
  },
  moth: {
    back: [9, 22],
    top: 13,
    flies: true,
    draw: (b) => {
      const { k, m, bob } = b
      const fl = Math.sin(m.t * 6) * 0.2
      const up = 'M0,0C-3,-12 -14,-15 -16,-9C-17,-3 -8,3 0,2Z'
      const low = 'M0,0C-6,-1 -12,3 -9,9C-5,12 0,6 1,2Z'
      for (const s of [1, -1]) {
        k.at(16 + (s < 0 ? 3 : 0), 18 + bob, fl * s, () => k.body(low, b.dark, { depth: 0.8 }), s, 1)
        k.at(16 + (s < 0 ? 3 : 0), 17 + bob, fl * s, () => (k.body(up, b.main, lit(b, 1.2)), k.mark(oval(-10, -7, 2.6), b.accent), k.mark(oval(-10, -7, 1.2), NIGHT)), s, 1)
      }
      k.body(
        limb([
          [17.4, 15 + bob, 3],
          [17.4, 21 + bob, 2.8],
          [16.4, 27 + bob, 1],
        ]),
        b.light,
        { depth: 0.8 },
      )
      k.body(oval(17.8, 12.4 + bob, 4, 3.6), b.light, { depth: 0.8 })
      return { x: 18, y: 12.4 + bob, r: 3.8 }
    },
  },
  log: {
    back: [3, 21],
    top: 14,
    draw: (b) => {
      const { k, bob } = b
      foot(b, 7, 24, 30, 1.7, b.dark, 0)
      foot(b, 17, 24, 30, 1.7, b.dark, 1)
      k.body(`M5,${14 + bob}H23V${27.4 + bob}H5Q1.6,${20.6 + bob} 5,${14 + bob}Z`, b.main, lit(b, 1.6))
      k.line(`M7,${17.4 + bob}H15M9,${20.6 + bob}H18M6.4,${24 + bob}H13`, b.dark, 0.8)
      k.body(`M9,${14.4 + bob}l-1.4,-5.4l2,0.2l2.6,5Z`, b.main, { depth: 0.5 })
      k.mark(oval(7.6, 8.4 + bob, 1.8, 1.2), '#4fa860')
      k.body(oval(23.4, 20.7 + bob, 5.2, 6.8), b.accent, { depth: 0.9 })
      k.line(oval(23.4, 20.7 + bob, 3.8, 5.2), mix(b.accent, NIGHT, 0.25), 0.5)
      k.line(`M22,${24.4 + bob}q2,1.2 3.8,-0.4`, NIGHT, 0.6)
      return { x: 22.8, y: 20.6 + bob, r: 4.4 }
    },
  },
  whale: {
    back: [3, 17],
    top: 8,
    draw: (b) => {
      const { k, m, bob } = b
      const fl = Math.sin(m.t * 2.6) * 1.8
      k.body(`M5,${19 + bob}L-3,${12 + fl}L-1,${19 + fl * 0.4}L-4,${25 + fl}L6,${23 + bob}Z`, b.dark, { depth: 0.7 })
      k.body(`M2.6,${20 + bob}C5,${8 + bob} 18,${4 + bob} 27,${9 + bob}C33,${13 + bob} 33,${22 + bob} 27,${26 + bob}C17,${30 + bob} 6,${27 + bob} 2.6,${20 + bob}Z`, b.main, lit(b, 1.9))
      k.mark(`M31.6,${18.4 + bob}C27,${20.6 + bob} 16,${21 + bob} 7,${23.6 + bob}C14,${28.8 + bob} 28,${28 + bob} 31.6,${18.4 + bob}Z`, b.accent)
      for (let i = 0; i < 4; i++) k.line(`M${28 - i * 3.4},${21.4 + i * 0.4 + bob}q-3,3 -6,4`, mix(b.accent, NIGHT, 0.2), 0.4)
      k.at(15, 22 + bob, 0.5 + Math.sin(m.t * 2.4) * 0.2, () => k.body('M0,-2C2,3 -1,8 -6,9C-6,5 -4,0 0,-2Z', b.dark, { depth: 0.6, edge: true }))
      return { x: 25.4, y: 15.4 + bob, r: 4.6 }
    },
  },
  otter: {
    back: [8, 26],
    top: 13,
    draw: (b) => {
      const { k, m, bob } = b
      const sw = Math.sin(m.t * 3) * 1
      k.body(
        limb([
          [11, 27, 2.8],
          [4, 28.6, 2.2],
          [-1, 26 + sw, 1],
        ]),
        b.dark,
        { depth: 0.7 },
      )
      k.body(oval(11, 29.2, 3, 1.1), b.dark, { depth: 0.3 })
      k.body(oval(17.6, 29.2, 3, 1.1), b.main, { depth: 0.3 })
      k.body(
        limb([
          [13, 26, 5],
          [13.4, 20 + bob, 5],
          [17, 12 + bob, 4.2],
        ]),
        b.main,
        lit(b, 1.4),
      )
      k.mark(oval(16.2, 22.4 + bob, 2.8, 4.6), b.accent)
      k.body(oval(19.4, 9.4 + bob, 5.2, 4.6), b.main, lit(b, 1.1))
      k.body(oval(23, 11 + bob, 2.6, 2), b.accent, { depth: 0.5 })
      k.mark(oval(24.8, 9.8 + bob, 0.9, 0.7), NIGHT)
      k.body(
        limb([
          [15.4, 17 + bob, 1.6],
          [21.4, 19.6 + sw * 0.4, 1.3],
        ]),
        b.main,
        { depth: 0.5, edge: true },
      )
      return { x: 19.6, y: 9 + bob, r: 4.7 }
    },
  },
  wyrm: {
    back: [5, 20],
    top: 14,
    draw: (b) => {
      const { k, m, bob } = b
      const sw = Math.sin(m.t * 2.2) * 1.4
      k.body(
        limb([
          [8, 20 + bob, 3.6],
          [2, 22, 2.2],
          [-3, 17 + sw, 0.6],
        ]),
        b.dark,
        { depth: 0.7 },
      )
      foot(b, 8, 22, 30, 2.1, b.dark, 0)
      foot(b, 17.4, 22, 30, 2.1, b.dark, 1)
      for (let i = 0; i < 5; i++) k.body(`M${6 + i * 2.8},${15.6 + bob}l0.6,-4l2,3.8Z`, b.accent, { depth: 0.3 })
      k.body(oval(12.6, 19.6 + bob, 8.8, 5.8), b.main, lit(b, 1.5))
      foot(b, 11, 22, 30, 2.2, b.main, 2)
      foot(b, 20, 22, 30, 2.2, b.main, 3)
      k.body(
        limb([
          [18, 18 + bob, 4],
          [21, 12 + bob, 3],
          [22.6, 8 + bob, 2.8],
        ]),
        b.main,
        { depth: 1 },
      )
      k.body(`M19,${4.6 + bob}Q23,${1.6 + bob} 27,${4.8 + bob}L32,${7.4 + bob}Q32.6,${9.6 + bob} 30,${10 + bob}L22,${11.4 + bob}Q18,${9 + bob} 19,${4.6 + bob}Z`, b.main, lit(b, 1.1))
      k.line(`M31,${9.2 + bob}L25.4,${9 + bob}`, NIGHT, 0.55)
      k.mark(oval(30.4, 7.4 + bob, 0.45), NIGHT)
      return { x: 23.4, y: 6.4 + bob, r: 4 }
    },
  },
  bin: {
    back: [8, 22],
    top: 12,
    wear: 8,
    draw: (b) => {
      const { k, m, bob } = b
      foot(b, 12, 26, 30, 1.6, b.dark, 0)
      foot(b, 20, 26, 30, 1.6, b.dark, 1)
      const lift = 1.6 + Math.max(0, Math.sin(m.t * 2)) * 1.8
      k.body(`M7,${14 + bob}H25L23,${28 + bob}H9Z`, b.main, lit(b, 1.5))
      k.line(`M12,${20 + bob}L12.6,${27 + bob}M16,${20 + bob}V${27 + bob}M20,${20 + bob}L19.4,${27 + bob}`, b.dark, 0.9)
      k.mark(`M7.6,${10.6 + bob}H24.4V${14.8 + bob}H7.6Z`, NIGHT)
      k.at(7, 11 + bob, -lift * 0.06, () => k.body('M-1,0V-2.4Q9,-6.6 19,-2.4V0Z', b.accent, { depth: 0.9 }))
      return { x: 17, y: 13.4 + bob, r: 4 }
    },
  },
  scorpion: {
    back: [4, 23],
    top: 19,
    draw: (b) => {
      const { k, m, bob } = b
      const sw = Math.sin(m.t * 2.2) * 1.2
      for (let i = 0; i < 4; i++) {
        const st = Math.max(0, Math.sin(m.t * 6 + i * 1.6)) * 1
        k.line(`M${9 + i * 3.4},${24 + bob}L${7 + i * 3.8},${26}L${6 + i * 4},${29.8 - st}`, NIGHT, 1.4)
      }
      const tail: [number, number][] = [
        [5, 21],
        [1.6, 16],
        [2.4, 10],
        [7 + sw * 0.4, 6],
        [12.6 + sw, 5.6],
      ]
      tail.forEach(([x, y], i) => k.body(oval(x, y + bob, 3 - i * 0.26), i % 2 ? b.dark : b.main, { depth: 0.7, hi: b.light }))
      k.body(`M${13.6 + sw},${3.8 + bob}Q${19 + sw},${4 + bob} ${19 + sw},${10 + bob}Q${16 + sw},${7.4 + bob} ${13 + sw},${7.6 + bob}Z`, b.accent, { depth: 0.4 })
      k.body(oval(13, 22.6 + bob, 9, 4.6), b.main, lit(b, 1.3))
      for (let x = 8; x < 18; x += 3) k.line(`M${x},${18.8 + bob}q1.4,3.6 0,7.4`, b.dark, 0.7)
      claw(b, 24, 25 + bob, 0.9, 0.15)
      k.body(oval(21.4, 21.6 + bob, 4.4, 3.8), b.main, lit(b))
      claw(b, 25.4, 18.6 + bob, 1.05, -0.45)
      return { x: 21.6, y: 21.2 + bob, r: 4 }
    },
  },
  bulk: {
    back: [2, 17],
    top: 11,
    draw: (b) => {
      const { k, bob } = b
      foot(b, 7, 22, 30, 2.5, b.dark, 0)
      foot(b, 18, 22, 30, 2.5, b.dark, 1)
      k.body(`M1,${19 + bob}C1,${9 + bob} 14,${7 + bob} 21,${12 + bob}C25,${17 + bob} 22,${25 + bob} 15,${26 + bob}C7,${27 + bob} 1,${25 + bob} 1,${19 + bob}Z`, b.main, lit(b, 1.9))
      foot(b, 10, 23, 30, 2.7, b.main, 2)
      foot(b, 20, 23, 30, 2.7, b.main, 3)
      k.body(oval(23.4, 17 + bob, 6.4, 5.8), b.main, { depth: 1.3, edge: true, hi: b.light, lo: b.dark })
      k.body(oval(28, 19.6 + bob, 3.6, 3.2), b.accent, { depth: 0.8 })
      k.mark(oval(29.6, 18.8 + bob, 0.6, 0.8), NIGHT)
      k.mark(oval(27.4, 18.6 + bob, 0.5, 0.7), NIGHT)
      return { x: 23, y: 15.6 + bob, r: 5 }
    },
  },
  cactus: {
    back: [9, 24],
    top: 6,
    wear: 5.4,
    draw: (b) => {
      const { k, m, bob } = b
      const sw = Math.sin(m.t * 2) * 0.6
      for (const s of [
        [
          [11, 21, 2.2],
          [4.6, 20.4, 2.2],
          [4, 13 + sw, 2],
        ],
        [
          [21, 18, 2.2],
          [27.4, 17.4, 2.2],
          [28, 9.4 - sw, 2],
        ],
      ] as [number, number, number][][])
        k.body(limb(s), b.main, { depth: 0.9, hi: b.light, lo: b.dark })
      k.body(`M9.4,30V${11 + bob}C9.4,${2.6 + bob} 22.6,${2.6 + bob} 22.6,${11 + bob}V30Z`, b.main, lit(b, 1.6))
      k.line(`M12.6,${9 + bob}V29M19.6,${9 + bob}V29`, b.dark, 0.6)
      for (let i = 0; i < 6; i++) k.line(`M${10.4 + ((i * 5) % 11)},${20 + ((i * 3) % 9)}l1.4,-1`, BONE, 0.5)
      return { x: 16.4, y: 12.6 + bob, r: 5 }
    },
  },
  star: {
    back: [7, 20],
    top: 14,
    wear: 6,
    draw: (b) => {
      const { k, m } = b
      const a0 = Math.sin(m.t * 1.6) * 0.1
      let d = ''
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5
        const r = i % 2 ? 6.4 : 15
        d += `${i ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`
      }
      k.at(16, 18, a0, () => {
        k.body(`${d}Z`, b.main, lit(b, 1.6))
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + (i * Math.PI * 2) / 5
          for (const r of [7.6, 10.4]) k.mark(oval(Math.cos(a) * r, Math.sin(a) * r, 1), b.accent)
        }
      })
      return { x: 16.4, y: 17.6, r: 4.6 }
    },
  },
  clam: {
    back: [5, 22],
    top: 12,
    draw: (b) => {
      const { k, m, bob } = b
      const o = m.hurt ? 0 : 0.12 + Math.max(0, Math.sin(m.t * 1.6)) * 0.12
      k.mark(oval(17, 21, 9, 5), NIGHT)
      k.body(oval(17, 22.4, 8.6, 3.6), mix(b.accent, '#f06a8a', 0.4), { depth: 0.6 })
      k.body('M2,22Q3,30 16,30Q29,30 31,22Q24,25 16.6,25Q8,25 2,22Z', b.main, lit(b, 1.4))
      k.line('M9,24.6L8,28M16.6,25.4V29.4M24,24.6L25.4,28', b.dark, 0.7)
      k.at(3, 21 + bob * 0.4, -o - 0.12, () => {
        k.body('M-1,0Q-1,-14 13,-14Q28,-14 28,0Q21,2.4 13.6,1.6Q5,2.4 -1,0Z', b.main, lit(b, 1.7))
        k.line('M13,-13.4V-1M7,-12.4L4,-1M20,-12.4L22.4,-1', b.dark, 0.8)
      })
      return { x: 17, y: 21.4, r: 4 }
    },
  },
  newt: {
    back: [4, 24],
    top: 19,
    draw: (b) => {
      const { k, m, bob } = b
      const sw = Math.sin(m.t * 2.6) * 1.4
      foot(b, 9, 25, 30, 1.3, b.dark, 0)
      foot(b, 19, 25, 30, 1.3, b.dark, 1)
      k.body(
        limb([
          [-3, 20 + sw, 0.5],
          [1, 25, 1.7],
          [7, 25 + bob, 3],
          [14, 23.6 + bob, 3.8],
          [21, 23 + bob, 3],
        ]),
        b.main,
        lit(b, 1.2),
      )
      k.mark(`M6,${27 + bob}Q14,${28.6 + bob} 21,${25 + bob}Q14,${26.6 + bob} 6,${27 + bob}Z`, b.accent)
      foot(b, 11.6, 26, 30, 1.4, b.main, 2)
      foot(b, 21, 25, 30, 1.4, b.main, 3)
      k.body(`M20,${17.4 + bob}Q25,${14.6 + bob} 30,${18.6 + bob}Q32.6,${21.4 + bob} 30,${23.4 + bob}Q25,${26 + bob} 20.4,${24.4 + bob}Q18,${21 + bob} 20,${17.4 + bob}Z`, b.main, lit(b, 1.1))
      k.line(`M31,${21.6 + bob}Q28,${23.6 + bob} 24.6,${22.8 + bob}`, NIGHT, 0.55)
      return { x: 25, y: 20 + bob, r: 4 }
    },
  },
  hoof: {
    back: [5, 14],
    top: 11,
    draw: (b) => {
      const { k, m, bob } = b
      const leg = (x: number, c: string, i: number) => {
        const st = Math.max(0, Math.sin(m.t * 5 + i * 1.7)) * 0.8
        k.body(
          limb([
            [x, 17, 1.9],
            [x + 0.6, 23, 1.1],
            [x, 28 - st, 1.1],
          ]),
          c,
          { depth: 0.5 },
        )
        k.body(`M${x - 1.5},${28 - st}h3.1l0.5,${2}h-4Z`, NIGHT, { depth: 0 })
      }
      leg(7, b.dark, 0)
      leg(17, b.dark, 1)
      k.body(`M4,${14 + bob}Q6,${10.4 + bob} 12,${11.6 + bob}Q18,${11.6 + bob} 21,${11 + bob}Q22.4,${17 + bob} 18,${19 + bob}Q10,${21 + bob} 5,${18.6 + bob}Q3.4,${16.4 + bob} 4,${14 + bob}Z`, b.main, lit(b, 1.4))
      leg(9.6, b.main, 2)
      leg(19.4, b.main, 3)
      k.body(
        limb([
          [18, 14.6 + bob, 3.4],
          [21.4, 9 + bob, 2.5],
          [23, 6.4 + bob, 2.4],
        ]),
        b.main,
        { depth: 0.9 },
      )
      k.body(`M20.6,${4 + bob}Q24,${1.8 + bob} 26,${4.6 + bob}L30.4,${8.4 + bob}Q31,${10.8 + bob} 28.4,${10.8 + bob}L22.6,${9.6 + bob}Q19.6,${7.4 + bob} 20.6,${4 + bob}Z`, b.main, lit(b, 1))
      k.mark(oval(29, 8.8 + bob, 0.5), NIGHT)
      return { x: 23.4, y: 6 + bob, r: 3.6 }
    },
  },
  puff: {
    back: [12, 26],
    top: 6,
    draw: (b) => {
      const { k, m, bob } = b
      const sw = Math.sin(m.t * 1.7) * 1
      k.body(
        limb([
          [15, 30, 1.5],
          [15.4, 25, 1.2],
          [16 + sw, 18, 1.1],
        ]),
        '#6fae5a',
        { depth: 0.4 },
      )
      k.at(15, 29.6, -0.9, () => k.body('M0,0C-1.6,-3 -1,-7 0,-8.6C1.6,-6 1.8,-2 0,0Z', '#6fae5a', { depth: 0.4 }))
      k.at(15, 29.6, 0.9, () => k.body('M0,0C-1.6,-3 -1,-7 0,-8.6C1.6,-6 1.8,-2 0,0Z', '#6fae5a', { depth: 0.4 }))
      const cx = 16 + sw
      const cy = 13 + bob
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * 6.283
        const r = 10.4 + Math.sin(m.t * 3 + i * 1.3) * 0.4
        k.body(oval(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.9), i % 2 ? b.main : b.light, { depth: 0.4 })
      }
      k.body(oval(cx, cy, 10), b.main, { depth: 1.2, hi: '#ffffff', lo: b.accent })
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.283
        k.line(`M${cx + Math.cos(a) * 6.4},${cy + Math.sin(a) * 6.4}L${cx + Math.cos(a) * 9.6},${cy + Math.sin(a) * 9.6}`, b.accent, 0.7)
      }
      return { x: cx + 0.6, y: cy, r: 5 }
    },
  },
  treant: {
    back: [8, 24],
    top: 4,
    wear: 1,
    draw: (b) => {
      const { k, m, bob } = b
      const sw = Math.sin(m.t * 1.5) * 0.7
      k.body(
        limb([
          [20, 18, 2.2],
          [27, 16 + sw, 1.8],
          [30, 21 + sw, 1.5],
          [28.4, 26 + sw, 1.2],
        ]),
        b.dark,
        { depth: 0.7 },
      )
      k.body('M10.4,13C9.6,20 9,25 4,30H11L13.4,27.4L15.6,30.4L18.4,27.4L21,30H28C23,25 22.4,20 21.6,13Z', b.main, lit(b, 1.5))
      k.line('M12.6,25q0.8,-4 0,-8M19.6,26q-1,-3 -0.2,-5', b.dark, 0.7)
      const leaf = b.accent
      for (const [x, y, r] of [
        [5.6, 11, 5],
        [26.6, 10.4, 5],
        [10.6, 5.4, 5.4],
        [21.4, 5, 5.4],
      ] as const)
        k.body(oval(x + sw * 0.4, y + bob, r, r * 0.86), mix(leaf, NIGHT, 0.16), { depth: 1 })
      k.body(oval(16 + sw * 0.4, 8.6 + bob, 9.4, 6.4), leaf, { depth: 1.4 })
      k.body(
        limb([
          [11, 19, 2.2],
          [4, 18 - sw, 1.8],
          [1.4, 23.4 - sw, 1.5],
          [3.6, 27 - sw, 1.2],
        ]),
        b.main,
        { depth: 0.8, edge: true, hi: b.light, lo: b.dark },
      )
      k.mark('M14.6,22.6q3,2 6,-0.4q-0.6,3.4 -3,3.4q-2.4,0 -3,-3Z', NIGHT)
      return { x: 16.6, y: 18.4, r: 4.2 }
    },
  },
}

/** What the wild ones wear and carry, over the parts every Hoggeymon can have. */
export function wildFeatures(f: ReadonlySet<string>, b: BodyKit, H: Head, back: readonly [number, number], top: number, wear?: number): void {
  const { k, m, bob } = b
  const { x: hx, y: hy, r: hr } = H
  // where a thing worn on the head starts
  const wy = wear ?? hy - hr
  const t = m.t
  if (f.has('lure')) {
    const w = Math.sin(t * 2.2) * 1
    k.line(`M${hx - 0.5},${wy + 0.6}Q${hx + 3},${wy - 8} ${hx + hr + 4 + w},${wy - 2}`, NIGHT, 0.9)
    k.glow(hx + hr + 4 + w, wy - 1.4, 6, '#ffe89a', 0.7 + 0.15 * Math.sin(t * 4))
    k.body(oval(hx + hr + 4 + w, wy - 1.4, 1.6), '#ffe26a', { depth: 0.4 })
  }
  if (f.has('teeth')) {
    const y = hy + hr * 0.55
    // a mouth curling up at the cheek, red inside, with teeth of all lengths from both jaws
    const [x0, x1] = [hx - hr * 0.35, hx + hr * 1.1]
    const w = x1 - x0
    k.sharp(() => {
      k.mark(`M${x0},${y - 0.5}Q${x0 + w * 0.5},${y + 0.5} ${x1},${y - 0.1}Q${x0 + w * 0.62},${y + 3} ${x0},${y - 0.5}Z`, '#2a0d18')
      k.mark(`M${x0 + w * 0.3},${y + 0.9}Q${x0 + w * 0.6},${y + 0.7} ${x0 + w * 0.8},${y + 0.8}Q${x0 + w * 0.58},${y + 2} ${x0 + w * 0.3},${y + 0.9}Z`, '#9c3346')
      for (const [i, l] of [0.8, 1.5, 1, 1.7, 1.1, 0.8].entries()) {
        const x = x0 + w * (0.16 + i * 0.145)
        const at = y - 0.5 + Math.sin(((x - x0) / w) * Math.PI) * 0.72
        k.mark(`M${x - 0.42},${at}Q${x - 0.3},${at + l * 0.7} ${x - 0.1},${at + l}Q${x + 0.4},${at + l * 0.5} ${x + 0.42},${at}Z`, i % 2 ? BONE : '#d8ccb0')
      }
    })
  }
  if (f.has('fangs')) for (const dx of [0.3, 0.8]) k.body(`M${hx + hr * dx},${hy + hr * 0.6}l0.6,3l0.9,-3Z`, BONE, { depth: 0.2 })
  if (f.has('moss')) for (let i = 0; i < 6; i++) k.body(oval(7 + i * 2.6, top + 1.4 + (i % 2) * 0.8 + bob, 1.9, 1.3), i % 2 ? '#4fa860' : '#7cc47f', { depth: 0.4 })
  if (f.has('shrooms'))
    for (const [x, s] of [
      [8, 1],
      [12.4, 1.4],
      [16.4, 0.8],
    ] as const)
      k.at(x, top + 2 + bob, 0, () => {
        k.body('M-0.7,0.4V-3H0.7V0.4Z', BONE, { depth: 0.2, hide: 'plain' })
        k.body('M-2.6,-2.6Q0,-6.4 2.6,-2.6Z', b.accent, { depth: 0.4 })
      }, s)
  if (f.has('crystals'))
    for (const [x, a, h] of [
      [7, -0.5, 6],
      [10.6, -0.2, 8.4],
      [14.4, 0.1, 7],
    ] as const)
      k.at(x, top + 3 + bob, a, () => k.body(`M-1.5,0L-1.3,${-h * 0.7}L0,${-h}L1.3,${-h * 0.7}L1.5,0Z`, b.accent, { depth: 0.5, hi: '#ffffff' }))
  if (f.has('barnacles'))
    for (const [x, y] of [
      [8, 4],
      [11, 7],
      [15, 3.6],
      [18, 8],
    ] as const) {
      k.body(oval(x, top + y + bob, 1.6, 1.4), '#d9d4c4', { depth: 0.4 })
      k.mark(oval(x, top + y - 0.2 + bob, 0.7, 0.5), NIGHT)
    }
  if (f.has('weed'))
    for (let i = 0; i < 4; i++) {
      const x = 7 + i * 3.6
      k.line(`M${x},${top + 1.6 + bob}q${Math.sin(t * 2 + i)},3 -0.6,${5 + (i % 2) * 2.4}`, i % 2 ? '#2f8a5a' : '#54b06a', 1.3)
    }
  if (f.has('leaf'))
    k.at(hx - 0.4, wy + 0.6, 0.35 + Math.sin(t * 2.4) * 0.12, () => {
      k.body('M0,0C-3.4,-2 -3.6,-6.4 0,-9C3,-6 2.8,-2 0,0Z', '#5cb85a', { depth: 0.5 })
      k.line('M0,-0.6V-7', '#2f7a44', 0.4)
    })
  if (f.has('antlers'))
    for (const s of [-1, 1]) {
      const p = `M${hx + s * 1.4},${wy + 0.8}q${s * 1},-3 ${s * 3.4},-4.4m${-s * 2.4},1.6q0,-2.4 ${s * 0.2},-3.6m${s * 0.6},2.4l${s * 2.6},0.6`
      k.line(p, NIGHT, 1.9)
      k.line(p, '#d9b98a', 1)
    }
  if (f.has('spikes')) for (let x = 5; x < 20; x += 3) k.body(`M${x - 0.8},${top + 3 + bob}Q${x},${top - 0.6 + bob} ${x - 1.2},${top - 3.4 - (x % 2) + bob}Q${x + 2.4},${top - 0.8 + bob} ${x + 2.4},${top + 3 + bob}Z`, b.accent, { depth: 0.4 })
  if (f.has('sail')) {
    k.body(`M4,${top + 4 + bob}C5,${top - 8 + bob} 15,${top - 9 + bob} 19,${top + 3 + bob}Z`, b.accent, { depth: 0.8 })
    for (const x of [8, 11.6, 15]) k.line(`M${x},${top + 2.4 + bob}L${x - 0.8},${top - 4.4 + bob}`, mix(b.accent, NIGHT, 0.35), 0.5)
  }
  if (f.has('mud')) {
    k.mark(oval(9, 26 + bob, 2.2, 1.4), '#5a3d28')
    k.mark(oval(14.6, 24.4 + bob, 1.5, 1), '#5a3d28')
    k.mark(oval(18.6, 26.4 + bob, 1.8, 1.1), '#5a3d28')
    k.mark(oval(hx - 1.6, hy - hr * 0.55, 1.5, 0.9), '#5a3d28')
  }
  if (f.has('bubbles'))
    for (let i = 0; i < 4; i++) {
      const y = ((t * 3 + i * 2.3) % 9) - 1
      k.line(oval(hx + hr + 1.4 + (i % 2) * 2.2 - i * 0.4, hy - y, 0.7 + (i % 3) * 0.35), '#c9ecff', 0.45)
    }
  if (f.has('embers'))
    for (let i = 0; i < 6; i++) k.glow(5 + i * 4, top - 1 - ((t * 4 + i * 2.7) % 7), 1.4, i % 2 ? '#ffd257' : '#f0752e')
  if (f.has('icicles')) for (let i = 0; i < 6; i++) k.body(`M${6 + i * 2.8},${top + 8.4 + bob}l0.9,${3.6 + (i % 3)}l0.9,${-3.6 - (i % 3)}Z`, '#d7f0ff', { depth: 0.3, lo: '#77c3ff' })
  if (f.has('bell')) {
    k.line(`M${hx - hr * 0.8},${hy + hr * 0.8}Q${hx},${hy + hr * 1.3} ${hx + hr * 0.7},${hy + hr * 0.8}`, '#a33a3a', 1)
    k.body(`M${hx - 1.9},${hy + hr + 3}Q${hx - 1.6},${hy + hr - 0.4} ${hx},${hy + hr - 0.4}Q${hx + 1.6},${hy + hr - 0.4} ${hx + 1.9},${hy + hr + 3}Z`, '#f2c23a', { depth: 0.4 })
  }
  if (f.has('rust')) {
    k.mark(oval(9, top + 6 + bob, 2.4, 1.5), '#b0592a', 0.9)
    k.mark(oval(16, top + 4 + bob, 1.6, 1), '#b0592a', 0.9)
    k.mark(oval(13, top + 9.4 + bob, 1.2, 0.8), '#8a3f1c', 0.9)
  }
  if (f.has('wheel')) {
    k.at(9, top + 1 + bob, t * 1.6, () => {
      k.line(oval(0, 0, 6.4), NIGHT, 2.4)
      k.line(oval(0, 0, 6.4), '#9aa3b0', 1.1)
      for (let i = 0; i < 4; i++) k.at(0, 0, (i * Math.PI) / 4, () => k.line('M-6,0H6', '#c9d6e6', 0.4))
      k.mark(oval(0, 0, 1.1), '#f2c23a')
    })
  }
  if (f.has('chain'))
    for (let i = 0; i < 7; i++) k.body(oval(6 + i * 2.6, top + 6 + Math.sin(i * 0.9) * 1.4 + bob, 1.5, 0.9), i % 2 ? '#9aa3b0' : '#6b7a90', { depth: 0.3 })
  if (f.has('scar')) k.line(`M${hx - hr * 0.5},${hy - hr * 0.1}l${hr * 0.42},${hr * 0.8}M${hx - hr * 0.55},${hy + hr * 0.42}l${hr * 0.46},${-hr * 0.16}`, '#ffc9ba', 0.42, 0.75)
  if (f.has('frill')) for (let i = 0; i < 6; i++) k.at(hx - hr * 0.3, hy, 2 + i * 0.44, () => k.body(`M${hr * 0.6},-1L${hr + 4.4},0L${hr * 0.6},1.4Z`, b.accent, { depth: 0.4 }))
  if (f.has('lights')) for (let i = 0; i < 6; i++) k.glow(5 + i * 3.2, top + 6 + (i % 2) * 2.4 + bob, 2.6, '#8ff5ff', 0.7 + 0.3 * Math.sin(t * 3 + i))
  if (f.has('twigs')) {
    k.line(`M${hx - 2},${wy + 1}l-2.6,-5l-1.6,-0.6M${hx - 3.4},${wy - 2}l1.6,-2.4M${hx + 1},${wy + 0.6}l1.2,-5.4M${hx + 1.8},${wy - 2.4}l2.4,-1.6`, '#7a5232', 1)
  }
  if (f.has('cone')) {
    k.body(`M${hx - 3},${wy + 0.6}L${hx - 0.4},${wy - 8}H${hx + 0.8}L${hx + 3.4},${wy + 0.6}Z`, '#f0752e', { depth: 0.5 })
    k.mark(`M${hx - 2.1},${wy - 2.4}H${hx + 2.5}L${hx + 1.9},${wy - 4.6}H${hx - 1.4}Z`, '#ffffff')
    k.body(`M${hx - 4.4},${wy + 0.2}h9.2v1.5h-9.2Z`, '#c8571c', { depth: 0.3 })
  }
  if (f.has('lantern')) {
    k.line(`M${back[0] - 1},${back[1] - 2}L${back[0] - 3},${top - 4}`, '#7a5232', 1)
    k.glow(back[0] - 3, top - 1.4, 6.5, '#ffe26a', 0.7)
    k.body(`M${back[0] - 4.6},${top - 3.4}h3.2v4h-3.2Z`, '#ffe26a', { depth: 0.4, lo: '#f0752e' })
  }
  if (f.has('smoke')) for (let i = 0; i < 4; i++) k.mark(oval(hx - 2 - i * 1.4 + Math.sin(t + i), wy - 2 - ((t * 2 + i * 2.2) % 8), 1.4 + i * 0.3), '#9aa3b0', 0.5)
  if (f.has('rune')) k.line(`M14,${top + 4.4 + bob}l3.4,4.2l-3.4,4.2l-3.4,-4.2ZM14,${top + 12.8 + bob}v2.8M12.6,${top + 8.6 + bob}h2.8`, '#8ff5ff', 0.8, 0.6 + 0.4 * Math.sin(t * 2.4))
}
