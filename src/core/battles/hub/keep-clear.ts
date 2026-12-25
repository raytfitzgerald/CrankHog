// Tiles the town's wanderers never step onto (Mac test, 25 December 2026: a Hoggeymon in the paddock wandered onto the
// one tile to the gate and shut the rider in; folk in four towns stood in the way in from outside until the rider walked
// off). Nobody who wanders may stand on a door or the tiles around it, where the rider comes in, or anywhere that's the
// only way between two parts of the map: a one-tile path, a gap in a fence, a bridge one tile wide. Worked out from the
// tiles alone, so every map, new towns too, is covered (keep-clear.test.ts walks them all).
import { mapSize, tileAt } from '../../world/map'
import type { GameMap } from '../../world/types'
import type { HubPlace } from './kit'

const key = (x: number, y: number): string => `${x},${y}`

/**
 * The walkable tiles that are the only way between two parts of the map (a graph's cut vertices, by Tarjan's walk,
 * kept off the stack with an explicit one so a big map can't overflow it).
 */
export function chokePoints(map: GameMap): Set<string> {
  const { w, h } = mapSize(map)
  const walk = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && !!tileAt(map, x, y)?.walk
  const order = new Int32Array(w * h).fill(-1)
  const low = new Int32Array(w * h)
  const out = new Set<string>()
  let time = 0
  const near = (i: number): number[] => {
    const x = i % w
    const y = (i - x) / w
    const n: number[] = []
    if (walk(x + 1, y)) n.push(i + 1)
    if (walk(x - 1, y)) n.push(i - 1)
    if (walk(x, y + 1)) n.push(i + w)
    if (walk(x, y - 1)) n.push(i - w)
    return n
  }
  for (let root = 0; root < w * h; root++) {
    if (order[root] !== -1 || !walk(root % w, Math.floor(root / w))) continue
    order[root] = low[root] = time++
    let rootKids = 0
    const stack: { v: number; parent: number; next: number[] }[] = [{ v: root, parent: -1, next: near(root) }]
    while (stack.length) {
      const top = stack[stack.length - 1]!
      const u = top.next.pop()
      if (u !== undefined) {
        if (u === top.parent) continue
        if (order[u] === -1) {
          order[u] = low[u] = time++
          if (top.v === root) rootKids++
          stack.push({ v: u, parent: top.v, next: near(u) })
        } else low[top.v] = Math.min(low[top.v]!, order[u]!)
        continue
      }
      stack.pop()
      const up = stack[stack.length - 1]
      if (!up) continue
      low[up.v] = Math.min(low[up.v]!, low[top.v]!)
      if (up.v !== root && low[top.v]! >= order[up.v]!) out.add(key(up.v % w, Math.floor(up.v / w)))
    }
    if (rootKids > 1) out.add(key(root % w, Math.floor(root / w)))
  }
  return out
}

/**
 * Every tile of a place a wanderer must keep off: its doors and the tiles round them, where the rider arrives from
 * other maps (`arrivals`) and the tiles round those, and its choke points.
 */
export function keepClear(place: HubPlace, arrivals: readonly { readonly x: number; readonly y: number }[] = []): Set<string> {
  const out = chokePoints(place.map)
  const round = (x: number, y: number) => {
    out.add(key(x, y))
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) out.add(key(x + dx, y + dy))
  }
  for (const d of place.doors) round(d.x, d.y)
  for (const a of arrivals) round(a.x, a.y)
  return out
}

/** Whether a wanderer may step onto (x, y). */
export const mayWander = (clear: ReadonlySet<string>, x: number, y: number): boolean => !clear.has(key(x, y))
