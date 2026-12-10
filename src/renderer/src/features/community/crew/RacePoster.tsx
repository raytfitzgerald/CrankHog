// The crew's race as a poster across the top of the Home tab: the bike
// course drawn along its foot as a pixel skyline, the name big, a flip clock
// counting down to the start, the legs as one bar (swim, bike, run, each as
// long as it is, give or take, so a swim still shows), the day's weather and
// the faces of everyone who's in. Under it, the race briefing: cutoffs, the
// wetsuit rule, aid stations and what's worth knowing (with the race week and
// packing lists after them, crew/RaceLists.tsx).
import { useEffect, useRef } from 'react'
import { Bike, Clock, Droplets, Flag, Footprints, Info, Moon, Sun, Waves, Wind } from 'lucide-react'
import type { CrewRace, RaceEntry } from '@cloud/crew-race'
import { nightAt } from '@core/avatar/figure'
import { drawSkyline, SKYLINE_H, SKYLINE_W } from '@core/crew-race/scenes'
import { isTriathlon, RACE_KIND_LABEL } from '@core/crew-race/types'
import { displayTempC, distanceUnit, formatLongDistance, tempUnit, type UnitSystem } from '@core/units'
import { bikeRoute, runRoute, swimRoute } from '../../../community/crew-race'
import { useSettings } from '../../../stores/settings'
import { cn } from '../../../ui/cn'
import { LiveFigure } from './LiveFigure'
import { paintArt } from './figure-loop'
import { swimDistance } from './format'

function Tile({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative min-w-[2.6ch] rounded-lg bg-night px-2 py-1 text-center font-display text-3xl font-bold tabular-nums text-board sm:text-4xl">
        {value}
        <span className="absolute inset-x-0 top-1/2 h-px bg-board/25" aria-hidden />
      </div>
      <span className="eyebrow text-ink-faint">{label}</span>
    </div>
  )
}

/** Days, hours and minutes to the start, as flip tiles; "Race day" and "Raced" once it's on or gone. */
function FlipClock({ startsAt, now }: { startsAt: number; now: number }) {
  const left = startsAt - now
  if (left <= 0) return <div className="rounded-lg bg-night px-3 py-2 font-display text-3xl font-bold text-board">{left > -12 * 3_600_000 ? 'Race day' : 'Raced'}</div>
  const days = Math.floor(left / 86_400_000)
  const hours = Math.floor((left % 86_400_000) / 3_600_000)
  const minutes = Math.floor((left % 3_600_000) / 60_000)
  return (
    <div className="flex items-start gap-1.5" data-testid="race-countdown" role="timer" aria-live="off" aria-label={`${days} days, ${hours} hours and ${minutes} minutes to the start`}>
      <Tile value={String(days)} label="days" />
      <span className="pt-2 font-display text-2xl text-ink-faint">:</span>
      <Tile value={String(hours).padStart(2, '0')} label="hrs" />
      <span className="pt-2 font-display text-2xl text-ink-faint">:</span>
      <Tile value={String(minutes).padStart(2, '0')} label="min" />
    </div>
  )
}

const dist = (m: number, units: UnitSystem) => `${formatLongDistance(m, units)} ${distanceUnit(units)}`

/** The legs as one bar, each as long as its share of the race (a swim never thinner than a fifth). */
function LegsBar({ race }: { race: CrewRace }) {
  const units = useSettings((s) => s.units)
  const i = race.info
  const legs = [
    isTriathlon(race.kind) ? { key: 'swim', icon: <Waves className="size-4" />, m: swimRoute(race)?.distanceM ?? i.swim?.distanceM ?? 0, label: 'Swim', sub: i.swim?.venue } : null,
    { key: 'bike', icon: <Bike className="size-4" />, m: bikeRoute(race)?.distanceM ?? i.bike?.distanceM ?? 0, label: 'Bike', sub: i.bike?.terrain },
    isTriathlon(race.kind) ? { key: 'run', icon: <Footprints className="size-4" />, m: runRoute(race)?.distanceM ?? i.run?.distanceM ?? 0, label: 'Run', sub: i.run?.terrain } : null,
  ].filter((l): l is { key: string; icon: React.ReactElement; m: number; label: string; sub: string | null | undefined } => l !== null)
  const total = legs.reduce((s, l) => s + l.m, 0)
  if (legs.every((l) => l.m === 0) && legs.length === 1) return null
  return (
    // a container: side by side where there's room for each leg's words, one over the other on a phone
    <div className="@container">
      <div className="flex flex-col gap-1 @lg:flex-row @lg:items-stretch" data-testid="race-legs">
        {legs.map((l, n) => (
          <div key={l.key} className="flex min-w-0 items-stretch gap-1" style={{ flexGrow: total > 0 ? Math.max(0.2, l.m / total) : 1, flexBasis: 0 }}>
            {n > 0 && <span className="hidden w-1 shrink-0 rounded-full bg-line-strong @lg:block" title={`T${n}`} aria-hidden />}
            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-line bg-panel px-3 py-2">
              <span className="text-ink-dim">{l.icon}</span>
              <div className="min-w-0">
                <div className="truncate font-display text-lg font-semibold leading-tight tabular-nums">{l.m > 0 ? (l.key === 'swim' ? swimDistance(l.m, units === 'imperial') : dist(l.m, units)) : l.label}</div>
                <div className="truncate text-xs text-ink-dim">{[l.m > 0 ? l.label : null, l.sub].filter(Boolean).join(' · ')}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function Weather({ race, night }: { race: CrewRace; night: number }) {
  const units = useSettings((s) => s.units)
  const w = race.info.weather
  if (!w) return null
  const t = (c: number) => `${Math.round(displayTempC(c, units))} ${tempUnit(units)}`
  const chips = [
    w.highC != null || w.lowC != null ? { icon: night >= 0.75 ? <Moon className="size-3.5" /> : <Sun className="size-3.5" />, text: [w.highC != null ? `${t(w.highC)} high` : null, w.lowC != null ? `${t(w.lowC)} low` : null].filter(Boolean).join(' · ') } : null,
    isTriathlon(race.kind) && w.waterC != null ? { icon: <Droplets className="size-3.5" />, text: `Water ${t(w.waterC)}` } : null,
    w.wind ? { icon: <Wind className="size-3.5" />, text: w.wind } : null,
  ].filter((c): c is { icon: React.ReactElement; text: string } => c !== null)
  return (
    <div className="flex flex-wrap gap-2">
      {chips.map((c) => (
        <span key={c.text} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-panel px-2.5 py-1 text-xs">
          {c.icon}
          {c.text}
        </span>
      ))}
    </div>
  )
}

/** Everyone who's in, as a row of pixel heads. */
function WhoIsIn({ entries, me }: { entries: readonly RaceEntry[]; me: string | null }) {
  if (entries.length === 0) return <span className="text-sm text-ink-dim">Nobody’s in yet.</span>
  return (
    <div className="flex items-center gap-2">
      <div className="flex -space-x-2">
        {entries.slice(0, 10).map((e) => (
          <LiveFigure key={e.userId} card={e.avatar} seed={e.userId} crop="head" title={e.userId === me ? 'You' : e.name} className="rounded-lg border-2 border-panel bg-panel-2" style={{ width: 32, height: 32 }} />
        ))}
      </div>
      <span className="text-sm text-ink-dim">
        {entries.length} {entries.length === 1 ? 'rider' : 'riders'} in
      </span>
    </div>
  )
}

export function RacePoster({ race, entries, me, now }: { race: CrewRace; entries: readonly RaceEntry[]; me: string | null; now: number }) {
  const canvas = useRef<HTMLCanvasElement | null>(null)
  const night = nightAt(new Date(now))
  const route = bikeRoute(race)
  useEffect(() => {
    if (route) paintArt(canvas.current, drawSkyline(route.profile, night, race.info.bike?.aidStationsKm ?? []))
  }, [route, night, race.info.bike?.aidStationsKm])
  // the day as the race has it, and its start in the race's own time (from its facts) rather than this rider's clock
  const day = new Date(`${race.raceOn}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
  // where the race is, with its zone named (a race without a zone kept its start in its owner's)
  const start = new Date(race.startsAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', timeZone: race.info.timeZone ?? undefined, timeZoneName: 'short' })
  const when = `${day} · ${start} start`
  return (
    <div className="relative overflow-hidden rounded-2xl border border-line bg-panel-2" data-testid="race-poster">
      {route && (
        <canvas
          ref={canvas}
          width={SKYLINE_W}
          height={SKYLINE_H}
          className="pointer-events-none absolute inset-x-0 bottom-0 w-full"
          style={{ imageRendering: 'pixelated', aspectRatio: `${SKYLINE_W} / ${SKYLINE_H}` }}
          aria-hidden
        />
      )}
      <div className={cn('relative space-y-4 p-5', route && 'pb-[max(5rem,15%)]')}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="eyebrow text-ink-dim">
              {RACE_KIND_LABEL[race.kind]}
              {race.info.location ? ` · ${race.info.location}` : ''}
            </div>
            <h2 className="font-display text-4xl font-bold leading-none sm:text-5xl" data-testid="race-name-shown">
              {race.name}
            </h2>
            <div className="mt-1 text-sm text-ink-dim">{when}</div>
          </div>
          <FlipClock startsAt={race.startsAt} now={now} />
        </div>
        <LegsBar race={race} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Weather race={race} night={night} />
          <WhoIsIn entries={entries} me={me} />
        </div>
      </div>
    </div>
  )
}

/** The race briefing: cutoffs, the wetsuit rule, aid stations, and what's worth knowing; `extra` tiles go after them. */
export function Briefing({ race, extra = [] }: { race: CrewRace; extra?: React.ReactNode[] }) {
  const units = useSettings((s) => s.units)
  const i = race.info
  const items = [
    i.swim?.wetsuit ? { icon: <Waves className="size-4" />, text: `Wetsuit: ${i.swim.wetsuit}` } : null,
    i.bike?.cutoff ? { icon: <Clock className="size-4" />, text: `Bike cutoff: ${i.bike.cutoff}` } : null,
    i.run?.cutoff ? { icon: <Clock className="size-4" />, text: `Run cutoff: ${i.run.cutoff}` } : null,
    i.bike?.aidStationsKm.length
      ? { icon: <Flag className="size-4" />, text: `Bike aid stations at ${i.bike.aidStationsKm.map((k) => (units === 'imperial' ? Math.round(k / 1.609344) : Math.round(k))).join(', ')} ${distanceUnit(units)}` }
      : null,
    ...i.notes.map((n) => ({ icon: <Info className="size-4" />, text: n })),
  ].filter((x): x is { icon: React.ReactElement; text: string } => x !== null)
  if (items.length === 0 && extra.length === 0) return null
  return (
    <ul className="grid gap-2 sm:grid-cols-2" data-testid="race-briefing">
      {items.map((x) => (
        <li key={x.text} className="flex items-start gap-2 rounded-xl border border-line bg-panel-2/60 px-3 py-2 text-sm">
          <span className="mt-0.5 text-ink-dim">{x.icon}</span>
          <span>{x.text}</span>
        </li>
      ))}
      {extra}
    </ul>
  )
}
