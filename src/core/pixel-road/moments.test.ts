import { describe, expect, it } from 'vitest'
import { momentMs, PHASES, type Moment, type MomentKind } from '../hogbucks/moments'
import { resolveLook } from '../wardrobe'
import { createWorld } from './biomes'
import { hex } from './color'
import { drawExtras, Pen, wearsExtras } from './extras'
import { renderFrame, type FrameShown, type SceneInput } from './frame'
import { pixelLayout } from './layout'
import { gestureFrame, PEEL_AHEAD_PX } from './moments'
import { blockColours, BOTTLE, COIN, CONFETTI, COW_LOOKS, COWBELL_TURNS, DISCO, discoBall, HEART, PEEL_FLAT, PEN, TICK } from './props'
import { Raster } from './raster'
import { FLAT_ROAD } from './road'
import { rasterSprite, SpriteCache } from './sprites'
import { CLEAR } from './weather'

const layout = pixelLayout(640, 1)
const world = createWorld(4117)
const look = resolveLook({}, '#1e59cd')
const AT = 1_000_000

const scene = (moments: SceneInput['moments'], over: Partial<SceneInput> = {}): SceneInput => ({
  world,
  artW: layout.artW,
  riderX: layout.riderX,
  cameraM: 500,
  animS: 3,
  weather: CLEAR,
  night: 0,
  cast: [
    { kind: 'coach', x: layout.riderX + 40, crankRad: 1, wheelM: 500, standing: false },
    { kind: 'rider', x: layout.riderX, crankRad: 0.3, wheelM: 500, standing: false, look },
  ],
  boards: null,
  road: FLAT_ROAD,
  moments,
  ...over,
})

function draw(s: SceneInput): { px: Uint32Array; shown: FrameShown } {
  const r = new Raster(layout.artW, 216)
  const shown = renderFrame(r, s, { sprites: new SpriteCache(), sky: new Map() })
  return { px: r.px, shown }
}

const moment = (kind: MomentKind, extra: Partial<Moment> = {}): Moment => ({ id: `${kind}-1`, kind, from: 'w1', at: AT, ...extra })
/** The moments at `ms` into them. */
const at = (m: Moment, ms: number, still = false): SceneInput['moments'] => ({ list: [m], now: AT + ms, still })

const differs = (a: Uint32Array, b: Uint32Array): number => {
  let n = 0
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++
  return n
}

const plain = draw(scene(null)).px
/** Into each kind's busy moment, ms: where it shows on the road (the bottle in hand, the cow up, the peel down...). */
const BUSY: Partial<Record<MomentKind, number>> = { bottle: 1_900, tip: 1_500, compliment: 2_000, cowbell: 1_000, confetti: 600, banana: 2_200, chicken: 5_000, fog: 20_000, disco: 20_000, swap: 400, mustache: 700, wave: 900 }

describe('a watched ride’s moments on the Pixel Road', () => {
  it('draws every gift and prank on the road, and the rider’s wave', () => {
    for (const [kind, ms] of Object.entries(BUSY) as [MomentKind, number][]) {
      const lk = kind === 'mustache' ? { ...look, mustache: true } : look
      const s = scene(at(moment(kind), ms))
      const out = draw({ ...s, cast: s.cast.map((c) => (c.kind === 'rider' ? { ...c, look: lk } : c)) }).px
      expect(differs(out, plain), kind).toBeGreaterThan(8)
    }
  })

  it('draws the same pixels for the same moments and clock', () => {
    for (const [kind, ms] of Object.entries(BUSY) as [MomentKind, number][]) {
      const a = draw(scene(at(moment(kind), ms))).px
      const b = draw(scene(at(moment(kind), ms))).px
      expect(differs(a, b), kind).toBe(0)
    }
  })

  it('under Reduce Motion, holds each moment still: the same picture all the way through', () => {
    for (const kind of Object.keys(PHASES) as MomentKind[]) {
      if (kind === 'arrive' || kind === 'swap') continue
      const m = moment(kind)
      const len = momentMs(kind)
      // the busy middle of it, and a moment later in the same play (a still frame is drawn once a second)
      const a = draw(scene(at(m, len * 0.45, true))).px
      const b = draw(scene(at(m, len * 0.45 + 700, true))).px
      expect(differs(a, b), kind).toBe(0)
      // and it does show something
      if (kind !== 'wave') expect(differs(a, plain), kind).toBeGreaterThan(4)
    }
  })

  it('leaves nothing behind once a moment is over', () => {
    for (const kind of Object.keys(PHASES) as MomentKind[]) {
      const out = draw(scene(at(moment(kind), momentMs(kind) + 10))).px
      expect(differs(out, plain), kind).toBe(0)
    }
  })

  it('puts the rider’s hand up to wave, and holds it up under Reduce Motion', () => {
    expect(gestureFrame({ kind: 'wave', t: 0.05, u: 0.03 }, false)).toBe('raise')
    const frames = new Set(Array.from({ length: 18 }, (_, i) => gestureFrame({ kind: 'wave', t: 0.3 + i * 0.07, u: 0 }, false)))
    expect(frames.has('waveL') && frames.has('waveR')).toBe(true)
    expect(gestureFrame({ kind: 'wave', t: 0.9, u: 0.5 }, true)).toBe('waveUp')
    expect(gestureFrame({ kind: 'wobble', t: 0.4, u: 0.25 }, true)).toBeNull()
    expect(gestureFrame({ kind: 'drink', t: 0.4, u: 0.25 }, true)).toBe('catch')
  })

  it('raises the hand without moving the head, so hats and faces stay on', () => {
    const base = rasterSprite({ kind: 'rider', frame: 0, spoke: 0, tilt: 0, standing: false, look })
    const wave = rasterSprite({ kind: 'rider', frame: 0, spoke: 0, tilt: 0, standing: false, look, gesture: 'waveUp' })
    // the hand goes up over the helmet
    expect(wave.box.y0).toBeLessThan(base.box.y0)
    // and the arm stays within reach of the cast (core/pixel-road/layout CAST_REACH): never past 46 over the far lane
    expect(wave.box.y0).toBeGreaterThan(-46 - 5)
    for (const g of ['raise', 'waveR', 'waveL', 'catch', 'drink', 'toss', 'wob0', 'wob3', 'wob6'] as const) {
      const s = rasterSprite({ kind: 'rider', frame: 2, spoke: 0, tilt: 0, standing: false, look, gesture: g })
      expect(s.px.join() === base.px.join(), g).toBe(false)
    }
    // the coach and Sir Loin never wave
    expect(rasterSprite({ kind: 'coach', frame: 0, spoke: 0, tilt: 0, standing: false, gesture: 'waveUp' }).px.join()).toBe(rasterSprite({ kind: 'coach', frame: 0, spoke: 0, tilt: 0, standing: false }).px.join())
  })

  it('switches the bike light on in the fog, by day', () => {
    const fog = moment('fog')
    const lit = draw(scene(at(fog, 20_000)))
    const s = scene(at(fog, 20_000))
    const noLight = draw({ ...s, moments: { ...s.moments!, list: [] } })
    expect(differs(lit.px, noLight.px)).toBeGreaterThan(100)
  })

  it('says where the rider’s hands and head are, and the road ahead, for what flies from the clouds', () => {
    const { shown } = draw(scene(at(moment('bottle'), 1_400)))
    expect(shown.rider).toBeTruthy()
    const { hands, head, ahead } = shown.rider!
    expect(ahead[0]).toBe(layout.riderX + PEEL_AHEAD_PX)
    expect(head[1]).toBeLessThan(ahead[1])
    // the catching hand is up and out in front
    expect(hands[0]).toBeGreaterThan(layout.riderX)
    expect(hands[1]).toBeLessThan(head[1] + 8)
  })
})

describe('the marker mustache', () => {
  it('is worn over whatever’s on the face, and drawn on bit by bit', () => {
    const m = { ...look, mustache: true }
    expect(wearsExtras(m)).toBe(true)
    const pen = new Pen()
    const ink = (scribble: number | null) => {
      drawExtras(pen, m, { standing: false, tilt: 0, bob: 0 }, { t: 0, stroke: 0, step: 0, night: 0, moving: true, speedKmh: 30, effort: null, gradePct: 0, still: false, preview: false, scribble })
      let n = 0
      for (const p of pen.layers.fx) if (p >>> 24 > 0) n++
      return n
    }
    expect(ink(null)).toBeGreaterThan(8)
    expect(ink(0.5)).toBeLessThan(ink(null))
    expect(ink(0)).toBe(0)
  })
})

describe('the props’ colours', () => {
  /** Sir Loin's pink, as the wardrobe's extras test reads it: a light, saturated rose. */
  const pink = (c: number) => {
    const r = (c & 255) / 255
    const g = ((c >>> 8) & 255) / 255
    const b = ((c >>> 16) & 255) / 255
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    const l = (max + min) / 2
    const s = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1))
    const h = max === min ? 0 : max === r ? (60 * ((g - b) / (max - min)) + 360) % 360 : max === g ? 60 * ((b - r) / (max - min)) + 120 : 60 * ((r - g) / (max - min)) + 240
    return s > 0.25 && l > 0.55 && (h >= 300 || h <= 15)
  }
  it('has nothing pink: Sir Loin is the only pink thing on the road', () => {
    const blocks = [BOTTLE, PEEL_FLAT, HEART, TICK, PEN, COW_LOOKS.left, COW_LOOKS.right, discoBall(5, 0, false), ...COIN, ...COWBELL_TURNS]
    for (const b of blocks) for (const c of blockColours(b)) expect(pink(c), `#${c.toString(16)}`).toBe(false)
    for (const c of [...DISCO, ...CONFETTI]) expect(pink(hex(c)), c).toBe(false)
  })
})
