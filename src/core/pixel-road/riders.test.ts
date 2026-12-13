import { describe, expect, it } from 'vitest'
import { BONE, DEFAULT_OUTFIT, HIDE, resolveLook, SNOUT, type Outfit } from '../wardrobe'
import { CLAV_ROAD } from './clav-head'
import { hex } from './color'
import { drawExtras, Pen, previewMoment, wearsExtras, type Moment } from './extras'
import { jawOpen } from './extras/compose'
import { foamWave, HERO_CAPE } from './extras/rider'
import { BRAND } from './palettes'
import { rasterSprite, type Sprite } from './sprites'
import { COSTUME_STAND_IN } from './sprites-wardrobe'

// The Hogbucks shop's kit and riders on the Pixel Road (core/wardrobe/riders.ts).

const look = (o: Partial<Outfit> = {}) => resolveLook({ ...DEFAULT_OUTFIT, ...o }, BRAND.stayer)
const sprite = (o: Partial<Outfit>, standing = false, tilt = 0): Sprite => rasterSprite({ kind: 'rider', frame: 3, spoke: 0, tilt, standing, look: look(o) })
const has = (s: Sprite, c: string) => s.px.includes(hex(c) >>> 0)
const riding = (over: Partial<Moment> = {}): Moment => ({ ...previewMoment(0), preview: false, moving: true, speedKmh: 30, effort: 0.7, ...over })
const ticks = Array.from({ length: 120 }, (_, t) => t)

describe("the shop's riders on the Pixel Road", () => {
  it('paints the skeleton’s ribcage over its stand-in colours, in every pose, its bones in bone', () => {
    const stand = [COSTUME_STAND_IN.jersey >>> 0, COSTUME_STAND_IN.shade >>> 0]
    for (const standing of [false, true])
      for (const tilt of [-5, 0, 5]) {
        const s = sprite({ jersey: 'jersey.skeleton' }, standing, tilt)
        expect(s.px.some((p) => stand.includes(p)), `${standing} ${tilt}`).toBe(false)
        expect(has(s, BONE)).toBe(true)
      }
  })

  it('gives the hog its hide and a snout out past where a face would end, under the helmet', () => {
    const plain = sprite({})
    const hog = sprite({ jersey: 'jersey.hog-rider' })
    expect(has(hog, HIDE)).toBe(true)
    expect(has(hog, SNOUT)).toBe(true)
    expect(hog.box.x1).toBeGreaterThan(plain.box.x1 - 1)
    expect(has(hog, look().helmet.shell)).toBe(true)
  })

  it('puts the secret rider’s photo head on in place of the helmet, a size up from the rider’s own', () => {
    const plain = sprite({})
    const clav = sprite({ jersey: 'jersey.clav', helmet: 'helmet.road-red' })
    expect(has(clav, '#d7263d')).toBe(false)
    expect(Object.values(CLAV_ROAD.pal).filter((c) => has(clav, c)).length).toBeGreaterThan(4)
    expect(clav.box.y0).toBeLessThan(plain.box.y0)
  })

  it('rattles the skeleton’s jaw now and then while riding, on a loop off the bike, and never held still', () => {
    expect(wearsExtras(look({ jersey: 'jersey.skeleton' }))).toBe(true)
    const open = (m: (t: number) => Moment) => ticks.filter((t) => jawOpen(m(t))).length
    const ride = open((t) => riding({ t }))
    expect(ride).toBeGreaterThan(0)
    expect(ride).toBeLessThan(ticks.length / 4)
    expect(open((t) => previewMoment(t))).toBeGreaterThan(0)
    expect(open((t) => riding({ t, still: true }))).toBe(0)
    expect(open((t) => riding({ t, moving: false }))).toBe(0)
  })
})

describe("the shop's kit on the Pixel Road", () => {
  it('waves the foam finger now and then while riding, on a loop off the bike, and holds it up still otherwise', () => {
    const waving = (m: (t: number) => Moment) => ticks.filter((t) => foamWave(m(t)) !== 0).length
    const ride = waving((t) => riding({ t }))
    expect(ride).toBeGreaterThan(0)
    expect(ride).toBeLessThan(ticks.length / 3)
    expect(waving((t) => previewMoment(t))).toBeGreaterThan(ride)
    expect(waving((t) => riding({ t, still: true }))).toBe(0)
    // held up all the same: the finger is drawn over the helmet's height
    const pen = new Pen()
    drawExtras(pen, look({ bits: 'bits.foam-finger' }), { standing: false, tilt: 0, bob: 0 }, riding({ t: 30, still: true }))
    expect(pen.drawn.front.y0).toBeLessThan(pen.oy - 44)
  })

  it('streams the hero cape out further and billows it harder the faster the rider goes', () => {
    const reach = (speedKmh: number) => {
      const pen = new Pen()
      drawExtras(pen, look({ back: 'back.hero-cape' }), { standing: false, tilt: 0, bob: 0 }, riding({ t: 7, speedKmh }))
      return pen.drawn.back.x0
    }
    expect(reach(40)).toBeLessThan(reach(5) - 8)
    // purple and gold, never the minutes ladder's red cape
    const pen = new Pen()
    pen.inks = new Set()
    drawExtras(pen, look({ back: 'back.hero-cape' }), { standing: false, tilt: 0, bob: 0 }, previewMoment(5))
    expect(pen.inks.has(hex(HERO_CAPE.cloth) & 0xffffff)).toBe(true)
    expect(pen.inks.has(hex(HERO_CAPE.gold) & 0xffffff)).toBe(true)
  })

  it('spins the beanie’s propeller faster the faster the rider goes, and not at all held still', () => {
    const turns = (m: (t: number) => Moment) => {
      let n = 0
      let last = ''
      for (const t of ticks.slice(0, 60)) {
        const pen = new Pen()
        drawExtras(pen, look({ hat: 'hat.beanie' }), { standing: false, tilt: 0, bob: 0 }, m(t))
        const now = Array.from(pen.layers.front).join()
        if (last && now !== last) n++
        last = now
      }
      return n
    }
    expect(turns((t) => riding({ t, speedKmh: 40 }))).toBeGreaterThan(turns((t) => riding({ t, speedKmh: 8 })))
    expect(turns(() => riding({ t: 0, still: true }))).toBe(0)
  })

  it('rocks the rubber duck on the bumps and leaves it sitting still under Reduce Motion', () => {
    const frames = (m: (t: number) => Moment) =>
      new Set(
        ticks.slice(0, 30).map((t) => {
          const pen = new Pen()
          drawExtras(pen, look({ hat: 'hat.duck' }), { standing: false, tilt: 0, bob: 0 }, m(t))
          return Array.from(pen.layers.front).join()
        }),
      ).size
    expect(frames((t) => riding({ t }))).toBeGreaterThan(1)
    expect(frames(() => riding({ t: 4, still: true }))).toBe(1)
  })
})
