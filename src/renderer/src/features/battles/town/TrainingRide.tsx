// The training track ridden full screen (Ray, 25 December 2026: "make the actual workout UI more like the pixel road
// full screen thing"): the ride's own full-window Pixel Road, its cockpit and workout strip, with the session's part
// over the sky: the Hoggeymon whose move is up, moving as it trains, the move and rep, its charges filling, and what's
// holding the rep back. Esc goes back to the town and the ride keeps going; TRAINING in the menu, or Coach Ada, opens it
// again.
import { createPortal } from 'react-dom'
import { moveById } from '@core/battles/moves'
import { repVerdict } from '@core/battles/track-live'
import { useTraining } from '../../../battles/training'
import { useTeam } from '../../../battles/team'
import { useLive } from '../../../stores/live'
import { ExpandedRide } from '../../ride/ExpandedRide'
import { Pips } from './TrainingScreen'
import { knowerOf, nextMove, rpmWords } from './training-words'
import { TrainingPet } from './TrainingPet'

const ROAD_ONLY = ['road'] as const

export function TrainingRide({ onClose }: { onClose: () => void }) {
  return (
    <>
      <ExpandedRide view="road" views={[...ROAD_ONLY]} onView={() => undefined} onClose={onClose} />
      <TrainingCard />
    </>
  )
}

/** The session's card in the sky, on the right under the road ahead, clear of the cue banner and the coach's bubble. */
function TrainingCard() {
  const run = useTraining((r) => r)
  const { team } = useTeam()
  const power = useLive((f) => f.power3s ?? f.power)
  const cadence = useLive((f) => f.cadence)
  if (!run) return null
  const t = run.training
  const step = t.at === null ? null : (t.steps[t.at] ?? null)
  const working = step?.kind === 'move'
  const focus = working ? step.moveId : nextMove(t)
  const knower = focus ? knowerOf(team, focus) : undefined
  const v = t.rep ? repVerdict(t.rep.tally) : null
  const fill = working && v ? Math.min(1, v.share) : 0
  const part = working ? moveById(step.moveId)?.ask[step.part] : undefined
  const lo = part ? Math.round((part.lo * t.ftp) / 100) : null
  const hi = part && part.hi !== null ? Math.round((part.hi * t.ftp) / 100) : null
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
  const holding = !part
    ? null
    : power === null
      ? 'No power reading'
      : !inBand
        ? 'More power'
        : rpmOff === 'high'
          ? 'Spin slower'
          : rpmOff === 'low'
            ? 'Spin faster'
            : null
  const name = focus ? (moveById(focus)?.name ?? '') : ''
  return createPortal(
    <div
      className="pointer-events-none fixed top-[7.5rem] right-4 z-[60] flex w-[min(21rem,calc(100vw-2rem))] items-center gap-3 rounded-lg border-2 border-ink bg-panel/90 p-2.5 text-ink shadow-lg"
      data-testid="training-card"
      aria-live="polite"
    >
      {knower && (
        <TrainingPet id={knower.id} mood={!working ? 'waiting' : v?.banking ? 'banking' : 'short'} held={focus ? (t.held[focus] ?? 0) : 0} size="5.5rem" />
      )}
      <div className="min-w-0 flex-1">
        <div className="eyebrow text-ink-dim">{run.done ? 'Session over' : working ? 'Training now' : focus ? 'Up next' : 'Last stretch'}</div>
        <div className="font-display text-xl leading-tight">
          {name || 'Cool down'}
          {working && (
            <span className="ml-2 text-base text-ink-dim">
              rep {step.rep} of {step.reps}
            </span>
          )}
        </div>
        {knower && <div className="text-xs text-ink-dim">{knower.name} trains it</div>}
        {focus && <Pips have={Math.max(0, run.before[focus] ?? 0)} held={t.held[focus] ?? 0} filling={working ? fill : null} banking={!!v?.banking} />}
        {part && (
          <div className="mt-1.5 grid grid-cols-[auto_1fr] gap-x-2 text-xs">
            <span className="text-ink-dim">Band</span>
            <span className={inBand ? 'text-good' : 'text-warn'}>
              {lo}
              {hi === null ? ' W or more' : `–${hi} W`}
            </span>
            {rpmRule && (
              <>
                <span className="text-ink-dim">Cadence</span>
                <span className={rpmOff ? 'text-warn' : 'text-good'}>
                  {cadence === null ? '—' : `${Math.round(cadence)} rpm`} · {rpmWords(rpmRule)}
                </span>
              </>
            )}
          </div>
        )}
        {part && <div className={`mt-1 font-display text-base ${holding ? 'text-warn' : 'text-good'}`}>{holding ?? 'Charging'}</div>}
      </div>
    </div>,
    document.body,
  )
}
