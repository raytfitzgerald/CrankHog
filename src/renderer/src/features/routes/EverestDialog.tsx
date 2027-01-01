import { useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Check, Circle, Lock, Mountain, Shirt } from 'lucide-react'
import type { JourneyCourse, JourneyMeta } from '@core/journeys/course'
import { SUMMIT_HOURS, SUMMIT_WKG } from '@core/journeys/expedition'
import { distanceUnit, formatElevation } from '@core/units'
import { itemById, progressLabel, unlockLabel } from '@core/wardrobe'
import { loadCourse } from '../../journeys/catalogue'
import { rideEverest, wearEverestKit } from '../../journeys/everest'
import { useEverest } from '../../journeys/use-everest'
import { formatKm } from '../../routes/format'
import { useRide } from '../../stores/ride'
import { useSettings } from '../../stores/settings'
import { useWardrobe } from '../../wardrobe/store'
import { Button } from '../../ui/Button'
import { Dialog } from '../../ui/Dialog'
import type { Notice } from './RouteDetailDialog'

const OUTFIT = itemById('helmet.mountaineer')!

/** How near the outfit is to being earned: what it takes, and the rider's share of it, 0 to 1. */
export function useOutfitProgress(): { rule: string; line: string | null; share: number } {
  const units = useSettings((s) => s.units)
  const p = useWardrobe((s) => s.unlocks.progress[OUTFIT.id])
  return { rule: unlockLabel(OUTFIT.unlock, units), line: p ? progressLabel(OUTFIT.unlock, p, units) : null, share: p ? Math.min(1, p.value / p.target) : 0 }
}

export function ProgressBar({ share }: { share: number }) {
  return (
    <span className="block h-1.5 overflow-hidden rounded-full bg-panel-3">
      <span className="block h-full rounded-full bg-accent" style={{ width: `${share * 100}%` }} />
    </span>
  )
}

/** The mountain from the side, up and back down, as the ride climbs it. */
export function MountainShape({ id, height, labels = false }: { id: string; height: number; labels?: boolean }) {
  const [course, setCourse] = useState<JourneyCourse | null>(null)
  useEffect(() => {
    let live = true
    void loadCourse(id)
      .then((c) => live && setCourse(c))
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [id])
  const W = labels ? 560 : 64
  const H = labels ? 190 : 64
  const top = labels ? 34 : 8
  const pts = course?.route.profile ?? []
  const low = pts[0]?.ele ?? 0
  const high = course?.summit?.ele ?? low + 1
  const x = (m: number) => 2 + (m / (course?.lengthM ?? 1)) * (W - 4)
  const y = (e: number) => H - 6 - ((e - low) / (high - low)) * (H - 6 - top)
  const line = pts.filter((_, i) => i % (labels ? 8 : 60) === 0 || i === pts.length - 1).map((p) => `${x(p.distM).toFixed(1)},${y(p.ele).toFixed(1)}`).join(' ')
  const marks = labels && course?.summit ? course.milestones.filter((m) => m.atM <= course.summit!.atM) : []
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block max-w-full shrink-0" style={{ height }} role="img" aria-label="The climb from the side, up and back down">
      {line && <polyline points={line} fill="none" stroke="var(--color-speed)" strokeWidth={labels ? 2 : 2.5} strokeLinejoin="round" strokeLinecap="round" />}
      {marks.map((m) => {
        const e = pts.find((p) => p.distM >= m.atM)?.ele ?? high
        const peak = m.atM >= course!.summit!.atM - 1
        return (
          <g key={m.name}>
            <circle cx={x(m.atM)} cy={y(e)} r={3} fill="var(--color-accent)" />
            {/* the names stand on the open side of the slope; the crowded ones near the top are in the list of the ride itself */}
            {(peak || ['Khumbu Icefall', 'Camp 2', 'Lhotse Face', 'South Col'].includes(m.name)) && (
              <text x={x(m.atM) + (peak ? 0 : -7)} y={y(e) + (peak ? -10 : -6)} textAnchor={peak ? 'middle' : 'end'} fontSize={12} fill="var(--color-ink-dim)">
                {m.name}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

/** Everest's window: what opens it, the outfit to put on, or the climb (Jackson's picks from the mockups, January 2027). */
export function EverestDialog({ course, onClose, onNotice }: { course: JourneyMeta; onClose: () => void; onNotice: (n: Notice) => void }) {
  const navigate = useNavigate()
  const units = useSettings((s) => s.units)
  const riding = useRide((s) => s.active)
  const standing = useEverest()
  const outfit = useOutfitProgress()
  const [busy, setBusy] = useState(false)

  const run = (what: () => Promise<void>) => async () => {
    setBusy(true)
    try {
      await what()
    } catch (e) {
      onNotice({ tone: 'bad', text: e instanceof Error ? e.message : String(e) })
      onClose()
    } finally {
      setBusy(false)
    }
  }
  const climb = run(async () => {
    await rideEverest()
    onClose()
    await navigate({ to: '/ride', search: { choose: 'free' } })
  })

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={course.name} description={course.blurb} className="w-[min(640px,calc(100vw-32px))]">
      <div className="space-y-4" data-testid="everest-detail">
        <div className="rounded-xl border border-line bg-panel-2/40 p-4">
          <MountainShape id={course.id} height={190} labels />
        </div>
        <p className="text-sm text-ink-dim">
          It’s {formatKm(course.lengthM, 1, units)} {distanceUnit(units)} there and back, with {formatElevation(course.gainM, units)} to climb: the real mountain’s own distance and height. The top is about {SUMMIT_HOURS} hours
          away at {SUMMIT_WKG} W/kg, sooner if you push harder. Every climb starts at Base Camp.
        </p>
        <ul className="space-y-1 text-sm text-ink-dim">
          <li>Reach the summit to earn the summit suit.</li>
          <li>Get back down to Base Camp in the same ride to earn prayer flags for your bike.</li>
        </ul>
        <div className="border-t border-line pt-4">
          {!standing.open ? (
            <div className="space-y-2" data-testid="everest-locked">
              <div className="flex items-center gap-2 font-semibold">
                <Lock className="size-4 text-ink-dim" aria-hidden /> Earn the mountaineer’s outfit first
              </div>
              <p className="text-sm text-ink-dim">{outfit.rule}.</p>
              <ProgressBar share={outfit.share} />
              {outfit.line && <p className="tabular text-sm text-ink-dim">{outfit.line}</p>}
            </div>
          ) : (
            <div className="flex flex-wrap items-end justify-between gap-4">
              {standing.ready ? (
                <p className="flex items-center gap-2 text-sm">
                  <Check className="size-4 text-good" aria-hidden /> The whole outfit is on
                </p>
              ) : (
                <ul className="space-y-1 text-sm" data-testid="everest-kit">
                  {standing.kit.map((k) => (
                    <li key={k.slot} className="flex items-center gap-2">
                      {k.on ? <Check className="size-4 text-good" aria-label="On" /> : <Circle className="size-4 p-0.5 text-warn" aria-label="Not on" />} {k.name}
                    </li>
                  ))}
                </ul>
              )}
              {standing.ready ? (
                <Button variant="primary" disabled={busy || riding} title={riding ? 'Finish the ride in progress first' : undefined} onClick={() => void climb()} data-testid="everest-climb">
                  <Mountain className="size-4" /> Climb
                </Button>
              ) : (
                <Button variant="primary" disabled={busy} onClick={() => void run(wearEverestKit)()} data-testid="everest-wear">
                  <Shirt className="size-4" /> Put it all on
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </Dialog>
  )
}
