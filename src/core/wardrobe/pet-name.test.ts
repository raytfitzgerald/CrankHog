import { describe, expect, it } from 'vitest'
import { PET_NAME_MAX, petNameProblem, tidyPetName } from './pet-name'

describe("a pet's name", () => {
  it('is kept trimmed and single-spaced, and may be cleared', () => {
    expect(tidyPetName('  Sir   Flaps ')).toBe('Sir Flaps')
    expect(petNameProblem('')).toBeNull()
    expect(petNameProblem('Gary')).toBeNull()
  })

  it('is refused when too long or with a word Community does not allow', () => {
    expect(petNameProblem('x'.repeat(PET_NAME_MAX + 1))).toMatch(/characters/)
    expect(petNameProblem('x'.repeat(PET_NAME_MAX))).toBeNull()
    expect(petNameProblem('shit dragon')).toMatch(/word/)
  })
})
