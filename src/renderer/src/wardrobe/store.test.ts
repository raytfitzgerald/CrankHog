import { describe, expect, it } from 'vitest'
import { DEFAULT_OUTFIT, resolveLook } from '@core/wardrobe'
import { dressedLook, WARDROBE_ACCENT } from './store'

const body = resolveLook(DEFAULT_OUTFIT, WARDROBE_ACCENT).body

describe('dressedLook', () => {
  it('dresses an outfit as the rider is seen: the minutes trained, the pet’s hat and treats, a mustache', () => {
    const outfit = { ...DEFAULT_OUTFIT, pet: 'pet.dog', face: 'face.beard' }
    const look = dressedLook(outfit, body, 90_000, { petHat: 'party', petFed: { dog: 12 }, mustache: true })
    expect(look.pet).toMatchObject({ kind: 'dog', hat: 'party', fed: 12 })
    expect(look.mustache).toBe(true)
    // the beard grows with the minutes, as on the real look (a try-on built without them showed it at its smallest)
    expect(look.face.grow).toBeGreaterThan(0)
    expect(look.face).toEqual(resolveLook(outfit, WARDROBE_ACCENT, body, 90_000).face)
  })

  it('leaves out what isn’t there: no pet, no hat or treats; no mustache unless one’s on', () => {
    const look = dressedLook(DEFAULT_OUTFIT, body, 0, { petHat: 'party', petFed: { dog: 12 }, mustache: false })
    expect(look.pet).toEqual({ kind: 'none' })
    expect(look.mustache).toBeUndefined()
    expect(look).toEqual(resolveLook(DEFAULT_OUTFIT, WARDROBE_ACCENT, body, 0))
  })
})
