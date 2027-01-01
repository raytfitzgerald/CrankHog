import * as THREE from 'three'
import type { CountryKit, Extras } from '../kits'
import { DesertFlora } from './flora'
import { GiantScene } from './giant'
import { HerdScene } from './herd-scene'
import { RockScene } from './rock-scene'
import { desertGround, desertRoad, strata } from './strata'

/** The walls and river, the animals, and what's under the dunes, as one. */
function all(rock: RockScene, herds: HerdScene, giant: GiantScene): Extras {
  const group = new THREE.Group()
  group.add(rock.group, herds.group, giant.group)
  return {
    group,
    update: (f) => {
      giant.update(f)
      return rock.update(f) + herds.update(f)
    },
    file: (file) => rock.file(file),
    got: (id, part, hour) => rock.got(id, part, hour),
    takePictures: (renderer, scene, camera) => giant.getReady(renderer, scene, camera),
    lit: (look, plain) => rock.lit(look, plain),
    dispose: () => {
      rock.dispose()
      herds.dispose()
      giant.dispose()
    },
  }
}

/** How Rustback Canyon is drawn: red sand and striped rock, walls that are shapes of their own, a river, desert plants and animals. */
export function rustbackKit(): CountryKit {
  const s = strata()
  return {
    ground: (u, ground, mirror) => desertGround(u, ground, s, mirror),
    road: (u) => desertRoad(u, s),
    plants: (c, ask) => new DesertFlora(c.u, s, ask),
    extras: (c) => all(new RockScene(c, s), new HerdScene(c, s.bounce), new GiantScene(c, s)),
    covered: ({ px, n }) => {
      const t = new THREE.DataTexture(px, n, n, THREE.RGBAFormat)
      t.magFilter = t.minFilter = THREE.LinearFilter
      t.needsUpdate = true
      s.cover.value?.dispose()
      s.cover.value = t
    },
  }
}
