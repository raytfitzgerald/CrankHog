// The thirteenth playtest's fixes, held: whoever stands above or below Loin never steps into Pip's column beside him
// (they stay put and take the whole lift), and a reload at the choice to follow the collector says who he is first.
import { describe, expect, it } from 'vitest'
import { apart, NUDGE_UP_DOWN, resumeWith, SCRIPTS, STEP_UP_DOWN } from './index'

describe('the neighbour above or below and Pip', () => {
  it('stays put rather than step toward her, and takes the whole lift', () => {
    // supper: Loin on 18,9 above Mags at 18,10, Pip trailing on 17,9
    const out = apart({ x: 18, y: 9 }, [{ x: 18, y: 10 }], { x: 17, y: 9 })
    expect(out.me).toBe(STEP_UP_DOWN)
    expect(out.spots[0]).toBe(0)
    expect(out.dys[0]).toBe(NUDGE_UP_DOWN)
    // and with Pip on the other side, the same the other way
    const other = apart({ x: 18, y: 9 }, [{ x: 18, y: 10 }], { x: 19, y: 9 })
    expect(other.me).toBe(-STEP_UP_DOWN)
    expect(other.spots[0]).toBe(0)
  })

  it('still steps away when Pip isn\u2019t beside him', () => {
    const out = apart({ x: 18, y: 9 }, [{ x: 18, y: 10 }])
    expect(out.me).toBe(-STEP_UP_DOWN)
    expect(out.spots[0]).toBe(STEP_UP_DOWN)
    expect(out.dys[0]).toBe(NUDGE_UP_DOWN / 2)
  })

  it('above him too (Barnaby under the lantern row, Coyle at dawn)', () => {
    const out = apart({ x: 17, y: 12 }, [{ x: 17, y: 11 }], { x: 16, y: 12 })
    expect(out.spots[0]).toBe(0)
    expect(out.dys[0]).toBe(-NUDGE_UP_DOWN)
  })
})

describe('the follow checkpoint, reloaded', () => {
  it('opens on a line about the collector, then the choice', () => {
    expect(resumeWith('c2.collector.follow', SCRIPTS)).toBe('c2.collector.follow.resumed')
    const s = SCRIPTS['c2.collector.follow.resumed']!
    expect(s[0]).toEqual({ narrate: 'The collector\u2019s going down the lane, slowly.' })
    expect(s.at(-1)).toEqual({ run: 'c2.collector.follow' })
  })

  it('leaves every other saved scene as it was', () => {
    expect(resumeWith('c2.road.done', SCRIPTS)).toBe('c2.road.done')
  })
})
