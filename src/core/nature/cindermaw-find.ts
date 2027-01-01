import { findHerds, findWindows, type Herd } from './cindermaw-herds'
import { FALLS, FALLS_AT, LAVA_LAKE, lavaAt, lavaRiver, place, smooth, dice } from './cindermaw-shape'
import type { Land } from './land'
import { pathAt, type RoadPath } from './road-path'

// Where things stand on Cindermaw Island, found once from its land and road and
// kept in cindermaw-places.ts, so the ride has no looking to do. The land never
// changes once it's shipped; cindermaw.test.ts checks the two still agree, and
// writes the file afresh with CINDERMAW_PLACES=write.

export type Point = readonly [x: number, y: number, z: number]

/** Water or lava going down a wall: how wide it starts, m, and its middle from top to bottom. */
export interface Ribbon {
  readonly wide: number
  readonly line: readonly Point[]
}

export interface Places {
  readonly falls: readonly Ribbon[]
  readonly lavaFalls: readonly Ribbon[]
  /** Steam out of the old lava: where, and how big it is. */
  readonly vents: readonly (readonly [x: number, y: number, z: number, size: number])[]
  readonly herds: readonly Herd[]
  /** Where nothing tall stands, for a view of the beach or the sea: middle and reach. */
  readonly windows: readonly (readonly [x: number, y: number, reach: number])[]
}

const tenth = (v: number) => Math.round(v * 10) / 10
const point = (x: number, y: number, z: number): Point => [tenth(x), tenth(y), tenth(z)]

/** Each of the falls' threads, walked down its wall: metres along the wall from the middle, and how wide. */
const THREADS: readonly (readonly [number, number])[] = [[0, 9], [7, 4], [-8, 3.2], [-19, 2.2], [24, 2.6]]

function falls(land: Land): Ribbon[] {
  const { x, y, ox, oy } = FALLS_AT
  return THREADS.map(([along, wide]) => {
    const h = (u: number) => land.height(x + ox * u + oy * along, y + oy * u - ox * along, 2)
    // the last of the top before it goes over
    const heights = Array.from({ length: 160 }, (_, i) => h(-84 + i / 2))
    const most = Math.max(...heights)
    const lip = -84 + heights.findLastIndex((z) => z > most - 2) / 2
    const top = h(lip) - 0.2
    const line: Point[] = []
    let u = lip - 1
    for (let i = 0; i <= 26; i++) {
      const z = top - (top - FALLS.z) * (i / 26)
      // out from the wall as falling water goes, further with each metre down
      u = Math.max(u, lip - 1 + 7 * Math.sqrt(i / 26))
      while (u < 24 && h(u) > z - 0.4) u += 0.5
      line.push(point(x + ox * (u + 0.8) + oy * along, y + oy * (u + 0.8) - ox * along, z))
    }
    return { wide, line }
  })
}

/** Lava down the crater's inner wall into the lake: which way from the middle, and how wide. */
const POURS: readonly (readonly [number, number])[] = [[318, 11], [326, 5], [12, 7]]

function lavaFalls(land: Land): Ribbon[] {
  return POURS.map(([deg, wide]) => {
    const h = (r: number) => land.height(...place(deg, r), 2)
    let top = LAVA_LAKE.r
    while (top < 760 && h(top + 6) > h(top) - 0.8) top += 4
    top -= 26
    const line: Point[] = []
    for (let i = 0; i <= 44; i++) {
      const r = top + (LAVA_LAKE.r - 6 - top) * (i / 44)
      const a = deg + (Math.sin(i * 0.31 + deg) * 260) / r
      const [x, y] = place(a, r)
      line.push(point(x, y, Math.max(land.height(x, y, 2), LAVA_LAKE.z) + 0.9))
    }
    return { wide, line }
  })
}

function vents(land: Land, path: RoadPath): [number, number, number, number][] {
  const out: [number, number, number, number][] = []
  for (let m = 21_300; m < 30_600; m += 260) {
    const at = pathAt(path, m)
    for (let tries = 0; tries < 8; tries++) {
      const side = dice(m, tries) > 0.5 ? 1 : -1
      const off = side * (16 + 95 * dice(m + 1, tries) ** 1.5)
      const next = pathAt(path, m + 5)
      const l = Math.hypot(next.x - at.x, next.y - at.y)
      const x = at.x + ((next.y - at.y) / l) * off
      const y = at.y - ((next.x - at.x) / l) * off
      if (lavaAt(x, y)[0] < 0.45 || lavaRiver(x, y) < 20 || land.roadNear(x, y).d < 14) continue
      out.push([tenth(x), tenth(y), tenth(land.height(x, y, 2)), tenth(1.1 + 1.9 * dice(m + 2, tries) * smooth(10, 60, Math.abs(off)))])
      break
    }
  }
  return out
}

export function findPlaces(land: Land, path: RoadPath): Places {
  return { falls: falls(land), lavaFalls: lavaFalls(land), vents: vents(land, path), herds: findHerds(land, path), windows: findWindows(land, path) }
}
