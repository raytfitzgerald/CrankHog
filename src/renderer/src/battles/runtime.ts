// Pet battles while the app runs (pet-battles branch): when the bouts with
// friends are read. Every few seconds while a page shows them, faster still
// while the rider is on the bike in one; otherwise after each cloud sync, and
// once a minute for a rider with a pet of their own while the app is on screen
// or a ride records, so a friend's challenge is seen while it still stands (a
// live one lasts 15 minutes). A new one says so in a note. Signed in only, and
// never in the iPhone app, which leaves PokéHog out.
import type { BoutRow } from '@core/battles/match'
import { afterEachSync, cloudStore } from '../cloud/runtime'
import { communityStore } from '../community/runtime'
import { isNative } from '../platform/native'
import { pushToast, rideStore } from '../stores/ride'
import { windowShown } from '../stores/window-shown'
import { pollMs, refreshBouts } from './bouts'
import { boutsStore, type BoutNews } from './bouts-store'
import { liveBoutStore } from './live-bout-store'
import { readPenNow } from './pen'
import { countSyncedRides } from './synced-rides'

const TICK_MS = 500
const LIVE_POLL_MS = 1_500
const IDLE_POLL_MS = 60_000
/** After the cloud refuses (no network, or a database from before pet bouts), wait this long before asking again by itself. */
const BACK_OFF_MS = 5 * 60_000

/** How long until the next read, or null for not by itself. */
export function readEvery(s: { onBike: boolean; watching: boolean; rows: readonly BoutRow[]; around: boolean; failed: boolean }): number | null {
  if (s.onBike) return LIVE_POLL_MS
  if (s.watching) return pollMs(s.rows)
  if (!s.around) return null
  if (s.failed) return BACK_OFF_MS
  // a quick or bike challenge waiting: when it's taken a clock starts, so it's read as often as on the bouts page
  const asked = pollMs(s.rows.filter((r) => r.status === 'asked'))
  return asked < 15_000 ? asked : IDLE_POLL_MS
}

/** The challenges in `rows` that weren't in what was read before (null: nothing was), so each is said once. */
export function newAsks(before: readonly BoutRow[] | null, rows: readonly BoutRow[], me: string, now: number): BoutRow[] {
  if (!before) return []
  const had = new Set(before.map((r) => r.id))
  return rows.filter((r) => r.status === 'asked' && r.b === me && r.dueAt > now && !had.has(r.id))
}

/**
 * What changed between two reads that the rider must hear of now (the players' test, December 2026: a challenge taken
 * started a 60-second clock with only the menu's number to say so): a challenge to them, theirs taken or turned down,
 * and a bout lost or won on time while they were elsewhere. Nothing on the first read, so opening the app says none of it.
 */
export function boutNews(before: readonly BoutRow[] | null, rows: readonly BoutRow[], me: string, now: number): BoutNews[] {
  if (!before) return []
  const was = new Map(before.map((r) => [r.id, r]))
  const out: BoutNews[] = []
  for (const r of rows) {
    const w = was.get(r.id)
    const side = r.a === me ? 'a' : 'b'
    if (!w) {
      if (r.status === 'asked' && r.b === me && r.dueAt > now) out.push({ id: r.id, kind: 'asked' })
      continue
    }
    if (w.status === 'asked' && r.a === me && r.status === 'on') out.push({ id: r.id, kind: 'taken' })
    else if (w.status === 'asked' && r.a === me && r.status === 'declined') out.push({ id: r.id, kind: 'declined' })
    else if (w.status === 'on' && r.status === 'over' && r.ended === 'timeout') out.push({ id: r.id, kind: r.winner === side ? 'wonOnTime' : 'lostOnTime' })
  }
  return out
}

/** A bout's news in words, with the friend's name. */
export function newsWords(n: BoutNews, r: BoutRow | undefined, name: string): { title: string; body: string } {
  const quick = !!r && r.turnS <= 60
  switch (n.kind) {
    case 'asked':
      return r ? askWords(r, name) : { title: `${name} wants a Hoggeymon bout`, body: 'Answer it under PokéHog, Multiplayer.' }
    case 'taken':
      return {
        title: `${name} took your challenge`,
        body: r?.turnS === 210 ? 'Get on the bike: the bout is on.' : quick ? 'The bout is on, a minute a turn: a turn missed loses it.' : 'The bout is on.',
      }
    case 'declined':
      return { title: `${name} turned your challenge down`, body: 'Nothing is lost.' }
    case 'lostOnTime':
      return { title: `You lost on time to ${name}`, body: 'A turn ran out before you picked.' }
    case 'wonOnTime':
      return { title: `You won on time against ${name}`, body: 'Their turn ran out before they picked.' }
  }
}

export function askWords(r: BoutRow, name: string): { title: string; body: string } {
  return { title: `${name} wants a Hoggeymon bout`, body: r.turnS === 210 ? 'On the bike, both at once. It stands for 15 minutes.' : r.turnS <= 60 ? 'A minute a turn. It stands for 15 minutes.' : 'Answer it under PokéHog, Multiplayer.' }
}

export function startPetBattles(): void {
  if (isNative()) return
  let last = 0
  let hasPet = false
  const lookForPet = () => void readPenNow().then((p) => (hasPet = p.pets.length > 0))
  lookForPet()
  afterEachSync(async () => {
    lookForPet()
    // rides synced from Garmin Connect and intervals.icu earn the team XP too
    await countSyncedRides()
    await refreshBouts()
  })
  // in the town (watching) the news goes on its banner there, never a note that could cover the game; anywhere else a note
  boutsStore.subscribe((s, prev) => {
    if (s.rows === prev.rows || !s.rows) return
    const { profile, friends } = communityStore.getState()
    if (!profile) return
    const news = boutNews(prev.rows, s.rows, profile.userId, Date.now())
    if (!news.length) return
    if (s.watching > 0) {
      boutsStore.setState((x) => ({ news: [...x.news, ...news].slice(-8) }))
      return
    }
    for (const n of news) {
      const r = s.rows.find((x) => x.id === n.id)
      const them = r ? (r.a === profile.userId ? r.b : r.a) : ''
      pushToast({ tone: 'info', ...newsWords(n, r, friends.find((f) => f.userId === them)?.name ?? 'A friend') })
    }
  })
  cloudStore.subscribe((s, prev) => {
    if (prev.status.signedIn && !s.status.signedIn) boutsStore.setState({ rows: null, error: null })
  })
  setInterval(() => {
    if (!cloudStore.getState().status.signedIn) return
    const s = boutsStore.getState()
    const every = readEvery({
      onBike: liveBoutStore.getState().boutId !== null,
      watching: s.watching > 0,
      rows: s.rows ?? [],
      around: hasPet && (rideStore.getState().active || windowShown()),
      failed: s.error !== null,
    })
    if (every === null || Date.now() - last < every) return
    last = Date.now()
    void refreshBouts()
  }, TICK_MS)
}
