import { describe, expect, it } from 'vitest'
import type { Caught } from './catching'
import { mapJoinLevel } from './power'
import { ROAMERS } from './roamers'
import { xpForLevel } from './xp'

const pet = (uid: string, kind: string, level: number): Caught => ({ uid, kind, name: uid, look: 'plain', xp: xpForLevel(level), caughtAt: 0 })

describe('a map find joining the pen', () => {
  const team = [pet('a', 'pigeon', 30), pet('b', 'pigeon', 30), pet('c', 'pigeon', 30)]

  it('joins at half its found level, with nothing added for an easy win', () => {
    for (const r of ROAMERS.slice(0, 40)) {
      for (const found of [4, 7, 12, 20]) expect(mapJoinLevel(r.id, found, team)).toBeLessThanOrEqual(Math.max(1, Math.round(found / 2)))
    }
  })

  it('never joins over the team’s average level', () => {
    const low = [pet('a', 'pigeon', 3), pet('b', 'pigeon', 3), pet('c', 'pigeon', 3)]
    for (const r of ROAMERS.slice(0, 40)) expect(mapJoinLevel(r.id, 40, low)).toBeLessThanOrEqual(3)
  })
})
