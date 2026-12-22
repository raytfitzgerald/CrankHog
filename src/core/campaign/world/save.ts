import { DIRS, type Dir } from '../../world/types'

/** What a save keeps: where Loin is, the chapter, and every story flag. Versioned so older saves still load. */
export interface SaveGame {
  readonly v: 1
  readonly chapter: number
  readonly map: string
  readonly x: number
  readonly y: number
  readonly dir: Dir
  readonly flags: readonly string[]
  /** When it was saved, ms. */
  readonly at: number
  /**
   * A scene to play on loading: a story ride or fight was finished and saved at once, before the scene after it.
   * Rides and fights are always the last step of their scripts, so the scene after one is all that's left.
   */
  readonly resume?: string
  /**
   * Who was on the map when a ride or fight saved mid-scene, so the scene after it plays with the people it's about
   * (the flags the ride set would hide them before their scene is over). Only with `resume`.
   */
  readonly cast?: readonly CastSpot[]
  /**
   * The tile Loin stepped from onto the scene's tile, so a scene that sends him back (a way out that isn't one yet)
   * still can after a reload. Only with `resume`.
   */
  readonly from?: { readonly x: number; readonly y: number }
}

/** Someone on the map, where they stood. */
export interface CastSpot {
  readonly id: string
  readonly x: number
  readonly y: number
  readonly dir: Dir
}

/** Reads a save from storage, or null when it isn't one. */
export function readSave(raw: unknown): SaveGame | null {
  if (!raw || typeof raw !== 'object') return null
  const s = raw as Record<string, unknown>
  if (s.v !== 1) return null
  const int = (v: unknown) => typeof v === 'number' && Number.isInteger(v)
  if (!int(s.chapter) || !int(s.x) || !int(s.y) || !int(s.at)) return null
  if (typeof s.map !== 'string' || !DIRS.includes(s.dir as Dir)) return null
  if (!Array.isArray(s.flags) || !s.flags.every((f) => typeof f === 'string')) return null
  const out: SaveGame = { v: 1, chapter: s.chapter as number, map: s.map, x: s.x as number, y: s.y as number, dir: s.dir as Dir, flags: s.flags as string[], at: s.at as number }
  if (typeof s.resume !== 'string') return out
  const cast = Array.isArray(s.cast) ? s.cast.filter((c): c is CastSpot => !!c && typeof c === 'object' && typeof c.id === 'string' && int(c.x) && int(c.y) && DIRS.includes(c.dir)) : null
  const f = s.from as Record<string, unknown> | undefined
  const from = f && typeof f === 'object' && int(f.x) && int(f.y) ? { x: f.x as number, y: f.y as number } : null
  return { ...out, resume: s.resume, ...(cast ? { cast } : {}), ...(from ? { from } : {}) }
}

/**
 * Where a scene that sends Loin back puts him: the tile he stepped from when it's beside him, else the tile behind him
 * (he walked onto the scene's tile facing the way he went, and a save from before `from` was kept says only that).
 */
export function backTile(at: { x: number; y: number; dir: Dir }, from: { x: number; y: number } | null | undefined): { x: number; y: number } {
  if (from && Math.abs(from.x - at.x) + Math.abs(from.y - at.y) === 1) return { x: from.x, y: from.y }
  const [dx, dy] = at.dir === 'left' ? [1, 0] : at.dir === 'right' ? [-1, 0] : at.dir === 'up' ? [0, 1] : [0, -1]
  return { x: at.x + dx, y: at.y + dy }
}
