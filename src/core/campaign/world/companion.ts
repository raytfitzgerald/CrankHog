// Gristle walking with Loin (Act II): where he goes to rest clear of people, and how he makes way when Loin walks back
// into him. Pure, so the game and the tests agree.

import { ahead } from './map'
import { type Dir } from './types'

type At = { readonly x: number; readonly y: number }
type Tile = readonly [number, number]

const gapOf = (me: At, x: number, y: number) => Math.abs(x - me.x) + Math.abs(y - me.y)

/**
 * Whether Gristle stood on x, y would be pressed against someone standing at `who`: beside, straight over or straight
 * under them, or a corner below them, where his head and mane would be drawn over their boots. A corner above is
 * clear (they're drawn in front of his legs, his head over theirs is never reached).
 */
export function crowds(who: At, x: number, y: number): boolean {
  const dx = Math.abs(x - who.x), dy = y - who.y
  return dx + Math.abs(dy) === 1 || (dx === 1 && dy === 1)
}
const ROUND: readonly Dir[] = ['up', 'down', 'left', 'right']

/** Things left lying that Gristle never stops on or just under (his head reaches the tile above): the door guard's hat. */
export const NOT_UNDER: ReadonlySet<string> = new Set(['hat.dropped'])

/**
 * Whether x, y is a tile Gristle never settles, rests or is put down on among the decor shown: on a dropped hat, or
 * straight under it, where he'd look to be wearing it. He may still walk across.
 */
export function underHat(decor: readonly { readonly who: string; readonly x: number; readonly y: number }[], x: number, y: number): boolean {
  return decor.some((d) => NOT_UNDER.has(d.who) && d.x === x && (d.y === y || d.y + 1 === y))
}

/**
 * Gristle following, his next step (`step`) on the hat or under it: a step next to him off it instead, where one is
 * open (`ok`), never Loin's tile and no further from Loin than `step` (a length off him where the step was, never up
 * against him); else `step` as it was. The hat is only ever a preference: he never falls behind for it.
 */
export function roundHat(from: At, me: At, step: Tile, ok: (x: number, y: number) => boolean, hat: (x: number, y: number) => boolean): Tile {
  if (!hat(step[0], step[1])) return step
  const g = gapOf(me, step[0], step[1])
  const least = Math.min(g, 2)
  const alts = ROUND.map((d) => ahead(from.x, from.y, d)).filter(([x, y]) =>
    !(x === me.x && y === me.y) && ok(x, y) && !hat(x, y) && gapOf(me, x, y) <= g && gapOf(me, x, y) >= least)
  alts.sort((a, b) => Math.abs(gapOf(me, a[0], a[1]) - 2) - Math.abs(gapOf(me, b[0], b[1]) - 2))
  return alts[0] ?? step
}

/**
 * Of two ways to a resting place, the one that ends off the hat (`off`) where it ends no further from Loin than the
 * best way of all (`any`); else `any`. Resting off the hat is only worth it where it costs him nothing.
 */
export function offHatFirst(off: readonly Tile[] | null, any: readonly Tile[] | null, me: At): readonly Tile[] | null {
  if (!off || !off.length) return any
  if (!any || !any.length) return off
  const end = (w: readonly Tile[]) => w[w.length - 1]!
  return gapOf(me, ...end(off)) <= gapOf(me, ...end(any)) ? off : any
}

/**
 * Whether Loin at `me`, facing `dir`, is facing Gristle at `g`, so a Z is for him: straight ahead a tile or two (he
 * walks a length off, so two is "next to" him; the tile between must be clear, which the caller checks), right beside
 * him, or a corner off on the side Loin faces. Never behind him, a corner behind, or further.
 */
export function gristleFaced(me: At, dir: Dir, g: At): boolean {
  const [fx, fy] = ahead(me.x, me.y, dir)
  const sx = fx - me.x, sy = fy - me.y
  const dx = g.x - me.x, dy = g.y - me.y
  const along = dx * sx + dy * sy, across = Math.abs(dx * sy - dy * sx)
  return (across === 0 && along >= 1 && along <= 2) || (across === 1 && along >= 0 && along <= 1)
}

/**
 * Gristle come to rest next to someone (over, under or beside them): the tiles he walks to a place clear of everyone,
 * in one go, with no pause between the steps. Of the places he can reach in `steps` steps or fewer (`pass` says which
 * tiles he can walk over, `rest` which he can stand on), those `minGap` to `maxGap` off Loin; the nearest to Loin first
 * (his usual length, so the close-up rule never has to bring him back in), then the fewest steps, then a way that never
 * steps on `avoid` (the tile in front of Loin, where he walks next), then a way that keeps further from Loin on the way.
 * Every way of the same length to a tile is weighed, not just the first found. None: null.
 */
export function settleWay(from: At, me: At, pass: (x: number, y: number) => boolean, rest: (x: number, y: number) => boolean,
  maxGap: number, steps = 2, minGap = 2, avoid?: At): Tile[] | null {
  const near = (w: Tile[]) => Math.min(...w.map(([x, y]) => gapOf(me, x, y)))
  const onPath = (w: Tile[]) => (avoid && w.some(([x, y]) => x === avoid.x && y === avoid.y) ? 1 : 0)
  // (of two ways of one length to the same tile, the one off Loin's path, then the one keeping further from him)
  const better = (a: Tile[], b: Tile[]) => onPath(a) - onPath(b) || near(b) - near(a)
  const ways: Tile[][] = []
  let edge: Tile[][] = [[]]
  // (a tile reached at an earlier step is never walked to again; reached again at the same step, by another way, the
  // better of the two ways is kept, so a way round that keeps off Loin's path is still there to be picked)
  const seen = new Set<string>([`${from.x},${from.y}`])
  for (let n = 0; n < steps; n++) {
    const out = new Map<string, Tile[]>()
    for (const way of edge) {
      const [x, y] = way[way.length - 1] ?? [from.x, from.y]
      for (const d of ROUND) {
        const [nx, ny] = ahead(x, y, d)
        const k = `${nx},${ny}`
        if (seen.has(k) || (nx === me.x && ny === me.y) || !pass(nx, ny)) continue
        const next = [...way, [nx, ny] as const]
        const had = out.get(k)
        if (!had || better(next, had) < 0) out.set(k, next)
      }
    }
    for (const [k, way] of out) {
      seen.add(k)
      const [nx, ny] = way[way.length - 1]!
      const g = gapOf(me, nx, ny)
      if (g >= minGap && g <= maxGap && rest(nx, ny)) ways.push(way)
    }
    edge = [...out.values()]
  }
  const end = (w: Tile[]) => w[w.length - 1]!
  ways.sort((a, b) => gapOf(me, ...end(a)) - gapOf(me, ...end(b)) || a.length - b.length || better(a, b))
  return ways[0] ?? null
}

/**
 * Loin walking back into Gristle (stood on the tile Loin steps to, going `dir`): where Gristle goes so they never pass
 * through each other. Onto a tile clear of people where there is one (`clear`): a step to one side, out of Loin's
 * way, else backing off ahead of him, the way he's going; then the same onto any free tile (`free`); nowhere: null
 * (Loin stays).
 */
export function makeWay(g: At, dir: Dir, free: (x: number, y: number) => boolean, clear: (x: number, y: number) => boolean): { to: Tile; aside: boolean } | null {
  // (walking along a row, he steps down out of the way first: in front of Loin as he passes, never up behind his head
  // like a hat)
  const sides: Dir[] = dir === 'left' || dir === 'right' ? ['down', 'up'] : ['left', 'right']
  const aside = sides.map((d) => ahead(g.x, g.y, d))
  const on = ahead(g.x, g.y, dir)
  // (a tile clear of people first, aside or ahead, so he never comes to rest pressed against someone while a clear
  // one was there; then any free tile, aside first)
  for (const ok of [clear, free]) {
    const s = aside.find(([x, y]) => free(x, y) && ok(x, y))
    if (s) return { to: s, aside: true }
    if (free(on[0], on[1]) && ok(on[0], on[1])) return { to: on, aside: false }
  }
  return null
}

/** Pip's seats on Loin, in the order she tries them once both have stopped (game.ts draws each). */
export type Seat = 'left' | 'right' | 'back' | 'low'

/**
 * Which seat Pip takes: the first of `seats` that keeps her clear of everyone else's picture (`hits` says how much of
 * her would be over someone, Gristle included), else the one that covers least of them.
 */
export function pickSeat(seats: readonly Seat[], hits: (s: Seat) => number): Seat | null {
  let best: Seat | null = null, least = Infinity
  for (const s of seats) {
    const h = hits(s)
    if (h <= 0) return s
    if (h < least) { least = h; best = s }
  }
  return best
}

/**
 * A settle of this many steps or fewer backs off with Gristle's eyes on Loin (watching his master); a longer way round
 * he walks as anyone would, facing the way he goes, and turns to Loin once he's there.
 */
export const SETTLE_BACKS = 2
/** Pressed against someone with only a long way off them (none within the usual reach): he sets off after this long. */
export const SETTLE_LONG_WAIT = 1

/** The way someone at `from` faces taking a step to the tile next to it, `to`. */
export function stepDir(from: At, to: At): Dir {
  return to.x > from.x ? 'right' : to.x < from.x ? 'left' : to.y > from.y ? 'down' : 'up'
}

/** Gristle at `g` looking at Loin at `me`: along the longer way to him (across, on a tie). */
export function eyesOn(g: At, me: At): Dir {
  const ex = me.x - g.x, ey = me.y - g.y
  return Math.abs(ex) >= Math.abs(ey) ? (ex > 0 ? 'right' : 'left') : ey > 0 ? 'down' : 'up'
}

/**
 * Which way Gristle faces on a step of a settle `steps` long, from `from` to `to`, with Loin at `me`: on a short one
 * (SETTLE_BACKS or fewer) his eyes stay on Loin as he backs off; on a longer one he faces the way he walks.
 */
export function settleFacing(steps: number, from: At, to: At, me: At): Dir {
  return steps > SETTLE_BACKS ? stepDir(from, to) : eyesOn(to, me)
}
