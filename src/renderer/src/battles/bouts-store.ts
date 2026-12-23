// Pet bouts with friends as last read (battles/bouts.ts reads them), kept apart
// from the reading so Community's badges can count them.
import { createStore, useStore } from 'zustand'
import { boutView, type BoutRow } from '@core/battles/match'

/** The bouts waiting on me: a friend's challenge to answer, or my turn to take. */
export const waitingOnMe = (rows: readonly BoutRow[], me: string, now: number): BoutRow[] =>
  rows.filter((r) => {
    const next = boutView(r, me)?.next
    return (next === 'answer' || next === 'go') && r.dueAt > now
  })

export interface BoutsState {
  /** Null until first read. */
  readonly rows: readonly BoutRow[] | null
  /** The cloud's words while it refuses. */
  readonly error: string | null
  /** Pages showing the list now: it's read every few seconds for them (battles/runtime.ts). */
  readonly watching: number
}

export const boutsStore = createStore<BoutsState>(() => ({ rows: null, error: null, watching: 0 }))
export const useBoutsState = <T,>(pick: (s: BoutsState) => T): T => useStore(boutsStore, pick)
