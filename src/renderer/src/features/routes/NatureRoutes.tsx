import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from '@tanstack/react-router'
import { Bike, ListChecks, Repeat, Timer } from 'lucide-react'
import type { JourneyMeta } from '@core/journeys/course'
import { lapsRidden } from '@core/journeys/progress'
import { distanceUnit, formatElevation, type UnitSystem } from '@core/units'
import { useCourseOutline } from '../../community/course-outline'
import { NATURE } from '../../journeys/catalogue'
import { rideOnNatureRoute } from '../../journeys/nature'
import { loopJourney } from '../../journeys/repo'
import { formatKm } from '../../routes/format'
import { useRide } from '../../stores/ride'
import { useSettings } from '../../stores/settings'
import { Button } from '../../ui/Button'
import { Dialog } from '../../ui/Dialog'
import type { RideChoice } from '../ride/setup'
import type { Notice } from './RouteDetailDialog'

// Roads made up for CrankHog through made-up country, with nothing but nature in it (Jackson, December 2026: "a mountain
// loop around a fictional location"; more to come). Ridden as journeys, so opening one leads to the kinds of ride a
// journey can be: free, for time or a workout.

const dist = (m: number, units: UnitSystem, digits = 1) => `${formatKm(m, digits, units)} ${distanceUnit(units)}`

/** The road's shape, drawn like a flat course's. */
function RoadShape({ id, name, height, stroke = 2 }: { id: string; name: string; height: number; stroke?: number }) {
  const outline = useCourseOutline(id)
  return (
    <svg viewBox="0 0 64 64" className="mx-auto block" style={{ height }} role="img" aria-label={`The shape of ${name}`}>
      {outline && (
        <polyline points={outline.map(([x, y]) => `${(4 + x * 56).toFixed(1)},${(4 + y * 56).toFixed(1)}`).join(' ')} fill="none" stroke="var(--color-speed)" strokeWidth={stroke} strokeLinejoin="round" strokeLinecap="round" />
      )}
    </svg>
  )
}

export function NatureRoutes({ onNotice }: { onNotice: (n: Notice) => void }) {
  const units = useSettings((s) => s.units)
  const [open, setOpen] = useState<JourneyMeta | null>(null)
  return (
    <section className="mb-8" data-testid="nature-routes">
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="text-sm font-semibold text-ink-dim">Nature routes</h2>
        <span className="text-xs text-ink-faint">Roads through wild country that isn’t on any map, made for the 3D view.</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {NATURE.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setOpen(c)}
            className="group flex flex-col rounded-2xl border border-line bg-panel p-4 text-left transition-colors hover:border-line-strong hover:bg-panel-2"
            data-testid="nature-route-card"
          >
            <div className="h-24 w-full rounded-lg bg-panel-2 p-2 group-hover:bg-panel-3">
              <RoadShape id={c.id} name={c.name} height={80} />
            </div>
            <div className="mt-3 font-semibold leading-snug">{c.name}</div>
            <div className="mt-1 text-xs text-ink-dim">
              {dist(c.lengthM, units)} a lap · ↑ {formatElevation(c.gainM, units)}
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              <span className="flex items-center gap-1 rounded bg-panel-3 px-1.5 py-0.5 text-[10px] text-ink-dim">
                <Repeat className="size-3" aria-hidden /> Loop
              </span>
            </div>
          </button>
        ))}
      </div>
      {open && <NatureRouteDialog course={open} onClose={() => setOpen(null)} onNotice={onNotice} />}
    </section>
  )
}

function NatureRouteDialog({ course, onClose, onNotice }: { course: JourneyMeta; onClose: () => void; onNotice: (n: Notice) => void }) {
  const navigate = useNavigate()
  const units = useSettings((s) => s.units)
  const terrain = useSettings((s) => s.journeys.terrain)
  const riding = useRide((s) => s.active)
  const journey = useLiveQuery(() => loopJourney(course.id), [course.id], null)
  const [busy, setBusy] = useState(false)

  const ride = async (kind: Exclude<RideChoice, 'route'>) => {
    setBusy(true)
    try {
      await rideOnNatureRoute(course.id)
      onClose()
      await (kind === 'workout' ? navigate({ to: '/workouts' }) : navigate({ to: '/ride', search: { choose: kind } }))
    } catch (e) {
      onNotice({ tone: 'bad', text: e instanceof Error ? e.message : String(e) })
      onClose()
    } finally {
      setBusy(false)
    }
  }
  const off = busy || riding
  const why = riding ? 'Finish the ride in progress first' : undefined

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={course.name} description={course.blurb} className="w-[min(640px,calc(100vw-32px))]">
      <div className="space-y-4" data-testid="nature-route-detail">
        <div className="h-64 rounded-xl border border-line bg-panel-2/40 p-4">
          <RoadShape id={course.id} name={course.name} height={224} stroke={1.4} />
        </div>
        <p className="text-sm text-ink-dim">
          A lap is {dist(course.lengthM, units)} with {formatElevation(course.gainM, units)} of climbing, and the road goes on into the next one.{' '}
          {terrain === 'flat' ? 'Terrain is set to Flat in Settings → Journeys, so its hills won’t slow you down.' : 'In Road, the trainer follows its climbs and descents.'}
        </p>
        {journey && journey.rides.length > 0 && (
          <p className="text-sm text-ink-dim" data-testid="nature-route-progress">
            You’ve ridden {lapsRidden(journey).toFixed(1)} laps. Your next ride carries on {dist(journey.progressM, units)} into the lap.
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
          <Button variant="primary" disabled={off} title={why} onClick={() => void ride('free')} data-testid="nature-route-free">
            <Bike className="size-4" /> Free ride
          </Button>
          <Button disabled={off} title={why} onClick={() => void ride('time')} data-testid="nature-route-time">
            <Timer className="size-4" /> Ride for time
          </Button>
          <Button disabled={off} title={why} onClick={() => void ride('workout')} data-testid="nature-route-workout">
            <ListChecks className="size-4" /> Pick a workout
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
