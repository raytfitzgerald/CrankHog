// How a bout stands, in a few words for a list.
import type { SideId } from '@core/battles/bout'
import { boutView, oldRulesBout, type BoutRow } from '@core/battles/match'

const nextOf = (r: BoutRow, me: string) => boutView(r, me)?.next ?? 'done'

export function rowWords(r: BoutRow, me: string): string {
  const mine: SideId = r.a === me ? 'a' : 'b'
  switch (r.status) {
    case 'asked':
      return mine === 'b' ? 'wants a bout' : 'waiting for an answer'
    case 'declined':
      return 'turned down'
    case 'gone':
      return r.bTeam ? 'nobody played it out' : 'nobody answered in time'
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
