import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '@shared/settings'
import { settingsStore } from '../stores/settings'
import { db } from '../db/db'
import { actionWorld } from './coach-actions'
import { coachContext, coachVoiceForFriends, coachVoiceNow } from './client'

afterEach(() => settingsStore.setState(DEFAULT_SETTINGS, true))

describe('the coach’s voice', () => {
  it('keeps the rider’s notes for every coach out of what friends read', () => {
    settingsStore.setState({ ...DEFAULT_SETTINGS, coach: { ...DEFAULT_SETTINGS.coach, notes: 'My left knee is the private bit' } }, true)
    expect(coachVoiceNow()).toContain('My left knee is the private bit')
    const friends = coachVoiceForFriends()
    expect(friends).not.toContain('My left knee')
    // the same coach otherwise: the persona line is the same
    expect(friends).toContain('[Coach settings]')
    expect(coachVoiceNow()).toContain(friends.split('\n')[1]!)
  })
})

// Garmin's agreement: Garmin data reaches an AI only with the rider's say-so, and only through the coach chat and its
// plans, which pass it; the crew race note (crew-race.ts), Claude over MCP and anything else ask without it
describe('Garmin data and the AI', () => {
  const garminRun = { id: 'garmin-1', startedAt: Date.now() - 3_600_000, sport: 'Run', subSport: null, name: 'Norfolk Running', movingS: 2400, distanceM: 8000, avgHr: 150, maxHr: 170, hrLoad: 50, trainingEffect: null, garminLoad: null, device: 'Forerunner 965', source: 'garmin' as const, group: 'run' as const, garminId: '1' }

  it('leaves Garmin Connect’s activities out unless the caller passes the rider’s say-so', async () => {
    await db().delete()
    await db().open()
    await db().activities.put(garminRun)
    expect(await coachContext()).not.toMatch(/Norfolk|Forerunner/)
    expect(await coachContext(Date.now(), undefined, undefined, { garmin: false })).not.toMatch(/Norfolk/)
    expect(await coachContext(Date.now(), undefined, undefined, { garmin: true })).toMatch(/Norfolk/)
  })

  it('marks nothing done from a Garmin activity for a coach card without the say-so', async () => {
    await db().delete()
    await db().open()
    await db().activities.put(garminRun)
    await db().schedule.put({ id: 'e1', date: new Date(garminRun.startedAt).toLocaleDateString('en-CA'), workoutId: null, workout: null, name: 'Easy run', source: 'manual', sport: 'run', session: { durationS: 2400 }, createdAt: 0 })
    const done = async (garmin: boolean) => (await actionWorld(Date.now(), { garmin })).entries.find((e) => e.id === 'e1')?.done
    expect(await done(false)).toBeFalsy()
    expect(await done(true)).toBe(true)
  })
})

