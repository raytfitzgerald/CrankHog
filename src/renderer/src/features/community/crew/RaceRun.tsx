// Run the race: the bike course drawn as Pixel Road hills, and every rider who
// shares a prediction on their bike, riding it at that pace. The course's own
// rhythm (slower up the climbs) comes from one model ride over it, stretched
// to each rider's predicted time. Play runs the whole race in about fifteen
// seconds; the slider scrubs it; the aid stations call the gap. Under Reduce
// Motion nothing plays by itself: the slider still moves the riders.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import type { CrewRace, RaceEntry } from '@cloud/crew-race'
import { cardLook } from '@core/avatar/card'
import { nightAt } from '@core/avatar/figure'
import { Art } from '@core/avatar/art'
import { formatSplit } from '@core/crew-race/book'
import { predictSplit } from '@core/crew-race/predict'
import { distanceAt, drawHills, drawRider, hillsFrame, HILLS_H, HILLS_W, timeAt } from '@core/crew-race/scenes'
import { Button } from '../../../ui/Button'
import { useReducedMotion } from '../../../ui/use-reduced-motion'
import { WARDROBE_ACCENT } from '../../../wardrobe/store'
import { bikeRoute } from '../../../community/crew-race'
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
  const reduced = useReducedMotion()
  const route = bikeRoute(race)
  const riders = useMemo(
    () =>
      entries
        .filter((e) => e.card?.line)
        .map((e) => ({ id: e.userId, name: e.userId === me ? 'You' : e.name, look: cardLook(e.avatar, WARDROBE_ACCENT), predictedS: e.card!.line!.centerS })),
    [entries, me],
  )
  const timeline = useMemo(() => (route ? (predictSplit(route.profile, REFERENCE, { kind: race.kind, bunch: race.bunch, tempC: race.info.weather?.highC ?? null })?.timeline ?? []) : []), [route, race.kind, race.bunch, race.info.weather?.highC])
  const frame = useMemo(() => (route ? hillsFrame(route.profile) : null), [route])
  const base = useMemo(() => (frame ? drawHills(frame, nightAt(new Date()), race.info.bike?.aidStationsKm ?? []) : null), [frame, race.info.bike?.aidStationsKm])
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

  const placed = useMemo(
    () =>
      frame
        ? riders
            .map((r) => {
              const d = distanceAt(timeline, r.predictedS, now)
              const ahead = frame.roadY(Math.min(frame.lengthM, d + 150))
              const here = frame.roadY(d)
              return { ...r, d, x: frame.xAt(d), y: here, slope: (here - ahead) / 40 }
            })
            .sort((a, b) => a.d - b.d)
        : [],
    [riders, timeline, frame, now],
  )

  useEffect(() => {
    if (!base) return
    const art = new Art(HILLS_W, HILLS_H)
    art.px.set(base.px)
    // the leaders drawn last, on top
    for (const r of placed) drawRider(art, r.look, r.x, r.y, now * 40, r.slope)
    paintArt(canvas.current, art)
  }, [base, placed, now])

  if (!route || !frame || riders.length === 0 || timeline.length < 2) return null

  // the gap called at each aid station the leader has passed (or each quarter, without them)
  const checks = (race.info.bike?.aidStationsKm.length ? race.info.bike.aidStationsKm.map((k) => k * 1000) : [0.25, 0.5, 0.75].map((f) => f * frame.lengthM)).filter((d) => d > 0 && d < frame.lengthM)
  const callAt = (d: number) => {
    const times = riders.map((r) => ({ r, s: timeAt(timeline, r.predictedS, d) })).sort((a, b) => a.s - b.s)
    return { d, leader: times[0]!, gap: times.length > 1 ? times[1]!.s - times[0]!.s : null }
  }
  const passed = checks.map(callAt).filter((c) => c.leader.s <= now)
  const finished = now >= Math.min(...riders.map((r) => r.predictedS))
  const winner = [...riders].sort((a, b) => a.predictedS - b.predictedS)[0]!
  const km = (d: number) => `${Math.round(d / 1000)} km`
  const call = finished
    ? `${winner.name} ${winner.name === 'You' ? 'win' : 'wins'} the bike in ${formatSplit(winner.predictedS, true)}.`
    : passed.length
      ? (() => {
          const c = passed.at(-1)!
          return c.gap === null ? `${c.leader.r.name} at ${km(c.d)}.` : `${c.leader.r.name} ${c.leader.r.name === 'You' ? 'lead' : 'leads'} by ${signedTime(c.gap).slice(1)} at ${km(c.d)}.`
        })()
      : 'On the start line.'

  return (
    <div className="space-y-2" data-testid="race-run">
      <div className="relative w-full overflow-hidden rounded-2xl border border-line" style={{ aspectRatio: `${HILLS_W} / ${HILLS_H}` }}>
        <canvas ref={canvas} width={HILLS_W} height={HILLS_H} className="absolute inset-0 size-full" style={{ imageRendering: 'pixelated' }} aria-label={`The race on the bike course: ${call}`} role="img" />
        {labelRows(placed).map(({ r, row }) => (
          <span
            key={r.id}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded bg-night/80 px-1 text-[10px] font-semibold leading-4 text-board"
            style={{ left: `${(r.x / HILLS_W) * 100}%`, top: `${((r.y - 34 - row * 11) / HILLS_H) * 100}%` }}
          >
            {r.name}
          </span>
        ))}
        <div className="absolute right-2 top-2 rounded-md bg-night/85 px-2 py-0.5 font-display text-sm tabular-nums text-board" aria-hidden>
          {formatSplit(now, true)}
        </div>
      </div>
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
