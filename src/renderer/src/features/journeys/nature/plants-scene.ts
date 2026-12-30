import { chunksNear, PLANT_STRIDE, SCATTER, type PlantKind } from '@core/nature'
import * as THREE from 'three'
import { countryMaterial, type CountryUniforms } from './country-shaders'
import { boulder, shrub, spruce, tuft } from './plant-shapes'

// Everything growing and lying on a country's ground, a square at a time: each
// square's plants are one draw, thinned with distance (they come sorted, so the
// ones left out aren't even looked at). A tree is itself close by and a picture
// of itself further off.

/** Trees nearer than this are the tree itself, m. */
const TREE_NEAR_M = 85
/** The near trees are gathered again each time the rider has gone this far. */
const GATHER_EVERY_M = 6
const KINDS: readonly PlantKind[] = ['tree', 'boulder', 'shrub', 'stone', 'grass']
/** Squares kept past their reach before they're let go, m. */
const KEEP_M = 60

const PLACED = /* glsl */ `
  attribute vec4 pAt,pForm,pTone;uniform float reach,amount,nearTree,wind;varying vec3 vTone;varying float vRank;
  // turned, tilted and sized where it stands
  vec3 turned(vec3 p){
    float t=pTone.w;p=vec3(p.x*cos(t)-p.y*sin(t),p.x*sin(t)+p.y*cos(t),p.z);
    float c=cos(pForm.x),s=sin(pForm.x);return vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);}`
/** Smaller as it nears the edge of what's drawn, so nothing pops in. */
const SIZE = /* glsl */ `
  vTone=pTone.rgb;
  float away=length((modelMatrix*vec4(pAt.xyz,1.)).xz-eye.xz);
  float shown=smoothstep(0.,.12,amount*(1.-smoothstep(.3,1.,away/reach))-pForm.w+.02);`

interface Chunk {
  mesh: THREE.Mesh<THREE.InstancedBufferGeometry> | null
  plants: Float32Array
  count: number
  x: number
  y: number
  asked: boolean
  golden: boolean
}

export class CountryPlants {
  readonly group = new THREE.Group()
  private readonly shapes: Record<PlantKind, THREE.BufferGeometry[]>
  private readonly materials: Record<PlantKind, THREE.Material>
  private readonly throwers: Partial<Record<PlantKind, THREE.Material>>
  private readonly chunks: Record<PlantKind, Map<string, Chunk>> = { tree: new Map(), boulder: new Map(), stone: new Map(), shrub: new Map(), grass: new Map() }
  private readonly near: THREE.Mesh<THREE.InstancedBufferGeometry>
  private readonly nearBuffer: THREE.InstancedInterleavedBuffer
  private readonly wind = { value: 0 }
  private readonly amounts = new Map<PlantKind, { value: number }>()
  private readonly shot = new THREE.WebGLRenderTarget(256, 512, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, type: THREE.HalfFloatType })
  private taken = false
  private gatheredAt = { x: Infinity, y: Infinity }
  private readonly tree = spruce()
  private readonly disposables: { dispose: () => void }[] = []

  constructor(
    private readonly shared: CountryUniforms,
    private readonly ask: (kind: PlantKind, i: number, j: number) => void,
    /** The layers what's seen in the lakes is on. */
    mirrored: number,
  ) {
    const card = new THREE.BufferGeometry()
    card.setAttribute('position', new THREE.Float32BufferAttribute([-0.32, 0, 0, 0.32, 0, 0, -0.32, 1.02, 0, 0.32, 1.02, 0], 3))
    card.setAttribute('normal', new THREE.Float32BufferAttribute([-0.5, 0.6, 0.6, 0.5, 0.6, 0.6, -0.5, 0.6, 0.6, 0.5, 0.6, 0.6], 3))
    card.setIndex([0, 1, 2, 1, 3, 2])
    this.shapes = { tree: [card], boulder: [boulder(1, 4), boulder(2, 4), boulder(3, 4)], stone: [boulder(4, 1), boulder(5, 1)], shrub: [shrub()], grass: [tuft()] }
    const uniforms = (kind: PlantKind) => {
      const amount = { value: 1 }
      this.amounts.set(kind, amount)
      return { reach: { value: SCATTER[kind].reachM }, amount, nearTree: { value: TREE_NEAR_M }, wind: this.wind }
    }
    const sunBack = 'uniform float sunBack;varying vec3 vTone;'
    const light = 'reflectedLight.directDiffuse*=sunBack;'
    const solid = (sway: string) => ({
      vertexNormal: 'objectNormal=turned(normal);',
      vertex: `${SIZE}\ntransformed=turned(position*vec3(pForm.y,pForm.z,pForm.y))*pAt.w*shown;${sway}transformed+=pAt.xyz;`,
    })
    const leaves = solid(`{float b=position.y*position.y*pAt.w;transformed.xz+=vec2(sin(wind*1.7+pAt.x*.21+pAt.z*.17),cos(wind*1.3+pAt.z*.23))*b*.09;}`)
    const paint = (name: string, u: Record<string, { value: unknown }>, v: { vertexNormal: string; vertex: string }, colour: string, facing: string, head = '') =>
      countryMaterial(shared, { name, uniforms: u, vertexHead: PLACED, ...v, head: sunBack + head, colour, facing, light }, { vertexColors: true, side: THREE.DoubleSide })
    /** Lit from its own side whichever way its triangles face: a leaf has no back. */
    const oneSided = 'normal=normalize(vNormal);'
    const stony = /* glsl */ `
      {vec3 q3=vWorld-vec3(frame.x,frame.y,frame.z);vec3 wn=normalize(vNormal);vec2 q=abs(wn.y)>.6?q3.xz:(abs(wn.x)>abs(wn.z)?q3.zy:q3.xy);
      float a=fb(q*1.7),b=fb(q*8.);diffuseColor.rgb*=.45+.55*a+.6*b+.25*ns(q*42.);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.25,.27,.12)*max(vTone.r,.3),smoothstep(.55,.72,fb2(q*2.3))*smoothstep(.1,.7,wn.y)*.4);
      vec2 g=vec2(fb((q+vec2(.04,0.))*8.),fb((q+vec2(0.,.04))*8.))-b;
      normal=normalize(wn-(abs(wn.y)>.6?vec3(g.x,0.,g.y):(abs(wn.x)>abs(wn.z)?vec3(0.,g.y,g.x):vec3(g.x,g.y,0.)))*2.2);}`
    const tone = 'diffuseColor.rgb*=vTone;'
    const [treeU, boulderU, stoneU, shrubU, grassU] = [uniforms('tree'), uniforms('boulder'), uniforms('stone'), uniforms('shrub'), uniforms('grass')]
    const picture = countryMaterial(
      shared,
      {
        name: 'tree-picture',
        uniforms: { ...treeU, shot: { value: this.shot.texture } },
        vertexHead: `${PLACED}varying vec2 vShot;varying float vFar;`,
        vertex: `${SIZE}
          vShot=vec2(position.x/.64+.5,position.y/1.02);if(pForm.x>3.14)vShot.x=1.-vShot.x;vFar=away;
          vec2 to=normalize(eye.xz-(modelMatrix*vec4(pAt.xyz,1.)).xz);
          float big=pAt.w*shown*step(nearTree,away);
          transformed=pAt.xyz+vec3(to.y*position.x*pForm.y,position.y*pForm.z,-to.x*position.x*pForm.y)*big;
          vNormal=normalize(vec3(to.y*normal.x+to.x*normal.z,normal.y,-to.x*normal.x+to.y*normal.z));`,
        head: `${sunBack}uniform sampler2D shot;varying vec2 vShot;varying float vFar;`,
        colour: /* glsl */ `
          vec4 t=texture2D(shot,vShot);
          // smaller pictures have thinner boughs: let more of them through
          if(t.a*(1.+vFar/420.)<.42)discard;
          diffuseColor.rgb=t.rgb/max(t.a,.05)*vTone*mix(.75,1.,smoothstep(0.,.5,vShot.y));`,
        facing: oneSided,
        light,
      },
      { side: THREE.DoubleSide },
    )
    this.materials = {
      tree: picture,
      boulder: paint('boulder', boulderU, solid(''), tone, stony),
      stone: paint('stone', stoneU, solid(''), tone, stony),
      shrub: paint('shrub', shrubU, leaves, tone, oneSided),
      grass: paint('grass', grassU, leaves, tone, oneSided),
    }
    const thrower = (name: string, u: Record<string, { value: unknown }>, v: string) => {
      const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide })
      m.customProgramCacheKey = () => `country-shadow:${name}`
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, { eye: shared.eye }, u)
        s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform vec3 eye;${PLACED}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${v}`)
      }
      return m
    }
    this.throwers = { boulder: thrower('boulder', boulderU, solid('').vertex), shrub: thrower('shrub', shrubU, leaves.vertex) }

    // the trees close by, all in one draw
    const nearMaterial = paint('tree', treeU, leaves, tone, oneSided)
    const geometry = this.instanced(this.tree, new Float32Array(400 * PLANT_STRIDE))
    this.nearBuffer = (geometry.getAttribute('pAt') as THREE.InterleavedBufferAttribute).data as THREE.InstancedInterleavedBuffer
    this.nearBuffer.setUsage(THREE.DynamicDrawUsage)
    geometry.instanceCount = 0
    this.near = new THREE.Mesh(geometry, nearMaterial)
    this.near.frustumCulled = false
    this.near.castShadow = this.near.receiveShadow = true
    this.near.customDepthMaterial = thrower('tree', treeU, leaves.vertex)
    this.group.add(this.near)
    this.mirroredLayer = mirrored
    this.disposables.push(this.shot, nearMaterial, this.near.customDepthMaterial, this.tree, geometry, ...Object.values(this.materials), ...Object.values(this.throwers), ...Object.values(this.shapes).flat())
  }

  private readonly mirroredLayer: number

  private instanced(base: THREE.BufferGeometry, plants: Float32Array): THREE.InstancedBufferGeometry {
    const g = new THREE.InstancedBufferGeometry()
    g.index = base.index
    for (const name of ['position', 'normal', 'color']) if (base.hasAttribute(name)) g.setAttribute(name, base.getAttribute(name))
    const data = new THREE.InstancedInterleavedBuffer(plants, PLANT_STRIDE)
    g.setAttribute('pAt', new THREE.InterleavedBufferAttribute(data, 4, 0))
    g.setAttribute('pForm', new THREE.InterleavedBufferAttribute(data, 4, 4))
    g.setAttribute('pTone', new THREE.InterleavedBufferAttribute(data, 4, 8))
    return g
  }

  /** A square's plants, as they came. `golden` is the light they were made for. */
  got(kind: PlantKind, i: number, j: number, plants: Float32Array, golden: boolean): void {
    const c = this.chunks[kind].get(`${i},${j}`)
    if (!c) return
    this.drop(c)
    const count = plants.length / PLANT_STRIDE
    // the ones that go first with distance last
    const order = Array.from({ length: count }, (_, k) => k).sort((a, b) => plants[a * PLANT_STRIDE + 7]! - plants[b * PLANT_STRIDE + 7]!)
    const own = new Float32Array(plants.length)
    let low = Infinity
    let high = -Infinity
    let tall = 0
    order.forEach((from, to) => {
      own.set(plants.subarray(from * PLANT_STRIDE, (from + 1) * PLANT_STRIDE), to * PLANT_STRIDE)
      const o = to * PLANT_STRIDE
      // east, up, south of the square's own corner
      const [x, y, z] = [own[o]!, own[o + 1]!, own[o + 2]!]
      own[o] = x - c.x
      own[o + 1] = z
      own[o + 2] = c.y - y
      low = Math.min(low, z)
      high = Math.max(high, z)
      tall = Math.max(tall, own[o + 3]!)
    })
    Object.assign(c, { plants: own, count, asked: false, golden })
    if (kind === 'tree') this.gatheredAt.x = Infinity
    if (count === 0) return
    const shapes = this.shapes[kind]
    const g = this.instanced(shapes[Math.abs(i * 3 + j) % shapes.length]!, own)
    const half = SCATTER[kind].chunkM / 2
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(half, (low + high) / 2, -half), Math.hypot(half * Math.SQRT2, (high - low) / 2) + tall * 1.5)
    const mesh = new THREE.Mesh(g, this.materials[kind])
    mesh.position.set(c.x, 0, -c.y)
    mesh.updateMatrix()
    mesh.matrixAutoUpdate = false
    mesh.receiveShadow = true
    const thrower = this.throwers[kind]
    if (thrower) {
      mesh.castShadow = true
      mesh.customDepthMaterial = thrower
    }
    if (kind === 'tree') mesh.layers.enable(this.mirroredLayer)
    c.mesh = mesh
    this.group.add(mesh)
  }

  private drop(c: Chunk): void {
    if (!c.mesh) return
    this.group.remove(c.mesh)
    // the shape is everyone's: only this square's own buffer goes
    const g = c.mesh.geometry
    for (const name of ['position', 'normal', 'color']) g.deleteAttribute(name)
    g.index = null
    g.dispose()
    c.mesh = null
  }

  /**
   * Asks for what's come into reach and lets go of what's left it. `x`, `y` is the camera in the country; `amount` how
   * much of it a device can draw, 0 to 1. Returns how many squares are still on their way.
   */
  update(x: number, y: number, amount: number, golden: boolean): number {
    let waiting = 0
    for (const kind of KINDS) {
      const { chunkM, reachM } = SCATTER[kind]
      const k = kind === 'tree' || kind === 'boulder' ? 1 : amount
      this.amounts.get(kind)!.value = k
      const all = this.chunks[kind]
      const here = new Set<string>()
      if (k > 0)
        for (const { i, j, d } of chunksNear(kind, x, y, reachM)) {
          const id = `${i},${j}`
          here.add(id)
          let c = all.get(id)
          if (!c) all.set(id, (c = { mesh: null, plants: new Float32Array(0), count: 0, x: i * chunkM, y: j * chunkM, asked: false, golden: !golden }))
          if (c.golden !== golden && !c.asked) {
            c.asked = true
            this.ask(kind, i, j)
          }
          if (c.asked) waiting++
          // sorted by rank, 0 to 1 evenly: those past what's shown at the square's near edge aren't drawn at all
          if (c.mesh) c.mesh.geometry.instanceCount = Math.min(c.count, Math.ceil(c.count * Math.min(1, k * (1 - THREE.MathUtils.smoothstep(d / reachM, 0.3, 1)) + 0.05)))
        }
      for (const [id, c] of all) {
        if (here.has(id)) continue
        if (c.mesh) c.mesh.geometry.instanceCount = 0
        if (Math.hypot(Math.max(c.x - x, 0, x - c.x - chunkM), Math.max(c.y - y, 0, y - c.y - chunkM)) < reachM + KEEP_M && k > 0) continue
        this.drop(c)
        all.delete(id)
      }
    }
    if (Math.hypot(x - this.gatheredAt.x, y - this.gatheredAt.y) > GATHER_EVERY_M) this.gather(x, y)
    return waiting
  }

  private gather(x: number, y: number): void {
    this.gatheredAt = { x, y }
    const out = this.nearBuffer.array as Float32Array
    const most = out.length / PLANT_STRIDE
    let n = 0
    // measured from here, so points stay small enough to be exact
    this.near.position.set(x, 0, -y)
    const chunkM = SCATTER.tree.chunkM
    for (const c of this.chunks.tree.values()) {
      if (Math.hypot(Math.max(c.x - x, 0, x - c.x - chunkM), Math.max(c.y - y, 0, y - c.y - chunkM)) > TREE_NEAR_M) continue
      for (let k = 0; k < c.count && n < most; k++) {
        const o = k * PLANT_STRIDE
        const dx = c.x + c.plants[o]! - x
        const dz = c.plants[o + 2]! - c.y + y
        if (Math.hypot(dx, dz) > TREE_NEAR_M + GATHER_EVERY_M) continue
        out.set(c.plants.subarray(o, o + PLANT_STRIDE), n * PLANT_STRIDE)
        out[n * PLANT_STRIDE] = dx
        out[n * PLANT_STRIDE + 2] = dz
        n++
      }
    }
    this.nearBuffer.needsUpdate = true
    this.near.geometry.instanceCount = n
  }

  blow(seconds: number): void {
    this.wind.value = seconds
  }

  /** The tree's picture, taken once. */
  takePictures(renderer: THREE.WebGLRenderer): void {
    if (this.taken) return
    this.taken = true
    const flat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false })
    const scene = new THREE.Scene()
    scene.add(new THREE.Mesh(this.tree, flat))
    const camera = new THREE.OrthographicCamera(-0.32, 0.32, 1.02, 0, 0.1, 8)
    camera.position.z = 4
    camera.updateMatrixWorld()
    const was = renderer.getClearColor(new THREE.Color())
    const wasAlpha = renderer.getClearAlpha()
    const shadowsDue = renderer.shadowMap.needsUpdate
    renderer.shadowMap.needsUpdate = false
    renderer.setClearColor(0x000000, 0)
    renderer.setRenderTarget(this.shot)
    renderer.clear()
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    renderer.setClearColor(was, wasAlpha)
    renderer.shadowMap.needsUpdate = shadowsDue
    flat.dispose()
  }

  dispose(): void {
    for (const kind of KINDS) {
      for (const c of this.chunks[kind].values()) this.drop(c)
      this.chunks[kind].clear()
    }
    for (const d of this.disposables) d.dispose()
  }
}
