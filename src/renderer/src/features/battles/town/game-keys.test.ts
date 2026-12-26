import { describe, expect, it } from 'vitest'
import { keyHint } from './game-keys'

describe('key hints', () => {
  it('name Enter and Esc on a computer', () => {
    expect(keyHint('A choose · B back', false)).toBe('Enter choose · Esc back')
    expect(keyHint('↑ ↓ choose · A buy · B back', false)).toBe('↑ ↓ choose · Enter buy · Esc back')
    expect(keyHint('B back to town · the ride keeps going', false)).toBe('Esc back to town · the ride keeps going')
    expect(keyHint('Arrows choose a town · A ride there · B back', false)).toBe('Arrows choose a town · Enter ride there · Esc back')
  })
  it('keep A and B where the pad has those buttons', () => {
    expect(keyHint('A choose · B back', true)).toBe('A choose · B back')
  })
})
