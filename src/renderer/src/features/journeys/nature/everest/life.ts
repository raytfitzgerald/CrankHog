import { pathAt, type RoadPath } from '@core/nature'
import { beside, TENTS } from '@core/nature/everest/blocks'
import { pick } from '@core/nature/noise'
import { Parties } from '@core/nature/everest/parties'
import * as THREE from 'three'
import type { KitContext } from '../kits'
import { People, type Person } from './people'
import { Powder } from './powder'

// The mountain with people on it: parties on the ropes, others stood about
// between the tents, and snow moving in the distance.

const ROOM = 48
const SEEN_M = 420
/** One tent in so many has somebody outside it. */
const OUT_OF = 2.2
const CLEAR_OF_WAY_M = 2.1
/** How far they come for one whole step of each leg, m. */
const STRIDE_M = 0.72
/** Turned round once they've come back this far. */
const TURNED_M = 5
const LADDER_UP_M = 0.06

interface Stood {
  m: number
  x: number
  y: number
  heading: number
  seed: number
}

function atTheTents(path: RoadPath): Stood[] {
  const tents = TENTS.map((t) => ({ ...beside(path, t.m, t.off), r: t.size / 2 }))
  const out: Stood[] = []
  TENTS.forEach((t, i) => {
    if (pick(i, 81) > 1 / OUT_OF) return
    const side = Math.sign(t.off)
    const off = side * Math.max(CLEAR_OF_WAY_M, Math.abs(t.off) - t.size / 2 - 0.9)
    const p = beside(path, t.m + (pick(i, 82) - 0.5) * 2, off)
    const pair = pick(i, 83) < 0.45
    const turn = pick(i, 84) * Math.PI * 2
    for (let k = 0; k < (pair ? 2 : 1); k++) {
      // two talking stand and face each other
      const [x, y] = k ? [p.x + Math.sin(turn) * 1.05, p.y + Math.cos(turn) * 1.05] : [p.x, p.y]
      const way = pathAt(path, t.m)
      const over = Math.abs((x - way.x) * Math.cos(way.heading) - (y - way.y) * Math.sin(way.heading))
      if (over < CLEAR_OF_WAY_M - 0.1 || tents.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + 0.4)) continue
      out.push({ m: t.m, x, y, heading: k ? turn + Math.PI : turn, seed: i * 2 + k + 500 })
    }
  })
  return out
}

export class Life {
  readonly group = new THREE.Group()
  private readonly people: People
  private readonly powder: Powder
  private readonly parties = new Parties()
  /** How far ahead of the rider their rope team goes, m. */
  teamM = 0
  private readonly stood: readonly Stood[]
  private dir: 1 | -1 = 1
  /** The furthest they've come that way, to tell when they've turned round. */
  private most = 0
  private before: number | null = null

  constructor(
    private readonly c: KitContext,
    topM: number,
  ) {
    this.people = new People(c.u, ROOM)
    const top = pathAt(c.path, topM)
    this.powder = new Powder(c, { x: top.x, y: top.y, z: top.z })
    this.stood = atTheTents(c.path)
    this.group.add(this.people.mesh, this.powder.mesh)
  }

  /** `m` is how far up the way the climber is, and the camera's at `x`, `y`, `z`. */
  update(m: number, { x, y, z, seconds }: { x: number; y: number; z: number; seconds: number }): void {
    if (Math.abs(m - this.most) > 200) this.most = m
    if ((m - this.most) * this.dir > 0) this.most = m
    else if (Math.abs(m - this.most) > TURNED_M) [this.dir, this.most] = [this.dir > 0 ? -1 : 1, m]
    const dt = Math.max(0, Math.min(0.25, seconds - (this.before ?? seconds)))
    this.before = seconds
    this.parties.update(m, this.dir, dt, this.teamM)
    const { path } = this.c
    const all: Person[] = []
    for (const p of this.parties.climbers(m, this.dir, this.teamM)) {
      const way = pathAt(path, p.m)
      const at = beside(path, p.m, p.off)
      const ground = p.ladder ? way.z + LADDER_UP_M : this.c.groundAt(at.x, at.y)
      if (ground === null) continue
      const steep = Math.max(0, Math.atan(way.gradePct / 100))
      // coming down steep ground they face in, as the rider does
      const facing = p.way > 0 || steep > 0.62
      all.push({ ...at, z: ground, heading: way.heading + (facing ? 0 : Math.PI), step: ((p.walked * p.way * (facing ? 1 : -1)) / STRIDE_M) * Math.PI, going: p.going, lean: facing ? 0.1 + steep * 0.45 : 0.04, roped: 1, seed: p.seed })
    }
    for (const s of this.stood) {
      if (Math.abs(s.m - m) > SEEN_M) continue
      const ground = this.c.groundAt(s.x, s.y)
      if (ground === null) continue
      const sway = Math.sin(seconds * 0.5 + s.seed)
      all.push({ x: s.x, y: s.y, z: ground, heading: s.heading + sway * 0.12, step: s.seed, going: 0, lean: 0.03 + 0.02 * sway, roped: 0, seed: s.seed })
    }
    this.people.lay(all)
    const way = pathAt(path, m)
    this.powder.update({ x, y, z, m, heading: way.heading + (this.dir > 0 ? 0 : Math.PI), seconds })
  }

  dispose(): void {
    this.people.dispose()
    this.powder.dispose()
  }
}
