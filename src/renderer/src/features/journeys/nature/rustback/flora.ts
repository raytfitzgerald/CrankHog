import { PLANT_STRIDE, squaresNear, type CountryHour, type Scatter } from '@core/nature'
import { RUSTBACK } from '@core/nature/rustback'
import * as THREE from 'three'
import { countryMaterial, type CountryUniforms } from '../country-shaders'
import type { Flora } from '../kits'
import { boulder } from '../plant-shapes'
import { broadTree, brush, COTTONWOOD, dryTuft, JUNIPER, pricklyPear, yucca } from './desert-shapes'
import { DESERT, type Strata } from './strata'

// What grows and lies about in Rustback Canyon, a square at a time. A square's
// plants are one draw, with plainer shapes the further off it is; trees are
// themselves close by and pictures of themselves beyond. Nothing moves.

/** `lift` brightens a tree's picture, whose fine gaps have gone dark, to match the tree itself. */
const TREES = { cottonwood: { nearM: 80, most: 160, lift: 1 }, juniper: { nearM: 52, most: 160, lift: 1.15 } } as const
type Tree = keyof typeof TREES
const isTree = (kind: string): kind is Tree => kind in TREES
const KINDS = Object.keys(RUSTBACK.grows!.scatter)
/** A tree of each kind comes in this many shapes. */
const SHAPES = 2
const GATHER_EVERY_M = 6
const KEEP_M = 60
const SHOT_PX = 512

const PLACED = /* glsl */ `
  attribute vec4 pAt,pForm,pTone;uniform float reach,amount,boxM;uniform sampler2D shade;varying vec3 vTone;varying vec2 vPlace;varying float vSun;
  vec3 turned(vec3 p){
    float t=pTone.w;p=vec3(p.x*cos(t)-p.y*sin(t),p.x*sin(t)+p.y*cos(t),p.z);
    float c=cos(pForm.x),s=sin(pForm.x);return vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);}`
/** Smaller as it nears the edge of what's drawn, so nothing pops in. */
const SIZE = /* glsl */ `
  vTone=pTone.rgb;
  {vec3 w0=(modelMatrix*vec4(pAt.xyz,1.)).xyz;vSun=texture2D(shade,vec2((w0.x-frame.x)/frame.w,frame.z-w0.z)/boxM+.5).r;}
  float away=length((modelMatrix*vec4(pAt.xyz,1.)).xz-eye.xz);
  float shown=smoothstep(0.,.12,amount*(1.-smoothstep(.3,1.,away/reach))-pForm.w+.02);`
const SOLID = {
  vertexNormal: 'objectNormal=turned(normal);',
  vertex: `${SIZE}\ntransformed=turned(position*vec3(pForm.y,pForm.z,pForm.y))*pAt.w*shown+pAt.xyz;`,
}
/** Which of a tree's shapes one is: by the way it's turned, so the near ones and the pictures agree. */
const shapeOf = (turn: number): number => Math.floor(turn * 31.7) % SHAPES

interface Looks {
  /** From nearest to furthest: up to how far off a square is drawn with it, m. */
  upTo: number
  shapes: THREE.BufferGeometry[]
}

interface Square {
  mesh: THREE.Mesh<THREE.InstancedBufferGeometry> | null
  plants: Float32Array<ArrayBuffer>
  count: number
  x: number
  y: number
  shape: number
  look: number
  asked: boolean
  hour: CountryHour | null
}

export class DesertFlora implements Flora {
  readonly group = new THREE.Group()
  private readonly looks: Record<string, Looks[]>
  private readonly materials: Record<string, THREE.Material> = {}
  private readonly throwers: Record<string, THREE.Material> = {}
  private readonly amounts: Record<string, { value: number }> = {}
  private readonly squares: Record<string, Map<string, Square>> = Object.fromEntries(KINDS.map((k) => [k, new Map<string, Square>()]))
  private readonly near: { kind: Tree; shape: number; mesh: THREE.Mesh<THREE.InstancedBufferGeometry>; buffer: THREE.InstancedInterleavedBuffer }[] = []
  private readonly shots: Record<Tree, THREE.WebGLRenderTarget>
  private taken = false
  private gatheredAt = { x: Infinity, y: Infinity }
  private readonly disposables: { dispose: () => void }[] = []

  constructor(
    private readonly shared: CountryUniforms,
    strata: Strata,
    private readonly ask: (kind: string, i: number, j: number) => void,
  ) {
    const card = new THREE.BufferGeometry()
    card.setAttribute('position', new THREE.Float32BufferAttribute([-0.7, -0.05, 0, 0.7, -0.05, 0, -0.7, 1.35, 0, 0.7, 1.35, 0], 3))
    card.setAttribute('normal', new THREE.Float32BufferAttribute([-0.55, 0.35, 0.6, 0.55, 0.35, 0.6, -0.5, 0.75, 0.5, 0.5, 0.75, 0.5], 3))
    card.setIndex([0, 1, 2, 1, 3, 2])
    const always = Infinity
    this.looks = {
      cottonwood: [{ upTo: always, shapes: [card] }],
      juniper: [{ upTo: always, shapes: [card] }],
      boulder: [{ upTo: 70, shapes: [1, 2, 3].map((s) => boulder(s, 5)) }, { upTo: always, shapes: [1, 2, 3].map((s) => boulder(s, 1)) }],
      stone: [{ upTo: 12, shapes: [boulder(4, 2), boulder(5, 2)] }, { upTo: always, shapes: [boulder(4, 0), boulder(5, 0)] }],
      sage: [
        { upTo: 16, shapes: [brush(1, 80, 2), brush(2, 80, 2)] },
        { upTo: 70, shapes: [brush(1, 26, 1), brush(2, 26, 1)] },
        { upTo: always, shapes: [brush(1, 11, 0), brush(2, 11, 0)] },
      ],
      yucca: [
        { upTo: 30, shapes: [yucca(1, 70, false), pricklyPear(1, 12), yucca(2, 70, true)] },
        { upTo: always, shapes: [yucca(1, 18, false), pricklyPear(1, 5), yucca(2, 18, true)] },
      ],
      tuft: [{ upTo: 10, shapes: [dryTuft(16)] }, { upTo: always, shapes: [dryTuft(6)] }],
    }
    const uniforms = (kind: string) => ({ reach: { value: this.scatter(kind).reachM }, amount: (this.amounts[kind] = { value: 1 }) })
    const head = 'uniform float sunBack;uniform vec3 deep,bounce;varying vec3 vTone;varying vec2 vPlace;varying float vSun;'
    const light = 'reflectedLight.directDiffuse*=sunBack*deep*vSun;reflectedLight.indirectDiffuse+=diffuseColor.rgb*bounce*.45;'
    const tone = 'diffuseColor.rgb*=vTone;'
    // a leaf has no back, whichever way its triangle faces
    const leafy = 'normal=normalize(vNormal);'
    // the same rock as the walls it came off
    const stony = /* glsl */ `
      {vec3 wn=normalize(vNormal);vec2 at=vec2(vWorld.x-frame.x,frame.z-vWorld.z);float h=vWorld.y-frame.y,d=length(vWorld-eye);
      vec2 q=abs(wn.y)>.6?at:(abs(wn.x)>abs(wn.z)?vec2(at.y,h):vec2(at.x,h));
      float a=pl(q*1.7).b,b=pl(q*8.).b,own=fract(dot(vPlace,vec2(.37,.61)));
      vec3 c=mix(mix(vec3(.40,.095,.036),vec3(.62,.21,.075),own),vec3(.74,.40,.21),smoothstep(.55,.8,pl(vec2(own*30.,h*2.6+at.x*.5)).b)*.5);
      c*=.62+.45*a+.35*b;c=mix(c,vec3(.10,.045,.034),smoothstep(.56,.74,pl(q*.9+7.).a)*.5);
      diffuseColor.rgb=c*vTone;normal=lean(wn,vWorld,(b*.018+a*.09)*exp(-d/60.));}`
    const paint = (name: string, u: Record<string, { value: unknown }>, facing: string, more = '') =>
      countryMaterial(shared, { name: `desert-${name}`, uniforms: { ...strata, ...u }, vertexHead: PLACED, ...SOLID, vertex: `${SOLID.vertex}vPlace=pAt.xz;`, head: head + more, colour: tone, facing, light }, { vertexColors: true, side: THREE.DoubleSide })
    const thrower = (name: string, u: Record<string, { value: unknown }>) => {
      const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide })
      m.customProgramCacheKey = () => `desert-shadow:${name}`
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, { eye: shared.eye, frame: shared.frame, shade: shared.shade, boxM: shared.boxM }, u)
        s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform vec3 eye;uniform vec4 frame;${PLACED}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${SOLID.vertex}`)
      }
      return m
    }
    const shot = () => new THREE.WebGLRenderTarget(SHOT_PX * SHAPES, SHOT_PX, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, type: THREE.HalfFloatType })
    this.shots = { cottonwood: shot(), juniper: shot() }
    for (const kind of KINDS) {
      const u = uniforms(kind)
      if (isTree(kind)) {
        this.materials[kind] = this.pictureMaterial(kind, u, head, light)
        const material = paint(kind, u, leafy)
        const dark = thrower(kind, u)
        for (let k = 0; k < SHAPES; k++) {
          const tree = broadTree(k + (kind === 'juniper' ? 20 : 4), kind === 'juniper' ? JUNIPER(false) : COTTONWOOD(false))
          const g = this.instanced(tree, new Float32Array(TREES[kind].most * PLANT_STRIDE))
          const buffer = (g.getAttribute('pAt') as THREE.InterleavedBufferAttribute).data as THREE.InstancedInterleavedBuffer
          buffer.setUsage(THREE.DynamicDrawUsage)
          g.instanceCount = 0
          const mesh = new THREE.Mesh(g, material)
          mesh.frustumCulled = false
          mesh.castShadow = mesh.receiveShadow = true
          mesh.customDepthMaterial = dark
          this.near.push({ kind, shape: k, mesh, buffer })
          this.group.add(mesh)
          this.disposables.push(tree, g)
        }
        this.disposables.push(material, dark)
        continue
      }
      const rock = kind === 'boulder' || kind === 'stone'
      this.materials[kind] = rock ? paint('stone', u, stony, DESERT.replace('bounce;', 'notUsed;')) : paint('leaf', u, leafy)
      if (kind === 'boulder' || kind === 'sage' || kind === 'yucca') this.throwers[kind] = thrower(kind, u)
    }
    this.disposables.push(...Object.values(this.materials), ...Object.values(this.throwers), ...Object.values(this.shots), ...Object.values(this.looks).flatMap((l) => l.flatMap((s) => s.shapes)))
  }

  private scatter(kind: string): Scatter {
    return RUSTBACK.grows!.scatter[kind]!
  }

  private pictureMaterial(kind: Tree, u: Record<string, { value: unknown }>, head: string, light: string): THREE.Material {
    return countryMaterial(
      this.shared,
      {
        name: `desert-picture`,
        uniforms: { ...u, shot: { value: this.shots[kind].texture }, nearTree: { value: TREES[kind].nearM }, lift: { value: TREES[kind].lift }, bounce: { value: new THREE.Color('#5a3420') } },
        vertexHead: `${PLACED}uniform float nearTree;varying vec2 vShot;varying float vFar;`,
        vertex: `${SIZE}
          float which=mod(floor(pForm.x*31.7),${SHAPES}.);
          vShot=vec2(position.x/1.4+.5,(position.y+.05)/1.4);if(fract(pForm.x*7.)>.5)vShot.x=1.-vShot.x;vShot.x=(vShot.x+which)/${SHAPES}.;vFar=away;
          vec2 to=normalize(eye.xz-(modelMatrix*vec4(pAt.xyz,1.)).xz);
          float big=pAt.w*shown*step(nearTree,away);
          transformed=pAt.xyz+vec3(to.y*position.x*pForm.y,position.y*pForm.z,-to.x*position.x*pForm.y)*big;
          vNormal=normalize(vec3(to.y*normal.x+to.x*normal.z,normal.y,-to.x*normal.x+to.y*normal.z));`,
        head: `${head}uniform float lift;uniform sampler2D shot;varying vec2 vShot;varying float vFar;`,
        colour: /* glsl */ `
          vec4 t=texture2D(shot,vShot);
          if(t.a*(1.+vFar/420.)<.40)discard;
          diffuseColor.rgb=t.rgb/max(t.a,.05)*vTone*lift;`,
        facing: 'normal=normalize(vNormal);',
        light,
      },
      { side: THREE.DoubleSide },
    )
  }

  private instanced(base: THREE.BufferGeometry, plants: Float32Array<ArrayBuffer>): THREE.InstancedBufferGeometry {
    const g = new THREE.InstancedBufferGeometry()
    this.wear(g, base)
    const data = new THREE.InstancedInterleavedBuffer(plants, PLANT_STRIDE)
    g.setAttribute('pAt', new THREE.InterleavedBufferAttribute(data, 4, 0))
    g.setAttribute('pForm', new THREE.InterleavedBufferAttribute(data, 4, 4))
    g.setAttribute('pTone', new THREE.InterleavedBufferAttribute(data, 4, 8))
    return g
  }

  private wear(g: THREE.InstancedBufferGeometry, base: THREE.BufferGeometry): void {
    g.index = base.index
    for (const name of ['position', 'normal', 'color']) if (base.hasAttribute(name)) g.setAttribute(name, base.getAttribute(name))
  }

  got(kind: string, i: number, j: number, plants: Float32Array, hour: CountryHour): void {
    const c = this.squares[kind]?.get(`${i},${j}`)
    if (!c) return
    this.drop(c)
    const count = plants.length / PLANT_STRIDE
    // the ones that go first with distance last
    const order = Array.from({ length: count }, (_, k) => k).sort((a, b) => plants[a * PLANT_STRIDE + 7]! - plants[b * PLANT_STRIDE + 7]!)
    const own = new Float32Array(plants.length)
    let [low, high, tall] = [Infinity, -Infinity, 0]
    order.forEach((from, to) => {
      const o = to * PLANT_STRIDE
      own.set(plants.subarray(from * PLANT_STRIDE, (from + 1) * PLANT_STRIDE), o)
      // east, up, south of the square's own corner
      const [x, y, z] = [own[o]!, own[o + 1]!, own[o + 2]!]
      own[o] = x - c.x
      own[o + 1] = z
      own[o + 2] = c.y - y
      low = Math.min(low, z)
      high = Math.max(high, z)
      tall = Math.max(tall, own[o + 3]!)
    })
    Object.assign(c, { plants: own, count, asked: false, hour })
    if (isTree(kind)) this.gatheredAt.x = Infinity
    if (count === 0) return
    const looks = this.looks[kind]!
    c.look = looks.length - 1
    c.shape = Math.abs(i * 3 + j * 5 + ((i * j) >> 1))
    const { shapes } = looks[c.look]!
    const g = this.instanced(shapes[c.shape % shapes.length]!, own)
    const half = this.scatter(kind).chunkM / 2
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(half, (low + high) / 2, -half), Math.hypot(half * Math.SQRT2, (high - low) / 2) + tall * 2.2)
    const mesh = new THREE.Mesh(g, this.materials[kind])
    mesh.position.set(c.x, 0, -c.y)
    mesh.updateMatrix()
    mesh.matrixAutoUpdate = false
    mesh.receiveShadow = true
    const dark = this.throwers[kind]
    if (dark) {
      mesh.castShadow = true
      mesh.customDepthMaterial = dark
    }
    c.mesh = mesh
    this.group.add(mesh)
  }

  private drop(c: Square): void {
    if (!c.mesh) return
    this.group.remove(c.mesh)
    const g = c.mesh.geometry
    // the shape is everyone's: only this square's own buffer goes
    for (const name of ['position', 'normal', 'color']) g.deleteAttribute(name)
    g.index = null
    g.dispose()
    c.mesh = null
  }

  update(x: number, y: number, amount: number, hour: CountryHour): number {
    let waiting = 0
    for (const kind of KINDS) {
      const { chunkM, reachM } = this.scatter(kind)
      const k = isTree(kind) || kind === 'boulder' ? 1 : amount
      this.amounts[kind]!.value = k
      const all = this.squares[kind]!
      const looks = this.looks[kind]!
      const here = new Set<string>()
      if (k > 0) {
        for (const { i, j, d } of squaresNear(chunkM, x, y, reachM)) {
          const id = `${i},${j}`
          here.add(id)
          let c = all.get(id)
          if (!c) all.set(id, (c = { mesh: null, plants: new Float32Array(0), count: 0, x: i * chunkM, y: j * chunkM, shape: 0, look: 0, asked: false, hour: null }))
          if (c.hour !== hour && !c.asked) {
            c.asked = true
            this.ask(kind, i, j)
          }
          if (c.asked) waiting++
          if (!c.mesh) continue
          const g = c.mesh.geometry
          const look = looks.findIndex((l) => d <= l.upTo)
          if (look !== c.look) {
            c.look = look
            const { shapes } = looks[look]!
            this.wear(g, shapes[c.shape % shapes.length]!)
          }
          // sorted by rank, 0 to 1 evenly: those past what's shown at the square's near edge aren't drawn at all
          g.instanceCount = Math.min(c.count, Math.ceil(c.count * Math.min(1, k * (1 - THREE.MathUtils.smoothstep(d / reachM, 0.3, 1)) + 0.05)))
        }
      }
      for (const [id, c] of all) {
        if (here.has(id)) continue
        if (c.mesh) c.mesh.geometry.instanceCount = 0
        if (k > 0 && gap(c, chunkM, x, y) < reachM + KEEP_M) continue
        this.drop(c)
        all.delete(id)
      }
    }
    if (Math.hypot(x - this.gatheredAt.x, y - this.gatheredAt.y) > GATHER_EVERY_M) this.gather(x, y)
    return waiting
  }

  /** The trees close by, for the ones drawn as themselves. */
  private gather(x: number, y: number): void {
    this.gatheredAt = { x, y }
    for (const n of this.near) {
      const { nearM, most } = TREES[n.kind]
      const { chunkM } = this.scatter(n.kind)
      const out = n.buffer.array as Float32Array
      let count = 0
      // measured from here, so points stay small enough to be exact
      n.mesh.position.set(x, 0, -y)
      for (const c of this.squares[n.kind]!.values()) {
        if (gap(c, chunkM, x, y) > nearM + GATHER_EVERY_M) continue
        for (let k = 0; k < c.count && count < most; k++) {
          const o = k * PLANT_STRIDE
          if (shapeOf(c.plants[o + 4]!) !== n.shape) continue
          const dx = c.x + c.plants[o]! - x
          const dz = c.plants[o + 2]! - c.y + y
          if (Math.hypot(dx, dz) > nearM + GATHER_EVERY_M) continue
          out.set(c.plants.subarray(o, o + PLANT_STRIDE), count * PLANT_STRIDE)
          out[count * PLANT_STRIDE] = dx
          out[count * PLANT_STRIDE + 2] = dz
          count++
        }
      }
      n.buffer.needsUpdate = true
      n.mesh.geometry.instanceCount = count
    }
  }

  /** The trees' pictures, taken once. */
  takePictures(renderer: THREE.WebGLRenderer): void {
    if (this.taken) return
    this.taken = true
    const flat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false })
    const camera = new THREE.OrthographicCamera(-0.7, 0.7, 1.35, -0.05, 0.1, 8)
    camera.position.z = 4
    camera.updateMatrixWorld()
    const was = renderer.getClearColor(new THREE.Color())
    const wasAlpha = renderer.getClearAlpha()
    const shadowsDue = renderer.shadowMap.needsUpdate
    renderer.shadowMap.needsUpdate = false
    renderer.setClearColor(0x000000, 0)
    for (const kind of Object.keys(TREES) as Tree[]) {
      const shot = this.shots[kind]
      for (let k = 0; k < SHAPES; k++) {
        const tree = broadTree(k + (kind === 'juniper' ? 20 : 4), kind === 'juniper' ? JUNIPER(true) : COTTONWOOD(true))
        const scene = new THREE.Scene()
        scene.add(new THREE.Mesh(tree, flat))
        shot.viewport.set(k * SHOT_PX, 0, SHOT_PX, SHOT_PX)
        shot.scissor.copy(shot.viewport)
        shot.scissorTest = true
        renderer.setRenderTarget(shot)
        renderer.clear()
        renderer.render(scene, camera)
        tree.dispose()
      }
    }
    renderer.setRenderTarget(null)
    renderer.setClearColor(was, wasAlpha)
    renderer.shadowMap.needsUpdate = shadowsDue
    flat.dispose()
  }

  dispose(): void {
    for (const kind of KINDS) {
      for (const c of this.squares[kind]!.values()) this.drop(c)
      this.squares[kind]!.clear()
    }
    for (const d of this.disposables) d.dispose()
  }
}

/** How far a place is from the nearest edge of a square, m. */
function gap(c: { x: number; y: number }, chunkM: number, x: number, y: number): number {
  return Math.hypot(Math.max(c.x - x, 0, x - c.x - chunkM), Math.max(c.y - y, 0, y - c.y - chunkM))
}
