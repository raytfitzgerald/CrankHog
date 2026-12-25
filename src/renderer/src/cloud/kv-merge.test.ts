import { describe, expect, it } from 'vitest'
import { BANKABLE } from '@core/battles/bank'
import { KV_MERGES } from './kv-merge'

const merge = (key: string, local: unknown, remote: unknown) => KV_MERGES[key]!(local, remote)

describe('Hoggeymon progress never goes back between two devices', () => {
  it('keeps every guard either beat', () => {
    expect(merge('battles.guards', ['tr.guard.a'], ['tr.guard.b', 'tr.guard.a'])).toEqual(['tr.guard.a', 'tr.guard.b'])
  })
  it('keeps each quest as far along as either got it', () => {
    const out = merge('battles.quests', { 'quest.quay.lamp': { step: 1, at: 5, got: ['bulb'] } }, { 'quest.quay.lamp': { step: 3, at: 4, got: ['belt'] } }) as Record<string, { step: number; got: string[] }>
    expect(out['quest.quay.lamp']!.step).toBe(3)
    expect(out['quest.quay.lamp']!.got.sort()).toEqual(['belt', 'bulb'])
  })
  it('keeps every badge, at the earlier time', () => {
    const out = merge('battles.gyms', { badges: { 'gym.yard': 10 }, run: null }, { badges: { 'gym.yard': 5, 'gym.quay': 20 }, run: null }) as { badges: Record<string, number> }
    expect(out.badges).toEqual({ 'gym.yard': 5, 'gym.quay': 20 })
  })
  it('keeps every feat and the most cheers', () => {
    const f = merge('battles.feats', { unlocked: { 'pet.a': 3 }, marks: {} }, { unlocked: { 'pet.a': 1, 'pet.b': 2 }, marks: {} }) as { unlocked: Record<string, number> }
    expect(f.unlocked).toEqual({ 'pet.a': 1, 'pet.b': 2 })
    expect(merge('battles.cheers', { n: 4 }, { n: 7 })).toEqual({ n: 7 })
  })
  it('keeps each pet’s moves as far through its learnset as either got', () => {
    const out = merge('battles.moves', { u1: { moves: ['a'], offered: 2 } }, { u1: { moves: ['b'], offered: 4 }, u2: { moves: ['c'], offered: 1 } }) as Record<string, { offered: number }>
    expect(out.u1!.offered).toBe(4)
    expect(out.u2).toBeDefined()
  })
  it('adds the charges of a ride banked only on the other device, once', () => {
    const m = BANKABLE[0]!
    const local = { charges: { [m]: 1 }, rides: { r1: [{ moveId: m, atS: 10, clean: 1 }] } }
    const remote = { charges: { [m]: 1 }, rides: { r2: [{ moveId: m, atS: 10, clean: 1 }] } }
    const once = merge('battles.bank', local, remote) as typeof local
    expect(Object.keys(once.rides)).toEqual(['r1', 'r2'])
    expect(once.charges[m]).toBe(2)
    // the merged copy meeting itself again adds nothing
    expect((merge('battles.bank', once, once) as typeof local).charges).toEqual(once.charges)
  })
})
