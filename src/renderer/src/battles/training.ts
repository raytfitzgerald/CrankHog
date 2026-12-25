// The training track while it's ridden (core/battles/track-live.ts): started as the
// session's workout starts, fed a second at a time from the ride's plan and the live
// power, and kept after the ride ends so the screen can say how it went. It never
// banks anything: the saved ride does that (battles/bank.ts), as every ride does.

import { createStore, useStore } from 'zustand'
import type { Bank } from '@core/battles/bank'
import type { Gain } from '@core/battles/earn-xp'
import { battleFtp } from '@core/battles/clean'
import type { TrackStep } from '@core/battles/track'
import { endTraining, startTraining, trainingSecond, type Training } from '@core/battles/track-live'
import { athleteSnapshot } from '../db/athlete-repo'
import { liveStore } from '../stores/live'
import { rideStore } from '../stores/ride'

export interface TrainingRun {
  readonly training: Training
  /** The charges each move had as the session started. */
  readonly before: Bank
  /** The ride is over (saved or thrown away). */
  readonly done: boolean
  /** What each of the team earned from the saved ride, once it's in (thrown away: never). */
  readonly gains?: readonly Gain[]
  /** The ride was thrown away: nothing from it is kept. */
  readonly thrown?: boolean
}

/** Exported for tests. */
export const trainingStore = createStore<{ run: TrainingRun | null }>(() => ({ run: null }))
const store = trainingStore

export function useTraining<T>(selector: (run: TrainingRun | null) => T): T {
  return useStore(store, (s) => selector(s.run))
}

let timer: ReturnType<typeof setInterval> | null = null
let seenRide = false
/** Seconds waited for the ride to begin; a workout that never started is let go after a minute. */
let waited = 0

function tick() {
  const run = store.getState().run
  if (!run || run.done) return stop()
  const ride = rideStore.getState()
  if (!ride.active) {
    // the ride hasn't begun yet, or it's over
    if (seenRide) {
      store.setState({ run: { ...run, training: endTraining(run.training), done: true } })
      stop()
    } else if (++waited > 60) clearTraining()
    return
  }
  seenRide = true
  if (ride.snapshot?.state !== 'riding') return
  const live = liveStore.getState()
  store.setState({
    run: { ...run, training: trainingSecond(run.training, ride.plan?.segmentIndex ?? null, { watts: live.power, rpm: live.cadence }) },
  })
}

function stop() {
  if (timer) clearInterval(timer)
  timer = null
}

/** Start following a training session, just before its workout starts. */
export async function followTraining(steps: readonly TrackStep[], before: Bank): Promise<void> {
  const ftp = battleFtp((await athleteSnapshot()).ftpW) ?? 0
  stop()
  seenRide = false
  waited = 0
  store.setState({ run: { training: startTraining(steps, ftp), before, done: false } })
  timer = setInterval(tick, 1000)
}

/** Put the last session away. */
export function clearTraining(): void {
  stop()
  store.setState({ run: null })
}

/** The session being followed, or the last one until it's put away. */
export const trainingRun = (): TrainingRun | null => store.getState().run

/** The team's XP from the session's saved ride, for the summary (the ride runner says, once it's earned). */
export function noteTrainingXp(gains: readonly Gain[]): void {
  const run = store.getState().run
  if (run) store.setState({ run: { ...run, gains } })
}

/** The session's ride was thrown away, so the summary says nothing was kept rather than waiting for XP. */
export function noteTrainingThrown(): void {
  const run = store.getState().run
  if (run) store.setState({ run: { ...run, thrown: true } })
}
