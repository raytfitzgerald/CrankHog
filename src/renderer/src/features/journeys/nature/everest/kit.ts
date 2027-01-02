import type { Cover } from '@core/nature'
import * as THREE from 'three'
import type { CountryKit, Flora } from '../kits'
import { EverestExtras } from './extras'
import { everestGround, everestTrack, type EverestOwn } from './ground'

/** Nothing grows above Base Camp. */
const bareGround = (): Flora => ({ group: new THREE.Group(), got: () => {}, update: () => 0, takePictures: () => {}, dispose: () => {} })

/** What Everest draws in place of a made-up country's ground, road and plants. */
export function everestKit(): CountryKit {
  const own: EverestOwn = { cover: { value: null }, seconds: { value: 0 } }
  return {
    ground: (u, ground, mirror) => everestGround(u, ground, own, mirror),
    road: (u) => everestTrack(u, TOP_M),
    plants: bareGround,
    extras: (c) => new EverestExtras(c, own),
    covered: ({ px, n }: Cover) => {
      own.cover.value?.dispose()
      const t = new THREE.DataTexture(px, n, n, THREE.RGBAFormat)
      t.magFilter = THREE.LinearFilter
      t.minFilter = THREE.LinearMipmapLinearFilter
      t.generateMipmaps = true
      t.needsUpdate = true
      own.cover.value = t
    },
  }
}

/** The top, m along the route. */
const TOP_M = 12_700.43
