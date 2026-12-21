// Leaderboards among friends (step 4c): the rider and their friends, by rating
// from ranked bouts, by wins, by badges and by pets caught (the database's
// pet_board, supabase/migrations/*_pet_board.sql), and the card each rider's
// app puts up about their pen (pet_card_save).

import { GYMS } from './gyms'
import type { Pen } from './catching'

export interface PetBoardRow {
  readonly userId: string
  readonly rating: number
  /** Ranked bouts played. */
  readonly ranked: number
  readonly wins: number
  readonly losses: number
  /** The pet they bring most, by kind. */
  readonly topPet: string | null
  readonly badges: number
  readonly caught: number
  readonly kinds: number
}

export type BoardBy = 'rating' | 'wins' | 'badges' | 'caught'
export const BOARDS: readonly { by: BoardBy; label: string }[] = [
  { by: 'rating', label: 'Rating' },
  { by: 'wins', label: 'Wins' },
  { by: 'badges', label: 'Badges' },
  { by: 'caught', label: 'Caught' },
]

const int = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : 0)

/** The database's rows read back: a row it can't read is left out. */
export function readBoardRows(value: unknown): PetBoardRow[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((r: unknown) => {
    const x = r as Record<string, unknown>
    if (!x || typeof x.user_id !== 'string') return []
    return [{
      userId: x.user_id,
      rating: int(x.rating) || 1200,
      ranked: int(x.ranked),
      wins: int(x.wins),
      losses: int(x.losses),
      topPet: typeof x.top_pet === 'string' ? x.top_pet : null,
      badges: Math.min(GYMS.length, int(x.badges)),
      caught: int(x.caught),
      kinds: int(x.kinds),
    }]
  })
}

/** A board, best first; ties go to fewer losses, then more played. */
export function sortBoard(rows: readonly PetBoardRow[], by: BoardBy): PetBoardRow[] {
  const key = (r: PetBoardRow): number => (by === 'rating' ? (r.ranked ? r.rating : -Infinity) : by === 'wins' ? r.wins : by === 'badges' ? r.badges : r.caught)
  return [...rows].sort((a, b) => key(b) - key(a) || a.losses - b.losses || b.wins + b.losses - (a.wins + a.losses) || a.userId.localeCompare(b.userId))
}

/** What the rider's card says about their pen and gyms. */
export function cardOf(pen: Pen, badges: number): { badges: number; caught: number; kinds: number } {
  const caught = pen.pets.filter((p) => p.uid !== 'starter')
  return { badges: Math.min(GYMS.length, badges), caught: caught.length, kinds: new Set(caught.map((p) => p.kind)).size }
}
