import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { CrankHogBridge } from '@shared/ipc/contract'
import type { ScheduledWorkout } from '@core/workout/schedule'
import { db } from '../db/db'
import { autoSendWeek, followGarmin, followGarminEdits, garminDayParts, retryRemovals, sendDayToGarmin, sendToGarmin } from './garmin-push'
import { GARMIN_AUTOSEND_KEY, setGarminConsent } from './garmin-consent'

const invoke = vi.fn()

const ride: ScheduledWorkout = {
  id: 'e1',
  date: '2026-12-20',
  workoutId: null,
  workout: { id: 'w1', name: 'Threshold', tags: [], sportType: 'bike', source: 'user', segments: [{ kind: 'steady', durationS: 1200, power: { unit: 'ftp', value: 1 } }] },
  name: 'Threshold',
  source: 'manual',
  createdAt: 0,
}

beforeEach(async () => {
  await db().delete()
  await db().open()
  invoke.mockReset()
  window.crankhog = { invoke, on: () => () => undefined, send: () => undefined } as unknown as CrankHogBridge
  invoke.mockImplementation(async (channel: string, req: { op: string }) => {
    if (channel !== 'garmin') throw new Error(channel)
    if (req.op === 'sendWorkout') return { ok: true, data: { workoutId: 42, scheduleId: 7 } }
    if (req.op === 'removeWorkout') return { ok: true, data: { removed: true } }
    if (req.op === 'status') return { ok: true, data: { connected: true, permissions: ['ACTIVITY_EXPORT', 'WORKOUT_IMPORT'], connectedAt: 0 } }
    return { ok: false, error: 'no' }
  })
})

const sent = () => invoke.mock.calls.filter(([, r]) => (r as { op: string }).op === 'sendWorkout').map(([, r]) => r as { workout: { sport: string; segments: { steps: { targetValueLow: number }[] }[] }; date: string; replace?: number })

describe('sendToGarmin', () => {
  it('sends a bike workout in watts on its day, and remembers Garmin’s workout', async () => {
    await db().ftpHistory.add({ date: 0, ftpW: 260, source: 'manual' } as never)
    await db().schedule.put(ride)
    expect(await sendToGarmin('e1')).toBe(42)
    const [call] = sent()
    expect(call).toMatchObject({ date: '2026-12-20', workout: { sport: 'CYCLING' } })
    // 100 % of 260 W, 3 % either side
    expect(call!.workout.segments[0]!.steps[0]!.targetValueLow).toBe(252)
    expect(call).not.toHaveProperty('replace')
    expect((await db().schedule.get('e1'))?.garminWorkoutId).toBe(42)
  })

  it('names the calendar entry, so the server keeps one Garmin workout per session', async () => {
    await db().schedule.put(ride)
    await sendToGarmin('e1')
    expect(sent()[0]).toMatchObject({ key: 'e1' })
  })

  it('sends a sent session again once it’s edited here, and only then', async () => {
    await db().ftpHistory.add({ date: 0, ftpW: 260, source: 'manual' } as never)
    await db().schedule.put({ ...ride, date: '2026-12-20' })
    await sendToGarmin('e1')
    const NOW = new Date(2026, 11, 18, 9).getTime()
    expect(await followGarminEdits(NOW)).toBe(0)
    // a coach card makes it harder
    await db().schedule.update('e1', { workout: { ...ride.workout!, segments: [{ kind: 'steady', durationS: 1200, power: { unit: 'ftp', value: 1.05 } }] } })
    expect(await followGarminEdits(NOW)).toBe(1)
    expect(sent()).toHaveLength(2)
    expect(await followGarminEdits(NOW)).toBe(0)
  })

  it('leaves a session a newer build sent to that build, and waits longer after each refusal', async () => {
    await db().ftpHistory.add({ date: 0, ftpW: 260, source: 'manual' } as never)
    const NOW = new Date(2026, 11, 18, 9).getTime()
    // sent by a newer CrankHog, whose steps this one would build differently: never sent back and forth
    await db().schedule.put({ ...ride, date: '2026-12-20', garminWorkoutId: 9, garminSentHash: 'theirs', garminSentVersion: 99 })
    expect(await followGarminEdits(NOW)).toBe(0)
    // one of this build's that Garmin now refuses
    await db().schedule.put({ ...ride, date: '2026-12-20', garminWorkoutId: 9, garminSentHash: 'old', garminSentVersion: 1 })
    invoke.mockImplementation(async (_c: string, req: { op: string }) =>
      req.op === 'status' ? { ok: true, data: { connected: true, permissions: ['WORKOUT_IMPORT'], connectedAt: 0 } } : { ok: false, error: 'Garmin didn’t take the workout' },
    )
    const tries = () => invoke.mock.calls.filter(([, r]) => (r as { op: string }).op === 'sendWorkout').length
    await followGarminEdits(NOW)
    await followGarminEdits(NOW + 10 * 60_000)
    expect(tries()).toBe(1)
    await followGarminEdits(NOW + 31 * 60_000)
    expect(tries()).toBe(2)
  })

  it('asks nothing of Garmin without a connection that takes workouts', async () => {
    await db().schedule.put({ ...ride, date: '2026-12-20', garminWorkoutId: 9, garminSentHash: 'old', garminSentVersion: 1 })
    invoke.mockImplementation(async (_c: string, req: { op: string }) => (req.op === 'status' ? { ok: true, data: { connected: true, permissions: ['ACTIVITY_EXPORT'], connectedAt: 0 } } : { ok: true, data: { workoutId: 1 } }))
    expect(await followGarminEdits(new Date(2026, 11, 18, 9).getTime())).toBe(0)
    expect(invoke.mock.calls.filter(([, r]) => (r as { op: string }).op === 'sendWorkout')).toEqual([])
  })

  it('sends again in place of the copy sent before', async () => {
    await db().schedule.put({ ...ride, garminWorkoutId: 41 })
    await sendToGarmin('e1')
    expect(sent()[0]).toMatchObject({ replace: 41 })
  })

  it('refuses a session with nothing to send, with words', async () => {
    await db().schedule.put({ ...ride, id: 'e2', workout: null, sport: 'swim', session: { durationS: 1800 } })
    await expect(sendToGarmin('e2')).rejects.toThrow('It has no steps to send.')
    await db().schedule.put({ ...ride, id: 'e3', workout: null, sport: 'other', name: 'Squash', session: { durationS: 3600 } })
    await expect(sendToGarmin('e3')).rejects.toThrow(/strength, yoga or pilates/)
    expect(sent()).toEqual([])
  })

  it('sends a run with no steps as one step of its length, and a gym session as strength', async () => {
    await db().schedule.put({ ...ride, id: 'e2', workout: null, sport: 'run', name: 'Easy run', session: { durationS: 1800, effort: 'easy' } })
    await sendToGarmin('e2')
    await db().schedule.put({ ...ride, id: 'e3', workout: null, sport: 'other', name: 'Legs', session: { label: 'Gym', durationS: 2700 } })
    await sendToGarmin('e3')
    expect(sent().map((c) => c.workout.sport)).toEqual(['RUNNING', 'STRENGTH_TRAINING'])
  })
})

describe('followGarmin', () => {
  it('sends a moved session again and removes a removed one there', async () => {
    await db().schedule.put({ ...ride, garminWorkoutId: 41 })
    await followGarmin({ moved: [{ entryId: 'e1', workoutId: 41 }], removed: [{ entryId: 'gone', workoutId: 9 }] })
    expect(sent()[0]).toMatchObject({ replace: 41 })
    expect(invoke.mock.calls.some(([, r]) => (r as { op: string; workoutId?: number }).op === 'removeWorkout' && (r as { workoutId: number }).workoutId === 9)).toBe(true)
  })
})

describe('a day as one multisport workout', () => {
  const brickRun: ScheduledWorkout = { ...ride, id: 'run', workout: null, sport: 'run', name: 'Run off the bike', session: { durationS: 1200, effort: 'moderate' }, createdAt: 1 }
  const removed = () => invoke.mock.calls.filter(([, r]) => (r as { op: string }).op === 'removeWorkout').map(([, r]) => (r as { workoutId: number }).workoutId)

  it('sends a bike and a run on one day together, bike first, and both remember it', async () => {
    await db().ftpHistory.add({ date: 0, ftpW: 260, source: 'manual' } as never)
    await db().schedule.bulkPut([brickRun, ride])
    expect((await garminDayParts('2026-12-20')).map((e) => e.id)).toEqual(['e1', 'run'])
    expect(await sendDayToGarmin('2026-12-20')).toBe(42)
    expect(sent()[0]!.workout).toMatchObject({ sport: 'MULTI_SPORT', segments: [{ sport: 'CYCLING' }, { sport: 'RUNNING' }] })
    expect((await db().schedule.get('e1'))?.garminWorkoutId).toBe(42)
    expect((await db().schedule.get('run'))?.garminWorkoutId).toBe(42)
    // sending one part again sends the whole of it again
    await sendToGarmin('run')
    expect(sent()[1]).toMatchObject({ replace: 42, workout: { sport: 'MULTI_SPORT' } })
  })

  it('has no multisport for one sport, however many sessions', async () => {
    await db().schedule.bulkPut([ride, { ...ride, id: 'e2', createdAt: 2 }])
    expect(await garminDayParts('2026-12-20')).toEqual([])
    await expect(sendDayToGarmin('2026-12-20')).rejects.toThrow(/no second sport/)
  })

  it('breaks it up when a part moves: Garmin’s copy goes, and each part goes again on its own day', async () => {
    await db().schedule.bulkPut([{ ...ride, garminWorkoutId: 42 }, { ...brickRun, garminWorkoutId: 42, date: '2026-12-21' }])
    invoke.mockClear()
    await followGarmin({ moved: [{ entryId: 'run', workoutId: 42 }], removed: [] })
    expect(removed()).toEqual([42])
    expect(sent().map((c) => [c.workout.sport, c.date, c.replace])).toEqual([
      ['CYCLING', '2026-12-20', undefined],
      ['RUNNING', '2026-12-21', undefined],
    ])
  })

  // the review: offline, the break-up cleared the parts' ids though the multisport stayed on the watch
  it('keeps Garmin’s copy of a broken-up multisport on a list when it can’t be removed, and removes it later', async () => {
    await db().schedule.bulkPut([{ ...ride, garminWorkoutId: 42 }, { ...brickRun, garminWorkoutId: 42, date: '2026-12-21' }])
    invoke.mockImplementation(async (_c: string, req: { op: string }) => {
      if (req.op === 'removeWorkout') return { ok: false, error: 'offline' }
      if (req.op === 'sendWorkout') return { ok: true, data: { workoutId: 50 } }
      return { ok: true, data: { connected: true, permissions: ['WORKOUT_IMPORT'], connectedAt: 0 } }
    })
    await followGarmin({ moved: [{ entryId: 'run', workoutId: 42 }], removed: [] })
    expect((await db().kv.get('garmin.workouts.removeLater'))?.value).toEqual([{ workoutId: 42, key: 'e1,run' }])
    invoke.mockImplementation(async () => ({ ok: true, data: { removed: true } }))
    expect(await retryRemovals()).toBe(1)
    expect(await db().kv.get('garmin.workouts.removeLater')).toBeUndefined()
  })

  it('sends what’s left together when a part goes and two sports stay', async () => {
    const swim: ScheduledWorkout = { ...ride, id: 'swim', workout: null, sport: 'swim', name: 'Swim', session: { text: '- 400m' }, garminWorkoutId: 42, createdAt: 2 }
    await db().schedule.bulkPut([{ ...ride, garminWorkoutId: 42 }, swim])
    invoke.mockClear()
    // the run was removed from the day
    await followGarmin({ moved: [], removed: [{ entryId: 'run', workoutId: 42 }] })
    expect(removed()).toEqual([42])
    expect(sent()).toHaveLength(1)
    expect(sent()[0]!.workout).toMatchObject({ sport: 'MULTI_SPORT', segments: [{ sport: 'LAP_SWIMMING' }, { sport: 'CYCLING' }] })
    expect(sent()[0]).not.toHaveProperty('replace')
  })
})

describe('autoSendWeek', () => {
  const NOW = new Date(2026, 11, 18, 9).getTime()
  it('sends the coming week’s sessions with steps that aren’t there yet, and nothing while it’s off', async () => {
    await db().schedule.bulkPut([
      { ...ride, id: 'in-week', date: '2026-12-20' },
      { ...ride, id: 'sent', date: '2026-12-19', garminWorkoutId: 5 },
      { ...ride, id: 'too-far', date: '2026-12-26' },
      { ...ride, id: 'from-icu', date: '2026-12-21', source: 'intervals' },
      { ...ride, id: 'no-steps', date: '2026-12-22', workout: null, sport: 'run', session: { durationS: 1800 } },
    ])
    expect(await autoSendWeek(NOW)).toBe(0)
    expect(sent()).toEqual([])
    await setGarminConsent(GARMIN_AUTOSEND_KEY, true)
    expect(await autoSendWeek(NOW)).toBe(1)
    expect(sent().map((c) => c.date)).toEqual(['2026-12-20'])
    expect((await db().schedule.get('in-week'))?.garminWorkoutId).toBe(42)
  })

  it('waits longer after each refusal, rather than asking every half hour, and says what went wrong', async () => {
    await setGarminConsent(GARMIN_AUTOSEND_KEY, true)
    await db().schedule.put({ ...ride, id: 'in-week', date: '2026-12-20' })
    invoke.mockImplementation(async (_c: string, req: { op: string }) => {
      if (req.op === 'status') return { ok: true, data: { connected: true, permissions: ['WORKOUT_IMPORT'], connectedAt: 0 } }
      return { ok: false, error: 'Garmin refused the workout.' }
    })
    expect(await autoSendWeek(NOW)).toBe(0)
    expect((await db().kv.get('garmin.autoSend.last'))?.value).toMatchObject({ failed: 1, problem: 'Threshold: Garmin refused the workout.' })
    const tries = () => invoke.mock.calls.filter(([, r]) => (r as { op: string }).op === 'sendWorkout').length
    await autoSendWeek(NOW + 10 * 60_000)
    expect(tries()).toBe(1)
    await autoSendWeek(NOW + 31 * 60_000)
    expect(tries()).toBe(2)
    // the second refusal waits an hour
    await autoSendWeek(NOW + 62 * 60_000)
    expect(tries()).toBe(2)
  })
})
