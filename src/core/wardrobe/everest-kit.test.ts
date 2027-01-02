import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { JourneyData } from '../journeys/course'
import { itemById } from './catalog'
import { climbingLook, EVEREST_BACK_M, EVEREST_ID, EVEREST_KIT, EVEREST_TOP_M, everestChanges, everestOff, everestStanding } from './everest-kit'
import { DEFAULT_OUTFIT, resolveLook, type Outfit } from './outfit'
import { progressLabel, unlockLabel } from './unlock-label'
import { computeUnlocks, type UnlockRide } from './unlocks'

const course = JSON.parse(readFileSync(join(__dirname, '../../renderer/src/journeys/data/everest.json'), 'utf8')) as JourneyData
const OWN = EVEREST_KIT.map((k) => k.ids[0] as string)
const kit: Outfit = { ...DEFAULT_OUTFIT, ...Object.fromEntries(EVEREST_KIT.map((k) => [k.slot, k.ids[0]])) }
const ride = (m: number, over: Partial<UnlockRide> = {}): UnlockRide => ({ id: `r${m}`, startedAt: 0, movingS: 3600, distanceM: m, climbM: 0, kind: 'free', simulated: false, utcOffsetMin: 0, course: { id: EVEREST_ID, m }, ...over })
const opened = (rides: UnlockRide[]) => {
  const { unlocked } = computeUnlocks({ rides, achievements: new Set(), journeysFinished: 0, secrets: [] })
  return ['helmet.summit', 'jersey.summit', 'pants.summit', 'eyewear.summit', 'back.summit', 'bits.prayer-flags'].filter((id) => unlocked.has(id))
}

describe('who may climb Everest', () => {
  it('names real pieces, and has the summit where the course has it', () => {
    for (const k of EVEREST_KIT) for (const id of k.ids) expect(itemById(id)?.slot, id).toBe(k.slot)
    expect(Math.abs(course.summit!.m - EVEREST_TOP_M)).toBeLessThan(5)
    expect(Math.abs(course.lengthM - EVEREST_BACK_M)).toBeLessThan(5)
  })

  it('opens with the whole mountaineer’s outfit earned, and only then', () => {
    expect(everestStanding(kit, new Set(OWN)).ready).toBe(true)
    for (const id of OWN) expect(everestStanding(kit, new Set(OWN.filter((o) => o !== id))), id).toMatchObject({ open: false, ready: false })
  })

  it('wants every piece on, and puts on only what’s missing', () => {
    for (const k of EVEREST_KIT) {
      const s = everestStanding({ ...kit, [k.slot]: DEFAULT_OUTFIT[k.slot] }, new Set(OWN))
      expect(s).toMatchObject({ open: true, ready: false })
      expect(everestChanges(s)).toEqual({ [k.slot]: k.ids[0] })
    }
  })

  it('says what’s off in words', () => {
    const off = (...slots: string[]) => everestOff(everestStanding({ ...kit, ...Object.fromEntries(slots.map((s) => [s, DEFAULT_OUTFIT[s as keyof Outfit]])) }, new Set(OWN)))
    expect(off()).toBeNull()
    expect(off(...EVEREST_KIT.map((k) => k.slot))).toBe('Your mountaineer’s outfit is off.')
    expect(off('helmet')).toMatch(/^Your .+ (is|are) off\.$/)
    expect(off('helmet', 'jersey')).toMatch(/ and .+ are off\.$/)
  })

  it('takes the summit suit in place of the same pieces', () => {
    const s = everestStanding({ ...kit, jersey: 'jersey.summit', back: 'back.summit' }, new Set(OWN))
    expect(s.ready).toBe(true)
    expect(everestChanges(s)).toEqual({})
  })
})

describe('what Everest gives', () => {
  it('gives the summit suit at the top, and the flags back at Base Camp in the same ride', () => {
    expect(opened([ride(EVEREST_TOP_M - 100)])).toEqual([])
    expect(opened([ride(course.summit!.m)])).toHaveLength(5)
    expect(opened([ride(EVEREST_BACK_M - 100)])).not.toContain('bits.prayer-flags')
    expect(opened([ride(course.lengthM)])).toHaveLength(6)
  })

  it('never adds two climbs together, nor counts a simulated one', () => {
    expect(opened([ride(EVEREST_TOP_M - 100), ride(EVEREST_TOP_M - 200)])).toEqual([])
    expect(opened([ride(EVEREST_BACK_M, { simulated: true })])).toEqual([])
    expect(opened([ride(EVEREST_BACK_M, { course: { id: 'stelvio', m: EVEREST_BACK_M } })])).toEqual([])
  })

  it('says how, and how far the best climb got', () => {
    expect(unlockLabel({ kind: 'everest', to: 'summit' }, 'metric')).toBe('Reach the summit of Everest')
    expect(unlockLabel({ kind: 'everest', to: 'base-camp' }, 'metric')).toBe('Reach the summit of Everest and get back to Base Camp in one ride')
    expect(progressLabel({ kind: 'everest', to: 'summit' }, { value: 6.1, target: 12.7 }, 'metric')).toMatch(/^Best 6/)
  })
})

describe('the look on the mountain', () => {
  it('is always the whole outfit, keeping what’s already fit for it', () => {
    const plain = climbingLook(resolveLook({}, '#1e59cd'))
    expect([plain.helmet.shape, plain.jersey.pattern, plain.pants.pattern, plain.eyewear.shape, plain.back.kind]).toEqual(['alpine', 'alpine', 'alpine', 'alpine', 'mountaineer'])
    const suit = resolveLook({ ...kit, jersey: 'jersey.summit', eyewear: 'eyewear.summit', back: 'back.summit' }, '#1e59cd')
    expect(climbingLook(suit)).toEqual(suit)
    expect(climbingLook(suit)).toBe(climbingLook(suit))
  })
})
