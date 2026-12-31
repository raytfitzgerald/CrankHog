import { BEACON, HARBOR, OLD_GATE, RING, SEA_ARCH, type Place } from '@core/nature/bristlefern-places'
import { STACKS, WRACKSPIRE } from '@core/nature/bristlefern-shape'
import * as THREE from 'three'
import type { KitContext } from '../kits'
import { clothMaterial, cloths, type Hanging, type House } from './banners'
import { river, spray, waterfall } from './falls'
import { puffs, type PuffSpot } from './flames'
import type { CoastUniforms } from './light'
import { jetty, longship } from './longships'
import { Mason } from './masonry'
import { beaconTower, BEACON_FIRE_M, oldGate, stoneRing } from './ruins'
import { rockMaterial, seaArch, stackAt } from './stacks'
import { stoneMaterial, type StoneLook } from './stone'
import { wrackspire, wrackspireBridge } from './wrackspire'

// Every sight on the coast. Each is put together as the rider comes near
// enough to see it, a piece a frame so no frame waits for a castle, and stays
// for as long as the country's up.

interface Site {
  x: number
  y: number
  z: number
  /** Turned about its spot, radians to the left seen from above. */
  turn: number
  /** How near the rider comes before it's built, m. */
  within: number
  parts: (() => THREE.Object3D[])[]
}

const DARK: StoneLook = { name: 'dark', dark: '#24272b', light: '#4b4c4a', slate: '#14181d', moss: 0.35 }
const OLD: StoneLook = { name: 'old', dark: '#4b4a42', light: '#7f7a6a', slate: '#333333', moss: 1.1 }

/** Facing along the road: z comes back towards the rider, x is to their right. */
const alongRoad = (p: Place) => ({ x: p.x, y: p.y, z: p.z, turn: -p.heading })

export class Sites {
  readonly group = new THREE.Group()
  private readonly waiting: { site: Site; group: THREE.Group }[]
  private readonly stones = new Map<string, THREE.Material>()
  private readonly cloth = new Map<House, THREE.Material>()

  constructor(private readonly u: CoastUniforms, private readonly c: KitContext) {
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

  private built(m: Mason, look: StoneLook): THREE.Object3D[] {
    const made = this.stone(look)
    return m.pieces().map((g) => {
      const mesh = new THREE.Mesh(g, made)
      mesh.castShadow = mesh.receiveShadow = true
      return mesh
    })
  }

  private hung(house: House, hangings: readonly Hanging[], m: Mason): THREE.Object3D[] {
    let made = this.cloth.get(house)
    if (!made) this.cloth.set(house, (made = clothMaterial(this.c.u, this.u.seconds, house)))
    return [cloths(hangings, m.flags, made)]
  }

  private fires(spots: readonly PuffSpot[]): THREE.Object3D[] {
    return [puffs(this.u, 'fire', spots), puffs(this.u, 'smoke', spots.filter((s) => s.size > 1.5))].filter((m) => (m.geometry as THREE.InstancedBufferGeometry).instanceCount > 0)
  }

  private all(): Site[] {
    const rock = rockMaterial(this.c.u)
    const stacks = STACKS.map(([x, y], i): Site => ({ x, y, z: 0, turn: 0, within: 6_500, parts: [() => [shaded(new THREE.Mesh(stackAt(i), rock))]] }))
    const spire = wrackspireSite(this)
    return [
      { x: 0, y: 0, z: 0, turn: 0, within: Infinity, parts: [() => [...river(this.u), waterfall(this.u)], () => [puffs(this.u, 'spray', spray())]] },
      { ...SEA_ARCH, within: 5_000, parts: [() => [shaded(new THREE.Mesh(seaArch(SEA_ARCH.span, SEA_ARCH.h, SEA_ARCH.r, 4), rock))]] },
      ...stacks,
      spire,
      { ...alongRoad(OLD_GATE), within: 2_500, parts: [() => this.built(oldGate(), OLD)] },
      { x: RING.x, y: RING.y, z: RING.z, turn: 0, within: 2_500, parts: [() => this.built(stoneRing((x, z) => (this.c.groundAt(RING.x + x, RING.y - z) ?? RING.z) - RING.z), OLD)] },
      {
        x: BEACON.x, y: BEACON.y, z: BEACON.z, turn: 0, within: 4_000,
        parts: [() => this.built(beaconTower(), OLD), () => this.fires([{ x: 0, y: BEACON_FIRE_M, z: 0, size: 3.4 }])],
      },
      { ...alongRoad(HARBOR), z: 0, within: 3_500, parts: [() => this.built(harbor(), DARK)] },
    ]
  }

  /** What Wrackspire is made of; here so the materials are shared. */
  spireParts(): Site['parts'] {
    const keep = { m: null as Mason | null }
    return [
      () => this.built((keep.m = wrackspire()), DARK),
      () => this.hung('wave', [], keep.m!),
      () => {
        const m = wrackspireBridge()
        return [...this.built(m, DARK)]
      },
    ]
  }

  /** One piece of the nearest place that isn't up yet. Returns whether there was one. */
  build(x: number, y: number): boolean {
    let next: (typeof this.waiting)[number] | null = null
    let best = Infinity
    for (const w of this.waiting) {
      const d = Math.hypot(w.site.x - x, w.site.y - y)
      if (d < w.site.within && d < best) [next, best] = [w, d]
    }
    if (!next) return false
    for (const o of next.site.parts.shift()!()) {
      o.updateMatrix()
      o.matrixAutoUpdate = false
      next.group.add(o)
      o.updateMatrixWorld(true)
    }
    if (!next.site.parts.length) this.waiting.splice(this.waiting.indexOf(next), 1)
    return true
  }
}

function shaded(m: THREE.Mesh): THREE.Mesh {
  m.castShadow = m.receiveShadow = true
  return m
}

const wrackspireSite = (s: Sites): Site => ({ x: WRACKSPIRE.x, y: WRACKSPIRE.y, z: WRACKSPIRE.z, turn: 0, within: 7_000, parts: s.spireParts() })

/** Along the road from HARBOR, z back and x to the right, the water at 0. */
function harbor(): Mason {
  const m = new Mason()
  const ships = [[78, 92, 0.5, 1.2, 'green', true], [165, 118, 0.25, 1.25, 'grey', true], [62, 170, 0.9, 1.1, 'grey', false], [250, 205, -0.2, 1.3, 'green', true], [140, 250, 0.4, 1.2, 'green', true]] as const
  for (const [on, right, turn, size, stripe, sailing] of ships) longship(m, right, -on, turn, size, stripe, sailing)
  jetty(m, 52, -108, 2.2, 74)
  return m
}
