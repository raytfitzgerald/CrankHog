import { describe, expect, it } from 'vitest'
import { CATALOG, HATCH, itemById, itemsFor } from './catalog'
import { EXTRA_SLOTS, SLOTS } from './look'
import { DEFAULT_OUTFIT, grownBy, resolveLook } from './outfit'
import { MINUTES_FROM } from './unlock'
import { progressLabel, unlockLabel } from './unlock-label'
import { computeUnlocks, hatchAtS, wornOutfit, type UnlockInput, type UnlockRide } from './unlocks'

// The minutes ladder as Ray approved it (December 2026): every id (a persisted key, never to change) and the minutes
// it opens at, in order up the ladder.
const APPROVED: readonly (readonly [string, number])[] = [
  ['trail.dust', 30], ['bits.streamers', 60], ['face.handlebar', 90], ['hat.party', 120], ['bits.card', 200], ['back.baguette', 300], ['bits.flag', 420],
  ['pet.pigeon', 500], ['jersey.hivis', 600], ['bits.balloon', 750], ['hat.cone', 1000], ['hat.foil', 1111], ['back.shell', 1250], ['trail.bubbles', 1500],
  ['bits.chicken', 2000], ['back.sword-wood', 2500], ['pet.dog', 2750], ['face.3d', 3000], ['hat.viking', 3500], ['hat.mullet', 4000], ['aura.raincloud', 4200],
  ['jersey.hawaiian', 4500], ['bits.cat', 5000], ['pet.crab', 5500], ['hat.chef', 6000], ['hat.devil', 6666], ['pet.goose', 7500], ['face.monocle', 8000],
  ['hat.top', 9000], ['jersey.muscles', 9999], ['back.sword', 10000], ['jersey.tux', 11000], ['trail.rainbow', 12000], ['hat.unicorn', 12345],
  ['bits.stabilisers', 13000], ['pet.ducks', 14000], ['back.cape', 15000], ['pet.drone', 16000], ['back.jetpack', 18000], ['back.twin', 20000],
  ['face.beard', 21000], ['hat.wizard', 22000], ['pet.ghost', 23000], ['back.egg', 25000], ['bits.boombox', 27000], ['trail.flames', 28000],
  ['pet.hatchling', 30000], ['jersey.knight', 32000], ['pet.ufo', 33333], ['hat.crown', 35000], ['bits.pirate', 38000], ['wheels.neon', 40000],
  ['pet.drake', 45000], ['pet.geese', 48000], ['back.greatsword', 50000], ['trail.lightning', 55000], ['pet.dragon', 60000], ['wheels.flames', 62000],
  ['hat.halo', 65000], ['face.lasers', 70000], ['trail.afterimage', 75000], ['back.wings', 80000], ['wheels.hover', 90000], ['pet.elder', 100000],
  ['back.legend', 110000], ['aura.gold', 125000], ['pet.phoenix', 150000], ['aura.ascended', 200000],
]

const ride = (movingS: number, over: Partial<UnlockRide> = {}): UnlockRide => ({ id: `r${movingS}`, startedAt: Date.UTC(2026, 0, 5, 9), movingS, distanceM: 30_000, climbM: 200, kind: 'free', simulated: false, utcOffsetMin: 0, ...over })
const input = (rides: UnlockRide[], over: Partial<UnlockInput> = {}): UnlockInput => ({ rides, achievements: new Set(), journeysFinished: 0, secrets: [], ...over })
const ladder = () => CATALOG.filter((i) => i.unlock.kind === 'minutes' || i.unlock.kind === 'hatch')

describe('the minutes ladder', () => {
  it('has the 68 approved items, with their ids and minutes', () => {
    const got = ladder()
      .map((i) => [i.id, i.unlock.kind === 'minutes' || i.unlock.kind === 'hatch' ? i.unlock.min : -1] as const)
      .sort((a, b) => a[1] - b[1])
    expect(got).toEqual(APPROVED)
    for (const i of ladder()) expect(i.blurb, i.id).toBeTruthy()
  })

  it('has a free None in every new slot, worn by default', () => {
    for (const s of EXTRA_SLOTS) {
      expect(DEFAULT_OUTFIT[s]).toBe(`${s}.none`)
      expect(itemById(`${s}.none`)?.unlock).toEqual({ kind: 'free' })
      expect(itemsFor(s)[0]!.id).toBe(`${s}.none`)
    }
    expect(Object.keys(DEFAULT_OUTFIT).sort()).toEqual([...SLOTS].sort())
  })

  it('grows the sword and the dragon through five steps each', () => {
    const line = (name: string) =>
      ladder()
        .filter((i) => i.line?.name === name)
        .map((i) => [i.line!.step, i.id])
    expect(line('Sword')).toEqual([
      [1, 'back.sword-wood'],
      [2, 'back.sword'],
      [3, 'back.twin'],
      [4, 'back.greatsword'],
      [5, 'back.legend'],
    ])
    expect(line('Dragon')).toEqual([
      [1, 'back.egg'],
      [2, 'pet.hatchling'],
      [3, 'pet.drake'],
      [4, 'pet.dragon'],
      [5, 'pet.elder'],
    ])
  })

  it('opens items by minutes of real riding, never simulated', () => {
    const u = computeUnlocks(input([ride(60 * 600), ride(60 * 600, { id: 'sim', simulated: true })]))
    expect(u.minutes).toBe(600)
    expect(u.unlocked.has('jersey.hivis')).toBe(true)
    expect(u.unlocked.has('bits.balloon')).toBe(false)
    expect(u.progress['bits.balloon']).toEqual({ value: 600, target: 750 })
  })

  it('counts other sports only when the ladder says they count', () => {
    const u = computeUnlocks(input([ride(60 * 100)], { otherMinutes: 5000 }))
    expect(u.minutes).toBe(MINUTES_FROM === 'all' ? 5100 : 100)
  })

  it('says how to earn one and how far along the rider is', () => {
    const rule = itemById('back.sword')!.unlock
    const verb = MINUTES_FROM === 'all' ? 'Train' : 'Ride'
    expect(unlockLabel(rule, 'metric')).toBe(`${verb} 10,000 min in total`)
    expect(progressLabel(rule, { value: 9999.9, target: 10_000 }, 'imperial')).toBe('9,999 of 10,000 min')
  })

  it('hatches the egg on the first ride of 90 minutes or more once 30,000 minutes are in', () => {
    const at = (h: number) => Date.UTC(2026, 0, 1) + h * 3_600_000
    const long = (min: number, i: number) => ride(min * 60, { id: `l${i}`, startedAt: at(i) })
    // 29,950 minutes in 60-minute rides, then an hour: past 30,000, but no long ride yet
    const base = Array.from({ length: 499 }, (_, i) => long(60, i)).concat(long(70, 499))
    const waiting = computeUnlocks(input(base))
    expect(waiting.minutes).toBe(30_010)
    expect(waiting.unlocked.has('pet.hatchling')).toBe(false)
    expect(progressLabel(HATCH, waiting.progress['pet.hatchling']!, 'metric')).toBe('Ready to hatch on a ride of 90 min or more')
    expect(computeUnlocks(input([...base, long(89, 500)])).unlocked.has('pet.hatchling')).toBe(false)
    expect(computeUnlocks(input([...base, long(90, 500)])).unlocked.has('pet.hatchling')).toBe(true)
    // a long ride before the 30,000 doesn't count; the one that takes the rider past it does, once it's 90 minutes in
    expect(computeUnlocks(input([long(120, 0)])).unlocked.has('pet.hatchling')).toBe(false)
    expect(computeUnlocks(input([...base.slice(0, 498), long(150, 600)])).unlocked.has('pet.hatchling')).toBe(true)
    expect(computeUnlocks(input([...base, long(200, 501)].map((r) => ({ ...r, simulated: r.id === 'l501' })))).unlocked.has('pet.hatchling')).toBe(false)
    // when in the ride: at 90 minutes, or later if the ride is what takes the rider past 30,000
    expect(hatchAtS(30_500, HATCH)).toBe(90 * 60)
    expect(hatchAtS(29_850, HATCH)).toBe(150 * 60)
    expect(unlockLabel(HATCH, 'metric')).toBe('Ride 30,000 min in total, then a ride of 90 min or more')
  })

  it('counts the hatch in ride minutes alone, even when the ladder counts other sports', () => {
    const rides = Array.from({ length: 29 }, (_, i) => ride(60_000, { id: `h${i}`, startedAt: Date.UTC(2026, 0, 1) + i * 86_400_000 }))
    const u = computeUnlocks(input(rides, { otherMinutes: 2000, minutesFrom: 'all' }))
    expect(u.minutes).toBe(31_000)
    expect(u.rideMinutes).toBe(29_000)
    expect(u.progress['pet.hatchling']).toEqual({ value: 29_000, target: 30_000 })
    expect(progressLabel(HATCH, u.progress['pet.hatchling']!, 'metric')).toBe('29,000 of 30,000 min')
    expect(hatchAtS(u.rideMinutes, HATCH)).toBe(1000 * 60)
  })

  it('wears a locked extra as None', () => {
    const unlocked = computeUnlocks(input([ride(60 * 200)])).unlocked
    const worn = wornOutfit({ ...DEFAULT_OUTFIT, hat: 'hat.party', pet: 'pet.dragon', trail: 'hat.cone' }, unlocked)
    expect(worn).toMatchObject({ hat: 'hat.party', pet: 'pet.none', trail: 'trail.none' })
  })

  it('grows the ducklings, the beard and the egg with the minutes after they came, up to a point', () => {
    const ducks = itemById('pet.ducks')!
    expect(grownBy(ducks, 0)).toBe(0)
    expect(grownBy(ducks, 14_999)).toBe(0)
    expect(grownBy(ducks, 16_000)).toBe(2)
    expect(grownBy(ducks, 900_000)).toBe(4)
    expect(grownBy(itemById('back.egg')!, 29_999)).toBe(4)
    expect(grownBy(itemById('back.egg')!, 31_000)).toBe(5)
    expect(grownBy(itemById('hat.crown')!, 99_999)).toBe(0)
    const look = resolveLook({ pet: 'pet.ducks', face: 'face.beard', hat: 'hat.crown' }, '#1e59cd', undefined, 23_500)
    expect(look.pet).toEqual({ kind: 'ducks', grow: 4 })
    expect(look.face).toEqual({ kind: 'beard', grow: 2 })
    expect(look.hat).toEqual({ kind: 'crown' })
    // a friend's card carries no minutes: as they were when earned
    expect(resolveLook({ pet: 'pet.ducks' }, '#1e59cd').pet).toEqual({ kind: 'ducks' })
  })
})
