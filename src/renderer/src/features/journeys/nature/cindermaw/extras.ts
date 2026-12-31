import * as THREE from 'three'
import type { CountryLook } from '@core/nature'
import type { Extras, ExtrasFrame, KitContext } from '../kits'
import { seaArch } from './arch'
import { IslandBeasts } from './beasts'
import { islandClouds } from './clouds'
import { islandFalls } from './falls'
import type { IslandUniforms } from './ground'
import { islandLight, setIslandLight, type AllUniforms } from './light'
import { islandWater } from './sea'
import { LavaSlabs, lavaEmbers } from './slabs'
import { lavaNow } from './lava-now'
import { islandSmoke } from './smoke'

/** The light lava throws up at a rider over it. */
const UNDER = { much: 0, colour: new THREE.Color(3.2, 0.95, 0.2) }

/** Everything on the island that's neither ground nor plants. */
export class IslandExtras implements Extras {
  readonly group = new THREE.Group()
  private readonly u: AllUniforms
  private readonly clouds: THREE.Mesh
  private readonly beasts: IslandBeasts
  private readonly slabs: LavaSlabs
  private readonly embers: ReturnType<typeof lavaEmbers>
  private glow = 1.2

  constructor(
    c: KitContext,
    private readonly own: IslandUniforms,
  ) {
    this.u = { ...c.u, ...c.sky, ...own, ...islandLight() }
    this.clouds = islandClouds(this.u)
    this.group.add(...islandWater(this.u), ...islandFalls(this.u), seaArch(c.u), this.clouds, islandSmoke(this.u))
    for (const m of this.group.children) {
      m.updateMatrix()
      m.matrixAutoUpdate = false
    }
    this.slabs = new LavaSlabs(c.u)
    this.embers = lavaEmbers(this.u)
    this.group.add(this.slabs.mesh, this.embers.mesh)
    this.beasts = new IslandBeasts(this.u, c.groundAt)
    this.group.add(this.beasts.group)
  }

  lit(look: CountryLook, plain: boolean): void {
    setIslandLight(this.u, look)
    this.clouds.visible = plain
    // lava's light is its own: beside a low sun it looks the brighter
    this.glow = look.sunEl < 20 ? 1.7 : 1.2
  }

  update(f: ExtrasFrame): void {
    this.own.seconds.value = f.seconds
    this.beasts.update(f)
    // the lava stirs as the rider holds the power that takes them over it, and stays lit up under them
    this.own.glow.value = this.glow * (1 + 0.45 * lavaNow.hold)
    this.slabs.update()
    this.embers.update(f)
  }

  uplight(): { much: number; colour: THREE.Color } {
    UNDER.much = 0.75 * lavaNow.over
    return UNDER
  }

  dispose(): void {
    this.beasts.dispose()
    this.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      const m = o as THREE.Mesh<THREE.BufferGeometry, THREE.Material>
      m.geometry.dispose()
      m.material.dispose()
    })
    this.own.cells.value?.dispose()
    this.own.cover.value?.dispose()
  }
}
