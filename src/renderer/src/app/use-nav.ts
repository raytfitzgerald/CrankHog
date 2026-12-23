import { isNative } from '../platform/native'
import { useCloud } from '../cloud/runtime'
import { useCommunity, useInboxCount } from '../community/runtime'
import { useBoutsState, waitingOnMe } from '../battles/bouts-store'
import { NAV, type NavItem } from './nav'

/**
 * The nav for this build: PokéHog never in the iPhone app, and Community only where accounts exist, with its Inbox's
 * count; PokéHog's is the pet bouts waiting on the rider. The Inbox's: what's waiting there (requests,
 * duels, gifts, invitations) and what's new in Recent (kudos, comments, bets…). The Wardrobe's count of unlocks not
 * seen is on the rider's name (AccountRow).
 */
export function useNavItems(): (NavItem & { badge: number; badgeLabel: string })[] {
  const available = useCloud((s) => s.status.available)
  const waiting = useInboxCount()
  const me = useCommunity((s) => s.profile?.userId)
  const bouts = useBoutsState((s) => (me && s.rows ? waitingOnMe(s.rows, me, Date.now()).length : 0))
  return NAV.filter((n) => (!n.cloud || available) && !(n.notOnPhone && isNative())).map((n) =>
    n.to === '/pokehog'
      ? { ...n, badge: bouts, badgeLabel: `${bouts} pet ${bouts === 1 ? 'bout' : 'bouts'} waiting on you` }
      : { ...n, badge: n.to === '/community' ? waiting : 0, badgeLabel: `${waiting} new in Community` },
  )
}
