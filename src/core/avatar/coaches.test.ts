import { describe, expect, it } from 'vitest'
import { hex } from '../pixel-road/color'
import { pinkJersey, riderBlue } from '../pixel-road/colour-rules'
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

  it("never wear the rider's Stayer Blue or anything pink, anywhere in their look (the coach rule, colour-rules.ts)", () => {
    const colours = (o: unknown, path: string, out: [string, string][]) => {
      if (typeof o === 'string' && o.startsWith('#')) out.push([path, o])
      else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) colours(v, `${path}.${k}`, out)
      return out
    }
    expect(pinkJersey(hex(BRAND.hog))).toBe(true)
    expect(riderBlue(hex(BRAND.stayer))).toBe(true)
    for (const [id, c] of all)
      for (const [path, colour] of colours(c.look, id, [])) {
        expect(pinkJersey(hex(colour)), `${path} ${colour}`).toBe(false)
        expect(riderBlue(hex(colour)), `${path} ${colour}`).toBe(false)
      }
  })

  it('answers to its own keys only, so a made-up id from a friend’s profile is no coach', () => {
    for (const id of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) expect(coachAvatar(id), id).toBeNull()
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

  it('keep everything inside the round icon, outlines and all', () => {
    const half = PORTRAIT / 2
    for (const [id, c] of all) {
      const p = drawCoachPortrait(c.look, c.face)
      let out = 0
      // the shoulders run off the bottom on purpose; above them, nothing past the circle
      for (let y = 0; y < half; y++) for (let x = 0; x < PORTRAIT; x++) if (p.px[y * PORTRAIT + x] !== 0 && Math.hypot(x + 0.5 - half, y + 0.5 - half) > half) out++
      expect(out, id).toBe(0)
    }
  })

  it('put a hat, a crown or spikes up above the head, where a bare head has nothing', () => {
    const above = (id: string) => count(figure(coach(id)).px, 120, [60, 100], [HY - 18, HY - 15], (p) => p !== 0)
    expect(above('linkedin-guy')).toBe(0)
    for (const id of ['drill-sergeant', 'the-overlord', 'the-thing']) expect(above(id), id).toBeGreaterThan(10)
  })

  it('give Slender Man no face at all, not even a mouth when he talks or yawns, and blink like anyone else', () => {
    expect(eyes(coach('slender-man'))).toBe(0)
    const slender = figure(coach('slender-man')).px.join()
    for (const mouth of ['open', 'yawn'] as const) expect(figure(coach('slender-man'), { pose: { mouth } }).px.join(), mouth).toBe(slender)
    // anyone else opens theirs
    expect(figure(coach('linkedin-guy'), { pose: { mouth: 'open' } }).px.join()).not.toBe(figure(coach('linkedin-guy')).px.join())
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
