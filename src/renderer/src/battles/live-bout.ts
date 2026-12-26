// A live bout on the bike, run for the whole app rather than by its page
// (pet-battles branch): once the rider says they're ready, the rounds go on
// whatever page is open, so looking at the map or losing the page for a moment
// never loses a round. Each round is core/battles/live.ts: easy, pick, get
// ready, ride. The move is judged from the ride's own readings and sent as the
// round's turn, again until it's in.
//
// The rider's ride is an ordinary free ride (live-ride.ts), recorded and saved
// as one. The trainer either holds the watts for them (ERG, a slope for a
// sprint) or stays on a level they shift themselves. A rider already on a
// workout or a route keeps their trainer as that ride has it, and the bout
// judges their power as it comes. A safety line from the coach (distress, a
// heart rate that looks wrong) makes the round a rest and eases the trainer.
import type { Desired } from '@core/control/trainer-controller'
import { gradeForWatts } from '@core/control/trainer-controller'
import { battleFtp } from '@core/battles/clean'
import { effortPct, fitsClock, livePhase, liveTarget, openedIn, rideMove, type LivePhase, type LiveSample } from '@core/battles/live'
import { boutView, isLiveBout, LIVE_TURN_S, type BoutRow, type Turn } from '@core/battles/match'
import { moveById, type Move } from '@core/battles/moves'
import { communityStore } from '../community/runtime'
import { athleteSnapshot } from '../db/athlete-repo'
import { dropRoadThisRide } from '../journeys/road'
import { getRuntime } from '../runtime/composition'
import { liveStore } from '../stores/live'
import { rideStore } from '../stores/ride'
import { petBouts, refreshBouts } from './bouts'
import { boutsStore } from './bouts-store'
import { setBoutTarget } from './live-ride'
import { liveBoutStore, NOT_ON, type Holds, type LiveBoutState, type LiveRider, type LiveRound } from './live-bout-store'

const TICK_MS = 250
/** A turn that didn't go is sent again this often. */
const RESEND_MS = 2_000
/** The level a rider who shifts for themselves starts on, %. */
const START_LEVEL_PCT = 20
/** The level a safety line eases to, %. */
const EASED_LEVEL_PCT = 10
/** The rider's effort goes to the other side this often while they ride a move… */
const EFFORT_SEND_MS = 1_000
/** …and theirs is read this often. */
const EFFORT_READ_MS = 2_000

export async function readRider(): Promise<LiveRider> {
  const a = await athleteSnapshot()
  return { ftp: battleFtp(a.ftpW), maxHr: a.hrZones?.maxHr ?? a.maxHr ?? null, real: !a.ftpDefault }
}

/** What's still missing before a rider can fight on the bike, or null. */
export function notReady(c: { rider: LiveRider | null; power: number | null; simulated: boolean; dev: boolean; riding: boolean }): string | null {
  if (!c.rider) return 'Reading your FTP…'
  if (!c.rider.real || !c.rider.ftp) return 'Set your FTP in Settings → Athlete & FTP first: every move asks for a share of it.'
  if (c.simulated && !c.dev) return 'A live bout needs a real trainer or power meter.'
  if (!c.riding) return 'Start riding. It’s recorded and saved like any free ride.'
  if (c.power === null) return 'No power reading yet. Connect your trainer or power meter and start pedaling.'
  return null
}

/** The moves' turn once ridden: what goes to the database. A rest without readings enough to judge it by. */
export function riddenTurn(turn: Turn | null, samples: readonly LiveSample[], rider: LiveRider | null): Turn {
  if (!turn) return { kind: 'rest' }
  if (turn.kind !== 'move') return turn
  const move = moveById(turn.moveId)
  if (!move || !rider?.ftp) return { kind: 'rest' }
  const r = rideMove(move, samples, rider.ftp, { maxHr: rider.maxHr })
  return { kind: 'move', moveId: turn.moveId, clean: r.clean, ...(r.overcooked ? { overcooked: true } : {}), ...(r.under ? { under: r.under } : {}) }
}

export const moveOf = (r: LiveRound | null): Move | null => (r?.turn?.kind === 'move' ? (moveById(r.turn.moveId) ?? null) : null)

/** Where the rider is in the round now, or null between rounds and once their turn is away. */
export function phaseNow(s: Pick<LiveBoutState, 'round' | 'now'>): LivePhase | null {
  const r = s.round
  if (!r || r.sent !== 'no') return null
  return livePhase((s.now - r.openedAt) / 1000, r.round === 1, moveOf(r), r.pickedAt)
}

let samples: LiveSample[] = []
let timer: ReturnType<typeof setInterval> | null = null
let offSafety: (() => void) | null = null
let sendAt = 0
let sending = false
let effortSentAt = 0
let effortReadAt = 0
let effortBusy = false
/** The sprint slope set for this part, so it's set once and the rider spins up against it. */
let slopeFor: { key: string; gradePct: number } | null = null

const rowNow = (): BoutRow | null => boutsStore.getState().rows?.find((r) => r.id === liveBoutStore.getState().boutId) ?? null

/** The rider is on the bike and ready: the bout's rounds start for them. */
export async function getOn(row: BoutRow, holds: Holds): Promise<void> {
  const rider = await readRider()
  const f = liveStore.getState()
  const rt = getRuntime()
  const why = notReady({ rider, power: f.power, simulated: f.simulated, dev: import.meta.env.DEV, riding: rideStore.getState().active })
  if (why) throw new Error(why)
  if (!isLiveBout(row) || row.status !== 'on') throw new Error('That bout isn’t on.')
  stop()
  // another ride's plan has the trainer: the bout leaves it alone
  const own = rt.rides.session?.kind === 'free'
  // a free ride on a journey's Road would set the trainer over the bout's
  if (own) dropRoadThisRide()
  liveBoutStore.setState({ ...NOT_ON, boutId: row.id, holds: own ? holds : 'ride', rider, now: Date.now() })
  if (own && holds === 'me') rt.controller.setDesired({ mode: 'resistance', pct: START_LEVEL_PCT })
  offSafety = rt.coach.onSafety(ease)
  timer = setInterval(tick, TICK_MS)
  tick()
}

function stop(): void {
  if (timer) clearInterval(timer)
  timer = null
  offSafety?.()
  offSafety = null
  samples = []
  slopeFor = null
  effortSentAt = 0
  effortReadAt = 0
  setBoutTarget(null)
}

/** Off the bike: the trainer goes back to an easy level (or is let go with no ride), and `left` says why. */
export function getOff(left: string | null = null): void {
  const was = liveBoutStore.getState()
  stop()
  liveBoutStore.setState({ ...NOT_ON, holds: was.holds === 'ride' ? 'trainer' : was.holds, left })
  if (was.boutId === null || was.holds === 'ride') return
  getRuntime().controller.setDesired(rideStore.getState().active ? { mode: 'resistance', pct: START_LEVEL_PCT } : { mode: 'idle' })
}

/** Pick this round's turn. A swap or a rest goes at once; a move is ridden first. */
export function pick(turn: Turn): void {
  const s = liveBoutStore.getState()
  if (phaseNow({ ...s, now: Date.now() })?.k !== 'pick' || !s.round) return
  const now = Date.now()
  if (turn.kind === 'move') {
    const move = moveById(turn.moveId)
    const row = rowNow()
    if (!move || !row || !fitsClock(move, (row.dueAt - now) / 1000)) return
  }
  samples = []
  liveBoutStore.setState({ now, round: { ...s.round, turn, pickedAt: (now - s.round.openedAt) / 1000, sent: turn.kind === 'move' ? 'no' : 'sending' } })
  sendAt = 0
  tick()
}

/** The coach saw something wrong: this round is a rest, and the trainer goes easy. */
function ease(): void {
  const s = liveBoutStore.getState()
  if (!s.boutId) return
  if (s.holds === 'me') getRuntime().controller.setDesired({ mode: 'resistance', pct: EASED_LEVEL_PCT })
  if (!s.round || s.round.sent !== 'no') return
  sendAt = 0
  liveBoutStore.setState({ round: { ...s.round, turn: { kind: 'rest' }, eased: true, sent: 'sending' } })
}

/** ± on the level, for a rider without a shifter. */
export function nudgeLevel(delta: number): void {
  const c = getRuntime().controller
  const d = c.snapshot.desired
  if (liveBoutStore.getState().holds !== 'me' || d.mode !== 'resistance') return
  c.setDesired({ mode: 'resistance', pct: Math.min(100, Math.max(0, d.pct + delta)) })
}

function hold(s: LiveBoutState): void {
  if (s.holds !== 'trainer' || !s.rider?.ftp) return
  const c = getRuntime().controller
  const phase = phaseNow(s) ?? ({ k: 'done' } as const)
  const t = liveTarget(phase, moveOf(s.round), s.rider.ftp, c.takesSim)
  let want: Desired
  if (t.k === 'erg') {
    slopeFor = null
    want = { mode: 'erg', watts: t.watts }
  } else {
    const key = `${s.round?.round}:${t.part}`
    if (slopeFor?.key !== key) {
      const kmh = liveStore.getState().speedKmh
      const grade = gradeForWatts(t.watts, kmh === null ? null : kmh / 3.6, c.currentSettings)
      // with no speed to work a slope from, ERG is the way to those watts
      slopeFor = grade === null ? null : { key, gradePct: Math.max(0, grade) }
    }
    want = slopeFor ? { mode: 'sim', gradePct: slopeFor.gradePct } : { mode: 'erg', watts: t.watts }
  }
  setBoutTarget(want, phase.k === 'ride' ? (moveOf(s.round)?.name ?? null) : 'Easy')
  const d = c.snapshot.desired
  const same = d.mode === want.mode && (d.mode !== 'erg' || want.mode !== 'erg' || d.watts === want.watts) && (d.mode !== 'sim' || want.mode !== 'sim' || d.gradePct === want.gradePct)
  if (!same) c.setDesired(want)
}

function send(row: BoutRow, r: LiveRound): void {
  if (sending || Date.now() < sendAt) return
  const turn = riddenTurn(r.turn, samples, liveBoutStore.getState().rider)
  sending = true
  void petBouts
    .turn(row.id, r.round, turn)
    .then(() => {
      const s = liveBoutStore.getState()
      if (s.boutId === row.id && s.round?.round === r.round) liveBoutStore.setState({ round: { ...s.round, sent: 'in' } })
    })
    .catch(() => undefined)
    .finally(() => {
      sending = false
      sendAt = Date.now() + RESEND_MS
      void refreshBouts()
    })
}

/**
 * Both riders' effort while a move is ridden (idea 3): the rider's own share of what's asked goes to the database once
 * a second and the other's is read every two, each best effort (a missed one is just a bar that waits). Between moves
 * both bars clear.
 */
function effortsNow(s: LiveBoutState, row: BoutRow, phase: LivePhase | null, me: string): LiveBoutState['efforts'] {
  if (phase?.k !== 'ride' || !s.round || !s.rider?.ftp) return { me: null, them: null }
  const now = s.now
  const target = liveTarget(phase, moveOf(s.round), s.rider.ftp, false).watts
  const mine = effortPct(liveStore.getState().power, target)
  const round = s.round.round
  if (mine !== null && now - effortSentAt >= EFFORT_SEND_MS) {
    effortSentAt = now
    void petBouts.effort(row.id, round, mine).catch(() => undefined)
  }
  if (!effortBusy && now - effortReadAt >= EFFORT_READ_MS) {
    effortReadAt = now
    effortBusy = true
    const side = row.a === me ? 'a' : 'b'
    void petBouts
      .efforts(row.id)
      .then((e) => {
        const t = liveBoutStore.getState()
        if (t.boutId !== row.id || t.round?.round !== round) return
        liveBoutStore.setState({ efforts: { ...t.efforts, them: side === 'a' ? e.b : e.a } })
      })
      .catch(() => undefined)
      .finally(() => {
        effortBusy = false
      })
  }
  return { me: mine, them: s.efforts.them }
}

function tick(): void {
  const s = liveBoutStore.getState()
  if (!s.boutId || !s.rider) return
  const now = Date.now()
  if (!rideStore.getState().active) return getOff('Your ride ended. Start another to carry on, before the clock runs out.')
  const row = rowNow()
  const me = communityStore.getState().profile?.userId
  if (!row || !me) return
  if (row.status !== 'on') return getOff()
  const next = boutView(row, me)?.next
  let round = s.round
  if (next === 'go' && round?.round !== row.round) {
    const first = row.round === 1
    const since = first ? 0 : LIVE_TURN_S - (row.dueAt - now) / 1000
    round = { round: row.round, openedAt: now - openedIn(first, since) * 1000, turn: null, pickedAt: null, sent: 'no', eased: false }
    samples = []
  } else if (round && round.sent === 'sending' && row.mine && row.round === round.round) round = { ...round, sent: 'in' }
  let state: LiveBoutState = { ...s, now, round }
  const phase = phaseNow(state)
  if (round && phase?.k === 'ride') {
    const f = liveStore.getState()
    samples[phase.t] = { watts: f.power, rpm: f.cadence, hr: f.hr, erg: f.trainer.mode === 'erg' }
  }
  if (round && phase?.k === 'done') {
    round = { ...round, sent: 'sending' }
    sendAt = 0
    state = { ...state, round }
  }
  state = { ...state, efforts: effortsNow(state, row, phase, me) }
  liveBoutStore.setState(state)
  hold(state)
  if (round && round.sent === 'sending' && round.round === row.round) send(row, round)
}
