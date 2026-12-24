import { describe, expect, it } from 'vitest'
import { readRoamRows, roamGuests, roamOpen, stepToward } from './roam'
import { HUB_START } from './town'

const at = new Date().toISOString()
const start = { map: HUB_START.map, x: HUB_START.x, y: HUB_START.y }

describe('everyone out in the town', () => {
  it('reads the rows with care', () => {
    const rows = readRoamRows(
      [
        { user_id: 'a', name: 'Jo', friend: true, x: 3, y: 4, dir: 'left', at },
        { user_id: 'b', name: '', friend: false, x: 1, y: 1, dir: 'sideways', at },
        { user_id: 'c', x: 1.5, y: 1, at },
        { name: 'nobody' },
      ],
      'hub.town',
    )
    expect(rows.map((r) => [r.userId, r.name, r.friend, r.dir])).toEqual([
      ['a', 'Jo', true, 'left'],
      ['b', 'Rider', false, 'down'],
    ])
    expect(rows.every((r) => r.map === 'hub.town')).toBe(true)
  })
  it('draws only riders on floor this build knows, friends by the name you know them by', () => {
    expect(roamOpen(start)).toBe(true)
    expect(roamOpen({ map: 'nowhere', x: 1, y: 1 })).toBe(false)
    const base = { map: start.map, x: start.x, y: start.y, dir: 'down' as const, at: 0 }
    const people = roamGuests(
      [
        { ...base, userId: 'f', name: 'Their name', friend: true },
        { ...base, userId: 's', name: 'Sam', friend: false },
      ],
      start.map,
      (id) => (id === 'f' ? 'Jo' : null),
    )
    expect(people.map((p) => [p.name, p.friend, p.action?.k])).toEqual([
      ['Jo', true, 'friend'],
      ['Sam', false, 'rider'],
    ])
  })
  it('walks the longer way first, and stops when there', () => {
    expect(stepToward({ x: 0, y: 0 }, { x: 3, y: 1 })).toBe('right')
    expect(stepToward({ x: 0, y: 0 }, { x: 1, y: -3 })).toBe('up')
    expect(stepToward({ x: 2, y: 2 }, { x: 2, y: 2 })).toBeNull()
  })
})
