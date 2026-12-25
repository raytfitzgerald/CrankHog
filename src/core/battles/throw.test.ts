import { describe, expect, it } from 'vitest'
import { EMPTY_PEN, fightWith, mergePens, replayWild, settleName, takeWildTurn, type Encounter, type Pen } from './catching'
import { CATCH_TOP, catchChance, rarityOf, throwBall, throwKey } from './throw'
import { ROAMERS } from './roamers'

const team = [
  { id: 'pet.crab', level: 20 },
  { id: 'pet.ufo', level: 20 },
  { id: 'pet.dog', level: 20 },
]
const common = ROAMERS.find((r) => r.rarity === 'c')!.id
const legend = ROAMERS.find((r) => r.rarity === 'l')!.id
const met = (kind: string, rideId = 'ride-1'): Encounter =>
  fightWith({ rideId, kind, level: 20, atKm: 12, endsAt: 1e15, turns: [], team: [], state: 'open' }, team)

describe('throwing a Hog ball', () => {
  it('is about three times likelier nearly beaten, from 90 % for a common one to 40 % for a legendary', () => {
    const fresh = replayWild(met(common))!.bout
    const beaten = { ...fresh, b: { ...fresh.b, pets: fresh.b.pets.map((p) => ({ ...p, legs: 1 })) } }
    expect(rarityOf(common)).toBe('c')
    expect(catchChance(fresh, common)).toBeCloseTo(CATCH_TOP.c / 3, 5)
    expect(catchChance(beaten, common)).toBeCloseTo(0.9, 2)
    expect(catchChance(beaten, legend)).toBeCloseTo(0.4, 2)
  })

  it('catches or misses alike every time, a miss spending the turn and a catch putting it in the pen', () => {
    const outcomes = Array.from({ length: 30 }, (_, i) => {
      const e = met(legend, `ride-${i}`)
      const pen: Pen = { ...EMPTY_PEN, encounters: [e] }
      const t = throwBall(pen, e.rideId, 0)
      expect(t.problem).toBeNull()
      expect(throwBall(pen, e.rideId, 0).caught === null).toBe(t.caught === null)
      if (t.caught) {
        expect(t.pen.pets).toHaveLength(1)
        expect(t.pen.encounters[0]!.state).toBe('caught')
        expect(throwBall(t.pen, e.rideId, 0).problem).toMatch(/Already/)
      } else {
        const after = t.pen.encounters[0]!
        expect(after.turns).toHaveLength(1)
        expect(after.throws).toEqual([0])
        expect(throwKey(after)).not.toBe(throwKey(e))
      }
      return !!t.caught
    })
    // a legendary at full Legs is a long shot, not none
    expect(outcomes.filter(Boolean).length).toBeGreaterThan(0)
    expect(outcomes.filter(Boolean).length).toBeLessThan(15)
  })

  it('keeps one beaten under the old rules only with a real win, and nothing once it wanders off', () => {
    const e = met(common)
    expect(throwBall({ ...EMPTY_PEN, encounters: [{ ...e, state: 'won' }] }, e.rideId, 0).problem).toMatch(/Beat it/)
    expect(throwBall({ ...EMPTY_PEN, encounters: [{ ...e, endsAt: 1 }] }, e.rideId, 5).problem).toMatch(/wandered/)
  })

  it('owes a name for one caught, settled by naming it or keeping its own, and kept where either device answered', () => {
    const e = met(common)
    const caught = Array.from({ length: 30 }, (_, i) => throwBall({ ...EMPTY_PEN, encounters: [met(common, `r${i}`)] }, `r${i}`, 0)).find((t) => t.caught)!
    expect(caught.caught!.unnamed).toBe(true)
    const uid = caught.caught!.uid
    const kept = settleName(caught.pen, uid, '  ')
    expect(kept.pets[0]).not.toHaveProperty('unnamed')
    expect(kept.pets[0]!.name).toBe(caught.caught!.name)
    const named = settleName(caught.pen, uid, 'Biscuit')
    expect(named.pets[0]).toMatchObject({ name: 'Biscuit' })
    expect(named.pets[0]).not.toHaveProperty('unnamed')
    expect(mergePens(caught.pen, named).pets[0]).toMatchObject({ name: 'Biscuit' })
    expect(mergePens(named, caught.pen).pets[0]).not.toHaveProperty('unnamed')
    expect(mergePens(caught.pen, caught.pen).pets[0]!.unnamed).toBe(true)
    expect(e.state).toBe('open')
  })

  it('holds the fight while a ball is in the air, and lands it with the same throw', () => {
    const e = met(common)
    const held: Encounter = { ...e, ballHeld: throwKey(e) }
    expect(takeWildTurn(held, { kind: 'rest' }, {}, 0).problem).toMatch(/in the air/)
    const t = throwBall({ ...EMPTY_PEN, encounters: [held] }, e.rideId, 0)
    const plain = throwBall({ ...EMPTY_PEN, encounters: [e] }, e.rideId, 0)
    expect(t.caught === null).toBe(plain.caught === null)
    expect(t.pen.encounters[0]).not.toHaveProperty('ballHeld')
  })

  it('throws its own ball in each fight with a find', () => {
    const e = met(common)
    const next: Encounter = { ...e, fights: 1 }
    expect(throwKey(next)).not.toBe(throwKey(e))
    expect(throwKey(e)).not.toMatch(/-f/)
  })
})
