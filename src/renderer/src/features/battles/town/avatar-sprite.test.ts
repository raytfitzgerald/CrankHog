import { describe, expect, it } from 'vitest'
import { DEFAULT_OUTFIT, resolveLook } from '@core/wardrobe'
import { avatarArt, townPose } from './avatar-sprite'

describe('the rider walking the town', () => {
  it('faces the way they walk, back turned going up, a foot up and an arm out mid-step', () => {
    expect(townPose('down', 0)).toMatchObject({ turn: 1, look: 0, step: 0, eyes: 'open', armL: 'down', armR: 'down' })
    expect(townPose('up', 0).turn).toBe(-1)
    expect(townPose('down', 1)).toMatchObject({ step: -1, armR: 'walk' })
    expect(townPose('down', 3)).toMatchObject({ step: 1, armL: 'walk' })
    expect(townPose('down', 5).eyes).toBe('closed')
  })

  it('goes side on walking left and right, mirrored for left; the photo-headed secret rider turns the face-on figure', () => {
    const look = resolveLook(DEFAULT_OUTFIT, '#1e59cd')
    expect(avatarArt(look, 'left', 0).flip).toBe(true)
    expect(avatarArt(look, 'right', 0).flip).toBe(false)
    const photo = resolveLook({ ...DEFAULT_OUTFIT, jersey: 'jersey.clav' }, '#1e59cd')
    expect(avatarArt(photo, 'left', 0).flip).toBe(false)
  })
})
