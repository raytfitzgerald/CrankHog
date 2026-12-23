// The arena's birds: the pigeon, the goose (one or a gang), the duck and her ducklings, and the phoenix.
import { eye, type Ink, limb, mix, oval, type Mood } from './ink'

const FOOT = '#ec7a1c'

/** A webbed foot under a thin leg, its ankle at (x, -h). */
function webbed(k: Ink, x: number, h: number, colour: string, s = 1): void {
  k.body(limb([[x, -h, 1.5 * s], [x + 0.4 * s, -2 * s, 1.3 * s]]), colour, { depth: 0.8 })
  k.body(`M${x - 3 * s},0Q${x - 2 * s},${-3.4 * s} ${x + 1 * s},${-3.2 * s}Q${x + 6 * s},${-2.6 * s} ${x + 8 * s},0Q${x + 5.6 * s},${-0.9 * s} ${x + 3.6 * s},${0.3 * s}Q${x + 1 * s},${-0.8 * s} ${x - 3 * s},0Z`, colour, { depth: 1 })
}

export function pigeon(k: Ink, m: Mood): void {
  const b = Math.sin(m.t * 3) * 0.6
  const bob = Math.max(0, Math.sin(m.t * 1.7)) ** 6 * 2.5
  const grey = '#8f9bb2'
  // tail and far leg
  k.body(`M-16,-19L-35,-11Q-36,-8.5 -33,-7.5L-14,-9Z`, '#5b6478', { depth: 1.6 })
  k.line('M-33,-9.4L-18,-13.4', '#3f475a', 1)
  webbed(k, -5, 12, '#c4543e', 0.85)
  webbed(k, 4, 12, '#d9644a', 0.95)
  // body
  k.body(`M-21,-17C-20,-29 -6,${-34 - b} 7,-32C17,-30 19,-20 14,-13C9,-6 -6,-5 -14,-9C-19,-11 -21,-13 -21,-17Z`, grey, { depth: 3.4 })
  k.mark(`M-6,-8C2,-6 11,-8 14.5,-14C16,-20 14,-26 11,-28C10,-18 4,-11 -6,-8Z`, '#c3a5b8', 0.55)
  k.at(bob, -bob * 0.4, 0, () => {
    // the neck, green going to violet
    k.body(`M0,-28C3,-36 7,-42 13,-43C20,-42 21,-36 18,-30C17,-25 14,-20 9,-19C3,-20 0,-24 0,-28Z`, '#3f9f8c', { hi: '#8ff0cf', lo: '#5a4a9c', depth: 3.2 })
    k.line('M6,-32Q10,-29.5 15,-31M5,-28Q9.5,-25.5 15,-27.5M6.5,-24Q9.5,-22.6 12.6,-23.8', '#b08ae0', 1, 0.75)
    // head and bill
    k.body(`M22.5,-44.5L31,-41.2Q31.6,-39.9 30,-39.6L22,-39.8Z`, '#3a4152', { depth: 1 })
    k.body(oval(16.5, -44.5, 8.2, 7.6), grey, { depth: 2.4 })
    k.body(oval(23, -44.6, 2.4, 1.7), '#f0f2f6', { depth: 0.7, outline: false })
    eye(k, 18.2, -45.4, 3, m, { iris: '#1b1d22', white: '#ff9a2e', lid: grey })
  })
  // wing
  k.body(`M4,-28C-6,${-31 - b} -18,-26 -30,-13C-22,-11 -8,-10 1,-15C7,-19 8,-25 4,-28Z`, '#b4bfd1', { depth: 2.6, edge: true, outline: false })
  k.mark('M-9,-27.4L-4,-29L-8,-12.6L-13,-12.2ZM-17,-23.4L-12.6,-26L-16.4,-12.2L-21,-12.2Z', '#4a5266')
  k.line('M-29,-13.4C-20,-14 -10,-14 -1,-18', '#7a86a0', 1)
}

/** One goose; the lead of the gang and each of its other two. */
function oneGoose(k: Ink, m: Mood, phase: number): void {
  const t = m.t + phase
  const b = Math.sin(t * 2.6) * 0.6
  const sway = Math.sin(t * 1.9) * 1.4
  const honk = m.t > 0 && t % 5 > 4.3 ? Math.abs(Math.sin(t * 16)) : 0
  const white = '#f3f5f8'
  const shade = { lo: '#aebad0', hi: '#ffffff' }
  webbed(k, -7, 14, '#d0600f', 0.95)
  webbed(k, 3, 14, FOOT, 1.05)
  k.body(`M-22,-26L-36,-33Q-37.5,-30 -34,-27L-37,-25Q-34,-19 -20,-17Z`, white, { ...shade, depth: 2 })
  k.body(`M-26,-22C-26,-33 -10,${-37 - b} 4,-35C16,-33 20,-24 15,-16C9,-8 -8,-8 -18,-12C-23,-14 -26,-17 -26,-22Z`, white, { ...shade, depth: 4 })
  k.at(0, 0, 0, () => {
    // neck, then the head on the end of it
    k.body(limb([[7, -25, 8], [13 + sway * 0.2, -36, 5.8], [11 + sway * 0.6, -48, 4.6], [16 + sway, -58, 4.8]]), white, { ...shade, depth: 2.6 })
    k.at(17 + sway, -60, honk * -0.12, () => {
      k.body(`M6,0.6Q15,${1 + honk * 3} 17,${2.4 + honk * 4}Q14,${4 + honk * 4} 5,4Z`, '#c8590c', { depth: 1 })
      if (honk) k.mark(`M6,1L14,${1.6 + honk}L6,${2.6 + honk}Z`, '#a8212b')
      k.body(`M5,-4.6Q9,-3.4 18.4,0.2Q19.4,1.8 17,2Q10,2.2 5,1.8Z`, FOOT, { depth: 1.2 })
      k.mark(oval(11.4, -1.5, 0.9, 0.5), '#8a3a06')
      k.body(oval(0.6, -1.2, 8, 7), white, { ...shade, depth: 2.4 })
      k.mark('M5.6,-5.6Q8,-3 7.4,2.8Q4.6,0 5.6,-5.6Z', FOOT)
      eye(k, 2.8, -2.4, 2.7, m, { iris: '#1a2c55', lid: '#dfe5ee', brow: 0.55 })
    })
  })
  // the folded wing, three rows of feathers
  k.body(`M5,-31C-6,${-36 - b} -21,-31 -33,-19C-28,-17 -26,-17 -24,-17C-22,-14.6 -19,-14.4 -16,-15C-8,-13 3,-15 7,-22C8.6,-26 8,-29 5,-31Z`, '#ffffff', { hi: '#ffffff', lo: '#b7c3d8', depth: 3, edge: true, outline: false })
  k.line('M-24,-17C-17,-19 -10,-20 -4,-25M-16,-15C-9,-16.6 -3,-19 1,-24M-32,-19.4C-23,-22 -14,-25 -8,-29', '#a5b2ca', 1.1)
}

export function goose(k: Ink, m: Mood): void {
  oneGoose(k, m, 0)
}

export function geese(k: Ink, m: Mood): void {
  k.at(-25, -5, 0, () => oneGoose(k, m, 1.7), 0.76)
  k.at(25, -5, 0, () => oneGoose(k, m, 3.1), 0.76)
  k.at(0, 0, 0, () => oneGoose(k, m, 0), 0.94)
}

function duckling(k: Ink, m: Mood, phase: number): void {
  const hop = Math.max(0, Math.sin(m.t * 5 + phase)) * 1.6
  const y = '#ffd84a'
  webbed(k, 0, 4 + hop, FOOT, 0.55)
  k.at(0, -hop, 0, () => {
    k.body('M-9,-10Q-11,-13 -8,-13C-4,-15 3,-15 6,-11C8,-6 4,-2.6 -1,-2.8C-6,-3 -8,-6 -9,-10Z', y, { depth: 2, lo: '#d99a1c' })
    k.body('M9.6,-17.4L14.4,-15.8Q14.6,-14.8 13,-14.4L9,-14.6Z', FOOT, { depth: 0.7 })
    k.body(oval(5.6, -17.4, 5.4, 5.1), y, { depth: 1.7, lo: '#d99a1c' })
    k.line('M4,-22.4Q3.4,-25 5.6,-25.6', '#e0a81e', 1.2)
    eye(k, 7, -17.8, 1.7, m, { iris: '#1b1d22', lid: y, brow: 0 })
    k.body('M-1,-10.6C-5,-11.6 -8,-9.6 -9,-7.4C-5,-5 0,-5.4 1,-8Z', '#ffe684', { depth: 1, outline: false, edge: true, lo: '#e0a81e' })
  })
}

export function ducks(k: Ink, m: Mood): void {
  const b = Math.sin(m.t * 2.8) * 0.5
  const brown = '#96683f'
  k.at(-39, 0, 0, () => duckling(k, m, 0))
  k.at(-20, 1.5, 0, () => duckling(k, m, 1.8))
  k.at(17, 0, 0, () => {
    webbed(k, -3, 9, '#d0600f', 0.85)
    webbed(k, 5, 9, FOOT, 0.95)
    k.body(`M-19,-22L-27,-28Q-28,-20 -18,-13Z`, '#7a5230', { depth: 1.6 })
    k.body(`M-21,-20C-18,-28 -4,${-30 - b} 6,-28C16,-26 18,-17 13,-11C7,-5 -8,-5 -15,-10C-19,-13 -21,-16 -21,-20Z`, brown, { depth: 3.2 })
    k.line('M8,-12q2,1.6 4,0M5,-9q2,1.6 4,0M10,-16q2,1.4 4,0', '#5f3d20', 1.1)
    k.body(limb([[8, -22, 6], [12, -30, 4.8], [14, -36, 4.8]]), brown, { depth: 2 })
    k.body('M20,-40Q24,-38.6 30,-37.6Q31.4,-36 29,-35.2Q23,-34.6 19,-35.6Z', '#f0902a', { depth: 1.2 })
    k.body(oval(15, -39, 7.8, 7), brown, { depth: 2.4 })
    k.mark('M8,-40.6Q15,-43.4 22.4,-39.6Q15,-39.4 8,-38.6Z', '#5a3a1e')
    k.mark('M10,-34.6Q15,-32 20,-34.4Q17,-36.6 10,-36Z', '#e0c090', 0.8)
    eye(k, 17, -39.8, 2.6, m, { iris: '#1b1d22', lid: '#7a5230' })
    k.body(`M6,-25C-4,-29 -15,-24 -24,-17C-15,-11 -2,-10 5,-15C9,-19 9,-23 6,-25Z`, '#ad7f52', { depth: 2.2, edge: true, outline: false })
    k.body('M-11,-19.6L-1,-21.6L-3,-14.6L-12,-14.2Z', '#2f6fe0', { depth: 0.9, outline: false, edge: true })
    k.line('M-23,-17C-16,-18 -13,-20 -9,-24M0,-12.4C4,-14 6,-17 6,-20', '#6b4526', 1.1)
  })
}

/** A wing of flame: long feathers from the shoulder, red at the back and gold at the leading edge. `f` is up (1) to down (-1). */
function flameWing(k: Ink, x: number, y: number, f: number, L: number, far: boolean): void {
  const base = -2.45 + f * -0.42 + (far ? 0.3 : 0)
  const rows: readonly [number, string, number][] = far
    ? [[1, '#a8212b', 8], [0.7, '#c8401c', 6]]
    : [[1, '#e0383b', 8], [0.76, '#f07a1e', 7], [0.5, '#ffc23a', 5]]
  for (const [len, colour, count] of rows)
    for (let i = count - 1; i >= 0; i--) {
      const u = i / (count - 1)
      const a = base + (1 - u) * -0.06 - u * (1.05 + f * 0.25) * (far ? 0.8 : 1)
      const l = L * len * (1 - u * 0.42)
      const w = 4.1 * (0.7 + len * 0.4)
      k.at(x - u * 7, y + u * 3, a, () => k.body(`M0,${-w * 0.5}Q${l * 0.55},${-w} ${l},${-w * 0.1}Q${l * 0.62},${w * 0.95} 0,${w * 0.6}Z`, colour, { depth: 1.3, edge: true, hi: mix(colour, '#fff0a0', 0.5) }))
    }
}

export function phoenix(k: Ink, m: Mood): void {
  const f = Math.sin(m.t * 3.4)
  const y = -30 + f * -1.6
  flameWing(k, 6, y - 6, f, 40, true)
  // tail streamers
  for (const [i, c] of ['#e0383b', '#f07a1e', '#ffc23a'].entries()) {
    const w = Math.sin(m.t * 2.6 + i * 0.9) * 4
    k.body(limb([[-12, y + 4, 4], [-26, y + 7 + i * 2 + w * 0.3, 3.2], [-40, y + 5 + i * 6 + w, 2.4], [-53 + i * 4, y + 9 + i * 8 - w * 0.6, 0.5]]), c, { depth: 1.3, edge: true })
    k.mark(oval(-42 + i * 2, y + 6 + i * 6.3 + w * 0.8, 2.2, 1.5), '#fff0a0')
  }
  k.body(`M-1,${y + 9}l-2,8l4,-2l3,3l1,-9Z`, '#d9a01e', { depth: 1 })
  k.body(`M-16,${y + 3}C-13,${y - 9} 4,${y - 13} 14,${y - 8}C20,${y - 3} 16,${y + 8} 6,${y + 11}C-4,${y + 13} -14,${y + 10} -16,${y + 3}Z`, '#f07a1e', { depth: 3.4, lo: '#a8212b' })
  k.mark(`M-6,${y + 10}C4,${y + 12} 14,${y + 7} 16.4,${y - 1}C10,${y + 5} 2,${y + 7} -6,${y + 10}Z`, '#ffd46a', 0.9)
  k.body(limb([[10, y - 3, 7], [17, y - 12, 5.4], [21, y - 20, 5.2]]), '#f58a26', { depth: 2.2, lo: '#c23a1c' })
  // crest
  for (let i = 0; i < 3; i++) {
    const w = Math.sin(m.t * 5 + i) * 1.2
    k.body(`M${19 - i * 2},${y - 26 + i * 2}Q${15 - i * 3},${y - 36 + i * 3} ${8 - i * 4 + w},${y - 38 + i * 6}Q${13 - i * 2},${y - 28 + i * 2} ${16 - i},${y - 22 + i * 2}Z`, ['#ffc23a', '#f07a1e', '#e0383b'][i]!, { depth: 1, edge: true })
  }
  k.body(`M27,${y - 25}Q34,${y - 24} 37,${y - 18.6}Q34,${y - 19.6} 27,${y - 19.4}Z`, '#ffd23f', { depth: 1.2 })
  k.body(oval(22.4, y - 23, 7.4, 6.6), '#f58a26', { depth: 2.2, lo: '#c23a1c' })
  eye(k, 24.4, y - 23.8, 2.7, m, { iris: '#a8212b', white: '#fff6c8', lid: '#d9541c', brow: 0.55 })
  flameWing(k, 8, y - 6, f, 46, false)
}
