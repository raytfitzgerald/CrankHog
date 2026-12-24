// The new pets of the ladder and the feat pets, drawn from their parts: a body (blob, four legs, bird, snake, bug,
// shell or fish), two colours and a list of features, as the draft drew them (draftwork pet battles, roster.js), here
// in shapes rather than pixels so they're sharp in the ring. Laid out on the draft's 32-square grid, feet on row 30,
// facing right, and sized up by S.
import type { PetDrawing } from './index'
import { type BodyKit, WILD_BODIES, wildFeatures } from './bodies'
import { eye, type Ink, limb, mix, type Mood, oval } from './ink'

/** What a part-drawn pet is made of. */
export interface PetParts {
  readonly body: string
  readonly col: readonly [string, string]
  readonly f: readonly string[]
}

const S = 3
const NIGHT = '#0b1428'
const ORANGE = '#e88826'
const lighter = (c: string, k = 0.3) => mix(c, '#ffffff', k)
const darker = (c: string, k = 0.3) => mix(c, '#0b1428', k)
const n = (v: number) => Math.round(v * 100) / 100
const seg = (x1: number, y1: number, x2: number, y2: number) => `M${n(x1)},${n(y1)}L${n(x2)},${n(y2)}`

/** Whether it hovers over its pad rather than standing on it. */
const fliesOf = (p: PetParts): boolean => !!WILD_BODIES[p.body]?.flies || (p.f.includes('bigwings') && !WILD_BODIES[p.body] && p.body !== 'quad' && p.body !== 'snake')

interface Head {
  x: number
  y: number
  r: number
}

function drawParts(p: PetParts, k: Ink, m: Mood): void {
  const f = new Set(p.f)
  const [B, A] = p.col
  const D = darker(B, 0.32)
  const L = lighter(B, 0.28)
  const t = m.t
  const bob = Math.sin(t * 3.1) * 0.35 * (m.tired ? 0.5 : 1)
  const step = (i: number) => Math.max(0, Math.sin(t * 5 + i * 1.7)) * 0.6
  const lid = darker(B, 0.12)
  let H: Head
  let back: [number, number] = [8, 19]
  let top = 13

  const leg = (x: number, y0: number, y1: number, c: string, i: number) =>
    k.body(
      limb([
        [x + 1, y0, 1.3],
        [x + 1, y1 - 1 - step(i), 1.1],
      ]),
      c,
      { depth: 0.5 },
    )
  const bodyOval = (cx: number, cy: number, rx: number, ry: number, c = B) => k.body(oval(cx, cy + bob, rx, ry), c, { depth: 1.2, hi: L, lo: D })

  /* ---------- behind the body: tails, wings, quills ---------- */
  const behind = () => {
    const [tx, ty] = back
    const sway = Math.sin(t * 4) * 0.8
    if (f.has('tail')) k.line(`M${tx},${ty + bob}Q${tx - 5},${ty - 2 + sway} ${tx - 6},${ty - 8 + sway}`, f.has('stripes') ? A : D, 1.4)
    if (f.has('bushy')) {
      k.body(oval(tx - 3, ty - 5 + sway * 0.5, 3, 5), B, { depth: 0.8 })
      k.mark(oval(tx - 3, ty - 8 + sway * 0.5, 2, 2), A)
    }
    if (f.has('tails9')) for (let i = 0; i < 5; i++) k.body(oval(tx - 2 - i, ty - 3 - i * 1.6 + sway * 0.3 * i, 2, 3), i % 2 ? A : B, { depth: 0.6 })
    if (f.has('bigwings')) {
      const flap = Math.sin(t * 7) * 0.25
      k.at(13, top + 3 + bob, -0.5 + flap, () => k.body('M0,0C-4,-12 -12,-14 -14,-8C-12,-4 -6,-1 0,0Z', L, { depth: 0.8, lo: A }))
      k.at(13, top + 3 + bob, -0.2 - flap, () => k.body('M0,0C-2,-10 -8,-13 -11,-9C-9,-5 -4,-1 0,0Z', mix(L, A, 0.4), { depth: 0.8 }))
    }
    if (f.has('quills'))
      for (let x = 5; x < 22; x += 2)
        k.body(`M${x - 1},${top + 3 + bob}L${x - 2.5},${top - 3 - (x % 4) + bob}L${x + 1},${top + 2.5 + bob}Z`, x % 4 ? D : A, { depth: 0.3 })
    if (f.has('glow')) k.mark(oval(back[0], back[1] + bob, 4 + Math.sin(t * 4) * 0.6), A, 0.35)
    if (f.has('ring') && p.body !== 'snake') k.line(`M2,${20}A14,4 0 1,0 30,20`, A, 0.8, 0.8)
    if (f.has('cog')) for (let a = 0; a < 6.28; a += 0.52) k.body(oval(16 + Math.cos(a + t) * 11, 20 + Math.sin(a + t) * 10, 1.2), A, { depth: 0.3 })
  }

  /* ---------- the body ---------- */
  const kind = p.body
  const wild = WILD_BODIES[kind]
  const kit: BodyKit = { k, m, bob, main: B, accent: A, dark: D, light: L, lid }
  if (wild) {
    back = [wild.back[0], wild.back[1]]
    top = wild.top
    behind()
    H = wild.draw(kit)
  } else if (f.has('trio')) {
    behind()
    ;[6, 15, 24].forEach((x, i) => {
      const b = Math.sin(t * 4 + i) * 0.4
      leg(x - 2, 25, 29, D, i)
      leg(x + 1, 25, 29, D, i + 1)
      k.body(oval(x, 23 + b, 4, 3), B, { depth: 1, hi: L, lo: D })
      k.body(oval(x + 3, 20.6 + b, 2.6, 2.3), B, { depth: 0.8, hi: L })
      if (f.has('roundears')) k.body(oval(x + 2, 18.4 + b, 1.1), B, { depth: 0.4 })
      eye(k, x + 4, 20.2 + b, 0.8, { ...m, t: m.t + i }, { lid })
    })
    H = { x: 24, y: 20, r: 2.5 }
    top = 20
  } else if (kind === 'blob') {
    behind()
    if (f.has('tentacles'))
      for (let i = 0; i < 5; i++) {
        const x0 = 8 + i * 4
        const w = Math.sin(t * 3 + i) * 1.4
        k.body(
          limb([
            [x0, 24, 1.6],
            [x0 - 1 + w, 27, 1.2],
            [x0 - 2 + (i % 2) * 4 + w, 30, 0.6],
          ]),
          i % 2 ? B : D,
          { depth: 0.4 },
        )
      }
    else {
      k.body(oval(11.5, 28.6, 1.8, 1), D, { depth: 0.3 })
      k.body(oval(20.5, 28.6, 1.8, 1), D, { depth: 0.3 })
    }
    // a blob squashes as it breathes
    const sq = Math.sin(t * 3.1) * 0.35
    k.body(oval(16, 20 + sq * 0.5, 10 + sq * 0.5, 9 - sq * 0.5), B, { depth: 1.6, hi: L, lo: D })
    H = { x: 18, y: 17 + sq * 0.5, r: 9 }
    back = [6, 20]
    top = 11
  } else if (kind === 'quad') {
    behind()
    const air = f.has('air')
    const by = air ? 17 : 20
    if (f.has('long')) {
      leg(5, 22, 29, D, 0)
      leg(19, 22, 29, D, 1)
      bodyOval(14, 20, 11, 4)
      leg(8, 22, 29, B, 2)
      leg(22, 22, 29, B, 3)
    } else if (air) {
      bodyOval(14, 17, 9, 5)
      leg(7, 20, 24, B, 0)
      leg(19, 20, 24, B, 1)
    } else {
      leg(8, 23, 29, D, 0)
      leg(17, 23, 29, D, 1)
      bodyOval(14, 20, 9, 5.5)
      leg(11, 23, 29, B, 2)
      leg(20, 23, 29, B, 3)
    }
    if (f.has('humps')) {
      k.body(oval(10, by - 5.5 + bob, 3.5, 3), B, { depth: 0.8, hi: L })
      k.body(oval(17, by - 5.5 + bob, 3.5, 3), B, { depth: 0.8, hi: L })
    }
    const hy = (air ? 12 : 15) + bob
    k.body(
      limb([
        [19, by - 1 + bob, 3.4],
        [23, hy + 1, 3.6],
      ]),
      B,
      { depth: 0.8 },
    )
    k.body(oval(24, hy, 5, 4.5), B, { depth: 1.2, hi: L, lo: D })
    k.body(oval(28, hy + 1.5, 2.1, 1.7), mix(B, A, 0.25), { depth: 0.6 })
    k.mark(oval(29.6, hy + 1, 0.7, 0.55), NIGHT)
    H = { x: 24, y: hy, r: 5 }
    back = [5, 18]
    top = 14
    if (f.has('hang')) {
      k.line(seg(2, 6, 30, 6), '#6b5a4a', 1)
      k.line(seg(12, 7, 12, 15), D, 1.2)
      k.line(seg(20, 7, 20, 15), D, 1.2)
    }
  } else if (kind === 'bird') {
    behind()
    const legC = ORANGE
    if (f.has('tall')) {
      leg(11, 21, 30, legC, 0)
      leg(15, 21, 30, legC, 1)
      bodyOval(14, 16, 6, 5)
      k.body(
        limb([
          [17, 14 + bob, 1.6],
          [20, 8 + bob, 1.4],
        ]),
        B,
        { depth: 0.6 },
      )
      k.body(oval(21, 6 + bob, 3.5, 3.2), B, { depth: 1, hi: L })
      H = { x: 21, y: 6 + bob, r: 3.5 }
    } else {
      if (f.has('oneleg')) leg(13, 23, 29, legC, 0)
      else {
        leg(11, 23, 29, legC, 0)
        leg(15, 23, 29, legC, 1)
      }
      bodyOval(14, 19, 8, 6)
      k.body(oval(21, 12 + bob, 4.5, 4.2), B, { depth: 1, hi: L, lo: D })
      H = { x: 21, y: 12 + bob, r: 4.5 }
    }
    // the wing folded on its side
    if (!f.has('bigwings')) k.body(`M7,${17 + bob}C10,${14 + bob} 17,${15 + bob} 18,${19 + bob}C15,${23 + bob} 9,${22 + bob} 7,${17 + bob}Z`, D, { depth: 0.6 })
    const bk = f.has('bigbeak') ? 6 : 3
    k.body(`M${H.x + H.r - 0.6},${H.y - 1.2}L${H.x + H.r + bk},${H.y + 0.2}L${H.x + H.r - 0.6},${H.y + 1.6}Z`, A, { depth: 0.5, lo: darker(A, 0.3) })
    back = [5, 19]
    top = 13
  } else if (kind === 'snake') {
    behind()
    const zig = f.has('zigzag')
    if (f.has('ring')) {
      for (let a = 0; a < 6.28; a += 0.52)
        k.body(oval(16 + Math.cos(a + t * 0.6) * 9, 17 + Math.sin(a + t * 0.6) * 9, 3.2), Math.sin(a * 3) > 0 ? B : A, { depth: 0.6 })
      k.body(oval(24, 10, 3.5, 3.2), L, { depth: 0.8 })
      H = { x: 24, y: 10, r: 3.5 }
    } else {
      const pts: [number, number, number][] = []
      for (let x = 3; x <= 23; x += 2) {
        const y = zig ? 22 - (Math.abs(((x / 4) % 2) - 1) - 0.5) * 8 : 23 + Math.sin(x / 3 + t * 2.4) * 1.6
        pts.push([x, y, 2.6 - (23 - x) * 0.04])
      }
      k.body(limb(pts), B, { depth: 1, hi: L, lo: D })
      pts.forEach(([x, y], i) => {
        const c =
          f.has('segments') && i % 2
            ? D
            : f.has('trackstripes')
              ? ['#1e59cd', '#e0383b', '#eff4fa', '#77c3ff'][i % 4]!
              : f.has('stripes') && i % 2 === 0
                ? A
                : null
        if (c) k.mark(oval(x, y, 1.6, 2.2), c)
      })
      const last = pts[pts.length - 1]!
      k.body(
        limb([
          [last[0], last[1], 2.4],
          [26, 18 + bob, 2.6],
        ]),
        B,
        { depth: 0.6 },
      )
      k.body(oval(26, 18 + bob, 4, 3.6), B, { depth: 1, hi: L, lo: D })
      H = { x: 26, y: 18 + bob, r: 4 }
      // its tongue, now and then
      if (t % 2.6 < 0.4 && !m.hurt) k.line(`M${H.x + H.r},${H.y + 1}l2,0l1,-0.8M${H.x + H.r + 2},${H.y + 1}l1,0.8`, '#e0383b', 0.4)
    }
    if (f.has('heads3'))
      for (const [x, y] of [
        [18, 9],
        [28, 8],
      ] as const) {
        k.body(
          limb([
            [x > 20 ? 22 : 20, 20, 1.6],
            [x, y + 1.5 + bob, 1.6],
          ]),
          B,
          { depth: 0.5 },
        )
        k.body(oval(x, y + bob, 3, 2.6), B, { depth: 0.8, hi: L })
        eye(k, x + 1.2, y - 0.4 + bob, 0.9, m, { lid })
      }
    back = [3, 23]
    top = 16
  } else if (kind === 'bug') {
    behind()
    if (f.has('disc')) {
      k.at(9, 18, t * 3, () => {
        k.body(oval(0, 0, 8), '#1a1d24', { depth: 0.8 })
        k.mark(oval(0, 0, 6), '#3a4152')
        k.line('M-5,0H5', '#5d6a86', 0.5)
        k.mark(oval(0, 0, 1.5), '#c9d6e6')
      })
    }
    for (let i = 0; i < 3; i++) {
      const s = step(i) * 1.4
      k.line(`M${12 + i * 4},${22 + bob}L${12 + i * 4 - 1},${25.5}L${10 + i * 4 - s},${29}`, NIGHT, 0.9)
      if (f.has('cleats')) k.mark(oval(10.5 + i * 4 - s, 29.2, 1.6, 0.6), '#e0383b')
    }
    bodyOval(15, 20, 8, 5)
    k.line(`M15,${15 + bob}V${25 + bob}`, D, 0.5)
    k.body(oval(24, 19 + bob, 3.8, 3.5), B, { depth: 1, hi: L, lo: D })
    H = { x: 24, y: 19 + bob, r: 3.8 }
    back = [7, 20]
    top = 15
    if (f.has('arms')) {
      const sw = Math.sin(t * 3) * 0.2
      k.at(23, 22 + bob, -0.9 + sw, () =>
        k.body(
          limb([
            [0, 0, 0.9],
            [6, 0, 0.8],
            [8, 3, 0.5],
          ]),
          A,
          { depth: 0.3 },
        ),
      )
    }
  } else if (kind === 'shell') {
    behind()
    leg(7, 24, 29, D, 0)
    leg(18, 24, 29, D, 1)
    k.body(oval(14, 24, 11, 2.5), mix(A, NIGHT, 0.1), { depth: 0.6 })
    k.body(`M4,${23 + bob}A10,9 0 0,1 24,${23 + bob}Z`, B, { depth: 1.6, hi: L, lo: D })
    if (f.has('cobbles')) for (let i = 0; i < 7; i++) k.mark(oval(7 + ((i * 5) % 14), 15.5 + ((i * 3) % 6) + bob, 1.8, 1.2), i % 2 ? D : L)
    else
      for (const [x, y] of [
        [9, 19],
        [14, 16],
        [19, 19],
        [14, 21],
      ] as const)
        k.mark(oval(x, y + bob, 2.2, 1.6), D, 0.55)
    k.body(
      limb([
        [23, 22 + bob, 2],
        [26, 21 + bob, 2.4],
      ]),
      mix(A, B, 0.2),
      { depth: 0.5 },
    )
    k.body(oval(26, 21 + bob, 3.5, 3), mix(A, B, 0.15), { depth: 0.8 })
    H = { x: 26, y: 21 + bob, r: 3.5 }
    back = [4, 22]
    top = 13
  } else {
    // a fish, swimming in the air of the ring
    behind()
    const fl = Math.sin(t * 6) * 1.6
    k.body(`M5,17L0,${11 + fl}L1,17L0,${23 + fl}Z`, D, { depth: 0.5 })
    if (f.has('fin')) k.body(`M11,${12 + bob}L14,${4 + bob}L19,${11 + bob}Z`, D, { depth: 0.5 })
    bodyOval(15, 17, 11, 6.5)
    k.mark(`M6,${18 + bob}Q15,${25 + bob} 24,${18 + bob}Q15,${21 + bob} 6,${18 + bob}Z`, A)
    k.line(`M20,${12 + bob}Q18,${17 + bob} 20,${22 + bob}`, D, 0.5)
    H = { x: 22, y: 15 + bob, r: 5 }
    back = [3, 17]
    top = 10
  }

  /* ---------- the face ---------- */
  const { x: hx, y: hy, r: hr } = H
  if (!f.has('trio') && !f.has('heads3') && !wild?.ownEyes) {
    const ex = hx + hr * 0.35
    const ey = hy - hr * 0.2
    const er = Math.max(0.9, Math.min(1.6, hr * 0.26))
    if (f.has('goggles')) {
      k.body(`M${hx - 1.5},${hy - 2.5}H${hx + 5}V${hy + 0.5}H${hx - 1.5}Z`, NIGHT, { depth: 0.2 })
      k.mark(oval(hx + 0.6, hy - 1, 1.1), '#77c3ff')
      k.mark(oval(hx + 3.4, hy - 1, 1.1), '#77c3ff')
    } else if (f.has('sleepy') && !m.hurt) k.line(`M${ex - er},${ey}Q${ex},${ey + er * 0.7} ${ex + er},${ey}`, NIGHT, er * 0.45)
    else if (f.has('dizzy') && !m.hurt)
      k.line(`M${ex},${ey}m-${er},0a${er},${er} 0 1,1 ${er},${er}a${er * 0.6},${er * 0.6} 0 1,1 -${er * 0.6},-${er * 0.4}`, NIGHT, er * 0.35)
    else eye(k, ex, ey, er, m, { lid, brow: f.has('angry') ? 0.55 : undefined })
    if (f.has('angry') && !m.hurt) k.line(seg(ex - er * 1.5, ey - er * 1.9, ex + er * 1.1, ey - er * 1.1), NIGHT, er * 0.45)
    // a mouth for the round ones
    if (kind === 'blob' && !m.hurt) k.line(`M${hx + 2},${hy + 3}Q${hx + 4},${hy + 4.4} ${hx + 6},${hy + 2.6}`, NIGHT, 0.5)
  }

  /* ---------- features on and around it ---------- */
  const wig = Math.sin(t * 2.4) * 0.12
  // where a thing worn on the head starts
  const wy = wild?.wear ?? hy - hr
  if (f.has('ears')) {
    k.body(`M${hx - 3.5},${hy - hr + 1.5}L${hx - 2.5},${hy - hr - 3}L${hx - 0.8},${hy - hr + 1}Z`, B, { depth: 0.4 })
    k.body(`M${hx + 0.5},${hy - hr + 1}L${hx + 2},${hy - hr - 3}L${hx + 3},${hy - hr + 1.5}Z`, B, { depth: 0.4 })
    k.mark(`M${hx + 1.2},${hy - hr + 0.6}L${hx + 2},${hy - hr - 1.8}L${hx + 2.5},${hy - hr + 0.8}Z`, A)
  }
  if (f.has('tufts')) {
    k.line(seg(hx - 2.5, hy - hr - 2.5, hx - 2.2, hy - hr - 4.5), NIGHT, 0.6)
    k.line(seg(hx + 2, hy - hr - 2.5, hx + 2.3, hy - hr - 4.5), NIGHT, 0.6)
  }
  if (f.has('longears')) {
    if (f.has('flat')) {
      k.at(hx - 2, hy - hr + 1.5, 0.1 + wig * 0.3, () => k.body('M0,0C-3,-1.5 -7,-1.8 -9,-0.6C-7,0.8 -3,1 0,1Z', B, { depth: 0.4, lo: A }))
    } else {
      k.at(hx - 2, hy - hr + 1, -0.15 + wig, () => {
        k.body('M-1,0C-2,-4 -1.8,-7 0,-8C1.6,-7 1.6,-4 1,0Z', B, { depth: 0.5 })
        k.mark('M-0.4,-1C-0.9,-4 -0.6,-6 0,-6.6C0.6,-6 0.6,-4 0.4,-1Z', A)
      })
      k.at(hx + 1, hy - hr + 1, 0.12 + wig, () => k.body('M-1,0C-1.8,-3.6 -1.4,-6 0,-7C1.4,-6 1.4,-3.6 1,0Z', B, { depth: 0.5 }))
    }
  }
  if (f.has('roundears')) {
    k.body(oval(hx - 3, hy - hr + 0.5, 2.1), B, { depth: 0.5 })
    k.mark(oval(hx - 3, hy - hr + 0.6, 1.1), A)
    k.body(oval(hx + 2, hy - hr + 0.2, 2), B, { depth: 0.5 })
  }
  if (f.has('horns'))
    for (const s of [-1, 1])
      k.body(`M${hx + s * 1.5 - 0.6},${hy - hr + 0.6}L${hx + s * 2.6},${hy - hr - 3.4}L${hx + s * 1.5 + 0.7},${hy - hr + 0.4}Z`, '#eae4da', { depth: 0.3 })
  if (f.has('bighorns')) k.line(`M${hx - 1},${hy - 4}a3,3 0 1,1 -2.5,4.2`, '#c9b48a', 1.6)
  if (f.has('horn')) k.body(`M${hx + 0.2},${hy - hr + 0.5}L${hx + 3.6},${hy - hr - 6}L${hx + 2.2},${hy - hr + 0.4}Z`, '#f2c23a', { depth: 0.3, hi: '#fff6d6' })
  if (f.has('beard')) k.body(`M${hx},${hy + hr - 1}L${hx + 3},${hy + hr - 1}L${hx + 1.6},${hy + hr + 3}Z`, A, { depth: 0.3 })
  if (f.has('mane')) for (let a = 1.2; a < 4.9; a += 0.42) k.body(oval(hx + Math.cos(a) * (hr + 0.6), hy + Math.sin(a) * (hr + 0.6), 1.9), A, { depth: 0.4 })
  if (f.has('wings')) {
    const fl = Math.sin(t * 14) * 0.3
    k.at(14, top + 3 + bob, -0.4 + fl, () => k.body(oval(-1, -2, 5, 2.6), lighter(B, 0.55), { depth: 0.3, alpha: 0.75 }))
  }
  if (f.has('antennae')) {
    const sw = Math.sin(t * 3) * 0.6
    k.line(`M${hx},${hy - hr + 0.5}Q${hx - 1},${hy - hr - 2} ${hx - 2 + sw},${hy - hr - 4}`, NIGHT, 0.5)
    k.line(`M${hx + 1},${hy - hr + 0.5}Q${hx + 2},${hy - hr - 2} ${hx + 3 + sw},${hy - hr - 4}`, NIGHT, 0.5)
    k.mark(oval(hx - 2 + sw, hy - hr - 4.4, 0.7), A)
    k.mark(oval(hx + 3 + sw, hy - hr - 4.4, 0.7), A)
  }
  if (f.has('spots')) for (let i = 0; i < 7; i++) k.mark(oval(8 + ((i * 5) % 13), top + 4 + ((i * 3) % 5) + bob, 0.8), f.has('polka') ? '#e0383b' : A)
  if (f.has('polka')) for (let i = 0; i < 8; i++) k.mark(oval(8 + ((i * 7) % 15), top + 4 + ((i * 5) % 6) + bob, 1.1), '#e0383b')
  if (f.has('stripes') && kind !== 'snake') for (let x = 9; x < 21; x += 4) k.mark(`M${x},${top + 2 + bob}h1.2v6h-1.2Z`, A)
  if (f.has('stripe')) k.mark(`M${hx - 1},${hy - hr + 0.2}h6v1.4h-6Z`, '#eff4fa')
  if (f.has('shaggy')) for (let x = 5; x < 23; x += 2) k.line(`M${x},${top + 2 + bob}q-0.5,4 -1,7`, D, 0.6)
  if (f.has('fluff')) for (let i = 0; i < 6; i++) k.body(oval(8 + i * 3, top + (i % 2) + bob, 1.4), L, { depth: 0.2 })
  if (f.has('scales')) for (let x = 8; x < 20; x += 3) for (let y = top + 3; y < top + 9; y += 3) k.line(`M${x - 1},${y + bob}q1,1 2,0`, A, 0.4)
  if (f.has('grid')) {
    for (let x = 6; x < 23; x += 3) k.line(seg(x, top + 1 + bob, x, top + 10 + bob), A, 0.3)
    for (let y = top + 2; y < top + 11; y += 3) k.line(seg(6, y + bob, 22, y + bob), A, 0.3)
  }
  if (f.has('cobbles') && kind !== 'shell') for (let i = 0; i < 6; i++) k.mark(oval(8 + ((i * 5) % 16), top + 4.5 + ((i * 3) % 7) + bob, 1, 0.6), A)
  if (f.has('belly')) k.mark(oval(hx - 7, hy + 6, 5, 4), A)
  if (f.has('mask')) k.mark(`M${hx - 1.5},${hy - 2.4}h7v2.2h-7Z`, A, 0.85)
  if (f.has('whiskers')) k.line(`M${hx + hr},${hy + 1}l3,-1M${hx + hr},${hy + 2}l3,1`, NIGHT, 0.35)
  if (f.has('tusks')) for (const dx of [-1.6, 0.4]) k.body(`M${hx + hr + dx},${hy + hr - 1.5}q0.4,3 1.4,3.4q-0.2,-2.4 -0.4,-3.4Z`, '#f4f1e6', { depth: 0.2 })
  if (f.has('helmet')) {
    const by = wild?.wear !== undefined ? wild.wear + hr * 0.65 : hy
    k.body(`M${hx - hr - 1},${by - hr * 0.35}A${hr + 1},${hr * 0.85} 0 0,1 ${hx + hr},${by - hr * 0.35}Z`, A, { depth: 0.6 })
    k.body(`M${hx - hr - 1},${by - hr * 0.45}l-4,0.6l4,0.6Z`, A, { depth: 0.3 })
  }
  if (f.has('cap')) k.body(`M${hx - 2.4},${wy - 0.6}h4.6v-1.6q-2.3,-1.4 -4.6,0Z M${hx + 2.2},${wy - 0.6}h2.6v-0.6h-2.6Z`, A, { depth: 0.3 })
  if (f.has('crown') || f.has('headdress')) {
    const c = f.has('headdress') ? A : '#f2c23a'
    k.body(
      `M${hx - 3},${wy}V${wy - 3}L${hx - 1.5},${wy - 1.6}L${hx},${wy - 3.6}L${hx + 1.5},${wy - 1.6}L${hx + 3},${wy - 3}V${wy}Z`,
      c,
      { depth: 0.4, hi: '#fff6d6' },
    )
    if (f.has('headdress')) for (const dx of [-4, 3]) k.body(`M${hx + dx},${wy}h1.5v6h-1.5Z`, c, { depth: 0.3 })
  }
  if (f.has('halo')) k.line(`M${hx - 4},${wy - 3}a4,1.2 0 1,0 8,0a4,1.2 0 1,0 -8,0`, '#f2c23a', 0.7)
  if (f.has('snowcap'))
    k.body(`M${hx - hr},${hy - hr * 0.5}A${hr},${hr * 0.7} 0 0,1 ${hx + hr},${hy - hr * 0.5}Q${hx},${hy - hr * 0.2} ${hx - hr},${hy - hr * 0.5}Z`, '#eff4fa', {
      depth: 0.4,
    })
  if (f.has('flame'))
    for (let i = 0; i < 5; i++) {
      const h = 3.5 + ((i * 7) % 3) + Math.sin(t * 9 + i) * 1
      k.mark(`M${hx - 4 + i * 2},${wy + 1}q-1,-${h / 2} 0.8,-${h}q1.6,${h / 2} 0.6,${h}Z`, i % 2 ? '#f2c23a' : ORANGE)
    }
  if (f.has('banana')) k.body(`M${hx + hr},${hy + 3}q2.4,0.6 4,-2.2l0.6,0.4q-1.4,3.6 -4.6,2.8Z`, '#f2c23a', { depth: 0.3 })
  if (f.has('bottle') || f.has('bottles'))
    for (let i = 0; i < (f.has('bottles') ? 3 : 1); i++) {
      k.body(`M${9 + i * 4},${top - 5 + bob}h3v6h-3Z`, '#77c3ff', { depth: 0.4 })
      k.mark(`M${9.5 + i * 4},${top - 6 + bob}h2v1h-2Z`, '#eff4fa')
    }
  if (f.has('flag')) {
    const w = Math.sin(t * 5) * 0.6
    k.line(seg(hx + 3, hy + 2, hx + 3, hy - 9), '#eff4fa', 0.6)
    k.body(`M${hx + 3.3},${hy - 9}q2.6,${w} 5,0v4q-2.4,${w} -5,0Z`, '#e0383b', { depth: 0.3 })
  }
  if (f.has('hammer')) {
    k.line(seg(hx + 6, hy + 6, hx + 6, hy - 9), '#8a6a4a', 0.9)
    k.body(`M${hx + 3},${hy - 12}h7v4h-7Z`, '#5d6a86', { depth: 0.5, hi: '#9aa3b0' })
  }
  if (f.has('towel')) k.body(`M${hx - 4},${hy + hr - 1}h7v2h-5v3h-2Z`, '#eff4fa', { depth: 0.3 })
  if (f.has('watch')) {
    k.body(oval(hx + 6, hy + 4, 2.2), '#eff4fa', { depth: 0.3 })
    k.line(`M${hx + 6},${hy + 4}v-1.4M${hx + 6},${hy + 4}h1`, NIGHT, 0.3)
  }
  if (f.has('patch')) {
    k.mark(`M9,${top + 4 + bob}h4v3h-4Z`, A)
    k.mark(`M18,${top + 7 + bob}h3v2h-3Z`, A)
  }
  if (f.has('drip')) {
    const d = (t * 4) % 3
    k.mark(oval(back[0] + 3, back[1] + 5 + d, 0.6, 0.9), '#9fd2ff')
    k.mark(oval(hx - 4, hy + 4 + d, 0.6, 0.9), '#9fd2ff')
  }
  if (f.has('dust') || f.has('streaks'))
    for (let i = 0; i < 4; i++) {
      const dx = ((t * 12 + i * 3) % 6) - 3
      k.line(`M${1 + (i % 2) - dx},${20 + i * 2}h${3 + (i % 3)}`, f.has('dust') ? '#c9b48a' : '#eff4fa', 0.7, 0.8)
    }
  if (f.has('puddle')) k.mark(oval(16, 29.6, 13, 1.6), '#4c95d6', 0.85)
  if (f.has('cold')) for (let i = 0; i < 5; i++) k.mark(oval(4 + i * 6, 4 + (i % 2) * 3 + ((t * 2 + i) % 4), 0.6), '#d7ecfa')
  if (f.has('thumbs')) k.body(`M${hx + hr + 0.6},${hy + 3}h2.2v-2h-0.8v-2.2h-1.4Z`, B, { depth: 0.3 })
  if (f.has('whistle')) for (let i = 0; i < 3; i++) k.mark(oval(hx + hr + 1 + i * 1.5, hy + 1 - i * 2 - ((t * 3) % 1), 0.5), '#eff4fa')
  if (f.has('talk')) {
    // the speech bubble, on whichever side of the head stays inside the 32-square frame
    const right = hx + hr + 8 <= 31
    const bx = right ? hx + hr + 2 : Math.max(1, hx - hr - 8)
    const by = Math.max(1, hy - 8)
    k.body(right ? `M${bx},${by}h6v4h-4l-1,1.4v-1.4h-1Z` : `M${bx},${by}h6v4h-1v1.4l-1,-1.4h-4Z`, '#eff4fa', { depth: 0.3 })
  }
  if (f.has('bolt')) k.body('M26,2L22.6,8.4H26.4L23.4,14L28.8,7H25L27.4,2Z', '#f2c23a', { depth: 0.3, hi: '#fff6d6' })
  if (f.has('ruff')) for (let a = 1.5; a < 4.7; a += 0.4) k.mark(oval(hx + Math.cos(a) * (hr + 0.8), hy + 2 + Math.sin(a) * 2, 1), '#eff4fa')
  if (f.has('djinn')) k.mark(`M12,24Q11,28 14,31Q16,28 18,24Z`, A, 0.8)
  if (f.has('stars'))
    for (let i = 0; i < 9; i++) k.mark(oval(4 + ((i * 11) % 24), 10 + ((i * 7) % 16), 0.4 + 0.3 * Math.abs(Math.sin(t * 2 + i))), i % 2 ? '#fff6d6' : '#dcb8ff')
  if (f.has('shine')) k.mark(oval(12.5, top + 3 + bob, 1, 0.5), '#ffffff', 0.9)
  if (f.has('upside')) k.line(seg(10, 2, 24, 2), '#6b7a90', 0.8)
  if (f.has('fins')) k.body(`M14,${top + 2 + bob}l2,-3l2,3Z`, A, { depth: 0.3 })
  wildFeatures(f, kit, H, back, top, wild?.wear)
}

/** A part-drawn pet as the arena stands it: 32 grid squares to a side, sized up by S, its feet at 0, 0. */
export function partsDrawing(p: PetParts): PetDrawing {
  const big = p.f.includes('big')
  return {
    draw: (k, m) => k.at(-16 * S, -30 * S, 0, () => drawParts(p, k, m), S),
    h: 30 * S,
    w: 32 * S,
    size: big ? 0.86 : 0.74,
    flies: fliesOf(p),
  }
}
