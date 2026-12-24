import { describe, expect, it } from 'vitest'
import { AREAS } from '../areas'
import { evolutionOf, evolvedMemory, lineOf } from '../evolve'
import { HABITATS, livingAt, MAP_HABITATS, RARITY_WEIGHT, type Rarity } from '../habitats'
import { answerLearn, freshMemory, knownAt, learnset, LIVE_ASK_MAX_S, loadout, mayHold, roleOf, waitingMoves } from '../learnset'
import { askSeconds, DEX_MOVES, moveById, PUSH_ON, type Effect } from '../moves'
import { EVERY_KIND, HOURS_KINDS, petKind, WILD_KINDS } from '../pets'
import { ROAMERS } from '../roamers'
import { HOURS_PETS } from './text-hours'
import { WILD_PETS } from './text-wild'

const wildIds = new Set([...WILD_PETS, ...HOURS_PETS].map((p) => p.id))
const NEW_MOVES = DEX_MOVES.filter((m) => m.habitat || (m.onlyPet && wildIds.has(m.onlyPet)))
const total = (id: string): number => {
  const b = petKind(id)!.base
  return b.legs + b.punch + b.guard + b.snap
}

describe('the wild Hoggeymon', () => {
  it('are a hundred and fifty-six, each its own', () => {
    expect(WILD_PETS).toHaveLength(156)
    expect(new Set(EVERY_KIND.map((k) => k.id)).size).toBe(EVERY_KIND.length)
    expect(new Set(EVERY_KIND.map((k) => k.name.toLowerCase())).size).toBe(EVERY_KIND.length)
    for (const p of WILD_PETS) {
      expect(p.levels[0], p.id).toBeLessThan(p.levels[1])
      expect(p.blurb.length, p.id).toBeGreaterThan(10)
      expect(`${p.name}${p.blurb}`).not.toMatch(/[—!]/)
    }
  })

  it('live in every habitat, plain ones and impressive ones, with something wild in every place in the world', () => {
    for (const h of HABITATS) {
      const here = new Set(WILD_PETS.filter((p) => p.habitat === h).map((p) => p.rarity))
      for (const r of ['c', 'u', 'r', 'e', 'l'] as Rarity[]) if (!(h === 'mud' && r === 'e')) expect(here, `${h} ${r}`).toContain(r)
    }
    for (const a of AREAS)
      for (const h of MAP_HABITATS[a.map]!) expect(livingAt(ROAMERS, a, h).filter((x) => wildIds.has(x.r.id)).length, `${a.name} ${h}`).toBeGreaterThanOrEqual(3)
  })

  it('make a find round Pen Town plain nearly every time, and an epic or a legendary one never', () => {
    for (const h of MAP_HABITATS['hub.town']!) {
      const here = livingAt(ROAMERS, AREAS[0]!, h)
      const all = here.reduce((n, x) => n + RARITY_WEIGHT[x.r.rarity], 0)
      const common = here.filter((x) => x.r.rarity === 'c').reduce((n, x) => n + RARITY_WEIGHT[x.r.rarity], 0)
      expect(common / all, h).toBeGreaterThan(0.6)
      expect(here.filter((x) => wildIds.has(x.r.id) && 'el'.includes(x.r.rarity))).toEqual([])
    }
  })

  it('are stronger the rarer they are, and the hours ones by the hours', () => {
    const mean = (r: Rarity) => {
      const at = WILD_PETS.filter((p) => p.rarity === r).map((p) => total(p.id))
      return at.reduce((a, b) => a + b, 0) / at.length
    }
    expect(mean('c')).toBeLessThan(mean('u'))
    expect(mean('u')).toBeLessThan(mean('r'))
    expect(mean('r')).toBeLessThan(mean('e'))
    expect(mean('e')).toBeLessThan(mean('l'))
    expect(WILD_KINDS).toHaveLength(WILD_PETS.length)
    const hours = HOURS_KINDS.map((k) => total(k.id))
    expect([...hours].sort((a, b) => a - b)).toEqual(hours)
    expect(HOURS_PETS.map((p) => p.hours)).toEqual([5, 25, 100, 250, 500])
    for (const p of HOURS_PETS) expect(ROAMERS.some((r) => r.id === p.id)).toBe(false)
  })
})

describe('growing into another', () => {
  const growers = WILD_PETS.filter((p) => p.evolves)

  it('always leads somewhere stronger of its own type and habitat, once', () => {
    expect(growers.length).toBeGreaterThan(50)
    expect(new Set(growers.map((p) => p.evolves!.to)).size).toBe(growers.length)
    for (const p of growers) {
      const to = WILD_PETS.find((q) => q.id === p.evolves!.to)!
      expect(to, p.id).toBeTruthy()
      expect([to.type, to.habitat], p.id).toEqual([p.type, p.habitat])
      expect(total(to.id), p.id).toBeGreaterThan(total(p.id) * 1.05)
      if (to.evolves) expect(to.evolves.at).toBeGreaterThan(p.evolves!.at)
    }
  })

  it('happens at its level, a step at a time', () => {
    expect(evolutionOf('pet.sogsprat', 29)).toBeNull()
    expect(evolutionOf('pet.sogsprat', 30)).toBe('pet.dreadpike')
    expect(evolutionOf('pet.dreadpike', 100)).toBeNull()
    expect(evolutionOf('pet.nettlekin', 100)).toBe('pet.stingbriar')
    expect(evolutionOf('pet.pigeon', 100)).toBeNull()
    expect(lineOf('pet.thornmonarch').map((p) => p.id)).toEqual(['pet.nettlekin', 'pet.stingbriar', 'pet.thornmonarch'])
    expect(lineOf('pet.pigeon').map((p) => p.id)).toEqual(['pet.pigeon'])
  })

  it('keeps the moves in its head, what its pool still has to teach, and starts on its own four', () => {
    for (const p of growers) {
      const to = p.evolves!.to
      const at = p.evolves!.at
      const pool = (id: string) => learnset(id, p.type).filter((l) => !moveById(l.moveId)!.type || !DEX_MOVES.some((m) => m.id === l.moveId && m.onlyPet))
      expect(pool(to), p.id).toEqual(pool(p.id))
      for (const id of knownAt(p.id, p.type, at)) expect(mayHold(to, p.type, id), `${to} ${id}`).toBe(true)
      const own = learnset(to, p.type).filter((l) => DEX_MOVES.some((m) => m.id === l.moveId && m.onlyPet === to))
      expect(own).toHaveLength(4)
      for (const l of own) expect(l.level, to).toBeGreaterThan(at)
      expect(own[0]!.level).toBe(at + 1)
    }
    // one kept from growing until later still gets its first new move
    let mem = freshMemory('diesel')
    for (let i = 0; i < 30 && waitingMoves('pet.sogsprat', 'diesel', 40, mem).length; i++) mem = answerLearn('pet.sogsprat', 'diesel', 40, mem, { letGo: true })
    const grown = evolvedMemory('pet.dreadpike', mem)
    expect(grown.moves).toEqual(mem.moves)
    expect(waitingMoves('pet.dreadpike', 'diesel', 40, grown).map((l) => moveById(l.moveId)!.name)).toContain('Every single laugh')
  })
})

/** What a new move's words say it does, in the one phrase each effect has. */
const SAYS: readonly (readonly [string, readonly Effect[]])[] = [
  ['Goes first.', ['goesFirst']],
  ['Ignores a Guard.', ['ignoresGuard']],
  ['Hits twice.', ['twoHits']],
  ['1 Grit back.', ['gritBack1']],
  ['Foe’s Guard down.', ['foeGuardDown']],
  ['Foe’s Snap down.', ['foeSnapDown']],
  ['Foe’s Punch down.', ['foePunchDown']],
  ['Foe’s next move costs 2 more Grit.', ['foeGritUp2']],
  ['Takes half damage, and 2 Grit back.', ['halfDamage', 'gritBack2']],
  ['Sends back a quarter of the hit.', ['reflectQuarter']],
  ['Guard up.', ['guardUp']],
  ['Blocks half the next hit.', ['blockHalf']],
  ['A quarter of its Legs back.', ['heal25']],
  ['Punch up.', ['punchUp']],
  ['Snap up.', ['snapUp']],
]

describe('the wild ones’ moves', () => {
  it('do in a bout exactly what they say', () => {
    for (const m of NEW_MOVES) {
      const said = SAYS.filter(([w]) => m.does.includes(w)).flatMap(([, e]) => e)
      if (m.power > 0) said.push('hit')
      expect([...m.effects].sort(), `${m.name}: ${m.does}`).toEqual([...said].sort())
      if (m.kind !== 'dud') expect(m.effects.length, m.name).toBeGreaterThan(0)
      expect(`${m.name}${m.does}`, m.name).not.toMatch(/[—!]/)
    }
  })

  it('can all be ridden, on the bike as well as off it', () => {
    for (const m of NEW_MOVES) {
      expect(m.ask.length, `${m.name}: ${m.askWords}`).toBeGreaterThan(0)
      expect(m.needs ?? '', m.name).toBe('')
      expect(askSeconds(m), m.name).toBeLessThanOrEqual(LIVE_ASK_MAX_S)
    }
  })

  it('teach hits, guards, heals, moves that weaken the foe and moves that build up, in every habitat and to everyone', () => {
    const roles = ['hit', 'protect', 'heal', 'weaken', 'boost']
    for (const h of HABITATS) {
      const pool = DEX_MOVES.filter((m) => m.habitat === h)
      for (const r of roles) expect(pool.filter((m) => roleOf(m) === r).length, `${h} ${r}`).toBeGreaterThanOrEqual(3)
      for (const t of ['sprint', 'climb', 'diesel', 'spin']) expect(pool.filter((m) => m.type === t).length, `${h} ${t}`).toBeGreaterThanOrEqual(5)
    }
    for (const p of [...WILD_PETS, ...HOURS_PETS]) {
      const learns = learnset(p.id, p.type).filter((l) => l.level > 1)
      expect(new Set(learns.map((l) => l.moveId)).size, p.id).toBe(15)
      const has = new Set(learns.map((l) => roleOf(moveById(l.moveId)!)))
      for (const r of roles) expect(has, `${p.id} ${r}`).toContain(r)
      if ('habitat' in p) expect(learns.filter((l) => DEX_MOVES.find((m) => m.id === l.moveId)!.habitat === p.habitat).length, p.id).toBe(7)
    }
  })

  it('never reach a Hoggeymon that isn’t wild', () => {
    const wildOnly = new Set(NEW_MOVES.map((m) => m.id))
    for (const k of EVERY_KIND) if (!wildIds.has(k.id)) expect(learnset(k.id, k.type).filter((l) => wildOnly.has(l.moveId))).toEqual([])
  })

  it('go into a bout from its head', () => {
    const pick = knownAt('pet.mudlet', 'diesel', 40)
      .filter((id) => DEX_MOVES.find((m) => m.id === id)?.habitat === 'mud')
      .slice(0, 5)
    expect(pick.length).toBeGreaterThan(2)
    expect(loadout('pet.wallowmaw', 'diesel', 40, pick)).toEqual([...pick, PUSH_ON])
  })
})
