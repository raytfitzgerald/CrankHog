import { describe, expect, it } from 'vitest'
import { DEX_MOVES, MOVES, moveById, PUSH_ON } from '../moves'
import { BANKABLE } from '../bank'
import { knownAt, learnset, loadout, coreFor, LIVE_ASK_MAX_S } from '../learnset'
import { askSeconds } from '../moves'
import { LADDER } from './text-ladder'
import { FEAT_PETS } from './text-feats'
import { WILD_PETS } from './text-wild'
import { HOURS_PETS } from './text-hours'
import { GROWN_PETS } from './text-grown'

describe('the move dex', () => {
  it('has every hand-written move, each once', () => {
    // the draft's 2,008: its 16 core moves (here with the power skills and Push on) and 1,992 more; then the wild
    // Hoggeymon's: 342 taught by habitat, and four each for the 166 of them, the five that hours bring and the 165 that
    // can only be grown
    expect(DEX_MOVES.length).toBe(1992 + 342 + 4 * (171 + 165))
    expect(new Set(MOVES.map((m) => m.id)).size).toBe(MOVES.length)
  })
  it('gives every move a type, a kind and sane numbers', () => {
    for (const m of DEX_MOVES) {
      expect(['sprint', 'climb', 'diesel', 'spin']).toContain(m.type)
      expect(m.power).toBeGreaterThanOrEqual(0)
      expect(m.grit).toBeGreaterThanOrEqual(0)
      if (m.kind === 'dud') expect(m.power).toBe(0)
    }
  })
  it('gives each pet its four signatures', () => {
    const pets = new Set([...LADDER, ...FEAT_PETS, ...WILD_PETS, ...HOURS_PETS, ...GROWN_PETS].map((p) => p.id))
    const sig = new Map<string, number>()
    for (const m of DEX_MOVES) if (m.onlyPet) sig.set(m.onlyPet, (sig.get(m.onlyPet) ?? 0) + 1)
    for (const [pet, n] of sig) {
      expect(pets.has(pet)).toBe(true)
      expect(n).toBeLessThanOrEqual(4)
    }
  })
  it('banks only moves with an effort to ride', () => {
    for (const id of BANKABLE) expect(moveById(id)!.ask.length).toBeGreaterThan(0)
  })
})

describe('learnsets', () => {
  it('starts every pet on its core five and teaches more as it grows', () => {
    const core = coreFor('climb')
    expect(knownAt('pet.dragon', 'climb', 1)).toEqual(core)
    expect(knownAt('pet.dragon', 'climb', 100).length).toBeGreaterThan(core.length + 8)
    expect(learnset('pet.dragon', 'climb')).toEqual(learnset('pet.dragon', 'climb'))
  })
  it('takes a pick of moves it knows, else its core five', () => {
    const known = knownAt('pet.pigeon', 'spin', 100)
    const hit = known.find((id) => !coreFor('spin').includes(id) && (moveById(id)?.power ?? 0) > 0 && askSeconds(moveById(id)!) > 0)!
    expect(loadout('pet.pigeon', 'spin', 100, [hit])).toEqual([hit, PUSH_ON])
    // held moves outside today's learnset still count (an older learnset taught them); a made-up one never does
    expect(loadout('pet.pigeon', 'spin', 1, [hit])).toEqual([hit, PUSH_ON])
    expect(loadout('pet.pigeon', 'spin', 100, ['made-up'])).toEqual([...coreFor('spin'), PUSH_ON])
  })
  it('keeps long efforts out of a live bout', () => {
    const long = knownAt('pet.pigeon', 'spin', 100).find((id) => askSeconds(moveById(id)!) > LIVE_ASK_MAX_S && (moveById(id)?.power ?? 0) > 0)
    if (long) expect(loadout('pet.pigeon', 'spin', 100, [long], { live: true })).toEqual([...coreFor('spin'), PUSH_ON])
  })
})
