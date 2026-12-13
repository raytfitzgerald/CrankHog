// What the Hogbucks shop's bikes do on the Pixel Road besides being ridden
// (core/hogbucks/shop.ts, wardrobe/bike-kinds.ts): the cruiser's basket
// bounces on the bumps, the recumbent's flag whips in the wind of riding, the
// unicycle's arms wobble and windmill on a climb, the trolley's front wheel
// shimmies, the Big Wheel's front wheel blurs over 100 rpm, the BMX hops at
// the top of every climb and a glint runs slowly along the gold bike. Off the
// bike (the Wardrobe) each shows off on a loop; under Reduce Motion nothing
// moves. Most of it is the sprite's `phase` (sprites-shop.ts draws it); the
// glint is a light over the sprite, and the hop lifts the whole rider.
import { hopAt, previewHop, type BikeLook } from '../../wardrobe'
import { mhash, type Pen, type Vec } from './pen'
import type { Moment } from './shared'

type Frame = BikeLook['frame']

/** How high the BMX's bunny hop goes, art px. */
export const HOP_PX = 6

/** The basket's height off its rest, px, a few steps after each bump in the road (one every eight metres or so). */
function basketBounce(m: Moment): number {
  if (!m.moving && !m.preview) return 0
  for (let k = 0; k < 4; k++) if (mhash(m.step - k, 31) < 0.14) return [2, 0, 1, 0][k]!
  return 0
}

/** The flag: how hard it streams (0 hanging, 1 flying, 2 straight out) times four, plus its flutter frame. */
function flagPhase(m: Moment): number {
  const level = m.preview ? 2 : m.speedKmh < 8 ? 0 : m.speedKmh < 25 ? 1 : 2
  const rate = [0.25, 0.5, 1][level]!
  return level * 4 + (Math.floor(m.t * rate) % 4)
}

/** The unicycle's arms: wobbling for balance (0 to 7), or windmilling on a climb (8 and on, a step each two ticks). */
function armsPhase(m: Moment): number {
  const climbing = m.preview ? m.t % 80 < 40 : m.gradePct >= 3
  return climbing ? 8 + (Math.floor(m.t / 2) % 8) : Math.floor(m.t / 3) % 8
}

/** The sprite's phase for a shop bike at this moment (0 at rest, and always under Reduce Motion). */
export function bikePhase(frame: Frame, m: Moment): number {
  if (m.still) return 0
  switch (frame) {
    case 'cruiser':
      return basketBounce(m)
    case 'recumbent':
      return flagPhase(m)
    case 'unicycle':
      return armsPhase(m)
    case 'cart':
      return m.moving || m.preview ? m.t % 4 : 0
    case 'bigwheel':
      // over 100 rpm, latched so a cadence hovering there never flickers it; on the Wardrobe for three seconds in six
      return (m.preview ? m.t % 54 < 27 : m.spinning) ? 1 : 0
    default:
      return 0
  }
}

/**
 * How high the BMX is off the road, art px: over each crest a climb leads up to (`grade` is the road's pose grade at a
 * distance, `metres` where the rider is), on a loop off the bike, never under Reduce Motion.
 */
export function bikeLift(frame: Frame, m: Pick<Moment, 'still' | 'preview' | 't'>, metres: number, grade: (m: number) => number): number {
  if (frame !== 'bmx' || m.still) return 0
  const u = m.preview ? previewHop(m.t * 0.11) : hopAt(metres, grade)
  return Math.round(u * HOP_PX)
}

/** The gold bike's main triangle, the way the glint runs round it. */
const GLINT_PATH: readonly Vec[] = [
  [-5, -19],
  [7, -18],
  [8, -14],
  [-1, -6],
  [-5, -19],
]
/** Each side of it, and all of them, px: worked out once. */
const GLINT_LENS = GLINT_PATH.slice(1).map((p, i) => Math.hypot(p[0] - GLINT_PATH[i]![0], p[1] - GLINT_PATH[i]![1]))
const GLINT_ROUND = GLINT_LENS.reduce((a, b) => a + b, 0)
/** The glint goes round in this many ticks, once every `GLINT_EVERY` (about two seconds in six). */
const GLINT_TICKS = 18
const GLINT_EVERY = 54

/** Where the glint is along its path at tick `t`, or null between runs. */
export function glintAt(t: number): Vec | null {
  const k = t % GLINT_EVERY
  if (k >= GLINT_TICKS) return null
  let d = (k / GLINT_TICKS) * GLINT_ROUND
  for (let i = 0; i < GLINT_LENS.length; i++) {
    const len = GLINT_LENS[i]!
    if (d <= len || i === GLINT_LENS.length - 1) {
      const s = Math.min(1, d / len)
      const a = GLINT_PATH[i]!
      const b = GLINT_PATH[i + 1]!
      return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s]
    }
    d -= len
  }
  return null
}

/** A soft gleam sliding round the gold frame now and then: steady, never a flash, and none under Reduce Motion. */
export function goldGlint(g: Pen, m: Moment): void {
  if (m.still) return
  const at = glintAt(m.t)
  if (!at) return
  // eased in and out at the ends of its run, so it never pops on or off
  const k = m.t % GLINT_EVERY
  const ease = Math.min(1, k / 3, (GLINT_TICKS - k) / 3)
  g.attach()
  g.use('fx')
  g.glow(at[0], at[1], 3.2, '#fff6cf', 0.75 * ease)
  g.soft(at[0], at[1], '#ffffff', 0.9 * ease)
}
