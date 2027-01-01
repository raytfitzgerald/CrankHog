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
import { Dive, Rise } from './giant-dive'
import { GiantMoves } from './giant-moves'
import { HEAD_Z, SIZE, type WormCarry } from './worm-carry'
import { wormNow } from './worm-now'
import { HEAD, LIT, type Strata } from './strata'

// The giant worm under the dunes at Singing Sands: the sandworm pet's own shape,
// up to nineteen times the size, laid along the way it has swum and over the
// ground there, with the desert's own sand heaped over it. It's only made for a
// rider who's crossing (finds/sandwalk-now.ts).

/** The ground it's laid over: places along it and across it. */
const ALONG = 24
const ACROSS = [-0.6, -0.3, 0, 0.3, 0.6] as const
const GRAINS = 1100
const DUST = 70
/** A longer gap between frames is taken in steps of this, s, and none is longer than the most. */
const STEP_S = 0.12
const LONGEST_S = 1.5
/** Holes in the sand it can be going through at once, how near one is to where it was to be the same one, times its size, and how long the last of its sand hangs, s. */
const HOLES = 4
const SAME = 0.45
const HANGS_S = 3.6

/** Grains in the sun and out of it, and the dust, by the hour. */
const SAND: Record<CountryHour, readonly [string, string, string]> = {
  day: ['#ffd2a0', '#e2a06a', '#f3cda6'],
  sunrise: ['#f2bd8a', '#b87a50', '#d9aa84'],
  sunset: ['#f0b67e', '#ad6c42', '#cf9a70'],
  golden: ['#f2bd8a', '#b87a50', '#d9aa84'],
}

/** The sand over it: `way` is where its line runs and which way, `lie` and `edge` the ground's height across it. */
const LAID = /* glsl */ `
uniform vec4 way[${ALONG}],lie[${ALONG}];uniform float edge[${ALONG}];uniform vec3 mounds[2];
vec3 laid(vec2 q){
  float f=clamp((${SHEET.from.toFixed(3)}-q.y)/${SHEET.long.toFixed(3)},0.,.9999)*${(ALONG - 1).toFixed(1)};
  int i=int(f);float k=fract(f);
  vec4 w=mix(way[i],way[i+1],k),l=mix(lie[i],lie[i+1],k);float e=mix(edge[i],edge[i+1],k);
  vec2 d=normalize(w.zw);
  float a=clamp((q.x+.6)/.3,0.,4.);
  float y=a<1.?mix(l.x,l.y,a):a<2.?mix(l.y,l.z,a-1.):a<3.?mix(l.z,l.w,a-2.):mix(l.w,e,a-3.);
  float h=heap(q);
  for(int j=0;j<2;j++){float off=length(q-mounds[j].xy)/.24;h=max(h,mounds[j].z*exp(-off*off)*(.8+.4*hn(q*9.)));}
  // it peters out raggedly, as blown sand does
  h-=.05*smoothstep(.13,.01,h)*hn(vec2(q.x*7.,(q.y+heapT*.5)*11.));
  return vec3(w.x+d.y*q.x,y+h-.018,w.y-d.x*q.x);
}`

/** Where it goes through the sand, in the country's metres, and since when and till when it has. */
interface Hole {
  x: number
  y: number
  z: number
  size: number
  since: number
  until: number
  /** How fast it goes along, m/s: what it has thrown up stays behind. */
  vx: number
  vz: number
}

interface Made {
  worm: Worm
  at: THREE.Vector4[]
  way: THREE.Vector4[]
  lie: THREE.Vector4[]
  edge: number[]
  clock: { value: number }
  /** The sand heaped where it came up and where it dived: where in its own line's metres, and how high. */
  mounds: { value: [THREE.Vector3, THREE.Vector3] }
  root: THREE.Group
  spray: Particles
  trash: { dispose: () => void }[]
}

export class GiantScene {
  readonly group = new THREE.Group()
  private readonly moves: GiantMoves
  private made: Made | null = null
  private asked = false
  /** Its shaders are made on the side, then it's drawn once too small to see, before it's ever there. */
  private shaders: 'none' | 'making' | 'made' | 'drawn' = 'none'
  private closed = false
  private last: number | null = null
  /** When the sand was last laid, and where the rider was if it had them. */
  private at: { t: number; m: number | undefined } | null = null
  /** How many frames the clock has stood still for: a few are only frames drawn twice. */
  private stood = 0
  /** Which point of the road the rider was by. */
  private by = -1
  private m: number | null = null
  private readonly rise = new Rise()
  private dive: Dive | null = null
  private readonly holes: Hole[] = Array.from({ length: HOLES }, () => ({ x: 0, y: 0, z: 0, size: 1, since: 0, until: -Infinity, vx: 0, vz: 0 }))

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
    this.stood = dt > 0 ? 0 : this.stood + 1
    if (!first && dt <= 0 && this.stood < 4) return
    if (sandwalkNow.state === 'away' && !this.group.visible) return
    if (!this.made) return this.make(f.amount < 0.5)
    if (this.shaders === 'made') return this.drawOnce(this.made, f)
    if (this.shaders !== 'drawn') return
    const { carry } = wormNow
    if (carry) return this.carries(this.made, f, carry, dt)
    const m = this.alongRoad(f.x, f.y)
    if (m === null || first) {
      this.group.visible = false
      wormNow.clear = true
      this.m = null
      return
    }
    const steps = Math.max(1, Math.ceil(dt / STEP_S))
    const was = this.m ?? m
    for (let i = 1; i <= steps; i++) this.moves.update(was + ((m - was) * i) / steps, sandwalkNow, f.seconds - dt * (1 - i / steps), dt / steps)
    this.m = m
    const there = this.moves.shown && this.lay(this.made, f)
    this.made.root.visible = there
    wormNow.clear = !this.moves.shown
    this.throwSand(this.made, f, there, dt === 0)
    this.group.visible = there || this.holes.some((h) => f.seconds - h.until < HANGS_S)
  }

  /** Before the frame it could first be in. */
  getReady(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): void {
    if (!this.made || this.shaders !== 'none') return
    this.shaders = 'making'
    const made = () => void (this.shaders = 'made')
    renderer.compileAsync(this.group, camera, scene).then(made, made)
  }

  private drawOnce({ root }: Made, f: ExtrasFrame): void {
    this.shaders = 'drawn'
    root.position.set(f.x, f.z, -f.y)
    root.scale.setScalar(1e-5)
    this.group.visible = root.visible = true
  }

  /** It has the rider (worm-ride.ts, which says where it is), until it goes under ahead of them. */
  private carries(g: Made, f: ExtrasFrame, carry: WormCarry, dt: number): void {
    const there = this.lay(g, f, carry)
    g.root.visible = there
    this.throwSand(g, f, there, dt === 0, dt > 0 ? carry : undefined)
    this.group.visible = true
    this.m = null
    if (!carry.done) return
    if (dt > 0 && there) {
      this.moves.follow(carry.m, carry.behind, carry.mps)
      this.dive = new Dive(g.worm.line)
    } else this.group.visible = false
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
        this.made.worm.shape(0, { rear: 0, open: 0, sink: 0 })
        wormNow.girth = this.made.worm.line.map((p) => p.w)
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
    const mounds = { value: [new THREE.Vector3(), new THREE.Vector3()] as [THREE.Vector3, THREE.Vector3] }
    const { made: w, sheet } = pourFrom('pet.sandworm', lite, () => ({ made: worm(skins), sheet: heapSheet() }))
    const sand = countryMaterial(u, {
      name: 'giant-sand',
      uniforms: { ...this.strata, worm: { value: w.line }, heapT: clock, mounds, way: { value: way }, lie: { value: lie }, edge: { value: edge } },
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
    for (const o of w.rig.root.children) {
      o.castShadow = o.receiveShadow = true
      o.frustumCulled = false
    }
    root.add(w.rig.root, heap)
    const spray = new Particles(GRAINS + DUST, false)
    return { worm: w, at: vectors(BONES), way, lie, edge, clock, mounds, root, spray, trash: [...Object.values(skins), sand, spray.obj.geometry, spray.obj.material as THREE.Material, sheet, ...w.rig.root.children.flatMap((o) => (o instanceof THREE.SkinnedMesh ? [o.geometry as THREE.BufferGeometry, o.skeleton as { dispose: () => void }] : []))] }
  }

  /** Lays it where it is now. False where there's no ground yet to lay it on. */
  private lay(g: Made, f: ExtrasFrame, carry?: WormCarry): boolean {
    const { moves } = this
    const size = carry ? SIZE : moves.size
    const behind = carry ? carry.behind : (d: number) => moves.behind(d)
    const t = f.seconds
    const [x0, y0] = behind(0)
    const base = this.c.groundAt(x0, y0)
    if (base === null) return false
    const ground = (x: number, y: number): number => ((this.c.groundAt(x, y) ?? base) - base) / size
    g.root.position.set(x0, base, -y0)
    g.root.scale.setScalar(size)
    // the sand's own shapes: pouring back off it, or left where they are on the road as it carries the rider along
    const goes = carry ? ((carry.m - (this.at?.m ?? carry.m)) / SIZE) * 2 : (t - (this.at?.t ?? t)) * 0.6
    g.clock.value = (g.clock.value + Math.min(2, Math.max(0, goes))) % 512
    this.at = { t, m: carry?.m }
    if (!moves.dive) this.dive = null
    if (carry) {
      g.worm.shape(t * 0.62, { rear: 0, open: carry.open, sink: 0 })
      carry.lay(g.worm.line)
    } else if (!this.dive) {
      g.worm.shape(t * 0.62, { rear: moves.rear, open: moves.open, sink: moves.rise ? 0 : moves.deep })
      if (moves.rise) this.rise.lay(g.worm.line, moves.rise.back)
    }
    const [came, went] = g.mounds.value
    came.set(0, 0, 0)
    went.set(0, 0, 0)
    if (moves.rise && !carry) {
      const { x, z, high } = this.rise.mound(moves.rise.stir, moves.dive?.gone ?? 0, moves.dive?.shift ?? 0)
      came.set(x, z, high)
    }
    if (moves.dive) {
      this.dive ??= new Dive(g.worm.line)
      g.worm.gape(moves.open, t * 0.62)
      this.dive.lay(g.worm.line, moves.dive.gone, moves.dive.shift)
      const { x, z, high } = this.dive.mound(moves.dive.gone, moves.dive.shift)
      went.set(x, z, high)
    }
    g.worm.line.forEach((p, i) => {
      const [x, y, dx, dy] = behind((HEAD_Z - p.z) * size)
      // its own left is north of east when it heads east
      const [ox, oy] = [x - dy * p.x * size, y + dx * p.x * size]
      g.at[i]!.set((ox - x0) / size, p.y + ground(ox, oy), -(oy - y0) / size, p.w)
    })
    g.worm.lay(g.at)
    for (let i = 0; i < ALONG; i++) {
      const [x, y, dx, dy] = behind((HEAD_Z - SHEET.from + (i / (ALONG - 1)) * SHEET.long) * size)
      g.way[i]!.set((x - x0) / size, -(y - y0) / size, dx, -dy)
      const [a, b, c, d, e] = ACROSS.map((q) => ground(x - dy * q * size, y + dx * q * size)) as [number, number, number, number, number]
      g.lie[i]!.set(a, b, c, d)
      g.edge[i] = e
    }
    return true
  }

  /** Finds where it goes through the sand now, each the same hole as before if it's near where one was. */
  private findHoles(g: Made, seconds: number, still: boolean, carry?: WormCarry): void {
    const size = carry ? SIZE : this.moves.size
    const { line } = g.worm
    const { x: ox, y: oy, z: oz } = g.root.position
    const now = new Set<Hole>()
    const open = (x: number, y: number, z: number, vx = 0, vz = 0): void => {
      const free = this.holes.filter((h) => !now.has(h))
      const same = free.find((h) => h.until === Infinity && Math.hypot(h.x - x, h.z - z) < SAME * size)
      const hole = same ?? free.reduce((p, h) => (h.until < p.until ? h : p))
      if (!same) hole.since = still ? -Infinity : seconds
      Object.assign(hole, { x, y, z, size, vx, vz, until: Infinity })
      now.add(hole)
    }
    // where it ploughs along with the rider, off both its flanks
    if (carry) {
      const { s, out, high } = carry.bow()
      const [x, y, dx, dy] = carry.behind((carry.head - s) * size)
      const v = carry.mps * size
      if (high > 0.05)
        for (const side of [-1, 1]) {
          const [hx, hy] = [x - dy * (carry.wound(s) - 1 + side * out), y + dx * (carry.wound(s) - 1 + side * out)]
          open(hx, this.c.groundAt(hx, hy) ?? oy, -hy, dx * v, -dy * v)
        }
      return this.closeHoles(seconds, still, now)
    }
    // the sand boils where it's about to come out
    if (this.moves.rise && !this.moves.dive && line[0]!.y <= 0) {
      const [x, y, dx, dy] = this.moves.behind((HEAD_Z - this.rise.hole.z) * size)
      const [hx, hy] = [x - dy * this.rise.hole.x * size, y + dx * this.rise.hole.x * size]
      open(hx, this.c.groundAt(hx, hy) ?? oy, -hy)
    }
    for (let i = 1; i < BONES && now.size < HOLES; i++) {
      const [a, b] = [line[i - 1]!, line[i]!]
      if (a.y > 0 === b.y > 0) continue
      const q = a.y / (a.y - b.y)
      const [p, o] = [g.at[i - 1]!, g.at[i]!]
      open(ox + (p.x + (o.x - p.x) * q) * size, oy + (p.y + (o.y - p.y) * q - (a.y + (b.y - a.y) * q)) * size, oz + (p.z + (o.z - p.z) * q) * size)
    }
    this.closeHoles(seconds, still, now)
  }

  private closeHoles(seconds: number, still: boolean, but?: Set<Hole>): void {
    for (const h of this.holes) if (h.until === Infinity && !but?.has(h)) h.until = still ? -Infinity : seconds
  }

  /** Sand flung up and dust hanging wherever it breaks through; what's in the air when a hole closes comes down by itself. */
  private throwSand(g: Made, f: ExtrasFrame, there: boolean, still: boolean, carry?: WormCarry): void {
    const t = f.seconds
    if (there) this.findHoles(g, t, still, carry)
    else this.closeHoles(t, still)
    const size = wormNow.carry ? SIZE : this.moves.size
    const { line } = g.worm
    const [light, dark, haze] = SAND[f.hour]
    const { x: ox, y: oy, z: oz } = g.root.position
    for (let i = 0; i < GRAINS + DUST; i++) {
      const dust = i >= GRAINS
      const lasts = dust ? 3.4 : 1.2 + 0.8 * h3(i, 1, 1)
      const turn = t / lasts + h3(i, 2, 1)
      const age = turn - Math.floor(turn)
      const own = h3(i, Math.floor(turn) % 97, 5)
      const a = own * TAU
      const grain = 0.0028 + 0.0052 * h3(i, 5, 5) ** 2
      const fades = 0.9 * Math.min(1, (1 - age) * 5)
      if (!dust && i % 5 < 2) {
        // off its back and down, from wherever that's out of the sand
        const k = Math.floor(h3(i, Math.floor(turn) % 89, 8) * BONES)
        const p = g.at[k]!
        const up = there && line[k]!.y > 0 && i <= GRAINS * f.amount
        const away = p.w * (1 + 0.25 * age) * size
        g.spray.set(i, ox + p.x * size + Math.cos(a) * away, oy + (p.y + p.w * 0.5 - age * age * 0.95) * size, oz + p.z * size + Math.sin(a) * away, own > 0.45 ? light : dark, up ? fades : 0, up ? grain * size : 0)
        continue
      }
      const from = this.holes[i % HOLES]!
      const born = t - age * lasts
      if (born < from.since || born > from.until || (!dust && i > GRAINS * f.amount)) {
        g.spray.set(i, 0, 0, 0, haze, 0, 0)
        continue
      }
      const away = (0.1 + 0.24 * h3(i, 3, 2)) * (0.45 + age) * from.size
      const rise = (dust ? 0.02 + 0.2 * age : (0.05 + 0.32 * h3(i, 7, 3)) * 4 * age * (1 - age)) * from.size
      const since = Math.min(age * lasts, t - from.since)
      g.spray.set(i, from.x - from.vx * since + Math.cos(a) * away, from.y + rise, from.z - from.vz * since + Math.sin(a) * away, dust ? haze : own > 0.45 ? light : dark, dust ? 0.17 * Math.sin(Math.PI * age) : fades, (dust ? 0.16 + 0.26 * age : grain) * from.size)
    }
    g.spray.done()
  }

  dispose(): void {
    this.closed = true
    wormNow.girth = null
    wormNow.clear = true
    for (const t of this.made?.trash ?? []) t.dispose()
  }
}
