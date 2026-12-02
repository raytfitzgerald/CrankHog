import { describe, expect, it } from 'vitest'
import { frameDue, framePace } from './frame-pace'

describe('framePace', () => {
  it('rests while nobody can see the window, and slows while another app is in use', () => {
    expect(framePace({ shown: true, hidden: false, focused: true })).toBe('full')
    expect(framePace({ shown: true, hidden: false, focused: false })).toBe('reduced')
    expect(framePace({ shown: false, hidden: false, focused: false })).toBe('paused')
    expect(framePace({ shown: true, hidden: true, focused: true })).toBe('paused')
  })

  it('draws every frame, every other frame, or none', () => {
    const drawn = (pace: Parameters<typeof frameDue>[0]) => {
      let last = -Infinity
      let n = 0
      // a second of frames at 60 Hz
      for (let k = 0; k < 60; k++) {
        const t = (k * 1000) / 60
        if (!frameDue(pace, t, last)) continue
        last = t
        n++
      }
      return n
    }
    expect(drawn('full')).toBe(60)
    expect(drawn('reduced')).toBe(30)
    expect(drawn('paused')).toBe(0)
  })
})
