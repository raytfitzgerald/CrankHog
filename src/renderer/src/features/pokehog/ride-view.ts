// A story ride's road, drawn as the app's Pixel Road draws a workout: the same pure frame (core/pixel-road renderFrame)
// with nobody on it, under pokeHog's own riders and set pieces. The valley's farmland (the meadow, never another
// biome), the road shaped by the ride's grade, the camera rolling at the rider's speed and eased as the Pixel Road's
// is, distance boards by the road. The frame is drawn at one art pixel to a world unit (three screen pixels), the
// scale at which pokeHog's riders stand as tall against the road as the app's riders do; pokeHog's own art goes over
// it on the game's grid.

import {
  cadenceFor, elevationAt, gradeAt, rideRoad, roadAheadOf, speedFor, valleyWorld, type AheadPoint, type LevelSpan, type StoryRide,
} from '@core/campaign'
import { CLEAR, FLAT_ROAD, PX_PER_M, Raster, renderFrame, ROAD_BASE, shapeSlope, SpriteCache, stepCamera, type FrameCaches, type RoadShape, type World } from '@core/pixel-road'
import { UI } from '../world-art/grid'

/** The frame's width in art pixels: the old 320-unit screen, one art pixel to the unit. */
export const ART_W = 320
/** Rows of the frame drawn: down to a little ground under the road, where the foreground grass grows. */
const ART_ROWS = 194
/** Sky rows cut off the top, so the road sits above the cockpit as it does in the app's full window. */
export const ART_CROP = 44
/** Grid pixels to an art pixel. */
export const ART_K = 1.5
/** Where the picture ends and the cockpit begins, on the grid. */
export const PICTURE_H = (ART_ROWS - ART_CROP) * ART_K
/** Where the rider rides across the frame, art px: the middle of Loin's bike (the grid's 207). */
export const RIDER_ART_X = 138
const TAU = Math.PI * 2
/** Cadence the others on the road ride at, rpm. */
const OTHERS_RPM = 86

export interface RideLight {
  /** 0 by day, 1 by night. */
  night: number
  /** The evening's gold (the Pixel Road's golden hour). */
  golden: boolean
}

export class RideView {
  readonly world: World
  /** Distance ridden, m (ride time times speed: the dev panel's fast clock runs it on faster too). */
  distM = 0
  /** Metres climbed (the ride's real grade only; a flat ride's drawn hills never count). */
  climbedM = 0
  speedMps = 0
  cadence = 0
  share = 0
  cameraM = 0
  private cameraV = 0
  /** Crank angles, rad: the rider's at their cadence, the others' at their own. */
  crank = 0
  crankOthers = 0
  /** Where a bridge lies on the road, m, once it's placed (the road out). */
  bridgeM: number | null = null
  private animS = 0
  private readonly caches: FrameCaches = { sprites: new SpriteCache(), sky: new Map<string, Uint32Array>() }
  private image: ImageData | null = null
  private raster: Raster | null = null
  private canvas: HTMLCanvasElement | null = null
  private road: RoadShape | null = null

  /**
   * The rider asked for less motion: as on the app's Pixel Road, the camera holds still and nothing scrolls, the cranks
   * stand still and the road is drawn level (following its grade would mean moving it); the numbers still run.
   */
  readonly reduced: boolean

  constructor(readonly ride: StoryRide, reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) {
    this.reduced = reduced
    let seed = 0
    for (const ch of ride.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0
    this.world = valleyWorld(seed % 100000, ride.world && ride.world !== 'heath' && ride.world !== 'pan' && ride.world !== 'city' ? 'mountains' : 'meadow')
  }

  /** Ride seconds `rideS` ridden at `share` of FTP, and `dt` real seconds gone (the camera and the cranks run on real time). */
  tick(dt: number, rideS: number, share: number, warp: number, rolling: boolean): void {
    const g = gradeAt(this.ride.grade, this.distM)
    this.share = share
    this.speedMps = rolling ? speedFor(share, g) : 0
    this.cadence = rolling ? cadenceFor(share, this.ride.cadenceUnder) : 0
    if (rideS > 0) {
      const before = this.distM
      this.distM += this.speedMps * rideS
      const rise = elevationAt(this.ride.grade, this.distM) - elevationAt(this.ride.grade, before)
      if (rise > 0) this.climbedM += rise
    }
    if (this.reduced) return
    const cam = stepCamera({ m: this.cameraM, v: this.cameraV }, this.distM, this.speedMps * (rolling ? warp : 0), dt)
    this.cameraM = cam.m
    this.cameraV = cam.v
    this.animS += dt
    // the cranks turn with the legs: at the rider's cadence, and not at all once the bike stops
    this.crank += (this.cadence / 60) * TAU * dt
    if (rolling && this.speedMps > 0) this.crankOthers += (OTHERS_RPM / 60) * TAU * dt
  }

  /**
   * Where the riders are drawn on the road, m: the camera's place (it rolls a little behind the distance, eased), or the
   * distance under Reduce Motion, where the camera holds still. The grade box and the road ahead read the road here, so
   * they turn at a crest as the drawn road does, never a second before it.
   */
  get shownM(): number {
    return this.reduced ? this.distM : this.cameraM
  }

  /** The grade underfoot now, where the riders are drawn, %. */
  gradeNow(): number {
    return gradeAt(this.ride.grade, this.shownM)
  }

  /** The road's shape for this frame (bridges kept level). */
  private shape(): RoadShape {
    if (this.reduced) return FLAT_ROAD
    const level: LevelSpan[] = this.bridgeM === null ? [] : [{ fromM: this.bridgeM - 8, toM: this.bridgeM + 16 }]
    return rideRoad(this.ride.grade, this.world, this.cameraM, level)
  }

  /** Metres along the road at a grid x. */
  mAtGrid(gx: number): number {
    return this.cameraM + (gx / ART_K - RIDER_ART_X) / PX_PER_M
  }

  /** The grid x of a place on the road, m. */
  gridOf(m: number): number {
    return (RIDER_ART_X + (m - this.cameraM) * PX_PER_M) * ART_K
  }

  /** The top of the road at a grid x, on the grid. */
  roadTop(gx: number): number {
    const road = this.road ?? this.shape()
    return Math.round((ROAD_BASE - road.height(this.mAtGrid(gx)) - ART_CROP) * ART_K)
  }

  /** How far the drawn road leans at a grid x, rad (positive uphill): a rider on it leans with it. */
  roadTilt(gx: number): number {
    const road = this.road ?? this.shape()
    return Math.atan(shapeSlope(road, this.mAtGrid(gx)))
  }

  /** The art camera's left edge in art px along the world (for pokeHog's own layers' parallax). */
  get camArtPx(): number {
    return this.cameraM * PX_PER_M - RIDER_ART_X
  }

  /** The Pixel Road's frame, nobody on it, onto the screen's canvas (screen pixels). */
  drawBackdrop(g: CanvasRenderingContext2D, light: RideLight): void {
    if (!this.raster || !this.image || !this.canvas) {
      this.image = new ImageData(ART_W, ART_ROWS)
      this.raster = new Raster(ART_W, ART_ROWS, new Uint32Array(this.image.data.buffer))
      this.canvas = document.createElement('canvas')
      this.canvas.width = ART_W
      this.canvas.height = ART_ROWS
    }
    this.road = this.shape()
    renderFrame(this.raster, {
      world: this.world,
      artW: ART_W,
      riderX: RIDER_ART_X,
      cameraM: this.cameraM,
      animS: this.animS,
      weather: CLEAR,
      night: light.night,
      cast: [],
      // the distance boards are pokeHog's own (game.ts drawBoards), low enough that a rider's head never cuts one
      boards: null,
      road: this.road,
      // (Chapter 6 round 2) the Sawtooth: no cabins in its pines, and above the trees for the last set
      ...(this.ride.world && this.ride.world !== 'heath' && this.ride.world !== 'pan' && this.ride.world !== 'city' ? { wild: this.ride.world === 'mountains.top' ? 'rock' as const : 'pines' as const } : {}),
      packs: light.golden ? { sunset: true } : null,
    }, this.caches)
    this.rowLum.clear()
    const c = this.canvas.getContext('2d')
    if (!c) return
    c.putImageData(this.image, 0, 0)
    g.save()
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.imageSmoothingEnabled = false
    const k = ART_K * UI
    g.drawImage(this.canvas, 0, ART_CROP, ART_W, ART_ROWS - ART_CROP, 0, 0, ART_W * k, (ART_ROWS - ART_CROP) * k)
    g.restore()
  }

  /**
   * Whether the Pixel Road's frame (as last drawn) has open ground at a grid point: field or verge, not a tree's crown or
   * trunk. pokeHog's own scenery laid "behind" the road (a river going off up the valley) goes only there, so it never
   * runs over the foot of a tree that stands in front of it.
   */
  openGround(gx: number, gy: number): boolean {
    const img = this.image
    if (!img) return true
    const ax = Math.floor(gx / ART_K), ay = Math.floor(gy / ART_K) + ART_CROP
    if (ax < 0 || ay < 0 || ax >= ART_W || ay >= ART_ROWS) return true
    // the trees' crowns and trunks are darker than the fields round them in any light (golden hour, night): a pixel
    // well under its row's middle brightness is a tree's
    const lum = (k: number) => (img.data[k] ?? 0) * 0.3 + (img.data[k + 1] ?? 0) * 0.59 + (img.data[k + 2] ?? 0) * 0.11
    let mid = this.rowLum.get(ay)
    if (mid === undefined) {
      const row: number[] = []
      for (let x = 0; x < ART_W; x++) row.push(lum((ay * ART_W + x) * 4))
      row.sort((a, b) => a - b)
      mid = row[row.length >> 1] ?? 0
      this.rowLum.set(ay, mid)
    }
    return lum((ay * ART_W + ax) * 4) >= mid * 0.85
  }
  /** Each art row's middle brightness in the frame last drawn (openGround), cleared as each frame is drawn. */
  private rowLum = new Map<number, number>()

  /** The road ahead, every `stepM` for `spanM`, level past `leftM` metres from here (where the ride ends). */
  ahead(spanM: number, stepM: number, leftM = Infinity): AheadPoint[] {
    return roadAheadOf(this.ride.grade, this.shownM, spanM, stepM, this.shownM + leftM)
  }
}
