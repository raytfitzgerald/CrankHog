import { describe, expect, it } from 'vitest'
import { ftpFromRide, hardnessFromHr, ridesFtp, thresholdHr } from './rides'

describe('what outdoor rides say about FTP', () => {
  it('reads how hard a ride was off heart rate against the threshold', () => {
    expect(hardnessFromHr(130, 175)).toBe('easy')
    expect(hardnessFromHr(145, 175)).toBe('steady')
    expect(hardnessFromHr(160, 175)).toBe('hard')
    expect(hardnessFromHr(170, 175)).toBe('all-out')
    expect(hardnessFromHr(null, 175)).toBeNull()
    expect(hardnessFromHr(150, null)).toBeNull()
  })

  it('judges by the rider’s threshold heart rate, else nine tenths of their maximum', () => {
    expect(thresholdHr({ lthr: 172, maxHr: 194 })).toBe(172)
    expect(thresholdHr({ maxHr: 194 })).toBe(175)
    expect(thresholdHr({})).toBeNull()
    expect(thresholdHr(null)).toBeNull()
  })

  it('takes a ride’s power at its hardness, for its length, as the FTP it shows', () => {
    // an hour all out is FTP; a steady five and a half hours is about 62 % of it
    expect(ftpFromRide(280, 3600, 'all-out')).toBeCloseTo(280, 5)
    expect(ftpFromRide(160, 5.5 * 3600, 'steady')).toBeGreaterThan(250)
    expect(ftpFromRide(160, 5.5 * 3600, 'steady')).toBeLessThan(265)
    // harder says less FTP for the same power
    expect(ftpFromRide(200, 7200, 'hard')!).toBeLessThan(ftpFromRide(200, 7200, 'steady')!)
  })

  it('says nothing for an easy ride, an unrated one, one under 20 minutes or one without power', () => {
    expect(ftpFromRide(200, 7200, 'easy')).toBeNull()
    expect(ftpFromRide(200, 7200, null)).toBeNull()
    expect(ftpFromRide(300, 15 * 60, 'all-out')).toBeNull()
    expect(ftpFromRide(null, 7200, 'hard')).toBeNull()
  })

  it('takes the middle of what the rides that count say', () => {
    expect(ridesFtp([])).toBeNull()
    expect(ridesFtp([250])).toBe(250)
    expect(ridesFtp([300, 240, 250])).toBe(250)
    expect(ridesFtp([240, 260, 250, 300])).toBe(255)
  })
})
