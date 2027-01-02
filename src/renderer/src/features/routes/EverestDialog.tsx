import { useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Check, Circle, Lock, Mountain, MountainSnow, Shirt } from 'lucide-react'
import type { JourneyCourse, JourneyMeta } from '@core/journeys/course'
import { SUMMIT_HOURS, SUMMIT_WKG } from '@core/journeys/expedition'
import { distanceUnit, formatElevation } from '@core/units'
import { loadCourse } from '../../journeys/catalogue'
import { rideEverest, wearEverestKit } from '../../journeys/everest'
import { useEverest, useOutfitProgress } from '../../journeys/use-everest'
import { formatKm } from '../../routes/format'
import { useRide } from '../../stores/ride'
import { useWardrobe } from '../../wardrobe/store'
import { placeLabels } from '../journeys/place-labels'
import { useSettings } from '../../stores/settings'
import { Button } from '../../ui/Button'
import { Dialog } from '../../ui/Dialog'
import type { Notice } from './RouteDetailDialog'

export function ProgressBar({ share }: { share: number }) {
  return (
    <span className="block h-1.5 overflow-hidden rounded-full bg-panel-3">
      <span className="block h-full rounded-full bg-accent" style={{ width: `${share * 100}%` }} />
    </span>
  )
}

/** Which places are named on the picture first, as there isn't room for all of them. */
const NAMES = ['The summit', 'Base Camp', 'South Col', 'Camp 2', 'Khumbu Icefall', 'Camp 3', 'Hillary Step', 'Camp 1', 'Lhotse Face', 'The Balcony', 'Yellow Band', 'South Summit']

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
  const top0 = course?.summit?.atM ?? 0
  const marks = placeLabels(
    (labels && course?.summit ? course.milestones.filter((m) => m.kind !== 'halfway') : []).map((m) => ({ ...m, x: x(m.atM), y: y(pts.find((p) => p.distM >= m.atM)?.ele ?? high) })),
    // the line itself is kept clear, a point every few pixels of it
    { w: W, h: H, rank: (m) => (NAMES.indexOf(m.name) + 1 || 99) + (m.atM > top0 ? 0.5 : 0), prefer: (m) => m.atM <= top0, keep: pts.filter((_, i) => i % 3 === 0).map((p) => [x(p.distM), y(p.ele)] as const) },
  )
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block max-w-full shrink-0" style={{ height }} role="img" aria-label="The climb from the side, up and back down">
      {line && <polyline points={line} fill="none" stroke="var(--color-speed)" strokeWidth={labels ? 2 : 2.5} strokeLinejoin="round" strokeLinecap="round" />}
      {marks.map((m) => (
        <g key={`${m.name}-${m.atM}`}>
          {(m.atM <= top0 || m.label) && <circle cx={m.x} cy={m.y} r={3} fill="var(--color-accent)" />}
          {m.label && (
            <text x={m.label.x} y={m.label.y} textAnchor={m.label.end ? 'end' : 'start'} fontSize={12} fill="var(--color-ink-dim)">
              {m.name}
            </text>
          )}
        </g>
      ))}
    </svg>
  )
}

/** Everest's window: what opens it, the outfit to put on, or the climb (Jackson's picks from the mockups, January 2027). */
export function EverestDialog({ course, onClose, onNotice, onTuskhorn }: { course: JourneyMeta; onClose: () => void; onNotice: (n: Notice) => void; /** Opens the Tuskhorn Loop's window, where the outfit is earned. */ onTuskhorn: () => void }) {
  const navigate = useNavigate()
  const units = useSettings((s) => s.units)
  const riding = useRide((s) => s.active)
  const standing = useEverest()
  const outfit = useOutfitProgress()
  const unlocked = useWardrobe((s) => s.unlocks.unlocked)
  // only what's still to be earned there
  const prizes = [
    !unlocked.has('jersey.summit') && 'Reach the summit to earn the summit suit.',
    !unlocked.has('bits.prayer-flags') && 'Get back down to Base Camp in the same ride to earn prayer flags for your bike.',
  ].filter((p) => p !== false)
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
        <div className="rounded-xl border border-line-strong p-4">
          {!standing.open ? (
            <div className="space-y-2" data-testid="everest-locked">
              <div className="flex items-center gap-2 font-semibold">
                <Lock className="size-4 text-ink-dim" aria-hidden /> Earn the mountaineer’s outfit first
              </div>
              <p className="text-sm text-ink-dim">{outfit.rule}.</p>
              <ProgressBar share={outfit.share} />
              {outfit.line && <p className="tabular text-sm text-ink-dim">{outfit.line}</p>}
              <Button onClick={onTuskhorn} data-testid="everest-tuskhorn">
                <MountainSnow className="size-4" /> Open the Tuskhorn Loop
              </Button>
            </div>
          ) : (
            <div className={`flex flex-wrap justify-between gap-4 ${standing.ready ? 'items-center' : 'items-end'}`}>
              {standing.ready ? (
                <p className="flex items-center gap-2 text-sm">
                  <Check className="size-4 text-good" aria-hidden /> The whole outfit is on
                </p>
              ) : (
                <div className="space-y-2 text-sm">
                  <p className="font-semibold">All five pieces have to be on up here</p>
                  <ul className="space-y-1" data-testid="everest-kit">
                  {standing.kit.map((k) => (
                    <li key={k.slot} className="flex items-center gap-2">
                      {k.on ? <Check className="size-4 text-good" aria-label="On" /> : <Circle className="size-4 p-0.5 text-warn" aria-label="Not on" />} {k.name}
                    </li>
                  ))}
                  </ul>
                </div>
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
        <div className="rounded-xl border border-line bg-panel-2/40 p-4">
          <MountainShape id={course.id} height={190} labels />
        </div>
        <p className="text-sm text-ink-dim">
          It’s {formatKm(course.lengthM, 1, units)} {distanceUnit(units)} there and back, with {formatElevation(course.gainM, units)} to climb: the real mountain’s own distance and height. The top is about {SUMMIT_HOURS} hours
          away at {SUMMIT_WKG} W/kg, sooner if you push harder. Every climb starts at Base Camp.
        </p>
        {prizes.length > 0 ? (
          <ul className="space-y-1 text-sm text-ink-dim" data-testid="everest-prizes">
            {prizes.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-dim">You’ve earned the summit suit and the prayer flags. Now it’s you against your own time to the top.</p>
        )}
      </div>
    </Dialog>
  )
}
