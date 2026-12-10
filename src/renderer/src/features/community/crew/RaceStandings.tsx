// Who's going fastest. Before the race, the projected line: every rider who
// shares their prediction stands along the bike-split axis in their kit, with
// how far their prediction moved since last week. After it, the podium: the
// three fastest bike splits standing on their blocks, then everyone's result
// against what was predicted.
import type { RaceEntry } from '@cloud/crew-race'
import { formatSplit } from '@core/crew-race/book'
import { lineMove, STATUS_LABEL } from '@core/crew-race/card'
import { cn } from '../../../ui/cn'
import { RiderFace } from '../shared'
import { figureImage, type FigurePose } from './avatar-image'
import { changeTone, signedTime } from './format'

/** How big one art pixel is drawn. */
const SCALE = 1

function Figure({ entry, pose, height }: { entry: RaceEntry; pose: FigurePose; height: number }) {
  const img = figureImage(entry.avatar, pose)
  if (!img) return <RiderFace rider={entry} size="md" />
  return <img src={img.url} alt="" width={(img.w * height) / img.h} height={height} style={{ imageRendering: 'pixelated' }} draggable={false} />
}

export function ProjectedLine({ entries, me }: { entries: readonly RaceEntry[]; me: string | null }) {
  const lined = entries.filter((e) => e.card?.line).sort((a, b) => a.card!.line!.centerS - b.card!.line!.centerS)
  if (lined.length === 0) return null
  const times = lined.map((e) => e.card!.line!.centerS)
  const lo = Math.min(...times)
  const hi = Math.max(...times)
  const span = Math.max(hi - lo, 300)
  // each rider's place along the line (8 % to 92 %, the fastest on the right), lifted to a second or third row when
  // they'd stand on someone
  const rows: number[][] = [[], [], []]
  const placed = lined.map((e) => {
    const x = 92 - ((e.card!.line!.centerS - lo) / span) * 84
    let row = rows.findIndex((r) => r.every((other) => Math.abs(other - x) >= 11))
    if (row < 0) row = 0
    rows[row]!.push(x)
    return { e, x, row }
  })
  const depth = Math.max(...placed.map((p) => p.row)) + 1
  return (
    <div className="relative w-full" style={{ height: 40 + depth * 118 }} data-testid="projected-line" aria-label="The projected line">
      <div className="absolute inset-x-0 bottom-6 h-px bg-line-strong" />
      <div className="absolute bottom-0 left-0 font-display text-xs text-ink-faint">Slower</div>
      <div className="absolute bottom-0 right-0 font-display text-xs text-ink-faint">Faster</div>
      {placed.map(({ e, x, row }) => {
        const ch = lineMove(e.card)
        return (
          <div key={e.userId} className="absolute flex w-24 -translate-x-1/2 flex-col items-center text-center" style={{ left: `${x}%`, bottom: 28 + row * 118 }} data-testid="projected-rider">
            <Figure entry={e} pose={ch !== null && ch > 30 ? 'glum' : 'stand'} height={64 * SCALE} />
            <div className={cn('mt-1 max-w-full truncate text-xs font-semibold', e.userId === me && 'text-accent')}>{e.userId === me ? 'You' : e.name}</div>
            <div className="font-display text-sm tabular-nums">{formatSplit(e.card!.line!.centerS, true)}</div>
            {ch !== null && (
              <div className={cn('font-display text-[10px] tabular-nums', changeTone(ch))} title="How far the line moved on Monday">
                {signedTime(ch)}
              </div>
            )}
          </div>
        )
      })}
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
