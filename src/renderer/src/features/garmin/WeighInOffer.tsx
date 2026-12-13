import { useEffect, useState } from 'react'
import { dismissWeighIn, takeWeighIn, weighInOffer } from '../../health/garmin-health'
import { useSettings } from '../../stores/settings'
import { Button } from '../../ui/Button'

// The newest Garmin weigh-in, offered: one tap makes it the rider's weight (their own entry, as typing it in Athlete &
// FTP would be). Nothing is ever written without that tap, since a weight reaches the coach, Claude, friends and crew
// race lines. Credited to Garmin, as its brand rules ask.

const DAY = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' })

export function WeighInOffer() {
  const lb = useSettings((s) => s.weightUnit) === 'lb'
  const [offer, setOffer] = useState<{ day: string; weightKg: number } | null>(null)
  const [done, setDone] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    void weighInOffer().then((o) => live && setOffer(o))
    return () => {
      live = false
    }
  }, [])
  if (done) return <p className="text-xs text-good" data-testid="weigh-in-done">{done}</p>
  if (!offer) return null
  const shown = lb ? `${Math.round(offer.weightKg * 2.20462 * 10) / 10} lb` : `${offer.weightKg} kg`
  const when = DAY.format(new Date(`${offer.day}T12:00:00`))
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm" data-testid="weigh-in-offer">
      <span className="text-ink-dim">
        Your Garmin weigh-in on {when}: <span className="font-display tabular text-ink">{shown}</span>
      </span>
      <Button
        size="sm"
        onClick={() =>
          void takeWeighIn(offer.weightKg).then(() => {
            setOffer(null)
            setDone(`Your weight is ${shown} now.`)
          })
        }
        data-testid="weigh-in-use"
      >
        Use {shown} as my weight
      </Button>
      <Button size="sm" variant="ghost" onClick={() => void dismissWeighIn(offer.day).then(() => setOffer(null))}>
        Not now
      </Button>
    </div>
  )
}
