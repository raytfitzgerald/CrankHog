import { LENGTHS, streetAt } from '@core/nature/bristlefern-city'
import { BEACON, HARBOR, OLD_GATE, RING, SEA_ARCH, type Place } from '@core/nature/bristlefern-places'
import { CASTLE, CITY, STACKS, WRACKSPIRE } from '@core/nature/bristlefern-shape'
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
import { carts, CITY_MIDDLE, FIRE_M, housesOf, middleOf, streetTorches } from './street'
import { chimneyOf } from './houses'
import { castleFires, poleBanners } from './yards'
import { wardBanners } from './fernhallow'

// Every sight on the coast. Each is put together as the rider comes near
// enough to see it, a piece a frame so no frame waits for a castle, and stays
// for as long as the country's up.

interface Part {
  /** What to have made for it, off the page. */
  shape?: readonly [ShapeName, ...number[]]
  put: (s: Shape) => THREE.Object3D[]
  /** Drawn only from this far off, or this near, m from its place. */
  shown?: { from?: number; to?: number }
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
/** And while the view is still being made ready, when nobody can see a frame held up. */
const AT_FIRST = 8
/** What's nearer than this belongs in the first picture. */
const FIRST_M = 1_500
/** On a slow device frames are few, so each puts up as much as they would have at this rate, up to a share of its own. */
const FRAME_S = 1 / 60
const MOST = 8

const DARK: StoneLook = { name: 'dark', dark: '#24272b', light: '#4b4c4a', slate: '#14181d', moss: 0.35 }
const OLD: StoneLook = { name: 'old', dark: '#4b4a42', light: '#7f7a6a', slate: '#333333', moss: 1.1 }

const FAIR: StoneLook = { name: 'fair', dark: '#8c8371', light: '#c3b8a0', slate: '#39454f', moss: 0.3, streets: true }
const CITY_STONE: StoneLook = { name: 'city', dark: '#6f685c', light: '#a89d88', slate: '#39454f', moss: 0.55, rubble: true, streets: true }

/** A length of street is drawn in full from this near, and as it looks from a way off past it. */
const FULL_M = 190
/** What's over and along the street goes with distance. */
const LIFE_M = 460
/** A little either side, so a length never flickers between the two. */
const GIVE_M = 6

/** Fernhallow's banners: on both faces of its gates, down the court's long hall and on the wall before the keep. */
const BANNERS: readonly Hanging[] = [
  ...[-316, 92, 206].flatMap((z) => [-11.8, 11.8].flatMap((x) => [-6.75, 6.75].map((q) => ({ x, y: 21, z: z + q, turn: q < 0 ? Math.PI : 0, w: 3.4, h: 10 })))),
  ...Array.from({ length: 5 }, (_, i) => ({ x: 46.9, y: 17, z: -12 + i * 10, turn: -Math.PI / 2, w: 3, h: 9 })),
  ...[-30, -20, 20, 30].map((z) => ({ x: -52.2, y: 21, z, turn: Math.PI / 2, w: 3.4, h: 11 })),
]

/** Facing along the road: z comes back towards the rider, x is to their right. */
const alongRoad = (p: Place) => ({ x: p.x, y: p.y, z: p.z, turn: -p.heading })

export class Sites {
  readonly group = new THREE.Group()
  private readonly waiting: { site: Site; group: THREE.Group }[]
  private readonly stones = new Map<string, THREE.Material>()
  private readonly cloth = new Map<House, THREE.Material>()

  private readonly ready: { o: THREE.Object3D; group: THREE.Group }[] = []
  /** What comes and goes with how near the rider is. */
  private readonly near: { o: THREE.Object3D; site: Site; from: number; to: number }[] = []
  private making = 0
  private opening = true
  private last = -1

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
      {
        ...CASTLE, turn: 0, within: 6_000,
        parts: [
          { shape: ['fernhallowCourt'], put: (s) => [...this.built(FAIR)(s), ...this.hung('fern', BANNERS, s)] },
          { shape: ['fernhallowWard'], put: (s) => [...this.built(FAIR)(s), ...this.hung('fern', [...wardBanners(), ...poleBanners()], s)] },
          { put: () => this.fires(castleFires()), shown: { to: 900 } },
        ],
      },
      ...this.city(),
      { ...alongRoad(HARBOR), z: 0, within: 3_500, parts: [{ shape: ['harbor'], put: this.built(DARK) }] },
    ]
  }

  /** The old city: its walls and gates, and its street a length at a time. */
  private city(): Site[] {
    const stone = this.built(CITY_STONE)
    const [from, to] = [streetAt(CITY.from), streetAt(CITY.to)]
    const smoke = Array.from({ length: LENGTHS }, (_, i) => housesOf(i, () => true)).flat().flatMap((h) => {
      const at = chimneyOf(h)
      return at ? [{ x: at[0] - CITY_MIDDLE.x, y: at[1], z: at[2] + CITY_MIDDLE.y, size: 2.2 }] : []
    })
    const lit = carts().filter((c) => c.kind === 'fire').map((c) => {
      const at = streetAt(c.m, c.right)
      return { x: at.x - CITY_MIDDLE.x, y: at.z + FIRE_M, z: CITY_MIDDLE.y - at.y, size: 0.7 }
    })
    lit.push(...streetTorches().map(([x, y, z]) => ({ x: x - CITY_MIDDLE.x, y: y - 0.06, z: z + CITY_MIDDLE.y, size: 0.42 })))
    return [
      {
        ...CITY_MIDDLE, z: 0, turn: 0, within: 4_500,
        parts: [{ shape: ['cityWall'], put: stone }, { put: () => [puffs(this.u, 'smoke', smoke), ...this.fires(lit)], shown: { to: 1_500 } }],
      },
      { ...alongRoad(from), within: 4_000, parts: [{ shape: ['cityGate', 21, -8, 35], put: (s) => [...stone(s), ...this.hung('fern', [], s)] }] },
      { ...alongRoad(to), within: 4_000, parts: [{ shape: ['cityGate', 15, -46, 72], put: (s) => [...stone(s), ...this.hung('fern', [], s)] }] },
      ...Array.from({ length: LENGTHS }, (_, i) => ({ i, ...middleOf(i), turn: 0 })).flatMap(({ i, ...at }): Site[] => [
        { ...at, within: 4_000, parts: [{ shape: ['rowsBehind', i], put: stone }, { shape: ['fronts', i, 0], put: stone, shown: { from: FULL_M } }] },
        { ...at, within: LIFE_M + 60, parts: [{ shape: ['fronts', i, 1], put: stone, shown: { to: FULL_M } }, { shape: ['streetLife', i], put: stone, shown: { to: LIFE_M } }] },
      ]),
    ]
  }

  /** A piece that's ready goes up a frame, and the nearest place's next part is made when none is left. All that's near goes up at once at first. */
  build(x: number, y: number, seconds: number): void {
    for (const n of this.near) {
      const d = Math.hypot(n.site.x - x, n.site.y - y)
      const give = n.o.visible ? GIVE_M : -GIVE_M
      n.o.visible = d > n.from - give && d < n.to + give
    }
    const turns = this.last < 0 ? 1 : Math.min(MOST, Math.max(1, Math.round((seconds - this.last) / FRAME_S)))
    this.last = seconds
    const up = this.ready.splice(0, this.opening ? this.ready.length : turns)
    for (const { o, group } of up) {
      o.updateMatrix()
      o.matrixAutoUpdate = false
      group.add(o)
      o.updateMatrixWorld(true)
    }
    if (this.opening) {
      while (this.making < AT_FIRST && this.askNext(x, y, FIRST_M)) continue
      this.opening = this.making > 0 || this.ready.length > 0
    } else if (!this.ready.length && this.making < AT_ONCE) this.askNext(x, y)
  }

  /** Has the nearest place's next part made, if there's one near enough to be wanted. */
  private askNext(x: number, y: number, most = Infinity): boolean {
    let next: (typeof this.waiting)[number] | null = null
    let best = Infinity
    for (const w of this.waiting) {
      const d = Math.hypot(w.site.x - x, w.site.y - y)
      if (d < w.site.within && d < most && d < best) [next, best] = [w, d]
    }
    if (!next) return false
    const { site, group } = next
    const { shape, put, shown } = site.parts.shift()!
    if (!site.parts.length) this.waiting.splice(this.waiting.indexOf(next), 1)
    const got = (s: Shape) => {
      for (const o of put(s)) {
        this.ready.push({ o, group })
        if (shown) this.near.push({ o, site, from: shown.from ?? -Infinity, to: shown.to ?? Infinity })
      }
    }
    if (!shape) {
      got(NOTHING)
      return true
    }
    const [name, ...args] = shape
    this.making++
    this.shapes.ask((s) => {
      this.making--
      got(s)
    }, name, args)
    return true
  }
}

function shaded(m: THREE.Mesh): THREE.Mesh {
  m.castShadow = m.receiveShadow = true
  return m
}
