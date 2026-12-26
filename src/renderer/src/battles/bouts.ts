// Pet bouts with friends while the app runs (pet-battles branch): the calls
// over the community channel (src/cloud/pet-bouts.ts does the work), and the
// bouts list, one for the whole app (battles/runtime.ts says when it's read). Each bout is replayed from its turns
// on this device (core/battles/match.ts); when the replay has a winner this
// device tells the database, and a turn past its clock is settled.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { SideId } from '@core/battles/bout'
import type { PetBoardRow } from '@core/battles/board'
import { HALL_BEAT_MS, HALL_READ_MS, type HallFriend } from '@core/battles/hub/hall'
import { ROAM_BEAT_MS, ROAM_READ_MS, ROAM_SEND_MS, sharedHere, type RoamFriend } from '@core/battles/hub/roam'
import type { HubSpot } from '../features/battles/town/hub-game'
import { boutView, isLiveBout, oldRulesBout, TURN_CLOCKS, type BoutRow, type TeamPick, type Turn, type TurnClock } from '@core/battles/match'
import { cloudStore } from '../cloud/runtime'
import { communityStore } from '../community/runtime'
import { call } from '../hogbucks/client'
import { payForTurn } from './bank'
import { borrowedIn, noteBorrowed } from './borrow'
import { boutsStore, useBoutsState } from './bouts-store'
import { tireAfterBouts } from './pen'
import { errorWords } from '../features/battles/bout-rows'
import type { Belt, Cheer, Rival, WatchableBout } from '@core/battles/together'

export const petBouts = {
  ask: (friend: string, team: readonly TeamPick[], clock: TurnClock, ranked = false, opts: { size?: 1 | 3; even?: boolean } = {}) =>
    call<string>({ op: 'petBoutAsk', friend, team: [...team], ranked, clock, ...(opts.size === 1 ? { size: 1 as const } : {}), ...(opts.even ? { even: true } : {}) }),
  here: (id: string) => call<boolean>({ op: 'petBoutHere', id }),
  rivals: () => call<Rival[]>({ op: 'petRivals' }),
  effort: (id: string, round: number, pct: number) => call<void>({ op: 'petBoutEffort', id, round, pct: Math.max(0, Math.min(250, pct)) }),
  efforts: (id: string) => call<{ a: number | null; b: number | null }>({ op: 'petBoutEfforts', id }),
  toWatch: () => call<WatchableBout[]>({ op: 'petBoutsToWatch' }),
  watch: (id: string) => call<BoutRow | null>({ op: 'petBoutWatch', id }),
  cheer: (id: string, sticker: string) => call<void>({ op: 'petBoutCheer', id, sticker }),
  cheers: (id: string, after: number) => call<Cheer[]>({ op: 'petBoutCheers', id, after }),
  belt: () => call<Belt | null>({ op: 'petBelt' }),
  questReward: (quest: string) => call<{ hogbucks: number; balls: number } | null>({ op: 'petQuestReward', quest }),
  answer: (id: string, team: readonly TeamPick[] | null, rules?: number) => call<void>({ op: 'petBoutAnswer', id, team: team ? [...team] : null, rules }),
  turn: (id: string, round: number, turn: Turn) => call<void>({ op: 'petBoutTurn', id, round, turn }),
  result: (id: string, winner: SideId) => call<string>({ op: 'petBoutResult', id, winner }),
  timeout: (id: string) => call<string>({ op: 'petBoutTimeout', id }),
  cancel: (id: string) => call<void>({ op: 'petBoutCancel', id }),
  resign: (id: string) => call<void>({ op: 'petBoutResign', id }),
  retire: (id: string) => call<void>({ op: 'petBoutRetire', id }),
  mine: () => call<BoutRow[]>({ op: 'petBoutsMine' }),
  board: () => call<PetBoardRow[]>({ op: 'petBoard' }),
  hallHere: (on: boolean) => call<void>({ op: 'petHallHere', on }),
  hallNow: () => call<HallFriend[]>({ op: 'petHallNow' }),
  worldHere: (place: HubSpot | null) => call<void>({ op: 'petWorldHere', place }),
  worldNow: (map: string) => call<RoamFriend[]>({ op: 'petWorldNow', map }),
  saveCard: (c: { badges: number; caught: number; kinds: number }) => call<void>({ op: 'petCardSave', ...c }),
}

/** How often to read the list again while a page shows it: every 3 s while a Quick or live bout is on or asked, else every 15 s. */
export const pollMs = (rows: readonly BoutRow[]): number =>
  rows.some((r) => (r.status === 'on' || r.status === 'asked') && r.turnS <= TURN_CLOCKS.live) ? 3_000 : 15_000

/** What to tell the database about a bout now: a winner this device's replay found, a clock that ran out, or nothing. */
export function settleDue(row: BoutRow, me: string, now: number): { k: 'result'; winner: SideId } | { k: 'timeout' } | null {
  if ((row.status === 'on' || row.status === 'asked') && row.dueAt > 0 && row.dueAt < now) return { k: 'timeout' }
  const view = boutView(row, me)
  if (view?.next === 'report' && view.bout?.winner) return { k: 'result', winner: view.bout.winner }
  return null
}

let running: { me: string; done: Promise<void> } | null = null
let again: Promise<void> | null = null

async function readBouts(me: string): Promise<void> {
  try {
    let got = await petBouts.mine()
    let settled = false
    for (const row of got) {
      if (oldRulesBout(row)) {
        settled = true
        await petBouts.retire(row.id).catch(() => undefined)
        continue
      }
      const due = settleDue(row, me, Date.now())
      if (!due) continue
      settled = true
      await (due.k === 'result' ? petBouts.result(row.id, due.winner) : petBouts.timeout(row.id)).catch(() => undefined)
    }
    if (settled) got = await petBouts.mine()
    // a turn that's in is paid for here, so one whose answer was lost on the way costs its charge too
    for (const r of got)
      if (r.status === 'on' && !isLiveBout(r) && r.mine?.kind === 'move' && !borrowedIn(r.id, r.round)) await payForTurn(r.mine.moveId, `${r.id}:${r.round}`).catch(() => undefined)
    await tireAfterBouts(got, me)
    if (communityStore.getState().profile?.userId !== me) return
    boutsStore.setState({ rows: got, error: null })
  } catch (e) {
    boutsStore.setState({ error: errorWords(e) })
  }
}

/** Reads the bouts again, settling whatever is due. One at a time: asked for during a read, it reads once more after. */
export function refreshBouts(): Promise<void> {
  const me = communityStore.getState().profile?.userId
  if (!me || !cloudStore.getState().status.signedIn) return Promise.resolve()
  if (running && running.me === me) {
    again ??= running.done.then(() => {
      again = null
      return refreshBouts()
    })
    return again
  }
  const mine = { me, done: Promise.resolve() }
  running = mine
  mine.done = readBouts(me).finally(() => {
    if (running === mine) running = null
  })
  return mine.done
}

/** Take a turn off the bike, and pay for its move once it's in; a borrowed move (core/battles/borrow.ts) is noted instead. */
export async function takeTurn(row: BoutRow, turn: Turn, borrow = false): Promise<void> {
  // noted first, so a refresh landing between the two never pays for it from the bank
  if (borrow && turn.kind === 'move') noteBorrowed(row.id, row.round)
  await petBouts.turn(row.id, row.round, turn)
  if (turn.kind === 'move' && !borrow) await payForTurn(turn.moveId, `${row.id}:${row.round}`)
}

/** My bouts, read every few seconds while mounted. */
export function useBouts(me: string | null): { rows: readonly BoutRow[] | null; error: string | null; refresh: () => Promise<void> } {
  const rows = useBoutsState((s) => s.rows)
  const error = useBoutsState((s) => s.error)
  useEffect(() => {
    if (!me) return
    boutsStore.setState((s) => ({ watching: s.watching + 1 }))
    void refreshBouts()
    return () => boutsStore.setState((s) => ({ watching: s.watching - 1 }))
  }, [me])
  return { rows: me ? rows : null, error: me ? error : null, refresh: refreshBouts }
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

/**
 * Being out in the town: says where the rider stands (`where`, read each time) as they move, at most every
 * ROAM_SEND_MS, and every ROAM_BEAT_MS standing still, and that they've gone as the town closes; reads who else is
 * on the same map every ROAM_READ_MS. Nothing while signed out or `on` is false.
 */
export function useRoam(on: boolean, where: () => HubSpot | null): RoamFriend[] {
  const [out, setOut] = useState<RoamFriend[]>([])
  const whereRef = useRef(where)
  useLayoutEffect(() => {
    whereRef.current = where
  })
  useEffect(() => {
    if (!on) return
    let stop = false
    let sent = ''
    let sentAt = 0
    let readAt = 0
    let busy = false
    const tick = async () => {
      // a window out of sight says nothing, and drops out of friends' towns after 20 s
      if (busy || stop || document.hidden) return
      busy = true
      const now = Date.now()
      // outdoors nobody's seen and nothing is sent: walking out of a building drops you from it at once
      const was = whereRef.current()
      const at = was && sharedHere(was.map) ? was : null
      if (!at && sent) {
        sent = ''
        setOut([])
        await petBouts.worldHere(null).catch(() => undefined)
      }
      const key = at ? `${at.map}:${at.x}:${at.y}:${at.dir}` : ''
      if (at && ((key !== sent && now - sentAt >= ROAM_SEND_MS) || now - sentAt >= ROAM_BEAT_MS)) {
        sent = key
        sentAt = now
        await petBouts.worldHere(at).catch(() => undefined)
      }
      if (at && now - readAt >= ROAM_READ_MS) {
        readAt = now
        const got = await petBouts.worldNow(at.map).catch(() => null)
        if (!stop && got) setOut(got)
      }
      busy = false
    }
    const timer = setInterval(() => void tick(), 200)
    void tick()
    return () => {
      stop = true
      clearInterval(timer)
      void petBouts.worldHere(null).catch(() => undefined)
    }
  }, [on])
  return on ? out : []
}
