import { DIRS, type Dir } from './types'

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
  return typeof s.resume === 'string' ? { ...out, resume: s.resume } : out
}
