import { useEffect, useState } from 'react'
import { workoutRef } from '@core/hogbucks/plan'
import { payFor } from '@core/hogbucks/rates'
import { useCloud } from '../../cloud/runtime'
import { earnedFor, knownPaid, knownTwin } from '../../hogbucks/earn-pass'
import { useHogbucks } from '../../hogbucks/store'
import { HogAmount } from './HogCoin'

/**
 * A small chip with what an imported workout earned in Hogbucks, for the corner of its dialog. The amount the database
 * paid when the piggy bank's list has it, else what this device works out at the rates last read (as the saved ride's
 * card does). Nothing while signed out, for a workout from before the rider began earning, for one that pays nothing,
 * or for a twin of a workout that was paid instead.
 */
export function HogbucksBadge({ activityId }: { activityId: string }) {
  const signedIn = useCloud((s) => s.status.signedIn)
  const me = useHogbucks((s) => s.me)
  const zones = useHogbucks((s) => s.payZones)
  const ref = workoutRef('db:activities', activityId)
  const paid = useHogbucks((s) => s.ledger.find((r) => r.kind === 'earn' && r.ref.split('#')[0] === ref))
  const [found, setFound] = useState<{ amount: number; startedAt: number } | null>(null)
  useEffect(() => {
    if (!signedIn || !zones || !me) return
    let live = true
    void earnedFor('db:activities', activityId, zones).then((f) => {
      if (live) setFound(f?.activity ? { amount: payFor(f.earned.zoneS, me.rates, me.carryMilli), startedAt: f.activity.startedAt } : null)
    })
    return () => {
      live = false
    }
  }, [activityId, signedIn, zones, me])
  if (!signedIn || !me || !found || found.startedAt < me.startedAt || knownTwin(ref)) return null
  const amount = paid ? paid.amount : found.amount
  if (amount <= 0) return null
  const done = !!paid || knownPaid(ref)
  const words = done ? 'Hogbucks this workout earned' : 'Hogbucks this workout earns, paid once it syncs'
  return (
    <span title={words} className="inline-flex items-center rounded-full border border-line bg-panel-2 px-2.5 py-0.5 text-sm" data-testid="hogbucks-badge">
      <HogAmount n={amount} sign className="font-semibold" />
      <span className="sr-only">: {words}</span>
    </span>
  )
}
