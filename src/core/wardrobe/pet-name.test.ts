import { describe, expect, it } from 'vitest'
import { PET_NAME_MAX, petCalled, petNameProblem, petNoun, tidyPetName } from './pet-name'

describe("a pet's name", () => {
  it('is kept trimmed and single-spaced, and may be cleared', () => {
    expect(tidyPetName('  Sir   Flaps ')).toBe('Sir Flaps')
    expect(petNameProblem('')).toBeNull()
    expect(petNameProblem('Gary')).toBeNull()
  })

  it('reads right for every pet, and drops invisible characters', () => {
    expect(petCalled('pet.goose', 'Gus')).toBe('Gus the goose')
    expect(petCalled('pet.ufo', 'Zorp')).toBe('Zorp the UFO')
    expect(petCalled('pet.ducks', 'Gus')).toBe('Gus and the ducklings')
    expect(petCalled('pet.geese', 'Gus')).toBe('Gus and the gang')
    expect(petNoun('pet.geese')).toBe('lead goose')
    expect(tidyPetName('Sm\u200Baug\u202E')).toBe('Smaug')
  })

  it('is refused when too long or with a word Community does not allow', () => {
    expect(petNameProblem('x'.repeat(PET_NAME_MAX + 1))).toMatch(/characters/)
    expect(petNameProblem('x'.repeat(PET_NAME_MAX))).toBeNull()
    expect(petNameProblem('shit dragon')).toMatch(/word/)
  })
})
