import { describe, expect, it } from 'vitest'
import { CATALOG, DEFAULT_OUTFIT, resolveLook, type Outfit } from '../wardrobe'
import { AvatarClock } from './animate'
import { AVATAR_H, AVATAR_W, drawAvatarScene, drawFigure, drawPodiumFigure } from './figure'
import { petLayers, PODIUM_CROP, PODIUM_W } from './pets'

const look = (o: Partial<Outfit> = {}) => resolveLook({ ...DEFAULT_OUTFIT, ...o }, '#1e59cd')
const pose = new AvatarClock(7, 0).pose(1000, true)
const pets = CATALOG.filter((i) => i.slot === 'pet' && i.id !== 'pet.none').map((i) => i.id)

describe('the pet with the avatar', () => {
  it('stands beside every avatar wearing one, and only where asked (never on the wave toast)', () => {
    const plain = drawAvatarScene(look(), pose, { night: 0 }).px.join()
    for (const id of pets) {
      const l = look({ pet: id })
      expect(drawAvatarScene(l, pose, { night: 0, t: 5 }).px.join(), id).not.toBe(plain)
      expect(drawAvatarScene(l, pose, { night: 0, bike: false, pets: false }).px.join(), id).toBe(drawAvatarScene(look(), pose, { night: 0, bike: false }).px.join())
    }
  })

  it('stands on a podium beside the figure, behind it, in the widened picture', () => {
    const alone = drawFigure(look(), pose, 113)
    for (const id of pets) {
      const art = drawPodiumFigure(look({ pet: id }), pose, 5)
      expect([art.w, art.h]).toEqual([PODIUM_W, AVATAR_H])
      let added = 0
      for (let y = 0; y < AVATAR_H; y++)
        for (let x = 0; x < PODIUM_W; x++) {
          const v = art.px[y * PODIUM_W + x]!
          const was = x < AVATAR_W ? alone.px[y * AVATAR_W + x]! : 0
          // the figure is never drawn over
          if (was >>> 24) expect(v, id).toBe(was)
          else if (v >>> 24 && x >= PODIUM_CROP.x && x < PODIUM_CROP.x + PODIUM_CROP.w && y >= PODIUM_CROP.y && y < PODIUM_CROP.y + PODIUM_CROP.h) added++
        }
      expect(added, id).toBeGreaterThan(0)
    }
  })

  it('fits the whole pet in what a podium shows', () => {
    for (const id of pets) {
      const pet = petLayers(look({ pet: id }).pet, 'podium', 5, PODIUM_W, AVATAR_H)!
      for (const l of ['back', 'front', 'backfx', 'fx'] as const) {
        const b = pet.pen.drawn[l]
        if (b.x1 < b.x0) continue
        expect(b.x0 >= PODIUM_CROP.x && b.x1 < PODIUM_CROP.x + PODIUM_CROP.w && b.y0 >= PODIUM_CROP.y && b.y1 < PODIUM_CROP.y + PODIUM_CROP.h, `${id} ${l} ${JSON.stringify(b)}`).toBe(true)
      }
    }
  })

  it('has no pet on the podium without one', () => {
    const art = drawPodiumFigure(look(), pose, 5)
    const alone = drawFigure(look(), pose, 113)
    for (let y = 0; y < AVATAR_H; y++) for (let x = AVATAR_W; x < PODIUM_W; x++) expect(art.px[y * PODIUM_W + x]).toBe(0)
    for (let y = 0; y < AVATAR_H; y++) for (let x = 0; x < AVATAR_W; x++) expect(art.px[y * PODIUM_W + x]).toBe(alone.px[y * AVATAR_W + x])
  })
})
