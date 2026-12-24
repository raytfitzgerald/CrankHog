import { describe, expect, it } from 'vitest'
import { readRoamRows, roamGuests, roamOpen, sharedHere, stepToward } from './roam'
import { HUB, HUB_START } from './town'

const at = new Date().toISOString()
// a spot on the post office's floor: riders are only seen indoors
const post = HUB['hub.post']!
const start = (() => {
  for (let y = 0; y < post.map.rows.length; y++)
    for (let x = 0; x < post.map.rows[0]!.length; x++) if (post.map.legend[post.map.rows[y]![x]!]?.walk) return { map: 'hub.post', x, y }
  throw new Error('no floor')
})()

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
    // out on the roads nobody is seen
    expect(sharedHere(HUB_START.map)).toBe(false)
    expect(roamOpen({ map: HUB_START.map, x: HUB_START.x, y: HUB_START.y })).toBe(false)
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
