import { describe, expect, it } from 'vitest'
import { BANKABLE, bankRide, bankSavedRide, charges, EMPTY_BANK_RECORD, KEPT_RIDES, readBankRecord, effortsIn, MAX_CHARGES, samplesOf, spend } from './bank'
import { canUse, drainFloor, newBout, petForBout, playRound, strikeDamage, swapIn, type PetDef } from './bout'
import { battleFtp, cleanFromInBand, judgeAsk, type Sample } from './clean'
import { askSeconds, CORE_MOVES, moveById, MOVES } from './moves'
import { ratingSwing } from './rating'
import { EVERY_KIND, petKind } from './pets'
import { powerAt } from './power'
import { LEVEL_ONE_MOST, levelOneShare, statAt, statsAt, statTotal, straightStatsAt } from './stats'
import { effectiveness } from './types'
import { levelForXp, xpForLevel } from './xp'

const pet = (id: string, type: PetDef['type'], over: Partial<PetDef> = {}): PetDef => ({
  id,
  name: id,
  type,
  base: { legs: 110, punch: 110, guard: 110, snap: 110 },
  unlockMin: 10_000,
  level: 30,
  moves: ['snap', 'root', 'draft', 'steady-drip'],
  ...over,
})
const flat = (w: number | null, s: number, rpm: number | null = 90): Sample[] => Array.from({ length: s }, () => ({ watts: w, rpm }))

describe('types', () => {
  it('runs the cycle Sprint > Diesel > Climb > Spin > Sprint', () => {
    expect(effectiveness('sprint', 'diesel')).toBe(1.5)
    expect(effectiveness('diesel', 'sprint')).toBe(0.67)
    expect(effectiveness('spin', 'sprint')).toBe(1.5)
    expect(effectiveness('sprint', 'climb')).toBe(1)
  })
})

describe('stats', () => {
  it('starts a pet at a share that grows with its unlock minutes, and doubles base at 100', () => {
    expect(levelOneShare(0)).toBeCloseTo(0.07)
    expect(levelOneShare(150_000)).toBeCloseTo(0.67)
    expect(statAt(100, 100, 0)).toBe(200)
    expect(statAt(100, 1, 150_000)).toBe(134)
    expect(statAt(100, 1, 500)).toBeLessThan(statAt(100, 1, 60_000))
  })
  it('clamps levels', () => {
    expect(statsAt({ legs: 100, punch: 100, guard: 100, snap: 100 }, 400, 0).legs).toBe(200)
    expect(statAt(100, -3, 0)).toBe(statAt(100, 1, 0))
  })
  it('makes level count: a strong kind starts about level with the rest and grows into its higher top (25 Dec 2026)', () => {
    const at = (id: string, L: number) => powerAt(id, L)
    // the Pigeon grows as it always did
    expect(at('pet.pigeon', 1)).toBe(76)
    // nothing starts past LEVEL_ONE_MOST, and every kind ends at twice its base
    for (const k of EVERY_KIND) {
      expect(at(k.id, 1)).toBeLessThanOrEqual(LEVEL_ONE_MOST + 2)
      expect(Math.abs(at(k.id, 100) - 2 * statTotal(k.base))).toBeLessThanOrEqual(2)
    }
    // the rarer is stronger at the same level, but not twenty levels up (until the top levels, where it pulls away)
    const legend = EVERY_KIND.filter((k) => statTotal(k.base) >= 520)
    const common = petKind('pet.crab')!
    for (const k of legend)
      for (const L of [10, 30, 50]) {
        expect(at(k.id, L)).toBeGreaterThanOrEqual(at(common.id, L))
        expect(at(k.id, L)).toBeLessThan(at(common.id, L + 20))
      }
    // the campaign's own creatures grow as before
    expect(straightStatsAt({ legs: 120, punch: 120, guard: 120, snap: 120 }, 12, 0).legs).toBe(statAt(120, 12, 0))
  })

})

describe('xp', () => {
  it('needs about 650 hours for level 100, and 10 hours a week makes about level 63 in six months', () => {
    expect(xpForLevel(1)).toBe(0)
    expect(xpForLevel(100) / 60).toBeGreaterThan(645)
    expect(xpForLevel(100) / 60).toBeLessThan(660)
    expect(levelForXp(26 * 600)).toBe(63)
  })
  it('round-trips levels', () => {
    for (const L of [1, 2, 10, 33, 50, 99, 100]) expect(levelForXp(xpForLevel(L))).toBe(L)
    expect(levelForXp(xpForLevel(10) - 1)).toBe(9)
  })
})

describe('clean', () => {
  const root = moveById('root')!
  it('lands at full strength once held, ERG or not, and only riding short weakens it', () => {
    expect(cleanFromInBand(1)).toBe(1)
    expect(cleanFromInBand(0.8)).toBe(1)
    expect(cleanFromInBand(0.4)).toBeLessThan(1)
    expect(cleanFromInBand(0)).toBe(0.5)
    expect(judgeAsk(root, flat(275, 40, 70), 250).clean).toBe(1)
    expect(judgeAsk(root, flat(275, 40, 70).map((x) => ({ ...x, erg: true })), 250).clean).toBe(1)
    expect(judgeAsk(root, flat(150, 40, 70), 250).clean).toBe(0.5)
  })
  it('counts watts over the band as held, but well over is Overcooked', () => {
    const over = judgeAsk(root, flat(400, 40, 70), 250)
    expect(over.clean).toBe(1)
    expect(over.overcooked).toBe(true)
  })
  it('judges cadence where the ask sets one', () => {
    expect(judgeAsk(root, flat(275, 40, 95), 250).clean).toBe(0.5)
  })
  it('treats missing as missing, not zero', () => {
    const half = [...flat(275, 30, 70), ...flat(null, 10)]
    expect(judgeAsk(root, half, 250).clean).toBe(1)
    expect(judgeAsk(root, [...flat(275, 10, 70), ...flat(null, 30)], 250).judged).toBe(false)
  })
  it('takes the highest FTP it has', () => {
    expect(battleFtp(250, null, 262.4, undefined)).toBe(262)
    expect(battleFtp(null, 0)).toBeNull()
  })
})

describe('bank', () => {
  it('banks each effort a ride rode, up to three a move', () => {
    const snap = moveById('snap')!
    const ride = [...flat(150, 60), ...flat(400, 8), ...flat(150, 60), ...flat(400, 8), ...flat(150, 60)]
    expect(effortsIn(snap, ride, 250).map((e) => e.atS)).toEqual([60, 128])
    const { bank, banked } = bankRide({ snap: 2 }, ride, 250, ['snap', 'root'])
    expect(charges(bank, 'snap')).toBe(MAX_CHARGES)
    expect(banked).toHaveLength(1)
    expect(charges(bank, 'root')).toBe(0)
  })
  it('reads a recorded ride, ERG and all', () => {
    const recs = [
      { power: 300, cadence: 90, targetW: 300 },
      { power: null, cadence: null, targetW: null },
    ]
    expect(samplesOf(recs)).toEqual([
      { watts: 300, rpm: 90, erg: true },
      { watts: null, rpm: null, erg: false },
    ])
    expect(BANKABLE).not.toContain('push-on')
  })
  it('banks a saved ride once, notes it, and keeps the last rides', () => {
    const ride = [...flat(150, 60), ...flat(400, 8), ...flat(150, 60)]
    const first = bankSavedRide(EMPTY_BANK_RECORD, 'r1', ride, 250, 1000)
    expect(first.banked?.some((b) => b.moveId === 'snap')).toBe(true)
    expect(charges(first.record.charges, 'snap')).toBe(1)
    const again = bankSavedRide(first.record, 'r1', ride, 250, 2000)
    expect(again.banked).toBeNull()
    expect(again.record).toBe(first.record)
    let rec = first.record
    for (let i = 0; i < KEPT_RIDES + 5; i++) rec = bankSavedRide(rec, `easy${i}`, flat(150, 120), 250, 3000 + i).record
    expect(Object.keys(rec.rides)).toHaveLength(KEPT_RIDES)
    expect(rec.rides['r1']).toBeUndefined()
    expect(charges(rec.charges, 'snap')).toBe(1)
  })
  it('reads a kept bank back, leaving out what it cannot read', () => {
    expect(readBankRecord(null)).toEqual(EMPTY_BANK_RECORD)
    const r = readBankRecord({ charges: { snap: 9, nope: 2, root: 'x' }, rides: { a: [{ moveId: 'snap', atS: 1, clean: 0.9 }, { bad: 1 }], b: 'x' } })
    // a bank from before the log: its charges carried over as the base, from time 0
    expect(r).toEqual({ charges: { snap: MAX_CHARGES }, base: { snap: MAX_CHARGES }, baseAt: 0, log: [], rides: { a: [{ moveId: 'snap', atS: 1, clean: 0.9 }] }, ridesAt: { a: 0 } })
  })
  it('spends one at a time', () => {
    expect(spend({ snap: 1 }, 'snap')).toEqual({ snap: 0 })
    expect(spend({ snap: 0 }, 'snap')).toBeNull()
  })
  it('never charges for Push on, which every pet knows', () => {
    expect(spend({}, 'push-on')).toEqual({})
    expect(petForBout(pet('a', 'spin')).moves).toContain('push-on')
  })
  it('every move has an ask', () => {
    for (const m of CORE_MOVES) expect(askSeconds(m)).toBeGreaterThan(0)
    for (const m of MOVES) if (!m.ask.length) expect(m.kind === 'dud' || !!moveById(m.id)?.rideOnly).toBe(true)
  })
})

describe('bout', () => {
  const team = (t: PetDef['type']) => [petForBout(pet('x1', t)), petForBout(pet('x2', t)), petForBout(pet('x3', t))]
  it('lets type and Clean move damage', () => {
    const base = strikeDamage(60, 100, 100, 1, 1)
    expect(strikeDamage(60, 100, 100, 1.5, 1)).toBeGreaterThan(base)
    expect(strikeDamage(60, 100, 100, 1, 0.5)).toBeLessThan(base)
  })
  it('plays rounds until a side runs out of pets', () => {
    let bout = newBout(team('sprint'), team('diesel'))
    let rounds = 0
    while (!bout.winner && rounds < 200) {
      const a = canUse(bout.a, 'snap') ? { moveId: 'snap', clean: 1.1 } : null
      const b = canUse(bout.b, 'steady-drip') ? { moveId: 'steady-drip', clean: 0.9 } : null
      bout = playRound(bout, a, b).bout
      rounds++
    }
    expect(bout.winner).toBe('a')
    expect(rounds).toBeGreaterThan(5)
  })
  it('rests a side without the Grit', () => {
    const bout = newBout(team('sprint'), team('sprint'))
    const r = playRound(bout, { moveId: 'jump', clean: 1 }, null)
    expect(r.log.some((e) => e.k === 'rest' && e.why === 'unknown')).toBe(true)
  })
  it('halves a strike into a guard', () => {
    const bout = newBout(team('climb'), team('climb'))
    const hit = playRound(bout, { moveId: 'root', clean: 1 }, null).log.find((e) => e.k === 'hit')
    const guarded = playRound(bout, { moveId: 'root', clean: 1 }, { moveId: 'draft', clean: 1 }).log.find((e) => e.k === 'hit')
    expect(hit && guarded && hit.k === 'hit' && guarded.k === 'hit' && guarded.damage).toBe(hit && hit.k === 'hit' && Math.round(hit.damage / 2))
  })
  it('takes extra strikes for the campaign, less what was deflected', () => {
    const bout = newBout(team('climb'), team('climb'))
    const full = playRound(bout, null, null, { extra: [{ side: 'b', name: 'Hound', type: 'sprint', power: 60, punch: 100 }] })
    const half = playRound(bout, null, null, { extra: [{ side: 'b', name: 'Hound', type: 'sprint', power: 60, punch: 100, deflected: 0.5 }] })
    const dmg = (l: typeof full.log) => l.find((e) => e.k === 'extra')
    expect(dmg(full.log)).toMatchObject({ k: 'extra', name: 'Hound', side: 'b' })
    const f = dmg(full.log),
      h = dmg(half.log)
    expect(f && h && f.k === 'extra' && h.k === 'extra' && h.damage).toBe(f && f.k === 'extra' && Math.round(f.damage / 2))
  })
  it('plays capped levels for ranked and campaign caps', () => {
    expect(petForBout(pet('a', 'spin', { level: 80 }), { levelCap: 50 }).level).toBe(50)
    expect(petForBout(pet('a', 'spin', { level: 20 }), { levelCap: 50 }).level).toBe(20)
  })
  it('drains 2 % a second under the floor and brings the next pet in', () => {
    const bout = newBout(team('spin'), team('spin'))
    const r = drainFloor(bout, 'a', 50)
    expect(r.bout.a.active).toBe(1)
    expect(r.log.map((e) => e.k)).toEqual(['bonk', 'in'])
  })
  it('swaps only to a pet with Legs', () => {
    const bout = newBout(team('spin'), team('spin'))
    expect(swapIn(bout, 'a', 2).a.active).toBe(2)
    expect(swapIn(bout, 'a', 7)).toBe(bout)
  })
})

describe('rating', () => {
  it('pays an upset more than a favourite', () => {
    expect(ratingSwing(1200, 1400)).toBeGreaterThan(ratingSwing(1400, 1200))
  })
})
