import { ahead, mapSize, tileAt } from './map'
import { DIRS, type Dir, type GameMap } from './types'

/** Tiles a second at a walk. */
export const WALK_SPEED = 4

/**
 * Someone on the grid. They stand on (x, y); while `t` < 1 they're walking there from (fromX, fromY).
 * `steps` counts steps taken, for the walk cycle.
 */
export interface Walker {
  readonly x: number
  readonly y: number
  readonly fromX: number
  readonly fromY: number
  readonly t: number
  readonly dir: Dir
  readonly steps: number
}

export function standing(x: number, y: number, dir: Dir = 'down'): Walker {
  return { x, y, fromX: x, fromY: y, t: 1, dir, steps: 0 }
}

export const isWalking = (w: Walker): boolean => w.t < 1

/** Where they are now in tiles, between tiles while walking. */
export function position(w: Walker): { x: number; y: number } {
  return { x: w.fromX + (w.x - w.fromX) * w.t, y: w.fromY + (w.y - w.fromY) * w.t }
}

/** Whether a tile is free to step onto: on the map, walkable, and nobody standing there. */
export function free(map: GameMap, x: number, y: number, taken: (x: number, y: number) => boolean): boolean {
  const { w, h } = mapSize(map)
  if (x < 0 || y < 0 || x >= w || y >= h) return false
  return !!tileAt(map, x, y)?.walk && !taken(x, y)
}

/**
 * A step in a direction. Mid-step, nothing changes. Facing another way first turns on the spot (as the classic
 * games do, so a tap turns and a hold walks); `turnFirst` false walks at once.
 */
export function tryStep(w: Walker, dir: Dir, map: GameMap, taken: (x: number, y: number) => boolean, turnFirst = true): Walker {
  if (isWalking(w)) return w
  if (turnFirst && w.dir !== dir) return { ...w, dir }
  const [nx, ny] = ahead(w.x, w.y, dir)
  if (!free(map, nx, ny, taken)) return { ...w, dir }
  return { x: nx, y: ny, fromX: w.x, fromY: w.y, t: 0, dir, steps: w.steps + 1 }
}

/** Moves time on by `dt` seconds. */
export function advance(w: Walker, dt: number, speed = WALK_SPEED): Walker {
  if (!isWalking(w)) return w
  const t = Math.min(1, w.t + dt * speed)
  return t >= 1 ? { ...w, t: 1, fromX: w.x, fromY: w.y } : { ...w, t }
}

/**
 * The shortest way from (x, y) to the first of `targets` that can be reached, over walkable tiles nobody stands on
 * (`taken`), as steps; null when none can be. A target that's taken itself is passed over. Of the shortest ways, one
 * that keeps on in a straight line while that still gets nearer, so nobody zigzags across a yard.
 */
export function routeTo(map: GameMap, x: number, y: number, targets: readonly (readonly [number, number])[], taken: (x: number, y: number) => boolean): Dir[] | null {
  const { w } = mapSize(map)
  const key = (a: number, b: number) => b * w + a
  for (const [tx, ty] of targets) {
    if (tx === x && ty === y) return []
    if (!free(map, tx, ty, taken)) continue
    // how far every tile is from the target, walking
    const dist = new Map<number, number>([[key(tx, ty), 0]])
    const queue: [number, number][] = [[tx, ty]]
    while (queue.length && !dist.has(key(x, y))) {
      const [cx, cy] = queue.shift()!
      const dc = dist.get(key(cx, cy))!
      for (const d of DIRS) {
        const [nx, ny] = ahead(cx, cy, d)
        if (dist.has(key(nx, ny))) continue
        if (!(nx === x && ny === y) && !free(map, nx, ny, taken)) continue
        dist.set(key(nx, ny), dc + 1)
        queue.push([nx, ny])
      }
    }
    const left = dist.get(key(x, y))
    if (left === undefined) continue
    const steps: Dir[] = []
    let cx = x, cy = y, n = left
    let last: Dir | null = null
    while (n > 0) {
      const nearer = (d: Dir) => { const [nx, ny] = ahead(cx, cy, d); return dist.get(key(nx, ny)) === n - 1 }
      const d: Dir = last && nearer(last) ? last : DIRS.find(nearer)!
      ;[cx, cy] = ahead(cx, cy, d)
      steps.push(d)
      last = d
      n--
    }
    return steps
  }
  return null
}

/**
 * Of a walk's places, those with nobody a tile off them, corners too (someone sitting down out of the way, never pressed
 * up against Loin or whoever walks with him), in their order; none: all of them, so the walk still goes somewhere.
 */
export function clearOf(targets: readonly (readonly [number, number])[], others: readonly { readonly x: number; readonly y: number }[]): readonly (readonly [number, number])[] {
  const clear = targets.filter(([x, y]) => !others.some((o) => Math.abs(o.x - x) <= 1 && Math.abs(o.y - y) <= 1))
  return clear.length ? clear : targets
}
