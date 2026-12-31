import type { CountryLook } from '@core/nature'
import * as THREE from 'three'
import type { Extras, ExtrasFrame, KitContext } from '../kits'
import { Animals } from './animals'
import { Crowd } from './crowd'
import { nearFires } from './firelight'
import { coastLight, setCoastLight, type CoastOwn, type CoastUniforms } from './light'
import { ShapeMaker } from './shape-client'
import { coastSea } from './sea'
import { Sites } from './sites'
import { stoneMaterial } from './stone'

const ROUND = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const
const GREENED = new THREE.Color(0.92, 1, 0.78)
/** How far one sees among the trees. */
const FOREST_M = 420

/** Everything on the coast that's neither ground nor plants. */
export class CoastExtras implements Extras {
  readonly group = new THREE.Group()
  private readonly u: CoastUniforms
  private readonly shapes = new ShapeMaker()
  private readonly sites: Sites
  private readonly animals: Animals
  private readonly crowd: Crowd

  constructor(
    c: KitContext,
    private readonly own: CoastOwn,
    /** How deep in the forest a spot is, 0 to 1. */
    private readonly wooded: (x: number, y: number) => number,
  ) {
    this.u = { ...c.u, ...c.sky, ...own, ...coastLight() }
    this.sites = new Sites(this.u, c, this.shapes)
    this.animals = new Animals(this.u, c, this.shapes)
    const robes = stoneMaterial(this.u, this.u.fire, { name: 'folk', dark: '#555', light: '#777', slate: '#333', moss: 0, streets: true, folk: { seconds: this.u.seconds } })
    this.crowd = new Crowd(this.shapes, robes)
    this.group.add(coastSea(this.u), this.sites.group, this.animals.group, this.crowd.group)
    for (const m of this.group.children) {
      m.updateMatrix()
      m.matrixAutoUpdate = false
    }
  }

  lit(look: CountryLook): void {
    setCoastLight(this.u, look)
    this.clearM = look.hazeM
    this.clear.set(look.haze)
    // greener under the leaves
    this.under.copy(this.clear).multiply(GREENED)
    // the lower the sun, the brighter a flame looks
    this.own.fire.value = look.sunEl < 20 ? 1.6 : 1
  }

  /** How clear the open air is, how thick it's been made here, and where that was last seen to. */
  private clearM = 5_000
  private readonly clear = new THREE.Color()
  private readonly under = new THREE.Color()
  private mist = -1
  private setM = 0

  /** Mist hangs under the trees: the air thickens as the road goes in among them and clears as it comes out. */
  private thicken(x: number, y: number): void {
    const { hazeM } = this.u
    const { hazeCol } = this.u
    // a prank's fog or a storm has the air just now
    if (hazeM.value !== this.setM && hazeM.value !== this.clearM) return
    let deep = 0
    for (const [dx, dy] of ROUND) deep += this.wooded(x + dx * 70, y + dy * 70) / ROUND.length
    const to = THREE.MathUtils.smoothstep(deep, 0.35, 0.95)
    this.mist = this.mist < 0 ? to : this.mist + (to - this.mist) * 0.02
    hazeM.value = this.setM = this.clearM / (1 + (this.clearM / FOREST_M - 1) * this.mist)
    hazeCol.value.copy(this.clear).lerp(this.under, this.mist * 0.8)
  }

  update({ x, y, seconds }: ExtrasFrame): void {
    this.thicken(x, y)
    nearFires(x, y)
    this.sites.build(x, y, seconds)
    this.animals.update(x, y, seconds)
    this.crowd.update(x, y, seconds)
    this.own.seconds.value = seconds
  }

  dispose(): void {
    this.shapes.close()
    this.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      const m = o as THREE.Mesh<THREE.BufferGeometry, THREE.Material>
      m.geometry.dispose()
      m.material.dispose()
    })
    this.own.cover.value?.dispose()
  }
}
