import { describe, expect, it } from 'vitest'
import { DEFAULT_OUTFIT, resolveLook } from '../wardrobe'
import { avatarCard, cardLook, readAvatar } from './card'

describe('the avatar friends get', () => {
  it('goes up as item and colour ids, and comes back the same', () => {
    const card = avatarCard({ ...DEFAULT_OUTFIT, helmet: 'helmet.propeller', eyewear: 'eyewear.classic' }, { sex: 'female', skin: 'umber', hair: 'auburn' })
    expect(readAvatar(JSON.parse(JSON.stringify(card)))).toEqual(card)
    const look = cardLook(card, '#1e59cd')
    expect(look.helmet.shape).toBe('propeller')
    expect(look.eyewear.shape).toBe('wrap')
    expect(look.body).toEqual({ sex: 'female', skin: '#7d5032', hair: '#8a3b1e' })
  })

  it('wears the default for a newer item it doesn’t know, and drops what isn’t an avatar', () => {
    const card = readAvatar({ v: 1, outfit: { helmet: 'helmet.from-2027', jersey: 42, bike: 'bike.mtb', cape: 'x', hat: 'Not An Id' }, sex: 'robot', skin: 'green', hair: 'auburn' })!
    expect(card).toEqual({ v: 1, outfit: { helmet: 'helmet.from-2027', bike: 'bike.mtb' }, sex: 'male', skin: 'peach', hair: 'auburn' })
    expect(cardLook(card, '#1e59cd').helmet).toEqual(resolveLook({}, '#1e59cd').helmet)
    for (const bad of [null, 'avatar', [1], { v: 0, outfit: {} }, { outfit: {} }]) expect(readAvatar(bad)).toBeNull()
    // a later version's card: what this one knows is read, the rest left
    expect(readAvatar({ v: 2, outfit: { bike: 'bike.mtb' }, sex: 'female', skin: 'tan', hair: 'grey', aura: 'glow' })).toEqual({ v: 1, outfit: { bike: 'bike.mtb' }, sex: 'female', skin: 'tan', hair: 'grey' })
  })

  it("carries the worn pet's name, masked by the word filter both ways, and none without a pet", () => {
    const worn = { ...DEFAULT_OUTFIT, pet: 'pet.dragon' }
    const body = { sex: 'male' as const, skin: 'peach', hair: 'auburn' }
    expect(avatarCard(worn, body, '  Smaug ').petName).toBe('Smaug')
    expect(avatarCard(DEFAULT_OUTFIT, body, 'Smaug').petName).toBeUndefined()
    expect(readAvatar({ ...avatarCard(worn, body), petName: 'shit lord' })?.petName).toMatch(/^\*+ lord$/)
    expect(readAvatar({ ...avatarCard(worn, body), petName: 42 })?.petName).toBeUndefined()
  })

  it('draws the default rider for no avatar at all', () => {
    expect(cardLook(null, '#1e59cd')).toEqual(resolveLook({}, '#1e59cd'))
  })
})
