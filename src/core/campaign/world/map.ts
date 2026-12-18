import { holds, type Flags } from './flags'
import { STEP, type Dir, type GameMap, type Npc, type TileDef } from './types'

export function mapSize(map: GameMap): { w: number; h: number } {
  return { w: map.rows[0]?.length ?? 0, h: map.rows.length }
}

export function tileAt(map: GameMap, x: number, y: number): TileDef | undefined {
  const ch = map.rows[y]?.[x]
  return ch === undefined ? undefined : map.legend[ch]
}

/** Checks a map is well formed: rows the same length, every character in the legend, warps and people on the map. */
export function mapProblems(map: GameMap): string[] {
  const out: string[] = []
  const { w, h } = mapSize(map)
  map.rows.forEach((row, y) => {
    if (row.length !== w) out.push(`${map.id}: row ${y} is ${row.length} wide, not ${w}`)
    for (const ch of row) if (!map.legend[ch]) out.push(`${map.id}: row ${y} has "${ch}", not in the legend`)
  })
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h
  for (const wp of map.warps) if (!on(wp.x, wp.y)) out.push(`${map.id}: warp at ${wp.x},${wp.y} is off the map`)
  for (const n of map.npcs) {
    if (!on(n.x, n.y)) out.push(`${map.id}: ${n.id} is off the map`)
    else if (!tileAt(map, n.x, n.y)?.walk) out.push(`${map.id}: ${n.id} stands on a wall`)
  }
  return out
}

/** The people shown on a map now. */
export function npcsShown(map: GameMap, flags: Flags): Npc[] {
  return map.npcs.filter((n) => holds(flags, n.when))
}

export function ahead(x: number, y: number, dir: Dir): [number, number] {
  const [dx, dy] = STEP[dir]
  return [x + dx, y + dy]
}
