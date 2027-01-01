import type { CountryHour, CountryLook, Part } from '@core/nature'
import { ARCH, decodeRock, partsOf, ROCK_LEVELS, riverPieces, type Rock } from '@core/nature/rustback'
import * as THREE from 'three'
import type { Extras, ExtrasFrame, KitContext } from '../kits'
import { drawEarly } from './draw-early'
import { riverMaterial } from './river'
import { wallMaterial, type Strata } from './strata'

// The canyon's walls and buttes, the arch and the river, a stretch at a time:
// finer the nearer it is, each worked out in the worker as it's needed. The
// farthest ones are drawn eight together, less any that has a finer one up.

const FAR = ROCK_LEVELS.length - 1
const TOGETHER = 8
const IN_FLIGHT = 10
/** Kept past where a finer stretch is wanted, so riding to and fro doesn't ask for it again. */
const KEEP = 1.25
/** Chosen again each time the camera's gone this far, m. */
const EVERY_M = 4

interface Stretch {
  /** `w/<wall>/<part>` or `arch`. */
  id: string
  x: number
  y: number
  z: number
  half: number
  far: FarBatch | null
  /** Here by level; 0 is the finest. */
  mesh: (THREE.Mesh | null)[]
  hour: (CountryHour | null)[]
  shown: number
}

/** Eight stretches as one shape, their triangles written again when one of them is hidden. */
interface FarBatch {
  parts: (Part | null)[]
  hour: (CountryHour | null)[]
  stretches: Stretch[]
  mesh: THREE.Mesh | null
  hidden: string
}

const near = (level: number): number => ROCK_LEVELS[level]!.reachM

export class RockScene implements Extras {
  readonly group = new THREE.Group()
  private readonly material: THREE.Material
  private readonly thrower = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide })
  private readonly water: THREE.ShaderMaterial
  private readonly seconds = { value: 0 }
  private rock: Rock | null = null
  private stretches: Stretch[] = []
  private readonly byId = new Map<string, Stretch>()
  private batches: FarBatch[] = []
  private rivers: { mesh: THREE.Mesh | null; hour: CountryHour | null }[] = []
  private readonly asked = new Set<string>()
  private hour: CountryHour | null = null
  private at = { x: Infinity, y: Infinity }
  private stale = true
  private waiting = 1
  private readonly early: THREE.Mesh[]
  private readonly drawn: () => void

  constructor(
    private readonly c: KitContext,
    private readonly strata: Strata,
  ) {
    this.material = wallMaterial(c.u, strata)
    this.water = riverMaterial(c.u, c.sky, strata, this.seconds)
    const speck: Part = { at: [0, 0, 0], pos: new Float32Array(3), nor: new Int8Array(3), along: new Float32Array(1), about: new Uint8Array(4), index: new Uint32Array(3) }
    this.early = [this.material, this.water].map((m) => this.meshOf(speck, m))
    this.early[0]!.castShadow = true
    this.early[0]!.customDepthMaterial = this.thrower
    this.group.add(...this.early)
    this.drawn = drawEarly(this.early)
  }

  file(file: Uint8Array): void {
    const rock = (this.rock = decodeRock(file))
    const add = (id: string, x: number, y: number, z: number, half: number): Stretch => {
      const s: Stretch = { id, x, y, z, half, far: null, mesh: ROCK_LEVELS.map(() => null), hour: ROCK_LEVELS.map(() => null), shown: -1 }
      this.stretches.push(s)
      this.byId.set(id, s)
      return s
    }
    rock.walls.forEach((w, n) => {
      const parts = partsOf(w)
      let batch: FarBatch | null = null
      for (let p = 0; p < parts; p++) {
        const d = ((p + 0.5) / parts) * w.lengthM
        let i = 0
        while (i < w.count - 1 && w.along[i + 1]! < d) i++
        const s = add(`w/${n}/${p}`, w.x[i]!, w.y[i]!, w.foot[i]!, w.lengthM / parts / 2)
        if (!batch || batch.stretches.length === TOGETHER) this.batches.push((batch = { parts: [], hour: [], stretches: [], mesh: null, hidden: '' }))
        batch.stretches.push(s)
        batch.parts.push(null)
        batch.hour.push(null)
        s.far = batch
      }
    })
    add('arch', rock.arch.x, rock.arch.y, rock.arch.z, ARCH.halfM)
    this.rivers = Array.from({ length: riverPieces(rock.river) }, () => ({ mesh: null, hour: null }))
    this.stale = true
  }

  private meshOf(part: Part, material: THREE.Material): THREE.Mesh {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(part.pos.length)
    for (let i = 0; i < pos.length; i += 3) {
      pos[i] = part.pos[i]!
      pos[i + 1] = part.pos[i + 2]!
      pos[i + 2] = -part.pos[i + 1]!
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('normal', new THREE.BufferAttribute(turnedUp(part.nor), 4, true))
    g.setAttribute('along', new THREE.BufferAttribute(part.along, 1))
    g.setAttribute('about', new THREE.BufferAttribute(part.about, 4, true))
    g.setIndex(new THREE.BufferAttribute(part.index, 1))
    g.computeBoundingSphere()
    const mesh = new THREE.Mesh(g, material)
    mesh.position.set(part.at[0], part.at[2], -part.at[1])
    mesh.updateMatrix()
    mesh.matrixAutoUpdate = false
    mesh.receiveShadow = true
    return mesh
  }

  got(id: string, part: Part, hour: CountryHour): void {
    this.asked.delete(id)
    this.stale = true
    const cut = id.lastIndexOf('/')
    const level = Number(id.slice(cut + 1))
    if (id.startsWith('river/')) {
      const r = this.rivers[level]!
      this.drop(r.mesh)
      r.mesh = this.meshOf(part, this.water)
      r.mesh.renderOrder = 6
      r.hour = hour
      this.group.add(r.mesh)
      return
    }
    const s = this.byId.get(id.slice(0, cut))
    if (!s) return
    s.hour[level] = hour
    if (level === FAR && s.far) {
      const k = s.far.stretches.indexOf(s)
      s.far.parts[k] = part
      s.far.hour[k] = hour
      s.far.hidden = '?'
      return
    }
    this.drop(s.mesh[level]!)
    const mesh = (s.mesh[level] = this.meshOf(part, this.material))
    mesh.visible = false
    if (level <= 1) {
      mesh.castShadow = true
      mesh.customDepthMaterial = this.thrower
    }
    this.group.add(mesh)
  }

  private drop(mesh: THREE.Mesh | null): void {
    if (!mesh) return
    this.group.remove(mesh)
    mesh.geometry.dispose()
  }

  update(f: ExtrasFrame): number {
    this.drawn()
    this.seconds.value = f.seconds
    if (f.hour !== this.hour) {
      this.hour = f.hour
      this.stale = true
    }
    if (!this.rock) return this.waiting
    if (!this.stale && Math.hypot(f.x - this.at.x, f.y - this.at.y) < EVERY_M) return this.waiting
    this.stale = false
    this.at = { x: f.x, y: f.y }
    const wants: { id: string; d: number }[] = []
    let missing = 0
    const want = (id: string, d: number) => {
      missing++
      if (!this.asked.has(id)) wants.push({ id, d })
    }
    for (const s of this.stretches) {
      const d = Math.max(0, Math.hypot(s.x - f.x, s.y - f.y, Math.max(0, f.z - s.z - 60) * 0.7) - s.half)
      let level = 0
      while (level < FAR && d > near(level) * (s.shown >= 0 && s.shown <= level ? 1.06 : 1)) level++
      if (s.hour[level] !== this.hour) want(`${s.id}/${level}`, d + level * 20)
      // until it's here, the nearest to it there is
      let show = -1
      for (let k = 0; k <= FAR && show < 0; k++) for (const l of [level + k, level - k]) if (show < 0 && l >= 0 && l <= FAR && (l === FAR && s.far ? s.hour[l] !== null : s.mesh[l])) show = l
      if (show !== level && !s.hour[FAR] && level !== FAR && show < 0) want(`${s.id}/${FAR}`, d)
      s.shown = show
      for (let l = 0; l <= FAR; l++) {
        const m = s.mesh[l]
        if (!m) continue
        m.visible = l === show
        if (l !== show && l !== level && (l < level ? d > near(l) * KEEP + 40 : l > level + 1)) {
          this.drop(m)
          s.mesh[l] = null
          s.hour[l] = null
        }
      }
    }
    this.rivers.forEach((r, i) => {
      if (r.hour !== this.hour) want(`river/${i}`, 500)
    })
    for (const b of this.batches) this.lay(b)
    wants.sort((a, b) => a.d - b.d)
    for (const w of wants) {
      if (this.asked.size >= IN_FLIGHT) break
      this.asked.add(w.id)
      this.c.ask(w.id)
    }
    if (missing > 0) this.stale = this.asked.size < IN_FLIGHT && wants.length > 0
    return (this.waiting = missing)
  }

  /** Writes a batch's triangles again if what's hidden of it, or what's here, has changed. */
  private lay(b: FarBatch): void {
    const hidden = b.stretches.map((s) => (s.shown === FAR ? '1' : '0')).join('')
    if (hidden === b.hidden) return
    const whole = b.hidden === '?'
    b.hidden = hidden
    const here = b.parts.flatMap((p, k) => (p ? [{ p, on: hidden[k] === '1' }] : []))
    if (here.length === 0) return
    if (whole || !b.mesh) {
      this.drop(b.mesh)
      const at = here[0]!.p.at
      const points = here.reduce((n, h) => n + h.p.along.length, 0)
      const all: Part = {
        at, pos: new Float32Array(points * 3), nor: new Int8Array(points * 4), along: new Float32Array(points), about: new Uint8Array(points * 4),
        index: new Uint32Array(here.reduce((n, h) => n + h.p.index.length, 0)),
      }
      let o = 0
      for (const { p } of here) {
        for (let i = 0; i < p.pos.length; i++) all.pos[o * 3 + i] = p.pos[i]! + p.at[i % 3]! - at[i % 3]!
        all.nor.set(p.nor, o * 4)
        all.along.set(p.along, o)
        all.about.set(p.about, o * 4)
        o += p.along.length
      }
      b.mesh = this.meshOf(all, this.material)
      this.group.add(b.mesh)
    }
    const index = b.mesh.geometry.index!
    let [from, to] = [0, 0]
    for (const { p, on } of here) {
      if (on) for (let i = 0; i < p.index.length; i++) index.array[to++] = p.index[i]! + from
      from += p.along.length
    }
    index.needsUpdate = true
    b.mesh.geometry.setDrawRange(0, to)
    b.mesh.visible = to > 0
  }

  lit(look: CountryLook, plain: boolean): void {
    this.strata.bounce.value.set(look.ground).multiplyScalar(plain ? 0.17 * look.sunPower * Math.min(1, look.sunEl / 14 + 0.35) : 0.12)
  }

  dispose(): void {
    for (const m of this.early) this.drop(m)
    for (const s of this.stretches) for (const m of s.mesh) this.drop(m)
    for (const b of this.batches) this.drop(b.mesh)
    for (const r of this.rivers) this.drop(r.mesh)
    this.material.dispose()
    this.thrower.dispose()
    this.water.dispose()
    this.strata.beds.value.dispose()
  }
}

/** From x east, y north, z up to three.js's x east, y up, z south. */
function turnedUp(nor: Int8Array): Int8Array<ArrayBuffer> {
  const out = new Int8Array(nor.length)
  for (let i = 0; i < nor.length; i += 4) {
    out[i] = nor[i]!
    out[i + 1] = nor[i + 2]!
    out[i + 2] = -nor[i + 1]!
  }
  return out
}
