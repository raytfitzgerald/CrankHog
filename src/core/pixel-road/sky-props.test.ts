import { describe, expect, it } from 'vitest'
import type { Moment, MomentKind } from '../hogbucks/moments'
import { ARRIVE_MS, arrivalEase, drawSkyProps, TICK_MS, type SkyPropsInput } from './sky-props'

const W = 240
const H = 160
const AT = 1_000_000
const dana = { id: 'dana', x: 120, y: 10, w: 52, h: 52 }
const target = { hands: [60, 140] as const, ahead: [80, 150] as const, head: [58, 128] as const }

const input = (over: Partial<SkyPropsInput> = {}): SkyPropsInput => ({ w: W, h: H, clouds: [dana], moments: [], greeted: { dana: AT - 60_000 }, arrived: { dana: AT - 60_000 }, now: AT, still: false, target, ...over })
const draw = (s: SkyPropsInput): Uint32Array => {
  const px = new Uint32Array(W * H)
  drawSkyProps(px, s)
  return px
}
const inked = (px: Uint32Array, x0 = 0, y0 = 0, x1 = W, y1 = H): number => {
  let n = 0
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (px[y * W + x]! >>> 24 > 0) n++
  return n
}
const moment = (kind: MomentKind, ms: number): Moment => ({ id: `${kind}-1`, kind, from: 'dana', at: AT - ms })

describe('the sky’s props', () => {
  it('draws nothing for a greeted watcher with nothing playing', () => {
    expect(inked(draw(input()))).toBe(0)
  })

  it('rings a cloud not yet waved at, breathing no faster than once every two seconds, and still under Reduce Motion', () => {
    const waiting = input({ greeted: {} })
    expect(inked(draw(waiting))).toBeGreaterThan(20)
    // a ring that breathes: a quarter second apart it has barely changed; under Reduce Motion it never changes
    const still = (now: number) => draw({ ...waiting, now, still: true })
    expect(still(AT).join()).toBe(still(AT + 1_300).join())
  })

  it('ticks a cloud that was waved at, for a while', () => {
    const ticked = draw(input({ greeted: { dana: AT - 1_000 } }))
    expect(inked(ticked, dana.x + 30, dana.y, dana.x + 60, dana.y + 30)).toBeGreaterThan(5)
    expect(inked(draw(input({ greeted: { dana: AT - TICK_MS - 1 } })))).toBe(0)
  })

  it('floats a newcomer in with a trail, and lands it with a puff', () => {
    expect(arrivalEase(AT - ARRIVE_MS / 2, AT, false)).toBeGreaterThan(0.5)
    expect(arrivalEase(AT - ARRIVE_MS / 2, AT, true)).toBe(1)
    const coming = draw(input({ arrived: { dana: AT - 400 }, clouds: [{ ...dana, arriving: { u: 0.5, fromX: W + 30, fromY: -60 } }] }))
    expect(inked(coming)).toBeGreaterThan(5)
    const landing = draw(input({ arrived: { dana: AT - ARRIVE_MS } }))
    expect(inked(landing, dana.x - 20, dana.y + 30, dana.x + 72, dana.y + 70)).toBeGreaterThan(5)
    // under Reduce Motion it's just there: no trail, no puff
    expect(inked(draw(input({ arrived: { dana: AT - ARRIVE_MS }, still: true })))).toBe(0)
  })

  it('lobs the bottle from the cloud into the rider’s hands', () => {
    const early = draw(input({ moments: [moment('bottle', 500)] }))
    const late = draw(input({ moments: [moment('bottle', 1_150)] }))
    // later in the throw it's down near the hands, earlier it's up by the cloud
    expect(inked(late, 40, 110, 90, 160)).toBeGreaterThan(5)
    expect(inked(early, 40, 120, 90, 160)).toBe(0)
  })

  it('swings the cowbell and hangs the disco ball under their sender’s cloud', () => {
    expect(inked(draw(input({ moments: [moment('cowbell', 500)] })), dana.x, dana.y + 40, dana.x + 60, dana.y + 90)).toBeGreaterThan(20)
    expect(inked(draw(input({ moments: [moment('disco', 10_000)] })), dana.x + 10, dana.y + 40, dana.x + 42, dana.y + 80)).toBeGreaterThan(20)
  })

  it('under Reduce Motion, shows what’s coming as a still picture beside the cloud, the same all the way through', () => {
    for (const kind of ['bottle', 'tip', 'banana', 'compliment', 'cowbell', 'disco'] as const) {
      const a = draw(input({ moments: [moment(kind, 300)], still: true }))
      const b = draw(input({ moments: [moment(kind, 700)], still: true }))
      expect(inked(a), kind).toBeGreaterThan(5)
      expect(a.join(), kind).toBe(b.join())
    }
  })

  it('brings what a UFO’s watcher sends down its tractor beam, stopping short of the rider', () => {
    const ufo = { ...dana, w: 60, ride: 'ufo' as const }
    const beam = draw(input({ clouds: [ufo], moments: [moment('bottle', 400)] }))
    // a soft column of light under the saucer, down toward the rider
    expect(inked(beam, ufo.x, ufo.y + 45, ufo.x + 60, ufo.y + 80)).toBeGreaterThan(40)
    // never on the rider: nothing round their head while it comes down the beam
    expect(inked(beam, target.head[0] - 12, target.head[1] - 8, target.head[0] + 12, H)).toBe(0)
    // a plain cloud throws it in an arc instead: no beam
    expect(inked(draw(input({ moments: [moment('bottle', 400)] })), dana.x, dana.y + 45, dana.x + 60, dana.y + 80)).toBeLessThan(20)
    // still: a short beam under the saucer with it in
    const a = draw(input({ clouds: [ufo], moments: [moment('tip', 300)], still: true }))
    expect(a.join()).toBe(draw(input({ clouds: [ufo], moments: [moment('tip', 900)], still: true })).join())
    expect(inked(a, ufo.x, ufo.y + 40, ufo.x + 60, ufo.y + 62)).toBeGreaterThan(10)
  })

  it('rains a little under a storm cloud as its watcher cheers, above the rider; nothing for a plain cloud', () => {
    const storm = { ...dana, ride: 'storm' as const, rumbleAt: AT - 300 }
    const rain = draw(input({ clouds: [storm] }))
    expect(inked(rain, dana.x, dana.y + 46, dana.x + 52, dana.y + 66)).toBeGreaterThan(3)
    expect(inked(rain, 0, target.head[1] - 9, W, H)).toBe(0)
    expect(inked(draw(input({ clouds: [{ ...dana, rumbleAt: AT - 300 }] })))).toBe(0)
    expect(inked(draw(input({ clouds: [{ ...storm, rumbleAt: AT - 5_000 }] })))).toBe(0)
  })
})
