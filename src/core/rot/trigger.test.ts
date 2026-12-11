import { describe, expect, it } from 'vitest'
import { onlyTheWord, rotWord } from './trigger'

describe('rotWord', () => {
  it('turns on for mog as its own word', () => {
    expect(rotWord('mog ', false)).toBe('on')
    expect(rotWord('lol mog that', false)).toBe('on')
    expect(rotWord('MOG!', false)).toBe('on')
    expect(rotWord('you got mog.', false)).toBe('on')
  })

  it('waits on a mog at the end until the typing settles', () => {
    expect(rotWord('mog', false)).toBeNull()
    expect(rotWord('mog', true)).toBe('on')
    expect(rotWord('so mog', true)).toBe('on')
  })

  it('leaves words that only contain mog alone', () => {
    for (const v of ['mogul', 'smog', 'mogging', 'mogadishu', 'amog', 'mog2']) expect(rotWord(v, true)).toBeNull()
  })

  it('turns off for the frat lord or leader, however it is spaced', () => {
    expect(rotWord('asu frat lord', false)).toBe('off')
    expect(rotWord('ASU Frat Leader', false)).toBe('off')
    expect(rotWord('asu-frat-lord', false)).toBe('off')
    expect(rotWord('asufratlord', false)).toBe('off')
    expect(rotWord('mog asu frat lord', true)).toBe('off')
    expect(rotWord('asu frat', true)).toBeNull()
  })

  it('ignores empty fields', () => {
    expect(rotWord('   ', true)).toBeNull()
  })
})

describe('onlyTheWord', () => {
  it('is the bare word or phrase', () => {
    expect(onlyTheWord(' mog ')).toBe(true)
    expect(onlyTheWord('ASU-frat-lord')).toBe(true)
    expect(onlyTheWord('asu frat leader')).toBe(true)
    expect(onlyTheWord('lol mog')).toBe(false)
  })
})
