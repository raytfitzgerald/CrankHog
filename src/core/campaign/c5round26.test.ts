// Round 26: the iron's line in two, so each half sits over what it says: the leader coming in and taking the iron
// over the first, the press and the scream played before the second (and the scream going on under it), the
// aftermath after it; and the dead rider's bike in the morning says they took him with them.
import { describe, expect, it } from 'vitest'
import { SCRIPTS } from '.'

type Step = { act?: string; narrate?: string; checkpoint?: boolean }

describe('round 26: the iron line in two', () => {
  const steps = (SCRIPTS['c4.night.iron'] ?? []) as Step[]
  const at = (pred: (s: Step) => boolean): number => steps.findIndex(pred)

  it('plays the press before the line that tells it, and the aftermath after', () => {
    const walk = at((s) => s.act === 'iron.walk')
    const grey = at((s) => /^In the grey light/.test(s.narrate ?? ''))
    const press = at((s) => s.act === 'iron')
    const told = at((s) => /^He takes an iron from the forge/.test(s.narrate ?? ''))
    const hold = at((s) => s.act === 'iron.hold')
    const mark = at((s) => /^The Hogfather\u2019s mark/.test(s.narrate ?? ''))
    expect(steps[0]).toEqual({ checkpoint: true })
    expect([walk, grey, press, told, hold, mark]).toEqual([walk, walk + 1, walk + 2, walk + 3, walk + 4, walk + 5])
    // the first half is only the coming in: nothing about the iron yet
    expect(steps[grey]!.narrate).toBe('In the grey light the leader comes back into the barn one last time.')
    expect(steps[told]!.narrate).toMatch(/screams himself hoarse\.$/)
  })

  it('says the riders took their dead and left the bike', () => {
    const line = JSON.stringify(SCRIPTS['c4.riderbike'])
    expect(line).toMatch(/lying in the grass by the fence/)
    expect(line).toMatch(/They took their dead with them and left the bike/)
  })

  it('keeps em dashes out of every changed line', () => {
    for (const id of ['c4.night.iron', 'c4.riderbike']) expect(JSON.stringify(SCRIPTS[id])).not.toMatch(/\u2014/)
  })
})
