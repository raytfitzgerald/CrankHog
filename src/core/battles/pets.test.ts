import { describe, expect, it } from 'vitest'
import { aOrAn, kindWords, plainName } from './pets'
describe('plainName', () => {
  it('drops a leading "The" so the name reads after other words', () => {
    expect(plainName('The goose')).toBe('Goose')
    expect(plainName('The Man with the Hammer')).toBe('Man with the Hammer')
    expect(plainName('Theodore')).toBe('Theodore')
    expect(plainName('Biscuit')).toBe('Biscuit')
    expect(kindWords('pet.goose')).toBe('Goose')
    expect(kindWords('pet.nope')).toBe('Hoggeymon')
  })
})

describe('aOrAn', () => {
  it('goes by how the name is said', () => {
    expect(['Elder dragon', 'Iron Mule'].map(aOrAn)).toEqual(['an', 'an'])
    expect(['UFO', 'Unicorn', 'Drake', '???'].map(aOrAn)).toEqual(['a', 'a', 'a', 'a'])
  })
})
