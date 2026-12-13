import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { dismissWeighIn, latestWeighIn, takeWeighIn, weighInStillOffered, type WeighIn } from '../../health/garmin-health'
import { useSettings } from '../../stores/settings'
import { Button } from '../../ui/Button'

// The newest Garmin weigh-in, offered: one tap makes it the rider's weight (their own entry, as typing it in Athlete &
// FTP would be). Nothing is ever written without that tap, since a weight reaches the coach, Claude, friends and crew
// race lines. Credited to Garmin, as its brand rules ask. Whether it's still offered is a live query, so a "Not now"
// or a weight typed anywhere takes it off Home and Fitness alike.

const DAY = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' })

export function WeighInOffer() {
  const lb = useSettings((s) => s.weightUnit) === 'lb'
  const [weighIn, setWeighIn] = useState<WeighIn | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let live = true
    void latestWeighIn().then((w) => live && setWeighIn(w))
    return () => {
      live = false
    }
  }, [])
  const offered = useLiveQuery(async () => (weighIn ? weighInStillOffered(weighIn) : false), [weighIn]) ?? false
  if (done) return <p className="text-xs text-good" data-testid="weigh-in-done">{done}</p>
  if (!weighIn || !offered) return null
  const w = weighIn
  const shown = lb ? `${Math.round(w.weightKg * 2.20462 * 10) / 10} lb` : `${w.weightKg} kg`
  const when = DAY.format(new Date(`${w.day}T12:00:00`))
  const act = (run: () => Promise<void>, after?: () => void) => {
    setBusy(true)
    setFailed(false)
    void run().then(
      () => {
        setBusy(false)
        after?.()
      },
      () => {
        setBusy(false)
        setFailed(true)
      },
    )
  }
  return (
    <div className="space-y-1 text-sm" data-testid="weigh-in-offer">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-ink-dim">
          Your Garmin weigh-in on {when}: <span className="font-display tabular text-ink">{shown}</span>
        </span>
        <Button size="sm" disabled={busy} onClick={() => act(() => takeWeighIn(w.weightKg), () => setDone(`Your weight is ${shown} now.`))} data-testid="weigh-in-use">
          Use {shown} as my weight
        </Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => act(() => dismissWeighIn(w.day))} data-testid="weigh-in-not-now">
          Not now
        </Button>
      </div>
      <p className="text-xs text-ink-dim">It then counts like a weight you type: your W/kg, your coach, and friends’ view of your rides.</p>
      {failed && (
        <p className="text-xs text-bad" role="alert" data-testid="weigh-in-failed">
          That didn’t save. Try again.
        </p>
      )}
    </div>
  )
}
