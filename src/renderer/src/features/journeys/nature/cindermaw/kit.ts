import * as THREE from 'three'
import type { Cover } from '@core/nature'
import type { CountryKit } from '../kits'
import { cellPicture } from './cells'
import { IslandExtras } from './extras'
import { IslandFlora } from './flora'
import { islandGround, type IslandUniforms } from './ground'

/** What Cindermaw Island draws in place of a mountain country's ground and plants. */
export function cindermawKit(): CountryKit {
  const own: IslandUniforms = { cover: { value: null }, cells: { value: cellPicture() }, glow: { value: 1.2 }, seconds: { value: 0 } }
  return {
    ground: (u, ground, mirror) => islandGround(u, ground, own, mirror),
    plants: (c, ask) => new IslandFlora(c.u, ask, c.mirrored),
    extras: (c) => new IslandExtras(c, own),
    covered: ({ px, n }: Cover) => {
      own.cover.value?.dispose()
      const t = new THREE.DataTexture(px as Uint8Array<ArrayBuffer>, n, n, THREE.RGBAFormat)
      t.magFilter = t.minFilter = THREE.LinearFilter
      t.needsUpdate = true
      own.cover.value = t
    },
  }
}
