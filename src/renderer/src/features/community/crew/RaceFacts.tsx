// The race's facts in a strip, the way race pages show them (swim, bike, run,
// the day's highs and lows, the water), then distances, climbing from the
// courses themselves, cutoffs, aid stations and what's worth knowing.
import { Bike, Droplets, Footprints, Thermometer, Waves, Wind } from 'lucide-react'
import type { CrewRace } from '@cloud/crew-race'
import { isTriathlon } from '@core/crew-race/types'
import type { Route } from '@core/routes/model'
import { displayTempC, distanceUnit, formatElevation, formatLongDistance, tempUnit } from '@core/units'
import { useSettings } from '../../../stores/settings'

function Fact({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex min-w-[7.5rem] items-center gap-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-full border border-line text-ink-dim">{icon}</span>
      <div>
        <div className="text-xs text-ink-faint">{label}</div>
        <div className="font-display text-lg font-semibold leading-tight">{value}</div>
      </div>
    </div>
  )
}

export function RaceFacts({ race, bike, run }: { race: CrewRace; bike: Route | null; run: Route | null }) {
  const units = useSettings((s) => s.units)
  const i = race.info
  const tri = isTriathlon(race.kind)
  const dist = (m: number) => `${formatLongDistance(m, units)} ${distanceUnit(units)}`
  const t = (c: number | null | undefined) => (c == null ? null : `${Math.round(displayTempC(c, units))} ${tempUnit(units)}`)
  const swimDist = i.swim?.distanceM ? (units === 'imperial' ? `${(i.swim.distanceM / 1609.344).toFixed(1)} mi` : `${(i.swim.distanceM / 1000).toFixed(1)} km`) : null
  const facts = [
    tri && i.swim?.venue ? { icon: <Waves className="size-4" />, label: 'Swim', value: i.swim.venue } : null,
    i.bike?.terrain ? { icon: <Bike className="size-4" />, label: 'Bike', value: i.bike.terrain } : null,
    tri && i.run?.terrain ? { icon: <Footprints className="size-4" />, label: 'Run', value: i.run.terrain } : null,
    t(i.weather?.highC) ? { icon: <Thermometer className="size-4" />, label: 'High air temp', value: t(i.weather?.highC)! } : null,
    t(i.weather?.lowC) ? { icon: <Thermometer className="size-4" />, label: 'Low air temp', value: t(i.weather?.lowC)! } : null,
    tri && t(i.weather?.waterC) ? { icon: <Droplets className="size-4" />, label: 'Water temp', value: t(i.weather?.waterC)! } : null,
    i.weather?.wind ? { icon: <Wind className="size-4" />, label: 'Wind', value: i.weather.wind } : null,
  ].filter((f): f is { icon: React.ReactElement; label: string; value: string } => f !== null)

  const legs = [
    tri && (swimDist || i.swim?.wetsuit) ? { name: 'Swim', bits: [swimDist, i.swim?.wetsuit ? `Wetsuit: ${i.swim.wetsuit}` : null] } : null,
    {
      name: 'Bike',
      bits: [
        bike ? dist(bike.distanceM) : i.bike?.distanceM ? dist(i.bike.distanceM) : null,
        bike ? `${formatElevation(bike.elevationGainM, units)} of climbing` : null,
        i.bike?.cutoff ? `Cutoff ${i.bike.cutoff}` : null,
        i.bike?.aidStationsKm.length ? `Aid at ${i.bike.aidStationsKm.map((k) => (units === 'imperial' ? Math.round(k / 1.609344) : Math.round(k))).join(', ')} ${units === 'imperial' ? 'mi' : 'km'}` : null,
      ],
    },
    tri ? { name: 'Run', bits: [run ? dist(run.distanceM) : i.run?.distanceM ? dist(i.run.distanceM) : null, run ? `${formatElevation(run.elevationGainM, units)} of climbing` : null, i.run?.cutoff ? `Cutoff ${i.run.cutoff}` : null] } : null,
  ].filter((l): l is { name: string; bits: (string | null)[] } => l !== null && l.bits.some(Boolean))

  if (facts.length === 0 && legs.length === 0 && i.notes.length === 0) return null
  return (
    <div className="space-y-4" data-testid="race-facts">
      {facts.length > 0 && <div className="flex flex-wrap gap-x-6 gap-y-3">{facts.map((f) => <Fact key={f.label} {...f} />)}</div>}
      {legs.length > 0 && (
        <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
          {legs.map((l) => (
            <div key={l.name} className="contents">
              <dt className="font-semibold">{l.name}</dt>
              <dd className="text-ink-dim">{l.bits.filter(Boolean).join(' · ')}</dd>
            </div>
          ))}
        </dl>
      )}
      {i.notes.length > 0 && (
        <ul className="list-disc space-y-0.5 pl-5 text-sm text-ink-dim">
          {i.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
