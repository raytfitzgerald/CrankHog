// The five that hours of riding bring (dex/text-hours.ts), each drawn by hand on its own, as the Locker's fourteen are:
// feet at 0, 0, facing right. Nobody finds these on the map, so they may as well look it.
import { eye, type Ink, limb, type Mood, oval } from './ink'

const NIGHT = '#0b1428'
const GOLD = '#f2c23a'
const TAU = Math.PI * 2

/** 5 hours: a fox cub made of the first light of the day, its tail a small sunrise. */
export function firstlight(k: Ink, m: Mood): void {
  const t = m.t
  const bob = Math.sin(t * 3) * 0.8
  const sway = Math.sin(t * 2.4) * 0.1
  // the sunrise it carries
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.98 + (i / 8) * Math.PI * 0.86
    const r = 27 + (i % 2) * 4 + Math.sin(t * 3 + i) * 1.4
    k.at(-20, -34 + bob, a + sway, () => k.body(`M13,-2.6L${r},0L13,2.6Z`, i % 2 ? '#ffb347' : '#ffe08a', { depth: 0.6 }))
  }
  k.body(oval(-20, -34 + bob, 15), '#ff9a5a', { depth: 3, hi: '#ffe9b0', lo: '#e0608a' })
  k.mark(oval(-20, -34 + bob, 8.6), '#ffe9b0', 0.75)
  k.body(limb([[-6, -17 + bob, 6], [-16, -20 + bob, 5], [-20, -27 + bob, 3.4]]), '#ff9a5a', { depth: 1.4 })
  const leg = (x: number, c: string, i: number) => {
    const l = Math.max(0, Math.sin(t * 5 + i * 1.7)) * 1.2
    k.body(limb([[x, -14, 3.4], [x + 0.6, -7, 2.4], [x + 0.6, -2.4 - l, 2.4]]), c, { depth: 1 })
    k.body(oval(x + 1.6, -1.8 - l, 3.4, 1.9), '#6a3a6a', { depth: 0.5 })
  }
  leg(-2, '#d9688a', 0)
  leg(13, '#d9688a', 1)
  k.body(oval(6, -18 + bob, 13.4, 8.6), '#ff9a6a', { depth: 2.6, hi: '#ffd9a0', lo: '#c9588a' })
  k.mark(oval(8, -13 + bob, 8, 3.2), '#fff1d0', 0.9)
  leg(2.4, '#ff9a6a', 2)
  leg(17, '#ff9a6a', 3)
  // ears tipped with the last of the night
  k.body(`M13,${-40 + bob}L9,${-56 + bob}L22,${-45 + bob}Z`, '#ff9a6a', { depth: 1.2 })
  k.mark(`M10.6,${-50 + bob}L9,${-56 + bob}L14.4,${-51.4 + bob}Z`, '#3a2a5a')
  k.body(`M24,${-45 + bob}L30,${-57 + bob}L33,${-41 + bob}Z`, '#ff9a6a', { depth: 1.2 })
  k.mark(`M28,${-52.4 + bob}L30,${-57 + bob}L31.2,${-51 + bob}Z`, '#3a2a5a')
  k.body(`M9,${-36 + bob}Q11,${-48 + bob} 23,${-48 + bob}Q35,${-47 + bob} 36,${-37 + bob}L45,${-31 + bob}Q45,${-27.6 + bob} 41,${-27 + bob}Q30,${-22 + bob} 19,${-24 + bob}Q9,${-27 + bob} 9,${-36 + bob}Z`, '#ffa870', { depth: 2.4, hi: '#ffe0a8', lo: '#d9688a' })
  k.mark(`M14,${-29 + bob}Q26,${-31 + bob} 43,${-29.6 + bob}Q42,${-26.6 + bob} 38,${-26 + bob}Q24,${-22 + bob} 14,${-29 + bob}Z`, '#fff1d0')
  k.mark(oval(43.6, -31 + bob, 1.9, 1.5), NIGHT)
  k.mark(oval(21, -44 + bob, 2.6), '#fff8dc')
  eye(k, 28, -36 + bob, 3.5, m, { iris: '#e0752e', lid: '#ff9a6a', brow: 0.12 })
  for (let i = 0; i < 6; i++) k.mark(oval(-40 + i * 7, -46 - ((t * 7 + i * 8) % 22), 1), '#ffe9b0', 0.9)
}

/** 25 hours: a storm swift, all wing, with the wind showing where it's been. */
export function galecrest(k: Ink, m: Mood): void {
  const t = m.t
  const bob = Math.sin(t * 2.6) * 2
  const flap = Math.sin(t * 5) * 0.16
  for (let i = 0; i < 4; i++) {
    const x = -62 - i * 3 + ((t * 26 + i * 9) % 16)
    k.line(`M${x},${-50 + i * 11 + bob}q10,${i % 2 ? -5 : 5} 22,0`, '#d7f4ff', 1.8, 0.75)
  }
  const wing = (c: string, d: string, tips: string) => {
    k.body('M0,4C-6,-12 -20,-34 -46,-46C-44,-38 -46,-34 -52,-32C-42,-26 -44,-22 -50,-18C-38,-14 -38,-10 -42,-5C-28,-3 -14,4 0,8Z', c, { depth: 2.4, hi: '#e8fbff', lo: d })
    k.mark('M-46,-46C-44,-38 -46,-34 -52,-32C-46,-28 -40,-32 -36,-38Z', tips)
    k.line('M-6,0Q-22,-10 -40,-30M-8,3Q-22,-4 -40,-18', d, 1.2)
  }
  k.at(8, -38 + bob, 0.42 - flap, () => wing('#3f7fc0', '#1f3f7a', GOLD), 0.86)
  // the forked tail
  k.body(`M-14,${-34 + bob}L-48,${-26 + bob}L-34,${-24 + bob}L-46,${-10 + bob}L-10,${-24 + bob}Z`, '#2a5a9a', { depth: 1.6 })
  k.body(limb([[-22, -30 + bob, 3], [-8, -30 + bob, 9], [10, -33 + bob, 11.4], [24, -40 + bob, 9]]), '#5ab0e8', { depth: 2.8, hi: '#d7f4ff', lo: '#2a5a9a' })
  k.mark(`M-10,${-23 + bob}Q10,${-19 + bob} 28,${-33 + bob}Q14,${-27 + bob} -10,${-23 + bob}Z`, '#f4fbff')
  k.at(4, -40 + bob, -0.12 + flap, () => wing('#6fc4f4', '#2a6ab0', GOLD))
  // the crest, a gust frozen upright
  for (let i = 0; i < 4; i++) k.at(24 - i * 3.4, -48 + i * 1.6 + bob, -0.9 - i * 0.24 + Math.sin(t * 4 + i) * 0.06, () => k.body('M-2,0Q4,-8 2,-22Q-6,-10 -2,0Z', i % 2 ? GOLD : '#f4fbff', { depth: 0.8 }), 1 - i * 0.1)
  k.body(oval(27, -42 + bob, 10, 9), '#5ab0e8', { depth: 2.2, hi: '#d7f4ff', lo: '#2a5a9a' })
  k.mark(`M22,${-36 + bob}Q30,${-32 + bob} 36,${-40 + bob}Q30,${-38 + bob} 22,${-36 + bob}Z`, '#f4fbff')
  k.body(`M35,${-46 + bob}Q44,${-45 + bob} 47,${-37 + bob}Q41,${-39.6 + bob} 35,${-39 + bob}Z`, GOLD, { depth: 1.2 })
  eye(k, 29.6, -43.4 + bob, 3, m, { iris: '#f2a02e', lid: '#3f8fd0', brow: 0.5 })
  k.line(`M20,${-46 + bob}L33,${-47.4 + bob}`, NIGHT, 1.3)
}

/** 100 hours: an armoured lion, its mane a hundred bronze teeth of one great chainring. */
export function centurion(k: Ink, m: Mood): void {
  const t = m.t
  const bob = Math.sin(t * 2) * 0.9
  const leg = (x: number, c: string, i: number) => {
    const l = Math.max(0, Math.sin(t * 3.6 + i * 1.7)) * 1.4
    k.body(limb([[x, -26, 7], [x + 1, -12, 5], [x + 1, -5 - l, 5]]), c, { depth: 1.8 })
    k.body(`M${x - 5},${-15 - l}h12.4l1,8h-14Z`, '#b87a34', { depth: 1.4, hi: '#ffe08a', edge: true })
    k.body(oval(x + 3, -3.4 - l, 7, 3.6), c, { depth: 1 })
  }
  const sw = Math.sin(t * 2.2) * 5
  k.line(`M-40,${-34 + bob}Q-58,${-38} ${-58},${-56 + sw}`, NIGHT, 6)
  k.line(`M-40,${-34 + bob}Q-58,${-38} ${-58},${-56 + sw}`, '#a8622e', 3.4)
  k.body(`M${-58},${-54 + sw}l-6,-6l5,-10l7,8Z`, GOLD, { depth: 1 })
  leg(-32, '#8a4a28', 0)
  leg(8, '#8a4a28', 1)
  k.body(oval(-14, -33 + bob, 29, 17), '#c97a3a', { depth: 4, hi: '#ffd08a', lo: '#7a3a28' })
  // plates down its flank, one for every ten hours
  for (let i = 0; i < 4; i++)
    k.body(`M${-36 + i * 11},${-49 + bob - Math.sin(i + 0.6) * 2}q9,-4 13,2l-2,17q-7,5 -13,0Z`, i % 2 ? '#d9983a' : '#b87a34', { depth: 1.6, hi: '#fff0b0', edge: true })
  for (let i = 0; i < 4; i++) k.mark(oval(-30 + i * 11, -42 + bob, 1.3), '#5a2f1c')
  leg(-22, '#c97a3a', 2)
  leg(18, '#c97a3a', 3)
  // the mane: a chainring that turns as it breathes
  k.at(26, -54 + bob, t * 0.25, () => {
    for (let i = 0; i < 22; i++) k.at(0, 0, (i / 22) * TAU, () => k.body('M20,-3L30,-1.8L30,1.8L20,3Z', i % 2 ? '#f2c23a' : '#d9983a', { depth: 0.8, hi: '#fff6d6' }))
    k.body(oval(0, 0, 23.4), '#8a4a1e', { depth: 2.6, hi: '#e8a84a' })
    for (let i = 0; i < 5; i++) k.at(0, 0, (i / 5) * TAU, () => k.mark(oval(19.4, 0, 2), '#ffe08a'))
  })
  for (const [x, y] of [[15, -70], [36, -71]] as const) k.body(oval(x, y + bob, 5), '#c97a3a', { depth: 1.2, edge: true })
  k.body(`M12,${-56 + bob}Q13,${-71 + bob} 27,${-71 + bob}Q41,${-70 + bob} 42,${-56 + bob}Q41,${-39 + bob} 28,${-38 + bob}Q13,${-40 + bob} 12,${-56 + bob}Z`, '#d98a44', { depth: 3, hi: '#ffd08a', lo: '#8a4a28' })
  // its helm, with a red brush
  k.body(`M11,${-60 + bob}Q14,${-76 + bob} 28,${-75 + bob}Q42,${-74 + bob} 43,${-60 + bob}Q35,${-64 + bob} 28,${-56 + bob}Q20,${-64 + bob} 11,${-60 + bob}Z`, '#e0a83a', { depth: 2, hi: '#fff6d6', lo: '#9a5a24', edge: true })
  k.body(`M10,${-70 + bob}Q6,${-92 + bob} 30,${-91 + bob}Q46,${-89 + bob} 44,${-73 + bob}Q38,${-82 + bob} 27,${-81 + bob}Q14,${-81 + bob} 10,${-70 + bob}Z`, '#d8322f', { depth: 2.4, hi: '#ff8a7a' })
  k.body(oval(35, -47 + bob, 8.4, 6.4), '#f4d2a0', { depth: 1.6 })
  k.mark(`M33,${-53 + bob}h9q0.4,3.4 -4.4,4.4q-4,-1 -4.6,-4.4Z`, NIGHT)
  k.line(`M38,${-48 + bob}v3.4q-3.6,3 -7,0.6M38,${-44.6 + bob}q2.6,1.8 4.6,0`, NIGHT, 1.1)
  eye(k, 25.6, -56 + bob, 3.2, m, { iris: '#f2a02e', lid: '#c97a3a', brow: 0.55 })
  eye(k, 36.7, -56.6 + bob, 2.7, m, { iris: '#f2a02e', lid: '#c97a3a', brow: 0.55 })
}

/** 250 hours: a dragon that is the road itself, white line down its back and the mountains it has crossed along it. */
export function longroad(k: Ink, m: Mood): void {
  const t = m.t
  const s = Math.sin(t * 1.5)
  // the back coil, with hills on it
  const coil: [number, number, number][] = [[-66, -4, 2], [-60, -14, 6], [-42, -20, 11], [-22, -10, 12], [-2, -12, 12.6], [14, -26, 13], [10, -48, 12], [18, -66 + s, 10.4], [30, -74 + s, 9]]
  const hill = (x: number, y: number, a: number, h: number, c: string) =>
    k.at(x, y, a, () => {
      k.body(`M${-h * 0.62},4L0,${-h}L${h * 0.62},4Z`, c, { depth: 1.4 })
      k.mark(`M${-h * 0.19},${-h * 0.66}L0,${-h}L${h * 0.19},${-h * 0.66}L${h * 0.07},${-h * 0.58}L${-h * 0.05},${-h * 0.68}Z`, '#ffffff')
    })
  hill(-52, -21, -0.35, 15, '#5a7a6a')
  hill(-38, -29, -0.05, 21, '#48687a')
  hill(-22, -21, 0.4, 14, '#5a7a6a')
  hill(-4, -38, -0.9, 20, '#48687a')
  hill(-1, -52, -1.35, 17, '#5a7a6a')
  hill(8, -72 + s, -0.95, 13, '#48687a')
  k.body(limb(coil), '#3a3f4e', { depth: 4, hi: '#7f8aa4', lo: '#1c1f2c' })
  // the edge lines and the dashes, running
  for (let i = 1; i < coil.length - 1; i++) {
    const [x0, y0] = coil[i]!
    const [x1, y1] = coil[i + 1]!
    const f = (t * 0.5) % 0.5
    for (const g of [f, f + 0.5]) {
      const a = Math.max(0, g - 0.13)
      const b = Math.min(1, g + 0.13)
      k.line(`M${x0 + (x1 - x0) * a},${y0 + (y1 - y0) * a}L${x0 + (x1 - x0) * b},${y0 + (y1 - y0) * b}`, '#ffffff', 2.3)
    }
  }
  // front legs, planted like bridge piers
  for (const [x, c] of [[-6, '#2a2e3a'], [20, '#3a3f4e']] as const) {
    k.body(limb([[x, -20, 7], [x + 5, -11, 5.4], [x + 3, -4, 4.6]]), c, { depth: 1.8 })
    for (let i = 0; i < 3; i++) k.body(`M${x - 1 + i * 4},-4.6l4.4,0l0.8,4.6h-3.4Z`, GOLD, { depth: 0.6 })
  }
  // whiskers of guard rail, horns, head
  const hy = -80 + s
  k.line(`M50,${hy + 8}Q62,${hy + 14} ${66 + s * 2},${hy + 2}`, NIGHT, 2.6)
  k.line(`M50,${hy + 8}Q62,${hy + 14} ${66 + s * 2},${hy + 2}`, '#c9d6e6', 1.3)
  for (const [x, a] of [[24, -0.75], [32, -0.5]] as const) k.at(x, hy - 6, a, () => k.body('M-3.4,2Q-4,-12 2,-24Q6,-10 4,2Z', '#e8dcc0', { depth: 1.2 }))
  k.body(`M20,${hy - 4}Q26,${hy - 13} 40,${hy - 10}L60,${hy - 1}Q65,${hy + 4} 60,${hy + 7}L36,${hy + 12}Q20,${hy + 12} 20,${hy - 4}Z`, '#4a5064', { depth: 2.8, hi: '#9aa6c0', lo: '#20232f' })
  k.body(`M33,${hy + 9}L56,${hy + 7.4}L53,${hy + 13}Q42,${hy + 17} 32,${hy + 13}Z`, '#33384a', { depth: 1.2 })
  for (let i = 0; i < 5; i++) k.mark(`M${38 + i * 4.4},${hy + 7.2}l1.6,3.8l1.6,-4Z`, '#f4f1e6')
  k.mark(oval(59, hy + 0.6, 1.2), NIGHT)
  // headlight eyes
  k.mark(`M42,${hy - 1}L88,${hy - 12}L88,${hy + 12}Z`, '#fff2a8', m.hurt ? 0 : 0.22)
  eye(k, 41, hy - 0.6, 4, m, { white: '#fff6c0', iris: '#ffd23a', lid: '#4a5064', brow: 0.45 })
}

/** 500 hours: the wheel that never stopped. Rings in rings, wings all round, and one eye that has seen every kilometre. */
export function perpetua(k: Ink, m: Mood): void {
  const t = m.t
  const y = -50 + Math.sin(t * 1.6) * 2.4
  k.mark(oval(0, y, 48 + Math.sin(t * 2) * 2), '#fff2b0', 0.2)
  const wing = (c: string, lo: string) => {
    k.body('M0,3C6,-10 24,-22 50,-22C46,-17 47,-13 52,-10C43,-8 42,-4 45,0C35,0 32,4 33,8C20,6 8,10 0,6Z', c, { depth: 2, hi: '#ffffff', lo })
    k.line('M10,0Q26,-10 44,-16M12,3Q26,-2 40,-4', lo, 1)
  }
  const f = Math.sin(t * 2.6) * 0.1
  for (const s of [1, -1]) {
    k.at(s * 13, y - 14, s * (-0.62 - f), () => wing('#f4e6ff', '#a08ae0'), s * 0.92, 0.92)
    k.at(s * 15, y + 12, s * (0.66 + f), () => wing('#e8d6ff', '#8a74d0'), s * 0.84, 0.84)
    k.at(s * 17, y, s * -0.04, () => wing('#ffffff', '#b0a0ee'), s * 1.02, 1.02)
  }
  // the outer ring: toothed, gold, always turning
  k.at(0, y, t * 0.6, () => {
    for (let i = 0; i < 28; i++) k.at(0, 0, (i / 28) * TAU, () => k.body('M25,-2.2L33.4,-1.2V1.2L25,2.2Z', GOLD, { depth: 0.6, hi: '#fff6d6' }))
    k.body(`${oval(0, 0, 28)}`, '#d9983a', { depth: 2.6, hi: '#fff0b0', lo: '#8a5a1e' })
    k.mark(oval(0, 0, 22.6), '#1a1440')
    for (let i = 0; i < 8; i++) k.at(0, 0, (i / 8) * TAU, () => k.mark(oval(25.2, 0, 1.4), i % 2 ? '#ff7a9a' : '#8ff5ff'))
    for (let i = 0; i < 16; i++) k.at(0, 0, (i / 16) * TAU, () => k.line('M11,0H22', '#8a7ae0', 0.8))
  })
  // two hoops round it at a tilt, passing in front
  for (const [a, c] of [[0.5, '#ffe08a'], [-0.5, '#ffb0d0']] as const)
    k.at(0, y, a + Math.sin(t * 0.9) * 0.16, () => {
      k.line(oval(0, 0, 43, 11), NIGHT, 4.4)
      k.line(oval(0, 0, 43, 11), c, 2.4)
      const p = t * 1.4 + a * 4
      k.body(oval(Math.cos(p) * 43, Math.sin(p) * 11, 3), '#ffffff', { depth: 0.6 })
    })
  k.body(oval(0, y, 13.6), '#fff6e0', { depth: 2.4, lo: '#e0b0d0' })
  if (m.hurt) eye(k, 0, y, 8, m, { lid: '#f4d6b0' })
  else {
    const lx = 2.2 + Math.sin(t * 0.7) * 1.2
    k.mark(oval(lx, y, 8.4), '#7a4ad0')
    k.mark(oval(lx, y, 6.6), '#b05ae0')
    for (let i = 0; i < 10; i++) k.at(lx, y, (i / 10) * TAU, () => k.line('M3.6,0H7.4', '#ffd0f4', 0.7))
    k.mark(oval(lx, y, 3.8), '#05070f')
    k.mark(oval(lx - 2, y - 2.6, 1.7), '#ffffff')
    k.line(`M-12.6,${y - 5}Q0,${y - 17} 12.6,${y - 5}`, NIGHT, m.tired ? 3.4 : 1.8)
  }
  k.body(`M-10,${y - 36}L-13,${y - 48}L-5,${y - 42}L0,${y - 53}L5,${y - 42}L13,${y - 48}L10,${y - 36}Z`, GOLD, { depth: 1.4, hi: '#fff6d6' })
  k.mark(oval(0, y - 41, 1.8), '#ff7a9a')
  for (let i = 0; i < 10; i++) {
    const a = i * 0.63 + t * 0.2
    k.mark(oval(Math.cos(a) * (50 + (i % 3) * 6), y + Math.sin(a) * (40 + (i % 2) * 5), 0.9 + 0.6 * Math.abs(Math.sin(t * 2 + i))), i % 2 ? '#fff6d6' : '#dcb8ff')
  }
}
