import { describe, expect, it } from 'vitest'
import { focusZoom } from '@core/avatar/figure'
import { HOME, MAX_ZOOM, pinched, viewTransform } from './view-transform'

/** The same transform, near enough (0 and -0 alike). */
const same = (a: { scale: number; x: number; y: number }, b: { scale: number; x: number; y: number }) => {
  expect(a.scale).toBeCloseTo(b.scale)
  expect(a.x).toBeCloseTo(b.x)
  expect(a.y).toBeCloseTo(b.y)
}

describe('looking around the 2D avatar', () => {
  it("is the part's own close-up until the rider moves it", () => {
    for (const f of ['all', 'head', 'torso', 'back', 'bike'] as const) same(viewTransform(focusZoom(f), HOME), focusZoom(f))
  })

  it('never moves the whole picture off its box', () => {
    same(viewTransform(focusZoom('all'), { k: 1, x: 0.4, y: -0.3 }), { scale: 1, x: 0, y: 0 })
    const near = viewTransform(focusZoom('all'), { k: 3, x: 5, y: -5 })
    expect(near.scale).toBe(3)
    expect(near.x).toBe(1)
    expect(near.y).toBe(-1)
  })

  it('closes in on the part, from the whole picture out to MAX_ZOOM in', () => {
    const head = focusZoom('head')
    const k = pinched(HOME, -400, head.scale).k
    expect(viewTransform(head, { ...HOME, k }).scale).toBe(MAX_ZOOM)
    expect(viewTransform(head, { ...HOME, k: pinched(HOME, 400, head.scale).k }).scale).toBe(1)
    // nearer on the head stays on the head: the offset grows with the scale
    const z = viewTransform(head, { ...HOME, k: 1.5 })
    expect(z.y).toBeCloseTo(head.y * 1.5)
  })
})
