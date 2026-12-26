// The hiding places painted into each outdoor map (habitats.ts MAP_HABITATS): reeds at the water's edge, mud,
// cave mouths under the cliffs, dunes, rubble, snowdrifts, bracken under the trees and vegetable patches by the
// houses. Only ground anyone can walk on already is painted over, and never by a door, a person or a thing, so no
// way through a map opens or closes.

import type { Habitat } from '../habitats'
import type { Draft } from './kit'

/** Each habitat's tile letter in OUTSIDE (kit.ts). */
export const HIDE_LETTER: Readonly<Record<Exclude<Habitat, 'grass'>, string>> = {
  water: 'q',
  mud: 'm',
  cave: 'v',
  sand: 'u',
  rock: 'n',
  snow: 'y',
  wood: 'j',
  town: 'V',
}

/** Ground that can take a hiding place. */
const GROUND = new Set(['g', '_', 'z', 'I'])
/** Reeds and mud never grow out of ice (the Frostfall's lake). */
const NOT_ON_ICE = new Set(['g', '_', 'z'])

/** What each prefers to lie beside (letters within a tile), and how big a patch is. */
const NEAR: Readonly<Record<Exclude<Habitat, 'grass'>, { by: string; size: number }>> = {
  water: { by: 'w', size: 12 },
  mud: { by: 'w', size: 12 },
  cave: { by: 'CZk', size: 9 },
  sand: { by: '_', size: 14 },
  rock: { by: 'kZCz', size: 12 },
  snow: { by: 'zZ', size: 16 },
  wood: { by: 'tPOh', size: 14 },
  town: { by: 'HWRd', size: 6 },
}

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/** Paints a patch of each habitat onto the map (the long grass is already there). */
export function paintHiding(d: Draft, habitats: readonly Habitat[]): void {
  const keep = new Set<string>()
  const guard = (x: number, y: number, r: number) => {
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) keep.add(`${x + i},${y + j}`)
  }
  for (const o of d.doors) guard(o.x, o.y, 2)
  for (const o of d.people) guard(o.x, o.y, 1 + (o.wander ?? 0))
  for (const o of d.things) guard(o.x, o.y, 1)
  for (const h of habitats) {
    if (h === 'grass') continue
    const rows = d.p.rows()
    const at = (x: number, y: number) => rows[y]?.[x] ?? ''
    const ground = h === 'water' || h === 'mud' ? NOT_ON_ICE : GROUND
    const free = (x: number, y: number) => ground.has(at(x, y)) && !keep.has(`${x},${y}`) && x > 0 && y > 0 && x < d.w - 1 && y < d.h - 1
    const { by, size } = NEAR[h]
    const near = (x: number, y: number) => {
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if ((i || j) && by.includes(at(x + i, y + j))) return true
      return false
    }
    const all: [number, number][] = []
    for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) if (free(x, y)) all.push([x, y])
    const best = all.filter(([x, y]) => near(x, y))
    const from = best.length ? best : all
    if (!from.length) continue
    const seed = from[hash(`${d.id}:${h}`) % from.length]!
    // grow a patch out from the seed over free ground, the preferred tiles first
    const done = new Set<string>()
    const queue: [number, number][] = [seed]
    let painted = 0
    while (queue.length && painted < size) {
      queue.sort((a, b) => Number(near(b[0], b[1])) - Number(near(a[0], a[1])))
      const [x, y] = queue.shift()!
      const k = `${x},${y}`
      if (done.has(k) || !free(x, y)) continue
      done.add(k)
      d.p.set(x, y, HIDE_LETTER[h])
      keep.add(k)
      painted++
      for (const [i, j] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const)
        if (!done.has(`${x + i},${y + j}`)) queue.push([x + i, y + j])
    }
  }
}
