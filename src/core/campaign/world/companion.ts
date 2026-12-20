// Gristle walking with Loin (Act II): where he goes to rest clear of people, and how he makes way when Loin walks back
// into him. Pure, so the game and the tests agree.

import { ahead } from './map'
import { type Dir } from './types'

type At = { readonly x: number; readonly y: number }
type Tile = readonly [number, number]

const gapOf = (me: At, x: number, y: number) => Math.abs(x - me.x) + Math.abs(y - me.y)
const ROUND: readonly Dir[] = ['up', 'down', 'left', 'right']

/**
 * Gristle come to rest next to someone (over, under or beside them): the tiles he walks to a place clear of everyone,
 * in one go, with no pause between the steps. Of the places he can reach in `steps` steps or fewer (`pass` says which
 * tiles he can walk over, `rest` which he can stand on), those `minGap` to `maxGap` off Loin; the nearest to Loin first
 * (his usual length, so the close-up rule never has to bring him back in), then the fewest steps, then a way that keeps
 * further from Loin on the way. None: null.
 */
export function settleWay(from: At, me: At, pass: (x: number, y: number) => boolean, rest: (x: number, y: number) => boolean,
  maxGap: number, steps = 2, minGap = 2): Tile[] | null {
  const ways: Tile[][] = []
  let edge: Tile[][] = [[]]
  const seen = new Set<string>([`${from.x},${from.y}`])
  for (let n = 0; n < steps; n++) {
    const out: Tile[][] = []
    for (const way of edge) {
      const [x, y] = way[way.length - 1] ?? [from.x, from.y]
      for (const d of ROUND) {
        const [nx, ny] = ahead(x, y, d)
        const k = `${nx},${ny}`
        if (seen.has(k) || (nx === me.x && ny === me.y) || !pass(nx, ny)) continue
        seen.add(k)
        const next = [...way, [nx, ny] as const]
        out.push(next)
        const g = gapOf(me, nx, ny)
        if (g >= minGap && g <= maxGap && rest(nx, ny)) ways.push(next)
      }
    }
    edge = out
  }
  const end = (w: Tile[]) => w[w.length - 1]!
  const near = (w: Tile[]) => Math.min(...w.map(([x, y]) => gapOf(me, x, y)))
  ways.sort((a, b) => gapOf(me, ...end(a)) - gapOf(me, ...end(b)) || a.length - b.length || near(b) - near(a))
  return ways[0] ?? null
}

/**
 * Loin walking back into Gristle (stood on the tile Loin steps to, going `dir`): where Gristle goes so they never pass
 * through each other. A step to one side first, out of Loin's way, onto a tile clear of people where there is one
 * (`clear`), else any free one (`free`); then back off ahead of Loin, the way he's going; nowhere: null (Loin stays).
 */
export function makeWay(g: At, dir: Dir, free: (x: number, y: number) => boolean, clear: (x: number, y: number) => boolean): { to: Tile; aside: boolean } | null {
  const sides: Dir[] = dir === 'left' || dir === 'right' ? ['up', 'down'] : ['left', 'right']
  const aside = sides.map((d) => ahead(g.x, g.y, d))
  const on = ahead(g.x, g.y, dir)
  for (const ok of [clear, free]) {
    const s = aside.find(([x, y]) => free(x, y) && ok(x, y))
    if (s) return { to: s, aside: true }
  }
  for (const ok of [clear, free]) if (free(on[0], on[1]) && ok(on[0], on[1])) return { to: on, aside: false }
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
