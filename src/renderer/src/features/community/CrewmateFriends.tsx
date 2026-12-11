// Crew-mates who aren't friends yet, each one tap from a friend request (no
// email or code: ask_crewmate, *_crew_friends.sql), or all of them at once. On
// the crew page's Board tab (that crew), and on the Friends tab (every crew).
import { useEffect, useState } from 'react'
import { Check, UserPlus } from 'lucide-react'
import { askable, friendOffers, type FriendOffer } from '@core/community/crewmates'
import type { Crewmate } from '@cloud/community'
import { useAskCrewmates, type AskCrewmates, type Mate } from '../../community/ask-crewmates'
import { community } from '../../community/client'
import { useCommunity } from '../../community/runtime'
import { Button } from '../../ui/Button'
import { Section } from '../../ui/form'
import { RiderFace } from './shared'

/** "Add all" for two or more still to ask; nothing for fewer, where each row's own button does it. */
export function AddAllButton({ offers, asking }: { offers: readonly FriendOffer<Mate>[]; asking: AskCrewmates }) {
  const all = askable(offers)
  if (all.length < 2) return null
  return (
    <Button size="sm" variant="ghost" disabled={asking.busy} onClick={() => void asking.ask(all)} data-testid="add-all-crewmates">
      <UserPlus className="size-3.5" /> Add all ({all.length})
    </Button>
  )
}

/** One crew-mate: who they are, and the button for where things stand. */
export function OfferRow({ offer, asking, note }: { offer: FriendOffer<Mate>; asking: AskCrewmates; note?: string }) {
  const { mate, way } = offer
  return (
    <li className="flex items-center gap-3 py-2" data-testid="crewmate-offer">
      <RiderFace rider={mate} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm">{mate.name}</div>
        {way === 'incoming' ? <div className="truncate text-xs text-accent">Asked to be your friend</div> : note ? <div className="truncate text-xs text-ink-faint">{note}</div> : null}
      </div>
      {way === 'outgoing' ? (
        <span className="shrink-0 text-xs text-ink-faint" data-testid="crewmate-asked">
          Asked
        </span>
      ) : (
        <Button size="sm" variant={way === 'incoming' ? 'primary' : 'ghost'} disabled={asking.busy} onClick={() => void asking.ask([offer])} aria-label={way === 'incoming' ? `Accept ${mate.name}` : `Add ${mate.name} as a friend`} data-testid="ask-crewmate">
          {way === 'incoming' ? <Check className="size-3.5" /> : <UserPlus className="size-3.5" />}
          {way === 'incoming' ? 'Accept' : 'Add friend'}
        </Button>
      )}
    </li>
  )
}

/** The crew page's list: everyone in this crew who isn't a friend yet. Nothing when they all are, unless an ask just made it so. */
export function CrewFriends({ mates, me, asking }: { mates: readonly Mate[]; me: string | null; asking: AskCrewmates }) {
  const friends = useCommunity((s) => s.friends)
  const offers = friendOffers(mates, friends, me)
  if (offers.length === 0 && !asking.said) return null
  return (
    <div className="mt-3 border-t border-line pt-3" data-testid="crew-friends">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-sm font-semibold">Not friends yet</div>
          <div className="text-xs text-ink-dim">Friends see each other’s rides and profiles. In a crew, you only see the crew page.</div>
        </div>
        <AddAllButton offers={offers} asking={asking} />
      </div>
      {offers.length === 0 ? (
        <div className="py-2 text-sm text-ink-dim">You’re friends with everyone in the crew.</div>
      ) : (
        <ul className="divide-y divide-line">
          {offers.map((o) => (
            <OfferRow key={o.mate.userId} offer={o} asking={asking} />
          ))}
        </ul>
      )}
      {asking.said && (
        <div className="pt-1 text-sm text-ink-dim" role="status">
          {asking.said}
        </div>
      )}
    </div>
  )
}

/** Which of this rider's crews they share, in a few words. */
function sharedCrews(ids: readonly string[], names: ReadonlyMap<string, string>): string | undefined {
  const known = ids.map((id) => names.get(id)).filter((n): n is string => !!n)
  if (known.length === 0) return undefined
  if (known.length === 1) return `In ${known[0]}`
  if (known.length === 2) return `In ${known[0]} and ${known[1]}`
  return `In ${known.length} of your crews`
}

/** The Friends tab's list: crew-mates from every crew with no friendship or request either way yet. Nothing when there are none. */
export function CrewmatesSection() {
  const me = useCommunity((s) => s.profile?.userId ?? null)
  const friends = useCommunity((s) => s.friends)
  const crews = useCommunity((s) => s.crews)
  const [mates, setMates] = useState<Crewmate[] | null>(null)
  const [bump, setBump] = useState(0)
  const asking = useAskCrewmates(() => setBump((b) => b + 1))
  const inCrews = crews.filter((c) => c.myStatus === 'member').length
  useEffect(() => {
    if (!me) return
    let live = true
    // a database without my_crewmates (before *_crew_friends.sql) just shows nothing here
    community
      .crewmates()
      .then((m) => live && setMates(m))
      .catch(() => live && setMates([]))
    return () => {
      live = false
    }
  }, [me, bump, inCrews])
  const offers = friendOffers(mates ?? [], friends, me)
  if (offers.length === 0 && !asking.said) return null
  const names = new Map(crews.map((c) => [c.id, c.name]))
  return (
    <Section title="In your crews" description="Crew-mates you aren’t friends with yet. One tap asks them: no email or code needed.">
      <div data-testid="crewmates">
        {askable(offers).length > 1 && (
          <div className="flex justify-end pt-2">
            <AddAllButton offers={offers} asking={asking} />
          </div>
        )}
        <ul className="divide-y divide-line">
          {offers.map((o) => (
            <OfferRow key={o.mate.userId} offer={o} asking={asking} note={sharedCrews(o.mate.crewIds, names)} />
          ))}
        </ul>
        {asking.said && (
          <div className="py-2 text-sm text-ink-dim" role="status">
            {asking.said}
          </div>
        )}
      </div>
    </Section>
  )
}
