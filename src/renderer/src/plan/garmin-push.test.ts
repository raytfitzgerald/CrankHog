import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { CrankHogBridge } from '@shared/ipc/contract'
import type { ScheduledWorkout } from '@core/workout/schedule'
import { db } from '../db/db'
import { followGarmin, sendToGarmin } from './garmin-push'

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

  it('sends again in place of the copy sent before', async () => {
    await db().schedule.put({ ...ride, garminWorkoutId: 41 })
    await sendToGarmin('e1')
    expect(sent()[0]).toMatchObject({ replace: 41 })
  })

  it('refuses a session with no steps, with words', async () => {
    await db().schedule.put({ ...ride, id: 'e2', workout: null, sport: 'run', session: { durationS: 1800 } })
    await expect(sendToGarmin('e2')).rejects.toThrow('It has no steps to send.')
    expect(sent()).toEqual([])
  })
})

describe('followGarmin', () => {
  it('sends a moved session again and removes a removed one there', async () => {
    await db().schedule.put({ ...ride, garminWorkoutId: 41 })
    await followGarmin({ moved: [{ entryId: 'e1', workoutId: 41 }], removed: [{ workoutId: 9 }] })
    expect(sent()[0]).toMatchObject({ replace: 41 })
    expect(invoke.mock.calls.some(([, r]) => (r as { op: string; workoutId?: number }).op === 'removeWorkout' && (r as { workoutId: number }).workoutId === 9)).toBe(true)
  })
})
