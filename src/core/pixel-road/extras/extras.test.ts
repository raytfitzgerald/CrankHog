import { describe, expect, it } from 'vitest'
import { CATALOG, DEFAULT_OUTFIT, EXTRA_SLOTS, resolveLook, type Look, type Outfit } from '../../wardrobe'
import { BRAND } from '../palettes'
import { rasterSprite } from '../sprites'
import { COSTUME_STAND_IN } from '../sprites-wardrobe'
import { drawExtras, OverFtp, Pen, previewMoment, trailShows, wearsExtras, type Moment } from './index'
import { LAYERS } from './pen'

const look = (o: Partial<Outfit> = {}, minutes = 0): Look => resolveLook({ ...DEFAULT_OUTFIT, ...o }, BRAND.stayer, undefined, minutes)
const SEATED = { standing: false, tilt: 0, bob: 0 }
const riding = (over: Partial<Moment> = {}): Moment => ({ ...previewMoment(5), preview: false, effort: 0.7, speedKmh: 30, ...over })

/** Every pixel the pen holds, layer by layer, as one string. */
function pixels(pen: Pen): string {
  return LAYERS.map((l) => Array.from(pen.layers[l]).join(',')).join('|')
}
function drawn(pen: Pen): number {
  return LAYERS.reduce((n, l) => n + pen.layers[l].reduce((k, p) => k + (p >>> 24 ? 1 : 0), 0), 0)
}
const extras = CATALOG.filter((i) => (EXTRA_SLOTS as readonly string[]).includes(i.slot) && !i.id.endsWith('.none'))

/** Hue, saturation and lightness of a packed pixel's colour. */
function hsl(p: number): { h: number; s: number; l: number } {
  const [r, g, b] = [p & 255, (p >>> 8) & 255, (p >>> 16) & 255].map((v) => v / 255) as [number, number, number]
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  if (d === 0) return { h: 0, s: 0, l }
  const s = d / (1 - Math.abs(2 * l - 1))
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return { h: h * 60, s, l }
}

describe("the wardrobe's extras on the Pixel Road", () => {
  it('draws nothing for the default outfit, so the rider is the road’s old rider', () => {
    expect(wearsExtras(look())).toBe(false)
    const pen = new Pen()
    drawExtras(pen, look(), SEATED, previewMoment(5))
    expect(drawn(pen)).toBe(0)
  })

  it('draws every extra (the afterimages are the rider’s own sprite, laid by the frame)', () => {
    for (const item of extras) {
      if (item.id === 'trail.afterimage') continue
      const pen = new Pen()
      const l = look({ [item.slot]: item.id })
      expect(wearsExtras(l), item.id).toBe(true)
      // the still a Wardrobe tile and a Reduce Motion preview show (tick 5) has the item in it
      drawExtras(pen, l, SEATED, previewMoment(5), rasterSprite({ kind: 'rider', frame: 5, spoke: 0, tilt: 0, standing: false, look: l }))
      expect(drawn(pen), item.id).toBeGreaterThan(0)
    }
  })

  it('has no pink anywhere: Sir Loin is the only pink thing on the road', () => {
    for (const item of extras) {
      const pen = new Pen()
      pen.inks = new Set()
      for (const t of [0, 5, 9, 17, 30]) drawExtras(pen, look({ [item.slot]: item.id }, 60_000), { standing: t % 2 === 1, tilt: 0, bob: 0 }, previewMoment(t))
      for (const c of pen.inks) {
        const { h, s, l } = hsl(c)
        expect(s > 0.25 && l > 0.55 && (h >= 300 || h <= 15), `${item.id} #${c.toString(16).padStart(6, '0')}`).toBe(false)
      }
    }
  })

  it('streams a trail only while the rider rolls, and never under Reduce Motion', () => {
    const l = look({ trail: 'trail.rainbow' })
    expect(trailShows(l, previewMoment(5))).toBe(true)
    expect(trailShows(l, riding())).toBe(true)
    expect(trailShows(l, riding({ moving: false }))).toBe(false)
    expect(trailShows(l, riding({ still: true }))).toBe(false)
    const pen = new Pen()
    drawExtras(pen, l, SEATED, riding({ still: true }))
    expect(drawn(pen)).toBe(0)
  })

  it('burns harder over FTP from the lava rocket, holds still under Reduce Motion, and is out near Sir Loin', () => {
    const at = (m: Moment, bike = DEFAULT_OUTFIT.bike) => {
      const pen = new Pen()
      drawExtras(pen, look({ bits: 'bits.lava-rocket', bike }), SEATED, m)
      return pen
    }
    const easy = drawn(at(riding({ effort: 0.5, overFtp: false })))
    const hard = drawn(at(riding({ effort: 1.1, overFtp: true })))
    expect(hard).toBeGreaterThan(easy + 10)
    const still = (t: number) => pixels(at(riding({ still: true, t, step: t, overFtp: true })))
    expect(still(3)).toBe(still(41))
    // on the rickshaw it's the same cold rocket whatever the legs do
    const cab = (over: Partial<Moment>) => pixels(at(riding({ noFire: true, ...over }), 'bike.rickshaw'))
    expect(cab({ effort: 1.3, overFtp: true })).toBe(cab({ effort: 0.2, overFtp: false }))
  })

  it('keeps a walking pet still while the rider stands still, and walks it at the rider’s pace', () => {
    const l = look({ pet: 'pet.dog' })
    const at = (m: Moment) => {
      const pen = new Pen()
      drawExtras(pen, l, SEATED, m)
      return pixels(pen)
    }
    expect(at(riding({ moving: false, step: 3 }))).toBe(at(riding({ moving: false, step: 4 })))
    expect(at(riding({ still: true, step: 3 }))).toBe(at(riding({ still: true, step: 4 })))
    expect(at(riding({ step: 3 }))).not.toBe(at(riding({ step: 4 })))
  })

  it('walks a pet on the road where it is behind the rider, up or down a hill', () => {
    const l = look({ pet: 'pet.crab' })
    const lowest = (ground: number) => {
      const pen = new Pen()
      pen.ground = () => ground
      drawExtras(pen, l, SEATED, riding())
      const px = pen.layers.front
      let bottom = -1
      for (let i = 0; i < px.length; i++) if (px[i]! >>> 24) bottom = Math.max(bottom, Math.floor(i / pen.w))
      return bottom
    }
    expect(lowest(0) - lowest(5)).toBe(5)
  })

  it('reacts to the ride: fire over FTP, a honk when you ease off, lasers above threshold', () => {
    const count = (o: Partial<Outfit>, m: Moment) => {
      const pen = new Pen()
      drawExtras(pen, look(o), SEATED, m)
      return drawn(pen)
    }
    const fire = { t: 5 }
    expect(count({ pet: 'pet.dragon' }, riding({ ...fire, effort: 1.1 }))).toBeGreaterThan(count({ pet: 'pet.dragon' }, riding({ ...fire, effort: 0.8 })))
    expect(count({ pet: 'pet.goose' }, riding({ t: 3, effort: 0.3 }))).toBeGreaterThan(count({ pet: 'pet.goose' }, riding({ t: 3, effort: 0.9 })))
    expect(count({ face: 'face.lasers' }, riding({ effort: 1.05 }))).toBeGreaterThan(count({ face: 'face.lasers' }, riding({ effort: 0.9 })) + 50)
  })

  it('moves what the rider wears with them when they stand on the pedals', () => {
    const l = look({ hat: 'hat.top' })
    const left = (standing: boolean) => {
      const pen = new Pen()
      drawExtras(pen, l, { standing, tilt: 0, bob: 0 }, previewMoment(5))
      return pen.drawn.front.x0
    }
    expect(left(true) - left(false)).toBe(3)
  })
})

describe('over FTP, with some give', () => {
  it('comes on at FTP, holds 2 s, and goes off only below 95 %', () => {
    const o = new OverFtp()
    expect(o.update(0.99, 0)).toBe(false)
    expect(o.update(1.0, 1)).toBe(true)
    expect(o.update(0.9, 2)).toBe(true)
    expect(o.update(0.96, 4)).toBe(true)
    expect(o.update(0.94, 4)).toBe(false)
    expect(o.update(null, 5)).toBe(false)
  })

  it('switches the laser eyes by it, not by the second', () => {
    const lasers = (m: Moment) => {
      const pen = new Pen()
      drawExtras(pen, look({ face: 'face.lasers' }), SEATED, m)
      return drawn(pen)
    }
    expect(lasers(riding({ effort: 0.97, overFtp: true }))).toBe(lasers(riding({ effort: 1.2, overFtp: true })))
    expect(lasers(riding({ effort: 1.02, overFtp: false }))).toBeLessThan(lasers(riding({ effort: 1.2, overFtp: true })))
  })
})

describe("what's on the road behind the rider", () => {
  it('never goes over someone riding there', () => {
    const pen = new Pen()
    drawExtras(pen, look({ trail: 'trail.flames' }), SEATED, riding())
    const before = drawn(pen)
    // a rider's box in the frame, 40 to 20 px behind the anchor at (100, 150)
    pen.clearIn('backfx', [{ x: 60, y: 120, w: 20, h: 30 }], 100, 150)
    expect(drawn(pen)).toBeLessThan(before)
    for (let y = 120; y < 150; y++) for (let x = 60; x < 80; x++) expect(pen.layers.backfx[(y - 150 + pen.oy) * pen.w + (x - 100 + pen.ox)]).toBe(0)
  })
})

describe('the egg hatching on the road', () => {
  it('shakes, bursts, and the hatchling follows from then on, in place of the egg on the back and any other pet', () => {
    const l = look({ back: 'back.egg', pet: 'pet.goose' })
    const at = (hatchS: number | null) => {
      const pen = new Pen()
      drawExtras(pen, l, SEATED, riding({ hatchS }))
      return pixels(pen)
    }
    const dragonOnly = (() => {
      const pen = new Pen()
      drawExtras(pen, look({ pet: 'pet.hatchling' }), SEATED, riding())
      return pixels(pen)
    })()
    expect(wearsExtras(look(), { hatchS: 0 })).toBe(true)
    expect(at(0)).not.toBe(at(null))
    expect(at(1)).not.toBe(at(0))
    // long after: just the hatchling, as if it were worn
    expect(at(60)).toBe(dragonOnly)
  })
})

describe('the costumes', () => {
  it('paints every costume over its stand-in colours, in every pose', () => {
    const stand = [COSTUME_STAND_IN.jersey >>> 0, COSTUME_STAND_IN.shade >>> 0]
    for (const id of ['jersey.hivis', 'jersey.hawaiian', 'jersey.muscles', 'jersey.tux', 'jersey.knight'])
      for (const standing of [false, true])
        for (const tilt of [-5, 0, 5]) {
          const s = rasterSprite({ kind: 'rider', frame: 3, spoke: 0, tilt, standing, look: look({ jersey: id }) })
          expect(s.px.some((p) => stand.includes(p)), `${id} ${standing} ${tilt}`).toBe(false)
        }
  })
})
