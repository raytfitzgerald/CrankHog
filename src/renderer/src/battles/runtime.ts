// Pet battles while the app runs (pet-battles branch): when the bouts with
// friends are read. Every few seconds while a page shows them, faster still
// while the rider is on the bike in one; otherwise after each cloud sync, and
// once a minute for a rider with a pet of their own while the app is on screen
// or a ride records, so a friend's challenge is seen while it still stands (a
// live one lasts 15 minutes). A new one says so in a note. Signed in only, and
// never in the iPhone app, which leaves PokéHog out.
import type { Gain } from '@core/battles/earn-xp'
import { boutView, isLiveBout, type BoutRow } from '@core/battles/match'
import { afterEachSync, cloudStore } from '../cloud/runtime'
import { communityStore } from '../community/runtime'
import { isNative } from '../platform/native'
import { profileKey } from '../platform/web-profiles'
import { pushToast, rideStore } from '../stores/ride'
import { windowShown } from '../stores/window-shown'
import { pollMs, refreshBouts } from './bouts'
import { boutsStore, type BoutNews } from './bouts-store'
import { liveBoutStore } from './live-bout-store'
import { readPenNow, xpFromWin } from './pen'
import { countSyncedRides } from './synced-rides'
import { playWatchSound } from '../audio/watch-sounds'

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
  return clockFirst(out)
}

/** What starts a clock goes first: a rematch taken as the last bout ends on time mustn't wait behind its result. */
export function clockFirst(news: readonly BoutNews[]): BoutNews[] {
  const first = (n: BoutNews) => (n.kind === 'taken' || n.kind === 'asked' ? 0 : 1)
  return [...news].sort((x, y) => first(x) - first(y))
}

/**
 * Bouts that ended while the app was closed, said once at the next opening (a rating may have moved): those over now
 * that weren't over when this device last read them, never one the rider gave up themselves. `seen` null: this device
 * never kept a list, so nothing is said.
 */
export function endedAway(rows: readonly BoutRow[], me: string, seen: ReadonlySet<string> | null): BoutNews | null {
  if (!seen) return null
  const ended = rows.filter((r) => r.status === 'over' && !seen.has(r.id) && !(r.ended === 'resigned' && r.winner !== (r.a === me ? 'a' : 'b')))
  if (!ended.length) return null
  return { id: ended[0]!.id, kind: 'away', ...(ended.length > 1 ? { count: ended.length } : {}) }
}

const ENDED_KEY = 'battles.boutsEnded'
function readEnded(): Set<string> | null {
  try {
    const v = JSON.parse(localStorage.getItem(profileKey(ENDED_KEY)) ?? 'null') as unknown
    return Array.isArray(v) ? new Set(v.filter((x): x is string => typeof x === 'string')) : null
  } catch {
    return null
  }
}
function keepEnded(rows: readonly BoutRow[]): void {
  try {
    localStorage.setItem(profileKey(ENDED_KEY), JSON.stringify(rows.filter((r) => r.status === 'over').map((r) => r.id).slice(-200)))
  } catch {
    // a full or blocked store only means the next opening may not say what ended
  }
}

/**
 * The bouts won to pay for now: those seen ending between two reads, and at the first read since opening those over
 * that weren't when this device last looked (`seen`; none without a list). Older ones are never paid again here, so a
 * win that fell off the kept list of paid ones can't pay twice.
 */
export function winsToPay(before: readonly BoutRow[] | null, rows: readonly BoutRow[], me: string, seen: ReadonlySet<string> | null): BoutRow[] {
  const won = (r: BoutRow) => r.status === 'over' && r.winner !== null && r.winner === (r.a === me ? 'a' : 'b')
  if (!before) return seen ? rows.filter((r) => won(r) && !seen.has(r.id)) : []
  const was = new Map(before.map((r) => [r.id, r.status]))
  return rows.filter((r) => won(r) && was.has(r.id) && was.get(r.id) !== 'over')
}

/** The highest level on the side beaten: how strong the team was (what Continue pays by). */
function foeLevel(r: BoutRow, me: string): number {
  const v = boutView(r, me)
  const foe = v?.side === 'a' ? 'b' : 'a'
  return Math.max(1, ...(v?.bout?.[foe].pets.map((p) => p.level) ?? [1]))
}

/** What a win paid, a few words: " Pip +12 XP, Bun +8 XP." (nothing for none). */
export function gainWords(gains: readonly Gain[]): string {
  return gains.length ? ` ${gains.map((g) => `${g.name} +${g.gained} XP`).join(', ')}.` : ''
}

/** News that's no longer true as the bouts read now. */
export function staleNews(news: readonly BoutNews[], rows: readonly BoutRow[], onBike: string | null): BoutNews[] {
  return news.filter((n) => {
    const r = rows.find((x) => x.id === n.id)
    if (!r) return n.kind !== 'away'
    if (n.kind === 'liveOn') return r.status !== 'on' || onBike === r.id
    if (n.kind === 'asked') return r.status !== 'asked'
    if (n.kind === 'taken') return r.status !== 'on'
    return false
  })
}

/** A bout's news in words, with the friend's name. */
export function newsWords(n: BoutNews, r: BoutRow | undefined, name: string, me = ''): { title: string; body: string } {
  const quick = !!r && r.turnS <= 60
  switch (n.kind) {
    case 'asked':
      return r ? askWords(r, name) : { title: `${name} wants a Hoggeymon bout`, body: 'Answer it under Hoggeymon, Multiplayer.' }
    case 'taken':
      return {
        title: `${name} took your challenge`,
        // the clock waits for both of you on a short one (*_pet_bouts_together.sql)
        body:
          r?.turnS === 210
            ? 'Open it and get on the bike: the clock starts once you’re in. You have 15 minutes.'
            : quick
              ? 'Open it: the clock starts once you’re in, then a minute a turn. You have 15 minutes.'
              : 'The bout is on.',
      }
    case 'declined':
      return { title: `${name} turned your challenge down`, body: 'Nothing is lost.' }
    case 'lostOnTime':
      return { title: `You lost on time to ${name}`, body: 'You missed two turns running.' }
    case 'wonOnTime':
      return { title: `You won on time against ${name}`, body: 'They missed two turns running.' }
    case 'liveOn':
      return { title: `Your bout with ${name} on the bike is still on`, body: 'Open it to get back on: its rounds go on without you.' }
    case 'away': {
      if (n.count) return { title: `${n.count} of your bouts ended while you were away`, body: 'Your bouts list says how each went.' }
      const won = !!r && r.winner !== null && r.winner === (r.a === me ? 'a' : 'b')
      return {
        title: won ? `You beat ${name} while you were away` : `${name} beat you while you were away`,
        body: r?.ended === 'timeout' ? (won ? 'They missed two turns running.' : 'You missed two turns running.') : 'Your bouts list has the fight.',
      }
    }
  }
}

export function askWords(r: BoutRow, name: string): { title: string; body: string } {
  return { title: `${name} wants a Hoggeymon bout`, body: r.turnS === 210 ? 'On the bike, both at once. It stands for 15 minutes.' : r.turnS <= 60 ? 'A minute a turn. It stands for 15 minutes.' : 'Answer it under Hoggeymon, Multiplayer.' }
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
    const seen = prev.rows ? null : readEnded()
    // a win is paid as it's read, by the same rules as Continue and once a bout (its key), so one closed on its result
    // or never opened again still pays: only bouts seen ending now or since the last opening, never older ones
    const paying = new Map<string, Promise<unknown>>()
    for (const r of winsToPay(prev.rows, s.rows, profile.userId, seen)) {
      const key = `bout:${r.id}`
      paying.set(
        r.id,
        xpFromWin(key, foeLevel(r, profile.userId)).then((gains) => boutsStore.setState((x) => ({ paid: { ...x.paid, [key]: gains } }))),
      )
    }
    // the first read since opening says what ended while the app was closed, once
    if (!prev.rows) {
      const away = endedAway(s.rows, profile.userId, seen)
      if (away) news.push(away)
      // a bout on the bike still on from before (the app closed mid-fight): its rounds go on without the rider
      if (liveBoutStore.getState().boutId === null)
        for (const r of s.rows) if (isLiveBout(r) && r.status === 'on' && r.dueAt > Date.now()) news.push({ id: r.id, kind: 'liveOn' })
    }
    keepEnded(s.rows)
    // news no longer true goes unread: a bout on the bike over (or got back on), a challenge answered, a bout over
    const stale = staleNews(boutsStore.getState().news, s.rows, liveBoutStore.getState().boutId)
    if (stale.length) boutsStore.setState((x) => ({ news: x.news.filter((n) => !stale.includes(n)) }))
    if (!news.length) return
    // a challenge to the rider, or theirs taken, is heard as well as seen, on any page (idea 1 of the multiplayer playtest)
    if (news.some((n) => n.kind === 'taken' || n.kind === 'asked') && !rideStore.getState().active) playWatchSound('chime', 0.6)
    if (s.watching > 0) {
      boutsStore.setState((x) => ({ news: clockFirst([...x.news, ...news].slice(-8)) }))
      return
    }
    for (const n of news) void toastNews(n, paying.get(n.id))
    async function toastNews(n: BoutNews, paid: Promise<unknown> | undefined) {
      // a win's note says what it paid, once that's in
      if (paid) await paid.catch(() => undefined)
      if (!s.rows || !profile) return
      const r = s.rows.find((x) => x.id === n.id)
      const them = r ? (r.a === profile.userId ? r.b : r.a) : ''
      // a challenge taken, sent, or a bout on the bike still on: Open, held up while its turn can still be made
      const act = r && (n.kind === 'taken' || n.kind === 'asked' || n.kind === 'liveOn')
      const words = newsWords(n, r, friends.find((f) => f.userId === them)?.name ?? 'A friend', profile.userId)
      const gains = boutsStore.getState().paid[`bout:${n.id}`]
      pushToast({
        tone: 'info',
        ...words,
        ...(gains?.length ? { body: `${words.body}${gainWords(gains)}` } : {}),
        ...(act ? { action: { label: 'Open', to: '/pokehog/town', search: { bout: r.id } }, holdMs: Math.max(8_000, r.dueAt - Date.now()) } : {}),
      })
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
