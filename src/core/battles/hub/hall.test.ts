import { describe, expect, it } from 'vitest'
import { tileAt } from '../../campaign/world/map'
import { STEP } from '../../campaign/world/types'
import { guestLook, GUEST_LOOKS, HALL_SPOTS, hallGuests, hallSpotsOpen, readHallRows } from './hall'
import { HUB } from './town'

describe('the live hall', () => {
  it('reads who is here, and leaves out what it can’t read', () => {
    expect(readHallRows([{ user_id: 'u1', at: '2026-12-22T18:00:00Z' }, { user_id: 2 }, { user_id: 'u3', at: 'soon' }, null])).toEqual([{ userId: 'u1', at: Date.parse('2026-12-22T18:00:00Z') }])
    expect(readHallRows('nope')).toEqual([])
  })
  it('stands friends on open floor and never in the way from the door to the desk', () => {
    expect(hallSpotsOpen()).toBe(true)
    const hall = HUB['hub.hall']!
    const clerk = hall.people[0]!
    const taken = new Set(HALL_SPOTS.map(([x, y]) => `${x},${y}`))
    const seen = new Set<string>()
    const q: [number, number][] = [[8, 9]] // where the town's door lands
    for (const d of hall.doors) seen.add(`${d.x},${d.y}`)
    while (q.length) {
      const [x, y] = q.shift()!
      for (const [dx, dy] of Object.values(STEP)) {
        const k = `${x + dx},${y + dy}`
        if (seen.has(k) || taken.has(k) || !tileAt(hall.map, x + dx, y + dy)?.walk) continue
        seen.add(k)
        q.push([x + dx, y + dy])
      }
    }
    // the clerk is talked to across the desk: two below them
    expect(seen.has(`${clerk.x},${clerk.y + 2}`)).toBe(true)
  })
  it('keeps each friend in the same spot and look while the same friends are here', () => {
    const names = (id: string) => id.toUpperCase()
    const a = hallGuests([{ userId: 'b', at: 1 }, { userId: 'a', at: 2 }], names)
    const b = hallGuests([{ userId: 'a', at: 5 }, { userId: 'b', at: 9 }], names)
    expect(a).toEqual(b)
    expect(a[0]).toMatchObject({ id: 'friend:a', name: 'A', action: { k: 'friend', userId: 'a' } })
    expect(guestLook('a')).toBe(guestLook('a'))
    expect(Number(guestLook('someone').split('.')[1])).toBeLessThan(GUEST_LOOKS)
    expect(hallGuests(Array.from({ length: 20 }, (_, i) => ({ userId: `u${i}`, at: i })), names)).toHaveLength(HALL_SPOTS.length)
  })
})
