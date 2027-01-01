import { describe, expect, it } from 'vitest'
import { progressLabel, unlockLabel } from './unlock-label'
import { CATALOG } from './catalog'
import { computeUnlocks, type UnlockRide } from './unlocks'

const ride = (movingS: number, distanceM: number): UnlockRide => ({ id: 'r', startedAt: Date.UTC(2026, 0, 5, 9), movingS, distanceM, climbM: 0, kind: 'free', simulated: false, utcOffsetMin: 0 })

describe('unlockLabel', () => {
  it('says how to earn each kind of item', () => {
    expect(unlockLabel({ kind: 'free' }, 'metric')).toBe('Free')
    expect(unlockLabel({ kind: 'rides', count: 1 }, 'metric')).toBe('Finish your first ride')
    expect(unlockLabel({ kind: 'rides', count: 10 }, 'metric')).toBe('Finish 10 rides')
    expect(unlockLabel({ kind: 'hours', hours: 100 }, 'metric')).toBe('Ride 100 h in total')
    expect(unlockLabel({ kind: 'distance', km: 1000 }, 'metric')).toBe('Ride 1,000 km in total')
    expect(unlockLabel({ kind: 'distance', km: 1000 }, 'imperial')).toBe('Ride 622 mi in total')
    expect(unlockLabel({ kind: 'month-goal', goal: 'climb' }, 'metric')).toBe('Climb 8,849 m in a month')
    expect(unlockLabel({ kind: 'month-goal', goal: 'distance' }, 'imperial')).toBe('Ride 311 mi in a month')
    expect(unlockLabel({ kind: 'secret', id: 'spqr' }, 'metric')).toBe('Hidden')
    expect(unlockLabel({ kind: 'climb', m: 10_000 }, 'metric')).toBe('Climb 10,000 m in total')
    expect(unlockLabel({ kind: 'climb', m: 10_000 }, 'imperial')).toBe('Climb 32,809 ft in total')
    expect(unlockLabel({ kind: 'journeys', count: 1 }, 'metric')).toBe('Finish a journey')
    expect(unlockLabel({ kind: 'journeys', count: 5 }, 'metric')).toBe('Finish 5 journeys')
  })

  it('names the road an outfit is earned on, and how far along it the rider is', () => {
    expect(unlockLabel({ kind: 'route', courseId: 'tuskhorn-loop', km: 100 }, 'metric')).toBe('Ride 100 km in total on the Tuskhorn Loop')
    expect(unlockLabel({ kind: 'route', courseId: 'bristlefern-coast', km: 100 }, 'metric')).toBe('Ride 100 km in total on Bristlefern Coast')
    expect(unlockLabel({ kind: 'route', courseId: 'tuskhorn-loop', km: 100 }, 'imperial')).toBe('Ride 63 mi in total on the Tuskhorn Loop')
    expect(unlockLabel({ kind: 'route', courseId: 'rustback-canyon', km: 100 }, 'metric')).toBe('Ride 100 km in total in Rustback Canyon')
    expect(unlockLabel({ kind: 'route', courseId: 'cindermaw-island', km: 100 }, 'metric')).toBe('Ride 100 km in total on Cindermaw Island')
    expect(progressLabel({ kind: 'route', courseId: 'tuskhorn-loop', km: 100 }, { value: 46.7, target: 100 }, 'metric')).toBe('46 of 100 km')
  })

  it('says how far along climbing and journeys are, in the rider’s units', () => {
    expect(progressLabel({ kind: 'climb', m: 10_000 }, { value: 3400, target: 10_000 }, 'metric')).toBe('3,400 of 10,000 m')
    expect(progressLabel({ kind: 'climb', m: 10_000 }, { value: 3400, target: 10_000 }, 'imperial')).toBe('11,154 of 32,809 ft')
    expect(progressLabel({ kind: 'journeys', count: 5 }, { value: 2, target: 5 }, 'metric')).toBe('2 of 5 journeys')
  })

  it('says what the achievements behind an item ask, in their own words', () => {
    expect(unlockLabel({ kind: 'achievement', ids: ['early-bird', 'night-owl'] }, 'metric')).toBe('Start a ride before 6 am, and one after 9 pm')
    expect(unlockLabel({ kind: 'achievement', ids: ['ftp-test'] }, 'metric')).toBe('Finish an FTP test')
    expect(unlockLabel({ kind: 'achievement', ids: ['wkg-4'] }, 'metric')).toBe('Reach 4 W/kg')
    expect(unlockLabel({ kind: 'achievement', ids: ['wkg-4.5'] }, 'metric')).toBe('Reach 4.5 W/kg')
    expect(unlockLabel({ kind: 'achievement', ids: ['wkg-3.5'] }, 'metric')).toBe('Reach 3.5 W/kg')
    expect(unlockLabel({ kind: 'achievement', ids: ['week-3'] }, 'metric')).toBe('Ride three times in seven days')
    expect(unlockLabel({ kind: 'achievement', ids: ['week-5'] }, 'metric')).toBe('Ride five times in seven days')
  })

  it('has a label for every rule in the catalogue', () => {
    for (const i of CATALOG) expect(unlockLabel(i.unlock, 'metric'), i.id).toMatch(/^[A-Z]/)
  })
})

describe('progressLabel', () => {
  it('says how far along a locked item is, in the rider’s units', () => {
    expect(progressLabel({ kind: 'rides', count: 10 }, { value: 4, target: 10 }, 'metric')).toBe('4 of 10 rides')
    expect(progressLabel({ kind: 'hours', hours: 100 }, { value: 36.4, target: 100 }, 'metric')).toBe('36 of 100 h')
    expect(progressLabel({ kind: 'distance', km: 1000 }, { value: 420, target: 1000 }, 'metric')).toBe('420 of 1,000 km')
    expect(progressLabel({ kind: 'distance', km: 1000 }, { value: 420, target: 1000 }, 'imperial')).toBe('260 of 622 mi')
    expect(progressLabel({ kind: 'month-goal', goal: 'climb' }, { value: 1200, target: 8849 }, 'metric')).toBe('Best month 1,200 of 8,849 m')
    expect(progressLabel({ kind: 'solo', id: 'streak-7' }, { value: 3, target: 7 }, 'metric')).toBe('Best 3 of 7 days')
    expect(progressLabel({ kind: 'solo', id: 'workout-2h' }, { value: 1.9, target: 2 }, 'metric')).toBe('Longest workout 1.9 of 2 h')
    expect(progressLabel({ kind: 'solo', id: 'climb-2000' }, { value: 900, target: 2000 }, 'imperial')).toBe('Best 2,952 of 6,562 ft')
  })

  it('never reads as done while the item is still locked', () => {
    const hours = computeUnlocks({ rides: [ride(99.96 * 3600, 0)], achievements: new Set(), journeysFinished: 0, secrets: [] }).progress['helmet.aero']!
    expect(progressLabel({ kind: 'hours', hours: 100 }, hours, 'metric')).toBe('99 of 100 h')
    const km = computeUnlocks({ rides: [ride(3600, 998_600)], achievements: new Set(), journeysFinished: 0, secrets: [] }).progress['jersey.hoops']!
    expect(progressLabel({ kind: 'distance', km: 1000 }, km, 'imperial')).toBe('620 of 622 mi')
    expect(progressLabel({ kind: 'distance', km: 1000 }, km, 'metric')).toBe('998 of 1,000 km')
  })
})
