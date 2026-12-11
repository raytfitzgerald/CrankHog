import { describe, expect, it } from 'vitest'
import { alpha, hex } from '../pixel-road/color'
import { resolveBody, resolveLook } from '../wardrobe'
import { asksToJoin, crewOnCourse, drawRacer, MAX_RACERS, notInRace, RACER_FRAMES, RACER_H, RACER_W, ROLL_LAP_MS, rollingShares, skylineSpot, STAGE_TIME, triathlonSpot, whoIsInWords } from './racers'
import { skylineYs, stripLayout, stripMarks, stripSpansFrom } from './scenes'

const look = resolveLook({ helmet: 'helmet.road-red' }, '#3d7fc4', resolveBody({ sex: 'female', skin: 'tan', hair: 'blonde' }))
const has = (px: Uint32Array, colour: string) => px.includes(hex(colour) >>> 0)

describe('a racer', () => {
  it('swims in a cap the colour of their helmet, and rides and runs in their own jersey', () => {
    for (const leg of ['swim', 'bike', 'run'] as const) {
      const art = drawRacer(look, leg, 0)
      expect([art.w, art.h]).toEqual([RACER_W, RACER_H])
      expect(art.px.some((c) => alpha(c) > 0)).toBe(true)
    }
    expect(has(drawRacer(look, 'swim', 0).px, look.helmet.shell)).toBe(true)
    expect(has(drawRacer(look, 'bike', 0).px, look.helmet.shell)).toBe(true)
    expect(has(drawRacer(look, 'bike', 0).px, look.bike.colour)).toBe(true)
    expect(has(drawRacer(look, 'run', 0).px, look.jersey.base)).toBe(true)
    expect(has(drawRacer(look, 'run', 0).px, look.body.hair)).toBe(true)
  })

  it('moves through its frames and comes round again', () => {
    for (const leg of ['swim', 'bike', 'run'] as const) {
      const frames = Array.from({ length: RACER_FRAMES }, (_, f) => drawRacer(look, leg, f).px.join())
      expect(new Set(frames).size).toBeGreaterThan(1)
      expect(drawRacer(look, leg, RACER_FRAMES).px.join()).toBe(frames[0])
      expect(drawRacer(look, leg, -1).px.join()).toBe(frames[RACER_FRAMES - 1])
    }
  })
})

describe('a swimmer at night', () => {
  it('dims the white water and the body under it as the lake is dimmed, and nothing above it', () => {
    const day = drawRacer(look, 'swim', 0, 0)
    const night = drawRacer(look, 'swim', 0, 1)
    const below = (a: typeof day) => Array.from(a.px.slice(15 * RACER_W))
    expect(below(night)).not.toEqual(below(day))
    // the cap, the face and the arm keep their own colours
    expect(has(night.px, look.helmet.shell)).toBe(true)
    expect(Array.from(drawRacer(look, 'bike', 0, 1).px)).toEqual(Array.from(drawRacer(look, 'bike', 0, 0).px))
  })
})

describe('who’s out on the course', () => {
  const crew = Array.from({ length: 15 }, (_, i) => ({ userId: `u${i}` }))
  it('takes the first twelve to join, and always the rider, however late they joined', () => {
    expect(crewOnCourse(crew, null).map((e) => e.userId)).toEqual(crew.slice(0, MAX_RACERS).map((e) => e.userId))
    const withMe = crewOnCourse(crew, 'u14')
    expect(withMe).toHaveLength(MAX_RACERS)
    expect(withMe[0]!.userId).toBe('u14')
    expect(withMe.filter((e) => e.userId === 'u14')).toHaveLength(1)
    expect(crewOnCourse(crew.slice(0, 3), 'u1').map((e) => e.userId)).toEqual(['u1', 'u0', 'u2'])
  })
})

describe('who of the crew isn’t in', () => {
  const crew = [
    { userId: 'ray', name: 'Ray' },
    { userId: 'jax', name: 'Jax' },
  ]
  const ray = { userId: 'ray' }
  const jax = { userId: 'jax' }

  it('names the crew-mates who haven’t joined', () => {
    // the crew page's case: the banner stands two, one of them joined
    expect(notInRace(crew, [ray]).map((m) => m.name)).toEqual(['Jax'])
    expect(whoIsInWords([ray], crew, 'ray')).toBe('1 of 2 in · Jax isn’t in yet')
  })

  it('counts the rider among those out, as “you”, so the names add up to the count', () => {
    expect(notInRace(crew, [jax]).map((m) => m.name)).toEqual(['Ray'])
    expect(whoIsInWords([jax], crew, 'ray')).toBe('1 of 2 in · you aren’t in yet')
    const three = [...crew, { userId: 'sam', name: 'Sam' }]
    expect(whoIsInWords([ray], three, 'jax')).toBe('1 of 3 in · Sam and you aren’t in yet')
    // two others out with the rider: both named
    const four = [...three, { userId: 'lee', name: 'Lee' }]
    expect(whoIsInWords([ray], four, 'jax')).toBe('1 of 4 in · Sam, Lee and you aren’t in yet')
    // a crew of five, one other in, the rider out: four aren't in, three of them others
    const five = [...three, { userId: 'lee', name: 'Lee' }, { userId: 'kim', name: 'Kim' }]
    expect(whoIsInWords([ray], five, 'jax')).toBe('1 of 5 in · 3 others and you aren’t in yet')
  })

  it('puts the rider first among those out, wherever they are in the crew', () => {
    const twelve = Array.from({ length: 12 }, (_, i) => ({ userId: `u${i}`, name: `Rider ${i}` }))
    expect(notInRace(twelve, [{ userId: 'u0' }], 'u11').map((m) => m.userId)).toEqual(['u11', ...twelve.slice(1, 11).map((m) => m.userId)])
    // the rider in, or not given: the crew's order
    expect(notInRace(twelve, [{ userId: 'u11' }], 'u11')[0]!.userId).toBe('u0')
    expect(notInRace(twelve, [{ userId: 'u0' }])[0]!.userId).toBe('u1')
  })

  it('says how many with everyone in, or the crew not known', () => {
    expect(whoIsInWords([ray, jax], crew, 'ray')).toBe('2 riders in')
    expect(whoIsInWords([ray], null, 'ray')).toBe('1 rider in')
  })

  it('names two, counts more, and never says more are in than the crew has', () => {
    const big = ['a', 'b', 'c', 'd'].map((id) => ({ userId: id, name: id.toUpperCase() }))
    expect(whoIsInWords([{ userId: 'a' }, { userId: 'b' }], big, 'a')).toBe('2 of 4 in · C and D aren’t in yet')
    expect(whoIsInWords([{ userId: 'a' }], big, 'a')).toBe('1 of 4 in · 3 aren’t in yet')
    // someone in the race the crew list hasn't caught up with yet
    expect(whoIsInWords([ray, { userId: 'new' }], crew, 'ray')).toBe('2 of 3 in · Jax isn’t in yet')
  })
})

describe('asking a crew-mate into the race', () => {
  const race = { startsAt: Date.parse('2027-07-25T10:18:00Z') }
  const before = Date.parse('2026-12-10T12:00:00Z')
  const ray = { userId: 'ray' }

  it('asks a rider in the crew who isn’t in the race', () => {
    // the Lake Placid crew: Ray in, Jax not
    expect(asksToJoin(race, [ray], 'jax', before)).toBe(true)
    expect(asksToJoin(race, [], 'jax', before)).toBe(true)
  })

  it('never asks a rider who’s in, with no race, before the entries load, signed out, or from the start', () => {
    expect(asksToJoin(race, [ray], 'ray', before)).toBe(false)
    expect(asksToJoin(null, [], 'jax', before)).toBe(false)
    expect(asksToJoin(race, null, 'jax', before)).toBe(false)
    expect(asksToJoin(race, [], null, before)).toBe(false)
    expect(asksToJoin(race, [ray], 'jax', race.startsAt)).toBe(false)
  })
})

describe('the crew spread round the day', () => {
  it('spaces everyone evenly, the fastest line furthest on', () => {
    const shares = rollingShares([3 * 3600, 2.5 * 3600, 3.5 * 3600, 2.8 * 3600], 0)
    const sorted = [...shares].sort((a, b) => a - b)
    for (let i = 1; i < sorted.length; i++) expect(sorted[i]! - sorted[i - 1]!).toBeCloseTo(0.25)
    expect(shares[1]).toBe(Math.max(...shares))
    expect(shares[2]).toBe(Math.min(...shares))
    expect(shares.every((s) => s >= 0 && s < 1)).toBe(true)
  })

  it('puts a rider with no line in the middle of those with one', () => {
    const shares = rollingShares([3 * 3600, null, 2 * 3600], 0)
    expect(shares[1]).toBeGreaterThan(shares[0]!)
    expect(shares[1]).toBeLessThan(shares[2]!)
    expect(rollingShares([null, null], 0)).toHaveLength(2)
    expect(rollingShares([], 0)).toEqual([])
  })

  it('goes round a lap a minute, all at one pace, back into the lake after the finish', () => {
    const lines = [9000, 9500, 10_000]
    const at = rollingShares(lines, 0)
    const later = rollingShares(lines, ROLL_LAP_MS / 10)
    later.forEach((s, i) => expect((s - at[i]! + 1) % 1).toBeCloseTo(0.1))
    rollingShares(lines, ROLL_LAP_MS).forEach((s, i) => expect(s).toBeCloseTo(at[i]!))
    expect(rollingShares(lines, ROLL_LAP_MS * 0.9).every((s) => s >= 0 && s < 1)).toBe(true)
  })
})

describe('where a share of the day puts a racer', () => {
  const pt = (distM: number, ele: number) => ({ distM, ele, gradePct: 0, lat: 0, lon: 0 })
  const bike = Array.from({ length: 900 }, (_, i) => pt(i * 100, 165 + 30 * Math.sin((i / 900) * Math.PI * 2) ** 2))
  const run = Array.from({ length: 211 }, (_, i) => pt(i * 100, 150 + 2 * Math.sin(i / 10)))
  const layout = stripLayout(bike, run, stripSpansFrom({ swim: 1900, bike: 90_000, run: 21_100 }))
  const marks = stripMarks(layout)

  it('swims in the lake, rides between the transitions and runs to the finish arch', () => {
    const start = triathlonSpot(layout, 0)
    expect(start).toEqual({ x: marks.swimFrom, y: layout.waterY, leg: 'swim' })
    const riding = triathlonSpot(layout, STAGE_TIME.swim + STAGE_TIME.t1 + STAGE_TIME.bike / 2)
    expect(riding.leg).toBe('bike')
    expect(riding.x).toBeGreaterThan(marks.bikeFrom)
    expect(riding.x).toBeLessThan(marks.bikeTo)
    // on the road: the row over the grass
    expect(riding.y).toBe(layout.ys[riding.x]! - 1)
    const running = triathlonSpot(layout, 0.99)
    expect(running.leg).toBe('run')
    expect(running.x).toBeGreaterThan(marks.runFrom)
    expect(running.x).toBeLessThanOrEqual(marks.finish)
  })

  it('only ever goes forward, on the ground or in the water', () => {
    let x = -1
    for (let s = 0; s < 1; s += 0.005) {
      const spot = triathlonSpot(layout, s)
      expect(spot.x).toBeGreaterThanOrEqual(x)
      x = spot.x
      // on the bike's road and the run's path, the row over the grass (up the beach it's the sand's own top)
      if (spot.x >= marks.bikeFrom) expect(spot.y).toBe(layout.ys[spot.x]! - 1)
      if (spot.leg === 'swim') expect(spot.y).toBe(layout.waterY)
    }
  })

  it('rides a bike race along its skyline', () => {
    const ys = skylineYs(bike)!
    const spot = skylineSpot(ys, 0.5)
    expect(spot.leg).toBe('bike')
    expect(spot.y).toBe(ys[spot.x]! - 1)
    expect(skylineSpot(ys, 0).x).toBeLessThan(skylineSpot(ys, 1).x)
  })
})
