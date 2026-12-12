import { describe, expect, it } from 'vitest'
import { syntheticRoute } from '../routes/synthetic'
import { estimateFtp } from '../metrics/cp'
import { DEFAULT_BIKE } from '../physics/bike'
import { standInCourse } from './calibrate'
import { BUNCH_DRAFT, COURSE_OVERHEAD, coursePieces, effortShare, gradeFactor, powerForDuration, powerForSplit, predictionSpread, predictSplit, RACE_EFFORT, RACE_ROAD_CRR, raceBike, raceCda, raceCrr, raceDraft, raceFtp, raceIntensity, stamina, usableEstimate, USUAL_EFFORT, type RiderModel } from './predict'
import { RACE_KINDS } from './types'

const rider: RiderModel = { ftpW: 250, weightKg: 75, bikeKg: 8.5, cda: 0.35 }
const flat = (km: number) => syntheticRoute({ segments: [{ kind: 'flat', lengthM: km * 1000 }], spacingM: 25 }).profile
const hilly = syntheticRoute({
  segments: [
    { kind: 'flat', lengthM: 10_000 },
    { kind: 'climb', lengthM: 8_000, gradePct: 6 },
    { kind: 'climb', lengthM: 8_000, gradePct: -6 },
    { kind: 'flat', lengthM: 10_000 },
  ],
  spacingM: 25,
}).profile

describe('predictSplit', () => {
  it('rides a flat 40 km time trial on aero bars in about an hour at 250 W', () => {
    const p = predictSplit(flat(40), rider, { kind: 'time-trial', bunch: false, tempC: 20 })!
    expect(p.seconds / 60).toBeGreaterThan(55)
    expect(p.seconds / 60).toBeLessThan(68)
    expect(p.intensity).toBeGreaterThan(0.95)
  })

  it('rides a full distance triathlon bike well under threshold, in five to six hours', () => {
    const p = predictSplit(flat(180), rider, { kind: 'tri-full', bunch: false, tempC: 28 })!
    expect(p.intensity).toBeGreaterThanOrEqual(0.62)
    expect(p.intensity).toBeLessThanOrEqual(0.8)
    expect(p.seconds / 3600).toBeGreaterThan(4.5)
    expect(p.seconds / 3600).toBeLessThan(6.2)
  })

  it('makes more FTP faster and more weight slower on a climb', () => {
    const base = predictSplit(hilly, rider, { kind: 'road', bunch: false, tempC: null })!
    expect(predictSplit(hilly, { ...rider, ftpW: 300 }, { kind: 'road', bunch: false, tempC: null })!.seconds).toBeLessThan(base.seconds)
    expect(predictSplit(hilly, { ...rider, weightKg: 90 }, { kind: 'road', bunch: false, tempC: null })!.seconds).toBeGreaterThan(base.seconds)
  })

  it('goes faster in a bunch than alone', () => {
    const alone = predictSplit(flat(100), rider, { kind: 'road', bunch: false, tempC: null })!
    const bunch = predictSplit(flat(100), rider, { kind: 'road', bunch: true, tempC: null })!
    expect(bunch.seconds).toBeLessThan(alone.seconds)
  })

  it('paces harder uphill than on the flat, and eases down the descents', () => {
    const p = predictSplit(hilly, rider, { kind: 'gran-fondo', bunch: false, tempC: null })!
    expect(p.pacing.upW!).toBeGreaterThan(p.pacing.flatW!)
    expect(p.pacing.flatW!).toBeGreaterThan(p.pacing.downW!)
  })

  it('needs a course and a rider', () => {
    expect(predictSplit([], rider, { kind: 'road', bunch: false, tempC: null })).toBeNull()
    expect(predictSplit(flat(40), { ...rider, ftpW: 0 }, { kind: 'road', bunch: false, tempC: null })).toBeNull()
  })
})

describe('the parts', () => {
  it('cuts the course into pieces of about 100 m that add up to it', () => {
    const pieces = coursePieces(flat(5))
    expect(pieces.reduce((s, p) => s + p.lengthM, 0)).toBeCloseTo(5000, -1)
    expect(Math.max(...pieces.map((p) => p.lengthM))).toBeLessThan(150)
  })

  it('holds FTP for an hour, more for less and less for longer', () => {
    expect(powerForDuration(250, 3600)).toBeCloseTo(250)
    expect(powerForDuration(250, 1200)).toBeGreaterThan(250)
    expect(powerForDuration(250, 4 * 3600)).toBeLessThan(0.85 * 250)
  })

  it('rides a 70.3 harder than a full distance', () => {
    expect(raceIntensity('tri-70.3', 2.6 * 3600)).toBeGreaterThan(raceIntensity('tri-full', 5.3 * 3600))
  })

  it('shapes power by grade without a jump at -2 %', () => {
    expect(gradeFactor(-1.99)).toBeCloseTo(gradeFactor(-2.01), 1)
    expect(gradeFactor(8)).toBe(1.2)
    expect(gradeFactor(-12)).toBe(0.15)
  })

  it('is less sure the further off the race is, and within 3 % to 12 %', () => {
    const near = predictionSpread(10_000, { weeksOut: 1, ftpAgeWeeks: 2, kind: 'road', bunch: false })
    const far = predictionSpread(10_000, { weeksOut: 20, ftpAgeWeeks: 2, kind: 'road', bunch: false })
    expect(far).toBeGreaterThan(near)
    expect(predictionSpread(10_000, { weeksOut: 99, ftpAgeWeeks: 99, kind: 'road', bunch: true })).toBeLessThanOrEqual(1200)
    expect(predictionSpread(10_000, { weeksOut: 0, ftpAgeWeeks: 0, kind: 'road', bunch: false, tunedBy: 5 })).toBeGreaterThanOrEqual(300)
  })

  it('is surer once the rider’s own races have tuned it', () => {
    const f = { weeksOut: 4, ftpAgeWeeks: 2, kind: 'tri-70.3' as const, bunch: false }
    const none = predictionSpread(10_000, f)
    const one = predictionSpread(10_000, { ...f, tunedBy: 1 })
    const two = predictionSpread(10_000, { ...f, tunedBy: 2 })
    expect(none).toBeGreaterThan(one)
    expect(one).toBeGreaterThan(two)
    expect(none - two).toBe(200)
  })

  it('rides every race by one equation, k × D(hours × (1 + after)), only its numbers changing', () => {
    for (const kind of RACE_KINDS) {
      const { k, after } = RACE_EFFORT[kind]
      expect(raceIntensity(kind, 2 * 3600)).toBeCloseTo(k * stamina(2 * (1 + after)), 10)
    }
    // a 70.3 at three hours: about 68 % of FTP; a full at seven: about 61 %, nine tenths of it
    const i3 = raceIntensity('tri-70.3', 3 * 3600)
    expect(i3).toBeCloseTo(0.69, 2)
    expect(raceIntensity('tri-full', 7 * 3600)).toBeCloseTo(0.6, 1)
    expect(raceIntensity('tri-full', 7 * 3600) / i3).toBeCloseTo(0.9, 1)
    // a longer split is ridden easier
    expect(raceIntensity('tri-70.3', 2.5 * 3600)).toBeGreaterThan(i3)
    // a short triathlon at the same numbers whatever its length: the sprint harder than the Olympic, as it's shorter
    expect(RACE_EFFORT['tri-sprint']).toEqual(RACE_EFFORT['tri-olympic'])
    expect(raceIntensity('tri-sprint', 0.6 * 3600)).toBeCloseTo(0.96, 2)
    expect(raceIntensity('tri-olympic', 1.1 * 3600)).toBeCloseTo(0.87, 2)
    // with no run after it, a bike race is ridden harder than a triathlon's bike as long
    expect(raceIntensity('time-trial', 5 * 3600)).toBeCloseTo(0.79, 2)
    expect(raceIntensity('gran-fondo', 5 * 3600)).toBeCloseTo(0.67, 2)
    expect(raceIntensity('time-trial', 5 * 3600)).toBeGreaterThan(raceIntensity('tri-full', 5 * 3600))
  })

  it('drafts only where something says so, and never in a triathlon', () => {
    expect(raceDraft({ kind: 'road', bunch: false })).toBe(0)
    expect(raceDraft({ kind: 'road', bunch: true })).toBe(BUNCH_DRAFT)
    expect(raceDraft({ kind: 'gran-fondo', bunch: false, draft: 0.25 })).toBe(0.25)
    expect(raceDraft({ kind: 'gran-fondo', bunch: true, draft: 0 })).toBe(0)
    expect(raceDraft({ kind: 'tri-70.3', bunch: true, draft: 0.4 })).toBe(0)
    const at = (draft?: number) => raceBike(rider, { kind: 'gran-fondo', bunch: false, tempC: null, ...(draft !== undefined ? { draft } : {}) }, 0).cda
    expect(at(0.3)).toBeCloseTo(at() * 0.7, 10)
    // a fondo ridden in a group is faster at the same power
    const alone = predictSplit(flat(100), rider, { kind: 'gran-fondo', bunch: false, tempC: null })!
    const wheels = predictSplit(flat(100), rider, { kind: 'gran-fondo', bunch: false, tempC: null, draft: 0.3 })!
    expect(wheels.seconds).toBeLessThan(alone.seconds)
  })
})

describe('race day', () => {
  it('rides from the FTP the rider set unless their recent power is more than 5 % away, then halfway between', () => {
    expect(raceFtp(285, null)).toBe(285)
    expect(raceFtp(285, 280)).toBe(285)
    expect(raceFtp(285, 243)).toBe(264)
    expect(raceFtp(250, 280)).toBe(265)
  })

  it('weighs only an estimate near the set FTP, from a critical power fit or a best 20 minutes', () => {
    const cp = { ftpW: 243, method: 'cp' as const, cp: { cpW: 243, wPrimeJ: 20_000, r2: 0.98, n: 4 } }
    expect(usableEstimate(cp, 285)).toBe(243)
    // an easy block's best efforts fit a critical power well, and still say nothing about the FTP
    const easy = [180, 300, 600, 1200, 1800, 2400].map((durationS) => ({ durationS, watts: Math.round(206 + 9000 / durationS) }))
    const fit = estimateFtp(easy)
    expect(fit.method).toBe('cp')
    expect(fit.ftpW).toBeCloseTo(206, -1)
    expect(usableEstimate(fit, 285)).toBeNull()
    // a block with real efforts in it is weighed
    const hard = [180, 300, 600, 1200, 1800, 2400].map((durationS) => ({ durationS, watts: Math.round(243 + 15_000 / durationS) }))
    expect(usableEstimate(estimateFtp(hard), 285)).toBeCloseTo(243, -1)
    // 95 % of a best 20 minutes of 256 W (90 % of 285): near enough
    expect(usableEstimate({ ftpW: 0.95 * 256, method: '95pct-20min' }, 285)).toBeCloseTo(243.2, 1)
    // an easy block's best 20 minutes (200 W, 70 % of 285) says nothing about the FTP
    expect(usableEstimate({ ftpW: 190, method: '95pct-20min' }, 285)).toBeNull()
    expect(usableEstimate({ ftpW: null, method: 'insufficient' }, 285)).toBeNull()
  })

  it('holds its answer on a fixed course and rider, so a change to the model shows', () => {
    // 90 km with 750 m of climbing, 250 W and 75 kg on a road bike's numbers, a 70.3: 2:56:56 with line model 3,
    // 3:03:24 with model 4's one effort equation
    const p = predictSplit(standInCourse(90_000, 750), rider, { kind: 'tri-70.3', bunch: false, tempC: 20 })!
    expect(Math.abs(p.seconds / 11_004 - 1)).toBeLessThan(0.01)
  })

  it('rolls on race roads, slower than the trainer’s smooth one', () => {
    const b = raceBike(rider, { kind: 'tri-70.3', bunch: false, tempC: null }, 0)
    expect(b.crr).toBe(RACE_ROAD_CRR)
    expect(RACE_ROAD_CRR).toBeGreaterThan(DEFAULT_BIKE.crr)
  })

  it('adds what a road model never rides to the split, and along its timeline', () => {
    const p = predictSplit(flat(90), rider, { kind: 'tri-70.3', bunch: false, tempC: null })!
    expect(p.timeline.at(-1)!.s).toBeCloseTo(p.seconds, -1)
    expect(p.speedMps * p.seconds).toBeCloseTo(90_000, -2)
    expect(COURSE_OVERHEAD).toBeGreaterThan(0)
  })

  it('rides a 70.3 on a flat course in about two and three quarter hours at 250 W and 75 kg', () => {
    const p = predictSplit(flat(90), rider, { kind: 'tri-70.3', bunch: false, tempC: 22 })!
    expect(p.seconds / 3600).toBeGreaterThan(2.5)
    expect(p.seconds / 3600).toBeLessThan(3)
    expect(p.intensity).toBeGreaterThan(0.66)
    expect(p.intensity).toBeLessThan(0.76)
  })
})

describe('effort', () => {
  const setup = { kind: 'tri-70.3' as const, bunch: false, tempC: 20 }
  const course = standInCourse(90_000, 750)

  it('rides harder and faster with a factor over 1, easier and slower under it', () => {
    const usual = predictSplit(course, rider, setup)!
    const harder = predictSplit(course, rider, setup, { factor: 1.1 })!
    const easier = predictSplit(course, rider, setup, { factor: 0.9 })!
    expect(harder.seconds).toBeLessThan(usual.seconds)
    expect(easier.seconds).toBeGreaterThan(usual.seconds)
    expect(harder.intensity).toBeGreaterThan(usual.intensity)
    expect(predictSplit(course, rider, setup, USUAL_EFFORT)!.seconds).toBe(usual.seconds)
  })

  it('rides a share of FTP the rider set at that share, whatever the length', () => {
    expect(predictSplit(course, rider, setup, { share: 0.7 })!.intensity).toBeCloseTo(0.7, 2)
    expect(predictSplit(standInCourse(180_000, 1500), rider, { ...setup, kind: 'tri-full' }, { share: 0.7 })!.intensity).toBeCloseTo(0.7, 2)
    expect(effortShare('tri-70.3', 3 * 3600, { share: 2 })).toBe(1.2)
  })

  it('finds the power a split took: the model’s own split gives its own power back', () => {
    const p = predictSplit(course, rider, setup)!
    expect(powerForSplit(course, rider, setup, p.seconds)!).toBeCloseTo(p.avgPowerW, 0)
    // slower takes less, faster more
    expect(powerForSplit(course, rider, setup, p.seconds * 1.1)!).toBeLessThan(p.avgPowerW)
    expect(powerForSplit(course, rider, setup, p.seconds * 0.9)!).toBeGreaterThan(p.avgPowerW)
    // no sane power rides 90 km in ten minutes, or takes three days
    expect(powerForSplit(course, rider, setup, 600)).toBeNull()
    expect(powerForSplit(course, rider, setup, 3 * 86_400)).toBeNull()
  })
})

describe('the rider’s own race-day numbers', () => {
  const setup = { kind: 'tri-70.3' as const, bunch: false, tempC: null }

  it('takes their drag area as it is, with no aero bars worked in', () => {
    expect(raceCda(rider, 'tri-70.3')).toBeCloseTo(0.28)
    expect(raceCda({ ...rider, raceCda: 0.33 }, 'tri-70.3')).toBe(0.33)
    expect(raceBike({ ...rider, raceCda: 0.33 }, setup, 0).cda).toBe(0.33)
  })

  it('takes their rolling resistance over the road’s', () => {
    expect(raceCrr(rider, 'tri-70.3')).toBe(RACE_ROAD_CRR)
    expect(raceCrr({ ...rider, crr: 0.003 }, 'tri-70.3')).toBe(0.003)
    expect(raceCrr({ ...rider, crr: null }, 'gravel')).toBeGreaterThan(RACE_ROAD_CRR)
  })
})

describe('aero bars', () => {
  it('bring a road CdA down smoothly, never below a good aero position', () => {
    const at = (cda: number) => raceBike({ ftpW: 250, weightKg: 75, bikeKg: 8.5, cda }, { kind: 'tri-70.3', bunch: false, tempC: null }, 0).cda
    expect(at(0.29)).toBeCloseTo(0.24)
    expect(at(0.3)).toBeCloseTo(0.24)
    expect(at(0.4)).toBeCloseTo(0.32)
    // already aero: left as it is
    expect(at(0.22)).toBeCloseTo(0.22)
    expect(raceBike({ ftpW: 250, weightKg: 75, bikeKg: 8.5, cda: 0.3 }, { kind: 'road', bunch: false, tempC: null }, 0).cda).toBeCloseTo(0.3)
  })
})
