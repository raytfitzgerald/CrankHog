// XP for the pets on the team (pet-battles). Riding with them is the main way: a point a minute of a real ride, as
// xp.ts says. A win earns a little too (Ray, 24 Dec 2026, "Small XP for wins"; wild wins too from 25 Dec, key wild:<rideId>): WIN_XP points, more against a pet
// above your own and less below it, for at most WINS_A_DAY wins a UTC day, only in the two days after a ride, and a trainer or gym leader counts once a
// day however often they're beaten again, and a bout with a friend once. Both are written down in the pen (`earned`) so a ride or a win earns once
// whichever device sees it.
import { KEPT_EARNED, type Pen } from './catching'
import { rideXpFactor } from './power'
import { levelForXp } from './xp'
import { addSpan, type Span } from './synced-rides'

/** Points for a win against a pet of your own level: ten minutes' riding. */
export const WIN_XP = 10
export const WINS_A_DAY = 5
/**
 * Wins pay only this long after a real ride ends (25 December 2026: riding is how Hoggeymon grow, so a day's paid wins
 * can't stand in for it; with every day's five, someone who hardly rode outpaced the riders). A wild win's ride is
 * its own, so it always may.
 */
export const WINS_AFTER_RIDE_MS = 48 * 3_600_000

export const utcDay = (at: number): string => new Date(at).toISOString().slice(0, 10)

/** Points one pet of `level` earns for beating a team whose strongest is `foeLevel`. */
export function winXp(level: number, foeLevel: number): number {
  const k = Math.min(1.5, Math.max(0.5, foeLevel / Math.max(1, level)))
  return Math.round(WIN_XP * k)
}

/** A pet's XP before and after, and whether it went up a level. */
export interface Gain {
  readonly uid: string
  readonly name: string
  readonly gained: number
  readonly from: number
  readonly to: number
}

function give(pen: Pen, uids: readonly string[], points: (level: number, xp: number) => number): { pen: Pen; gains: Gain[] } {
  const gains: Gain[] = []
  const pets = pen.pets.map((p) => {
    if (!uids.includes(p.uid)) return p
    const from = levelForXp(p.xp)
    const gained = points(from, p.xp)
    if (gained <= 0) return p
    gains.push({ uid: p.uid, name: p.name, gained, from, to: levelForXp(p.xp + gained) })
    return { ...p, xp: p.xp + gained }
  })
  return { pen: { ...pen, pets }, gains }
}

const earnedOf = (pen: Pen) => pen.earned ?? { rides: [], wins: [] }
/**
 * Whether anyone on the team can earn: only Hoggeymon in the Pen keep XP (a development build's test ones never do), and
 * a ride or win nobody could earn from isn't written down as paid, so it neither uses up the day's wins nor blocks the
 * ride from paying a team that can.
 */
const anyEarner = (pen: Pen, uids: readonly string[]): boolean => pen.pets.some((p) => uids.includes(p.uid))

/** A real ride's points for the team, once a ride. */
export function earnFromRide(pen: Pen, uids: readonly string[], rideId: string, movingS: number, span?: Span): { pen: Pen; gains: Gain[] } {
  const e = earnedOf(pen)
  if (e.rides.includes(rideId) || !anyEarner(pen, uids)) {
    // a real ride starts the two days its wins pay in even when it pays nobody (a tired team, a development build's
    // test ones): it's kept as a span either way (Mac test, 25 December 2026)
    if (!span || (pen.spans ?? []).some((x) => x.at === span.at && x.s === span.s)) return { pen, gains: [] }
    return { pen: { ...pen, spans: addSpan(pen.spans, span) }, gains: [] }
  }
  const minutes = Math.floor(Math.max(0, movingS) / 60)
  // one below the team's average earns double until it catches up (power.ts)
  const { pen: out, gains } = give(pen, uids, (_l, xp) => minutes * rideXpFactor(xp, pen.pets))
  // when it started, so a copy of it synced from elsewhere never earns again (synced-rides.ts)
  const spans = span ? { spans: addSpan(pen.spans, span) } : {}
  return { pen: { ...out, ...spans, earned: { ...e, rides: [...e.rides, rideId].slice(-KEPT_EARNED) } }, gains }
}

/** Whether a real ride ended in the WINS_AFTER_RIDE_MS before `at` (or is going on). */
export function rodeLately(pen: Pen, at: number): boolean {
  return (pen.spans ?? []).some((s) => s.at <= at && s.at + s.s * 1000 >= at - WINS_AFTER_RIDE_MS)
}

/**
 * Whether a win against a wild one found walking (wild:grass:…, wild:water:…, a quest's) needs a ride in the two days
 * before, as every win but one against a pet a ride brought does (Mac test, 25 December 2026: someone who never rode
 * still earned from the long grass). One switch, so it's easy to take back.
 */
export const WALKING_FINDS_NEED_A_RIDE = true
const WALKING_FIND = /^wild:(grass|water|mud|cave|sand|rock|snow|wood|town|quest):/

/** Whether a win against `key` (trainer:<id>, gym:<id>, bout:<id>, wild:<rideId>) still earns today. */
export function winCounts(pen: Pen, key: string, at: number): boolean {
  const fromRide = key.startsWith('wild:') && !(WALKING_FINDS_NEED_A_RIDE && WALKING_FIND.test(key))
  if (!fromRide && !rodeLately(pen, at)) return false
  const day = utcDay(at)
  const wins = earnedOf(pen).wins
  const today = wins.filter((w) => w.startsWith(`${day}|`))
  // a bout with a friend earns once ever; a trainer or a gym leader once a day
  if (key.startsWith('bout:') && wins.some((w) => w.endsWith(`|${key}`))) return false
  return today.length < WINS_A_DAY && !today.includes(`${day}|${key}`)
}

/** Why a win pays nothing, for the words: paid already (a bout reopened), no ride in the last 48 hours, or the day's five used. */
export function whyNoWinXp(pen: Pen, key: string, at: number): 'paid' | 'ride' | 'day' | null {
  const wins = earnedOf(pen).wins
  const day = utcDay(at)
  if (wins.some((w) => (key.startsWith('bout:') ? w.endsWith(`|${key}`) : w === `${day}|${key}`))) return 'paid'
  const fromRide = key.startsWith('wild:') && !(WALKING_FINDS_NEED_A_RIDE && WALKING_FIND.test(key))
  if (!fromRide && !rodeLately(pen, at)) return 'ride'
  if (wins.filter((w) => w.startsWith(`${day}|`)).length >= WINS_A_DAY) return 'day'
  return null
}

/** A win's points for the team, if it still counts today; written down either way it counted. */
export function earnFromWin(pen: Pen, uids: readonly string[], key: string, foeLevel: number, at: number): { pen: Pen; gains: Gain[] } {
  if (!winCounts(pen, key, at) || !anyEarner(pen, uids)) return { pen, gains: [] }
  const e = earnedOf(pen)
  const { pen: out, gains } = give(pen, uids, (level) => winXp(level, foeLevel))
  return { pen: { ...out, earned: { ...e, wins: [...e.wins, `${utcDay(at)}|${key}`].slice(-KEPT_EARNED) } }, gains }
}

/** A finished side quest's XP to each Hoggeymon on the team that earns (quest-rewards.ts); the quest's record says it's paid. */
export function earnFromQuest(pen: Pen, uids: readonly string[], xp: number): { pen: Pen; gains: Gain[] } {
  if (!anyEarner(pen, uids) || xp <= 0) return { pen, gains: [] }
  return give(pen, uids, () => xp)
}
