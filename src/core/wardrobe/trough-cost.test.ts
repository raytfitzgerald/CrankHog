import { describe, expect, it } from 'vitest'
import { CATALOG } from './catalog'
import { minutesShown, troughCost } from './trough-cost'

describe('what an item costs in the Trough', () => {
  it('counts minutes of riding the same as Hogbucks', () => {
    expect(troughCost({ kind: 'minutes', min: 1_000 })).toBe(1_000)
    expect(troughCost({ kind: 'bought', price: 1_000 })).toBe(1_000)
    expect(troughCost({ kind: 'hours', hours: 100 })).toBe(6_000)
    expect(troughCost({ kind: 'free' })).toBe(0)
  })

  it('works out what isn’t counted in time from an easy ride', () => {
    expect(troughCost({ kind: 'rides', count: 10 })).toBe(600)
    expect(troughCost({ kind: 'distance', km: 300 })).toBe(600)
    expect(troughCost({ kind: 'climb', m: 600 })).toBe(60)
    expect(troughCost({ kind: 'solo', id: 'workout-2h' })).toBe(120)
  })

  it('has a cost for every item a rider can see, and never one for a secret', () => {
    for (const i of CATALOG) {
      const c = troughCost(i.unlock)
      if (i.unlock.kind === 'secret') expect(c, i.id).toBe(Infinity)
      else expect(Number.isFinite(c) && c >= 0, i.id).toBe(true)
    }
  })

  it('shows minutes only where time is the whole rule', () => {
    expect(minutesShown({ kind: 'minutes', min: 240 })).toBe(240)
    expect(minutesShown({ kind: 'hours', hours: 2 })).toBe(120)
    expect(minutesShown({ kind: 'rides', count: 3 })).toBeNull()
  })
})
