// Your road while the app runs: which of the shop's road packs the rider has
// on (kv `hogbucks.road`, synced, so every device of theirs rides the same
// road; never a settings field), what applies now (on, and owned), the names on
// the crowd's signs, and the fireworks for each work interval finished. Only
// the rider's own ride views read this: a watcher's view and the ride's
// snapshot never do. Scenery only: nothing here reaches the trainer.
import { liveQuery } from 'dexie'
import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { createStore, useStore } from 'zustand'
import { BURST_S, BURST_STILL_S, type Burst } from '@core/pixel-road'
import { hasBlockedWords } from '@core/community/filter'
import { workoutSegments, type SegmentResolver } from '@core/coach/segments'
import type { WorkoutPlan } from '@core/ride/workout-plan'
import { finishedWork, NO_ROAD_CHOICE, readRoadChoice, roadPacks, signNames, withRoadPack, type RoadChoice, type RoadPacks, type StepSeen } from '@core/hogbucks/road'
import { communityStore } from '../community/runtime'
import { db } from '../db/db'
import { rideStore } from '../stores/ride'
import { useNow } from '../ui/useNow'
import { hogbucksStore, useHogbucks } from './store'

/** The rider's road packs, on or off (RoadChoice), synced. */
export const ROAD_KEY = 'hogbucks.road'

/** Bursts in one show, and how far apart: never faster than about once a second. */
const SHOW_BURSTS = 3
const BURST_GAP_MS = 1_150

const roadStore = createStore<{ choice: RoadChoice }>(() => ({ choice: NO_ROAD_CHOICE }))

/** The choice as kv has it. Never throws: nothing, or a database that can't be read, is none on. */
export async function readRoad(): Promise<RoadChoice> {
  try {
    return readRoadChoice((await db().kv.get(ROAD_KEY))?.value)
  } catch {
    return NO_ROAD_CHOICE
  }
}

/** Turns one pack on or off (a weather pack on turns the other weather off). */
export async function setRoadPack(id: string, on: boolean): Promise<void> {
  const next = withRoadPack(await readRoad(), id, on)
  await db().kv.put({ key: ROAD_KEY, value: next })
  roadStore.setState({ choice: next })
}

/** The choice for a switch: none on until read. */
export function useRoadChoice(): RoadChoice {
  return useLiveQuery(readRoad, [], NO_ROAD_CHOICE)
}

/** What the rider's road draws now: the packs they have on and own. */
export function roadPacksNow(now = Date.now()): RoadPacks {
  return roadPacks(roadStore.getState().choice, hogbucksStore.getState().owned, now)
}

/** What the rider's road draws, for a view that re-renders when it changes (the 3D view's sky). */
export function useRoadPacks(): RoadPacks {
  const choice = useStore(roadStore, (s) => s.choice)
  const owned = useHogbucks((s) => s.owned)
  const now = useNow(60_000)
  return useMemo(() => roadPacks(choice, owned, now), [choice, owned, now])
}

let names: { from: unknown; out: string[] } = { from: null, out: [] }
/** The names on the fans' signs: the rider's friends', through the word filter, or generic signs with none. */
export function crowdNames(): string[] {
  const friends = communityStore.getState().friends
  if (names.from !== friends) names = { from: friends, out: signNames(friends.filter((f) => f.direction === 'friend').map((f) => f.name), hasBlockedWords) }
  return names.out
}

// ---------- fireworks ----------

let bursts: { at: number; n: number }[] = []
let serial = 0

/** The bursts going off now, with their ages (BURST_S each, or BURST_STILL_S as the still symbol). */
export function burstsNow(now = performance.now()): Burst[] {
  bursts = bursts.filter((b) => now - b.at < Math.max(BURST_S, BURST_STILL_S) * 1000)
  return bursts.filter((b) => b.at <= now).map((b) => ({ ageS: (now - b.at) / 1000, n: b.n }))
}

/** A show of SHOW_BURSTS bursts, each at least BURST_GAP_MS after the one before (any still to come included). */
export function launchFireworks(now = performance.now()): void {
  let at = Math.max(now, (bursts.at(-1)?.at ?? -Infinity) + BURST_GAP_MS)
  for (let i = 0; i < SHOW_BURSTS; i++, at += BURST_GAP_MS) bursts.push({ at, n: serial++ })
}

let segments: { plan: WorkoutPlan; resolve: SegmentResolver } | null = null
const resolverFor = (plan: WorkoutPlan): SegmentResolver => {
  if (segments?.plan !== plan) segments = { plan, resolve: workoutSegments(plan) }
  return segments.resolve
}

let started = false
/** Keeps the choice in step with kv (another device's change syncs in), and watches workouts for finished intervals. */
export function startRoadPacks(): void {
  if (started) return
  started = true
  liveQuery(readRoad).subscribe({ next: (choice) => roadStore.setState({ choice }), error: () => undefined })
  let seen: StepSeen | null = null
  rideStore.subscribe((s, prev) => {
    if (s.plan === prev.plan) return
    const w = s.workout
    if (!s.active || !s.plan || !w) {
      seen = null
      return
    }
    const resolve = resolverFor(w.plan)
    const index = s.plan.finished ? null : s.plan.segmentIndex
    const seg = index === null ? null : resolve(index)
    const cur: StepSeen = { index, rev: s.plan.timelineRev ?? 0, remainingS: s.plan.segmentRemainingS, hard: !!seg?.hard }
    if (finishedWork(seen, cur, cur.hard) && roadPacksNow().fireworks) launchFireworks()
    seen = cur
  })
}

// for looking at the packs from the console in a development build: own some, turn them on, let off fireworks
if (import.meta.env.DEV && typeof window !== 'undefined')
  Object.assign(window, {
    __road: {
      own: (ids: string[]) => hogbucksStore.setState({ owned: ids.map((item) => ({ item, uses: 0, until: null })) }),
      setRoadPack,
      launchFireworks,
    },
  })
