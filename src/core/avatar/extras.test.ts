import { describe, expect, it } from 'vitest'
import { DEFAULT_OUTFIT, resolveLook, type Outfit } from '../wardrobe'
import { drawRidingScene } from './figure'
import { costumeAt } from './extras'

const look = (o: Partial<Outfit> = {}) => resolveLook({ ...DEFAULT_OUTFIT, ...o }, '#1e59cd')
const riding = (o: Partial<Outfit> = {}) => drawRidingScene(look(o), 1200, 0).px.join()

describe("the minutes ladder's extras on the avatar", () => {
  it('rides in the hat, the face and the back pieces, and the bike bits, while out riding', () => {
    const plain = riding()
    for (const o of [{ hat: 'hat.crown' }, { face: 'face.handlebar' }, { back: 'back.sword' }, { bits: 'bits.flag' }]) expect(riding(o), JSON.stringify(o)).not.toBe(plain)
  })

  it('takes the pet along, and leaves trails and auras on the road', () => {
    const plain = riding()
    expect(riding({ pet: 'pet.dragon' })).not.toBe(plain)
    for (const o of [{ trail: 'trail.rainbow' }, { aura: 'aura.ascended' }]) expect(riding(o), JSON.stringify(o)).toBe(plain)
  })

  it('paints only the costumes', () => {
    expect(costumeAt(look().jersey, 0, 35, false)).toBeNull()
    expect(costumeAt(look({ jersey: 'jersey.hoops' }).jersey, 0, 35, false)).toBeNull()
    for (const id of ['jersey.hivis', 'jersey.hawaiian', 'jersey.muscles', 'jersey.tux', 'jersey.knight']) expect(costumeAt(look({ jersey: id }).jersey, 2, 35, true), id).not.toBeNull()
  })
})
