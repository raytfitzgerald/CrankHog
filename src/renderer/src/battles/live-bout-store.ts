// The live bout the rider is on the bike in, as its page and the rest of the app
// read it; battles/live-bout.ts runs it.
import { createStore, useStore } from 'zustand'
import type { Turn } from '@core/battles/match'

export type Holds = 'trainer' | 'me' | 'ride'

export interface LiveRider {
  readonly ftp: number | null
  readonly maxHr: number | null
  /** A real FTP, not the app's stand-in. */
  readonly real: boolean
}

export interface LiveRound {
  readonly round: number
  /** When it opened for the rider, ms: `s` counts from here. */
  readonly openedAt: number
  readonly turn: Turn | null
  /** Seconds into the round the move was picked. */
  readonly pickedAt: number | null
  /** The turn as it goes: `sending` until the database has it. */
  readonly sent: 'no' | 'sending' | 'in'
  /** A safety line made this round a rest. */
  readonly eased: boolean
}

export interface LiveBoutState {
  /** The bout the rider is on the bike in, or null. */
  readonly boutId: string | null
  readonly holds: Holds
  readonly rider: LiveRider | null
  readonly round: LiveRound | null
  readonly now: number
  /** Why the rider is no longer on the bike in it, for its page. */
  readonly left: string | null
  /** Each side's effort this round as a share of what's asked, %: the rider's own and the other's, null when unheard. */
  readonly efforts: { readonly me: number | null; readonly them: number | null }
}

export const NOT_ON: LiveBoutState = { boutId: null, holds: 'trainer', rider: null, round: null, now: 0, left: null, efforts: { me: null, them: null } }
export const liveBoutStore = createStore<LiveBoutState>(() => NOT_ON)
export const useLiveBout = <T,>(pick: (s: LiveBoutState) => T): T => useStore(liveBoutStore, pick)
/** Whether the rider is fighting on the bike now: friends' dares wait. */
export const onTheBike = (): boolean => liveBoutStore.getState().boutId !== null
