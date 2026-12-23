import { describe, expect, it } from 'vitest'
import { arenaPetArt, lockerKind } from './arena-pet'
import { PET_KINDS } from './pets'

describe('arena pets', () => {
  it('draws every battle pet with the Locker drawing', () => {
    for (const k of PET_KINDS) {
      const a = arenaPetArt(k.id)
      expect(a, k.id).not.toBeNull()
      expect(a!.art.w).toBeGreaterThan(4)
      expect(a!.art.h).toBeGreaterThan(4)
    }
  })
  it('knows nothing it doesn’t draw', () => {
    expect(lockerKind('pet.unicorn')).toBeNull()
    expect(arenaPetArt('pet.unicorn')).toBeNull()
  })
})
