import {
  FINEST, lightOn, lookAt, lownessOf, SUN_STEP_DEG, pathAt, soonest, TILE_CELLS, tileId, tileIndex, tileFrom, tilesFrom, tileSize, toCountry, type Country, type CountryHour, type CountryLook, type RoadPath, type Shade, type Tile, type TileKey,
  sunAt,
} from '@core/nature'
import * as THREE from 'three'
import { countryUniforms, sunDirection } from './country-shaders'
import { groundLook, groundMaterial, MIRROR_REACH, roadMaterial } from './ground-material'
import { KITS, type CountryKit, type Extras, type Flora, type KitContext, type RopeGrip } from './kits'
import { openLand, type LandClient } from './land-client'
import type { LandReply } from './land-server'
import { CountryPlants } from './plants-scene'
import { lakeWater, skyDome, skyUniforms, type LakeWater, type WaterUniforms } from './sky-and-water'

// A made-up country as three.js draws it: the ground in squares, the road, what
// grows, the lakes and the sky. It goes in the rider layer's own scene, under
// the same sun as the riders. Everything's placed in the country's own metres
// (x east, y up, z south of its middle) and moved into the scene as a whole.

/** What seen in a lake is on this layer too. */
const MIRRORED = 7
/** Squares asked for at once. */
const IN_FLIGHT = 28
/** Shown by now, coarse in places, on a device too slow to have it all, ms. */
const SETTLE_BY_MS = 12_000
/** On a mountain climbed on foot the ground a few metres off is most of the picture: it's waited for, this long at most, ms. */
const CLOSE_BY_MS = 45_000
/** How near, m. */
const CLOSE_M = 60
/** Squares kept for the way back, and for the next lap. */
const KEEP_TILES = 900
const ROAD_CHUNKS = 40
const ROAD_STEP_M = 3
const ACROSS = [-2.75, -1.4, 0, 1.4, 2.75] as const
/** A lake's mirror picture is only taken this near it, m. */
const MIRROR_M = 2_600
/** The least of the sun left on a rider in a mountain's shadow. */
const IN_SHADE = 0.12

/** The light a road pack asks for (rider-layer's `lightUp`). */
export type CountryLight = 'day' | 'golden' | 'moon' | 'snow' | 'rain' | 'fog' | 'sandstorm' | 'meteors'

/** Overcast and what's in the air: the sky's and the haze's colours, how far you see, and the light left. */
const WEATHER: Partial<Record<CountryLight, { sky: string; haze: string; hazeM: number; sun: number; fill: number }>> = {
  snow: { sky: '#c3ccd8', haze: '#c9d2de', hazeM: 2_600, sun: 0.28, fill: 1.35 },
  rain: { sky: '#8f9aa8', haze: '#97a3b2', hazeM: 4_200, sun: 0.2, fill: 0.95 },
  fog: { sky: '#c4c9cf', haze: '#c8cdd2', hazeM: 420, sun: 0.25, fill: 1.2 },
  sandstorm: { sky: '#c79a63', haze: '#c99c66', hazeM: 700, sun: 0.35, fill: 1.1 },
}

export interface CountryLights {
  sky: string
  ground: string
  skyPower: number
  sun: string
  sunPower: number
  at: readonly [number, number, number]
}

interface Square {
  key: TileKey
  mesh: THREE.Mesh | null
  tile: Tile | null
  used: number
}

/** The light's worked out again this often along the way, m, where it moves. */
const LIGHT_STEP_M = 20
/** The land's shadows go over in this many strips, this many times. */
const SUN_STRIPS = 128
const SUN_PASSES = 6
const WHITE = new THREE.Color('#ffffff')

export class CountryScene {
  readonly group = new THREE.Group()
  readonly sky: THREE.Mesh
  private readonly u
  private readonly groundU = { snowM: { value: 0 }, tundra: { value: 0 }, grassA: { value: new THREE.Color() }, grassB: { value: new THREE.Color() } }
  private readonly skyU = skyUniforms()
  private readonly water: WaterUniforms = { mirror: { value: null }, through: { value: new THREE.Matrix4() }, mirrored: { value: 0 }, seconds: { value: 0 } }
  private readonly ground: THREE.Material
  /** The ground in a lake's mirror, and the squares of it that are in there. */
  private readonly groundMirror: THREE.Material
  private mirrored: THREE.Mesh[] = []
  private readonly road: THREE.Material
  private readonly plants: Flora
  private readonly kit: CountryKit
  private readonly extras: Extras | null
  private readonly lakes: LakeWater[] = []
  private readonly squares = new Map<number, Square>()
  private readonly byAsk = new Map<number, Square>()
  private readonly index = new THREE.BufferAttribute(tileIndex(), 1)
  private readonly roadGroup = new THREE.Group()
  private mirror: THREE.WebGLRenderTarget | null = null
  private client: LandClient | null = null
  private shade: Shade | null = null
  /** The light asked for, and the one the ground's shade is in. */
  private asked: CountryHour
  private hourHere: CountryHour
  private light: CountryLight = 'day'
  private at = { x: Infinity, y: Infinity }
  private stale = true
  private frames = 0
  private settled = false
  private readonly begun = performance.now()
  private closed = false
  private readonly place = new THREE.Vector3()
  private readonly tint = new THREE.Color()
  /** The light from below, warmed where what's underfoot glows (Extras.uplight), and its own colour. */
  private hemi: THREE.HemisphereLight | null = null
  private readonly below = new THREE.Color()
  private warmed = false

  constructor(
    readonly country: Country,
    readonly path: RoadPath,
    /** Called once there's a whole picture from where the camera is. */
    private readonly ready: () => void,
    private readonly failed: (e: unknown) => void,
    /** The light by the rider's clock (hourOfDay), kept for as long as the country's up. */
    private readonly hour: CountryHour = 'day',
  ) {
    this.asked = this.hourHere = hour
    this.u = countryUniforms(country.boxM, country.hazeBaseM)
    this.kit = KITS[country.courseId]?.() ?? {}
    const ground = this.kit.ground ?? groundMaterial
    this.ground = ground(this.u, this.groundU, false)
    this.groundMirror = ground(this.u, this.groundU, true)
    this.road = this.kit.road?.(this.u, this.skyU) ?? roadMaterial(this.u)
    this.group.matrixAutoUpdate = false
    const context: KitContext = { path, u: this.u, sky: this.skyU, groundAt: (x, y) => this.groundAt(x, y), mirrored: MIRRORED, ask: (id) => this.client?.ask({ type: 'part', id }) }
    const grow = (kind: string, i: number, j: number) => this.client?.ask({ type: 'plant', id: `${kind}/${i}/${j}`, kind, i, j })
    this.plants = this.kit.plants?.(context, grow) ?? new CountryPlants(this.u, grow, MIRRORED)
    this.extras = this.kit.extras?.(context) ?? null
    this.sky = skyDome(this.u, this.skyU)
    this.sky.layers.enable(MIRRORED)
    for (const l of country.lakes) {
      const m = lakeWater(l, this.u, this.water, this.skyU)
      this.lakes.push(m)
      this.group.add(m.mesh)
    }
    this.layRoad()
    this.group.add(this.roadGroup, this.plants.group)
    if (this.extras) this.group.add(this.extras.group)
    this.setLight('day')
    openLand(country.courseId, path, this.asked, (r) => this.heard(r), (file) => this.closed || this.extras?.file?.(file))
      .then((c) => {
        if (this.closed) return c.close()
        this.client = c
        this.stale = true
      })
      .catch((e: unknown) => {
        if (!this.closed) failed(e)
      })
  }

  private layRoad(): void {
    const { path } = this
    const chunkM = path.lapM / ROAD_CHUNKS
    const steps = Math.ceil(chunkM / ROAD_STEP_M)
    for (let c = 0; c < ROAD_CHUNKS; c++) {
      const from = pathAt(path, c * chunkM)
      const position: number[] = []
      const normal: number[] = []
      const uv: number[] = []
      const idx: number[] = []
      for (let s = 0; s <= steps; s++) {
        const m = c * chunkM + (s / steps) * chunkM
        const p = pathAt(path, m)
        const [rx, ry] = [Math.cos(p.heading), -Math.sin(p.heading)]
        const g = p.gradePct / 100
        const l = Math.hypot(g, 1)
        for (const a of ACROSS) {
          position.push(p.x + rx * a - from.x, p.z + 0.03 - Math.abs(a) * 0.012 - from.z, -(p.y + ry * a - from.y))
          normal.push((-Math.sin(p.heading) * g) / l, 1 / l, (Math.cos(p.heading) * g) / l)
          uv.push(a, m)
        }
        if (s === 0) continue
        for (let i = 0; i < ACROSS.length - 1; i++) {
          const e = (s - 1) * ACROSS.length + i
          idx.push(e, e + 1, e + ACROSS.length, e + 1, e + ACROSS.length + 1, e + ACROSS.length)
        }
      }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
      g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
      g.setIndex(idx)
      g.computeBoundingSphere()
      const mesh = new THREE.Mesh(g, this.road)
      mesh.position.set(from.x, from.z, -from.y)
      mesh.receiveShadow = true
      mesh.updateMatrix()
      mesh.matrixAutoUpdate = false
      this.roadGroup.add(mesh)
    }
  }

  private picture(px: Uint8Array<ArrayBuffer>, size: number, repeat: boolean, slant = repeat ? 4 : 8): THREE.DataTexture {
    const t = new THREE.DataTexture(px, size, size, THREE.RGBAFormat)
    t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping
    t.magFilter = THREE.LinearFilter
    t.minFilter = THREE.LinearMipmapLinearFilter
    t.generateMipmaps = true
    t.anisotropy = slant
    t.needsUpdate = true
    return t
  }

  private hollows({ hollow, m }: Shade): THREE.DataTexture {
    const t = new THREE.DataTexture(hollow as Uint8Array<ArrayBuffer>, m, m, THREE.RedFormat)
    t.magFilter = t.minFilter = THREE.LinearFilter
    t.needsUpdate = true
    return t
  }

  private heard(r: LandReply): void {
    if (this.closed) return
    if (r.type === 'failed') this.failed(new Error(r.why))
    else if (r.type === 'noise') {
      this.u.noise.value = this.picture(r.px, r.size, true)
      this.u.plain.value = this.picture(r.px, r.size, true, 1)
    }
    else if (r.type === 'light') {
      this.shade = r.shade
      this.hourHere = r.hour
      const was = lookAt(this.country, r.hour)
      this.shadedBy = { az: was.sunAz, el: was.sunEl }
      this.sunTo = null
      this.u.shade.value?.dispose()
      this.u.shade.value = this.picture(r.shade.px as Uint8Array<ArrayBuffer>, r.shade.n, false)
      this.u.hollows.value?.dispose()
      this.u.hollows.value = this.hollows(r.shade)
      this.setLight(this.light)
      this.stale = true
    } else if (r.type === 'sun') {
      if (r.hour === this.hourHere) this.sunTo = { lit: r.lit, step: 0 }
    } else if (r.type === 'part') {
      if (r.part) this.extras?.got?.(r.id, r.part, r.hour)
      this.stale = true
    } else if (r.type === 'cover') this.kit.covered?.(r.cover)
    else if (r.type === 'plant') {
      const [kind, i, j] = r.id.split('/') as [string, string, string]
      this.plants.got(kind, Number(i), Number(j), r.plants, r.hour)
    } else {
      const s = this.byAsk.get(r.id)
      this.byAsk.delete(r.id)
      this.askOn()
      if (!s) return
      const t = r.tile
      const g = new THREE.BufferGeometry()
      g.setIndex(t.index ? new THREE.BufferAttribute(t.index, 1) : this.index)
      g.setAttribute('position', new THREE.BufferAttribute(t.position, 3))
      g.setAttribute('normal', new THREE.BufferAttribute(t.normal, 4, true))
      g.setAttribute('about', new THREE.BufferAttribute(t.about, 4))
      const half = t.size / 2
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(half, (t.low + t.high) / 2, -half), Math.hypot(half * Math.SQRT2, (t.high - t.low) / 2) + 5)
      const mesh = new THREE.Mesh(g, this.ground)
      mesh.position.set(t.x, 0, -t.y)
      mesh.updateMatrix()
      mesh.matrixAutoUpdate = false
      mesh.receiveShadow = true
      mesh.visible = false
      s.mesh = mesh
      s.tile = t
      this.group.add(mesh)
      this.stale = true
    }
  }

  /** The light as it is this far along, where it moves. */
  private moved: CountryLook | null = null
  private movedAt = NaN
  /** The sun the land's shadows were last asked for with. */
  private shadedBy = { az: NaN, el: NaN }
  /** Shadows on their way over, and how far that's got. */
  private sunTo: { lit: Uint8Array; step: number } | null = null

  private get look(): CountryLook {
    return this.moved ?? lookAt(this.country, this.asked)
  }

  /** How far along the rider is. True once that's changed the light, so the lights want setting again. */
  goneTo(m: number): boolean {
    if (!this.country.moving) return false
    const at = Math.round(m / LIGHT_STEP_M) * LIGHT_STEP_M
    if (at === this.movedAt) return false
    this.movedAt = at
    return true
  }

  /** The land's shadows follow the sun, a few degrees at a time. */
  private followSun(look: CountryLook): void {
    if (!this.moved || !this.client || !this.shade || this.sunTo || this.hourHere !== this.asked) return
    const { az, el } = this.shadedBy
    if (Math.hypot((look.sunAz - az) * Math.cos((look.sunEl * Math.PI) / 180), look.sunEl - el) < SUN_STEP_DEG) return
    this.shadedBy = { az: look.sunAz, el: look.sunEl }
    this.client.ask({ type: 'sun', hour: this.asked, az: look.sunAz, el: look.sunEl, softM: Math.max(this.country.softM ?? 0, lownessOf(look) * (look.low?.softM ?? 0)) || undefined })
  }

  /** A strip of the land's shadows at a time, a little nearer to where they're going each time over: nobody sees them jump. */
  private moveShadows(): void {
    const to = this.sunTo
    const t = this.u.shade.value as THREE.DataTexture | null
    if (!to || !t || !this.shade || this.strip || this.frames % 2) return
    const { px, n } = this.shade
    const rows = Math.ceil(n / SUN_STRIPS)
    const strip = to.step % SUN_STRIPS
    const left = SUN_PASSES - Math.floor(to.step / SUN_STRIPS)
    const [from, end] = [strip * rows * n, Math.min(n, (strip + 1) * rows) * n]
    for (let k = from; k < end; k++) {
      const was = px[k * 4]!
      const d = to.lit[k]! - was
      if (d) px[k * 4] = was + (left === 1 ? d : Math.trunc(d / left))
    }
    this.strip = { from: from / n, rows: (end - from) / n, smaller: strip === SUN_STRIPS - 1 }
    if (++to.step >= SUN_STRIPS * SUN_PASSES) this.sunTo = null
  }

  /**
   * The strip as one piece, and its smaller copies only once a pass is through. Three would send it a row at a time and
   * make every smaller copy of the whole picture afresh for each strip, which showed as a slow frame every few.
   */
  private sendStrip(renderer: THREE.WebGLRenderer): void {
    const { strip } = this
    const t = this.u.shade.value
    this.strip = null
    if (!strip || !t || !this.shade) return
    const { px, n } = this.shade
    const kept = (renderer.properties.get(t) as { __webglTexture?: WebGLTexture }).__webglTexture
    // not there yet: it goes up whole, as it is by then
    if (!kept) return
    const gl = renderer.getContext() as WebGL2RenderingContext
    renderer.state.bindTexture(gl.TEXTURE_2D, kept)
    renderer.state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    renderer.state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    renderer.state.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, strip.from, n, strip.rows, gl.RGBA, gl.UNSIGNED_BYTE, px.subarray(strip.from * n * 4, (strip.from + strip.rows) * n * 4))
    if (strip.smaller) gl.generateMipmap(gl.TEXTURE_2D)
    renderer.state.unbindTexture()
  }

  get exposure(): number {
    return this.look.exposure
  }

  /** The light a road pack asks for; returns the lights for the riders' scene. */
  setLight(k: CountryLight): CountryLights {
    this.light = k
    this.warmed = false
    // the shop's own light comes first; under its weather and its moon the sun is where it is by day
    const hour = k === 'golden' ? 'golden' : k === 'day' || k === 'meteors' ? this.hour : 'day'
    if (hour !== this.asked) {
      this.asked = hour
      this.client?.ask({ type: 'light', hour })
    }
    this.moved = this.country.moving && !Number.isNaN(this.movedAt) ? lightOn(this.country.moving, this.asked, this.movedAt) : null
    const { look } = this
    this.followSun(look)
    const w = WEATHER[k]
    const moon = k === 'moon'
    groundLook(this.groundU, k === 'snow' ? { ...look, snowM: 1_250 } : look)
    const { u, skyU } = this
    u.bare.value = moon ? 1 : 0
    u.hazeCol.value.set(moon ? '#000000' : (w?.haze ?? look.haze))
    u.hazeSun.value.set(moon ? '#000000' : (w?.haze ?? look.hazeSun))
    u.hazeM.value = moon ? 1e7 : (w?.hazeM ?? look.hazeM)
    sunDirection(look, u.toSun.value)
    skyU.top.value.set(moon ? '#000000' : (w?.sky ?? look.top))
    skyU.mid.value.set(moon ? '#000000' : (w?.sky ?? look.mid))
    skyU.horizon.value.set(moon ? '#000000' : (w?.haze ?? look.horizon))
    skyU.sunCol.value.set(look.sun).multiplyScalar(moon ? 1 : w ? 0 : 1)
    skyU.cirrus.value = moon || w ? 0 : look.cirrus
    const low = w || moon ? undefined : look.low
    const lowness = low ? lownessOf(look) : 0
    skyU.low.value = lowness
    skyU.far.value.set(low?.far ?? look.horizon)
    skyU.cloud.value.set(low?.cloud ?? '#ffffff')
    skyU.cloudShade.value.set(low?.cloudShade ?? '#ffffff')
    u.deep.value.set(look.sun)
    // as a share of the sun's own colour, so it changes the light and not how much there is up high
    if (low) {
      const d = this.tint.set(low.deep)
      u.deep.value.setRGB(d.r / u.deep.value.r, d.g / u.deep.value.g, d.b / u.deep.value.b).lerp(WHITE, 1 - lowness)
    } else u.deep.value.set('#ffffff')
    this.plants.group.visible = !moon
    this.extras?.lit(look, !w && !moon)
    const at = u.toSun.value
    return {
      sky: moon ? '#8a90a0' : (w?.sky ?? look.sky),
      ground: moon ? '#1c1e24' : look.ground,
      skyPower: moon ? 0.5 : look.skyPower * (w?.fill ?? 1),
      sun: moon ? '#ffffff' : look.sun,
      sunPower: look.sunPower * (w?.sun ?? 1),
      at: [at.x, at.y, at.z],
    }
  }

  /** Where a place on the globe is here: x east and z south of the middle. */
  spot(lon: number, lat: number): { x: number; y: number } {
    return toCountry(this.country, lat, lon)
  }

  /** How much the houses crowd the road at a place, 0 to 1. */
  narrowAt(x: number, y: number): number {
    return this.country.narrow?.(x, y) ?? 0
  }

  /** The climber's hand on the rope, in a country that has one. */
  hold(at: RopeGrip | null): void {
    this.extras?.hold?.(at)
  }

  /** The rope between a team, `ties` where each is tied in, in the scene (moved into the country's metres here). Once the frame's been placed (`update`). */
  team(ties: readonly THREE.Vector3[]): void {
    if (!this.extras?.team) return
    const e = this.group.matrix.elements
    for (const t of ties) t.set((t.x - e[12]!) / e[0]!, t.y - e[13]!, t.z - e[14]!)
    this.extras.team(ties)
  }

  /** How much of the sun gets to a place past the mountains, never quite none. */
  sunOn(x: number, y: number): number {
    return this.shade ? Math.max(IN_SHADE, sunAt(this.shade, this.country.boxM, x, y)) : 1
  }

  /** The ground's height at a place from the finest square there is here, or null before there's one. */
  groundAt(x: number, y: number): number | null {
    const { boxM } = this.country
    for (let level = FINEST; level >= 0; level--) {
      const size = tileSize(boxM, level)
      const key = { level, i: Math.floor((x + boxM / 2) / size), j: Math.floor((y + boxM / 2) / size) }
      const t = this.squares.get(tileId(key))?.tile
      if (!t) continue
      const cell = size / TILE_CELLS
      const fx = Math.min(TILE_CELLS - 1e-3, Math.max(0, (x - t.x) / cell))
      const fy = Math.min(TILE_CELLS - 1e-3, Math.max(0, (y - t.y) / cell))
      const [a, b] = [Math.floor(fx), Math.floor(fy)]
      const [s, v] = [fx - a, fy - b]
      const h = (p: number, q: number) => t.position[(q * (TILE_CELLS + 1) + p) * 3 + 1]!
      return (h(a, b) * (1 - s) + h(a + 1, b) * s) * (1 - v) + (h(a, b + 1) * (1 - s) + h(a + 1, b + 1) * s) * v
    }
    return null
  }

  private ask(key: TileKey): Square {
    const id = tileId(key)
    const had = this.squares.get(id)
    if (had) return had
    const s: Square = { key, mesh: null, tile: null, used: this.frames }
    this.squares.set(id, s)
    this.byAsk.set(id, s)
    this.client!.ask({ type: 'tile', id, key })
    return s
  }

  /** The squares still to ask for, the soonest needed first. */
  private wanted: TileKey[] = []

  /** Asks for as many as the worker should have waiting. Each answer asks for the next, so a slow frame rate doesn't slow the ground too. */
  private askOn(): void {
    while (this.byAsk.size < IN_FLIGHT && this.wanted.length > 0) this.ask(this.wanted.shift()!)
  }

  /** Which squares to draw from `x`, `y`, asking for the ones that aren't here. Returns how many are missing. */
  private choose(x: number, y: number): number {
    const { boxM } = this.country
    let missing = 0
    const want: TileKey[] = []
    for (const k of tilesFrom(boxM, x, y)) for (let up = k; ; up = { level: up.level - 1, i: up.i >> 1, j: up.j >> 1 }) {
      const s = this.squares.get(tileId(up))
      if (!s) want.push(up)
      else s.used = this.frames
      if (!s?.mesh) missing++
      if (up.level === 0) break
    }
    this.wanted = soonest(boxM, x, y, want)
    this.askOn()
    if (this.wanted.length > 0) this.stale = true
    const here = (level: number, i: number, j: number) => !!this.squares.get(tileId({ level, i, j }))?.mesh
    // a square gives way to its four parts once all four are here
    const parts = (p: TileKey) => here(p.level + 1, p.i * 2, p.j * 2) && here(p.level + 1, p.i * 2 + 1, p.j * 2) && here(p.level + 1, p.i * 2, p.j * 2 + 1) && here(p.level + 1, p.i * 2 + 1, p.j * 2 + 1)
    const drawn = (reach: number) => tilesFrom(boxM, x, y, parts, reach).flatMap((k) => this.squares.get(tileId(k))?.mesh ?? [])
    for (const s of this.squares.values()) if (s.mesh) s.mesh.visible = false
    for (const m of drawn(1)) {
      m.visible = true
      m.layers.set(0)
    }
    this.mirrored = drawn(MIRROR_REACH)
    for (const m of this.mirrored) {
      if (!m.visible) m.layers.disableAll()
      m.visible = true
      m.layers.enable(MIRRORED)
    }
    if (this.squares.size > KEEP_TILES) {
      const old = [...this.squares.values()].filter((s) => s.mesh && s.used < this.frames).sort((a, b) => a.used - b.used)
      for (const s of old.slice(0, this.squares.size - KEEP_TILES)) {
        this.letGo(s)
        this.squares.delete(tileId(s.key))
      }
    }
    return missing
  }

  /** Whether all the ground round `x`, `y` is here as fine as it's drawn. */
  private closeBy(x: number, y: number): boolean {
    const { boxM } = this.country
    return tilesFrom(boxM, x, y).every((k) => tileFrom(boxM, k, x, y) > CLOSE_M || !!this.squares.get(tileId(k))?.mesh)
  }

  private letGo(s: Square): void {
    if (!s.mesh) return
    this.group.remove(s.mesh)
    // the index is every square's
    s.mesh.geometry.index = null
    s.mesh.geometry.dispose()
  }

  /**
   * Before a frame: `anchor` is the scene's middle on the globe, `eye` the camera in the scene, `amount` how much of what
   * grows a device can draw (0 to 1), `fog` the fog prank's thickness, `sunBack` undoes the riders' own shade.
   */
  update(anchor: { lon: number; lat: number; ele: number }, eye: THREE.Vector3, o: { amount: number; fog: number; sunBack: number; seconds: number }): void {
    this.frames++
    const a = this.spot(anchor.lon, anchor.lat)
    // the scene measures east at its own latitude, the country at its middle's
    const s = Math.cos((anchor.lat * Math.PI) / 180) / Math.cos((this.country.lat * Math.PI) / 180)
    this.group.matrix.makeScale(s, 1, 1).setPosition(-a.x * s, -anchor.ele, a.y)
    this.group.matrixWorldNeedsUpdate = true
    const { u } = this
    u.frame.value.set(-a.x * s, -anchor.ele, a.y, s)
    u.eye.value.copy(eye)
    u.sunBack.value = o.sunBack
    this.water.seconds.value = o.seconds
    if (o.fog > 0) {
      const clear = WEATHER[this.light]?.hazeM ?? this.look.hazeM
      u.hazeM.value = clear * (1 - o.fog) ** 2 + 60 * o.fog
      u.hazeCol.value.lerp(this.tint.set('#c8cdd2'), o.fog)
    } else if (this.fogged) this.setLight(this.light)
    this.fogged = o.fog > 0
    if (!this.client || !this.shade) return
    this.moveShadows()
    const x = eye.x / s + a.x
    const y = a.y - eye.z
    const coming = this.extras?.update({ x, y, z: eye.y + anchor.ele, seconds: o.seconds, amount: o.amount, hour: this.hourHere }) || 0
    const under = this.extras?.uplight?.()
    if (this.hemi && under && (under.much > 0.01 || this.warmed)) {
      // the country's own first time round, to go back to
      if (!this.warmed) this.below.copy(this.hemi.groundColor)
      this.warmed = under.much > 0.01
      this.hemi.groundColor.copy(this.below).lerp(under.colour, under.much)
    }
    if (this.stale || Math.hypot(x - this.at.x, y - this.at.y) > 3) {
      this.stale = false
      this.at = { x, y }
      const missing = this.choose(x, y)
      const growing = this.plants.update(x, y, o.amount, this.hourHere)
      const more = missing > 0 || growing > 0 || coming > 0
      if (more) this.stale = true
      const waited = performance.now() - this.begun
      const shown = !!this.squares.get(tileId({ level: 0, i: 0, j: 0 }))?.mesh
      const enough = !more || (waited > SETTLE_BY_MS && shown && (!this.country.onFoot || waited > CLOSE_BY_MS || this.closeBy(x, y)))
      if (enough && !this.settled && u.noise.value) {
        this.settled = true
        this.ready()
      }
    }
  }

  private fogged = false
  /** The rows of the land's shadows that have moved since they were last sent to the graphics card. */
  private strip: { from: number; rows: number; smaller: boolean } | null = null

  /** The tree's picture and the lakes' mirror, taken before the frame itself. `through` is the frame's own projection. */
  takePictures(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, mirrors: boolean): void {
    this.sendStrip(renderer)
    this.plants.takePictures(renderer)
    this.extras?.takePictures?.(renderer, scene, camera)
    this.water.mirrored.value = 0
    if (!mirrors || !this.settled) return
    const { u } = this
    const eye = u.eye.value
    const ground = u.frame.value.y
    let near: LakeWater | null = null
    let nearM = MIRROR_M
    const frustum = new THREE.Frustum().setFromProjectionMatrix(camera.projectionMatrix)
    const ball = new THREE.Sphere()
    for (const l of this.lakes) {
      l.mesh.updateWorldMatrix(true, false)
      ball.copy(l.mesh.geometry.boundingSphere!).applyMatrix4(l.mesh.matrixWorld)
      const d = ball.center.distanceTo(eye) - ball.radius
      if (d < nearM && frustum.intersectsSphere(ball)) {
        nearM = d
        near = l
      }
    }
    if (!near) return
    const level = near.mesh.position.y + ground
    if (eye.y <= level) return
    const { x: w, y: h } = renderer.getDrawingBufferSize(new THREE.Vector2())
    const [mw, mh] = [Math.ceil(w / 2), Math.ceil(h / 2)]
    this.mirror ??= new THREE.WebGLRenderTarget(mw, mh, { type: THREE.HalfFloatType })
    if (this.mirror.width !== mw || this.mirror.height !== mh) this.mirror.setSize(mw, mh)
    // only where its water is on the screen, often a sliver of it
    const { mesh, fence } = near
    const part = partSeen(camera.projectionMatrix, fence.map(([x, z]) => new THREE.Vector3(x, 0, z).applyMatrix4(mesh.matrixWorld)), mw, mh)
    if (!part) return
    this.mirror.viewport.set(part.x, part.y, part.w, part.h)
    this.mirror.scissor.copy(this.mirror.viewport)
    this.mirror.scissorTest = true
    // the country upside down under the water, seen from where the camera is
    const flip = new THREE.Matrix4().makeScale(1, -1, 1).setPosition(0, 2 * level, 0)
    const kept = this.group.matrix.clone()
    const keptFrame = u.frame.value.y
    this.group.matrix.premultiply(flip)
    this.group.matrixWorldNeedsUpdate = true
    u.frame.value.y = 2 * level - keptFrame
    u.upright.value = -1
    this.skyU.up.value = -1
    for (const l of this.lakes) l.mesh.visible = false
    const seen = new THREE.Camera()
    seen.layers.set(MIRRORED)
    seen.projectionMatrix.copy(clippedAt(part.through, level))
    seen.projectionMatrixInverse.copy(seen.projectionMatrix).invert()
    const due = renderer.shadowMap.needsUpdate
    renderer.shadowMap.needsUpdate = false
    renderer.setRenderTarget(this.mirror)
    renderer.clear()
    for (const m of this.mirrored) m.material = this.groundMirror
    renderer.render(scene, seen)
    for (const m of this.mirrored) m.material = this.ground
    renderer.setRenderTarget(null)
    renderer.shadowMap.needsUpdate = due
    for (const l of this.lakes) l.mesh.visible = true
    this.skyU.up.value = 1
    u.upright.value = 1
    u.frame.value.y = keptFrame
    this.group.matrix.copy(kept)
    this.group.matrixWorldNeedsUpdate = true
    this.water.mirror.value = this.mirror.texture
    this.water.through.value.copy(camera.projectionMatrix)
    this.water.mirrored.value = 1
  }

  /** Whether there's still something of the picture on its way. */
  waiting(): number {
    return this.settled && !this.stale ? 0 : this.byAsk.size + 1
  }

  /** The lights of the riders' scene, seen in the lakes too. */
  shareLights(...lights: THREE.Light[]): void {
    for (const l of lights) {
      l.layers.enable(MIRRORED)
      if (l instanceof THREE.HemisphereLight) this.hemi = l
    }
  }

  dispose(): void {
    this.closed = true
    this.client?.close()
    for (const s of this.squares.values()) this.letGo(s)
    this.squares.clear()
    this.plants.dispose()
    this.extras?.dispose()
    for (const m of [...this.lakes.map((l) => l.mesh), this.sky, ...this.roadGroup.children] as THREE.Mesh[]) m.geometry.dispose()
    for (const m of [...this.lakes.map((l) => l.mesh), this.sky]) (m as THREE.Mesh<THREE.BufferGeometry, THREE.Material>).material.dispose()
    this.ground.dispose()
    this.groundMirror.dispose()
    this.road.dispose()
    this.mirror?.dispose()
    this.u.noise.value?.dispose()
    this.u.plain.value?.dispose()
    this.u.shade.value?.dispose()
    this.u.hollows.value?.dispose()
    this.group.removeFromParent()
    this.sky.removeFromParent()
  }
}

/** How far past the water's edge its ripples can reach for what they show, of the whole picture. */
const RIPPLE = 0.03

/**
 * The part of a picture `w` by `h` pixels that a lake's water can be in (all of it inside `fence`, corner after corner), in
 * whole pixels, and `through` for that part alone. Null when none of it is in the picture.
 */
export function partSeen(through: THREE.Matrix4, fence: readonly THREE.Vector3[], w: number, h: number): { x: number; y: number; w: number; h: number; through: THREE.Matrix4 } | null {
  const corners = fence.map((p) => new THREE.Vector4(p.x, p.y, p.z, 1).applyMatrix4(through))
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity]
  const add = (x: number, y: number, over: number) => {
    x0 = Math.min(x0, x / over)
    x1 = Math.max(x1, x / over)
    y0 = Math.min(y0, y / over)
    y1 = Math.max(y1, y / over)
  }
  corners.forEach((p, i) => {
    const q = corners[(i + 1) % corners.length]!
    const before = 0.5
    if (p.w >= before) add(p.x, p.y, p.w)
    if (p.w < before === q.w < before) return
    // the side goes past the camera: up to where it does
    const t = (before - p.w) / (q.w - p.w)
    add(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t, before)
  })
  const px = (v: number, size: number) => Math.min(size, Math.max(0, (v * 0.5 + 0.5) * size))
  const left = Math.floor(px(x0 - RIPPLE * 2, w))
  const low = Math.floor(px(y0 - RIPPLE * 2, h))
  const wide = Math.ceil(px(x1 + RIPPLE * 2, w)) - left
  const high = Math.ceil(px(y1 + RIPPLE * 2, h)) - low
  if (!(wide > 0 && high > 0)) return null
  const [kx, ky] = [w / wide, h / high]
  const only = new THREE.Matrix4().set(kx, 0, 0, kx * (1 - (2 * left + wide) / w), 0, ky, 0, ky * (1 - (2 * low + high) / h), 0, 0, 1, 0, 0, 0, 0, 1)
  return { x: left, y: low, w: wide, h: high, through: only.multiply(through) }
}

/** `through` with everything above the height `level` cut off at its near side, for what's upside down under a lake. */
export function clippedAt(through: THREE.Matrix4, level: number): THREE.Matrix4 {
  const plane = new THREE.Vector4(0, -1, 0, level + 0.05)
  const back = through.clone().invert()
  // the plane as the projection has it, and the corner of the view furthest inside it
  const c = plane.clone().applyMatrix4(back.clone().transpose())
  const corner = new THREE.Vector4(Math.sign(c.x) || 1, Math.sign(c.y) || 1, 1, 1).applyMatrix4(back)
  const k = 2 / plane.dot(corner)
  const out = through.clone()
  const e = out.elements
  e[2] = plane.x * k - e[3]!
  e[6] = plane.y * k - e[7]!
  e[10] = plane.z * k - e[11]!
  e[14] = plane.w * k - e[15]!
  return out
}
