import type { RoadPath } from '@core/nature'
import type * as THREE from 'three'
import { DESERT_KIT, type Look } from '@core/wardrobe'
import { alreadyFound, findsStore } from '../../../../finds/finds'
import { sandwalkNow } from '../../../../finds/sandwalk-now'
import { dressedLook, wardrobeStore } from '../../../../wardrobe/store'
import type { RiderRig } from '../../rider/rider-rig'
import { ease, SIZE, WormCarry } from './worm-carry'
import { hookedIn, slopes, WormMate } from './worm-mate'
import { wormNow } from './worm-now'
import { WormStance } from './worm-stance'

// Where the 3D view puts the rider while the giant worm carries them (worm-carry.ts), what they wear for it, and the
// camera's place. The ride itself is on the road all along: only the picture leaves it.

/** Another place on the road all at once: it isn't theirs any more. */
const JUMP_M = 100
/** Someone up to this far ahead rides closer in, clear of its neck, m. */
const CLOSE_M = 5
const KEEPS_M = [26, 60] as const
/** The camera on its back: this far behind them, looking down this much, and swinging this far to each side this often. */
const CAM = { dist: 9.5, pitch: 15, yaw: 36, everyS: 17 } as const

export interface WormSpot {
  x: number
  y: number
  z: number
  /** Rise over run. */
  grade: number
  heading: number
}

export class WormRide {
  /** For the camera: how far on they are, 0 to 1, and its yaw and pitch in degrees and distance in metres. */
  readonly cam = { on: 0, yaw: 0, pitch: CAM.pitch, dist: CAM.dist }
  private forS = 0
  private lastM: number | null = null
  private missed = false
  private suit: { from: Look; on: Look } | null = null
  private made: { from: Look; on: Look } | null = null
  private readonly stance = new WormStance()
  private readonly mate = new WormMate()
  private readonly mateStance = new WormStance('coach')
  private mateOn = { over: 0, slope: 0 }

  constructor(
    private readonly path: RoadPath,
    private readonly groundAt: (x: number, y: number) => number | null,
    private readonly still: () => boolean,
  ) {
    wormNow.carry = null
    sandwalkNow.drawn = true
  }

  static for(countryId: string, path: RoadPath, groundAt: (x: number, y: number) => number | null, still: () => boolean): WormRide | null {
    return countryId === 'rustback-canyon' ? new WormRide(path, groundAt, still) : null
  }

  /** Each frame: the rider `m` metres on, drawn a moment behind the ride. Null: on the road, and nothing under it. */
  step(m: number, dt: number): WormSpot | null {
    const { lapM } = this.path
    const lap = ((m % lapM) + lapM) % lapM
    const jumped = this.lastM !== null && Math.abs(lap - this.lastM) > JUMP_M
    this.lastM = lap
    const { state } = sandwalkNow
    if (wormNow.carry?.done || jumped) wormNow.carry = null
    if (state !== 'riding') this.missed = false
    else if (jumped) this.missed = true
    if (!wormNow.carry && state === 'riding' && !this.missed && wormNow.girth && wormNow.clear) {
      wormNow.carry = new WormCarry(this.path, wormNow.girth)
      this.missed = true
      this.forS = 0
    }
    const { carry } = wormNow
    const { cam } = this
    cam.on = carry ? carry.stands : 0
    if (!carry) return null
    const still = this.still()
    carry.update(lap, dt, state !== 'riding', still)
    this.forS += dt
    cam.on = ease(carry.stands)
    cam.yaw = still ? -CAM.yaw * 0.6 : -CAM.yaw * Math.sin(((this.forS - 4) / CAM.everyS) * Math.PI * 2)
    const at = carry.spot()
    const ground = this.groundAt(at.x, at.y)
    if (ground === null) return null
    return { ...at, z: ground + at.over }
  }

  /** Someone else on the road, `alongM` ahead of the rider and `sideM` to their right: where it puts them, and how far up. */
  others(alongM: number, sideM: number): { alongM: number; sideM: number; up: number } {
    const { carry } = wormNow
    if (!carry) return { alongM, sideM, up: 0 }
    const [near, far] = KEEPS_M
    const pull = alongM <= CLOSE_M ? 0 : carry.clears * (1 - ease((alongM - near) / (far - near)))
    const s = (alongM + (CLOSE_M - alongM) * pull) / SIZE
    return { alongM: s * SIZE, sideM: sideM - carry.wound(s), up: carry.over(s, sideM) }
  }

  /** The coach, `gapM` ahead of the rider and `sideM` to their right: beside them on its back, and then how they stand there. */
  coach(gapM: number, sideM: number, speed: number, dt: number): { alongM: number; sideM: number; up: number; pose?: (rig: RiderRig, dt: number) => void } {
    const { carry } = wormNow
    const { state, near } = sandwalkNow
    const alongM = this.mate.step(gapM, speed, dt, carry, state === 'crossing' ? near : 0, this.still())
    if (!carry) return { alongM, sideM, up: 0, pose: this.poseMate }
    const s = alongM / SIZE
    const up = carry.over(s, sideM)
    this.mateOn = { over: up, slope: slopes(carry, alongM, sideM) }
    return { alongM, sideM: sideM - carry.wound(s), up, pose: this.poseMate }
  }

  private readonly poseMate = (rig: RiderRig, dt: number): void => {
    const { over, slope } = wormNow.carry ? this.mateOn : { over: 0, slope: 0 }
    this.mateStance.pose(rig, wormNow.carry ? hookedIn(this.mate) : 0, this.still() ? 0 : dt, over, slope)
  }

  /** Puts them on their feet on its back, the hooks in their hands. Once the rig has its own pose, each frame. */
  readonly pose = (rig: RiderRig, dt: number): void => {
    const { carry } = wormNow
    this.stance.pose(rig, carry ? ease(carry.stands) : 0, this.still() ? 0 : dt, carry ? carry.over(0) : 0)
  }

  /** The rider in the desert outfit, once they've been. */
  get suited(): Look | null {
    return this.suit?.on ?? null
  }

  /** The desert outfit from the moment it breaks out of the sand: to the end of the ride the first time, on the worm only after that. */
  look(own: Look): Look {
    const first = findsStore.getState().ride.includes('sandwalk') && !alreadyFound('sandwalk')
    const { carry } = wormNow
    const on = !!carry && (carry.stands > 0 || carry.open > 0.4 || !!this.suit)
    if (!on && !(first && this.suit)) {
      this.suit = null
      return own
    }
    this.suit = this.dress(own)
    return this.suit.on
  }

  private dress(own: Look): { from: Look; on: Look } {
    if (this.made?.from !== own) {
      const w = wardrobeStore.getState()
      const outfit = { ...w.worn, hat: 'hat.none', face: 'face.none', ...DESERT_KIT }
      this.made = { from: own, on: dressedLook(outfit, w.body, w.unlocks.minutes, w.dressing) }
    }
    return this.made
  }

  /** What the rider will wear on its back, and what they and the coach will hold, to be got ready before they're there. */
  ready(own: Look): { look: Look; held: THREE.Object3D[] } {
    return { look: this.dress(own).on, held: [...this.stance.hooks(), ...this.mateStance.hooks()] }
  }

  dispose(): void {
    wormNow.carry = null
    sandwalkNow.drawn = false
    this.stance.dispose()
    this.mateStance.dispose()
  }
}
