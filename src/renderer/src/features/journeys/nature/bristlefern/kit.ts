import type { Cover } from '@core/nature'
import { BRISTLEFERN } from '@core/nature/bristlefern'
import * as THREE from 'three'
import type { CountryKit } from '../kits'
import { CoastExtras } from './extras'
import { CoastFlora } from './flora'
import { coastGround } from './ground'
import type { CoastOwn } from './light'
import { coastRoad } from './road'

/** What Bristlefern Coast draws in place of a mountain country's ground and plants. */
export function bristlefernKit(): CountryKit {
  const own: CoastOwn = { cover: { value: null }, seconds: { value: 0 }, fire: { value: 1 } }
  const scene: { wooded: (x: number, y: number) => number } = { wooded: () => 0 }
  return {
    ground: (u, ground, mirror) => coastGround(u, ground, own, mirror),
    road: (u, sky) => coastRoad(u, sky, own.fire),
    plants: (c, ask) => new CoastFlora(c.u, ask, c.mirrored),
    extras: (c) => new CoastExtras(c, own, (x, y) => scene.wooded(x, y)),
    covered: ({ px, n }: Cover) => {
      scene.wooded = (x, y) => {
        const at = (v: number) => Math.min(n - 1, Math.max(0, Math.floor((v / BRISTLEFERN.boxM + 0.5) * n)))
        return px[(at(y) * n + at(x)) * 4]! / 255
      }
      own.cover.value?.dispose()
      const t = new THREE.DataTexture(px, n, n, THREE.RGBAFormat)
      t.magFilter = t.minFilter = THREE.LinearFilter
      t.needsUpdate = true
      own.cover.value = t
    },
  }
}
