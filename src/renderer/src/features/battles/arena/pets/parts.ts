// The new pets of the ladder and the feat pets, drawn from their parts: a body (blob, four legs, bird, snake, bug,
// shell or fish), two colours and a list of features, as the draft drew them (draftwork pet battles, roster.js), here
// in shapes rather than pixels so they're sharp in the ring. Laid out on the draft's 32-square grid, feet on row 30,
// facing right, and sized up by S.
import type { PetDrawing } from './index'
import { type BodyKit, WILD_BODIES, wildFeatures } from './bodies'
import { eye, type Ink, limb, mix, type Mood, oval } from './ink'
import type { Hide } from './paint'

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

/** What each body is covered in. */
const HIDE: Readonly<Record<string, Hide>> = {
  quad: 'fur', otter: 'fur', ape: 'fur', bulk: 'fur', hoof: 'fur', bat: 'fur', moth: 'fur', spider: 'fur', puff: 'fur',
  bird: 'feather',
  fish: 'scale', serpent: 'scale', croc: 'scale', wyrm: 'scale', seahorse: 'scale',
  bug: 'shell', crab: 'shell', scorpion: 'shell', shell: 'shell', snail: 'shell', clam: 'shell', urchin: 'shell',
  golem: 'stone', treant: 'wood', log: 'wood', bin: 'metal', crystal: 'glass', wisp: 'glass', jelly: 'glass',
}
const hideFor = (p: PetParts): Hide =>
  p.f.includes('scales') ? 'scale' : p.f.some((x) => x === 'shaggy' || x === 'fluff') || (p.body === 'blob' && p.f.some((x) => x === 'longears' || x === 'roundears')) ? 'fur' : (HIDE[p.body] ?? 'skin')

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
      const wing = kind === 'bird' ? ('feather' as const) : undefined
      // a fan of long feathers, the short ones laid over their roots
      for (let i = 0; i < 6; i++)
        k.at(13.4 - i * 0.5, top + 4 + bob, -1.1 + i * 0.3 + flap * (1 - i * 0.12), () => k.body(`M-0.6,0.6C-2.6,-4 -2.4,-9.5 ${n(-0.6 - i * 0.1)},${n(-14.4 + i * 1.1)}C1.6,-10.4 2.2,-4.6 1.2,0.8Z`, mix(D, A, i % 2 ? 0.16 : 0.05), { depth: 0.6, edge: true, hide: wing }))
      for (let i = 0; i < 4; i++)
        k.at(13.2 - i * 0.5, top + 4.4 + bob, -0.95 + i * 0.36 + flap * (1 - i * 0.12), () => k.body('M-0.8,0.6C-2.4,-2.6 -2,-6 -0.2,-8.2C1.8,-6 2.2,-2.6 1.2,0.8Z', mix(L, A, i % 2 ? 0.42 : 0.3), { depth: 0.6, edge: true, hide: wing }))
    }
    if (f.has('quills'))
      for (let x = 5; x < 22; x += 2)
        k.body(`M${x - 1},${top + 3.6 + bob}Q${x - 1.2},${top - 0.4 + bob} ${x - 3.6},${top - 3.4 - (x % 4) + bob}Q${x + 0.4},${top - 1 + bob} ${x + 1.1},${top + 3.4 + bob}Z`, x % 4 ? D : A, { depth: 0.3, hide: 'plain' })
    if (f.has('glow')) k.glow(back[0], back[1] + bob, 7 + Math.sin(t * 4) * 0.6, A, 0.8)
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
    // a feathered thigh, a thin shank and three toes
    const shank = (x: number, y: number, i: number) => {
      const up = step(i)
      for (const [dx, dy] of [[2.7, 0.3], [1.3, 0.7], [-1.5, 0.4]] as const) k.body(limb([[x + 1, 28.8 - up, 0.55], [x + 1 + dx * 0.6, 28.7 + dy * 0.4 - up, 0.5], [x + 1 + dx, 29 + dy * 0.6 - up, 0.24]]), ORANGE, { depth: 0.2, hide: 'plain' })
      k.body(limb([[x + 0.7, y + 1, 0.8], [x + 1, 28.9 - up, 0.55]]), ORANGE, { depth: 0.2, hide: 'plain' })
      k.body(limb([[x + 0.4, y - 0.6, 2], [x + 0.8, y + 2.4, 1]]), D, { depth: 0.4 })
    }
    if (f.has('tall')) {
      shank(11, 19, 0)
      shank(15, 19, 1)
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
      if (f.has('oneleg')) shank(13, 23, 0)
      else {
        shank(10.6, 23, 0)
        shank(15, 23, 1)
      }
      bodyOval(14, 19, 8, 6)
      k.body(oval(21, 12 + bob, 4.5, 4.2), B, { depth: 1, hi: L, lo: D })
      H = { x: 21, y: 12 + bob, r: 4.5 }
    }
    // the wing folded on its side
    if (!f.has('bigwings')) {
      for (const [i, c] of [0.3, 0.12, 0].entries())
        k.at(16.6 - i * 0.6, 17.4 + bob - i * 0.9, 0.1 - i * 0.16, () => k.body(`M1,-1.6Q-5,-3 ${-12.6 + i * 2.2},${1.8 + i * 0.3}Q-8,${3.4 - i * 0.2} -2,${3 - i * 0.4}Q1.8,2 1,-1.6Z`, mix(D, NIGHT, c), { depth: 0.6, edge: true }))
      k.at(17.4, 16.4 + bob, 0.05, () => k.body('M0.4,-1.8Q-6,-2.6 -7.4,0.8Q-3.4,3.2 0,2.2Q2,0.6 0.4,-1.8Z', mix(B, D, 0.4), { depth: 0.6, edge: true }))
    }
    const bk = f.has('bigbeak') ? 6 : 3
    k.body(`M${H.x + H.r - 1.2},${H.y + 0.6}L${H.x + H.r + bk * 0.62},${H.y + 1.3}Q${H.x + H.r + 0.4},${H.y + 2.6} ${H.x + H.r - 1.2},${H.y + 2}Z`, darker(A, 0.28), { depth: 0.4, hide: 'plain' })
    k.body(`M${H.x + H.r - 1.2},${H.y - 1.4}Q${H.x + H.r + bk * 0.7},${H.y - 1.6} ${H.x + H.r + bk},${H.y + 1.7}Q${H.x + H.r + bk * 0.5},${H.y + 0.9} ${H.x + H.r - 1.2},${H.y + 1.2}Z`, A, { depth: 0.5, lo: darker(A, 0.3), hide: 'plain' })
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
    const fin = mix(D, A, 0.22)
    // a ragged tail, and a back and belly fin with rays in them
    k.body(`M6.4,15.6Q2.6,14 0.2,${9.6 + fl}Q-1.4,${10.6 + fl} -0.6,${13 + fl}Q0.4,14.6 -0.8,16.2Q1.2,17.4 -0.6,${19.2 + fl}Q0.2,${21 + fl} -0.8,${23.4 + fl}Q3,${21.6 + fl * 0.6} 6.4,18.6Z`, fin, { depth: 0.5, hide: 'plain' })
    k.body(`M9,${12.4 + bob}Q9.6,${8 + bob} 12.4,${6.6 + bob}Q12.8,${7.8 + bob} 14,${7 + bob}Q14.6,${8.6 + bob} 16.4,${8.2 + bob}Q17,${9.6 + bob} 19,${11.6 + bob}Z`, fin, { depth: 0.5, hide: 'plain' })
    k.body(`M12,${22 + bob}Q11.4,${25 + bob} 9.2,${26.6 + bob}Q13.4,${26.8 + bob} 16.4,${22.4 + bob}Z`, fin, { depth: 0.4, hide: 'plain' })
    for (const p of [`M5.4,16.4Q2.6,14.6 0.4,${11.4 + fl}`, `M5.4,17Q2.4,16.8 0.2,16.4`, `M5.4,17.8Q2.6,19.4 0.4,${21.6 + fl}`, `M11,${11.6 + bob}L12.6,${8 + bob}`, `M13.4,${11 + bob}L14.4,${8.4 + bob}`, `M15.8,${11 + bob}L16.4,${9.4 + bob}`]) k.line(p, darker(fin, 0.3), 0.32, 0.7)
    if (f.has('fin')) k.body(`M10,${12 + bob}Q13.6,${9 + bob} 13,${3 + bob}Q18.6,${6 + bob} 20,${12 + bob}Z`, D, { depth: 0.5 })
    k.body(`M4.4,${17 + bob}Q9,${10.4 + bob} 17,${10.6 + bob}Q24,${11 + bob} 26.8,${15.4 + bob}Q27.4,${16.8 + bob} 26.6,${18.2 + bob}Q23.4,${23.8 + bob} 15.4,${23.8 + bob}Q8,${23.4 + bob} 4.4,${17 + bob}Z`, B, { depth: 1.2, hi: L, lo: D })
    k.mark(`M7,${19.2 + bob}Q16,${20 + bob} 26,${18.6 + bob}Q22,${24.4 + bob} 15.4,${24.2 + bob}Q10,${23.8 + bob} 7,${19.2 + bob}Z`, A, 0.75)
    // the gill, the little side fin, and a mouth turned down
    k.line(`M19.6,${12.6 + bob}Q17.4,${16.6 + bob} 19.4,${21 + bob}`, darker(D, 0.2), 0.6, 0.75)
    k.at(16.6, 18.6 + bob, 0.2 + Math.sin(t * 5) * 0.2, () => k.body('M0.6,-1Q-2.6,-0.8 -5,1.6Q-3.6,2 -4,3.2Q-1.6,3.4 0.6,1.2Z', fin, { depth: 0.4, edge: true, hide: 'plain' }))
    k.line(`M26.7,${17.6 + bob}Q24.6,${17.2 + bob} 23.6,${19 + bob}`, NIGHT, 0.5)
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
    else if (f.has('dizzy') && !m.hurt) {
      // an eye that's gone round and round
      eye(k, ex, ey, er * 1.25, { ...m, t: 0 }, { lid, brow: -0.25 })
      k.sharp(() => {
        k.mark(oval(ex, ey + er * 0.08, er * 1.08), '#f4f1e6')
        const turns = Array.from({ length: 26 }, (_, i) => `${n(ex + Math.cos(i * 0.55 + t) * er * i * 0.036)},${n(ey + er * 0.08 + Math.sin(i * 0.55 + t) * er * i * 0.036)}`)
        k.line(`M${turns.join('L')}`, NIGHT, er * 0.2)
      })
    }
    else eye(k, ex, ey, er, m, { lid, brow: f.has('angry') ? 0.55 : undefined })
    // a mouth for the round ones
    if (kind === 'blob' && !m.hurt) k.line(`M${hx + 2},${hy + 3}Q${hx + 4},${hy + 4.4} ${hx + 6},${hy + 2.6}`, NIGHT, 0.5)
  }

  /* ---------- features on and around it ---------- */
  const wig = Math.sin(t * 2.4) * 0.12
  // where a thing worn on the head starts
  // (a round one's face is bigger than the top of it, so that's lower than its face says)
  const crown = kind === 'blob' ? 12 : hy - hr
  const wy = wild?.wear ?? crown
  if (f.has('ears') && kind === 'bird') {
    // an owl's tufts
    k.at(hx - 2.4, hy - hr + 1.2, -0.5, () => k.body('M-1.1,0.8Q-0.9,-2 0,-3.8Q1,-1.6 1.2,0.8Z', D, { depth: 0.4 }))
    k.at(hx + 2, hy - hr + 1, 0.25, () => k.body('M-1.2,0.9Q-1,-2 0.2,-4Q1.2,-1.6 1.2,0.9Z', mix(B, D, 0.5), { depth: 0.4 }))
  } else if (f.has('ears')) {
    k.body(`M${hx - 4},${crown + 2.2}Q${hx - 4.2},${crown - 1.4} ${hx - 2.7},${crown - 3.2}Q${hx - 0.9},${crown - 1.6} ${hx - 0.5},${crown + 1.4}Z`, D, { depth: 0.4 })
    k.body(`M${hx},${crown + 1.6}Q${hx + 0.2},${crown - 1.6} ${hx + 2},${crown - 3.4}Q${hx + 3.5},${crown - 1.4} ${hx + 3.5},${crown + 2.2}Z`, B, { depth: 0.4 })
    k.mark(`M${hx + 1},${crown + 0.8}Q${hx + 1.2},${crown - 1} ${hx + 2},${crown - 2}Q${hx + 2.8},${crown - 0.8} ${hx + 2.7},${crown + 1}Z`, mix(A, D, 0.35))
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
      k.body(`M${hx + s * 1.6 - 1},${crown + 1}Q${hx + s * 4.4 - 0.6},${crown - 0.6} ${hx + s * 3.6},${crown - 4.4}Q${hx + s * 5.6 + 0.6},${crown - 0.4} ${hx + s * 1.6 + 1},${crown + 1.2}Z`, '#e6dcc6', { depth: 0.3, hide: 'plain' })
  if (f.has('bighorns')) k.line(`M${hx - 1},${hy - 4}a3,3 0 1,1 -2.5,4.2`, '#c9b48a', 1.6)
  if (f.has('horn')) k.body(`M${hx + 0.2},${crown + 0.5}L${hx + 3.6},${crown - 6}L${hx + 2.2},${crown + 0.4}Z`, '#f2c23a', { depth: 0.3, hi: '#fff6d6' })
  if (f.has('beard')) k.body(`M${hx},${hy + hr - 1}L${hx + 3},${hy + hr - 1}L${hx + 1.6},${hy + hr + 3}Z`, A, { depth: 0.3 })
  if (f.has('mane')) for (let a = 1.2; a < 4.9; a += 0.42) k.body(oval(hx + Math.cos(a) * (hr + 0.6), hy + Math.sin(a) * (hr + 0.6), 1.9), A, { depth: 0.4 })
  if (f.has('wings')) {
    const fl = Math.sin(t * 14) * 0.3
    k.at(14, top + 3 + bob, -0.4 + fl, () => k.body(oval(-1, -2, 5, 2.6), lighter(B, 0.55), { depth: 0.3, alpha: 0.75 }))
  }
  if (f.has('antennae')) {
    const sw = Math.sin(t * 3) * 0.6
    k.line(`M${hx},${crown + 0.5}Q${hx - 1},${crown - 2} ${hx - 2 + sw},${crown - 4}`, NIGHT, 0.5)
    k.line(`M${hx + 1},${crown + 0.5}Q${hx + 2},${crown - 2} ${hx + 3 + sw},${crown - 4}`, NIGHT, 0.5)
    k.mark(oval(hx - 2 + sw, crown - 4.4, 0.7), A)
    k.mark(oval(hx + 3 + sw, crown - 4.4, 0.7), A)
  }
  if (f.has('spots')) for (let i = 0; i < 7; i++) k.mark(oval(8 + ((i * 5) % 13), top + 4 + ((i * 3) % 5) + bob, 0.8), f.has('polka') ? '#e0383b' : A)
  if (f.has('polka')) for (let i = 0; i < 8; i++) k.mark(oval(8 + ((i * 7) % 15), top + 4 + ((i * 5) % 6) + bob, 1.1), '#e0383b')
  if (f.has('stripes') && kind !== 'snake') for (let x = 9; x < 21; x += 4) k.mark(`M${x},${top + 2 + bob}h1.2v6h-1.2Z`, A)
  if (f.has('stripe')) k.mark(`M${hx - 1},${crown + 0.2}h6v1.4h-6Z`, '#eff4fa')
  if (f.has('fluff')) for (let i = 0; i < 6; i++) k.body(oval(8 + i * 3, top + (i % 2) + bob, 1.4), L, { depth: 0.2 })
  if (f.has('scales')) for (let x = 8; x < 20; x += 3) for (let y = top + 3; y < top + 9; y += 3) k.line(`M${x - 1},${y + bob}q1,1 2,0`, A, 0.4)
  if (f.has('grid')) {
    for (let x = 6; x < 23; x += 3) k.line(seg(x, top + 1 + bob, x, top + 10 + bob), A, 0.3)
    for (let y = top + 2; y < top + 11; y += 3) k.line(seg(6, y + bob, 22, y + bob), A, 0.3)
  }
  if (f.has('cobbles') && kind !== 'shell') for (let i = 0; i < 6; i++) k.mark(oval(8 + ((i * 5) % 16), top + 4.5 + ((i * 3) % 7) + bob, 1, 0.6), A)
  if (f.has('belly')) k.mark(oval(hx - 7, hy + 6, 5, 4), A)
  if (f.has('mask')) k.mark(`M${hx - 1.5},${hy - 2.4}h7v2.2h-7Z`, A, 0.85)
  if (f.has('whiskers')) k.line(`M${hx + hr},${hy + 1}l3,-1M${hx + hr},${hy + 2}l3,1`, NIGHT, 0.2)
  if (f.has('tusks')) for (const dx of [-1.6, 0.4]) k.body(`M${hx + hr + dx},${hy + hr - 1.5}q0.4,3 1.4,3.4q-0.2,-2.4 -0.4,-3.4Z`, '#f4f1e6', { depth: 0.2 })
  if (f.has('helmet')) {
    const by = wild?.wear !== undefined ? wild.wear + hr * 0.65 : hy
    k.body(`M${hx - hr - 1},${by - hr * 0.35}A${hr + 1},${hr * 0.85} 0 0,1 ${hx + hr},${by - hr * 0.35}Z`, A, { depth: 0.6 })
    k.body(`M${hx - hr - 1},${by - hr * 0.45}l-4,0.6l4,0.6Z`, A, { depth: 0.3 })
  }
  if (f.has('cap')) {
    const w = Math.max(2.4, hr * 0.8)
    k.body(`M${hx + w * 0.5},${wy - 0.9}Q${hx + w * 1.3},${wy - 1.3} ${hx + w * 1.95},${wy - 0.1}Q${hx + w * 1.2},${wy + 0.1} ${hx + w * 0.4},${wy + 0.2}Z`, mix(A, NIGHT, 0.18), { depth: 0.3, hide: 'cloth' })
    k.body(`M${hx - w},${wy + 0.2}C${hx - w * 1.1},${wy - w * 1.1} ${hx + w * 0.8},${wy - w * 1.3} ${hx + w},${wy - 0.2}Q${hx},${wy + 0.7} ${hx - w},${wy + 0.2}Z`, A, { depth: 0.6, hide: 'cloth' })
    k.line(`M${hx - w * 0.1},${wy - w * 0.85}Q${hx - w * 0.5},${wy - w * 0.4} ${hx - w * 0.4},${wy + 0.3}`, mix(A, NIGHT, 0.4), 0.2, 0.7)
  }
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
    k.body(`M${hx - hr},${crown * 0.5}A${hr},${hr * 0.7} 0 0,1 ${hx + hr},${crown * 0.5}Q${hx},${crown * 0.2} ${hx - hr},${crown * 0.5}Z`, '#eff4fa', {
      depth: 0.4,
    })
  if (f.has('flame'))
    for (let i = 0; i < 5; i++) {
      const h = 3.5 + ((i * 7) % 3) + Math.sin(t * 9 + i) * 1
      k.body(`M${hx - 4.8 + i * 2},${wy + 1.4}Q${hx - 6 + i * 2},${wy - h * 0.4} ${hx - 3.6 + i * 1.6 + Math.sin(t * 7 + i)},${wy - h * 1.15}Q${hx - 2.4 + i * 2},${wy - h * 0.5} ${hx - 2.6 + i * 2},${wy + 1.4}Z`, i % 2 ? '#f2a83a' : ORANGE, { depth: 0.2, hide: 'flame' })
    }
  if (f.has('banana')) k.body(`M${hx + hr},${hy + 3}q2.4,0.6 4,-2.2l0.6,0.4q-1.4,3.6 -4.6,2.8Z`, '#f2c23a', { depth: 0.3 })
  if (f.has('bottle') || f.has('bottles'))
    for (let i = 0; i < (f.has('bottles') ? 3 : 1); i++) {
      k.body(`M${9 + i * 4},${top - 5 + bob}h3v6h-3Z`, '#77c3ff', { depth: 0.4 })
      k.body(`M${9.3 + i * 4},${top - 7 + bob}h2.4v2h-2.4Z`, '#eff4fa', { depth: 0.2, hide: 'plain' })
      k.mark(`M${9 + i * 4},${top - 3 + bob}h3v1.2h-3Z`, '#2f6fe0')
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
  if (f.has('puddle')) k.body(`M3,29.8Q7,28 12,28.7Q18,27.8 23,28.6Q28,28.2 29.4,29.8Q25,31.6 16,31.5Q6,31.6 3,29.8Z`, '#3f86c8', { depth: 0.4, hide: 'water' })
  if (f.has('cold')) for (let i = 0; i < 5; i++) k.glow(4 + i * 6, 4 + (i % 2) * 3 + ((t * 2 + i) % 4), 1.3, '#d7ecfa')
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
    for (let i = 0; i < 9; i++) k.glow(4 + ((i * 11) % 24), 10 + ((i * 7) % 16), 1.3 + 0.7 * Math.abs(Math.sin(t * 2 + i)), i % 2 ? '#fff0b8' : '#dcb8ff')
  if (f.has('shine')) k.mark(oval(12.5, top + 3 + bob, 1, 0.5), '#ffffff', 0.9)
  if (f.has('upside')) k.line(seg(10, 2, 24, 2), '#6b7a90', 0.8)
  if (f.has('fins') && kind !== 'serpent') k.body(`M12.6,${top + 2.6 + bob}Q13.6,${top - 1.4 + bob} 11.6,${top - 3.4 + bob}Q17,${top - 2.4 + bob} 18.4,${top + 2.4 + bob}Q15.6,${top + 1.4 + bob} 12.6,${top + 2.6 + bob}Z`, A, { depth: 0.3 })
  wildFeatures(f, kit, H, back, top, wild?.wear)
}

/** A part-drawn pet as the arena stands it: 32 grid squares to a side, sized up by S, its feet at 0, 0. */
export function partsDrawing(p: PetParts): PetDrawing {
  const big = p.f.includes('big')
  return {
    draw: (k, m) => {
      k.hide = hideFor(p)
      k.tone = p.col[0]
      k.at(-16 * S, -30 * S, 0, () => drawParts(p, k, m), S)
    },
    h: 30 * S,
    w: 32 * S,
    size: big ? 0.86 : 0.74,
    flies: fliesOf(p),
  }
}
