import { describe, expect, it } from 'vitest'
import { townPose } from './avatar-sprite'

describe('the rider walking the town', () => {
  it('faces the way they walk, back turned going up, a foot up mid-step', () => {
    expect(townPose('down', 0)).toMatchObject({ turn: 1, look: 0, step: 0, eyes: 'open' })
    expect(townPose('up', 0).turn).toBe(-1)
    expect(townPose('left', 1)).toMatchObject({ look: -1, step: -1 })
    expect(townPose('right', 3)).toMatchObject({ look: 1, step: 1 })
    expect(townPose('down', 5).eyes).toBe('closed')
  })
})
