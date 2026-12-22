import { useEffect, useRef, useState } from 'react'
import { activePet, costOf, type Bout, type SideId } from '@core/battles/bout'
import { battleFtp } from '@core/battles/clean'
import { bandAt, liveDesired, livePhase, rideMove, type LiveSample } from '@core/battles/live'
import { boutView, turnProblem, type BoutRow, type Turn } from '@core/battles/match'
import { moveById } from '@core/battles/moves'
import { athleteSnapshot } from '../../../db/athlete-repo'
import { petBouts } from '../../../battles/bouts'
import { finishBoutRide, holdBoutRide, setBoutTarget } from '../../../battles/live-ride'
import { liveStore, useLive } from '../../../stores/live'
import { Button } from '../../../ui/Button'
import { Card, CardBody, CardHeader } from '../../../ui/Card'
import { Arena, Log } from '../BoutsPage'

const TYPE_NAME = { sprint: 'Sprint', climb: 'Climb', diesel: 'Diesel', spin: 'Spin' } as const

/**
 * A live bout on the bike (core/battles/live.ts): each round 30 s easy, 15 s to pick, then the move's ask ridden there
 * and then, judged as you ride it and sent with how you rode it. Nothing is spent: the riding is the move.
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
  const view = boutView(row, me)
  const [ftp, setFtp] = useState<Rider | null>(null)
  useEffect(() => {
    void athleteSnapshot().then((a) => setFtp({ ftp: battleFtp(a.ftpW), maxHr: a.hrZones?.maxHr ?? a.maxHr ?? null, real: !a.ftpDefault }))
  }, [])
  // the bout is a ride: it records while this is open, and the trainer follows the bout unless the rider turns that off
  const [driving, setDriving] = useState<boolean | null>(null)
  const [rideError, setRideError] = useState<string | null>(null)
  const [follow, setFollow] = useState(true)
  const on = row.status === 'on'
  useEffect(() => {
    if (!on) return
    return holdBoutRide(
      `Live bout with ${them}`,
      (d) => setDriving(d),
      (e) => setRideError(e instanceof Error ? e.message : String(e)),
    )
  }, [on, them])
  if (!view) return null
  const bout = view.bout
  const side = view.side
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
        {rideError && <p className="text-sm text-warn">{rideError}</p>}
        {driving === true && on && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} />
            Your trainer holds each move’s watts (ERG; sprints go to a level). This bout is recording as a ride.
          </label>
        )}
        {driving === false && on && (
          <p className="text-sm text-ink-dim">You’re already riding, so your trainer stays as that ride has it. The bout judges your power as it comes.</p>
        )}
        {ftp && !ftp.real && <p className="text-sm text-warn">Set your FTP in Settings → Athlete & FTP first: every ask is a share of it.</p>}
        {bout && (
          <Arena
            bout={bout}
            logs={view.logs}
            side={side}
            theirs={`${them}’s`}
            ribbon={`LIVE HALL  ·  ON THE BIKE  ·  YOU VS ${them.toUpperCase()}  ·  ROUND ${row.round}  ·  `}
          />
        )}
        {bout && view.next === 'go' && !row.mine && (
          <RoundPanel key={row.round} row={row} bout={bout} side={side} rider={ftp} run={run} them={them} follow={driving === true && follow} />
        )}
        {bout && view.next === 'go' && row.mine && <p className="text-ink-dim">Sent. Waiting on {them}.</p>}
        {bout && view.next === 'wait' && row.status === 'on' && <p className="text-ink-dim">Waiting on {them}. Keep spinning easy.</p>}
        {row.status === 'over' && (
          <div className="flex flex-wrap items-center gap-3">
            <p className="font-semibold">{row.winner === side ? 'You won the bout.' : `${them} won the bout.`}</p>
            {driving && (
              <Button
                size="sm"
                onClick={() =>
                  void finishBoutRide().then(
                    () => setDriving(false),
                    (e) => setRideError(String(e)),
                  )
                }
              >
                Save the ride
              </Button>
            )}
          </div>
        )}
        {view.logs.length > 0 && <Log logs={view.logs} side={side} them={them} />}
      </CardBody>
    </Card>
  )
}

interface Rider {
  readonly ftp: number | null
  readonly maxHr: number | null
  readonly real: boolean
}

/** One round, from the easy spell to sending the move as ridden. Keyed by the round, so each starts afresh. */
function RoundPanel({
  row,
  bout,
  side,
  rider,
  run,
  them,
  follow,
}: {
  row: BoutRow
  bout: Bout
  side: SideId
  rider: Rider | null
  run: (f: () => Promise<unknown>) => Promise<void>
  them: string
  follow: boolean
}) {
  const [opened] = useState(() => Date.now())
  const [turn, setTurn] = useState<Turn | null>(null)
  const [pickedAt, setPickedAt] = useState<number | null>(null)
  const [sent, setSent] = useState(false)
  const samples = useRef<LiveSample[]>([])
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [])
  const move = turn?.kind === 'move' ? (moveById(turn.moveId) ?? null) : null
  const s = (now - opened) / 1000
  const phase = livePhase(s, row.round === 1, move, pickedAt)

  // the trainer follows the bout: easy between moves, each part of the move as it comes
  const ftpW = rider?.ftp ?? null
  const phaseKey = phase.k === 'ride' ? `ride:${phase.t}` : phase.k
  useEffect(() => {
    if (!follow || ftpW === null) {
      setBoutTarget(null)
      return
    }
    const at = livePhase(s, row.round === 1, move, pickedAt)
    setBoutTarget(liveDesired(at, move, ftpW), move && at.k === 'ride' ? move.name : 'Easy')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phaseKey, follow, ftpW])

  // a sample a second while riding
  const ridingT = !sent && phase.k === 'ride' ? phase.t : -1
  useEffect(() => {
    if (ridingT < 0) return
    const f = liveStore.getState()
    samples.current[ridingT] = { watts: f.power, rpm: f.cadence, hr: f.hr, erg: f.trainer.mode === 'erg' }
  }, [ridingT])

  // the round's end: the move as ridden, or a rest when nothing was picked
  const due = !sent && phase.k === 'done' && rider !== null
  useEffect(() => {
    if (!due) return
    let t: Turn = turn ?? { kind: 'rest' }
    if (t.kind === 'move') {
      const m = moveById(t.moveId)
      const got = samples.current.filter(Boolean)
      const erg = got.filter((x) => x.erg).length > got.length / 2
      t = m && rider?.ftp ? { kind: 'move', moveId: t.moveId, ...ride(rideMove(m, samples.current, rider.ftp, { erg, maxHr: rider.maxHr })) } : { kind: 'rest' }
    }
    const go = t
    queueMicrotask(() => setSent(true))
    void run(() => petBouts.turn(row.id, row.round, go))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [due])

  const watts = useLive((f) => f.power)
  const pick = (t: Turn) => {
    setTurn(t)
    setPickedAt(s)
    // a swap or a rest goes at once; a move is ridden first
    if (t.kind !== 'move') {
      setSent(true)
      void run(() => petBouts.turn(row.id, row.round, t))
    }
  }
  if (sent) return <p className="text-ink-dim">Sent. Waiting on {them}.</p>
  const band = move && phase.k === 'ride' && rider?.ftp ? bandAt(move, phase.t, rider.ftp) : null
  const inBand = band && watts !== null ? watts >= band.lo && (band.hi === null || watts <= band.hi) : false
  return (
    <div className="rounded-xl border border-line-strong bg-panel-2 p-4" aria-live="polite">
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
              const why = turnProblem(bout, side, { kind: 'move', moveId: id })
              return (
                <button
                  key={id}
                  type="button"
                  disabled={!!why}
                  title={why ?? undefined}
                  onClick={() => pick({ kind: 'move', moveId: id })}
                  className="rounded-xl border border-line-strong bg-panel px-3 py-2 text-left text-sm hover:bg-panel-3 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <div className="font-semibold">
                    {m.name} <span className="eyebrow text-ink-faint">{TYPE_NAME[m.type]}</span>
                  </div>
                  <div className="text-xs text-ink-dim">{m.does}</div>
                  <div className="font-display text-xs text-ink-dim">
                    {askWords(m.ask)} · {costOf(bout[side], m)} Grit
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
      {phase.k === 'ride' && move && (
        <div className="space-y-1">
          <p className="eyebrow text-ink-faint">{move.name}</p>
          <p className="font-display text-5xl">{band?.rest ? 'Ease off' : band ? `${band.lo}${band.hi === null ? '+' : `–${band.hi}`} W` : '…'}</p>
          <p className={`font-display text-3xl ${band?.rest ? 'text-ink-dim' : inBand ? 'text-good' : 'text-warn'}`}>
            {watts === null ? 'No power' : `${Math.round(watts)} W`}
          </p>
          <p className="text-ink-dim">{phase.left} s left</p>
        </div>
      )}
      {phase.k === 'done' && <p className="text-ink-dim">Sending your move…</p>}
    </div>
  )
}

const ride = (r: { clean: number; overcooked: boolean; under: number }) => ({
  clean: r.clean,
  ...(r.overcooked ? { overcooked: true } : {}),
  ...(r.under ? { under: r.under } : {}),
})

/** The ask in a few words: "8 s at 150 %+", or "40 s at 105–115 %". */
function askWords(ask: readonly { s: number; lo: number; hi: number | null }[]): string {
  const total = ask.reduce((a, p) => a + p.s, 0)
  const p = ask[0]
  if (!p) return ''
  return `${total} s at ${p.lo}${p.hi === null ? ' %+' : `–${p.hi} %`}${ask.length > 1 ? ' and more' : ''}`
}
