// The fourteenth playtest's fixes, held: a standing nudge slides in and out rather than jumping, a fight menu never
// reopens on a move that can't be paid for, Barnaby's advice about Bracken is said once, and the end card's pear
// agrees with the scene.
import { describe, expect, it } from 'vitest'
import { menuCursor } from '../fights'
import { actOneSummary, easeNudge, NUDGE_SNAP_DT, NUDGE_SPEED, Nudges, SCRIPTS } from './index'

const FRAME = 1 / 60

describe('easing a nudge', () => {
  it('never moves more than a few pixels a frame, and lands', () => {
    let x = 0, frames = 0
    while (x !== 24 && frames < 100) {
      const next = easeNudge(x, 24, FRAME)
      expect(Math.abs(next - x)).toBeLessThanOrEqual(NUDGE_SPEED * FRAME + 1e-9)
      x = next
      frames++
    }
    expect(x).toBe(24)
    // a hop of a tile in about a sixth of a second, give or take
    expect(frames * FRAME).toBeGreaterThan(0.1)
    expect(frames * FRAME).toBeLessThan(0.3)
  })

  it('snaps after a long frame, and holds still with no time', () => {
    expect(easeNudge(0, 24, NUDGE_SNAP_DT + 0.01)).toBe(24)
    expect(easeNudge(5, 24, 0)).toBe(5)
  })

  it('starts someone new where they should stand, and forgets whoever wasn\u2019t drawn', () => {
    const n = new Nudges<string>()
    expect(n.ease('pip', 24, -6, FRAME)).toEqual({ x: 24, y: -6 })
    n.sweep()
    const moved = n.ease('pip', 0, -6, FRAME)
    expect(moved.x).toBeLessThan(24)
    expect(moved.x).toBeGreaterThan(20)
    n.sweep()
    n.sweep()
    // not drawn last frame: placed straight away
    expect(n.ease('pip', 0, -6, FRAME)).toEqual({ x: 0, y: -6 })
  })
})

describe('the fight menu\u2019s cursor', () => {
  const opts = (...ok: boolean[]) => ok.map((o, i) => ({ label: `m${i}`, ok: o }))
  it('stays on the move it was on when it can be used', () => {
    expect(menuCursor(opts(true, true, true), 'm2')).toBe(2)
  })
  it('after a costly move, goes to the nearest one that can be used', () => {
    expect(menuCursor(opts(true, true, false, true), 'm2')).toBe(1)
    expect(menuCursor(opts(false, false, false, true), 'm1')).toBe(3)
  })
  it('goes to the top when it can\u2019t find the move or anything usable', () => {
    expect(menuCursor(opts(true, true), 'gone')).toBe(0)
    expect(menuCursor(opts(true, true), null)).toBe(0)
    expect(menuCursor(opts(false, false), 'm1')).toBe(0)
  })
})

describe('Barnaby\u2019s advice about Bracken', () => {
  it('is given once, whichever of them you talk to first', () => {
    const bracken = JSON.stringify(SCRIPTS['c3.bracken'])
    const barnaby = JSON.stringify(SCRIPTS['c3.barnaby'])
    // each says it only in its branch for not having heard it yet
    const after = (s: string, flag: string) => s.slice(s.indexOf(`"if":["${flag}"]`), s.indexOf('"else"', s.indexOf(`"if":["${flag}"]`)))
    expect(after(bracken, 'c3.barnaby.advised')).not.toMatch(/out-spin|wear her down/i)
    expect(after(barnaby, 'c3.bracken.heard')).not.toMatch(/out-spin|wear her down/i)
    expect(bracken).toContain('"set":"c3.bracken.heard"')
  })
})

describe('the end card\u2019s pear', () => {
  it('names who saw it in the scene', () => {
    const { lines } = actOneSummary(new Set(['c1.pear.eaten']))
    expect(lines).toContain('Ned\u2019s pear: eaten. Marjoram knew.')
  })
})
