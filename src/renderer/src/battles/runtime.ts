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
import { boutsStore } from './bouts-store'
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
  return s.failed ? BACK_OFF_MS : IDLE_POLL_MS
}

/** The challenges in `rows` that weren't in what was read before (null: nothing was), so each is said once. */
export function newAsks(before: readonly BoutRow[] | null, rows: readonly BoutRow[], me: string, now: number): BoutRow[] {
  if (!before) return []
  const had = new Set(before.map((r) => r.id))
  return rows.filter((r) => r.status === 'asked' && r.b === me && r.dueAt > now && !had.has(r.id))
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
  boutsStore.subscribe((s, prev) => {
    if (s.rows === prev.rows || !s.rows) return
    const { profile, friends } = communityStore.getState()
    if (!profile || s.watching > 0) return
    for (const r of newAsks(prev.rows, s.rows, profile.userId, Date.now())) pushToast({ tone: 'info', ...askWords(r, friends.find((f) => f.userId === r.a)?.name ?? 'A friend') })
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
