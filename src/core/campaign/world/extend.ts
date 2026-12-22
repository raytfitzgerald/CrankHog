// A later chapter adds to an earlier chapter's maps without touching its file: more people and things, talk rules
// that go before the old ones, triggers that are checked first, and conditions that hide someone from then on.

import { type Decor, type GameMap, type Npc, type TalkRule, type Thing, type Trigger, type Warp } from '../../world/types'

export interface MapAdds {
  readonly npcs?: readonly Npc[]
  /** Rules put before a thing's own on the same tile; a thing on a new tile is added. */
  readonly things?: readonly Thing[]
  readonly triggers?: readonly Trigger[]
  readonly warps?: readonly Warp[]
  readonly decor?: readonly Decor[]
  /** More talk rules for someone already on the map, before theirs, by id. */
  readonly talk?: Readonly<Record<string, readonly TalkRule[]>>
  /** More conditions for someone already on the map to be shown, by id. */
  readonly hide?: Readonly<Record<string, readonly string[]>>
}

export function extendMap(map: GameMap, adds: MapAdds): GameMap {
  const npcs = map.npcs.map((n) => {
    const more = adds.talk?.[n.id]
    const when = adds.hide?.[n.id]
    if (!more && !when) return n
    return { ...n, talk: [...(more ?? []), ...n.talk], when: when ? [...(n.when ?? []), ...when] : n.when }
  })
  const things = [...(map.things ?? [])]
  for (const t of adds.things ?? []) {
    const i = things.findIndex((o) => o.x === t.x && o.y === t.y)
    const old = things[i]
    if (old) things[i] = { ...old, talk: [...t.talk, ...old.talk] }
    else things.push(t)
  }
  return {
    ...map,
    npcs: [...npcs, ...(adds.npcs ?? [])],
    things,
    triggers: [...(adds.triggers ?? []), ...(map.triggers ?? [])],
    warps: [...(adds.warps ?? []), ...map.warps],
    decor: [...(map.decor ?? []), ...(adds.decor ?? [])],
  }
}

/** Every map's adds from every later chapter, applied in order. */
export function extendAll(maps: Readonly<Record<string, GameMap>>, adds: readonly Readonly<Record<string, MapAdds>>[]): Record<string, GameMap> {
  const out: Record<string, GameMap> = { ...maps }
  for (const set of adds) for (const [id, a] of Object.entries(set)) {
    const m = out[id]
    if (m) out[id] = extendMap(m, a)
  }
  return out
}
