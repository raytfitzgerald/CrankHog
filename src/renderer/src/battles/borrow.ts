// Borrowed charges for riders new to friend bouts (core/battles/borrow.ts), kept on this device and profile: a soft
// start, so a second device starting afresh only ever gives a newcomer a little more.
import { create } from 'zustand'
import { readBorrows, withBorrowed } from '@core/battles/borrow'
import { profileKey } from '../platform/web-profiles'

const KEY = () => profileKey('crankhog.battles.borrowed')

function load(): Record<string, readonly number[]> {
  try {
    return readBorrows(JSON.parse(localStorage.getItem(KEY()) ?? 'null'))
  } catch {
    return {}
  }
}

export const borrowStore = create<{ borrows: Record<string, readonly number[]> }>(() => ({ borrows: load() }))

/** Note that a bout's round borrowed its move. */
export function noteBorrowed(boutId: string, round: number): void {
  const borrows = readBorrows(withBorrowed(borrowStore.getState().borrows, boutId, round))
  borrowStore.setState({ borrows })
  try {
    localStorage.setItem(KEY(), JSON.stringify(borrows))
  } catch {
    // a full or blocked store: the borrow still stands for this visit
  }
}

/** Whether a bout's round borrowed its move (so it's never paid for from the bank later). */
export const borrowedIn = (boutId: string, round: number): boolean => !!borrowStore.getState().borrows[boutId]?.includes(round)

/** How many moves a bout has borrowed. */
export const useBorrowed = (boutId: string | null): number => borrowStore((s) => (boutId ? (s.borrows[boutId]?.length ?? 0) : 0))
