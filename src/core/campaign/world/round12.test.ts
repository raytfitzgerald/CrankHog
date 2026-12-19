// The twelfth playtest's fixes, held: Loin steps aside away from Pip (or she hops off with him), never lifted onto
// someone lying down, the last kilometre after a lost trial with Bracken in it, a hit that goes through a guard said
// as such, and the choice after the collector a checkpoint of its own.
import { describe, expect, it } from 'vitest'
import type { BoutEvent } from '../../battles'
import { throughGuard } from '../story'
import { apart, holds, isCheckpoint, NUDGE_UP_DOWN, SCRIPTS, STEP_UP_DOWN } from './index'

describe('Loin and Pip stepping aside', () => {
  it('steps away from Pip when both sides are free', () => {
    // under Coyle at dawn: Coyle above, Pip a tile to his left
    const coyle = [{ x: 17, y: 11 }]
    expect(apart({ x: 17, y: 12 }, coyle).me).toBe(-STEP_UP_DOWN)
    const out = apart({ x: 17, y: 12 }, coyle, { x: 16, y: 12 })
    expect(out.me).toBe(STEP_UP_DOWN)
    expect(out.pip).toBe(0)
    // and the other way round
    expect(apart({ x: 17, y: 12 }, coyle, { x: 18, y: 12 }).me).toBe(-STEP_UP_DOWN)
  })

  it('stepping toward her only way out, she hops off with him, or he stays put', () => {
    // a lantern above, and someone a tile right of him: only left is free, where Pip is
    const spots = [{ x: 6, y: 10, fixed: true }, { x: 7, y: 11, fixed: true }]
    const out = apart({ x: 6, y: 11 }, spots, { x: 5, y: 11 })
    expect(out.me).toBe(-STEP_UP_DOWN)
    expect(out.pip).toBe(-STEP_UP_DOWN)
    // and nowhere past her for her to go: he doesn't step onto her
    const boxed = apart({ x: 6, y: 11 }, [...spots, { x: 4, y: 11, fixed: true }], { x: 5, y: 11 })
    expect(boxed.me).toBe(0)
    expect(boxed.pip).toBe(0)
  })

  it('a side step for someone beside him never goes onto her either', () => {
    // someone right of him: he'd step left 7, onto Pip at his left; she hops left with him
    const out = apart({ x: 21, y: 4 }, [{ x: 22, y: 4 }], { x: 20, y: 4 })
    expect(out.me).toBeLessThan(0)
    expect(out.pip).toBe(out.me)
  })

  it('is never lifted onto someone lying down above him', () => {
    // the supper: Bracken lying at 7,10, Loin at 7,11, the lantern at 7,12 below him
    const out = apart({ x: 7, y: 11 }, [{ x: 7, y: 10, low: true }, { x: 7, y: 12, fixed: true }, { x: 6, y: 11 }, { x: 8, y: 11 }])
    expect(out.meDy).toBeGreaterThanOrEqual(-NUDGE_UP_DOWN / 2)
    // with nobody lying there he takes the whole lift
    expect(apart({ x: 7, y: 11 }, [{ x: 7, y: 12, fixed: true }, { x: 6, y: 11 }, { x: 8, y: 11 }]).meDy).toBe(-NUDGE_UP_DOWN * 2)
  })
})

describe('the last kilometre', () => {
  const said = (flags: string[]) => {
    const s = SCRIPTS['c3.lastkm']!
    const branch = s.find((b) => 'if' in b)!
    if (!('if' in branch)) throw new Error('no branch')
    return JSON.stringify(holds(new Set(flags), branch.if) ? branch.then : branch.else)
  }
  it('says Bracken is at his wheel after a lost trial, and alone after a won one', () => {
    expect(said(['c3-fair.p1.lost'])).toContain('Bracken at his wheel')
    expect(said(['c3-fair.p1.lost'])).not.toContain('alone')
    expect(said(['c3-fair.p1.won', 'c3-fair.down.0'])).toContain('alone')
  })
})

describe('a hit through a guard', () => {
  it('is picked out when the move ignores guards and the other side guarded', () => {
    const log: BoutEvent[] = [
      { k: 'move', side: 'a', pet: 'loin', move: 'tempo-wall', clean: 1 },
      { k: 'move', side: 'b', pet: 'man', move: 'long-pull', clean: 1 },
      { k: 'hit', side: 'b', target: 'loin', damage: 75, eff: 1, blocked: false },
    ]
    expect([...throughGuard(log)]).toEqual([2])
    // without a guard up, nothing to say
    expect(throughGuard([log[1]!, log[2]!]).size).toBe(0)
  })
})

describe('after the collector', () => {
  it('the choice to follow him is a checkpoint of its own, after the flag', () => {
    const s = SCRIPTS['c2.collector.follow']!
    expect(isCheckpoint(s)).toBe(true)
    expect(s.some((b) => 'choice' in b)).toBe(true)
    const done = SCRIPTS['c2.lane.done']!
    const i = done.findIndex((b) => 'set' in b && b.set === 'c2.collector')
    expect(done[i + 1]).toEqual({ run: 'c2.collector.follow' })
  })
})
