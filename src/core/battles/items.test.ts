import { describe, expect, it } from 'vitest'
import { BANKABLE } from './bank'
import { EMPTY_PEN, grassEncounter, mergePens, tireTeam, isTired, wakePets, readPen } from './catching'
import { enterGym, GYMS, NO_GYMS, readGyms, replayGym, takeGymTurn, type Gyms } from './gyms'
import { baitAfterFind, baitLeft, BAIT_FINDS, GEL_SHARE, gelProblem, mergeBaits } from './items'
import { BAITED_WEIGHT, RARITY_WEIGHT } from './habitats'
import { takePracticeTurn } from './trainers'

const team = [
  { id: 'pet.crab', level: 12 },
  { id: 'pet.dog', level: 12 },
  { id: 'pet.pigeon', level: 12 },
]
const bank: Record<string, number> = Object.fromEntries(BANKABLE.map((id) => [id, 3]))

/** A gym fight played until the rider's pet in the ring has lost some Legs. */
function hurt(): Gyms {
  let gyms = enterGym(NO_GYMS, GYMS[0]!.id, team).gyms
  for (let i = 0; i < 20; i++) {
    const b = replayGym(gyms.run!)!.bout
    const p = b.a.pets[b.a.active]!
    if (p.legs < p.stats.legs && p.legs > 0) return gyms
    gyms = takeGymTurn(gyms, { kind: 'rest' }, bank, 1).gyms
  }
  throw new Error('never hurt')
}

describe('the energy gel', () => {
  it('gives back its share of Legs as the turn, once a fight, and every replay agrees', () => {
    const gyms = hurt()
    const before = replayGym(gyms.run!)!.bout
    const p = before.a.pets[before.a.active]!
    const r = takeGymTurn(gyms, { kind: 'move', moveId: 'ignored' }, bank, 1, true)
    expect(r.problem).toBeNull()
    expect(r.log[0]).toMatchObject({ k: 'heal', side: 'a', share: GEL_SHARE })
    expect((r.log[0] as { amount: number }).amount).toBe(Math.min(p.stats.legs, p.legs + Math.round(p.stats.legs * GEL_SHARE)) - p.legs)
    expect(r.gyms.run!.gels).toEqual([gyms.run!.turns.length])
    expect(r.gyms.run!.turns.at(-1)).toEqual({ kind: 'rest' })
    // the kept run replays to the same fight
    const kept = readGyms(JSON.parse(JSON.stringify(r.gyms)))
    expect(replayGym(kept.run!)!.bout).toEqual(replayGym(r.gyms.run!)!.bout)
    // a second gel in the same fight is refused
    expect(takeGymTurn(r.gyms, { kind: 'rest' }, bank, 1, true).problem).toMatch(/One gel a fight/)
  })

  it('does nothing for a fresh Hoggeymon, so none is spent', () => {
    const gyms = enterGym(NO_GYMS, GYMS[0]!.id, team).gyms
    expect(gelProblem(replayGym(gyms.run!)!.bout, undefined)).toMatch(/fresh/)
  })

  it('is for road guards only among trainers', () => {
    expect(takePracticeTurn({ trainerId: 'tr.kit', team, turns: [] }, { kind: 'rest' }, true).problem).toMatch(/road guards/)
  })
})

describe('the shake and the feed bag', () => {
  it('wake tired pets, and a merge with an older copy keeps them awake', () => {
    const tired = tireTeam({ ...EMPTY_PEN }, ['a', 'b'], 100)
    const woke = wakePets(tired, ['a'], 200)
    expect(isTired(woke, 'a')).toBe(false)
    expect(isTired(woke, 'b')).toBe(true)
    expect(isTired(mergePens(woke, tired), 'a')).toBe(false)
    expect(isTired(mergePens(tired, woke), 'a')).toBe(false)
    // tired again after the shake: tired again
    expect(isTired(mergePens(woke, tireTeam(tired, ['a'], 300)), 'a')).toBe(true)
    expect(readPen(JSON.parse(JSON.stringify(woke)))).toEqual(woke)
  })
})

describe('the scent bait', () => {
  it('lasts its finds, merges at the fewer left, and never makes legendaries likelier', () => {
    let baits = { '1': BAIT_FINDS } as Record<string, number> | undefined
    for (let i = 0; i < BAIT_FINDS; i++) baits = baitAfterFind(baits)
    expect(baitLeft(baits)).toBe(0)
    expect(baitLeft(mergeBaits({ '1': 3 }, { '1': 7, '2': 10 }))).toBe(13)
    expect(BAITED_WEIGHT.l).toBe(RARITY_WEIGHT.l)
    const share = (w: typeof RARITY_WEIGHT) => w.l / Object.values(w).reduce((a, n) => a + n, 0)
    expect(share(BAITED_WEIGHT)).toBeLessThanOrEqual(share(RARITY_WEIGHT))
    expect(BAITED_WEIGHT.r).toBeGreaterThan(RARITY_WEIGHT.r)
  })

  it('turns up rarer finds in the grass', () => {
    const rarity = (baited: boolean) => {
      let rare = 0
      for (let s = 0; s < 400; s++) {
        const e = grassEncounter('hub.town', [], new Set(), 0, s, 'grass', baited)
        if (e && !e.kind.startsWith('pet.pigeon')) rare++
      }
      return rare
    }
    expect(rarity(true)).toBeGreaterThanOrEqual(rarity(false))
  })
})
