import { useEffect, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { BUBBLE_MS } from '@core/community/watch'
import { useWatchHost } from '../../../community/watch-host'
import { activePet, costOf, MAX_GRIT, type Bout, type SideId } from '@core/battles/bout'
import { bandAt, fitsClock } from '@core/battles/live'
import { boutView, turnProblem, type BoutRow } from '@core/battles/match'
import { askLine, moveById } from '@core/battles/moves'
import { petBouts } from '../../../battles/bouts'
import { getOff, getOn, moveOf, notReady, nudgeLevel, phaseNow, pick, readRider } from '../../../battles/live-bout'
import { boutRidePlan, noteBoutFriend } from '../../../battles/live-ride'
import { useLiveBout, type LiveRider } from '../../../battles/live-bout-store'
import { getRuntime } from '../../../runtime/composition'
import { useLive } from '../../../stores/live'
import { useRide } from '../../../stores/ride'
import { Button } from '../../../ui/Button'
import { Card, CardBody, CardHeader } from '../../../ui/Card'
import { Segmented } from '../../../ui/Segmented'
import { useNow } from '../../../ui/useNow'
import { RecordingBar } from '../../ride/RecordingBar'
import { BattleArena } from '../arena/BattleArena'
import { Arena, GiveUp, Log } from '../bout-words'
import { roundSummary } from '../bout-lines'
import { errorWords, rowWords } from '../bout-rows'
import { named, namesByKind, type FightName } from './fight-names'

const TYPE_NAME = { sprint: 'Sprint', climb: 'Climb', diesel: 'Diesel', spin: 'Spin' } as const
const HOLD_OPTIONS = [
  { value: 'trainer' as const, label: 'Trainer holds the watts', hint: 'Clean tops out at 1.00, except in sprints' },
  { value: 'me' as const, label: 'I’ll shift for it', hint: 'A fixed level: you find the watts, and Clean can go to 1.15' },
]

/**
 * A live bout on the bike: getting on (a real FTP, a power reading and a ride recording), then each round 30 s easy,
 * 15 s to pick and the move ridden there and then. battles/live-bout.ts runs the rounds, so they go on whatever page is
 * open; this shows them. Nothing is spent: the riding is the move.
 */
export function LiveBout({
  row,
  me,
  them,
  onClose,
  onWon,
  names,
  byKind,
  run,
}: {
  row: BoutRow
  me: string
  them: string
  onClose: () => void
  /** The bout won: the way on, which pays its XP (Close does too). */
  onWon?: () => void
  /** The rider's own names for their Hoggeymon (fight-names.ts). */
  names?: readonly FightName[]
  byKind?: Readonly<Record<string, string>>
  run: (f: () => Promise<unknown>) => Promise<void>
}) {
  const on = useLiveBout((s) => s.boutId === row.id)
  const holds = useLiveBout((s) => s.holds)
  const now = useNow(1000)
  const riding = useRide((s) => s.active)
  const [quitting, setQuitting] = useState(false)
  // a short, wide box (a phone held sideways, a laptop's window): the round's panel takes the whole height on the right, and the arena
  // shares the left with the footer, so every move shows without scrolling (the players' test: 2 of 6 showed)
  const [short, setShort] = useState(false)
  // and under 430 px tall, every move and button a size smaller too
  const [tiny, setTiny] = useState(false)
  const [rootEl, setRootEl] = useState<HTMLDivElement | null>(null)
  useEffect(() => {
    if (!rootEl || typeof ResizeObserver === 'undefined') return
    const fit = () => {
      setShort(rootEl.clientHeight < 600 && rootEl.clientWidth >= 480)
      setTiny(rootEl.clientHeight < 430 && rootEl.clientWidth >= 480)
    }
    fit()
    const o = new ResizeObserver(fit)
    o.observe(rootEl)
    return () => o.disconnect()
  }, [rootEl])
  // a second friend fought on the same ride: the saved ride is named for both
  useEffect(() => {
    if (on) noteBoutFriend(them)
  }, [on, them])
  const view = boutView(row, me)
  if (!view) return null
  const { side } = view
  const bout = view.bout ? named(view.bout, side, names, byKind) : view.bout
  const fighting = row.status === 'on' && (view.next === 'go' || view.next === 'wait')
  const foe: SideId = side === 'a' ? 'b' : 'a'
  if (fighting && bout) {
    // During a bout the fight and the moves both stay in view with no scrolling (the Mac's check, December 2026): the
    // arena fills what the round's panel leaves, beside it on a wide window and over it on a narrow one, and the
    // panel is kept short (one line of words per move, what it does on hover)
    // the last round in a line while the next move is picked: on a short screen it goes over the Grit line in the
    // footer, so the moves keep their room
    const lastRound = view.logs.length ? roundSummary(view.logs[view.logs.length - 1]!, side, true) : null
    const footer = (
      <>
        {/* what a rider mid-pedal reaches for (easier, harder, getting off) stays in view at every size: the round's
              panel above scrolls before this does */}
          <div className={`flex shrink-0 flex-col ${short ? 'gap-1' : 'gap-2'}`}>
            {on && riding && <RecordingBar compact={short ? 'tight' : true} />}
            {riding && <WatchCheers />}
            <div className={`flex flex-wrap items-center ${short ? 'gap-1' : 'gap-2'}`}>
              <p className={`font-display text-xs text-ink-dim ${short ? 'w-full' : ''}`}>
                {tiny && lastRound && on && (
                  <span className="block" data-testid="live-last-round">
                    Last round: {lastRound}
                  </span>
                )}
                <span className={short ? 'hidden' : 'max-md:hidden'}>Your </span>Grit {bout[side].grit}/{MAX_GRIT} · {them}’s {bout[foe].grit}/{MAX_GRIT}
              </p>
              {on && holds === 'me' && (
                <>
                  <Button size="sm" className={short ? 'px-2' : undefined} onClick={() => nudgeLevel(-2)}>
                    Easier
                  </Button>
                  <Button size="sm" className={short ? 'px-2' : undefined} onClick={() => nudgeLevel(2)}>
                    Harder
                  </Button>
                  <span className={`text-xs text-ink-faint ${short ? 'hidden' : 'max-md:hidden'}`}>or shift your own gears</span>
                </>
              )}
              {on && (
                <Button size="sm" variant="ghost" className={short ? 'px-2' : undefined} onClick={() => getOff()}>
                  <span className={short ? '' : 'md:hidden'}>Get off</span>
                  <span className={short ? 'hidden' : 'max-md:hidden'}>Get off the bike</span>
                </Button>
              )}
            </div>
          </div>
      </>
    )
    return (
      <div ref={setRootEl} className="flex h-full min-h-0 flex-col gap-2" data-testid="live-bout" data-short={short || undefined}>
        {/* asking whether to give up takes the title's line, so nothing under it moves */}
        {quitting ? (
          <div className="shrink-0">
            <GiveUp them={them} asking onAsking={setQuitting} onGiveUp={() => void run(() => petBouts.resign(row.id))} />
          </div>
        ) : (
          <div className="flex shrink-0 items-center justify-between gap-2">
            <p className={`font-display leading-tight ${tiny ? 'text-base' : 'text-lg'}`}>
              {`You vs ${them}`}
              <span className="max-md:hidden">, on the bike</span>
              {` · round ${row.round}`}
            </p>
            {/* giving up is rare, so it waits up here beside Close and leaves the footer to what a rider reaches for */}
            <div className="flex flex-wrap items-center justify-end gap-1">
              <GiveUp them={them} asking={false} onAsking={setQuitting} onGiveUp={() => void run(() => petBouts.resign(row.id))} />
              <Button size="sm" variant="ghost" onClick={onClose}>
                Close
              </Button>
            </div>
          </div>
        )}
        <div className={`flex min-h-0 flex-1 gap-2 ${short ? 'flex-row' : 'flex-col md:flex-row'}`}>
          {short ? (
            <div className="flex min-h-0 min-w-0 flex-1 basis-0 flex-col gap-2">
              {/* the arena keeps its 16 by 9, as big as the space allows and centred in it, never stretched */}
              <div className="grid min-h-[4.5em] flex-1 basis-0 place-items-center overflow-hidden md:min-h-[6em]" style={{ containerType: 'size' }}>
                <div
                  className="relative overflow-hidden rounded-xl"
                  style={{ width: 'min(100cqw, calc(100cqh * 16 / 9))', aspectRatio: '16 / 9' }}
                  data-testid="live-arena"
                >
                  <BattleArena
                    what="live bout"
                    fill
                    boxed
                    bout={bout}
                    logs={view.logs}
                    side={side}
                    theirs={`${them}’s`}
                    theme="pen"
                    ribbon={`LIVE HALL  ·  ON THE BIKE  ·  YOU VS ${them.toUpperCase()}  ·  ROUND ${row.round}  ·  `}
                  />
                </div>
              </div>
              {footer}
            </div>
          ) : (
          <>
          {/* the arena keeps its 16 by 9, as big as the space allows and centred in it, never stretched */}
          <div className="grid min-h-[4.5em] flex-1 basis-0 place-items-center overflow-hidden md:min-h-[6em]" style={{ containerType: 'size' }}>
            <div
              className="relative overflow-hidden rounded-xl"
              style={{ width: 'min(100cqw, calc(100cqh * 16 / 9))', aspectRatio: '16 / 9' }}
              data-testid="live-arena"
            >
              <BattleArena
                    what="live bout"
                fill
                boxed
                bout={bout}
                logs={view.logs}
                side={side}
                theirs={`${them}’s`}
                theme="pen"
                ribbon={`LIVE HALL  ·  ON THE BIKE  ·  YOU VS ${them.toUpperCase()}  ·  ROUND ${row.round}  ·  `}
              />
            </div>
          </div>
          </>
          )}
          <div className={`flex min-h-0 shrink flex-col gap-2 overflow-y-auto ${short ? 'w-[64%] shrink-0' : 'md:w-[23em] md:shrink-0'}`}>
            {on ? <Round row={row} bout={bout} side={side} them={them} short={tiny} last={tiny ? null : lastRound} /> : <GetOn row={row} them={them} left={Math.max(0, Math.round((row.dueAt - now) / 1000))} />}
          </div>
        </div>
        {!short && footer}
      </div>
    )
  }
  return (
    <Card data-testid="live-bout">
      <CardHeader
        title={`You vs ${them}, on the bike`}
        subtitle={fighting ? 'Live: pick a move, then ride it. How you ride it is how hard it hits.' : 'The bout is over.'}
        actions={
          <Button size="sm" variant="ghost" onClick={onClose}>
            Close
          </Button>
        }
      />
      <CardBody className="space-y-3 py-4">
        {/* what to do this round comes first, over the arena: under it, the move buttons started below the fold at
            every size, and a round only gives 15 seconds to find them (the Mac's check, December 2026) */}
        {fighting && !on && <GetOn row={row} them={them} left={Math.max(0, Math.round((row.dueAt - now) / 1000))} />}
        {fighting && on && bout && <Round row={row} bout={bout} side={side} them={them} />}
        {/* how it ended, and the way on, at the top where it's seen without scrolling (the players' test at 1280x800) */}
        {!fighting && (
          <div className="flex flex-wrap items-center gap-3">
            <p className="font-semibold">{`${rowWords(row, me).charAt(0).toUpperCase()}${rowWords(row, me).slice(1)}.`}</p>
            {onWon && (
              <Button size="sm" onClick={onWon} data-testid="live-won">
                Continue
              </Button>
            )}
          </div>
        )}
        {bout && (
          <Arena
            bout={bout}
            logs={view.logs}
            side={side}
            theirs={`${them}’s`}
            ribbon={`LIVE HALL  ·  ON THE BIKE  ·  YOU VS ${them.toUpperCase()}  ·  ROUND ${row.round}  ·  `}
          />
        )}
        {!(fighting && !on) && riding && <RecordingBar />}
        {view.logs.length > 0 && <Log logs={view.logs} side={side} them={them} names={bout ? namesByKind(bout, side, names, byKind) : undefined} />}
        {fighting && (
          <div className="flex flex-wrap items-center gap-2">
            {on && (
              <Button size="sm" variant="ghost" onClick={() => getOff()}>
                Get off the bike
              </Button>
            )}
            <GiveUp them={them} onGiveUp={() => void run(() => petBouts.resign(row.id))} />
          </div>
        )}
      </CardBody>
    </Card>
  )
}

const clockWords = (s: number): string => (s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`)

/** Getting on the bike: what's still missing, starting the ride, who holds the watts, and Ready. */
function GetOn({ row, them, left }: { row: BoutRow; them: string; left: number }) {
  const [rider, setRider] = useState<LiveRider | null>(null)
  const [holds, setHolds] = useState<'trainer' | 'me'>('trainer')
  const [said, setSaid] = useState<string | null>(null)
  const why = useLiveBout((s) => s.left)
  const riding = useRide((s) => s.active)
  const power = useLive((f) => f.power)
  const simulated = useLive((f) => f.simulated)
  const trainer = useLive((f) => f.trainer.connected)
  useEffect(() => {
    void readRider().then(setRider)
  }, [])
  const missing = notReady({ rider, power, simulated, dev: import.meta.env.DEV, riding })
  const other = riding && getRuntime().rides.session?.kind !== 'free'
  return (
    <div className="space-y-3 rounded-xl border border-line-strong bg-panel-2 p-4">
      <p className="font-display text-2xl">
        Get on the bike <span className="text-ink-dim">· {clockWords(left)} left in this round</span>
      </p>
      {why && <p className="text-sm text-warn">{why}</p>}
      {other && (
        <p className="text-sm text-ink-dim">You’re already riding, so your trainer stays as that ride has it. The bout judges your power as it comes.</p>
      )}
      {trainer && !other && <Segmented ariaLabel="Who holds the watts" size="sm" value={holds} onChange={setHolds} options={HOLD_OPTIONS} />}
      <RecordingBar plan={() => boutRidePlan(them)} startLabel="Start riding" />
      {/* why Ready is gray, right over it (players' test: it read as gray with no reason) */}
      {missing && <p className="text-sm text-ink-dim">{missing}</p>}
      {said && <p className="text-sm text-bad">{said}</p>}
      <Button
        variant="primary"
        disabled={!!missing}
        onClick={() => {
          setSaid(null)
          void getOn(row, trainer ? holds : 'me').catch((e: unknown) => setSaid(errorWords(e)))
        }}
      >
        Ready to fight
      </Button>
    </div>
  )
}

/** One round as it's ridden. */
function Round({ row, bout, side, them, short = false, last = null }: { row: BoutRow; bout: Bout; side: SideId; them: string; short?: boolean; last?: string | null }) {
  // what a move does: one line under the buttons for the one pointed at or focused, or every one with "What they do"
  // (touch riders can't hover, and a tap picks), so the buttons stay a line each and nothing scrolls by default
  const [hint, setHint] = useState<string | null>(null)
  const [all, setAll] = useState(false)
  const s = useLiveBout((x) => x)
  const watts = useLive((f) => f.power)
  const rpm = useLive((f) => f.cadence)
  const round = s.round?.round === row.round ? s.round : null
  const phase = round ? phaseNow(s) : null
  const move = moveOf(round)
  const ftp = s.rider?.ftp ?? null
  if (!round || !phase || phase.k === 'done') {
    return (
      <Panel short={short}>
        {round?.eased && <p className="font-semibold text-warn">Easy now. This round is a rest: nothing else is lost.</p>}
        <p className="text-ink-dim">{round?.sent === 'sending' ? 'Sending your move…' : `Waiting on ${them}. Keep spinning easy.`}</p>
      </Panel>
    )
  }
  const band = move && ftp && (phase.k === 'ride' || phase.k === 'ready') ? bandAt(move, phase.k === 'ride' ? phase.t : 0, ftp) : null
  const inBand = band && !band.rest && watts !== null ? watts >= band.lo && (band.hi === null || watts <= band.hi) : false
  // watts in the band score nothing with the cadence outside what the move asks
  const spin = rpm === null || !band ? null : band.rpmMin && rpm < band.rpmMin ? 'spin faster' : band.rpmMax && rpm > band.rpmMax ? 'slow your legs' : null
  const scoring = inBand && !spin
  const left = (row.dueAt - s.now) / 1000
  const shown = moveById(hint ?? '') ?? null
  return (
    <Panel short={short}>
      {phase.k === 'easy' && (
        <p className="font-display text-2xl">
          Easy <span className="text-ink-dim">· {phase.left} s</span>
        </p>
      )}
      {phase.k === 'pick' && (
        <div className={short ? 'space-y-1' : 'space-y-1.5'}>
          {/* what the last round did, the ridden-too-soft words too, while the next move is picked */}
          {last && (
            <p className="text-xs leading-snug text-ink-dim" data-testid="live-last-round">
              Last round: {last}
            </p>
          )}
          {/* kept short so every move, Swap and Rest fit on a phone with the recording bar under them (the Mac's
              check with the longest rides): the clock and the What they do switch on one line, what a move does only
              when asked for, and the way out under the moves */}
          <div className="flex items-center gap-2">
            <p className={`flex-1 font-display ${short ? 'text-base' : 'text-xl'}`}>
              Pick a move <span className="text-ink-dim">· {phase.left} s</span>
            </p>
            <button type="button" aria-pressed={all} onClick={() => setAll((a) => !a)} className="shrink-0 rounded-md border border-line px-2 py-0.5 text-xs text-ink-dim hover:bg-panel-3">
              {all ? 'Hide what they do' : 'What they do'}
            </button>
          </div>
          <div className={`grid grid-cols-2 ${short ? 'gap-1' : 'gap-1.5'}`}>
            {activePet(bout[side]).moves.map((id) => {
              const m = moveById(id)
              if (!m) return null
              const no = turnProblem(bout, side, { kind: 'move', moveId: id }) ?? (fitsClock(m, left) ? null : 'Not enough time left this round.')
              return (
                <button
                  key={id}
                  type="button"
                  disabled={!!no}
                  title={no ?? undefined}
                  onMouseEnter={() => setHint(id)}
                  onFocus={() => setHint(id)}
                  onClick={() => pick({ kind: 'move', moveId: id })}
                  className={`min-h-11 rounded-xl border border-line-strong bg-panel text-left leading-tight hover:bg-panel-3 disabled:cursor-not-allowed disabled:opacity-40 ${short ? 'px-1.5 py-0.5 text-xs' : 'px-2 py-1 text-sm'}`}
                >
                  {/* the name and its Grit on one line, the ride under it; its type only on a wide window or with What they do */}
                  <div className="flex items-baseline justify-between gap-1.5">
                    <span className="font-semibold">
                      {m.name} <span className={`eyebrow text-ink-faint ${all ? '' : short ? 'hidden' : 'max-md:hidden'}`}>{TYPE_NAME[m.type]}</span>
                    </span>
                    <span className="shrink-0 font-display text-xs text-ink-dim">{costOf(bout[side], m)} Grit</span>
                  </div>
                  {all && <div className="text-xs text-ink-dim">{m.does}</div>}
                  <div className="font-display text-xs text-ink-dim">{askLine(m.ask, ftp)}</div>
                </button>
              )
            })}
          </div>
          {!all && shown && <p className="text-xs text-ink-dim">{`${shown.name}: ${shown.does}`}</p>}
          <div className={`flex flex-wrap ${short ? 'gap-1' : 'gap-2'}`}>
            {bout[side].pets.map((p, i) =>
              i === bout[side].active ? null : (
                <Button key={p.id + i} size="sm" disabled={p.legs <= 0} onClick={() => pick({ kind: 'swap', to: i })}>
                  Swap to {p.name}
                </Button>
              ),
            )}
            <Button size="sm" onClick={() => pick({ kind: 'rest' })}>
              Rest
            </Button>
          </div>
        </div>
      )}
      {(phase.k === 'ride' || phase.k === 'ready') && move && (
        <div className="space-y-1">
          <p className="eyebrow text-ink-faint">{phase.k === 'ready' ? `${move.name} in ${phase.left}` : move.name}</p>
          <p className="font-display text-4xl">{band?.rest ? 'Ease off' : band ? `${band.lo}${band.hi === null ? '+' : `–${band.hi}`} W` : '…'}</p>
          <p className={`font-display text-2xl ${phase.k === 'ready' || band?.rest ? 'text-ink-dim' : scoring ? 'text-good' : 'text-warn'}`}>
            {watts === null ? 'No power' : `${Math.round(watts)} W`}
            {phase.k === 'ride' && !band?.rest && watts !== null && (
              <span className="ml-3 text-base">{inBand ? (spin ?? 'in the band') : band && watts < band.lo ? 'more' : 'less'}</span>
            )}
          </p>
          {(band?.rpmMin || band?.rpmMax) && (
            <p className="text-ink-dim">
              {rpmWords(band.rpmMin, band.rpmMax)}. You’re at {rpm === null ? 'no reading' : `${Math.round(rpm)} rpm`}.
            </p>
          )}
          {phase.k === 'ride' && <p className="text-ink-dim">{phase.left} s left</p>}
          {phase.k === 'ride' && <Efforts me={s.efforts.me} them={s.efforts.them} name={them} />}
        </div>
      )}
      {row.theirsIn && <p className="mt-2 text-sm text-ink-dim">{them} has picked their move.</p>}
    </Panel>
  )
}

/** The fullest an effort bar draws, % of what's asked: past it the bar is simply full. */
const EFFORT_FULL = 150

/**
 * Both riders' effort this second, each as a share of what their own move asks (idea 3), so a rider can see the other
 * going for it whatever their FTPs. The tick marks 100 %: on target. The other side's bar waits while they aren't
 * riding a move, and never shows their watts.
 */
export function Efforts({ me, them, name }: { me: number | null; them: number | null; name: string }) {
  return (
    <div className="mt-1 space-y-1" data-testid="live-efforts">
      <EffortBar label="You" pct={me} idle="No power" />
      <EffortBar label={name} pct={them} idle="Not riding a move right now" />
    </div>
  )
}

function EffortBar({ label, pct, idle }: { label: string; pct: number | null; idle: string }) {
  const w = pct === null ? 0 : Math.min(pct, EFFORT_FULL) / EFFORT_FULL
  const tone = pct === null ? '' : pct >= 100 ? 'bg-good' : pct >= 85 ? 'bg-warn' : 'bg-ink-faint'
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-20 shrink-0 truncate text-ink-dim">{label}</span>
      <div
        className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-panel-3"
        role="meter"
        aria-label={label === 'You' ? 'Your effort' : `${label}'s effort`}
        aria-valuemin={0}
        aria-valuemax={EFFORT_FULL}
        aria-valuenow={pct ?? undefined}
        aria-valuetext={pct === null ? idle : `${pct} % of the target`}
      >
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${w * 100}%` }} />
        <div className="absolute inset-y-0 w-px bg-ink" style={{ left: `${(100 / EFFORT_FULL) * 100}%` }} />
      </div>
      <span className="w-10 shrink-0 text-right font-display text-ink-dim">{pct === null ? '–' : `${pct} %`}</span>
    </div>
  )
}

function Panel({ children, short = false }: { children: React.ReactNode; short?: boolean }) {
  return <div className={`rounded-xl border border-line-strong bg-panel-2 ${short ? 'p-1.5' : 'p-2 md:p-3'}`}>{children}</div>
}

const rpmWords = (min?: number, max?: number): string => (min && max ? `${min}–${max} rpm` : min ? `${min} rpm or more` : `${max} rpm or less`)

/**
 * Friends watching this ride cheering: the ride screen's sky is under the fight, so their words show here, a line
 * each while their bubble would be up (the players' test: cheers never reached the bike fight).
 */
function WatchCheers() {
  const { cheers, watchers } = useWatchHost(useShallow((s) => ({ cheers: s.cheers, watchers: s.watchers })))
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!cheers.length) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [cheers.length])
  const fresh = cheers.filter((c) => now - c.at < BUBBLE_MS).slice(-2)
  if (!fresh.length) return null
  return (
    <div className="flex flex-col gap-0.5 rounded-md bg-panel-2 px-2 py-1 text-xs" aria-live="polite" data-testid="live-cheers">
      {fresh.map((c) => (
        <p key={c.id} className="truncate">
          <span className="font-semibold">{watchers.find((w) => w.id === c.from)?.name ?? 'A friend'}</span> <span className="text-ink-dim">cheers:</span> {c.text}
        </p>
      ))}
    </div>
  )
}
