// The crew as little racers on the race poster's landscape: each in their own
// kit, swimming in the lake, riding the bike's hills and running the path to
// the finish arch. Tiny sprites drawn from the avatar's look (a cap in the
// helmet's colour, the jersey, the shorts, the bike), four frames each, and
// where on the day they are: spread evenly round it, the fastest furthest on,
// all going round at one easy pace (Ray's pick of the mockups, December 2026).
// Pure: the page blits them over the landscape (features/community/crew/).
import { Art } from '../avatar/art'
import { hex, mix, type Pixel } from '../pixel-road/color'
import { BRAND } from '../pixel-road/palettes'
import { GLOVES, type Look } from '../wardrobe'
import { SKYLINE_W, stripGround, stripMarks } from './scenes'

export type RacerLeg = 'swim' | 'bike' | 'run'

export const RACER_W = 18
export const RACER_H = 17
/** The sprite's own foot (or water line), where it stands on the landscape: x across, the row of the ground's top. */
export const RACER_FOOT = { x: 9, y: 14 } as const
/** Each act's frames, cycled at the Pixel Road's pace. */
export const RACER_FRAMES = 4

const NIGHT = hex(BRAND.night)
/** The kick's white water: the Board white the landscape's road dashes use. */
const FOAM = hex(BRAND.board)
/** The lake's top, as the landscape paints it (scenes.ts). */
const WATER = hex('#3d7fc4')
/** Shoes the mitts' black, as every kit has. */
const SHOE = hex(GLOVES)

const darker = (c: Pixel, t = 0.3) => mix(c, NIGHT, t)

/**
 * A soft edge round everything drawn: each empty pixel beside one takes that pixel's colour, well darkened. At this
 * size the Pixel Road's flat Night outline would be as thick as the racer.
 */
function edge(art: Art): void {
  const src = art.px.slice()
  const { w, h } = art
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (src[y * w + x]! >>> 24) continue
      const n = [x > 0 ? src[y * w + x - 1]! : 0, x < w - 1 ? src[y * w + x + 1]! : 0, y > 0 ? src[(y - 1) * w + x]! : 0, y < h - 1 ? src[(y + 1) * w + x]! : 0].find((c) => c >>> 24)
      if (n) art.dot(x, y, mix(n, NIGHT, 0.7))
    }
}

/**
 * One frame of a racer in `look` on `leg`, facing the finish (right). The foot (RACER_FOOT) goes on the ground's top
 * row. `night` (0 day .. 1 night) dims what's the lake's (the body under it, the white water) as the landscape dims it.
 */
export function drawRacer(look: Look, leg: RacerLeg, frame: number, night = 0): Art {
  const f = ((frame % RACER_FRAMES) + RACER_FRAMES) % RACER_FRAMES
  if (leg === 'swim') return swimmer(look, f, night >= 0.75 ? (c: Pixel) => mix(c, NIGHT, 0.35) : (c: Pixel) => c)
  if (leg === 'bike') return cyclist(look, f)
  return runner(look, f)
}

function swimmer(look: Look, f: number, dim: (c: Pixel) => Pixel): Art {
  // the water line is the foot's row: above it the cap, the face and the arm coming over; under it a hint of the body
  const W = RACER_FOOT.y
  const top = new Art(RACER_W, RACER_H)
  const skin = hex(look.body.skin)
  const cap = hex(look.helmet.shell)
  top.rect(9, W - 2, 3, 2, cap)
  top.dot(10, W - 2, mix(cap, hex('#ffffff'), 0.4))
  top.dot(12, W - 1, skin)
  // the stroke: the arm comes out behind, over the top, reaches ahead and goes in
  const arms: readonly (readonly (readonly [number, number])[])[] = [
    [[8, W - 1], [7, W - 3]],
    [[9, W - 3], [10, W - 5], [12, W - 5]],
    [[11, W - 3], [13, W - 4], [14, W - 3]],
    [[12, W - 2], [14, W - 1], [15, W - 1]],
  ]
  const arm = arms[f]!
  for (let i = 0; i + 1 < arm.length; i++) top.line(arm[i]![0], arm[i]![1], arm[i + 1]![0], arm[i + 1]![1], skin)
  edge(top)
  const art = new Art(RACER_W, RACER_H)
  // the body just under the surface, the jersey through the water
  art.rect(4, W + 1, 7, 1, dim(mix(hex(look.jersey.base), WATER, 0.6)))
  art.dot(3, W + 1, dim(mix(skin, WATER, 0.6)))
  art.paste(top)
  // the kick's white water, and a splash where the hand goes in
  const kick = f % 2 === 0 ? [2, 4] : [1, 3, 5]
  for (const x of kick) art.dot(x, W - ((x + f) % 2), dim(FOAM))
  if (f === 3) art.dot(16, W - 1, dim(FOAM))
  return art
}

function cyclist(look: Look, f: number): Art {
  const skin = hex(look.body.skin)
  const jersey = hex(look.jersey.base)
  const pants = hex(look.pants.base)
  const frame = hex(look.bike.colour)
  const g = RACER_FOOT.y - 1
  const rear = [4, g - 2] as const
  const front = [13, g - 2] as const
  const bb = [8, g - 2] as const
  const seat = [7, g - 5] as const
  const head = [12, g - 5] as const
  const hip = [7, g - 6] as const
  const rider = new Art(RACER_W, RACER_H)
  // the pedals go round a quarter turn a frame; the far leg is half a turn on, in shadow
  const pedal = (a: number) => [bb[0] + Math.round(2 * Math.cos(a)), bb[1] + Math.round(2 * Math.sin(a))] as const
  const leg = (a: number, thigh: Pixel, shin: Pixel) => {
    const p = pedal(a)
    const knee = [Math.round((hip[0] + p[0]) / 2 + 1.5), Math.round((hip[1] + p[1]) / 2 - 1)] as const
    rider.line(hip[0], hip[1], knee[0], knee[1], thigh)
    rider.line(knee[0], knee[1], p[0], p[1], shin)
  }
  const a = (f * Math.PI) / 2
  leg(a + Math.PI, darker(pants), darker(skin))
  // the frame: the rear triangle, the top tube, the down tube and the fork
  rider.line(rear[0], rear[1], bb[0], bb[1], frame)
  rider.line(rear[0], rear[1], seat[0], seat[1], frame)
  rider.line(bb[0], bb[1], seat[0], seat[1], frame)
  rider.line(seat[0], seat[1], head[0], head[1], frame)
  rider.line(bb[0], bb[1], head[0], head[1], frame)
  rider.line(head[0], head[1], front[0], front[1], frame)
  // the rider, low over the bars: the torso in the jersey, the arm down to the bars, the helmet
  rider.line(hip[0], hip[1], 10, g - 8, jersey)
  rider.line(hip[0] + 1, hip[1], 10, g - 7, jersey)
  rider.line(10, g - 7, 12, g - 6, skin)
  rider.rect(10, g - 10, 3, 2, hex(look.helmet.shell))
  rider.dot(11, g - 10, hex(look.helmet.trim))
  rider.dot(12, g - 8, skin)
  leg(a, pants, skin)
  edge(rider)
  // the wheels, thin and dark, under the rider's soft edge
  const art = new Art(RACER_W, RACER_H)
  const tyre = hex(GLOVES)
  art.ring(rear[0], rear[1], 2, tyre)
  art.ring(front[0], front[1], 2, tyre)
  art.paste(rider)
  art.ring(rear[0], rear[1], 2, tyre)
  art.ring(front[0], front[1], 2, tyre)
  art.dot(bb[0], bb[1], darker(frame, 0.5))
  return art
}

function runner(look: Look, f: number): Art {
  const art = new Art(RACER_W, RACER_H)
  const skin = hex(look.body.skin)
  const g = RACER_FOOT.y - 1
  const hair = hex(look.body.hair)
  // legs from the hip: [knee, foot] for the near and far leg, through a stride
  const strides: readonly (readonly [readonly [number, number], readonly [number, number], readonly [number, number], readonly [number, number]])[] = [
    [[10, g - 2], [11, g], [8, g - 2], [7, g - 1]],
    [[9, g - 2], [9, g], [9, g - 2], [10, g - 1]],
    [[8, g - 2], [7, g - 1], [10, g - 2], [11, g]],
    [[9, g - 2], [10, g - 1], [9, g - 2], [9, g]],
  ]
  const hip = [9, g - 4] as const
  const [nk, nf, fk, ff] = strides[f]!
  // the far arm and leg first, in shadow
  const swing = f === 0 ? 1 : f === 2 ? -1 : 0
  if (swing !== 0) art.line(9, g - 8, 9 - swing * 2, g - 6, darker(skin))
  art.line(hip[0], hip[1], fk[0], fk[1], darker(skin))
  art.line(fk[0], fk[1], ff[0], ff[1], darker(skin))
  art.dot(ff[0], ff[1], SHOE)
  art.line(hip[0], hip[1], nk[0], nk[1], skin)
  art.line(nk[0], nk[1], nf[0], nf[1], skin)
  art.dot(nf[0], nf[1], SHOE)
  // shorts, the jersey, the head
  art.rect(8, g - 5, 3, 2, hex(look.pants.base))
  art.rect(8, g - 9, 3, 4, hex(look.jersey.base))
  art.dot(9, g - 8, hex(look.jersey.trim[0] ?? look.jersey.base))
  art.rect(8, g - 12, 3, 2, skin)
  art.rect(8, g - 13, 3, 1, hair)
  art.dot(8, g - 12, hair)
  // the near arm swings against the near leg, bent at the elbow
  if (swing !== 0) {
    art.line(9, g - 8, 9 + swing * 2, g - 7, skin)
    art.dot(9 + swing * 2, g - 8, skin)
  } else art.line(9, g - 8, 9, g - 6, skin)
  edge(art)
  return art
}

// ---------- where on the day ----------

/** Each stage's share of a triathlon's time, start to finish (an Ironman-ish day; a shorter race keeps about the same shape). */
export const STAGE_TIME = { swim: 0.1, t1: 0.015, bike: 0.51, t2: 0.01, run: 0.365 } as const

/** At most this many racers on the course, as the banner stands twelve: more would crowd it. */
export const MAX_RACERS = 12

/** Who's out on the course: the rider first, whenever they joined, then everyone else in the order they joined, up to MAX_RACERS. */
export function crewOnCourse<T extends { userId: string }>(entries: readonly T[], me: string | null): T[] {
  const mine = entries.filter((e) => e.userId === me)
  return [...mine, ...entries.filter((e) => e.userId !== me)].slice(0, MAX_RACERS)
}

/**
 * Everyone in the crew who hasn't joined the race, the rider (`me`) first when they're one of them, so the poster's
 * ten heads never leave them off; then the rest in the crew's order. The banner stands the whole crew under the
 * arch, so the poster says who of them isn't in.
 */
export function notInRace<T extends { userId: string }>(crew: readonly T[], entries: readonly { userId: string }[], me: string | null = null): T[] {
  const ins = new Set(entries.map((e) => e.userId))
  const out = crew.filter((m) => !ins.has(m.userId))
  return [...out.filter((m) => m.userId === me), ...out.filter((m) => m.userId !== me)]
}

/**
 * Whether the crew page asks this rider into the race (JoinRaceNudge): a race that hasn't started, its entries known,
 * and the rider not among them.
 */
export function asksToJoin<R extends { startsAt: number }>(race: R | null, entries: readonly { userId: string }[] | null, me: string | null, now: number): race is R {
  return !!race && !!entries && !!me && now < race.startsAt && !entries.some((e) => e.userId === me)
}

/**
 * The line beside the faces on the poster: "2 riders in" with everyone in (or the crew not known), and "1 of 2 in ·
 * Jax isn't in yet" while some aren't, the rider named as "you" when they're one of them ("Jax and you aren't in
 * yet"), so the names always add up to the count. `crew` is everyone in the crew, the rider too (null: not known, or
 * past the start, when nobody can join).
 */
export function whoIsInWords(entries: readonly { userId: string }[], crew: readonly { userId: string; name: string }[] | null, me: string | null): string {
  const inCount = entries.length
  // anyone in the race the crew list doesn't have yet (it loads on its own) still counts, so it's never "3 of 2"
  const all = crew ? new Set([...crew.map((m) => m.userId), ...entries.map((e) => e.userId)]).size : inCount
  if (!crew || all <= inCount) return `${inCount} ${inCount === 1 ? 'rider' : 'riders'} in`
  const out = notInRace(crew, entries)
  const youOut = out.some((m) => m.userId === me)
  const others = out.filter((m) => m.userId !== me).map((m) => m.name)
  const who = youOut
    ? others.length === 0
      ? 'you aren’t in yet'
      : others.length === 1
        ? `${others[0]} and you aren’t in yet`
        : others.length === 2
          ? `${others[0]}, ${others[1]} and you aren’t in yet`
          : `${others.length} others and you aren’t in yet`
    : others.length === 1
      ? `${others[0]} isn’t in yet`
      : others.length === 2
        ? `${others[0]} and ${others[1]} aren’t in yet`
        : `${others.length} aren’t in yet`
  return `${inCount} of ${all} in · ${who}`
}

/** How long a lap of the whole day takes on the poster, ms: an easy pace, so the picture moves without busying the page. */
export const ROLL_LAP_MS = 60_000

/**
 * Where each racer is round the day `t` ms in, as shares of it (0 the gun, up to 1 the finish), in the order given:
 * spaced evenly, the fastest line (predicted bike split, s) furthest on, all going round at one easy pace and back
 * into the lake after the finish. A rider with no line goes in the middle of those with one.
 */
export function rollingShares(lines: readonly (number | null)[], t: number): number[] {
  const n = lines.length
  if (n === 0) return []
  const known = lines.filter((l): l is number => l !== null && Number.isFinite(l)).sort((a, b) => a - b)
  const middle = known.length ? known[Math.floor((known.length - 1) / 2)]! : 0
  const time = lines.map((l) => (l !== null && Number.isFinite(l) ? l : middle))
  // slowest first, so the fastest gets the share furthest on (ties keep the order given)
  const order = time.map((s, i) => ({ s, i })).sort((a, b) => b.s - a.s || a.i - b.i)
  const lap = (((t / ROLL_LAP_MS) % 1) + 1) % 1
  const out = new Array<number>(n)
  order.forEach(({ i }, k) => (out[i] = (lap + (k + 0.5) / n) % 1))
  return out
}

export interface RacerSpot {
  /** Across the landscape, art px (the sprite's foot). */
  x: number
  /** The ground's top (or the water line) under them, art px down. */
  y: number
  leg: RacerLeg
}

/**
 * Where a share of the race (0 the gun, 1 the finish line) puts a racer on a triathlon's landscape: in the lake, up the
 * beach through T1, on the bike's road, through T2 and on the run to the finish arch.
 */
export function triathlonSpot(layout: { t1: number; t2: number; ys: readonly number[]; waterY: number }, share: number): RacerSpot {
  const m = stripMarks(layout)
  const s = Math.max(0, Math.min(1, share))
  const along = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t))
  const on = (x: number, leg: RacerLeg): RacerSpot => {
    const g = stripGround(layout, x)
    return { x: Math.round(x), y: g.y, leg: g.water ? 'swim' : leg }
  }
  const T = STAGE_TIME
  if (s < T.swim) return { x: Math.round(along(m.swimFrom, m.swimTo, s / T.swim)), y: layout.waterY, leg: 'swim' }
  let at = T.swim
  if (s < at + T.t1) return on(along(m.swimTo, m.bikeFrom, (s - at) / T.t1), 'run')
  at += T.t1
  if (s < at + T.bike) return on(along(m.bikeFrom, m.bikeTo, (s - at) / T.bike), 'bike')
  at += T.bike
  if (s < at + T.t2) return on(along(m.bikeTo, m.runFrom, (s - at) / T.t2), 'run')
  at += T.t2
  return on(along(m.runFrom, m.finish, (s - at) / T.run), 'run')
}

/** Where a share of a bike race puts a racer along its skyline (`ys` from skylineYs). */
export function skylineSpot(ys: readonly number[], share: number): RacerSpot {
  const s = Math.max(0, Math.min(1, share))
  const x = Math.round(4 + (SKYLINE_W - 12) * s)
  return { x, y: ys[x]! - 1, leg: 'bike' }
}

/** Lays one racer's frame over the landscape at its spot. */
export function pasteRacer(art: Art, sprite: Art, spot: RacerSpot): void {
  art.paste(sprite, spot.x - RACER_FOOT.x, spot.y - RACER_FOOT.y)
}
