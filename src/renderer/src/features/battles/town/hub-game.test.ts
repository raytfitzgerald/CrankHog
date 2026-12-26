import { describe, expect, it } from 'vitest'
import { stopsWalker } from './hub-game'

// Players' bug (25 Dec 2026): another rider standing in a doorway shut a rider in. Riders walk through each other.
describe('who stops a walker in the town', () => {
  it('lets riders walk through each other, and keeps the town’s own people solid', () => {
    expect(stopsWalker(true, 'friend:sam')).toBe(false)
    expect(stopsWalker(true, 'folk:12')).toBe(true)
    expect(stopsWalker(true, 'pet:u1')).toBe(true)
    expect(stopsWalker(false, 'friend:sam')).toBe(true)
  })
})

describe('names over heads', () => {
  it('stacks a name over one already there, and below it near the top', async () => {
    const { clearOf } = await import('./hub-game')
    const a = { x: 10, y: 40, w: 50, h: 15 }
    expect(clearOf(a, [], 200)).toEqual(a)
    expect(clearOf(a, [a], 200).y).toBe(24)
    const top = { x: 10, y: 2, w: 50, h: 15 }
    expect(clearOf(top, [top], 200).y).toBe(18)
  })
})
