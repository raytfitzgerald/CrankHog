import { type RoadPath, LAVA_ROUTE, LavaWay, holdOf, overLava, WALK_BACK_M, type WalkSpot } from '@core/nature'
import { LAVAWALKER_KIT, type Look } from '@core/wardrobe'
import { alreadyFound, findsStore } from '../../../../finds/finds'
import { lavaWalk } from '../../../../runtime/lava-walk'
import { dressedLook, wardrobeStore } from '../../../../wardrobe/store'
import { lavaNow, SLAB_M } from './lava-now'

// Where the 3D view puts the rider while they ride over the lava (core/nature/lava-walk.ts), and what they wear for
// it. The ride itself is on the road all along: its metres are read here as metres of the way over the lava. What the
// lava does about it, the slabs and the embers, is slabs.ts's, which reads `lavaNow` (lava-now.ts).

/** The ground is read again this often: it's drawn finer as the rider comes up to it. */
const LEVEL_MS = 400

export interface LavaSpot extends WalkSpot {
  /** There's lava under the wheels, not rock or the air over it. */
  over: boolean
}

export class LavaRide {
  private levelled = 0
  private touched = false
  private suit: { from: Look; on: Look } | null = null

  constructor(
    private readonly path: RoadPath,
    private readonly groundAt: (x: number, y: number) => number | null,
  ) {
    lavaNow.way = null
    lavaNow.ground = this.ground
    lavaNow.hold = lavaNow.over = 0
  }

  static for(countryId: string, path: RoadPath, groundAt: (x: number, y: number) => number | null): LavaRide | null {
    return countryId === LAVA_ROUTE ? new LavaRide(path, groundAt) : null
  }

  private ground = (x: number, y: number): number => this.groundAt(x, y) ?? lavaNow.z

  /** Each frame: the rider's `m` metres round, drawn a moment behind the ride. Null: on the road. */
  step(m: number, now: number, dt: number): LavaSpot | null {
    const walk = lavaWalk()
    const { lapM } = this.path
    const lap = ((m % lapM) + lapM) % lapM
    const road = lavaNow
    if (walk.turnM !== null && road.way?.turnM !== walk.turnM) {
      road.way = new LavaWay(this.path, walk.turnM, this.ground)
      this.levelled = now
    }
    // the ride is back on the road a moment before the picture is, so the way is kept until the picture's there too
    else if (road.way && (lap >= WALK_BACK_M || lap < road.way.turnM - 100)) {
      road.way = null
      this.touched = false
    }
    if (road.way && now - this.levelled > LEVEL_MS) {
      this.levelled = now
      road.way.level(this.ground)
    }
    const at = road.way?.at(lap) ?? null
    const over = !!at && overLava(at.x, at.y) && at.z - this.ground(at.x, at.y) < 0.8
    if (over) this.touched = true
    road.m = lap
    road.hold += (holdOf(walk) - road.hold) * Math.min(1, dt * 1.5)
    road.over += ((over ? 1 : 0) - road.over) * Math.min(1, dt * 5)
    if (!at) return null
    at.z += SLAB_M * road.over
    road.x = at.x
    road.y = at.y
    road.z = at.z
    return { ...at, over }
  }

  /** The rider in the Lavawalker, once they've been. */
  get suited(): Look | null {
    return this.suit?.on ?? null
  }

  /** The Lavawalker from the moment the wheels touch the lava: to the end of the ride the first time, over the lava only after that. */
  look(own: Look): Look {
    const first = findsStore.getState().ride.includes('lavawalk') && !alreadyFound('lavawalk')
    if (!this.touched && !(first && this.suit)) return own
    if (this.suit?.from !== own) {
      const w = wardrobeStore.getState()
      const outfit = { ...w.worn, hat: 'hat.none', face: 'face.none', ...LAVAWALKER_KIT }
      this.suit = { from: own, on: dressedLook(outfit, w.body, w.unlocks.minutes, w.dressing) }
    }
    return this.suit.on
  }
}
