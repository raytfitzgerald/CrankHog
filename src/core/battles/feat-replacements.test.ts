import { describe, expect, it } from 'vitest'
import { CHECKED_FEATS, featsOfCounts, featsOfRide, mostClimbIn, type Clock, type FeatRide } from './feats'
import { FEAT_PETS } from './dex/text-feats'
import { AlongCounter, MARKS_KEEP, readMarks, withMarks, type RideMarks } from './ride-marks'
import type { FeatStream } from './feat-streams'

const at = (y: number, mo: number, d: number, h: number): Clock => ({ y, mo, d, h, dow: new Date(Date.UTC(y, mo - 1, d)).getUTCDay() })

function ride(over: Partial<FeatRide> = {}): FeatRide {
  return {
    id: 'r1',
    startedAt: Date.UTC(2026, 5, 3, 9),
    movingS: 3600,
    elapsedS: 3700,
    distanceM: 30_000,
    elevationGainM: 200,
    avgPower: 180,
    maxPower: 600,
    np: 190,
    intensityFactor: 0.7,
    tss: 55,
    avgCadence: 85,
    avgSpeed: 8,
    maxSpeed: 12,
    powerZonesS: [],
    mmp: [],
    weightKg: 75,
    kind: 'free',
    workout: false,
    ftpRaised: false,
    notes: '',
    ftpW: 250,
    climbs: [],
    exported: false,
    start: at(2026, 6, 3, 9),
    end: at(2026, 6, 3, 10),
    ...over,
  }
}

const did = (id: string, r: FeatRide, before: FeatRide[] = []) => featsOfRide(r, before, new Set()).includes(id)
const many = (n: number, f: (i: number) => Partial<FeatRide>) => Array.from({ length: n }, (_, i) => ride({ id: `b${i}`, ...f(i) }))
const PLAIN = { helmet: 'helmet.road-white', jersey: 'jersey.plain', pants: 'pants.bibs-navy', bike: 'bike.road' }

describe('the replacement feats', () => {
  it('every feat pet can now be unlocked', () => {
    FEAT_PETS.forEach((p) => expect(CHECKED_FEATS.has(p.id), p.id).toBe(true))
  })

  it('heart rate, winter mornings and late finishes', () => {
    expect(did('pet.heatlizard', ride({ avgHr: 170, hrMax: 190 }))).toBe(true)
    expect(did('pet.heatlizard', ride({ avgHr: 150, hrMax: 190 }))).toBe(false)
    expect(did('pet.heatlizard', ride({ avgHr: 170, hrMax: 190, movingS: 1800 }))).toBe(false)
    expect(did('pet.frostbiteferret', ride({ start: at(2026, 1, 10, 5) }))).toBe(true)
    expect(did('pet.frostbiteferret', ride({ start: at(2026, 6, 10, 5) }))).toBe(false)
    const late = many(4, () => ({ end: at(2026, 6, 3, 21) }))
    expect(did('pet.headlampcrab', ride({ end: at(2026, 6, 4, 21) }), late)).toBe(true)
    expect(did('pet.headlampcrab', ride({ end: at(2026, 6, 4, 21) }), late.slice(1))).toBe(false)
  })

  it('20 weekday rides before work', () => {
    const mornings = many(19, () => ({ start: at(2026, 6, 3, 7) })) // a Wednesday
    expect(did('pet.ghostrider2', ride({ start: at(2026, 6, 4, 7) }), mornings)).toBe(true)
    expect(did('pet.ghostrider2', ride({ start: at(2026, 6, 6, 7) }), mornings)).toBe(false) // Saturday
  })

  it('1,000 m climbed inside an hour', () => {
    const n = 4000
    const climb = (rate: number): FeatStream => ({
      ts: [],
      power: [],
      cadence: [],
      hr: [],
      distance: [],
      grade: [],
      altitude: Array.from({ length: n }, (_, i) => i * rate),
    })
    expect(mostClimbIn(climb(0.3), 3600)).toBeCloseTo(1080)
    expect(did('pet.cablecarcat', ride({ elevationGainM: 1200, stream: climb(0.3) }))).toBe(true)
    expect(did('pet.cablecarcat', ride({ elevationGainM: 1000, stream: climb(0.25) }))).toBe(false)
  })

  it('long rides that surge, and long night rides', () => {
    expect(did('pet.gravelgator', ride({ distanceM: 55_000, np: 230, avgPower: 190 }))).toBe(true)
    expect(did('pet.gravelgator', ride({ distanceM: 55_000, np: 200, avgPower: 190 }))).toBe(false)
    expect(did('pet.bigfootcleat', ride({ distanceM: 51_000, start: at(2026, 6, 3, 21) }))).toBe(true)
    expect(did('pet.bigfootcleat', ride({ distanceM: 51_000, start: at(2026, 6, 3, 18) }))).toBe(false)
  })

  it('journeys, the Coast road and Sir Loin', () => {
    expect(did('pet.seagullofdoom', ride({ marks: { flat: 'coast-road' } }))).toBe(true)
    expect(did('pet.seagullofdoom', ride({ marks: { flat: 'big-fat-hog' } }))).toBe(false)
    const two = [ride({ id: 'a', journeyId: 'alps' }), ride({ id: 'b', journeyId: 'route:abc' }), ride({ id: 'c', journeyId: 'coast' })]
    expect(did('pet.mochimole', ride({ journeyId: 'desert' }), two)).toBe(true)
    expect(did('pet.mochimole', ride({ journeyId: 'route:x' }), two)).toBe(false)
    expect(did('pet.ghostpacer', ride({ hog: { lead: 'you', gapM: -20 } }))).toBe(true)
    expect(did('pet.sprintshrimp', ride({ hog: { lead: 'you', gapM: -20 } }))).toBe(false)
    expect(did('pet.sprintshrimp', ride({ hog: { lead: 'you', gapM: -150 } }))).toBe(true)
  })

  it('friends along', () => {
    const one: RideMarks = { friends: [{ id: 'f1', s: 3700 }], atOnce: 1 }
    expect(did('pet.drafthedgehog', ride({ marks: one }))).toBe(true)
    expect(did('pet.ducklingdrafter', ride({ marks: one }))).toBe(false)
    expect(did('pet.ducklingdrafter', ride({ marks: { ...one, groupS: 3600 } }))).toBe(true)
    expect(did('pet.groupridegnu', ride({ marks: { ...one, atOnce: 3 } }))).toBe(true)
    const nine = many(9, () => ({ marks: { friends: [{ id: 'f1', s: 600 }] } }))
    expect(did('pet.wingmanwombat', ride({ marks: one }), nine)).toBe(true)
    expect(did('pet.wingmanwombat', ride({ marks: { friends: [{ id: 'f2', s: 900 }] } }), nine)).toBe(false)
    expect(did('pet.valentinevulture', ride({ start: at(2027, 2, 14, 9), marks: one }))).toBe(true)
  })

  it('the Locker, the coach and devices', () => {
    expect(did('pet.oddsock', ride({ marks: { look: PLAIN } }))).toBe(false)
    expect(did('pet.oddsock', ride({ marks: { look: { helmet: 'helmet.aero', jersey: 'jersey.polka', pants: 'pants.x', bike: 'bike.tt' } } }))).toBe(true)
    const looks = many(9, (i) => ({ marks: { look: { ...PLAIN, jersey: `jersey.${i}` } } }))
    expect(did('pet.sockheightheron', ride({ marks: { look: PLAIN } }), looks)).toBe(true)
    expect(did('pet.sockheightheron', ride({ marks: { look: PLAIN } }), looks.slice(1))).toBe(false)
    const aero = many(19, () => ({ marks: { look: { ...PLAIN, helmet: 'helmet.aero' } } }))
    expect(did('pet.aerohelmetibis', ride({ marks: { look: { ...PLAIN, helmet: 'helmet.aero' } } }), aero)).toBe(true)
    expect(did('pet.aerohelmetibis', ride({ marks: { look: PLAIN } }), aero)).toBe(false)
    expect(
      did(
        'pet.catchwords',
        ride({ marks: { coach: true } }),
        many(24, () => ({ marks: { coach: true } })),
      ),
    ).toBe(true)
    expect(did('pet.powermeterpanda', ride({ marks: { power: true } }))).toBe(true)
    const mac = ride({ id: 'm', marks: { device: 'mac' } })
    expect(did('pet.quantumquokka', ride({ marks: { device: 'phone' } }), [mac])).toBe(true)
    expect(did('pet.quantumquokka', ride({ start: at(2026, 6, 4, 9), marks: { device: 'phone' } }), [mac])).toBe(false)
    expect(
      did(
        'pet.chainlube',
        ride(),
        many(33, () => ({})),
      ),
    ).toBe(true)
    expect(
      did(
        'pet.chainlube',
        ride(),
        many(32, () => ({})),
      ),
    ).toBe(false)
  })

  it('counted feats', () => {
    const got = featsOfCounts({ watchedBy: 10, cheersSent: 10, boarsEscaped: 25, bikesOwned: 5 }, new Set())
    for (const id of ['pet.highfivehyena', 'pet.cheerchinchilla', 'pet.legendaryhog', 'pet.tyrelevertick', 'pet.nbp1']) expect(got).toContain(id)
    expect(featsOfCounts({ bikesOwned: 3 }, new Set())).not.toContain('pet.nbp1')
  })
})

describe('ride marks', () => {
  it('count friends along, the most at once and time in a group', () => {
    const c = new AlongCounter()
    expect(c.marks()).toEqual({})
    c.add(['a'], 3)
    c.add(['a', 'b', 'b'], 3)
    expect(c.marks()).toEqual({
      friends: [
        { id: 'a', s: 6 },
        { id: 'b', s: 3 },
      ],
      atOnce: 2,
      groupS: 3,
    })
  })

  it('read back only what is well formed, and keep the newest rides', () => {
    expect(readMarks({ r: { flat: 'coast-road', power: true, friends: [{ id: 'a', s: 5 }, { id: 3 }], look: { helmet: 'h' } } })).toEqual({
      r: { flat: 'coast-road', power: true, friends: [{ id: 'a', s: 5 }] },
    })
    let all: Record<string, RideMarks> = {}
    for (let i = 0; i <= MARKS_KEEP; i++) all = withMarks(all, `r${i}`, { coach: true }, (id) => Number(id.slice(1)))
    expect(Object.keys(all)).toHaveLength(MARKS_KEEP)
    expect(all.r0).toBeUndefined()
  })
})
