// Small helpers the training screen and the full-screen ride share.
import type { Training } from '@core/battles/track-live'
import { movesOf, type Member } from '../../../battles/team'

/** The first of the team who knows a move, for its picture. */
export const knowerOf = (team: readonly Member[], moveId: string): Member | undefined => team.find((m) => movesOf(m).includes(moveId))

/** The move after the step ridden now, for the picture while warming up or spinning easy. */
export function nextMove(t: Training): string | null {
  for (let i = (t.at ?? -1) + 1; i < t.steps.length; i++) {
    const s = t.steps[i]!
    if (s.kind === 'move') return s.moveId
  }
  return null
}

/** A move part's cadence rule in words: "75 rpm or less", "105 rpm or more", "95–100 rpm". */
export function rpmWords(p: { rpmMin?: number; rpmMax?: number }): string {
  if (p.rpmMin !== undefined && p.rpmMax !== undefined) return `${p.rpmMin}–${p.rpmMax} rpm`
  return p.rpmMax !== undefined ? `${p.rpmMax} rpm or less` : `${p.rpmMin} rpm or more`
}

/** Everyone on the team who knows a move: a move two of them share trains both. */
export const knowersOf = (team: readonly Member[], moveId: string): Member[] => team.filter((m) => movesOf(m).includes(moveId))
