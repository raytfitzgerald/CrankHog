import { describe, expect, it } from 'vitest'
import { lastRidden } from './last-ridden'

const journey = (courseId: string, ...at: number[]) => ({ courseId, rides: at.map((t) => ({ rideId: `r${t}`, at: t, fromM: 0, toM: 1000 })) })

describe('the nature route ridden last', () => {
  it('is the one with the newest ride, whatever order the journeys come in', () => {
    expect(lastRidden(['a', 'b'], [journey('a', 5, 30), journey('b', 20)])).toBe('a')
    expect(lastRidden(['a', 'b'], [journey('b', 40, 2), journey('a', 5, 30)])).toBe('b')
  })

  it('leaves out other roads, and a journey with no ride in it', () => {
    expect(lastRidden(['a', 'b'], [journey('alps', 90), journey('a'), journey('b', 1)])).toBe('b')
  })

  it('is none before the first ride', () => {
    expect(lastRidden(['a'], [])).toBeNull()
    expect(lastRidden(['a'], [journey('a')])).toBeNull()
  })
})
