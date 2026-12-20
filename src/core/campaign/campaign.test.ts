import { describe, expect, it } from 'vitest'
import { newBout, playRound, type PetDef } from '../battles/bout'
import { ACTS, actOf, LAST_CHAPTER, teamAllowed } from './acts'
import { BEAST_EVERY, beastPet, beastStrikes, loinPet, manPet, standingBeasts, teamFor } from './boss'
import { fightById, FIGHTS, fightsIn } from './fights'

const pen = (level: number): PetDef => ({ id: `p${level}`, name: 'Pen pet', type: 'climb', base: { legs: 120, punch: 120, guard: 120, snap: 120 }, unlockMin: 150_000, level, moves: ['root', 'dig-in'] })

describe('acts', () => {
  it('covers every chapter once, in order', () => {
    let next = 1
    for (const a of ACTS) {
      expect(a.chapters[0]).toBe(next)
      next = a.chapters[1] + 1
    }
    expect(next - 1).toBe(LAST_CHAPTER)
    expect(actOf(16).teamCap).toBeNull()
    expect(teamAllowed(16)).toBe(false)
    expect(() => actOf(28)).toThrow()
  })
  it('raises the cap act by act', () => {
    const caps = ACTS.map((a) => a.teamCap).filter((c): c is number => c !== null)
    expect([...caps].sort((x, y) => x - y)).toEqual(caps)
  })
})

describe('fights', () => {
  it('has unique ids in story order', () => {
    expect(new Set(FIGHTS.map((f) => f.id)).size).toBe(FIGHTS.length)
    for (let i = 1; i < FIGHTS.length; i++) expect(FIGHTS[i]!.chapter).toBeGreaterThanOrEqual(FIGHTS[i - 1]!.chapter)
  })
  it('gives each kind what it needs', () => {
    for (const f of FIGHTS) {
      if (f.kind === 'boss') expect(f.beasts?.length && f.man).toBeTruthy()
      if (f.kind === 'beast' || f.kind === 'wild') expect(f.beasts?.length).toBeGreaterThan(0)
      if (f.kind === 'man') expect(f.man?.legs).toBeGreaterThan(0)
      for (const b of f.beasts ?? []) expect(b.level).toBeGreaterThan(0)
    }
  })
  it('has no pet fights where there is no team', () => {
    for (const f of FIGHTS) if (f.beasts) expect(teamAllowed(f.chapter)).toBe(true)
  })
  it('tunes bosses near the act cap, never far past it', () => {
    for (const f of FIGHTS.filter((x) => x.kind === 'boss')) {
      const act = actOf(f.chapter)
      const cap = act.teamCap as number
      const top = Math.max(...f.beasts!.map((b) => b.level))
      // an act's first boss meets the team the act before left, so it's tuned to that act's cap (Gristle on the bridge)
      const before = act.chapters[0] === f.chapter && act.id > 1 ? actOf(f.chapter - 1).teamCap : null
      expect(top).toBeGreaterThanOrEqual(before !== null ? before - 5 : cap - 10)
      expect(top).toBeLessThanOrEqual(cap + 5)
    }
  })
  it('grades the bosses up to Merrow at 10', () => {
    expect(fightById('c26-merrow')?.man?.grade).toBe(10)
    expect(fightsIn(5).map((f) => f.id)).toContain('c5-brannock')
  })
})

describe('bosses', () => {
  it('plays a Pen pet at the act cap', () => {
    expect(teamFor(6, [pen(80)])[0]!.level).toBe(21)
    expect(teamFor(6, [pen(10)])[0]!.level).toBe(10)
    expect(teamFor(16, [pen(80)])).toEqual([])
  })
  it('lands a man-fight strike for its power', () => {
    const bout = newBout([loinPet(['steady-drip'])], [manPet({ name: 'Brannock', legs: 240, grade: 2 }, ['steady-drip'])])
    const { log } = playRound(bout, { moveId: 'steady-drip', clean: 1 }, null)
    const hit = log.find((e) => e.k === 'hit')
    expect(hit && hit.k === 'hit' && hit.damage).toBe(35)
  })
  it('sends standing beasts into the man phase every third round', () => {
    const brannock = fightById('c5-brannock')!
    const phaseOne = newBout(teamFor(5, [pen(5)]), brannock.beasts!.map(beastPet))
    const standing = standingBeasts(phaseOne)
    expect(standing.map((p) => p.name)).toEqual(['Gristle'])
    expect(beastStrikes(BEAST_EVERY - 1, standing, 'b')).toEqual([])
    const strikes = beastStrikes(BEAST_EVERY, standing, 'b', [0.5])
    expect(strikes).toHaveLength(1)
    expect(strikes[0]!.deflected).toBe(0.5)

    const man = newBout([loinPet(['steady-drip'])], [manPet(brannock.man!, ['steady-drip'])])
    const alone = playRound(man, null, null).log.filter((e) => e.k === 'extra')
    const joined = playRound(man, null, null, { extra: beastStrikes(3, standing, 'b') })
    const extra = joined.log.find((e) => e.k === 'extra')
    expect(alone).toEqual([])
    expect(extra && extra.k === 'extra' && extra.damage).toBeGreaterThan(0)
  })
})
