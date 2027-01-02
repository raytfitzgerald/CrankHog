import { topM } from '@core/nature/everest'
import { teamApartM } from '@core/nature/everest/team'
import * as THREE from 'three'
import type { Extras, ExtrasFrame, KitContext, RopeGrip } from '../kits'
import { Broken } from './broken'
import { Camps } from './camps'
import { cornice } from './cornice'
import { FarRanges } from './far'
import type { EverestOwn } from './ground'
import { Life } from './life'
import { lineMaterial, Ropes, type RopeHold } from './ropes'
import { TeamRope } from './team-rope'

/** How far along to look for where the camera is now, before looking everywhere. */
const LOOK_M = 240
const LOST_M = 120
const CORNICE_FROM_M = 11_600

/** Everything on Everest that isn't its ground. */
export class EverestExtras implements Extras {
  readonly group = new THREE.Group()
  private readonly far: FarRanges
  private readonly broken: Broken
  private readonly ropes: Ropes
  private readonly camps: Camps
  private readonly life: Life
  private readonly lip: THREE.Group
  private readonly roped: TeamRope
  private readonly lines: THREE.Material
  private readonly top: number
  private m = 0
  private readonly hand: RopeHold = { at: { value: new THREE.Vector3() }, pull: { value: new THREE.Vector3() } }

  constructor(
    private readonly c: KitContext,
    private readonly own: EverestOwn,
  ) {
    this.top = topM(c.path)
    this.lines = lineMaterial(c.u, this.hand)
    this.far = new FarRanges(c.u)
    this.broken = new Broken(c, c.path, this.top)
    this.ropes = new Ropes(c, c.path, this.top, this.lines)
    this.camps = new Camps(c, c.path, this.top, own.seconds, this.lines)
    this.life = new Life(c, this.top)
    this.lip = cornice(c.path, this.top, c.u)
    this.roped = new TeamRope(c, this.lines)
    this.group.add(this.far.group, this.broken.group, this.ropes.group, this.camps.group, this.life.group, this.lip, this.roped.mesh)
  }

  lit(): void {}

  hold(at: RopeGrip | null): void {
    if (at) this.hand.at.value.set(at.m, at.from, at.to)
    if (at) this.hand.pull.value.copy(at.pull)
    else this.hand.pull.value.set(0, 0, 0)
  }

  team(ties: readonly THREE.Vector3[]): void {
    this.roped.update(ties, teamApartM(this.c.path, this.m))
    this.life.teamM = (ties.length - 1) * teamApartM(this.c.path, this.m)
  }

  /** How far up the way is nearest. Down is the same way, so the first half of the line is all there is to look at. */
  private along(x: number, y: number): number {
    const { at, stepM } = this.c.path
    const last = Math.floor(this.top / stepM)
    const near = (a: number, b: number) => {
      let best = Infinity
      let k = 0
      for (let i = Math.max(0, a); i <= Math.min(last, b); i++) {
        const d = Math.hypot(at[i * 3]! - x, at[i * 3 + 1]! - y)
        if (d < best) [best, k] = [d, i]
      }
      return { best, m: k * stepM }
    }
    const i = Math.round(this.m / stepM)
    const w = Math.ceil(LOOK_M / stepM)
    const here = near(i - w, i + w)
    return here.best < LOST_M ? here.m : near(0, last).m
  }

  update({ x, y, z, seconds }: ExtrasFrame): void {
    this.own.seconds.value = seconds
    this.m = this.along(x, y)
    this.broken.update(this.m)
    this.ropes.update(this.m)
    this.camps.update(this.m)
    this.life.update(this.m, { x, y, z, seconds })
    this.lip.visible = this.m > CORNICE_FROM_M
  }

  dispose(): void {
    this.far.dispose()
    this.broken.dispose()
    this.ropes.dispose()
    this.camps.dispose()
    this.life.dispose()
    this.roped.dispose()
    for (const mesh of this.lip.children as THREE.Mesh[]) {
      mesh.geometry.dispose()
      ;(mesh.material as THREE.Material).dispose()
    }
    this.lines.dispose()
    this.own.cover.value?.dispose()
  }
}
