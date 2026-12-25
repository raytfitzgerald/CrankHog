import { describe, expect, it } from 'vitest'
import { dexCard, heightWords, weightWords } from './dex-card'
import { EVERY_KIND } from './pets'

describe('dexCard', () => {
  it('gives every kind a card with a size and a way to meet it', () => {
    for (const k of EVERY_KIND) {
      const c = dexCard(k.id)
      expect(c, k.id).not.toBeNull()
      expect(c!.heightM, k.id).toBeGreaterThan(0)
      expect(c!.weightKg, k.id).toBeGreaterThanOrEqual(0)
      expect(c!.found.length, k.id).toBeGreaterThan(10)
      expect(c!.found, k.id).not.toContain('?')
    }
  })
  it('is the same every time', () => {
    expect(dexCard('pet.goose')).toEqual(dexCard('pet.goose'))
    expect(dexCard('pet.goose')!.weightKg).toBe(5)
  })
  it('words sizes plainly', () => {
    expect(heightWords(0.33)).toBe('33 cm')
    expect(heightWords(1.44)).toBe('1.4 m')
    expect(weightWords(0)).toBe('Weighs nothing')
    expect(weightWords(0.35)).toBe('350 g')
    expect(weightWords(1800)).toBe('1,800 kg')
  })
})

describe('the card picture', () => {
  it('puts a swimmer or one in a puddle in water, never changing where it lives', () => {
    const eel = dexCard('pet.ristrettoeel')!
    expect(eel.scene).toBe('water')
    expect(eel.habitat).toBe('grass')
    expect(dexCard('pet.crab')!.scene).toBe(dexCard('pet.crab')!.habitat)
  })
})
