import { BEACON, HARBOR, OLD_GATE, RING, SEA_ARCH, type Place } from '@core/nature/bristlefern-places'
import { STACKS, WRACKSPIRE } from '@core/nature/bristlefern-shape'
import * as THREE from 'three'
import type { KitContext } from '../kits'
import { clothMaterial, cloths, type Hanging, type House } from './banners'
import { river, spray, waterfall } from './falls'
import { puffs, type PuffSpot } from './flames'
import type { CoastUniforms } from './light'
import { BEACON_FIRE_M, stoneRing } from './ruins'
import type { ShapeMaker } from './shape-client'
import type { Shape, ShapeName } from './shapes'
import { rockMaterial } from './stacks'
import { stoneMaterial, type StoneLook } from './stone'

// Every sight on the coast. Each is put together as the rider comes near
// enough to see it, a piece a frame so no frame waits for a castle, and stays
// for as long as the country's up.

interface Part {
  /** What to have made for it, off the page. */
  shape?: readonly [ShapeName, ...number[]]
  put: (s: Shape) => THREE.Object3D[]
}

interface Site {
  x: number
  y: number
  z: number
  /** Turned about its spot, radians to the left seen from above. */
  turn: number
  /** How near the rider comes before it's built, m. */
  within: number
  parts: Part[]
}

const NOTHING: Shape = { pieces: [], flags: [] }
/** Shapes asked for at once: the nearest first, so a far castle never holds up a near one. */
const AT_ONCE = 2

const DARK: StoneLook = { name: 'dark', dark: '#24272b', light: '#4b4c4a', slate: '#14181d', moss: 0.35 }
const OLD: StoneLook = { name: 'old', dark: '#4b4a42', light: '#7f7a6a', slate: '#333333', moss: 1.1 }

/** Facing along the road: z comes back towards the rider, x is to their right. */
const alongRoad = (p: Place) => ({ x: p.x, y: p.y, z: p.z, turn: -p.heading })

export class Sites {
  readonly group = new THREE.Group()
  private readonly waiting: { site: Site; group: THREE.Group }[]
  private readonly stones = new Map<string, THREE.Material>()
  private readonly cloth = new Map<House, THREE.Material>()

  private readonly ready: { o: THREE.Object3D; group: THREE.Group }[] = []
  private making = 0

  constructor(private readonly u: CoastUniforms, private readonly c: KitContext, private readonly shapes: ShapeMaker) {
    this.waiting = this.all().map((site) => {
      const group = new THREE.Group()
      group.position.set(site.x, site.z, -site.y)
      group.rotation.y = site.turn
      group.updateMatrix()
      group.matrixAutoUpdate = false
      this.group.add(group)
      return { site, group }
    })
  }

  private stone(look: StoneLook): THREE.Material {
    const has = this.stones.get(look.name)
    if (has) return has
    const m = stoneMaterial(this.c.u, this.u.fire, look)
    this.stones.set(look.name, m)
    return m
  }

  private readonly built = (look: StoneLook) => (s: Shape): THREE.Object3D[] => s.pieces.map((g) => shaded(new THREE.Mesh(g, this.stone(look))))

  private hung(house: House, hangings: readonly Hanging[], s: Shape): THREE.Object3D[] {
    let made = this.cloth.get(house)
    if (!made) this.cloth.set(house, (made = clothMaterial(this.c.u, this.u.seconds, house)))
    return [cloths(hangings, s.flags, made)]
  }

  private fires(spots: readonly PuffSpot[]): THREE.Object3D[] {
    return [puffs(this.u, 'fire', spots), puffs(this.u, 'smoke', spots.filter((s) => s.size > 1.5))].filter((m) => (m.geometry as THREE.InstancedBufferGeometry).instanceCount > 0)
  }

  private all(): Site[] {
    const rock = rockMaterial(this.c.u)
    const rocks = (s: Shape) => s.pieces.map((g) => shaded(new THREE.Mesh(g, rock)))
    const ring = () => stoneRing((x, z) => (this.c.groundAt(RING.x + x, RING.y - z) ?? RING.z) - RING.z)
    return [
      { x: 0, y: 0, z: 0, turn: 0, within: Infinity, parts: [{ put: () => [...river(this.u), waterfall(this.u)] }, { put: () => [puffs(this.u, 'spray', spray())] }] },
      { ...SEA_ARCH, within: 5_000, parts: [{ shape: ['arch', SEA_ARCH.span, SEA_ARCH.h, SEA_ARCH.r], put: rocks }] },
      ...STACKS.map(([x, y], i): Site => ({ x, y, z: 0, turn: 0, within: 6_500, parts: [{ shape: ['stack', i], put: rocks }] })),
      {
        x: WRACKSPIRE.x, y: WRACKSPIRE.y, z: WRACKSPIRE.z, turn: 0, within: 7_000,
        parts: [
          { shape: ['wrackspire'], put: (s) => [...this.built(DARK)(s), ...this.hung('wave', [], s)] },
          { shape: ['wrackspireBridge'], put: this.built(DARK) },
        ],
      },
      { ...alongRoad(OLD_GATE), within: 2_500, parts: [{ shape: ['oldGate'], put: this.built(OLD) }] },
      { x: RING.x, y: RING.y, z: RING.z, turn: 0, within: 2_500, parts: [{ put: () => this.built(OLD)({ pieces: ring().pieces(), flags: [] }) }] },
      {
        x: BEACON.x, y: BEACON.y, z: BEACON.z, turn: 0, within: 4_000,
        parts: [{ shape: ['beacon'], put: this.built(OLD) }, { put: () => this.fires([{ x: 0, y: BEACON_FIRE_M, z: 0, size: 3.4 }]) }],
      },
      { ...alongRoad(HARBOR), z: 0, within: 3_500, parts: [{ shape: ['harbor'], put: this.built(DARK) }] },
    ]
  }

  /** One thing a frame: puts up a piece that's ready, else has the nearest place's next part made. */
  build(x: number, y: number): void {
    const up = this.ready.shift()
    if (up) {
      up.o.updateMatrix()
      up.o.matrixAutoUpdate = false
      up.group.add(up.o)
      up.o.updateMatrixWorld(true)
      return
    }
    if (this.making >= AT_ONCE) return
    let next: (typeof this.waiting)[number] | null = null
    let best = Infinity
    for (const w of this.waiting) {
      const d = Math.hypot(w.site.x - x, w.site.y - y)
      if (d < w.site.within && d < best) [next, best] = [w, d]
    }
    if (!next) return
    const { site, group } = next
    const { shape, put } = site.parts.shift()!
    if (!site.parts.length) this.waiting.splice(this.waiting.indexOf(next), 1)
    const got = (s: Shape) => void this.ready.push(...put(s).map((o) => ({ o, group })))
    if (!shape) return got(NOTHING)
    const [name, ...args] = shape
    this.making++
    this.shapes.ask((s) => {
      this.making--
      got(s)
    }, name, args)
  }
}

function shaded(m: THREE.Mesh): THREE.Mesh {
  m.castShadow = m.receiveShadow = true
  return m
}
