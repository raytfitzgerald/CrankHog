import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import type { HogbucksCard } from '@cloud/hogbucks'
import { hogbucks, nextRank } from '@core/hogbucks/ranks'
import { hogbucksCloud } from '../../hogbucks/client'
import { useHogbucks } from '../../hogbucks/store'
import { Card, CardBody, CardHeader } from '../../ui/Card'
import { Odometer, RankLine } from './HogCoin'

const startDay = (ms: number) => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
/** A friend's start, as the month (YYYY-MM): the day would say when their account was made. */
const startMonth = (ym: string) => new Date(`${ym}-15T12:00:00Z`).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })

/**
 * The lifetime Hogbucks meter on a profile: what the rider has earned from minutes trained (never what they spent), their
 * rank, this year's, and since when. Your own from the piggy bank (since the day); a friend's through hogbucks_card,
 * never their balance, only while they share it (rides, the card, heart rate) and since the month. Nothing otherwise.
 */
export function HogbucksMeter({ userId, mine, name }: { userId: string; mine: boolean; name: string }) {
  const me = useHogbucks((s) => s.me)
  const [theirs, setTheirs] = useState<HogbucksCard | null>(null)
  useEffect(() => {
    if (mine) return
    let live = true
    hogbucksCloud
      .card(userId)
      .then((c) => live && setTheirs(c))
      .catch(() => live && setTheirs(null))
    return () => {
      live = false
    }
  }, [userId, mine])
  const card: { since: string; earned: number; earnedYear: number } | null = mine
    ? me
      ? { since: startDay(me.startedAt), earned: me.earned, earnedYear: me.earnedYear }
      : null
    : theirs
      ? { since: startMonth(theirs.startedMonth), earned: theirs.earned, earnedYear: theirs.earnedYear }
      : null
  if (!card) return null
  const next = nextRank(card.earned)
  return (
    <Card data-testid="hogbucks-meter">
      <CardHeader
        title="Hogbucks earned"
        subtitle={`Earning since ${card.since}`}
        actions={
          mine ? (
            <Link to="/you" search={{ tab: 'hogbucks' }} className="text-sm font-semibold text-accent hover:underline">
              Piggy bank
            </Link>
          ) : undefined
        }
      />
      <CardBody>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Odometer n={card.earned} />
          <RankLine earned={card.earned} />
          <div className="text-sm text-ink-dim">
            <b className="font-display text-ink">{hogbucks(card.earnedYear)}</b> this year
          </div>
        </div>
        {next && (
          <div className="mt-3">
            <div className="h-1.5 overflow-hidden rounded-full bg-panel-3">
              <div className="h-full rounded-full bg-accent" style={{ width: `${Math.round(next.share * 100)}%` }} />
            </div>
            <div className="mt-1 text-xs text-ink-faint">
              {hogbucks(next.toGo)} to {next.rank.name}
              {mine ? '' : ` for ${name}`}
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  )
}
