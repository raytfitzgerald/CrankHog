import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from '@tanstack/react-router'
import { MapPinned, Shirt } from 'lucide-react'
import { flatCourseForBuild } from '@core/journeys/flat-courses'
import { distanceUnit, formatLongDistance } from '@core/units'
import { CATALOGUE, DROPS, GRAND, NATURE, routeJourneys } from '../../journeys/catalogue'
import { chooseJourney, useJourneyChoice, type JourneyChoice } from '../../journeys/choice'
import { shownDefault } from '../../journeys/ride'
import { useEverest } from '../../journeys/use-everest'
import { isEverest, wearEverestKit } from '../../journeys/everest'
import { everestOff } from '@core/wardrobe'
import { Button } from '../../ui/Button'
import { isNative } from '../../platform/native'
import { useSettings } from '../../stores/settings'
import { useRideableJourneys } from './rideable'
import { Select } from '../../ui/form'

// "Where to?" on the ride setup screens: send this ride somewhere (a famous
// start, the journey in progress, a new grand journey, an imported route) or
// nowhere; the choice applies to the next ride. With Journeys off, a ride goes
// somewhere at random just for the view (nothing kept), or nowhere.

const encode = (c: JourneyChoice): string =>
  c.kind === 'none' ? 'none' : c.kind === 'drop' ? `drop:${c.courseId ?? '*'}` : c.kind === 'continue' ? `continue:${c.journeyId}` : `start:${c.courseId}`

function decode(v: string): JourneyChoice {
  const [kind, id = ''] = [v.slice(0, v.indexOf(':') === -1 ? v.length : v.indexOf(':')), v.slice(v.indexOf(':') + 1)]
  if (kind === 'drop') return { kind: 'drop', courseId: id === '*' ? null : id }
  if (kind === 'continue') return { kind: 'continue', journeyId: id }
  if (kind === 'start') return { kind: 'start', courseId: id }
  return { kind: 'none' }
}

export function WhereTo() {
  const prefs = useSettings((s) => s.journeys)
  const units = useSettings((s) => s.units)
  const chosen = useJourneyChoice()
  const journeys = useRideableJourneys()
  const everest = useEverest()
  const routes = useLiveQuery(() => routeJourneys().catch(() => []), [], [])
  // a ride with no journey goes round the rider's flat course, with Map on Strava on
  const flat = prefs.gps ? flatCourseForBuild(prefs.flatCourse, isNative()) : null
  const flatLine = flat ? `No hills: laps of ${flat.name} on Strava’s map.` : 'This ride stays in the pain cave.'
  if (!prefs.enabled) {
    const nowhere = (chosen ?? (prefs.mode === 'none' ? { kind: 'none' } : null))?.kind === 'none'
    return (
      <div className="flex flex-col gap-1.5 rounded-2xl border border-line bg-panel px-5 py-3" data-testid="where-to-off">
        <label className="flex flex-wrap items-center gap-3 text-sm">
          <span className="flex items-center gap-2 font-semibold">
            <MapPinned className="size-4 text-accent" aria-hidden /> Where to?
          </span>
          <Select
            value={nowhere ? 'none' : 'drop:*'}
            onChange={(e) => chooseJourney(e.target.value === 'none' ? { kind: 'none' } : { kind: 'drop', courseId: null })}
            className="min-w-0 max-w-full flex-1 sm:max-w-md"
            data-testid="where-to-select"
          >
            <option value="drop:*">Somewhere random, for the view</option>
            <option value="none">{flat ? `Flat: ${flat.name}` : 'Nowhere: no map'}</option>
          </Select>
        </label>
        <p className="text-xs text-ink-dim">
          {nowhere ? flatLine : 'A famous road to ride along. Nothing is kept: no journey, and no map on Strava.'}{' '}
          <Link to="/settings" search={{ tab: 'journeys' }} className="text-accent underline underline-offset-2">
            Turn on Journeys
          </Link>{' '}
          to choose where and keep going.
        </p>
      </div>
    )
  }
  // the same default the route card shows and the ride takes (journeys/ride.ts)
  const value = encode(chosen ?? shownDefault(prefs, journeys))
  // Everest picked, and a piece of the outfit since taken off
  const off = isEverest(decode(value)) && everest.open ? everestOff(everest) : null
  const km = (m: number) => `${formatLongDistance(m, units, 0)} ${distanceUnit(units)}`
  const meta = (() => {
    const c = decode(value)
    if (c.kind === 'drop' && c.courseId) return CATALOGUE.find((m) => m.id === c.courseId)?.blurb
    if (c.kind === 'drop') return 'A famous start, picked at random: the Stelvio, Shibuya, the Golden Gate…'
    if (c.kind === 'start') return CATALOGUE.find((m) => m.id === c.courseId)?.blurb ?? 'Your route, ridden as a journey: distance from your watts, picking up where you stop.'
    if (c.kind === 'continue') {
      const j = journeys.find((x) => x.id === c.journeyId)
      if (j?.loop) return `Carries on ${km(j.progressM)} into the lap, where your last ride stopped.`
      return j ? `Day ${j.rides.length + 1}. ${km(j.progressM)} of ${km(j.lengthM)} so far.` : undefined
    }
    return flatLine
  })()

  return (
    <div className="flex flex-col gap-1.5 rounded-2xl border border-line bg-panel px-5 py-3" data-testid="where-to">
      <label className="flex flex-wrap items-center gap-3 text-sm">
        <span className="flex items-center gap-2 font-semibold">
          <MapPinned className="size-4 text-accent" aria-hidden /> Where to?
        </span>
        <Select value={value} onChange={(e) => chooseJourney(decode(e.target.value))} className="min-w-0 max-w-full flex-1 sm:max-w-md" data-testid="where-to-select">
          <option value="drop:*">Somewhere random</option>
          <optgroup label="Drop me at">
            {DROPS.map((d) => (
              <option key={d.id} value={`drop:${d.id}`}>
                {d.name} · {km(d.lengthM)}
              </option>
            ))}
          </optgroup>
          {journeys.length > 0 && (
            <optgroup label="Carry on">
              {journeys.map((j) => (
                <option key={j.id} value={`continue:${j.id}`}>
                  {j.loop ? `${j.name} · from ${km(j.progressM)} of a ${km(j.lengthM)} lap` : `${j.name} · ${km(j.progressM)} of ${km(j.lengthM)}`}
                </option>
              ))}
            </optgroup>
          )}
          <optgroup label="Nature routes">
            {NATURE.filter((n) => n.summit).map((n) => (
              <option key={n.id} value={`drop:${n.id}`} disabled={!everest.open}>
                {n.name} · {everest.open ? `${km(n.lengthM)} there and back` : 'earn the mountaineer’s outfit first'}
              </option>
            ))}
            {NATURE.filter((n) => !n.summit).map((n) => (
              <option key={n.id} value={`start:${n.id}`}>
                {n.name} · {km(n.lengthM)} a lap
              </option>
            ))}
          </optgroup>
          <optgroup label="Start a journey">
            {GRAND.map((g) => (
              <option key={g.id} value={`start:${g.id}`}>
                {g.name} · {km(g.lengthM)}
              </option>
            ))}
          </optgroup>
          {routes.length > 0 && (
            <optgroup label="Your routes">
              {routes.map((r) => (
                <option key={r.id} value={`start:${r.id}`}>
                  {r.name} · {km(r.lengthM)}
                </option>
              ))}
            </optgroup>
          )}
          <option value="none">{flat ? `Flat: ${flat.name}` : 'Nowhere: no journey'}</option>
        </Select>
      </label>
      {off ? (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm" role="status" data-testid="everest-off">
          <span>
            {off} Everest needs all five pieces on.
          </span>
          <Button size="sm" onClick={() => void wearEverestKit()}>
            <Shirt className="size-4" /> Put it on
          </Button>
        </div>
      ) : (
        meta && <p className="text-xs text-ink-dim">{meta}</p>
      )}
    </div>
  )
}
