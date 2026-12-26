// How a bout stands, in a few words for a list.
import type { SideId } from '@core/battles/bout'
import { boutView, isLiveBout, oldRulesBout, TURN_CLOCKS, type BoutRow } from '@core/battles/match'

const nextOf = (r: BoutRow, me: string) => boutView(r, me)?.next ?? 'done'

export function rowWords(r: BoutRow, me: string): string {
  const mine: SideId = r.a === me ? 'a' : 'b'
  switch (r.status) {
    case 'asked':
      return mine === 'b' ? 'wants a bout' : 'waiting for an answer'
    case 'declined':
      return 'turned down'
    case 'gone':
      return goneWords(r, mine)
    case 'cancelled':
      if (r.ended === 'old_rules') return 'closed with no result: the battle rules changed before it was played out'
      return mine === 'a' ? 'you took it back' : 'they took it back'
    case 'disputed':
      return 'your two CrankHogs disagreed on who won, so it counts for nobody'
    case 'over':
      if (r.ended === 'resigned') return r.winner === mine ? 'they gave up, so you won' : 'you gave up'
      return r.winner === mine ? `you won${r.ended === 'timeout' ? ' on time' : ''}` : `you lost${r.ended === 'timeout' ? ' on time' : ''}`
    default:
      if (oldRulesBout(r)) return 'closed with no result: the battle rules changed before it was played out'
      if (nextOf(r, me) === 'update') return 'one of you is on a newer CrankHog'
      if (nextOf(r, me) === 'settling' || nextOf(r, me) === 'report') return 'you won, waiting for theirs to agree'
      return nextOf(r, me) === 'go' ? `round ${r.round}, your turn` : `round ${r.round}, their turn`
  }
}

/** Why a bout went with no result: never answered, someone never came in, or both missed two turns running. */
export function goneWords(r: BoutRow, mine: SideId): string {
  if (!r.bTeam) return 'nobody answered in time'
  if (!(r.aIn && r.bIn)) return (mine === 'a' ? r.aIn : r.bIn) ? 'they never came in, so it counts for nobody' : 'you never came in, so it counts for nobody'
  if (r.missed.a > 0 && r.missed.b > 0) return 'you both missed two turns running, so nobody won'
  return 'nobody played it out'
}

/**
 * What to say where friends are needed and the rider's Community profile isn't here: sign in only to a rider who
 * isn't signed in; a signed-in one is told it's loading, or that CrankHog can't be reached while the read fails (the
 * players' test: a failed first read told a signed-in rider to sign in). The town reads it again meanwhile.
 */
export function noProfileWords(signedIn: boolean, failed: boolean, why: string): string {
  if (!signedIn) return `Sign in to CrankHog in Settings, Account, ${why}`
  return failed ? 'Can’t reach CrankHog right now. Trying again…' : 'Loading your friends…'
}

/** What a failed call says to the rider: never a browser's raw words for a lost connection, and the rest as it came. */
export function errorWords(e: unknown, fallback = 'That didn’t go. Try again in a moment.'): string {
  const m = e instanceof Error ? e.message : typeof e === 'string' ? e : ''
  if (!m) return fallback
  if (e instanceof TypeError || /failed to fetch|networkerror|load failed|network request failed|fetch failed|timed? ?out/i.test(m)) return 'Can’t reach CrankHog right now. Try again in a moment.'
  return m
}

/** A challenge from this friend still waiting on our answer, if there is one: asking them now would cross it. */
export function crossedAsk(rows: readonly BoutRow[] | null, friend: string, me: string, now: number): BoutRow | null {
  return rows?.find((r) => r.status === 'asked' && r.a === friend && r.b === me && r.dueAt > now) ?? null
}

/** Our own challenges to this friend still waiting on them: taken back once we take theirs. */
export function crossedAsks(rows: readonly BoutRow[] | null, friend: string, me: string): BoutRow[] {
  return rows?.filter((r) => r.status === 'asked' && r.a === me && r.b === friend) ?? []
}

/** Time as a list says it: "45 s", "12 min", "5 h", "2 days". */
export function shortWait(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  if (s < 60) return `${s} s`
  if (s < 3600) return `${Math.ceil(s / 60)} min`
  if (s < 86400 * 2) return `${Math.ceil(s / 3600)} h`
  return `${Math.ceil(s / 86400)} days`
}

/**
 * What a list row says before its words (the multiplayer players' ask, Ray's yes, 26 December 2026): ranked or
 * friendly, and while the bout waits on someone the time left on that wait, so a bout about to go on time stands out.
 */
export function rowMeta(r: BoutRow, me: string, now: number): string {
  const clock = isLiveBout(r) ? ' on the bike' : r.turnS <= TURN_CLOCKS.quick ? ', a minute a turn' : ''
  const kind = `${r.ranked ? 'Ranked' : r.even ? 'Friendly, even levels' : 'Friendly'}${clock}${r.size === 1 ? ', one each' : ''}`
  const waiting = r.status === 'asked' || (r.status === 'on' && (nextOf(r, me) === 'go' || nextOf(r, me) === 'wait'))
  if (!waiting || !Number.isFinite(r.dueAt)) return kind
  const left = r.dueAt - now
  if (left <= 0) return `${kind}, out of time`
  return `${kind}, ${shortWait(left)} left`
}
