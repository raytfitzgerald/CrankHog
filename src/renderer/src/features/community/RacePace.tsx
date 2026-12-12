// Race predictions → Your race pace (the front tab): the line ridden at the
// rider's own past race pace by grade (core/crew-race/pace.ts), the default.
// Pick what the line rides on (their past race pace, from all their races or
// one, or the model), nudge it faster or slower, and see it: the
// speed they rode at every grade, solid where it's their own races and dashed
// where it's extrapolated, over the road they raced and the road to come; the
// coming course shaded by which stretches their races cover; and each past
// race's ride, read from intervals.icu or a FIT file in the history, timed
// from the others.
import { useState, type PointerEvent } from 'react'
import { RadioGroup } from 'radix-ui'
import { formatSplit } from '@core/crew-race/book'
import type { TunedRace } from '@core/crew-race/calibrate'
import { CURVE_MAX_PCT, CURVE_MIN_PCT, paceAt, type PaceCurve, type PacedPiece } from '@core/crew-race/pace'
import { displaySpeedKmh, displayElevation, distanceUnit, elevationUnit, speedUnit, type SpeedSystem, type UnitSystem } from '@core/units'
import { bookShown, type MyPace, type MyPrediction } from '../../community/crew-race'
import { fetchRacePace } from '../../community/race-pace'
import { ipcErrorText } from '../../platform/ipc-error'
import { patchSettings, settingsStore, useSettings } from '../../stores/settings'
import { Button } from '../../ui/Button'
import { Select } from '../../ui/form'

const W = 640
const H = 240
const PAD = { l: 44, r: 12, t: 14, b: 30 }
const COURSE_H = 120

const kmh = (mps: number) => mps * 3.6
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))

const setPace = (patch: { basis?: 'model' | 'pace'; pacePct?: number; paceFrom?: string | null }) => patchSettings({ community: { prediction: { ...settingsStore.getState().community.prediction, ...patch } } })

/** One number tile: a label over a value. */
function Tile({ label, value, testId }: { label: string; value: string; testId: string }) {
  return (
    <div className="rounded-xl bg-panel-2 px-3 py-2" data-testid={testId}>
      <div className="text-xs text-ink-dim">{label}</div>
      <div className="font-display text-xl tabular-nums">{value}</div>
    </div>
  )
}

/** One of what the line can ride on, as a card to pick (in a RadioGroup): its name, what it says, and whether the line rides on it. */
function Choice({ item, label, hint, value, chosen, onPick, testId }: { item: string; label: string; hint: string; value: string; chosen: boolean; onPick: () => void; testId: string }) {
  return (
    <RadioGroup.Item
      value={item}
      onClick={onPick}
      data-testid={testId}
      className={`no-drag rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-accent ${chosen ? 'border-accent bg-panel-2' : 'border-line hover:bg-panel-2'}`}
    >
      <div className="flex items-center justify-between gap-2 text-xs text-ink-dim">
        <span>{label}</span>
        {chosen && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-on-accent">Your line</span>}
      </div>
      <div className="font-display text-xl tabular-nums">{value}</div>
      <div className="text-xs text-ink-faint">{hint}</div>
    </RadioGroup.Item>
  )
}

/** The speed the rider rode at every grade: their own where solid, extrapolated where dashed, over the road raced and the road to come. */
function PaceChart({ curve, pieces, speed }: { curve: PaceCurve; pieces: readonly PacedPiece[]; speed: SpeedSystem }) {
  const [hover, setHover] = useState<number | null>(null)
  const courseLo = Math.min(...pieces.map((p) => p.gradePct))
  const courseHi = Math.max(...pieces.map((p) => p.gradePct))
  const lo = clamp(Math.floor(Math.min(curve.observedFrom, courseLo) - 1), CURVE_MIN_PCT, 0)
  const hi = clamp(Math.ceil(Math.max(curve.observedTo, courseHi) + 1), 1, CURVE_MAX_PCT)
  const pts = curve.points.filter((p) => p.gradePct >= lo && p.gradePct <= hi)
  const speeds = pts.map((p) => displaySpeedKmh(kmh(1 / p.paceSPerM), speed))
  const stepV = Math.max(...speeds) > 40 ? 10 : 5
  const top = Math.ceil(Math.max(...speeds) / stepV) * stepV
  const yTicks = Array.from({ length: Math.round(top / stepV) }, (_, i) => (i + 1) * stepV)
  const x = (g: number) => PAD.l + ((g - lo) / (hi - lo)) * (W - PAD.l - PAD.r)
  const y = (v: number) => PAD.t + (1 - v / top) * (H - PAD.t - PAD.b)
  const base = H - PAD.b
  // the road raced near each grade, and the coming course's road by grade, as bars under the curve
  const supportMax = Math.max(...pts.map((p) => p.supportM), 1)
  const courseBins = new Map<number, number>()
  for (const p of pieces) {
    const k = Math.round(p.gradePct * 2) / 2
    courseBins.set(k, (courseBins.get(k) ?? 0) + p.lengthM)
  }
  const courseMax = Math.max(...courseBins.values(), 1)
  const barH = (H - PAD.t - PAD.b) * 0.35
  // the curve in runs of the same kind: solid where observed, dashed where extrapolated
  const runs: { observed: boolean; d: string }[] = []
  pts.forEach((p, i) => {
    const v = speeds[i]!
    const xy = `${x(p.gradePct).toFixed(1)},${y(v).toFixed(1)}`
    const last = runs[runs.length - 1]
    if (!last || last.observed !== p.observed) runs.push({ observed: p.observed, d: `M${last ? last.d.split(' ').at(-1)!.replace(/^[ML]/, '') : xy} L${xy}` })
    else last.d += ` L${xy}`
  })
  const obsX0 = x(Math.max(lo, curve.observedFrom))
  const obsX1 = x(Math.min(hi, curve.observedTo))
  const unit = speedUnit(speed)
  const at = hover !== null ? paceAt(curve, hover) : null
  const every = hi - lo > 24 ? 5 : hi - lo > 12 ? 2 : 1
  const ticks = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((g) => g % every === 0)
  // read with the pointer (a mouse, or a finger on it) or the arrow keys, a quarter of a percent at a time: a slider
  // over the gradients, its value said in words
  const step = (by: number) => setHover((h) => clamp(Math.round(((h ?? clamp(0, lo, hi)) + by) * 4) / 4, lo, hi))
  const fromPointer = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const g = lo + ((((e.clientX - r.left) / r.width) * W - PAD.l) / (W - PAD.l - PAD.r)) * (hi - lo)
    setHover(g >= lo && g <= hi ? Math.round(g * 4) / 4 : null)
  }
  const said = (g: number) => {
    const p = paceAt(curve, g)
    return `${g.toFixed(2)} %: ${displaySpeedKmh(kmh(1 / p.paceSPerM), speed).toFixed(1)} ${speedUnit(speed)}, ${p.observed ? 'from your races' : 'extrapolated'}`
  }
  const now = hover ?? clamp(0, lo, hi)
  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="no-drag w-full touch-pan-y rounded-md focus-visible:outline-2 focus-visible:outline-accent"
        role="slider"
        tabIndex={0}
        aria-label={`Your speed at every gradient: from your races between ${curve.observedFrom} % and ${curve.observedTo} %, extrapolated beyond`}
        aria-orientation="horizontal"
        aria-valuemin={lo}
        aria-valuemax={hi}
        aria-valuenow={now}
        aria-valuetext={said(now)}
        data-testid="pace-chart"
        onPointerDown={fromPointer}
        onPointerMove={fromPointer}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse') setHover(null)
        }}
        onKeyDown={(e) => {
          const by = { ArrowLeft: -0.25, ArrowDown: -0.25, ArrowRight: 0.25, ArrowUp: 0.25, PageDown: -1, PageUp: 1 }[e.key]
          if (by !== undefined) step(by)
          else if (e.key === 'Home') setHover(lo)
          else if (e.key === 'End') setHover(hi)
          else if (e.key === 'Escape') setHover(null)
          else return
          e.preventDefault()
        }}
        onFocus={() => setHover((h) => h ?? clamp(0, lo, hi))}
        onBlur={() => setHover(null)}
      >
        <defs>
          <pattern id="pace-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" className="text-ink-faint" stroke="currentColor" strokeWidth="1" opacity="0.35" />
          </pattern>
        </defs>
        {/* where the curve is extrapolated: hatched, and said */}
        {obsX0 > PAD.l && <rect x={PAD.l} y={PAD.t} width={obsX0 - PAD.l} height={base - PAD.t} fill="url(#pace-hatch)" />}
        {obsX1 < W - PAD.r && <rect x={obsX1} y={PAD.t} width={W - PAD.r - obsX1} height={base - PAD.t} fill="url(#pace-hatch)" />}
        {yTicks.map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} className="text-line" stroke="currentColor" strokeWidth="1" />
            <text x={PAD.l - 6} y={y(v) + 4} textAnchor="end" className="fill-ink-faint font-display text-[11px]">
              {v}
            </text>
          </g>
        ))}
        <line x1={PAD.l} x2={W - PAD.r} y1={base} y2={base} className="text-line-strong" stroke="currentColor" strokeWidth="1" />
        {/* the road raced near each grade */}
        {pts.map((p) =>
          p.supportM > 0 ? (
            <rect
              key={`r${p.gradePct}`}
              x={x(p.gradePct) - 1.5}
              width={3}
              y={base - barH * Math.sqrt(p.supportM / supportMax)}
              height={barH * Math.sqrt(p.supportM / supportMax)}
              className="text-speed"
              fill="currentColor"
              opacity="0.22"
            />
          ) : null,
        )}
        {/* the coming course's road by grade */}
        {[...courseBins].map(([g, m]) =>
          g >= lo && g <= hi ? <rect key={`c${g}`} x={x(g) - 4} width={8} y={base - barH * Math.sqrt(m / courseMax)} height={barH * Math.sqrt(m / courseMax)} className="text-ink-dim" fill="none" stroke="currentColor" strokeWidth="1" /> : null,
        )}
        {runs.map((r, i) => (
          <path key={i} d={r.d} fill="none" className="text-speed" stroke="currentColor" strokeWidth={r.observed ? 2.5 : 2} strokeDasharray={r.observed ? undefined : '6 4'} strokeLinejoin="round" strokeLinecap="round" />
        ))}
        {ticks.map((g) => (
          <text key={g} x={x(g)} y={H - 10} textAnchor="middle" className="fill-ink-faint font-display text-[11px]">
            {g} %
          </text>
        ))}
        {obsX0 > PAD.l + 40 && (
          <text x={(PAD.l + obsX0) / 2} y={PAD.t + 14} textAnchor="middle" className="fill-ink-dim text-[11px]">
            Extrapolated
          </text>
        )}
        {obsX1 < W - PAD.r - 40 && (
          <text x={(obsX1 + W - PAD.r) / 2} y={PAD.t + 14} textAnchor="middle" className="fill-ink-dim text-[11px]">
            Extrapolated
          </text>
        )}
        {at && hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={base} className="text-ink-dim" stroke="currentColor" strokeWidth="1" />
            <circle cx={x(hover)} cy={y(displaySpeedKmh(kmh(1 / at.paceSPerM), speed))} r="4" className="text-speed" fill="currentColor" stroke="var(--color-panel)" strokeWidth="2" />
          </g>
        )}
      </svg>
      <div className="mt-1 flex min-h-5 flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-dim">
        {at && hover !== null ? (
          <span className="font-display tabular-nums text-ink" data-testid="pace-hover" aria-live="polite">
            {hover.toFixed(2)} % · {displaySpeedKmh(kmh(1 / at.paceSPerM), speed).toFixed(1)} {unit} · {at.observed ? 'from your races' : 'extrapolated'}
          </span>
        ) : (
          <>
            <span className="flex items-center gap-1.5">
              <svg width="22" height="6" aria-hidden>
                <line x1="1" y1="3" x2="21" y2="3" className="text-speed" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
              From your races
            </span>
            <span className="flex items-center gap-1.5">
              <svg width="22" height="6" aria-hidden>
                <line x1="1" y1="3" x2="21" y2="3" className="text-speed" stroke="currentColor" strokeWidth="2" strokeDasharray="6 4" />
              </svg>
              Extrapolated
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block size-2.5 rounded-sm bg-speed/25" aria-hidden />
              Road you raced
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block size-2.5 rounded-sm border border-ink-dim" aria-hidden />
              This course
            </span>
            <span className="ml-auto">Speed, {unit}, by gradient</span>
          </>
        )}
      </div>
    </div>
  )
}

/** The coming course's profile, each stretch shaded by whether the rider's races cover its grade. */
function CourseStrip({ pieces, units, name }: { pieces: readonly PacedPiece[]; units: UnitSystem; name: string }) {
  const total = pieces.reduce((t, p) => t + p.lengthM, 0)
  const eles = pieces.map((p) => p.eleM)
  const eMin = Math.min(...eles)
  const eMax = Math.max(...eles)
  const span = Math.max(eMax - eMin, 20)
  const x = (d: number) => (d / total) * W
  const y = (e: number) => 8 + (1 - (e - eMin) / span) * (COURSE_H - 26)
  const base = COURSE_H - 18
  const unit = distanceUnit(units)
  const per = unit === 'mi' ? 1609.344 : 1000
  const marks = Array.from({ length: Math.floor(total / per / 10) + 1 }, (_, i) => i * 10).filter((k) => k > 0)
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${COURSE_H}`} className="w-full" role="img" aria-label={`${name}: the stretches on grades your races rode are solid, the extrapolated ones hatched`} data-testid="course-strip">
        <defs>
          <pattern id="course-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="5" className="text-warn" stroke="currentColor" strokeWidth="1.4" />
          </pattern>
        </defs>
        {pieces.map((p, i) => (
          <polygon
            key={i}
            points={`${x(p.fromM)},${base} ${x(p.fromM)},${y(p.eleM)} ${x(p.fromM + p.lengthM)},${y(p.eleM)} ${x(p.fromM + p.lengthM)},${base}`}
            className={p.observed ? 'text-speed' : undefined}
            fill={p.observed ? 'currentColor' : 'url(#course-hatch)'}
            opacity={p.observed ? 0.35 : 0.9}
          />
        ))}
        <polyline points={pieces.map((p) => `${x(p.fromM + p.lengthM / 2).toFixed(1)},${y(p.eleM).toFixed(1)}`).join(' ')} fill="none" className="text-ink-dim" stroke="currentColor" strokeWidth="1.2" />
        <line x1="0" x2={W} y1={base} y2={base} className="text-line-strong" stroke="currentColor" strokeWidth="1" />
        {marks.map((k) => (
          <text key={k} x={x(k * per)} y={COURSE_H - 4} textAnchor="middle" className="fill-ink-faint font-display text-[11px]">
            {k} {unit}
          </text>
        ))}
        <text x="4" y="14" className="fill-ink-faint font-display text-[11px]">
          {Math.round(displayElevation(eMax, units))} {elevationUnit(units)}
        </text>
      </svg>
      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-dim">
        <span className="flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-sm bg-speed/40" aria-hidden />
          Grades your races rode
        </span>
        <span className="flex items-center gap-1.5">
          <svg width="10" height="10" aria-hidden>
            <rect width="10" height="10" fill="url(#course-hatch)" />
          </svg>
          Extrapolated
        </span>
      </div>
    </div>
  )
}

/** Each past race's ride: read, waiting to be read (and where from), or not to be had; and, read, how close the others' pace comes to it. */
function PastRaceRides({ races, fits, onRead }: { races: readonly TunedRace[]; fits: MyPace['fits']; onRead: () => void }) {
  const [busy, setBusy] = useState<string | null>(null)
  const [msg, setMsg] = useState<Record<string, string>>({})
  const read = async (race: TunedRace) => {
    setBusy(race.id)
    try {
      await fetchRacePace(race)
      setMsg((m) => ({ ...m, [race.id]: '' }))
      onRead()
    } catch (e) {
      setMsg((m) => ({ ...m, [race.id]: ipcErrorText(e) }))
    } finally {
      setBusy(null)
    }
  }
  const counted = races.filter((r) => r.notCounted === null)
  const unread = counted.filter((r) => r.from === 'found' && !fits.some((f) => f.id === r.id))
  return (
    <div className="space-y-2" data-testid="pace-rides">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="eyebrow">Your past races’ rides</div>
        {unread.length > 1 && (
          <Button
            size="sm"
            variant="ghost"
            disabled={busy !== null}
            onClick={async () => {
              for (const r of unread) await read(r)
            }}
          >
            Read all {unread.length}
          </Button>
        )}
      </div>
      {counted.length === 0 && <p className="text-sm text-ink-dim">No past race counts yet: add one or turn one on under Advanced.</p>}
      <ul>
        {counted.map((r) => {
          const fit = fits.find((f) => f.id === r.id)
          const off = fit?.fromOthersS != null ? Math.round(((fit.fromOthersS - fit.realS) / fit.realS) * 1000) / 10 : null
          return (
            <li key={r.id} className="grid grid-cols-1 gap-x-3 gap-y-1 border-t border-line py-2 text-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center" data-testid="pace-ride">
              <div className="min-w-0">
                <div className="truncate font-semibold">{r.name || 'Past race'}</div>
                <div className="text-xs text-ink-dim">
                  {fit
                    ? `Ride read · ${formatSplit(fit.realS, true)} moving${fit.fromOthersS !== null && off !== null ? ` · from your other races ${formatSplit(fit.fromOthersS, true)}, ${Math.abs(off) < 0.5 ? 'spot on' : `${Math.abs(off)} % ${off < 0 ? 'fast' : 'slow'}`}` : ''}`
                    : r.from === 'added'
                      ? 'Added by hand: only its time. Import its FIT file into your history to read its ride.'
                      : 'Not read yet.'}
                </div>
                {msg[r.id] && <div className="text-xs text-bad">{msg[r.id]}</div>}
              </div>
              {r.from === 'found' && (
                <Button size="sm" variant="ghost" disabled={busy !== null} onClick={() => void read(r)}>
                  {busy === r.id ? 'Reading…' : fit ? 'Read again' : 'Read its ride'}
                </Button>
              )}
            </li>
          )
        })}
      </ul>
      <p className="text-xs text-ink-faint">
        {__CRANKHOG_WEB__ ? 'Reading a ride from intervals.icu needs the Mac app, which keeps your API key; once read there, it’s here too. ' : ''}A ride comes from intervals.icu’s FIT file of it, or from its FIT file in your history. Only a small summary by grade is kept, in your account, and none of it is shared: your crew sees only your line.
      </p>
    </div>
  )
}

/** Race predictions → Advanced: what the line rides on, the pace by grade and the course, and the past races' rides. */
export function AdvancedPace({ races, onRead }: { races: { name: string; id: string; p: MyPrediction }[]; onRead: () => void }) {
  const own = useSettings((s) => s.community.prediction)
  const units = useSettings((s) => s.units)
  const speed = useSettings((s) => s.speedUnit)
  const [pick, setPick] = useState(races[0]?.id ?? '')
  const chosen = races.find((r) => r.id === pick) ?? races[0]
  if (!chosen) return null
  const { pace } = chosen.p
  const res = pace.result
  const onPace = pace.chosen && !!res
  const pct = own.pacePct
  return (
    <div className="mt-4 space-y-5" data-testid="advanced-pace">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-0.5">
          <div className="eyebrow">Base your line on</div>
          <p className="text-xs text-ink-faint">Pick one: the line your crew {bookShown() ? 'bets on' : 'sees'} rides on it, for every race you’re in.</p>
        </div>
        {races.length > 1 && (
          <label className="flex w-full min-w-0 items-center gap-2 text-sm text-ink-dim sm:w-auto">
            Race
            <Select className="h-9 min-w-0 flex-1 sm:max-w-64" value={chosen.id} onChange={(e) => setPick(e.target.value)} aria-label="Race">
              {races.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </Select>
          </label>
        )}
      </div>
      {/* the line is on the race pace once a ride is read (held near the model's split); until then on the model, whatever was picked */}
      <RadioGroup.Root value={onPace ? 'pace' : 'model'} aria-label="Base your line on" className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <Choice item="model" testId="tile-model" label="CrankHog’s model" hint="FTP, effort and the road’s physics" value={formatSplit(pace.modelSeconds, true)} chosen={!onPace} onPick={() => void setPace({ basis: 'model' })} />
        <Choice
          item="pace"
          testId="tile-pace"
          label="Your past race pace"
          hint={res ? (!res.trusted ? `Held from ${formatSplit(res.seconds, true)}: see below` : res.picked ? 'How fast you rode every gradient in that race' : 'How fast you rode every gradient, all your races') : 'Read a past race’s ride below first'}
          value={res ? formatSplit(res.usedS, true) : '–'}
          chosen={onPace}
          onPick={() => void setPace({ basis: 'pace' })}
        />
        {res && <Tile testId="tile-coverage" label="Course your races cover" value={`${Math.round(res.coverage * 100)} %`} />}
      </RadioGroup.Root>
      {pace.chosen && !res && <p className="text-sm text-warn">Your line stays on the model until a past race’s ride is read below.</p>}
      {pace.chosen && res && !res.trusted && (
        <p className="text-sm text-warn" data-testid="pace-untrusted">
          Your race pace gives {formatSplit(res.seconds, true)}, {res.seconds < pace.modelSeconds ? 'more than a fifth faster' : 'more than a quarter slower'} than the model’s {formatSplit(pace.modelSeconds, true)}, so your line is held at {formatSplit(res.usedS, true)} in case a ride was misread. Read it again below, or pick one race under Race pace from.
        </p>
      )}
      {pace.fits.length > 0 && (
        <label className="flex flex-wrap items-center gap-2 text-sm text-ink-dim" data-testid="pace-from">
          Race pace from
          <Select
            className="h-9 min-w-0 flex-1 sm:max-w-96"
            value={own.paceFrom && pace.fits.some((f) => f.id === own.paceFrom) ? own.paceFrom : ''}
            onChange={(e) => void setPace({ paceFrom: e.target.value || null })}
            aria-label="Race pace from"
          >
            <option value="">All your races{pace.fits.length > 1 ? ', recent ones counting more' : ''}</option>
            {pace.fits.map((f) => {
              const r = chosen.p.tuning.races.find((x) => x.id === f.id)
              return (
                <option key={f.id} value={f.id}>
                  {r?.name || 'Past race'}
                  {r ? `, ${new Date(r.at).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}` : ''}
                </option>
              )
            })}
          </Select>
        </label>
      )}
      {res ? (
        <>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="pace-pct" className="eyebrow">
                Faster or slower than your past races
              </label>
              <span className="font-display tabular-nums" data-testid="pace-pct">
                {pct === 0 ? 'As you rode them' : `${Math.abs(pct).toFixed(1)} % ${pct > 0 ? 'faster' : 'slower'}`}
              </span>
            </div>
            <input
              id="pace-pct"
              type="range"
              min={-10}
              max={10}
              step={0.5}
              value={pct}
              aria-valuetext={pct === 0 ? 'As you rode them' : `${Math.abs(pct).toFixed(1)} % ${pct > 0 ? 'faster' : 'slower'}`}
              onChange={(e) => void setPace({ pacePct: Number(e.target.value) })}
              className="no-drag w-full accent-[var(--color-accent)]"
            />
            <p className="text-xs text-ink-faint">
              Every gradient that much quicker or slower: fitter now, a better position, faster tyres{Math.abs(res.scale - 1) >= 0.005 ? `. The power your races took, ${Math.round(res.sourceW)}\u00a0W, is moved to the ${Math.round(res.targetW)}\u00a0W the model says you’d hold here, and every gradient’s speed with it` : ''}.
            </p>
          </div>
          <div className="space-y-1">
            <div className="eyebrow">Your speed at every gradient</div>
            <PaceChart curve={res.curve} pieces={res.pieces} speed={speed ?? units} />
            <p className="text-xs text-ink-faint">
              Each gradient’s speed is its time over its distance in your races, gradients measured over 150 m of road, stops left out. Solid between {res.curve.observedFrom} % and {res.curve.observedTo} %, where your races rode enough of it; dashed past that, carried on from the power you held at the edge with the road’s physics.
            </p>
          </div>
          <div className="space-y-1">
            <div className="eyebrow">{chosen.name}</div>
            <CourseStrip pieces={res.pieces} units={units} name={chosen.name} />
            <p className="text-xs text-ink-faint">
              {Math.round(res.coverage * 100)} % of this course is on gradients your races rode; the hatched {Math.round((1 - res.coverage) * 100)} % is extrapolated.
            </p>
          </div>
        </>
      ) : (
        <p className="text-sm text-ink-dim">Read a past race’s ride below to see your speed at every gradient and the course it covers.</p>
      )}
      <PastRaceRides races={chosen.p.tuning.races} fits={pace.fits} onRead={onRead} />
    </div>
  )
}
