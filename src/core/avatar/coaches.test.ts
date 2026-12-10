import { describe, expect, it } from 'vitest'
import { hex } from '../pixel-road/color'
import { BRAND } from '../pixel-road/palettes'
import { packById } from '../persona'
import type { Pose } from './animate'
import { coachAvatar, COACH_AVATARS, type CoachAvatar } from './coaches'
import { drawCoachPortrait, drawFigure, PORTRAIT } from './figure'

const GROUND = 113
/** The head's middle, standing still. */
const HY = GROUND - 60
const STILL: Pose = { lift: 0, breath: 0, sway: 0, look: 0, lookDown: false, eyes: 'open', mouth: 'smile', armL: 'down', armR: 'down', turn: 1, slump: false, swing: 0, spin: 0 }
const EYE = hex('#1b1d22') >>> 0
const all = Object.entries(COACH_AVATARS) as [string, CoachAvatar][]
const coach = (id: string) => coachAvatar(id)!
const figure = (c: CoachAvatar, o: { pose?: Partial<Pose>; back?: boolean; face?: boolean } = {}) =>
  drawFigure(c.look, { ...STILL, ...o.pose }, GROUND, { back: o.back, face: o.face === false ? undefined : c.face })
/** How many pixels in rows y0..y1 (and columns x0..x1) match `test`. */
function count(px: Uint32Array, w: number, [x0, x1]: [number, number], [y0, y1]: [number, number], test: (c: number) => boolean): number {
  let n = 0
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (test(px[y * w + x]!)) n++
  return n
}
const eyes = (c: CoachAvatar, o: Parameters<typeof figure>[1] = {}) => count(figure(c, o).px, 120, [68, 92], [HY - 3, HY + 3], (p) => p === EYE)

describe('the coaches drawn as avatars', () => {
  it('are built-in coaches, and none of them is a custom coach or nobody', () => {
    for (const [id] of all) expect(packById(id), id).toBeDefined()
    expect(coachAvatar('custom-123')).toBeNull()
    expect(coachAvatar(null)).toBeNull()
    expect(coachAvatar('bibi')).toBeNull()
  })

  it("never ride in the rider's Stayer Blue or Sir Loin's pink", () => {
    for (const [id, c] of all) for (const colour of [c.look.jersey.base, ...c.look.jersey.trim]) expect([BRAND.stayer, BRAND.hog].map((b) => b.toLowerCase()), id).not.toContain(colour.toLowerCase())
  })

  it('draw their own face, hat and hair in place of the helmet and the rider’s face', () => {
    for (const [id, c] of all) expect(figure(c).px.join(), id).not.toBe(figure(c, { face: false }).px.join())
  })

  it('fit their portrait, hats, crowns, ears and all', () => {
    for (const [id, c] of all) {
      const p = drawCoachPortrait(c.look, c.face)
      expect([p.w, p.h], id).toEqual([PORTRAIT, PORTRAIT])
      // nothing cut off at the top or the sides
      expect(count(p.px, PORTRAIT, [0, PORTRAIT - 1], [0, 0], (c) => c !== 0), `${id} top`).toBe(0)
      expect(count(p.px, PORTRAIT, [0, 0], [0, PORTRAIT - 1], (c) => c !== 0), `${id} left`).toBe(0)
      expect(count(p.px, PORTRAIT, [PORTRAIT - 1, PORTRAIT - 1], [0, PORTRAIT - 1], (c) => c !== 0), `${id} right`).toBe(0)
      expect(count(p.px, PORTRAIT, [0, PORTRAIT - 1], [0, PORTRAIT - 1], (c) => c !== 0), id).toBeGreaterThan(400)
    }
  })

  it('put a hat, a crown or spikes up above the head, where a bare head has nothing', () => {
    const above = (id: string) => count(figure(coach(id)).px, 120, [60, 100], [HY - 18, HY - 15], (p) => p !== 0)
    expect(above('linkedin-guy')).toBe(0)
    for (const id of ['drill-sergeant', 'the-overlord', 'the-thing']) expect(above(id), id).toBeGreaterThan(10)
  })

  it('give Slender Man no face at all, and blink like anyone else', () => {
    expect(eyes(coach('slender-man'))).toBe(0)
    const sergeant = coach('drill-sergeant')
    expect(eyes(sergeant)).toBeGreaterThan(4)
    expect(figure(sergeant, { pose: { eyes: 'closed' } }).px.join()).not.toBe(figure(sergeant).px.join())
    expect(figure(coach('slender-man'), { pose: { eyes: 'closed' } }).px.join()).toBe(figure(coach('slender-man')).px.join())
    // from behind, no face
    expect(eyes(sergeant, { back: true })).toBe(0)
  })

  it('make the wide ones wider', () => {
    const fat = coach('fat-guy')
    const row = GROUND - 35
    const across = (c: CoachAvatar, wide: boolean) => count(drawFigure(c.look, STILL, GROUND, { face: { ...c.face, wide } }).px, 120, [0, 119], [row, row], (p) => p !== 0)
    expect(across(fat, true)).toBe(across(fat, false) + 4)
  })
})
