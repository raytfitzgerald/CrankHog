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
