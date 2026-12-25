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
