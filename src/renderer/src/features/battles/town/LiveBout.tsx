import { useEffect, useState } from 'react'
import { activePet, costOf, type Bout, type SideId } from '@core/battles/bout'
import { bandAt, fitsClock } from '@core/battles/live'
import { boutView, turnProblem, type BoutRow } from '@core/battles/match'
import { moveById } from '@core/battles/moves'
import { petBouts } from '../../../battles/bouts'
import { getOff, getOn, moveOf, notReady, nudgeLevel, phaseNow, pick, readRider } from '../../../battles/live-bout'
import { boutRidePlan } from '../../../battles/live-ride'
import { useLiveBout, type LiveRider } from '../../../battles/live-bout-store'
import { getRuntime } from '../../../runtime/composition'
import { useLive } from '../../../stores/live'
import { useRide } from '../../../stores/ride'
import { Button } from '../../../ui/Button'
import { Card, CardBody, CardHeader } from '../../../ui/Card'
import { Segmented } from '../../../ui/Segmented'
import { useNow } from '../../../ui/useNow'
import { RecordingBar } from '../../ride/RecordingBar'
import { Arena, GiveUp, Log } from '../bout-words'
import { rowWords } from '../bout-rows'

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
  run,
}: {
  row: BoutRow
  me: string
  them: string
  onClose: () => void
  run: (f: () => Promise<unknown>) => Promise<void>
}) {
  const on = useLiveBout((s) => s.boutId === row.id)
  const now = useNow(1000)
  const riding = useRide((s) => s.active)
  const view = boutView(row, me)
  if (!view) return null
  const { bout, side } = view
  const fighting = row.status === 'on' && (view.next === 'go' || view.next === 'wait')
  return (
    <Card data-testid="live-bout">
      <CardHeader
        title={`You vs ${them}, on the bike`}
        subtitle="Live: pick a move, then ride it. How you ride it is how hard it hits."
        actions={
          <Button size="sm" variant="ghost" onClick={onClose}>
            Close
          </Button>
        }
      />
      <CardBody className="space-y-3 py-4">
        {bout && (
          <Arena
            bout={bout}
            logs={view.logs}
            side={side}
            theirs={`${them}’s`}
            ribbon={`LIVE HALL  ·  ON THE BIKE  ·  YOU VS ${them.toUpperCase()}  ·  ROUND ${row.round}  ·  `}
          />
        )}
        {fighting && !on && <GetOn row={row} them={them} left={Math.max(0, Math.round((row.dueAt - now) / 1000))} />}
        {fighting && on && bout && <Round row={row} bout={bout} side={side} them={them} />}
        {!(fighting && !on) && riding && <RecordingBar />}
        {!fighting && <p className="font-semibold">{`${rowWords(row, me).charAt(0).toUpperCase()}${rowWords(row, me).slice(1)}.`}</p>}
        {view.logs.length > 0 && <Log logs={view.logs} side={side} them={them} />}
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
      {missing && <p className="text-sm text-ink-dim">{missing}</p>}
      {said && <p className="text-sm text-bad">{said}</p>}
      <RecordingBar plan={() => boutRidePlan(`Live bout with ${them}`)} startLabel="Start riding" />
      <Button
        variant="primary"
        disabled={!!missing}
        onClick={() => {
          setSaid(null)
          void getOn(row, trainer ? holds : 'me').catch((e: unknown) => setSaid(e instanceof Error ? e.message : String(e)))
        }}
      >
        Ready to fight
      </Button>
    </div>
  )
}

/** One round as it's ridden. */
function Round({ row, bout, side, them }: { row: BoutRow; bout: Bout; side: SideId; them: string }) {
  const s = useLiveBout((x) => x)
  const watts = useLive((f) => f.power)
  const rpm = useLive((f) => f.cadence)
  const round = s.round?.round === row.round ? s.round : null
  const phase = round ? phaseNow(s) : null
  const move = moveOf(round)
  const ftp = s.rider?.ftp ?? null
  if (!round || !phase || phase.k === 'done') {
    return (
      <Panel>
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
  return (
    <Panel>
      {phase.k === 'easy' && (
        <p className="font-display text-2xl">
          Easy <span className="text-ink-dim">· {phase.left} s</span>
        </p>
      )}
      {phase.k === 'pick' && (
        <div className="space-y-2">
          <p className="font-display text-2xl">
            Pick a move <span className="text-ink-dim">· {phase.left} s</span>
          </p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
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
                  onClick={() => pick({ kind: 'move', moveId: id })}
                  className="min-h-11 rounded-xl border border-line-strong bg-panel px-3 py-2 text-left text-sm hover:bg-panel-3 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <div className="font-semibold">
                    {m.name} <span className="eyebrow text-ink-faint">{TYPE_NAME[m.type]}</span>
                  </div>
                  <div className="text-xs text-ink-dim">{m.does}</div>
                  <div className="font-display text-xs text-ink-dim">
                    {askWords(m.ask, ftp)} · {costOf(bout[side], m)} Grit
                  </div>
                </button>
              )
            })}
          </div>
          <div className="flex flex-wrap gap-2">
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
          <p className="font-display text-5xl">{band?.rest ? 'Ease off' : band ? `${band.lo}${band.hi === null ? '+' : `–${band.hi}`} W` : '…'}</p>
          <p className={`font-display text-3xl ${phase.k === 'ready' || band?.rest ? 'text-ink-dim' : scoring ? 'text-good' : 'text-warn'}`}>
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
        </div>
      )}
      {s.holds === 'me' && (
        <div className="mt-3 flex items-center gap-2">
          <Button size="sm" onClick={() => nudgeLevel(-2)}>
            Easier
          </Button>
          <Button size="sm" onClick={() => nudgeLevel(2)}>
            Harder
          </Button>
          <span className="text-xs text-ink-faint">Or shift your own gears.</span>
        </div>
      )}
      {row.theirsIn && <p className="mt-2 text-sm text-ink-dim">{them} has gone.</p>}
    </Panel>
  )
}

function Panel({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl border border-line-strong bg-panel-2 p-4">{children}</div>
}

const rpmWords = (min?: number, max?: number): string => (min && max ? `${min}–${max} rpm` : min ? `${min} rpm or more` : `${max} rpm or less`)

/** The ask in a few words: "8 s at 375 W+", or "40 s at 260–290 W". */
function askWords(ask: readonly { s: number; lo: number; hi: number | null }[], ftp: number | null): string {
  const total = ask.reduce((a, p) => a + p.s, 0)
  const p = ask[0]
  if (!p) return ''
  const at = (pct: number) => (ftp ? Math.round((pct * ftp) / 100) : pct)
  const unit = ftp ? 'W' : '%'
  return `${total} s at ${at(p.lo)}${p.hi === null ? ` ${unit}+` : `–${at(p.hi)} ${unit}`}${ask.length > 1 ? ' and more' : ''}`
}
