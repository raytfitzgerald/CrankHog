import { PLANT_STRIDE, squaresNear, type CountryHour } from '@core/nature'
import { BRISTLEFERN, type CoastPlant } from '@core/nature/bristlefern'
import * as THREE from 'three'
import { countryMaterial, type CountryUniforms } from '../country-shaders'
import type { Flora } from '../kits'
import { boulder, tuft } from '../plant-shapes'
import { PLACED, SIZE } from '../plants-scene'
import { fallenGiant, fernClump, giantTree, heathBush, snag } from './flora-shapes'
import { boughLeaf, fernLeaf, sprigLeaf } from './leaves'

// What grows and lies on the coast, a square at a time as plants-scene.ts does
// it: each square's plants of a kind are one draw, sorted so the ones left out
// with distance aren't looked at. The tall ones are themselves close by and a
// picture of themselves further off.

/** The near ones are gathered again each time the rider has gone this far, m. */
const GATHER_EVERY_M = 6
/** Squares kept past their reach before they're let go, m. */
const KEEP_M = 60

interface Kind {
  shapes: () => THREE.BufferGeometry[]
  leaf?: () => THREE.DataTexture
  /** Past this it's a picture of itself, m, and how many can be near at once. */
  near?: { m: number; most: number }
  /** Drawn whole however slow the device: the shape of the land hangs on it. */
  always?: boolean
  throws?: boolean
}

const KINDS: Readonly<Record<CoastPlant, Kind>> = {
  tree: { shapes: () => [giantTree(1), giantTree(4), giantTree(7)], leaf: boughLeaf, near: { m: 62, most: 170 }, always: true, throws: true },
  snag: { shapes: () => [snag(1), snag(4)], always: true, throws: true },
  log: { shapes: () => [fallenGiant(2), fallenGiant(5)], leaf: fernLeaf, throws: true },
  bigfern: { shapes: () => [fernClump(1, 1.25), fernClump(5, 1.1), fernClump(9, 1.35)], leaf: fernLeaf, throws: true },
  fern: { shapes: () => [fernClump(3, 1), fernClump(7, 1.1)], leaf: fernLeaf },
  heath: { shapes: () => [heathBush(1), heathBush(4)], leaf: sprigLeaf, throws: true },
  boulder: { shapes: () => [boulder(1, 4), boulder(2, 4), boulder(3, 4)], always: true, throws: true },
  stone: { shapes: () => [boulder(4, 1), boulder(5, 1)] },
  grass: { shapes: () => [tuft(6)] },
}
const NAMES = Object.keys(KINDS) as CoastPlant[]

/** Which of its kind's shapes a plant is, from its rank, here and in the picture's shader. */
const shapeOf = (rank: number, of: number) => Math.floor(((rank * 37) % 1) * of)

interface Square {
  mesh: THREE.Mesh<THREE.InstancedBufferGeometry> | null
  plants: Float32Array
  count: number
  x: number
  y: number
  asked: boolean
  hour: CountryHour | null
}

interface Near {
  mesh: THREE.Mesh<THREE.InstancedBufferGeometry>
  buffer: THREE.InstancedInterleavedBuffer
}

interface Built {
  shapes: THREE.BufferGeometry[]
  /** What a square is drawn with: the plant, or its picture. */
  material: THREE.Material
  thrower: THREE.Material | null
  amount: { value: number }
  squares: Map<string, Square>
  near: Near[]
  shot: { target: THREE.WebGLRenderTarget; half: number; tall: number; leaf: THREE.Texture } | null
}

const LEAFY_VERTEX = 'varying vec2 vLeaf;varying float vFar;'
const ON_LEAF = 'vLeaf=uv;vFar=away;'
/** What a leaf's picture is brought to in the sun: a deep, cool green. */
const LEAF = 'vec3(.98,.86,.8)'
/** The leaf's picture cuts the card out; smaller pictures have thinner needles, so more of them is let through. */
// wood's uv is at -1 or less; a leaf's can come out a hair under 0 along its edge
const CUT = 'vec4 leaf=texture2D(leafPicture,vLeaf);if(vLeaf.x>-.5&&leaf.a*(1.+vFar/45.)<.42)discard;'
/** Light through a leaf from behind it, warmer than what falls on it. */
const THROUGH = /* glsl */ `
  #if NUM_DIR_LIGHTS>0
  {vec3 v=normalize(eye-vWorld);float back=pow(max(dot(v,-directionalLights[0].direction),0.),2.)*1.1+.22;
  reflectedLight.directDiffuse+=max(vec3(0.),reflectedLight.directDiffuse)*vec3(1.,.85,.25)*back;}
  #endif
  reflectedLight.directSpecular*=.3;`
/** Bark in long furrows, mossy on the shaded side and toward the foot. */
const BARK = /* glsl */ `if(vLeaf.x<-.5){
  vec2 b=vec2(atan(vNormal.x,vNormal.z)*1.6,vWorld.y);
  float fu=ns(vec2(b.x*5.5,b.y*.55)),fl=fb(b*vec2(1.5,.5)+vWorld.xz*.05);
  diffuseColor.rgb*=.45+1.1*fu;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.12,.02)*(.5+fl),smoothstep(.42,.62,fl+.12*sin(b.x)-vLeaf.y*.12));}`
/** A fallen giant's coat: deep moss in cushions, the red wood showing through where it's worn off. */
const LOGGED = /* glsl */ `if(vLeaf.x<-.5){
  float a=fb(vWorld.xz*1.3+vWorld.y),b=ns2(vWorld.xz*7.+vWorld.y*5.);
  diffuseColor.rgb=mix(vec3(.10,.062,.04)*(.5+b),vec3(.058,.082,.016)*(.5+1.1*b),smoothstep(.34,.46,a+vNormal.y*.12));}`
/** Moss on the stones. */
const STONY = /* glsl */ `normal=normalize(vNormal);
  {float m=smoothstep(.45,.62,fb(vWorld.xz*.9)*.6+normalize(vNormal).y*.3);diffuseColor.rgb=mix(min(diffuseColor.rgb,vec3(.2))*(.45+fb(vWorld.xz*2.+vWorld.y)),vec3(.07,.10,.022)*vTone,m*.75);}`
const LUMPY = /* glsl */ `{vec3 q=vWorld;float a=fb(q.xz*2.1+q.y);
  normal=normalize(vNormal+(vLeaf.x<-.5?vec3(a-fb((q.xz+vec2(.12,0.))*2.1+q.y),.0,a-fb((q.xz+vec2(0.,.12))*2.1+q.y))*5.:vec3(0.)));}`
export class CoastFlora implements Flora {
  readonly group = new THREE.Group()
  private readonly built = {} as Record<CoastPlant, Built>
  private readonly disposables: { dispose: () => void }[] = []
  private taken = false
  private gatheredAt = { x: Infinity, y: Infinity }

  constructor(
    private readonly shared: CountryUniforms,
    private readonly ask: (kind: string, i: number, j: number) => void,
    /** The layer what's seen in the lakes is on. */
    private readonly mirrored: number,
  ) {
    const leaves = new Map<() => THREE.DataTexture, THREE.DataTexture>()
    for (const name of NAMES) {
      const kind = KINDS[name]
      const shapes = kind.shapes()
      let leaf: THREE.DataTexture | null = null
      if (kind.leaf) {
        leaf = leaves.get(kind.leaf) ?? kind.leaf()
        leaves.set(kind.leaf, leaf)
      }
      const amount = { value: 1 }
      const u: Record<string, { value: unknown }> = { reach: { value: BRISTLEFERN.grows!.scatter[name]!.reachM }, amount, nearTree: { value: kind.near?.m ?? 0 } }
      if (leaf) u.leafPicture = { value: leaf }
      const itself = this.itself(name, u, leaf !== null, kind.near !== undefined)
      const thrower = kind.throws ? this.thrower(name, u, leaf !== null, kind.near !== undefined) : null
      const b: Built = { shapes, material: itself, thrower, amount, squares: new Map(), near: [], shot: null }
      if (kind.near && leaf) {
        let half = 0
        let tall = 0
        for (const g of shapes) {
          g.computeBoundingBox()
          const { min, max } = g.boundingBox!
          half = Math.max(half, max.x, -min.x)
          tall = Math.max(tall, max.y)
        }
        const target = new THREE.WebGLRenderTarget(shapes.length * 256, 512, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, type: THREE.HalfFloatType, anisotropy: 2 })
        b.shot = { target, half, tall, leaf }
        b.material = this.picture(name, u, target.texture, shapes.length)
        for (const g of shapes) b.near.push(this.nearMesh(g, kind.near.most, itself, thrower))
        this.disposables.push(target, b.material)
      }
      this.disposables.push(itself, ...shapes, ...(thrower ? [thrower] : []))
      this.built[name] = b
    }
    this.disposables.push(...leaves.values())
  }

  private readonly place = (near: boolean, leafy: boolean) => `${SIZE}
    ${near ? 'shown*=1.-step(nearTree,away);' : ''}${leafy ? ON_LEAF : ''}
    transformed=turned(position*vec3(pForm.y,pForm.z,pForm.y))*pAt.w*shown+pAt.xyz;`

  private itself(name: CoastPlant, u: Record<string, { value: unknown }>, leafy: boolean, near: boolean): THREE.Material {
    const stony = name === 'boulder' || name === 'stone'
    const green = name === 'grass' ? 'diffuseColor.rgb*=vTone*vec3(.42,.62,.34);' : 'diffuseColor.rgb*=vTone;'
    return countryMaterial(
      this.shared,
      {
        name: `coast-${name}`,
        uniforms: u,
        vertexHead: PLACED + (leafy ? LEAFY_VERTEX : ''),
        vertexNormal: 'objectNormal=turned(normal);',
        vertex: this.place(near, leafy),
        head: `uniform float sunBack;varying vec3 vTone;${leafy ? `uniform sampler2D leafPicture;${LEAFY_VERTEX}` : ''}`,
        colour: leafy ? `${CUT}if(vLeaf.x>-.5)diffuseColor.rgb*=leaf.rgb*${LEAF};${name === 'heath' ? 'diffuseColor.rgb*=vTone;' : `if(vLeaf.x>-.5)diffuseColor.rgb*=vTone;${name === 'log' ? LOGGED : BARK}`}` : green,
        facing: stony ? STONY : name === 'log' ? LUMPY : 'normal=normalize(vNormal);',
        light: `reflectedLight.directDiffuse*=sunBack;${leafy ? THROUGH : ''}`,
      },
      { vertexColors: true, side: THREE.DoubleSide },
    )
  }

  /** Itself from far off: a card that turns to the camera, with the picture taken of it. */
  private picture(name: CoastPlant, u: Record<string, { value: unknown }>, shot: THREE.Texture, of: number): THREE.Material {
    return countryMaterial(
      this.shared,
      {
        name: `coast-picture-${name}`,
        uniforms: { ...u, shot: { value: shot } },
        vertexHead: `${PLACED}varying vec2 vShot;varying float vFar;`,
        vertex: `${SIZE}
          vFar=away;float across=uv.x;if(pForm.x>3.14159)across=1.-across;
          vShot=vec2((floor(fract(pForm.w*37.)*${of.toFixed(1)})+mix(.01,.99,across))/${of.toFixed(1)},uv.y);
          vec2 to=normalize(eye.xz-(modelMatrix*vec4(pAt.xyz,1.)).xz);
          float big=pAt.w*shown*step(nearTree,away);
          transformed=pAt.xyz+vec3(to.y*position.x*pForm.y,position.y*pForm.z,-to.x*position.x*pForm.y)*big;
          vNormal=normalize(vec3(to.y*normal.x+to.x*normal.z,normal.y,-to.x*normal.x+to.y*normal.z));`,
        head: 'uniform float sunBack;varying vec3 vTone;uniform sampler2D shot;varying vec2 vShot;varying float vFar;',
        colour: 'vec4 t=texture2D(shot,vShot);if(t.a*(1.+vFar/420.)<.42)discard;diffuseColor.rgb=t.rgb/max(t.a,.05)*vTone*mix(.7,1.,smoothstep(.1,.6,vShot.y));',
        facing: 'normal=normalize(vNormal);',
        light: `reflectedLight.directDiffuse*=sunBack;${THROUGH}`,
      },
      { side: THREE.DoubleSide },
    )
  }

  private thrower(name: CoastPlant, u: Record<string, { value: unknown }>, leafy: boolean, near: boolean): THREE.Material {
    const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide })
    m.customProgramCacheKey = () => `coast-shadow:${name}`
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { eye: this.shared.eye }, u)
      // three only gives a thrower its uv when it has a picture of its own
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>\nuniform vec3 eye;${PLACED}${leafy ? `${LEAFY_VERTEX}` : ''}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n${this.place(near, leafy)}`)
      if (leafy) {
        s.fragmentShader = s.fragmentShader
          .replace('#include <common>', `#include <common>\nuniform sampler2D leafPicture;${LEAFY_VERTEX}`)
          .replace('#include <map_fragment>', CUT)
      }
    }
    return m
  }

  private instanced(base: THREE.BufferGeometry, plants: Float32Array): THREE.InstancedBufferGeometry {
    const g = new THREE.InstancedBufferGeometry()
    g.index = base.index
    for (const name of ['position', 'normal', 'color', 'uv']) if (base.hasAttribute(name)) g.setAttribute(name, base.getAttribute(name))
    const data = new THREE.InstancedInterleavedBuffer(plants, PLANT_STRIDE)
    g.setAttribute('pAt', new THREE.InterleavedBufferAttribute(data, 4, 0))
    g.setAttribute('pForm', new THREE.InterleavedBufferAttribute(data, 4, 4))
    g.setAttribute('pTone', new THREE.InterleavedBufferAttribute(data, 4, 8))
    return g
  }

  private nearMesh(shape: THREE.BufferGeometry, most: number, material: THREE.Material, thrower: THREE.Material | null): Near {
    const g = this.instanced(shape, new Float32Array(most * PLANT_STRIDE))
    const buffer = (g.getAttribute('pAt') as THREE.InterleavedBufferAttribute).data as THREE.InstancedInterleavedBuffer
    buffer.setUsage(THREE.DynamicDrawUsage)
    g.instanceCount = 0
    const mesh = new THREE.Mesh(g, material)
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    if (thrower) {
      mesh.castShadow = true
      mesh.customDepthMaterial = thrower
    }
    this.group.add(mesh)
    this.disposables.push(g)
    return { mesh, buffer }
  }

  private readonly cards = new Map<CoastPlant, THREE.BufferGeometry>()
  /** The card a kind's picture goes on, lit as a round crown is. */
  private card(name: CoastPlant, { half, tall }: { half: number; tall: number }): THREE.BufferGeometry {
    let g = this.cards.get(name)
    if (!g) {
      g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute([-half, 0, 0, half, 0, 0, -half, tall, 0, half, tall, 0], 3))
      g.setAttribute('normal', new THREE.Float32BufferAttribute([-0.5, 0.45, 0.6, 0.5, 0.45, 0.6, -0.5, 0.8, 0.5, 0.5, 0.8, 0.5], 3))
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2))
      g.setIndex([0, 1, 2, 1, 3, 2])
      this.cards.set(name, g)
      this.disposables.push(g)
    }
    return g
  }

  got(of: string, i: number, j: number, plants: Float32Array, hour: CountryHour): void {
    const name = of as CoastPlant
    const b = this.built[name]
    const c = b.squares.get(`${i},${j}`)
    if (!c) return
    this.drop(c)
    const count = plants.length / PLANT_STRIDE
    // the ones that go first with distance last
    const order = Array.from({ length: count }, (_, k) => k).sort((p, q) => plants[p * PLANT_STRIDE + 7]! - plants[q * PLANT_STRIDE + 7]!)
    const own = new Float32Array(plants.length)
    let low = Infinity
    let high = -Infinity
    let size = 0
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
      size = Math.max(size, own[o + 3]!)
    })
    Object.assign(c, { plants: own, count, asked: false, hour })
    if (b.near.length > 0) this.gatheredAt.x = Infinity
    if (count === 0) return
    const shape = b.shot ? this.card(name, b.shot) : b.shapes[Math.abs(i * 3 + j) % b.shapes.length]!
    if (!shape.boundingSphere) shape.computeBoundingSphere()
    const g = this.instanced(shape, own)
    const half = BRISTLEFERN.grows!.scatter[name]!.chunkM / 2
    const round = (shape.boundingSphere!.radius + shape.boundingSphere!.center.length()) * size * 1.2
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(half, (low + high) / 2, -half), Math.hypot(half * Math.SQRT2, (high - low) / 2) + round)
    const mesh = new THREE.Mesh(g, b.material)
    mesh.position.set(c.x, 0, -c.y)
    mesh.updateMatrix()
    mesh.matrixAutoUpdate = false
    mesh.receiveShadow = true
    if (b.thrower && !b.shot) {
      mesh.castShadow = true
      mesh.customDepthMaterial = b.thrower
    }
    if (name === 'tree') mesh.layers.enable(this.mirrored)
    c.mesh = mesh
    this.group.add(mesh)
  }

  private drop(c: Square): void {
    if (!c.mesh) return
    this.group.remove(c.mesh)
    // the shape is everyone's: only this square's own buffer goes
    const g = c.mesh.geometry
    for (const name of ['position', 'normal', 'color', 'uv']) g.deleteAttribute(name)
    g.index = null
    g.dispose()
    c.mesh = null
  }

  update(x: number, y: number, amount: number, hour: CountryHour): number {
    let waiting = 0
    for (const name of NAMES) {
      const { chunkM, reachM } = BRISTLEFERN.grows!.scatter[name]!
      const b = this.built[name]
      const k = KINDS[name].always ? 1 : amount
      b.amount.value = k
      const here = new Set<string>()
      if (k > 0)
        for (const { i, j, d } of squaresNear(chunkM, x, y, reachM)) {
          const id = `${i},${j}`
          here.add(id)
          let c = b.squares.get(id)
          if (!c) b.squares.set(id, (c = { mesh: null, plants: new Float32Array(0), count: 0, x: i * chunkM, y: j * chunkM, asked: false, hour: null }))
          if (c.hour !== hour && !c.asked) {
            c.asked = true
            this.ask(name, i, j)
          }
          if (c.asked) waiting++
          // sorted by rank: those past what's shown at the square's near edge aren't drawn at all
          if (c.mesh) c.mesh.geometry.instanceCount = Math.min(c.count, Math.ceil(c.count * Math.min(1, k * (1 - THREE.MathUtils.smoothstep(d / reachM, 0.3, 1)) + 0.05)))
        }
      for (const [id, c] of b.squares) {
        if (here.has(id)) continue
        if (c.mesh) c.mesh.geometry.instanceCount = 0
        if (k > 0 && this.offM(c, chunkM, x, y) < reachM + KEEP_M) continue
        this.drop(c)
        b.squares.delete(id)
      }
    }
    if (Math.hypot(x - this.gatheredAt.x, y - this.gatheredAt.y) > GATHER_EVERY_M) this.gather(x, y)
    return waiting
  }

  private offM(c: Square, chunkM: number, x: number, y: number): number {
    return Math.hypot(Math.max(c.x - x, 0, x - c.x - chunkM), Math.max(c.y - y, 0, y - c.y - chunkM))
  }

  private gather(x: number, y: number): void {
    this.gatheredAt = { x, y }
    for (const name of NAMES) {
      const near = KINDS[name].near
      const b = this.built[name]
      if (!near) continue
      const counts = b.near.map(() => 0)
      // measured from here, so points stay small enough to be exact
      for (const { mesh } of b.near) mesh.position.set(x, 0, -y)
      for (const c of b.squares.values()) {
        if (this.offM(c, BRISTLEFERN.grows!.scatter[name]!.chunkM, x, y) > near.m + GATHER_EVERY_M) continue
        for (let k = 0; k < c.count; k++) {
          const o = k * PLANT_STRIDE
          const dx = c.x + c.plants[o]! - x
          const dz = c.plants[o + 2]! - c.y + y
          if (Math.hypot(dx, dz) > near.m + GATHER_EVERY_M) continue
          const which = shapeOf(c.plants[o + 7]!, b.near.length)
          const n = counts[which]!
          if (n >= near.most) continue
          const out = b.near[which]!.buffer.array as Float32Array
          out.set(c.plants.subarray(o, o + PLANT_STRIDE), n * PLANT_STRIDE)
          out[n * PLANT_STRIDE] = dx
          out[n * PLANT_STRIDE + 2] = dz
          counts[which] = n + 1
        }
      }
      b.near.forEach(({ mesh, buffer }, which) => {
        buffer.needsUpdate = true
        mesh.geometry.instanceCount = counts[which]!
      })
    }
  }

  /** Each tall kind's shapes side by side in one picture, taken once. */
  takePictures(renderer: THREE.WebGLRenderer): void {
    if (this.taken) return
    this.taken = true
    const was = renderer.getClearColor(new THREE.Color())
    const wasAlpha = renderer.getClearAlpha()
    const shadowsDue = renderer.shadowMap.needsUpdate
    renderer.shadowMap.needsUpdate = false
    renderer.setClearColor(0x000000, 0)
    for (const { shot, shapes } of Object.values(this.built)) {
      if (!shot) continue
      const flat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false })
      flat.onBeforeCompile = (s) => {
        s.uniforms.leafPicture = { value: shot.leaf }
        s.vertexShader = `varying vec2 vLeaf;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLeaf=uv;')
        s.fragmentShader = `varying vec2 vLeaf;uniform sampler2D leafPicture;\n${s.fragmentShader}`.replace(
          '#include <map_fragment>',
          `vec4 leaf=texture2D(leafPicture,vLeaf);if(vLeaf.x>-.5){if(leaf.a<.4)discard;diffuseColor.rgb*=leaf.rgb*${LEAF};}else diffuseColor.rgb*=.62;`,
        )
      }
      const scene = new THREE.Scene()
      const meshes = shapes.map((g) => new THREE.Mesh(g, flat))
      meshes.forEach((m, k) => {
        m.position.x = (k * 2 + 1) * shot.half
        scene.add(m)
      })
      const camera = new THREE.OrthographicCamera(0, shapes.length * 2 * shot.half, shot.tall, 0, 0.1, 80)
      camera.position.z = 40
      camera.updateMatrixWorld()
      renderer.setRenderTarget(shot.target)
      renderer.clear()
      renderer.render(scene, camera)
      flat.dispose()
    }
    renderer.setRenderTarget(null)
    renderer.setClearColor(was, wasAlpha)
    renderer.shadowMap.needsUpdate = shadowsDue
  }

  dispose(): void {
    for (const b of Object.values(this.built)) {
      for (const c of b.squares.values()) this.drop(c)
      b.squares.clear()
    }
    for (const d of this.disposables) d.dispose()
  }
}
