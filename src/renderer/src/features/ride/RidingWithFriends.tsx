// Ride with friends (community/ride-with-friends.ts) on the Ride page: the box that lets a ride go out with friends,
// ticked unless the rider unticks it, before the ride (`RideWithFriendsBox`), and during it, who's out riding too, in
// words (`RidingWithFriends`): the Pixel Road and 3D draw them beside the rider, the flat map doesn't, and a screen
// reader reads this. Both show only while Settings → Community lets rides go out with friends.
import { Users } from 'lucide-react'
import { agreedToTerms } from '@core/community/safety'
import { firstName, friendTag } from '@core/community/ride-with-friends'
import { useCloud } from '../../cloud/runtime'
import { setWithFriends, useRideWithFriends } from '../../community/ride-with-friends'
import { useRide } from '../../stores/ride'
import { useSettings } from '../../stores/settings'
import { Button } from '../../ui/Button'
import { cn } from '../../ui/cn'

const HINT = 'Friends riding at the same time show up beside you, with their watts over their heads, and you beside them.'

/** Whether Settings → Community lets rides go out with friends (signed in, the switch on, rides shared, the terms agreed). */
function useOffered(): boolean {
  const signedIn = useCloud((s) => s.status.signedIn)
  const c = useSettings((s) => s.community)
  return signedIn && c.rideWithFriends.on && c.shareRides && !c.sharingPaused && agreedToTerms(c)
}

/** The box for the ride about to start: on the Ride page's picker and the free ride's screen until it records. */
export function RideWithFriendsBox({ className }: { className?: string }) {
  const offered = useOffered()
  const on = useRideWithFriends((s) => s.withFriends)
  if (!offered) return null
  return (
    <label className={cn('no-drag flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-panel px-5 py-3 text-sm', className)} data-testid="ride-with-friends-box">
      <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-accent" checked={on} onChange={(e) => setWithFriends(e.target.checked)} data-testid="ride-with-friends-check" />
      <span className="min-w-0">
        <span className="font-semibold text-ink">Ride with friends</span>
        <span className="block text-ink-dim">{HINT}</span>
      </span>
    </label>
  )
}

/** During a ride: who's out riding too, and the way to ride on alone (or with friends again). */
export function RidingWithFriends({ className }: { className?: string }) {
  const offered = useOffered()
  const recording = useRide((s) => s.active && !s.saving && s.snapshot?.state !== 'finished')
  const rideId = useRide((s) => s.rideId)
  const withFriends = useRideWithFriends((s) => s.withFriends)
  const friends = useRideWithFriends((s) => (s.out && s.rideId === rideId ? s.friends : null))
  if (!offered || !recording) return null
  const shell = cn('flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-line bg-panel px-4 py-2 text-sm text-ink-dim', className)
  const label = (
    <span className="flex items-center gap-1.5 eyebrow text-ink-faint">
      <Users className="size-3.5" aria-hidden /> Riding with friends
    </span>
  )

  if (!withFriends) {
    return (
      <div className={shell} data-testid="riding-with-friends" data-state="solo">
        <span className="min-w-0 flex-1">Riding solo: friends riding now can’t see you, nor you them.</span>
        <Button size="sm" variant="ghost" onClick={() => setWithFriends(true)} data-testid="riding-with-friends-on">
          Ride with friends
        </Button>
      </div>
    )
  }
  return (
    <div className={shell} data-testid="riding-with-friends" data-state={friends && friends.length > 0 ? 'friends' : 'alone'}>
      {label}
      {friends && friends.length > 0 ? (
        <ul className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1" aria-label="Friends riding now">
          {friends.map((g) => {
            const t = friendTag(g)
            return (
              <li key={g.userId} className="flex items-center gap-1" title={g.name} data-testid="riding-friend">
                <span className="font-semibold text-ink">{firstName(g.name)}</span>
                {t.detail && <span className={t.detail === 'paused' ? '' : 'tabular font-display text-base font-semibold text-ink'}>{t.detail}</span>}
              </li>
            )
          })}
        </ul>
      ) : (
        <span className="min-w-0 flex-1">No friends out riding yet. They’ll show up beside you when they are.</span>
      )}
      <Button size="sm" variant="ghost" onClick={() => setWithFriends(false)} data-testid="riding-with-friends-off">
        Ride solo
      </Button>
    </div>
  )
}
