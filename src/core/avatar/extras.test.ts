import { describe, expect, it } from 'vitest'
import { DEFAULT_OUTFIT, resolveLook, type Outfit } from '../wardrobe'
import { CLAV_AVATAR } from '../pixel-road/clav-head'
import { hex } from '../pixel-road/color'
import type { Pose } from './animate'
import { drawFigure, drawRidingScene, FIGURE_GROUND } from './figure'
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

const STAND: Pose = { lift: 0, breath: 0, sway: 0, look: 0, lookDown: false, eyes: 'open', mouth: 'smile', armL: 'down', armR: 'down', turn: 1, slump: false, swing: 0, spin: 0 }
const figure = (o: Partial<Outfit> = {}, pose: Partial<Pose> = {}, back = false) => drawFigure(look(o), { ...STAND, ...pose }, FIGURE_GROUND, { back })
const highest = (px: Uint32Array, w: number) => {
  for (let i = 0; i < px.length; i++) if (px[i]! >>> 24) return Math.floor(i / w)
  return Infinity
}

describe("the shop's things on the avatar", () => {
  it('draws each piece of kit and each rider face on and from behind, every one its own', () => {
    const ids: Partial<Outfit>[] = [{}, { back: 'back.hero-cape' }, { hat: 'hat.duck' }, { hat: 'hat.beanie' }, { bits: 'bits.foam-finger' }, { jersey: 'jersey.skeleton' }, { jersey: 'jersey.hog-rider' }, { jersey: 'jersey.clav' }]
    for (const back of [false, true]) {
      const drawn = ids.map((o) => figure(o, {}, back).px.join())
      expect(new Set(drawn).size, `back ${back}`).toBe(ids.length)
    }
  })

  it('holds the foam finger up over the helmet, and waves it with the avatar', () => {
    const plain = figure()
    const foam = figure({ bits: 'bits.foam-finger' })
    expect(highest(foam.px, foam.w)).toBeLessThan(highest(plain.px, plain.w))
    expect(figure({ bits: 'bits.foam-finger' }, { armR: 'wave1' }).px.join()).not.toBe(figure({ bits: 'bits.foam-finger' }, { armR: 'wave2' }).px.join())
  })

  it('shows the secret rider’s photo head, in pixels, with no helmet', () => {
    const a = figure({ jersey: 'jersey.clav', helmet: 'helmet.road-red' })
    expect(a.px.includes(hex('#d7263d') >>> 0)).toBe(false)
    expect(Object.values(CLAV_AVATAR.pal).filter((c) => a.px.includes(hex(c) >>> 0)).length).toBeGreaterThan(6)
  })

  it('paints the riders’ bodies as costumes are painted', () => {
    for (const id of ['jersey.skeleton', 'jersey.hog-rider']) expect(costumeAt(look({ jersey: id }).jersey, 2, 35, false), id).not.toBeNull()
  })
})
