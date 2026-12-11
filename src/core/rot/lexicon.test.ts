import { describe, expect, it } from 'vitest'
import { ROT_LABEL_COUNT, rotLabel, rotPlaceholder } from './lexicon'

describe('rotLabel', () => {
  it('rewrites whole labels and keeps their spaces', () => {
    expect(rotLabel('Calendar')).toBe('Lore schedule')
    expect(rotLabel('  Calendar ')).toBe('  Lore schedule ')
    expect(rotLabel('calendar')).toBe('Lore schedule')
  })

  it('never touches text that is more than a label', () => {
    expect(rotLabel('Calendar for next week')).toBeNull()
    expect(rotLabel('250')).toBeNull()
    expect(rotLabel('')).toBeNull()
  })

  it('splits paired labels', () => {
    expect(rotLabel('Pause')).toBe('Crash out')
    expect(rotLabel('Resume')).toBe("We're so back")
  })

  it('has every word of the plan and then some', () => {
    expect(ROT_LABEL_COUNT).toBeGreaterThanOrEqual(219)
  })
})

describe('rotPlaceholder', () => {
  it('always yaps', () => {
    expect(rotPlaceholder('Search workouts')).toBeTruthy()
    expect(rotPlaceholder('Search')).toBe('Search (fr)')
    expect(rotPlaceholder('')).toBeNull()
  })
})
