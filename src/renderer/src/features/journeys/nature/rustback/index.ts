import * as THREE from 'three'
import type { CountryKit, Extras } from '../kits'
import { DesertFlora } from './flora'
import { HerdScene } from './herd-scene'
import { RockScene } from './rock-scene'
import { desertGround, desertRoad, strata } from './strata'

/** The walls and river, and the animals, as one. */
function both(rock: RockScene, herds: HerdScene): Extras {
  const group = new THREE.Group()
  group.add(rock.group, herds.group)
  return {
    group,
    update: (f) => rock.update(f) + herds.update(f),
    file: (file) => rock.file(file),
    got: (id, part, hour) => rock.got(id, part, hour),
    lit: (look, plain) => rock.lit(look, plain),
    dispose: () => {
      rock.dispose()
      herds.dispose()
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
    extras: (c) => both(new RockScene(c, s), new HerdScene(c, s.bounce)),
    covered: ({ px, n }) => {
      const t = new THREE.DataTexture(px, n, n, THREE.RGBAFormat)
      t.magFilter = t.minFilter = THREE.LinearFilter
      t.needsUpdate = true
      s.cover.value?.dispose()
      s.cover.value = t
    },
  }
}
