// The crew page's pixel scenes, in the Pixel Road's world and palette
// (BRAND.md, "The Pixel Road"): the crew's banner, everyone standing in their
// kit under a start arch, and the race run on the course's own hills, each
// rider on their bike where their predicted pace has them. Pure: the page
// blits the art (features/community/crew/).
import { Art } from '../avatar/art'
import type { Pose } from '../avatar/animate'
import { drawBackdrop, drawFigure } from '../avatar/figure'
import { hex, mix } from '../pixel-road/color'
import { BRAND } from '../pixel-road/palettes'
import { pedalFrame, SpriteCache, spokeFrame, tiltStep } from '../pixel-road/sprites'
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
 * name on it) and a race clock hanging from it, and the riders standing in a row. `waving` is the rider waving and
 * which half of the wave they're in.
 */
export function drawCrewBanner(looks: readonly Look[], night: number, waving: { index: number; frame: 0 | 1 } | null = null, clock = false): Art {
  const art = new Art(BANNER_W, BANNER_H)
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
  // the riders, the middle ones in front
  const spots = bannerSpots(looks.length, clock)
  const order = spots.map((x, i) => ({ x, i })).sort((a, b) => Math.abs(b.x - BANNER_W / 2) - Math.abs(a.x - BANNER_W / 2))
  for (const { x, i } of order) {
    const wave = waving?.index === i
    const pose: Pose = wave ? { ...STAND, mouth: 'grin', armR: waving.frame === 0 ? 'wave1' : 'wave2' } : STAND
    const fig = drawFigure(looks[i]!, pose, BANNER_G)
    // the figure's middle is at x 80 of its own picture
    art.paste(fig, x - 80, 0)
  }
  return art
}

// ---------- the race on the course's hills ----------

export const HILLS_W = 560
export const HILLS_H = 160
const PAD = 18
const ROAD_TOP = 52
const ROAD_BOTTOM = HILLS_H - 22
const sprites = new SpriteCache(64)

export interface HillsFrame {
  /** The course's length, m. */
  lengthM: number
  /** The road's height at a distance along the course, art px. */
  roadY: (distM: number) => number
  /** Where a distance along the course is across the scene, art px. */
  xAt: (distM: number) => number
}

/**
 * The course's heights as a road across the scene: each column the average height over a few columns' worth of road
 * (so rollers a few hundred metres apart don't turn into spikes), stretched so a rolling course still reads as hills.
 */
export function hillsFrame(profile: readonly ProfilePoint[]): HillsFrame {
  const lengthM = profile.at(-1)?.distM ?? 0
  const cols = HILLS_W - 2 * PAD
  const perCol = Math.max(1, lengthM) / cols
  const sums = new Float64Array(cols + 1)
  const counts = new Uint32Array(cols + 1)
  for (const p of profile) {
    const c = Math.min(cols, Math.max(0, Math.round(p.distM / perCol)))
    sums[c]! += p.ele
    counts[c]! += 1
  }
  const raw: number[] = []
  let last = profile[0]?.ele ?? 0
  for (let c = 0; c <= cols; c++) {
    if (counts[c]) last = sums[c]! / counts[c]!
    raw.push(last)
  }
  const smooth = raw.map((_, c) => {
    let s = 0
    let n = 0
    for (let j = Math.max(0, c - 5); j <= Math.min(cols, c + 5); j++) {
      s += raw[j]!
      n++
    }
    return s / n
  })
  const lo = Math.min(...smooth)
  const span = Math.max(Math.max(...smooth) - lo, 120)
  const ys = smooth.map((e) => Math.round(ROAD_BOTTOM - ((e - lo) / span) * (ROAD_BOTTOM - ROAD_TOP)))
  const col = (d: number) => Math.max(0, Math.min(cols, Math.round(Math.max(0, Math.min(lengthM, d)) / perCol)))
  return { lengthM, roadY: (d) => ys[col(d)]!, xAt: (d) => PAD + col(d) }
}

/** The scene without riders: sky, the course as hills with its road, the start and finish, and the aid stations. */
export function drawHills(frame: HillsFrame, night: number, aidKm: readonly number[] = []): Art {
  const art = new Art(HILLS_W, HILLS_H)
  const sky = night >= 0.75 ? ['#14223f', '#1b2c4f', '#24365e'] : night >= 0.25 ? ['#3b4a8c', '#7a5a9a', '#d77a6a'] : ['#7ec8f0', '#a5dcf5', '#cdeefa']
  for (let y = 0; y < HILLS_H; y++) art.rect(0, y, HILLS_W, 1, hex(sky[Math.min(2, Math.floor((y / HILLS_H) * 3))]!))
  if (night >= 0.75) {
    let s = 11
    for (let i = 0; i < 40; i++) {
      s = (s * 1103515245 + 12345) & 0x7fffffff
      art.dot(s % HILLS_W, (s >> 8) % (ROAD_TOP - 10), hex(i % 5 === 0 ? '#ffffff' : '#9fb0d0'))
    }
  }
  // after dark the course is lit a little, so the road still reads
  const dim = (c: string) => (night >= 0.75 ? mix(hex(c), NIGHT, 0.3) : hex(c))
  // far hills behind, for depth
  for (let x = 0; x < HILLS_W; x++) {
    const far = Math.round(ROAD_TOP + 4 - 9 * Math.sin(x * 0.03) - 5 * Math.sin(x * 0.083 + 1))
    art.rect(x, far, 1, HILLS_H - far, dim('#8fb7a0'))
  }
  // the course: grass down from the road, darker further down, then the road and its dashes
  for (let x = 0; x < HILLS_W; x++) {
    const y = frame.roadY(((x - PAD) / (HILLS_W - 2 * PAD)) * frame.lengthM)
    art.rect(x, y + 3, 1, HILLS_H - y - 3, dim('#6aae4c'))
    art.rect(x, y + 9, 1, HILLS_H - y - 9, dim('#5f9a55'))
    art.rect(x, y + 18, 1, HILLS_H - y - 18, dim('#4f8547'))
    art.rect(x, y - 1, 1, 4, dim('#6b6f7a'))
    art.dot(x, y - 1, dim('#8a8f9a'))
    if (x % 10 < 4) art.dot(x, y + 1, hex(BRAND.board))
  }
  // aid stations: a flag on a pole by the road
  for (const km of aidKm) {
    const d = km * 1000
    if (d <= 0 || d >= frame.lengthM) continue
    const x = Math.round(frame.xAt(d))
    const y = frame.roadY(d)
    art.rect(x, y - 16, 1, 16, dim('#d9dee6'))
    art.rect(x + 1, y - 16, 6, 5, hex('#e0383b'))
  }
  // the start and finish: checkered posts
  for (const d of [0, frame.lengthM]) {
    const x = Math.round(frame.xAt(d))
    const y = frame.roadY(d)
    for (let yy = 0; yy < 20; yy++) art.rect(x - 1, y - 20 + yy, 3, 1, yy % 2 ? NIGHT : hex(BRAND.board))
  }
  return art
}

/** A rider on their bike, pedalling, nose up on a climb, with the road under the wheels at (x, y). */
export function drawRider(art: Art, look: Look, x: number, y: number, ms: number, slope: number): void {
  const metres = (ms / 1000) * 8
  const crank = (ms / 1000) * ((85 / 60) * Math.PI * 2)
  const s = sprites.get({ kind: 'rider', frame: pedalFrame(crank), spoke: spokeFrame(metres), tilt: tiltStep(slope), standing: slope > 0.06, look })
  const sprite = new Art(s.w, s.h)
  sprite.px.set(s.px)
  art.paste(sprite, Math.round(x) - s.ox, Math.round(y) - s.oy)
}

/**
 * Where each rider is at `t` seconds into the race: the course's own pacing (slower up the climbs) from one model
 * ride, `timeline` (cumulative seconds at distances), stretched to each rider's predicted time.
 */
export function distanceAt(timeline: readonly { distM: number; s: number }[], predictedS: number, t: number): number {
  const total = timeline.at(-1)?.s ?? 0
  if (total <= 0 || timeline.length < 2) return 0
  const ref = (t / predictedS) * total
  if (ref >= total) return timeline.at(-1)!.distM
  let lo = 0
  let hi = timeline.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (timeline[mid]!.s <= ref) lo = mid
    else hi = mid
  }
  const a = timeline[lo]!
  const b = timeline[hi]!
  return a.distM + ((b.distM - a.distM) * (ref - a.s)) / Math.max(1e-9, b.s - a.s)
}

/** When a rider reaches `distM`, s: the inverse of distanceAt. */
export function timeAt(timeline: readonly { distM: number; s: number }[], predictedS: number, distM: number): number {
  const total = timeline.at(-1)?.s ?? 0
  if (total <= 0 || timeline.length < 2) return 0
  let lo = 0
  let hi = timeline.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (timeline[mid]!.distM <= distM) lo = mid
    else hi = mid
  }
  const a = timeline[lo]!
  const b = timeline[hi]!
  const ref = a.s + ((b.s - a.s) * (distM - a.distM)) / Math.max(1e-9, b.distM - a.distM)
  return (Math.min(ref, total) / total) * predictedS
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
 * Where each rider stands in the line-up, as shares of its width (0..1, the fastest under the finish arch) and a row
 * (0 at the front): riders too close to stand side by side step back a row, up to three rows.
 */
export function lineupSpots(timesS: readonly number[], alsoFit: readonly number[] = [], finishShare = LINEUP_FINISH / LINEUP_W): { x: number; row: number }[] {
  if (timesS.length === 0) return []
  const xOf = lineupScale([...timesS, ...alsoFit], finishShare)
  const rows: number[][] = [[], [], []]
  // the fastest placed first, so they keep the front row
  const order = timesS.map((t, i) => ({ t, i })).sort((a, b) => a.t - b.t)
  const out: { x: number; row: number }[] = new Array(timesS.length)
  for (const { t, i } of order) {
    const x = xOf(t)
    let row = rows.findIndex((r) => r.every((o) => Math.abs(o - x) >= 0.085))
    if (row < 0) row = rows.length - 1
    rows[row]!.push(x)
    out[i] = { x, row }
  }
  return out
}

/** Where a predicted time stands across the line-up (a share of its width), for every time in `timesS` to fit. */
export function lineupScale(timesS: readonly number[], finishShare = LINEUP_FINISH / LINEUP_W): (t: number) => number {
  const lo = Math.min(...timesS)
  const hi = Math.max(...timesS)
  const span = Math.max(hi - lo, 300)
  const left = 0.07
  return (t) => finishShare - ((t - lo) / span) * (finishShare - left)
}


// ---------- the race on TV: a camera following the leaders ----------

/** The course's heights every `stepM`, smoothed over about a kilometre, and the range they cover. */
export interface CourseHeights {
  lengthM: number
  stepM: number
  eles: Float64Array
  lo: number
  span: number
}

export function courseHeights(profile: readonly ProfilePoint[], stepM = 25): CourseHeights {
  const lengthM = profile.at(-1)?.distM ?? 0
  const n = Math.max(2, Math.ceil(lengthM / stepM) + 1)
  const raw = new Float64Array(n)
  let k = 0
  for (let i = 0; i < n; i++) {
    const d = i * stepM
    while (k < profile.length - 1 && profile[k + 1]!.distM < d) k++
    const a = profile[k] ?? { distM: 0, ele: 0 }
    const b = profile[Math.min(profile.length - 1, k + 1)] ?? a
    const t = b.distM > a.distM ? Math.max(0, Math.min(1, (d - a.distM) / (b.distM - a.distM))) : 0
    raw[i] = a.ele + (b.ele - a.ele) * t
  }
  const half = Math.max(1, Math.round(400 / stepM))
  const eles = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    let s = 0
    let c = 0
    for (let j = Math.max(0, i - half); j <= Math.min(n - 1, i + half); j++) {
      s += raw[j]!
      c++
    }
    eles[i] = s / c
  }
  let lo = Infinity
  let hi = -Infinity
  for (const e of eles) {
    lo = Math.min(lo, e)
    hi = Math.max(hi, e)
  }
  return { lengthM, stepM, eles, lo, span: Math.max(hi - lo, 120) }
}

const heightAt = (h: CourseHeights, d: number) => h.eles[Math.max(0, Math.min(h.eles.length - 1, Math.round(d / h.stepM)))]!

export interface RoadWindow extends HillsFrame {
  /** The stretch of course in view, m. */
  from: number
  to: number
}

/** A stretch of the course, `from` to `to` m, filling the scene's width, heights on the whole course's scale. */
export function roadWindow(h: CourseHeights, from: number, to: number): RoadWindow {
  const span = Math.max(1, to - from)
  const xAt = (d: number) => ((d - from) / span) * HILLS_W
  const roadY = (d: number) => Math.round(ROAD_BOTTOM - ((heightAt(h, Math.max(0, Math.min(h.lengthM, d))) - h.lo) / h.span) * (ROAD_BOTTOM - ROAD_TOP))
  return { lengthM: h.lengthM, from, to, xAt, roadY }
}

/** Where the camera looks at a moment of the race: a window of about a fifth of the course, the leaders near its right. */
export function cameraWindow(lengthM: number, leaderM: number): { from: number; to: number } {
  const len = Math.min(lengthM * 1.1, Math.max(3000, lengthM * 0.2))
  let to = Math.min(lengthM + len * 0.12, leaderM + len * 0.3)
  let from = to - len
  if (from < -len * 0.12) {
    from = -len * 0.12
    to = from + len
  }
  return { from, to }
}

/** The scene through the camera: sky, far hills drifting slower than the road, the road, aid stations, start and finish. */
const skies = new Map<number, Art>()
/** The sky for a time of day, drawn once and copied into every frame. */
function skyFor(night: number): Art {
  const key = night >= 0.75 ? 1 : night >= 0.25 ? 0.5 : 0
  let art = skies.get(key)
  if (!art) {
    art = new Art(HILLS_W, HILLS_H)
    const sky = key === 1 ? ['#14223f', '#1b2c4f', '#24365e'] : key === 0.5 ? ['#3b4a8c', '#7a5a9a', '#d77a6a'] : ['#7ec8f0', '#a5dcf5', '#cdeefa']
    for (let y = 0; y < HILLS_H; y++) art.rect(0, y, HILLS_W, 1, hex(sky[Math.min(2, Math.floor((y / HILLS_H) * 3))]!))
    if (key === 1) {
      let s = 11
      for (let i = 0; i < 40; i++) {
        s = (s * 1103515245 + 12345) & 0x7fffffff
        art.dot(s % HILLS_W, (s >> 8) % (ROAD_TOP - 10), hex(i % 5 === 0 ? '#ffffff' : '#9fb0d0'))
      }
    }
    skies.set(key, art)
  }
  return art
}

export function drawRoadView(h: CourseHeights, w: RoadWindow, night: number, aidKm: readonly number[] = []): Art {
  const art = new Art(HILLS_W, HILLS_H)
  art.px.set(skyFor(night).px)
  const dim = (c: string) => (night >= 0.75 ? mix(hex(c), NIGHT, 0.3) : hex(c))
  const mPerPx = (w.to - w.from) / HILLS_W
  // far hills drift by at a third of the road's pace
  for (let x = 0; x < HILLS_W; x++) {
    const X = x + (w.from / mPerPx) * 0.33
    const far = Math.round(ROAD_TOP + 2 - 9 * Math.sin(X * 0.03) - 5 * Math.sin(X * 0.083 + 1))
    art.rect(x, far, 1, HILLS_H - far, dim('#8fb7a0'))
  }
  // roadside trees every 400 m of course, drawn where they stand
  for (let d = Math.ceil(w.from / 400) * 400; d < w.to; d += 400) {
    if (d < 0 || d > h.lengthM) continue
    const x = Math.round(w.xAt(d) + 6)
    const y = w.roadY(d) - 1
    art.rect(x, y - 12, 2, 12, dim('#6b4a2b'))
    art.ellipse(x + 1, y - 16, 5, 6, dim(((d / 400) | 0) % 2 ? '#3f7a3a' : '#4f8a42'))
  }
  for (let x = 0; x < HILLS_W; x++) {
    const d = w.from + x * mPerPx
    const y = w.roadY(d)
    art.rect(x, y + 3, 1, HILLS_H - y - 3, dim('#6aae4c'))
    art.rect(x, y + 9, 1, HILLS_H - y - 9, dim('#5f9a55'))
    art.rect(x, y + 18, 1, HILLS_H - y - 18, dim('#4f8547'))
    if (d < 0 || d > h.lengthM) continue
    art.rect(x, y - 1, 1, 4, dim('#6b6f7a'))
    art.dot(x, y - 1, dim('#8a8f9a'))
    // dashes 6 m long every 12 m of road, so they slide by as the camera moves
    if (((d % 12) + 12) % 12 < 6) art.dot(x, y + 1, hex(BRAND.board))
  }
  for (const km of aidKm) {
    const d = km * 1000
    if (d < w.from || d > w.to) continue
    const x = Math.round(w.xAt(d))
    const y = w.roadY(d)
    // a tent and its flag
    art.rect(x - 8, y - 10, 16, 8, hex('#ebf1f7'))
    for (let i = 0; i < 4; i++) art.rect(x - 8 + i * 4, y - 13, 4, 3, i % 2 ? hex('#e0383b') : hex('#ebf1f7'))
    art.rect(x + 10, y - 22, 1, 22, dim('#d9dee6'))
    art.rect(x + 11, y - 22, 7, 5, hex('#e0383b'))
  }
  for (const d of [0, h.lengthM]) {
    if (d < w.from || d > w.to) continue
    const x = Math.round(w.xAt(d))
    const y = w.roadY(d)
    for (const px of [x - 14, x + 12]) art.rect(px, y - 34, 3, 34, POST)
    art.rect(x - 16, y - 40, 32, 8, BEAM)
    for (let i = 0; i < 14; i++) art.rect(x - 14 + i * 2, y - 39, 2, 3, i % 2 ? NIGHT : hex(BRAND.board))
    for (let i = 0; i < 14; i++) art.rect(x - 14 + i * 2, y - 36, 2, 3, i % 2 ? hex(BRAND.board) : NIGHT)
  }
  return art
}
