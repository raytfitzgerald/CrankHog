import { ahead, mapSize, tileAt } from './map'
import { type Dir, type GameMap } from './types'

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
