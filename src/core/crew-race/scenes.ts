// The crew page's pixel scenes, in the Pixel Road's world and palette
// (BRAND.md, "The Pixel Road"): the crew's banner, everyone standing in their
// kit under a start arch; the race poster's skyline, the bike course's hills;
// and the line-up, everyone on the road to the finish arch in the order of
// their predicted bike splits. Pure: the page blits the art
// (features/community/crew/).
import { Art } from '../avatar/art'
import type { Pose } from '../avatar/animate'
import { drawBackdrop, drawFigure } from '../avatar/figure'
import { hex, mix } from '../pixel-road/color'
import { BRAND } from '../pixel-road/palettes'
import type { ProfilePoint } from '../routes/model'
import type { Look } from '../wardrobe'

const NIGHT = hex(BRAND.night)
const BEAM = hex('#1b2c4f')
const TRIM = hex('#f2c230')
const POST = hex('#d9dee6')

// ---------- the crew's banner ----------

export const BANNER_W = 320
export const BANNER_H = 104
const BANNER_G = 98
/** The arch's beam, where the page writes the crew's name. */
export const BEAM_BOX = { x: 22, y: 4, w: BANNER_W - 44, h: 14 } as const

const STAND: Pose = { lift: 0, breath: 0, sway: 0, look: 0, lookDown: false, eyes: 'open', mouth: 'smile', armL: 'down', armR: 'down', turn: 1, slump: false, swing: 0, spin: 0 }

/** Half the room the race clock takes under the beam's middle, art px: nobody stands there while it hangs. */
export const CLOCK_HALF = 36

/**
 * Where each rider stands across the banner (their middle, art px), at most twelve. With the race clock hanging,
 * they stand either side of it, the extra one on the left.
 */
export function bannerSpots(n: number, clock = false): number[] {
  const k = Math.min(12, Math.max(0, n))
  if (k === 0) return []
  const left = 46
  const right = BANNER_W - 46
  const spread = (a: number, b: number, m: number) => Array.from({ length: m }, (_, i) => Math.round(m === 1 ? (a + b) / 2 : a + ((b - a) * i) / (m - 1)))
  if (!clock) return k === 1 ? [BANNER_W / 2] : spread(left, right, k)
  const mid = BANNER_W / 2
  const l = Math.ceil(k / 2)
  return [...spread(left, mid - CLOCK_HALF - 12, l), ...spread(mid + CLOCK_HALF + 12, right, k - l)]
}

/**
 * The crew under a start arch: sky by the time of day (0 day .. 1 night), the arch with its beam (the page writes the
 * name on it) and a race clock hanging from it, and the riders standing in a row, each in their pose (their own
 * avatar clock's, so they breathe, blink and wave; standing still when none is given).
 */
// the banner's stage (sky, hills, posts, beam), drawn once for each light of day and kept: only the riders move
const stages = new Map<number, Art>()
function bannerStage(night: number): Art {
  let art = stages.get(night)
  if (art) return art
  art = new Art(BANNER_W, BANNER_H)
  drawStage(art, night)
  if (stages.size >= 8) stages.clear()
  stages.set(night, art)
  return art
}

export function drawCrewBanner(looks: readonly Look[], night: number, poses: readonly (Pose | null)[] = [], clock = false): Art {
  const art = new Art(BANNER_W, BANNER_H)
  art.px.set(bannerStage(night).px)
  // the riders, the middle ones in front
  const spots = bannerSpots(looks.length, clock)
  const order = spots.map((x, i) => ({ x, i })).sort((a, b) => Math.abs(b.x - BANNER_W / 2) - Math.abs(a.x - BANNER_W / 2))
  for (const { x, i } of order) {
    const pose = poses[i] ?? STAND
    const fig = drawFigure(looks[i]!, pose, BANNER_G)
    // the figure's middle is at x 80 of its own picture
    art.paste(fig, x - 80, 0)
  }
  return art
}

function drawStage(art: Art, night: number): void {
  drawBackdrop(art, night, BANNER_G)
  // the posts, a shadow side each, feet on the grass
  for (const x of [10, BANNER_W - 18]) {
    art.rect(x, 4, 8, BANNER_G - 4, POST)
    art.rect(x + 6, 4, 2, BANNER_G - 4, mix(POST, NIGHT, 0.3))
    art.rect(x - 1, BANNER_G - 3, 10, 3, mix(POST, NIGHT, 0.45))
  }
  // the beam, trimmed top and bottom
  art.rect(BEAM_BOX.x - 6, BEAM_BOX.y - 2, BEAM_BOX.w + 12, BEAM_BOX.h + 4, BEAM)
  art.rect(BEAM_BOX.x - 6, BEAM_BOX.y - 2, BEAM_BOX.w + 12, 1, TRIM)
  art.rect(BEAM_BOX.x - 6, BEAM_BOX.y + BEAM_BOX.h + 1, BEAM_BOX.w + 12, 1, TRIM)
  // checkered flags at its ends
  for (const x0 of [BEAM_BOX.x - 4, BEAM_BOX.x + BEAM_BOX.w - 4])
    for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) art.dot(x0 + x, BEAM_BOX.y + 1 + y * 3, (x + y) % 2 ? NIGHT : hex(BRAND.board))
}

// ---------- the race poster's skyline ----------

export const SKYLINE_W = 480
export const SKYLINE_H = 72

/**
 * The bike course as a skyline along the foot of the race's poster: its hills in two greens on a clear background,
 * the road along the top and the aid stations' flags, so the poster reads as the course itself.
 */
export function drawSkyline(profile: readonly ProfilePoint[], night: number, aidKm: readonly number[] = []): Art {
  const art = new Art(SKYLINE_W, SKYLINE_H)
  const lengthM = profile.at(-1)?.distM ?? 0
  if (profile.length < 2 || lengthM <= 0) return art
  const cols = SKYLINE_W
  const perCol = lengthM / cols
  const eles = new Float64Array(cols)
  let k = 0
  for (let c = 0; c < cols; c++) {
    const d = (c + 0.5) * perCol
    while (k < profile.length - 1 && profile[k + 1]!.distM < d) k++
    eles[c] = profile[k]!.ele
  }
  const smooth = Array.from(eles, (_, c) => {
    let s = 0
    let n = 0
    for (let j = Math.max(0, c - 4); j <= Math.min(cols - 1, c + 4); j++) {
      s += eles[j]!
      n++
    }
    return s / n
  })
  const lo = Math.min(...smooth)
  const span = Math.max(Math.max(...smooth) - lo, 80)
  const top = 14
  const ys = smooth.map((e) => Math.round(SKYLINE_H - 6 - ((e - lo) / span) * (SKYLINE_H - 6 - top)))
  const dim = (c: string) => (night >= 0.75 ? mix(hex(c), NIGHT, 0.35) : hex(c))
  for (let x = 0; x < cols; x++) {
    const y = ys[x]!
    art.rect(x, y + 1, 1, SKYLINE_H - y - 1, dim('#6aae4c'))
    art.rect(x, y + 6, 1, SKYLINE_H - y - 6, dim('#5f9a55'))
    art.rect(x, y + 14, 1, SKYLINE_H - y - 14, dim('#4f8547'))
    art.rect(x, y - 1, 1, 2, dim('#6b6f7a'))
    if (x % 9 < 3) art.dot(x, y - 1, hex(BRAND.board))
  }
  for (const km of aidKm) {
    const x = Math.round(((km * 1000) / lengthM) * cols)
    if (x <= 0 || x >= cols) continue
    const y = ys[x]!
    art.rect(x, y - 10, 1, 10, dim('#d9dee6'))
    art.rect(x + 1, y - 10, 4, 3, hex('#e0383b'))
  }
  return art
}

// ---------- the line-up: everyone's predicted finish, on the road to the line ----------

export const LINEUP_W = 480
export const LINEUP_H = 150
/** Where the front row's feet stand, art px down. */
export const LINEUP_FEET = 136
/** The finish arch's middle, art px across: the fastest rider stands under it. */
export const LINEUP_FINISH = 438

/** The line-up's stage: sky by the time of day, hills, the road to the finish, and the finish arch on the right. */
export function drawLineup(night: number): Art {
  const art = new Art(LINEUP_W, LINEUP_H)
  drawBackdrop(art, night, LINEUP_H - 4)
  const dim = (c: string) => (night >= 0.75 ? mix(hex(c), NIGHT, 0.35) : hex(c))
  // the road, from the left edge to beyond the line, with its dashes
  art.rect(0, LINEUP_FEET - 10, LINEUP_W, 14, dim('#6b6f7a'))
  art.rect(0, LINEUP_FEET - 11, LINEUP_W, 1, dim('#8a8f9a'))
  for (let x = 0; x < LINEUP_W; x += 16) art.rect(x, LINEUP_FEET - 4, 8, 1, hex(BRAND.board))
  // the finish line across the road, checkered
  for (let y = LINEUP_FEET - 10; y < LINEUP_FEET + 4; y++) for (let x = 0; x < 4; x++) art.dot(LINEUP_FINISH + x - 2, y, (x + y) % 2 ? NIGHT : hex(BRAND.board))
  // the arch: two posts and a checkered banner
  for (const x of [LINEUP_FINISH - 30, LINEUP_FINISH + 26]) {
    art.rect(x, 14, 4, LINEUP_FEET - 14, POST)
    art.rect(x + 3, 14, 1, LINEUP_FEET - 14, mix(POST, NIGHT, 0.3))
  }
  art.rect(LINEUP_FINISH - 32, 10, 64, 12, BEAM)
  for (let y = 0; y < 2; y++) for (let x = 0; x < 28; x++) art.rect(LINEUP_FINISH - 28 + x * 2, 12 + y * 4, 2, 4, (x + y) % 2 ? NIGHT : hex(BRAND.board))
  art.rect(LINEUP_FINISH - 32, 10, 64, 1, TRIM)
  art.rect(LINEUP_FINISH - 32, 21, 64, 1, TRIM)
  return art
}

/**
 * Where each rider stands in the line-up, as shares of its width: the fastest pinned under the finish arch, the
 * slowest pinned on the left, and everyone between where their predicted time puts them. All the same time: evenly
 * spaced, in the order given.
 */
export function lineupSpots(timesS: readonly number[], finishShare = LINEUP_FINISH / LINEUP_W): number[] {
  const n = timesS.length
  if (n === 0) return []
  if (n === 1) return [finishShare]
  const left = 0.08
  const lo = Math.min(...timesS)
  const hi = Math.max(...timesS)
  if (hi - lo < 1) return timesS.map((_, i) => finishShare - (i / (n - 1)) * (finishShare - left))
  return timesS.map((t) => finishShare - ((t - lo) / (hi - lo)) * (finishShare - left))
}
