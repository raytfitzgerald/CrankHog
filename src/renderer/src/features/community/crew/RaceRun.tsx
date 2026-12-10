// Run the race, as it would look on TV: a camera following the leaders along
// the bike course in Pixel Road style (aid station tents, trees, the arches),
// every rider who shares a prediction on their bike at that pace; a timing
// tower with places and gaps; the whole course along the foot with everyone's
// dot and the camera's view marked; and the finish pen, where riders step off
// their bikes as they finish, in order. The course's rhythm (slower up the
// climbs) comes from one model ride over it, stretched to each rider's
// predicted time. Play runs the race in about fifteen seconds; the slider
// scrubs it. Under Reduce Motion nothing plays by itself.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import type { CrewRace, RaceEntry } from '@cloud/crew-race'
import { cardLook } from '@core/avatar/card'
import { nightAt } from '@core/avatar/figure'
import { formatSplit } from '@core/crew-race/book'
import { predictSplit } from '@core/crew-race/predict'
import { cameraWindow, courseHeights, distanceAt, drawRider, drawRoadView, drawSkyline, HILLS_H, HILLS_W, roadWindow, SKYLINE_H, SKYLINE_W, timeAt } from '@core/crew-race/scenes'
import { distanceUnit, formatLongDistance } from '@core/units'
import { bikeRoute } from '../../../community/crew-race'
import { useSettings } from '../../../stores/settings'
import { Button } from '../../../ui/Button'
import { cn } from '../../../ui/cn'
import { useReducedMotion } from '../../../ui/use-reduced-motion'
import { WARDROBE_ACCENT } from '../../../wardrobe/store'
import { figureImage } from './avatar-image'
import { paintArt } from './CrewBanner'
import { signedTime } from './format'

/** A whole race plays in this long. */
const PLAY_MS = 15_000
/** The rider whose model ride sets the course's rhythm: the shape of it, not anyone's time. */
const REFERENCE = { ftpW: 250, weightKg: 75, bikeKg: 8.5, cda: 0.32 }

/** Each name tag's row, so tags of riders close together stack rather than sit on each other. */
function labelRows<T extends { x: number }>(placed: readonly T[]): { r: T; row: number }[] {
  const out: { r: T; row: number }[] = []
  for (const r of [...placed].sort((a, b) => a.x - b.x)) {
    let row = 0
    while (out.some((o) => o.row === row && Math.abs(o.r.x - r.x) < 44)) row++
    out.push({ r, row })
  }
  return out
}

export function RaceRun({ race, entries, me }: { race: CrewRace; entries: readonly RaceEntry[]; me: string | null }) {
  const canvas = useRef<HTMLCanvasElement | null>(null)
  const strip = useRef<HTMLCanvasElement | null>(null)
  const reduced = useReducedMotion()
  const units = useSettings((s) => s.units)
  const route = bikeRoute(race)
  const night = nightAt(new Date())
  const riders = useMemo(
    () =>
      entries
        .filter((e) => e.card?.line)
        .map((e) => ({ id: e.userId, name: e.userId === me ? 'You' : e.name, avatar: e.avatar, look: cardLook(e.avatar, WARDROBE_ACCENT), predictedS: e.card!.line!.centerS })),
    [entries, me],
  )
  const timeline = useMemo(() => (route ? (predictSplit(route.profile, REFERENCE, { kind: race.kind, bunch: race.bunch, tempC: race.info.weather?.highC ?? null })?.timeline ?? []) : []), [route, race.kind, race.bunch, race.info.weather?.highC])
  const heights = useMemo(() => (route ? courseHeights(route.profile) : null), [route])
  const aid = race.info.bike?.aidStationsKm
  const end = riders.length ? Math.max(...riders.map((r) => r.predictedS)) : 0
  const [t, setT] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)
  // under Reduce Motion the riders start at the finish, in order; otherwise on the line, waiting for Play
  const now = t ?? (reduced ? end : 0)

  // playing: the race clock runs the whole race in PLAY_MS
  const clock = useRef(0)
  useEffect(() => {
    clock.current = now
  })
  useEffect(() => {
    if (!playing || reduced) return
    let raf = 0
    let last = performance.now()
    const step = (at: number) => {
      const next = Math.min(end, clock.current + ((at - last) / PLAY_MS) * end)
      last = at
      clock.current = next
      setT(next)
      if (next >= end) setPlaying(false)
      else raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [playing, reduced, end])

  const lengthM = heights?.lengthM ?? 0
  const at = riders.map((r) => ({ ...r, d: distanceAt(timeline, r.predictedS, now), done: now >= r.predictedS }))
  const out = at.filter((r) => !r.done)
  const leaderM = out.length ? Math.max(...out.map((r) => r.d)) : lengthM
  const cam = cameraWindow(lengthM, leaderM)
  const view = heights ? roadWindow(heights, cam.from, cam.to) : null
  const onRoad = view
    ? out
        .filter((r) => r.d >= cam.from - 50 && r.d <= cam.to + 50)
        .map((r) => {
          const y = view.roadY(r.d)
          const ahead = view.roadY(Math.min(lengthM, r.d + 120))
          return { ...r, x: view.xAt(r.d), y, slope: (y - ahead) / 30 }
        })
        .sort((a, b) => a.d - b.d)
    : []

  useEffect(() => {
    if (!heights || !view) return
    const art = drawRoadView(heights, view, night, aid ?? [])
    for (const r of onRoad) drawRider(art, r.look, r.x, r.y, now * 40, r.slope)
    paintArt(canvas.current, art)
  })
  useEffect(() => {
    if (route) paintArt(strip.current, drawSkyline(route.profile, night, aid ?? []))
  }, [route, night, aid])

  if (!route || !heights || riders.length === 0 || timeline.length < 2) return null

  // the timing tower: finishers in order of time, then everyone still out, furthest first, with their gap
  const leader = out.length ? out.reduce((a, b) => (b.d > a.d ? b : a)) : null
  const gapOf = (r: (typeof at)[number]) => (leader ? timeAt(timeline, r.predictedS, leader.d) - timeAt(timeline, leader.predictedS, leader.d) : 0)
  const finished = at.filter((r) => r.done).sort((a, b) => a.predictedS - b.predictedS)
  const tower = [...finished.map((r) => ({ r, text: formatSplit(r.predictedS, true), done: true })), ...[...out].sort((a, b) => b.d - a.d).map((r) => ({ r, text: r === leader ? `${formatLongDistance(r.d, units)} ${distanceUnit(units)}` : signedTime(gapOf(r)), done: false }))]

  // the commentary: the latest aid station the leader has passed, the gap there; the winner once in
  const checks = (aid?.length ? aid.map((k) => k * 1000) : [0.25, 0.5, 0.75].map((f) => f * lengthM)).filter((d) => d > 0 && d < lengthM)
  const passed = checks
    .map((d) => {
      const times = riders.map((r) => ({ r, s: timeAt(timeline, r.predictedS, d) })).sort((a, b) => a.s - b.s)
      return { d, first: times[0]!, gap: times.length > 1 ? times[1]!.s - times[0]!.s : null }
    })
    .filter((c) => c.first.s <= now)
  const winner = [...riders].sort((a, b) => a.predictedS - b.predictedS)[0]!
  const km = (d: number) => `${formatLongDistance(d, units, 0)} ${distanceUnit(units)}`
  const call = finished.length
    ? `${winner.name} ${winner.name === 'You' ? 'win' : 'wins'} the bike in ${formatSplit(winner.predictedS, true)}.`
    : passed.length
      ? (() => {
          const c = passed.at(-1)!
          const who = c.first.r.name
          return c.gap === null ? `${who} at ${km(c.d)}.` : `${who} ${who === 'You' ? 'lead' : 'leads'} by ${signedTime(c.gap).slice(1)} at ${km(c.d)}.`
        })()
      : 'On the start line.'

  return (
    <div className="space-y-2" data-testid="race-run">
      <div className="relative w-full overflow-hidden rounded-2xl border border-line" style={{ aspectRatio: `${HILLS_W} / ${HILLS_H}` }}>
        <canvas ref={canvas} width={HILLS_W} height={HILLS_H} className="absolute inset-0 size-full" style={{ imageRendering: 'pixelated' }} aria-label={`The race on the bike course: ${call}`} role="img" />
        {labelRows(onRoad).map(({ r, row }) => (
          <span
            key={r.id}
            className={cn('pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded bg-night/80 px-1 text-[10px] font-semibold leading-4 text-board', r.name === 'You' && 'ring-1 ring-accent')}
            style={{ left: `${(r.x / HILLS_W) * 100}%`, top: `${((r.y - 34 - row * 11) / HILLS_H) * 100}%` }}
          >
            {r.name}
          </span>
        ))}
        {/* the timing tower */}
        <ol className="absolute left-2 top-2 w-40 overflow-hidden rounded-md bg-night/85 text-board shadow-sm" aria-label="Timing" data-testid="race-run-tower">
          <li className="flex items-center justify-between border-b border-board/15 px-2 py-0.5 font-display text-xs tabular-nums">
            <span className="eyebrow text-board/60">Bike</span>
            <span>{formatSplit(now, true)}</span>
          </li>
          {tower.slice(0, 8).map(({ r, text, done }, i) => (
            <li key={r.id} className={cn('flex items-center gap-1.5 px-2 py-0.5 text-[11px]', i % 2 && 'bg-board/5')}>
              <span className="w-3 text-right font-display tabular-nums text-board/60">{i + 1}</span>
              <span className={cn('min-w-0 flex-1 truncate', r.name === 'You' && 'font-bold')}>{r.name}</span>
              <span className={cn('font-display tabular-nums', done ? 'text-board' : 'text-board/70')}>{text}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* the whole course, everyone's dot, and where the camera is */}
      <div className="relative w-full overflow-hidden rounded-lg border border-line bg-panel-2" style={{ aspectRatio: `${SKYLINE_W} / ${SKYLINE_H / 2}` }} aria-hidden>
        <canvas ref={strip} width={SKYLINE_W} height={SKYLINE_H} className="absolute inset-x-0 bottom-0 w-full" style={{ imageRendering: 'pixelated', aspectRatio: `${SKYLINE_W} / ${SKYLINE_H}` }} />
        <div className="absolute inset-y-0 rounded border-2 border-accent/70 bg-accent/10" style={{ left: `${Math.max(0, cam.from / lengthM) * 100}%`, width: `${((Math.min(lengthM, cam.to) - Math.max(0, cam.from)) / lengthM) * 100}%` }} />
        {at.map((r) => (
          <span key={r.id} className={cn('absolute top-1 size-2.5 -translate-x-1/2 rounded-full border border-night', r.name === 'You' ? 'bg-board ring-2 ring-accent' : r === leader ? 'bg-accent' : 'bg-board')} style={{ left: `${(Math.min(lengthM, r.d) / lengthM) * 100}%` }} title={r.name} />
        ))}
      </div>

      {finished.length > 0 && (
        <div className="flex flex-wrap items-end gap-4 rounded-xl border border-line bg-panel-2 px-3 py-2" data-testid="race-run-pen">
          <span className="eyebrow text-ink-faint">At the finish</span>
          {finished.map((r, i) => {
            const img = figureImage(r.avatar, i === 0 ? 'cheer' : 'stand')
            return (
              <div key={r.id} className="flex flex-col items-center text-center motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-left-4">
                {img && <img src={img.url} alt="" height={i === 0 ? 52 : 44} width={(img.w * (i === 0 ? 52 : 44)) / img.h} style={{ imageRendering: 'pixelated' }} />}
                <span className="text-xs font-semibold">
                  {i + 1}. {r.name}
                </span>
                <span className="font-display text-[11px] tabular-nums text-ink-dim">{formatSplit(r.predictedS, true)}</span>
              </div>
            )
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {!reduced && (
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              if (now >= end) setT(0)
              setPlaying((p) => !p)
            }}
            data-testid="race-run-play"
          >
            {playing ? <Pause className="size-3.5" /> : now >= end ? <RotateCcw className="size-3.5" /> : <Play className="size-3.5" />}
            {playing ? 'Pause' : now >= end ? 'Run it again' : now > 0 ? 'Carry on' : 'Run the race'}
          </Button>
        )}
        <input
          type="range"
          min={0}
          max={Math.round(end)}
          step={1}
          value={Math.round(now)}
          onChange={(e) => {
            setPlaying(false)
            setT(Number(e.target.value))
          }}
          className="min-w-40 flex-1 accent-accent"
          aria-label="Race time"
        />
        <span className="text-sm text-ink-dim" role="status">
          {call}
        </span>
      </div>
    </div>
  )
}
