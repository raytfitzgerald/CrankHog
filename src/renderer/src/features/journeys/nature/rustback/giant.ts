import type { CountryHour } from '@core/nature'
import { SANDWALK_FROM_M, SANDWALK_TO_M } from '@core/nature/rustback/sandwalk'
import * as THREE from 'three'
import { sandwalkNow } from '../../../../finds/sandwalk-now'
import { Particles } from '../../rider/wardrobe/extras-3d/kit'
import { h3, TAU } from '../../rider/wardrobe/extras-3d/pets/math'
import { pourFrom, preparePet } from '../../rider/wardrobe/extras-3d/pets/pour'
import { BONES, HEAP, heapSheet, SHEET, worm, type Worm } from '../../rider/wardrobe/extras-3d/pets/sandworm'
import { COUNTRY_PLACE, countryMaterial } from '../country-shaders'
import type { ExtrasFrame, KitContext } from '../kits'
import { GiantMoves } from './giant-moves'
import { HEAD, LIT, type Strata } from './strata'

// The giant worm under the dunes at Singing Sands: the sandworm pet's own shape,
// up to nineteen times the size, laid along the way it has swum and over the
// ground there, with the desert's own sand heaped over it. It's only made for a
// rider who's crossing (finds/sandwalk-now.ts).

/** Where its head is along its own line, and the ground it's laid over: places along it and across it. */
const HEAD_Z = 0.7
const ALONG = 24
const ACROSS = [-0.6, -0.3, 0, 0.3, 0.6] as const
const GRAINS = 1100
const DUST = 70
/** A longer gap between frames is taken in steps of this, s, and none is longer than the most. */
const STEP_S = 0.12
const LONGEST_S = 1.5

/** Grains in the sun and out of it, and the dust, by the hour. */
const SAND: Record<CountryHour, readonly [string, string, string]> = {
  day: ['#ffd2a0', '#e2a06a', '#f3cda6'],
  sunrise: ['#f2bd8a', '#b87a50', '#d9aa84'],
  sunset: ['#f0b67e', '#ad6c42', '#cf9a70'],
  golden: ['#f2bd8a', '#b87a50', '#d9aa84'],
}

/** The sand over it: `way` is where its line runs and which way, `lie` and `edge` the ground's height across it. */
const LAID = /* glsl */ `
uniform vec4 way[${ALONG}],lie[${ALONG}];uniform float edge[${ALONG}];
vec3 laid(vec2 q){
  float f=clamp((${SHEET.from.toFixed(3)}-q.y)/${SHEET.long.toFixed(3)},0.,.9999)*${(ALONG - 1).toFixed(1)};
  int i=int(f);float k=fract(f);
  vec4 w=mix(way[i],way[i+1],k),l=mix(lie[i],lie[i+1],k);float e=mix(edge[i],edge[i+1],k);
  vec2 d=normalize(w.zw);
  float a=clamp((q.x+.6)/.3,0.,4.);
  float y=a<1.?mix(l.x,l.y,a):a<2.?mix(l.y,l.z,a-1.):a<3.?mix(l.z,l.w,a-2.):mix(l.w,e,a-3.);
  return vec3(w.x+d.y*q.x,y+heap(q)-.018,w.y-d.x*q.x);
}`

interface Made {
  worm: Worm
  at: THREE.Vector4[]
  way: THREE.Vector4[]
  lie: THREE.Vector4[]
  edge: number[]
  clock: { value: number }
  root: THREE.Group
  spray: Particles
  trash: { dispose: () => void }[]
}

export class GiantScene {
  readonly group = new THREE.Group()
  private readonly moves: GiantMoves
  private made: Made | null = null
  private asked = false
  private closed = false
  private last: number | null = null
  /** Which point of the road the rider was by. */
  private by = -1
  private m: number | null = null

  constructor(
    private readonly c: KitContext,
    private readonly strata: Strata,
  ) {
    this.moves = new GiantMoves(c.path)
    this.group.visible = false
  }

  update(f: ExtrasFrame): void {
    const dt = this.last === null ? 0 : Math.min(LONGEST_S, Math.max(0, f.seconds - this.last))
    const first = this.last === null
    this.last = f.seconds
    if (sandwalkNow.state === 'away' && !this.group.visible) return
    if (!this.made) return this.make(f.amount < 0.5)
    const m = this.alongRoad(f.x, f.y)
    if (m === null || first) {
      this.group.visible = false
      this.m = null
      return
    }
    const steps = Math.max(1, Math.ceil(dt / STEP_S))
    const was = this.m ?? m
    for (let i = 1; i <= steps; i++) this.moves.update(was + ((m - was) * i) / steps, sandwalkNow, f.seconds - dt * (1 - i / steps), dt / steps)
    this.m = m
    this.group.visible = this.moves.shown && this.lay(this.made, f)
  }

  /** How far round the road the camera is, m, or null away from the dunes. */
  private alongRoad(x: number, y: number): number | null {
    const { at, stepM, count } = this.c.path
    const far = (i: number) => (at[i * 3]! - x) ** 2 + (at[i * 3 + 1]! - y) ** 2
    const [from, to] = [Math.floor((SANDWALK_FROM_M - 300) / stepM), Math.min(count - 2, Math.ceil((SANDWALK_TO_M + 500) / stepM))]
    let [a, b] = [Math.max(from, this.by - 12), Math.min(to, this.by + 12)]
    if (this.by < 0 || far(this.by) > 60 ** 2) [a, b] = [from, to]
    let best = a
    for (let i = a; i <= b; i++) if (far(i) < far(best)) best = i
    if (far(best) > 60 ** 2) {
      this.by = -1
      return null
    }
    this.by = best
    const i = Math.max(from, best - 1)
    const [dx, dy] = [at[(best + 1) * 3]! - at[i * 3]!, at[(best + 1) * 3 + 1]! - at[i * 3 + 1]!]
    const n = Math.hypot(dx, dy) || 1
    return best * stepM + ((x - at[best * 3]!) * dx + (y - at[best * 3 + 1]!) * dy) / n
  }

  private make(lite: boolean): void {
    if (this.asked) return
    this.asked = true
    void preparePet('pet.sandworm', lite).then(() => {
      if (this.closed) return
      try {
        this.made = this.build(lite)
        this.group.add(this.made.root, this.made.spray.obj)
      } catch (e) {
        console.warn('[dunes]', e)
      }
    })
  }

  private build(lite: boolean): Made {
    const { u } = this.c
    const lit = 'reflectedLight.directDiffuse*=sunBack*deep*texture2D(shade,placeOf(vWorld).xy/boxM+.5).r;reflectedLight.indirectDiffuse+=diffuseColor.rgb*bounce*(.42-.3*normal.y);'
    const skin = (name: string, colour: string, params: THREE.MeshLambertMaterialParameters = {}) =>
      countryMaterial(
        u,
        {
          name: `giant-${name}`,
          uniforms: { bounce: this.strata.bounce },
          vertexHead: 'attribute float aocc;varying float vOcc;varying vec3 vAt;',
          vertex: 'vOcc=aocc;vAt=position;',
          head: `uniform sampler2D shade;uniform float sunBack,boxM;uniform vec3 deep,bounce;varying float vOcc;varying vec3 vAt;${COUNTRY_PLACE}`,
          colour,
          light: lit,
        },
        { vertexColors: true, ...params },
      )
    const rough = 'float ga=atan(vAt.y,vAt.x)*2.;diffuseColor.rgb*=mix(.4,1.,vOcc)*(.62+.42*fb(vec2(ga*3.,vAt.z*13.))+.34*ns(vec2(ga*17.,vAt.z*90.)));'
    const skins = {
      body: skin('hide', rough),
      petals: skin('petals', rough, { side: THREE.DoubleSide }),
      throat: skin('throat', 'diffuseColor.rgb*=mix(.35,1.,vOcc);', { side: THREE.DoubleSide }),
      teeth: skin('teeth', 'diffuseColor.rgb*=vec3(1.,.5,.12);', { emissive: '#8a3c08' }),
    }
    const vectors = (n: number) => Array.from({ length: n }, () => new THREE.Vector4())
    const [way, lie, edge, clock] = [vectors(ALONG), vectors(ALONG), new Array<number>(ALONG).fill(0), { value: 0 }]
    const { made: w, sheet } = pourFrom('pet.sandworm', lite, () => ({ made: worm(skins), sheet: heapSheet() }))
    const sand = countryMaterial(u, {
      name: 'giant-sand',
      uniforms: { ...this.strata, worm: { value: w.line }, heapT: clock, way: { value: way }, lie: { value: lie }, edge: { value: edge } },
      vertexHead: HEAP + LAID,
      vertexNormal: 'vec3 gp=laid(position.xz);objectNormal=normalize(cross(laid(position.xz+vec2(0.,.03))-gp,laid(position.xz+vec2(.03,0.))-gp));',
      vertex: 'transformed=gp;',
      head: HEAD,
      facing: /* glsl */ `
        vec3 at=placeOf(vWorld);float dist=length(vWorld-eye),rise=0.;vec3 N=normalize(vNormal);
        diffuseColor.rgb=mix(desertFloor(at.xy,dist,1.,0.,0.,rise),vec3(.30,.30,.31),bare);
        gSun=texture2D(shade,at.xy/boxM+.5).r;N=lean(N,vWorld,rise*exp(-dist/420.));normal=N;`,
      light: LIT,
    })
    const heap = new THREE.Mesh(sheet, sand)
    heap.frustumCulled = false
    heap.receiveShadow = true
    const root = new THREE.Group()
    root.add(w.rig.root, heap)
    const spray = new Particles(GRAINS + DUST, false)
    return { worm: w, at: vectors(BONES), way, lie, edge, clock, root, spray, trash: [...Object.values(skins), sand, spray.obj.geometry, spray.obj.material as THREE.Material, sheet, ...w.rig.root.children.flatMap((o) => (o instanceof THREE.SkinnedMesh ? [o.geometry as THREE.BufferGeometry, o.skeleton as { dispose: () => void }] : []))] }
  }

  /** Lays it where it is now. False where there's no ground yet to lay it on. */
  private lay(g: Made, f: ExtrasFrame): boolean {
    const { moves } = this
    const { size } = moves
    const t = f.seconds
    const [x0, y0] = moves.behind(0)
    const base = this.c.groundAt(x0, y0)
    if (base === null) return false
    const ground = (x: number, y: number): number => ((this.c.groundAt(x, y) ?? base) - base) / size
    g.root.position.set(x0, base, -y0)
    g.root.scale.setScalar(size)
    g.clock.value = (t * 0.6) % 512
    g.worm.shape(t * 0.62, { rear: moves.rear, open: moves.open, sink: moves.sink })
    g.worm.line.forEach((p, i) => {
      const [x, y, dx, dy] = moves.behind((HEAD_Z - p.z) * size)
      // its own left is north of east when it heads east
      const [ox, oy] = [x - dy * p.x * size, y + dx * p.x * size]
      g.at[i]!.set((ox - x0) / size, p.y + ground(ox, oy), -(oy - y0) / size, p.w)
    })
    g.worm.lay(g.at)
    for (let i = 0; i < ALONG; i++) {
      const [x, y, dx, dy] = moves.behind((HEAD_Z - SHEET.from + (i / (ALONG - 1)) * SHEET.long) * size)
      g.way[i]!.set((x - x0) / size, -(y - y0) / size, dx, -dy)
      const [a, b, c, d, e] = ACROSS.map((q) => ground(x - dy * q * size, y + dx * q * size)) as [number, number, number, number, number]
      g.lie[i]!.set(a, b, c, d)
      g.edge[i] = e
    }
    this.throwSand(g, f, base)
    return true
  }

  /** Sand flung up and dust hanging wherever it breaks through. */
  private throwSand(g: Made, f: ExtrasFrame, base: number): void {
    const { size } = this.moves
    const { line } = g.worm
    const through: THREE.Vector3[] = []
    for (let i = 1; i < BONES && through.length < 4; i++) {
      const [a, b] = [line[i - 1]!, line[i]!]
      if (a.y > 0 === b.y > 0) continue
      const q = a.y / (a.y - b.y)
      const [p, o] = [g.at[i - 1]!, g.at[i]!]
      through.push(new THREE.Vector3(p.x + (o.x - p.x) * q, p.y + (o.y - p.y) * q - (a.y + (b.y - a.y) * q), p.z + (o.z - p.z) * q))
    }
    /** What's out of the sand, for it to pour off. */
    const out = line.flatMap((p, i) => (p.y > 0 ? [i] : []))
    const [light, dark, haze] = SAND[f.hour]
    const t = f.seconds
    const [ox, oz] = [g.root.position.x, g.root.position.z]
    const put = (i: number, x: number, y: number, z: number, hex: string, a: number, s: number) => g.spray.set(i, ox + x * size, base + y * size, oz + z * size, hex, a, s * size)
    for (let i = 0; i < GRAINS + DUST; i++) {
      const dust = i >= GRAINS
      const pours = !dust && i % 5 < 2 && out.length > 0
      const from = through[i % 4]
      if ((!from && !pours) || (!dust && i > GRAINS * f.amount)) {
        put(i, 0, 0, 0, haze, 0, 0)
        continue
      }
      const turn = t / (dust ? 3.4 : 1.2 + 0.8 * h3(i, 1, 1)) + h3(i, 2, 1)
      const age = turn - Math.floor(turn)
      const own = h3(i, Math.floor(turn) % 97, 5)
      const a = own * TAU
      const grain = 0.0028 + 0.0052 * h3(i, 5, 5) ** 2
      const fades = 0.9 * Math.min(1, (1 - age) * 5)
      if (pours) {
        // off its back and down
        const p = g.at[out[Math.floor(h3(i, Math.floor(turn) % 89, 8) * out.length)]!]!
        const y = p.y + p.w * 0.5 - age * age * 0.95
        put(i, p.x + Math.cos(a) * p.w * (1 + 0.25 * age), y, p.z + Math.sin(a) * p.w * (1 + 0.25 * age), own > 0.45 ? light : dark, fades, grain)
        continue
      }
      const away = (0.1 + 0.24 * h3(i, 3, 2)) * (0.45 + age)
      const rise = dust ? 0.02 + 0.2 * age : (0.05 + 0.32 * h3(i, 7, 3)) * 4 * age * (1 - age)
      put(i, from!.x + Math.cos(a) * away, from!.y + rise, from!.z + Math.sin(a) * away, dust ? haze : own > 0.45 ? light : dark, dust ? 0.17 * Math.sin(Math.PI * age) : fades, dust ? 0.16 + 0.26 * age : grain)
    }
    g.spray.done()
  }

  dispose(): void {
    this.closed = true
    for (const t of this.made?.trash ?? []) t.dispose()
  }
}
