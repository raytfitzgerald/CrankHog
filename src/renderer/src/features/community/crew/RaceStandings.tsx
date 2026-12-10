// Who's going fastest. Before the race, the line-up: every rider who shares
// their prediction stands on the road to the finish in their kit, with how
// far their line moved on Monday. After it, the podium: the
// three fastest bike splits standing on their blocks, then everyone's result
// against what was predicted.
import { useEffect, useRef } from 'react'
import type { RaceEntry } from '@cloud/crew-race'
import { nightAt } from '@core/avatar/figure'
import { drawLineup, LINEUP_FEET, LINEUP_H, LINEUP_W, lineupScale, lineupSpots } from '@core/crew-race/scenes'
import { formatSplit } from '@core/crew-race/book'
import { lineMove, STATUS_LABEL } from '@core/crew-race/card'
import { cn } from '../../../ui/cn'
import { RiderFace } from '../shared'
import { figureImage, type FigurePose } from './avatar-image'
import { useNow } from '../../../ui/useNow'
import { paintArt } from './CrewBanner'
import { changeTone, signedTime } from './format'

function Figure({ entry, pose, height }: { entry: RaceEntry; pose: FigurePose; height: number }) {
  const img = figureImage(entry.avatar, pose)
  if (!img) return <RiderFace rider={entry} size="md" />
  return <img src={img.url} alt="" width={(img.w * height) / img.h} height={height} style={{ imageRendering: 'pixelated' }} draggable={false} />
}

/** The rows of the line-up, front to back: where the feet stand (share of the height) and how big the figure is. */
const ROWS = [
  { feet: LINEUP_FEET / LINEUP_H, scale: 1 },
  { feet: (LINEUP_FEET - 13) / LINEUP_H, scale: 0.84 },
  { feet: (LINEUP_FEET - 24) / LINEUP_H, scale: 0.7 },
] as const

/**
 * The line-up: everyone on the road to the finish in their kit, where their line has them finish (the fastest under
 * the arch on the right), riders too close to stand side by side stepping back a row. Last Monday's place is a faded
 * ghost with a dotted arrow to where they stand now.
 */
export function ProjectedLine({ entries, me }: { entries: readonly RaceEntry[]; me: string | null }) {
  const canvas = useRef<HTMLCanvasElement | null>(null)
  const now = useNow(60_000)
  const night = nightAt(new Date(now))
  useEffect(() => paintArt(canvas.current, drawLineup(night)), [night])
  const lined = entries.filter((e) => e.card?.line)
  if (lined.length === 0) return null
  const times = lined.map((e) => e.card!.line!.centerS)
  const prevs = lined.map((e) => e.card!.line!.prevS).filter((s): s is number => s !== null)
  const spots = lineupSpots(times, prevs)
  const xOf = lineupScale([...times, ...prevs])
  const placed = lined.map((e, i) => ({ e, ...spots[i]!, move: lineMove(e.card), prev: e.card!.line!.prevS }))
  // the back rows drawn first, so the front row stands in front of them
  const drawn = [...placed].sort((a, b) => b.row - a.row)
  const lead = Math.max(...placed.map((q) => q.x))
  /** A figure's height in the front row, as a share of the stage's height. */
  const H = 0.5
  return (
    <div className="space-y-1">
      <div className="relative w-full overflow-hidden rounded-2xl border border-line" style={{ aspectRatio: `${LINEUP_W} / ${LINEUP_H}` }} data-testid="projected-line" aria-label="The line-up">
        <canvas ref={canvas} width={LINEUP_W} height={LINEUP_H} className="absolute inset-0 size-full" style={{ imageRendering: 'pixelated' }} aria-hidden />
        <svg className="pointer-events-none absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          {placed.map((p) => {
            if (p.prev === null || p.move === null || Math.abs(p.move) < 5) return null
            const row = ROWS[p.row]!
            const y = (row.feet - H * row.scale * 0.45) * 100
            return <line key={p.e.userId} x1={xOf(p.prev) * 100} y1={y} x2={p.x * 100} y2={y} className={p.move < 0 ? 'stroke-good' : 'stroke-bad'} strokeWidth={2} strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
          })}
        </svg>
        {drawn.map((p) => {
          const row = ROWS[p.row]!
          const h = H * row.scale
          const top = `${(row.feet - h) * 100}%`
          const ghost = p.prev !== null && p.move !== null && Math.abs(p.move) >= 5 ? figureImage(p.e.avatar, 'stand') : null
          const img = figureImage(p.e.avatar, p.move !== null && p.move > 30 ? 'glum' : p.row === 0 && p.x === lead ? 'cheer' : 'stand')
          return (
            <div key={p.e.userId} data-testid="projected-rider">
              {ghost && (
                <img
                  src={ghost.url}
                  alt=""
                  className="pointer-events-none absolute w-auto -translate-x-1/2 opacity-30 grayscale"
                  style={{ left: `${xOf(p.prev!) * 100}%`, top, height: `${h * 100}%`, imageRendering: 'pixelated' }}
                  title={`${p.e.userId === me ? 'You' : p.e.name} last Monday`}
                />
              )}
              {img ? (
                <img src={img.url} alt="" className="pointer-events-none absolute w-auto -translate-x-1/2" style={{ left: `${p.x * 100}%`, top, height: `${h * 100}%`, imageRendering: 'pixelated' }} draggable={false} />
              ) : (
                <span className="absolute -translate-x-1/2" style={{ left: `${p.x * 100}%`, top }}>
                  <RiderFace rider={p.e} size="md" />
                </span>
              )}
              <div
                className={cn('absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded bg-night/85 px-1.5 py-0.5 text-center leading-tight text-board', p.e.userId === me && 'ring-1 ring-accent')}
                // a back row's tag sits higher, clear of the front row's
                style={{ left: `${p.x * 100}%`, top: `calc(${top} - ${p.row * 30}px)` }}
              >
                <div className="text-[11px] font-semibold">
                  {p.e.userId === me ? 'You' : p.e.name} <span className="font-display tabular-nums">{formatSplit(p.e.card!.line!.centerS, true)}</span>
                </div>
                {p.move !== null && (
                  <div className={cn('font-display text-[10px] tabular-nums', changeTone(p.move).replace('text-ink-faint', 'text-board/60'))} title="How far the line moved on Monday">
                    {signedTime(p.move)}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
      <div className="flex justify-between text-xs text-ink-faint">
        <span>Slower</span>
        <span>Faded: where they stood last Monday</span>
        <span>Faster</span>
      </div>
    </div>
  )
}

/** Every rider in the race: their prediction, its move since last week and how training's going. */
export function PredictionList({ entries, me }: { entries: readonly RaceEntry[]; me: string | null }) {
  const sorted = [...entries].sort((a, b) => (a.card?.line?.centerS ?? Infinity) - (b.card?.line?.centerS ?? Infinity))
  return (
    <ol className="divide-y divide-line" data-testid="prediction-list">
      {sorted.map((e, i) => {
        const line = e.card?.line
        const ch = lineMove(e.card)
        return (
          <li key={e.userId} className="flex flex-wrap items-center gap-3 py-2">
            <span className="w-5 text-right font-display text-sm text-ink-faint">{line ? i + 1 : ''}</span>
            <RiderFace rider={e} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm">{e.userId === me ? 'You' : e.name}</div>
              {line?.note && (
                <div className="truncate text-xs text-ink-dim" title={line.note}>
                  {line.coachName ? `${line.coachName}: ` : ''}
                  {line.note}
                </div>
              )}
              {!line && <div className="text-xs text-ink-faint">{e.shares ? 'No prediction yet: it comes with the next sync, once there’s a bike course.' : 'Keeps their prediction to themselves.'}</div>}
            </div>
            {e.card?.status && <span className="rounded-full border border-line px-2 py-0.5 text-xs text-ink-dim">{STATUS_LABEL[e.card.status]}</span>}
            {ch !== null && (
              <span className={cn('w-20 text-right font-display text-[11px] tabular-nums', changeTone(ch))} title="How far the line moved on Monday">
                {signedTime(ch)}
              </span>
            )}
            <span className="w-20 text-right font-display tabular-nums">{line ? formatSplit(line.centerS, true) : '–'}</span>
          </li>
        )
      })}
    </ol>
  )
}

const BLOCK = { 1: 'h-24', 2: 'h-16', 3: 'h-10' } as const

/** The three fastest bike splits on their blocks, second, first, third. */
export function Podium({ entries }: { entries: readonly RaceEntry[] }) {
  const finished = entries.filter((e) => e.result?.status === 'finished' && e.result.seconds !== null).sort((a, b) => a.result!.seconds! - b.result!.seconds!)
  const top = finished.slice(0, 3)
  if (top.length === 0) return null
  const order = [top[1], top[0], top[2]].filter((e): e is RaceEntry => !!e)
  return (
    <div className="flex items-end justify-center gap-3 pt-4" data-testid="race-podium">
      {order.map((e) => {
        const place = (top.indexOf(e) + 1) as 1 | 2 | 3
        return (
          <div key={e.userId} className="flex w-28 flex-col items-center">
            <Figure entry={e} pose={place === 1 ? 'cheer' : 'stand'} height={place === 1 ? 88 : 72} />
            <div className="mt-1 max-w-full truncate text-sm font-semibold">{e.name}</div>
            <div className="font-display text-sm tabular-nums text-ink-dim">{formatSplit(e.result!.seconds!, true)}</div>
            <div className={cn('mt-1 grid w-full place-items-center rounded-t-lg border border-b-0 border-line bg-panel-2 font-display text-2xl font-bold', BLOCK[place])}>{place}</div>
          </div>
        )
      })}
    </div>
  )
}

/** Everyone's result against their prediction, fastest first; DNF and DNS at the foot. */
export function ResultsList({ entries, me }: { entries: readonly RaceEntry[]; me: string | null }) {
  const rank = (e: RaceEntry) => (e.result?.status === 'finished' ? e.result.seconds! : e.result ? Infinity : Infinity - 1)
  const sorted = [...entries].sort((a, b) => rank(a) - rank(b))
  return (
    <ol className="divide-y divide-line" data-testid="results-list">
      {sorted.map((e, i) => {
        const r = e.result
        const predicted = e.card?.line?.centerS ?? null
        const diff = r?.status === 'finished' && predicted ? r.seconds! - predicted : null
        const calledIt = diff !== null && predicted !== null && Math.abs(diff) <= predicted * 0.01
        return (
          <li key={e.userId} className="flex flex-wrap items-center gap-3 py-2">
            <span className="w-5 text-right font-display text-sm text-ink-faint">{r?.status === 'finished' ? i + 1 : ''}</span>
            <RiderFace rider={e} size="sm" />
            <span className="min-w-0 flex-1 truncate text-sm">{e.userId === me ? 'You' : e.name}</span>
            {calledIt && <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs text-accent">Called it</span>}
            {diff !== null && (
              <span className={cn('w-20 text-right font-display text-[11px] tabular-nums', changeTone(diff))} title="Against the prediction">
                {signedTime(diff)}
              </span>
            )}
            <span className="w-20 text-right font-display tabular-nums">{!r ? 'Waiting' : r.status === 'finished' ? formatSplit(r.seconds!, true) : r.status.toUpperCase()}</span>
          </li>
        )
      })}
    </ol>
  )
}
