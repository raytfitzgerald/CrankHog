import { describe, expect, it } from 'vitest'
import { CLEAR, createWorld, Raster, renderFrame, seedFromId, SpriteCache, type SceneInput } from '@core/pixel-road'
import { HOLD_MS, holdRoadForMoment, roadCanvases, roadHeld, roadSource } from './moment-frames'

// The Pixel Road's frames for a ride moment: held still while the window is taken, and drawn again with no road packs.
const scene = (packs: SceneInput['packs']): SceneInput => ({
  world: createWorld(seedFromId('hold')),
  artW: 300,
  riderX: 90,
  cameraM: 900,
  animS: 1,
  weather: CLEAR,
  night: 0,
  cast: [{ kind: 'rider', x: 90, crankRad: 1, wheelM: 900, standing: false }],
  boards: null,
  packs,
})

describe('the Pixel Road for a ride moment', () => {
  it('holds nothing when no packs are on: there is nothing to take out of the picture', () => {
    const el = document.createElement('canvas')
    const { source, forget } = roadSource(el, new Raster(300, 216), { sprites: new SpriteCache(), sky: new Map() })
    source.scene = scene(null)
    expect(holdRoadForMoment(el, 0)).toBeNull()
    expect(roadHeld(source, 1)).toBe(false)
    forget()
  })

  it('holds the road still for the capture, hands over the frame with no packs, and lets go', () => {
    const el = document.createElement('canvas')
    el.dataset.testid = 'pixel-road'
    document.body.append(el)
    const caches = { sprites: new SpriteCache(), sky: new Map() }
    const raster = new Raster(300, 216)
    const { source, forget } = roadSource(el, raster, caches)
    const withPacks = scene({ moon: true, crowd: ['JAX'], mariachi: true })
    renderFrame(raster, withPacks, caches)
    source.scene = withPacks
    source.natural = CLEAR
    expect(roadCanvases()).toContain(el)
    const frames = holdRoadForMoment(el, 1_000)!
    expect(roadHeld(source, 1_000 + HOLD_MS - 1)).toBe(true)
    expect(roadHeld(source, 1_000 + HOLD_MS)).toBe(false)
    // shown is the canvas's frame as it stood; plain is the same frame with no packs at all
    expect(frames.shown).toEqual(raster.px)
    const plain = new Raster(300, 216)
    renderFrame(plain, scene(null), caches)
    expect(frames.plain).toEqual(plain.px)
    expect(frames.plain).not.toEqual(frames.shown)
    frames.release()
    expect(roadHeld(source, 1_001)).toBe(false)
    forget()
    el.remove()
    expect(roadCanvases()).not.toContain(el)
  })
})
