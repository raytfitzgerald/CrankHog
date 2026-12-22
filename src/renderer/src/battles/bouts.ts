// Pet bouts with friends while the app runs (pet-battles branch): the calls
// over the community channel (src/cloud/pet-bouts.ts does the work), and the
// bouts list, read again every few seconds while a page shows it, faster while
// a Quick bout (a minute a turn) is on. Each bout is replayed from its turns
// on this device (core/battles/match.ts); when the replay has a winner this
// device tells the database, and a turn past its clock is settled.
import { useCallback, useEffect, useRef, useState } from 'react'
import type { SideId } from '@core/battles/bout'
import type { PetBoardRow } from '@core/battles/board'
import { HALL_BEAT_MS, HALL_READ_MS, type HallFriend } from '@core/battles/hub/hall'
import { boutView, TURN_CLOCKS, type BoutRow, type TeamPick, type Turn, type TurnClock } from '@core/battles/match'
import { call } from '../hogbucks/client'
import { tireAfterBouts } from './pen'

export const petBouts = {
  ask: (friend: string, team: readonly TeamPick[], clock: TurnClock, ranked = false) => call<string>({ op: 'petBoutAsk', friend, team: [...team], ranked, clock }),
  answer: (id: string, team: readonly TeamPick[] | null) => call<void>({ op: 'petBoutAnswer', id, team: team ? [...team] : null }),
  turn: (id: string, round: number, turn: Turn) => call<void>({ op: 'petBoutTurn', id, round, turn }),
  result: (id: string, winner: SideId) => call<string>({ op: 'petBoutResult', id, winner }),
  timeout: (id: string) => call<string>({ op: 'petBoutTimeout', id }),
  mine: () => call<BoutRow[]>({ op: 'petBoutsMine' }),
  board: () => call<PetBoardRow[]>({ op: 'petBoard' }),
  hallHere: (on: boolean) => call<void>({ op: 'petHallHere', on }),
  hallNow: () => call<HallFriend[]>({ op: 'petHallNow' }),
  saveCard: (c: { badges: number; caught: number; kinds: number }) => call<void>({ op: 'petCardSave', ...c }),
}

/** How often to read the list again: every 3 s while a Quick bout is on, else every 15 s. */
export const pollMs = (rows: readonly BoutRow[]): number => (rows.some((r) => r.status === 'on' && r.turnS <= TURN_CLOCKS.quick) ? 3_000 : 15_000)

/** What to tell the database about a bout now: a winner this device's replay found, a clock that ran out, or nothing. */
export function settleDue(row: BoutRow, me: string, now: number): { k: 'result'; winner: SideId } | { k: 'timeout' } | null {
  if ((row.status === 'on' || row.status === 'asked') && row.dueAt > 0 && row.dueAt < now) return { k: 'timeout' }
  const view = boutView(row, me)
  if (view?.next === 'report' && view.bout?.winner) return { k: 'result', winner: view.bout.winner }
  return null
}

/** My bouts, read while mounted. Null until first read; an error's words while the cloud refuses. */
export function useBouts(me: string | null): { rows: BoutRow[] | null; error: string | null; refresh: () => Promise<void> } {
  const [rows, setRows] = useState<BoutRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const latest = useRef<readonly BoutRow[]>([])
  const refresh = useCallback(async () => {
    if (!me) return
    try {
      let got = await petBouts.mine()
      let settled = false
      for (const row of got) {
        const due = settleDue(row, me, Date.now())
        if (!due) continue
        settled = true
        await (due.k === 'result' ? petBouts.result(row.id, due.winner) : petBouts.timeout(row.id)).catch(() => undefined)
      }
      if (settled) got = await petBouts.mine()
      latest.current = got
      await tireAfterBouts(got, me)
      setRows(got)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [me])
  useEffect(() => {
    if (!me) return
    let live = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const tick = async () => {
      await refresh()
      if (live) timer = setTimeout(() => void tick(), pollMs(latest.current))
    }
    void tick()
    return () => {
      live = false
      if (timer) clearTimeout(timer)
    }
  }, [me, refresh])
  return { rows, error, refresh }
}

/**
 * Being in the live hall: says so every HALL_BEAT_MS while `inHall` (and that you've gone as you leave), and reads
 * which friends are here every HALL_READ_MS. Nothing while signed out.
 */
export function useHall(inHall: boolean, signedIn: boolean): HallFriend[] {
  const [here, setHere] = useState<HallFriend[]>([])
  useEffect(() => {
    if (!inHall || !signedIn) return
    let stop = false
    let lastBeat = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    const tick = async () => {
      if (Date.now() - lastBeat >= HALL_BEAT_MS) {
        lastBeat = Date.now()
        await petBouts.hallHere(true).catch(() => undefined)
      }
      const now = await petBouts.hallNow().catch(() => null)
      if (stop) return
      if (now) setHere(now)
      timer = setTimeout(() => void tick(), HALL_READ_MS)
    }
    void tick()
    return () => {
      stop = true
      clearTimeout(timer)
      void petBouts.hallHere(false).catch(() => undefined)
    }
  }, [inHall, signedIn])
  return inHall && signedIn ? here : []
}
