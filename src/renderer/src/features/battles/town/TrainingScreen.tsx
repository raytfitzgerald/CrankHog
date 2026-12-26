// The training track in the game (Ray, 25 December 2026): the session's workout runs as any ride does, and this
// shows it in the town's own look. The Hoggeymon whose move is up trains beside you, its charge filling as you
// hold the band, with your power against the band and the time left. battles/training.ts follows the ride.
import { useNavigate } from '@tanstack/react-router'
import { MAX_CHARGES } from '@core/battles/bank'
import { bandWatts, moveById } from '@core/battles/moves'
import { chargesAfter, repVerdict, trainingMoves, type Training } from '@core/battles/track-live'
import type { TrackStep } from '@core/battles/track'
import { clearTraining, useTraining } from '../../../battles/training'
import { useTeam, type Member } from '../../../battles/team'
import { useLive } from '../../../stores/live'
import { useRide } from '../../../stores/ride'
import { formatDuration } from '../../../ui/format'
import { RideButtons } from '../../ride/RideButtons'
import { AvatarStage } from '../../avatar/AvatarStage'
import { useWardrobe } from '../../../wardrobe/store'
import { useGameKeys } from './game-keys'
import { Panel } from './game-ui'
import { PetIcon } from './PetIcon'
import { knowersOf, nextMove, rpmWords } from './training-words'
import type { Gain } from '@core/battles/earn-xp'
import { movesOf } from '../../../battles/team'
import { TrainingPet } from './TrainingPet'

const STEP_WORDS: Record<Exclude<TrackStep['kind'], 'move'>, string> = { warmup: 'Warm up', easy: 'Easy spin', cooldown: 'Cool down' }

export function TrainingScreen({ onClose }: { onClose: () => void }) {
  const run = useTraining((r) => r)
  const { team } = useTeam()
  const navigate = useNavigate()
  useGameKeys(true, (k) => k === 'b' && onClose())
  const planDone = useRide((s) => s.planFinished)
  if (!run) return null
  const t = run.training
  const moves = trainingMoves(t.steps)
  const step = t.at === null ? null : (t.steps[t.at] ?? null)
  const upNext = nextMove(t)
  const focus = step?.kind === 'move' ? step.moveId : upNext
  const knowers = focus ? knowersOf(team, focus) : []
  return (
    <Panel
      title="Training track"
      right={run.done ? 'Done' : <StepWords step={step} />}
      onBack={onClose}
      hint={run.done ? 'B back' : 'B back to town · the ride keeps going'}
    >
      <div className="flex h-full min-h-0 flex-col gap-[0.5em]">
        <div className="grid min-h-0 flex-1 grid-cols-[1.1fr_1fr] gap-[0.6em]">
          <Stage training={t} step={step} focus={focus} team={team} knowers={knowers} before={run.before} done={run.done} />
          <div className="flex min-h-0 flex-col gap-[0.5em]">
            {!run.done && <PowerGauge training={t} step={step} />}
            {run.done && <TeamGains team={team} training={t} before={run.before} gains={run.gains} thrown={!!run.thrown} />}
            <ul className="min-h-0 flex-1 space-y-[0.25em] overflow-y-auto" aria-label="Moves this session">
              {moves.map((id) => (
                <MoveRow key={id} id={id} training={t} before={run.before} on={step?.kind === 'move' && step.moveId === id} knower={knowersOf(team, id)[0]} />
              ))}
            </ul>
          </div>
        </div>
        {run.done ? (
          <div className="flex items-center justify-between gap-[1em] border-t-[0.12em] border-line pt-[0.4em] text-[0.8em]">
            <span>{run.thrown ? 'Ride thrown away. Nothing from it was kept.' : doneWords(t)}</span>
            <button
              type="button"
              onClick={() => (clearTraining(), onClose())}
              className="rounded-[0.3em] bg-accent px-[0.8em] py-[0.2em] font-display text-on-accent"
            >
              Done
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-[0.8em] border-t-[0.12em] border-line pt-[0.35em]">
            <RideClock />
            {planDone && <span className="font-display text-[0.75em] text-good">Session done. Press Finish to save it.</span>}
            <button type="button" onClick={() => void navigate({ to: '/ride' })} className="font-display text-[0.75em] text-ink-dim hover:text-ink">
              Full ride screen
            </button>
            <div className="ml-auto">
              <RideButtons />
            </div>
          </div>
        )}
      </div>
    </Panel>
  )
}

function RideClock() {
  const state = useRide((s) => s.snapshot?.state ?? 'idle')
  const moving = useRide((s) => s.snapshot?.movingS ?? 0)
  return (
    <span className="font-display text-[0.85em]">
      <span
        className={`mr-[0.4em] inline-block size-[0.55em] rounded-full ${state === 'paused' ? 'bg-warn' : state === 'riding' ? 'bg-bad' : 'bg-ink-faint'}`}
        aria-hidden="true"
      />
      {state === 'paused' ? 'Paused' : state === 'waiting' ? 'Start pedaling' : 'Recording'} · {formatDuration(moving)}
    </span>
  )
}

function StepWords({ step }: { step: TrackStep | null }) {
  const left = useRide((s) => s.plan?.segmentRemainingS ?? null)
  const words = !step ? 'Starting' : step.kind === 'move' ? `${moveById(step.moveId)?.name ?? 'Move'} · rep ${step.rep} of ${step.reps}` : STEP_WORDS[step.kind]
  return (
    <span>
      {words}
      {left !== null && <span className="ml-[0.5em] text-ink">{formatDuration(Math.max(0, Math.round(left)))}</span>}
    </span>
  )
}

function Stage({
  training: t,
  step,
  focus,
  team,
  knowers,
  before,
  done,
}: {
  training: Training
  step: TrackStep | null
  focus: string | null
  team: readonly Member[]
  knowers: readonly Member[]
  before: Readonly<Record<string, number>>
  done: boolean
}) {
  const v = t.rep ? repVerdict(t.rep.tally) : null
  const working = step?.kind === 'move'
  const fill = working && v ? Math.min(1, v.share) : 0
  const name = focus ? (moveById(focus)?.name ?? '') : ''
  const look = useWardrobe((w) => w.look)
  return (
    <div className="relative flex min-h-0 flex-col items-center justify-end overflow-hidden rounded-[0.4em] border-[0.15em] border-line bg-bg px-[0.6em] pb-[0.5em]">
      <span className="absolute top-[0.4em] left-[0.6em] eyebrow text-ink-dim">
        {done ? 'Session over' : working ? 'Training now' : focus ? 'Up next' : 'Last stretch'}
      </span>
      <div className="relative flex min-h-0 w-full flex-1 items-end justify-center gap-[0.2em] overflow-hidden">
        <AvatarStage look={look} riding={!done} switcher={false} view="2d" label="You" className="relative w-[34%] max-w-[7em] min-w-0 shrink" />
        {team.map((m) => {
          const lead = knowers.some((k) => k.uid === m.uid)
          return (
            <div key={m.uid} className="relative flex min-w-0 shrink items-end justify-center" data-lead={lead || undefined}>
              {lead && (
                <div
                  aria-hidden="true"
                  className="absolute bottom-0 left-1/2 h-[22%] w-[110%] rounded-[50%] bg-accent/25 transition-[opacity,transform] duration-700"
                  style={{ opacity: working ? 0.35 + 0.65 * fill : 0.25, transform: `translateX(-50%) scale(${0.8 + 0.4 * fill})` }}
                />
              )}
              <TrainingPet
                id={m.id}
                mood={!lead || !working ? 'waiting' : v?.banking ? 'banking' : 'short'}
                held={lead && focus ? (t.held[focus] ?? 0) : 0}
                size={lead ? '4.5em' : '3em'}
              />
            </div>
          )
        })}
      </div>
      {focus && (
        <div className="w-full text-center">
          <div className="font-display text-[1.1em] leading-tight">{name}</div>
          <div className="text-[0.62em] text-ink-dim">
            {knowers.length ? `${knowers.map((k) => k.name).join(' and ')} train${knowers.length === 1 ? 's' : ''} it` : 'Your team trains it'}
          </div>
          <Pips have={Math.max(0, before[focus] ?? 0)} held={t.held[focus] ?? 0} filling={working ? fill : null} banking={!!v?.banking} />
        </div>
      )}
    </div>
  )
}

/** Three charges: banked before (solid), held this session (bright), and the one filling now. */
export function Pips({ have, held, filling, banking }: { have: number; held: number; filling: number | null; banking: boolean }) {
  const solid = Math.min(MAX_CHARGES, have)
  const bright = Math.min(MAX_CHARGES - solid, held)
  return (
    <div className="mt-[0.3em] flex justify-center gap-[0.3em]" aria-label={`${Math.min(MAX_CHARGES, have + held)} of ${MAX_CHARGES} charges`}>
      {Array.from({ length: MAX_CHARGES }, (_, i) => {
        const now = i === solid + bright && filling !== null
        return (
          <span key={i} className="relative h-[0.7em] w-[2.2em] overflow-hidden rounded-[0.2em] border-[0.1em] border-ink bg-panel">
            {i < solid && <span className="absolute inset-0 bg-ink-dim" />}
            {i >= solid && i < solid + bright && <span className="absolute inset-0 bg-accent" />}
            {now && (
              <span
                className={`absolute inset-y-0 left-0 transition-[width] duration-700 ${banking ? 'bg-good' : 'bg-warn'}`}
                style={{ width: `${Math.round(filling * 100)}%` }}
              />
            )}
          </span>
        )
      })}
    </div>
  )
}

function PowerGauge({ training: t, step }: { training: Training; step: TrackStep | null }) {
  const power = useLive((f) => f.power3s ?? f.power)
  const target = useRide((s) => s.plan?.targetW ?? null)
  const part = step?.kind === 'move' ? moveById(step.moveId)?.ask[step.part] : undefined
  const lo = part ? bandWatts(part.lo, t.ftp, 'lo') : null
  const hi = part && part.hi !== null ? bandWatts(part.hi, t.ftp, 'hi') : null
  const top = Math.max(hi ?? (lo ?? target ?? 200) * 1.3, power ?? 0, target ?? 0) * 1.15 || 1
  const at = (w: number) => `${Math.min(100, Math.max(0, (w / top) * 100))}%`
  const cadence = useLive((f) => f.cadence)
  const inBand = power !== null && lo !== null && power >= lo
  const rpmRule = part && (part.rpmMin !== undefined || part.rpmMax !== undefined) ? part : null
  const rpmOff =
    rpmRule && cadence !== null
      ? rpmRule.rpmMin !== undefined && cadence < rpmRule.rpmMin
        ? 'low'
        : rpmRule.rpmMax !== undefined && cadence > rpmRule.rpmMax
          ? 'high'
          : null
      : null
  // what's holding the rep back, power first: the charge fills only while both are right
  const holding = !part || power === null ? null : !inBand ? 'More power' : rpmOff === 'high' ? 'Spin slower' : rpmOff === 'low' ? 'Spin faster' : null
  return (
    <div className="rounded-[0.4em] border-[0.15em] border-line px-[0.6em] py-[0.35em]">
      <div className="flex items-baseline justify-between gap-[0.6em]">
        <span className="eyebrow text-ink-dim">Power</span>
        <span className={`font-display text-[1.6em] leading-none ${part ? (inBand ? 'text-good' : 'text-warn') : ''}`}>
          {power === null ? '—' : `${Math.round(power)} W`}
        </span>
      </div>
      <div className="relative mt-[0.3em] h-[0.8em] rounded-[0.2em] bg-bg" aria-hidden="true">
        {lo !== null && <span className="absolute inset-y-0 bg-good/35" style={{ left: at(lo), right: hi === null ? '0%' : `calc(100% - ${at(hi)})` }} />}
        {target !== null && <span className="absolute inset-y-[-0.15em] w-[0.12em] bg-ink-dim" style={{ left: at(target) }} />}
        {power !== null && <span className="absolute inset-y-[-0.25em] w-[0.3em] -translate-x-1/2 rounded-full bg-ink" style={{ left: at(power) }} />}
      </div>
      <div className="mt-[0.2em] text-[0.62em] text-ink-dim">
        {lo !== null
          ? `Band ${lo}${hi === null ? ' W or more' : `–${hi} W`}${target !== null ? ` · target ${target} W` : ''}`
          : target !== null
            ? `Target ${target} W`
            : 'Free ride'}
      </div>
      {rpmRule && (
        <div className="mt-[0.25em] flex items-baseline justify-between gap-[0.6em] border-t-[0.1em] border-line pt-[0.2em]">
          <span className="eyebrow text-ink-dim">Cadence</span>
          <span className="text-[0.62em] text-ink-dim">{rpmWords(rpmRule)}</span>
          <span className={`ml-auto font-display text-[1.2em] leading-none ${rpmOff ? 'text-warn' : cadence !== null ? 'text-good' : ''}`}>
            {cadence === null ? '—' : `${Math.round(cadence)} rpm`}
          </span>
        </div>
      )}
      {part && (
        <div className={`mt-[0.2em] font-display text-[0.8em] ${holding ? 'text-warn' : 'text-good'}`} aria-live="polite">
          {power === null ? 'No power reading' : (holding ?? 'Charging')}
        </div>
      )}
    </div>
  )
}

function MoveRow({
  id,
  training: t,
  before,
  on,
  knower,
}: {
  id: string
  training: Training
  before: Readonly<Record<string, number>>
  on: boolean
  knower: Member | undefined
}) {
  const m = moveById(id)
  const held = t.held[id] ?? 0
  const missed = t.missed[id] ?? 0
  return (
    <li className={`flex items-center gap-[0.4em] rounded-[0.3em] px-[0.3em] py-[0.1em] ${on ? 'bg-accent/15' : ''}`}>
      {knower ? <PetIcon id={knower.id} size="1.6em" /> : <span className="w-[1.6em]" />}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-display text-[0.85em] leading-tight">{m?.name ?? id}</span>
        <span className="block text-[0.58em] text-ink-dim">{held || missed ? `${held} held${missed ? `, ${missed} short` : ''}` : 'Not ridden yet'}</span>
      </span>
      <span className="font-display text-[0.75em] text-ink-dim">
        {chargesAfter(before, t, id)} of {MAX_CHARGES}
      </span>
    </li>
  )
}

function doneWords(t: Training): string {
  const held = Object.values(t.held).reduce((a, n) => a + n, 0)
  if (!held) return 'No reps held this time. Charges bank from reps ridden in their band.'
  return `${held} rep${held === 1 ? '' : 's'} held. They bank as charges once the ride is saved.`
}

/** After the session: each of the team, the charges its moves banked and the XP it earned from the ride. */
function TeamGains({
  team,
  training: t,
  before,
  gains,
  thrown,
}: {
  team: readonly Member[]
  training: Training
  before: Readonly<Record<string, number>>
  gains: readonly Gain[] | undefined
  thrown: boolean
}) {
  return (
    <ul className="space-y-[0.25em]" aria-label="What your team got">
      {team.map((m) => {
        const mine = movesOf(m).filter((id) => (t.held[id] ?? 0) > 0)
        const banked = thrown ? 0 : mine.reduce((a, id) => a + (chargesAfter(before, t, id) - Math.max(0, before[id] ?? 0)), 0)
        const g = gains?.find((x) => x.uid === m.uid)
        return (
          <li key={m.uid} className="flex items-center gap-[0.4em] rounded-[0.3em] bg-panel-2 px-[0.4em] py-[0.15em]">
            <PetIcon id={m.id} size="1.8em" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-display text-[0.85em] leading-tight">{m.name}</span>
              <span className="block text-[0.6em] text-ink-dim">
                {thrown ? 'Ride thrown away, nothing kept' : banked ? `${banked} charge${banked === 1 ? '' : 's'}: ${mine.map((id) => moveById(id)?.name ?? id).join(', ')}` : 'No charges this time'}
              </span>
            </span>
            <span className="text-right font-display text-[0.75em]">
              {thrown ? 'No XP' : g ? `+${g.gained} XP` : gains ? '+0 XP' : 'XP once saved'}
              {g && g.to > g.from && <span className="block text-[0.8em] text-accent">Level {g.to}</span>}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
