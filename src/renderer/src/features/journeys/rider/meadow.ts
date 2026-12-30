import * as THREE from 'three'
import { randoms } from './flora'
import type { GroundDetail } from './ground'

// What grows close by: tufts of grass, wild flowers in drifts, and stones. One square of each travels with
// the rider, wrapping round as they go, so a tuft stays where it is on the ground while the square moves on
// (none of it is worked out again on the way). Each looks up the ground under it as it's drawn: its height
// and what the land is come from the near ground patch (ground.ts), so grass stands only on the map's grass
// and thins into its woods, dry and mixed with stones where the map has nothing for the land, and there's none on
// the road, in yards or on water. Past the first square a wider one of coarse clumps carries on, so the grass doesn't
// stop at a line a few dozen metres out.

/** The travelling square's side, m, and how far ahead of the rider its middle is. */
export const FIELD_M = 76
const AHEAD_M = 21
/** The same for the wider square of coarse clumps beyond it, and from how far out from the rider they stand, m: from nothing to full. */
const WIDE_M = 210
const WIDE_AHEAD_M = 70
const WIDE_FROM_M = [24, 46] as const

interface Plant {
  geometry: THREE.BufferGeometry
  count: number
  /** How big, against its own geometry. */
  size: number
  /** How likely it is to stand on each kind of land. */
  on: { grass: number; rock: number; wood: number }
  sways: boolean
  /** Its own colour, and where in the square: drifts for flowers, anywhere for the rest. */
  colours: readonly string[]
  drifts?: boolean
  /** In the wider square, further out. */
  wide?: boolean
}

const fieldOf = (plant: { wide?: boolean }) => (plant.wide ? WIDE_M : FIELD_M)

/** Where `p` (m along one axis) has got to in a square of side `field` whose near edge is at `from`: always inside it. */
export const wrapInto = (p: number, from: number, field: number): number => {
  const d = (p - from) % field
  return from + (d < 0 ? d + field : d)
}

/** Blades from one root, leaning out, dark at the bottom. */
export function tuft(seed: number, blades = 12): THREE.BufferGeometry {
  const r = randoms(seed)
  const pos: number[] = []
  const nor: number[] = []
  const col: number[] = []
  const index: number[] = []
  for (let k = 0; k < blades; k++) {
    const a = r() * Math.PI * 2
    const d = Math.sqrt(r()) * 0.3
    const h = 0.16 + r() * 0.26
    const leanTo = r() * Math.PI * 2
    const lean = h * (0.2 + r() * 0.5)
    const across = r() * Math.PI * 2
    const w = 0.014 + r() * 0.01
    const o = pos.length / 3
    for (const [t, wide] of [
      [0, 1],
      [0.55, 0.75],
      [1, 0],
    ] as const)
      for (const side of wide === 0 ? [0] : [-1, 1]) {
        pos.push(Math.cos(a) * d + Math.cos(leanTo) * lean * t * t + Math.cos(across) * w * wide * side, h * t * (1 - 0.12 * t), Math.sin(a) * d + Math.sin(leanTo) * lean * t * t + Math.sin(across) * w * wide * side)
        nor.push(Math.cos(leanTo) * 0.3, 1, Math.sin(leanTo) * 0.3)
        const light = 0.42 + t * 0.7
        col.push(light, light, light * (1 - 0.2 * t))
      }
    index.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4)
  }
  return built(pos, nor, col, index)
}

/** A clump of coarse grass for further off: a few broad blades, enough to stand up out of the ground and no more. */
export function clump(seed: number): THREE.BufferGeometry {
  const r = randoms(seed)
  const pos: number[] = []
  const nor: number[] = []
  const col: number[] = []
  const index: number[] = []
  const blades = 9
  for (let k = 0; k < blades; k++) {
    const a = ((k + r() * 0.8) / blades) * Math.PI * 2
    const d = 0.08 + r() * 0.5
    const h = 0.26 + r() * 0.24
    const w = 0.05 + r() * 0.04
    const x = Math.cos(a) * d
    const z = Math.sin(a) * d
    const across = r() * Math.PI
    const o = pos.length / 3
    pos.push(x - Math.cos(across) * w, 0, z - Math.sin(across) * w, x + Math.cos(across) * w, 0, z + Math.sin(across) * w, x + Math.cos(a) * h * 0.4, h, z + Math.sin(a) * h * 0.4)
    for (const light of [0.55, 0.55, 1.05]) {
      nor.push(0, 1, 0)
      col.push(light, light, light * 0.9)
    }
    index.push(o, o + 1, o + 2)
  }
  return built(pos, nor, col, index)
}

/** Three flowers on stems, white: each spray takes its own colour. */
export function flowers(seed: number): THREE.BufferGeometry {
  const r = randoms(seed)
  const pos: number[] = []
  const nor: number[] = []
  const col: number[] = []
  const index: number[] = []
  const tri = (p: readonly (readonly [number, number, number])[], shade: readonly [number, number, number]) => {
    const o = pos.length / 3
    for (const [x, y, z] of p) {
      pos.push(x, y, z)
      nor.push(0, 1, 0.2)
      col.push(...shade)
    }
    index.push(o, o + 1, o + 2)
  }
  for (let k = 0; k < 3; k++) {
    const x = (r() - 0.5) * 0.34
    const z = (r() - 0.5) * 0.34
    const h = 0.24 + r() * 0.2
    tri(
      [
        [x - 0.006, 0, z],
        [x + 0.006, 0, z],
        [x, h, z],
      ],
      [0.25, 0.42, 0.12],
    )
    const R = 0.045 + r() * 0.02
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2
      tri(
        [
          [x, h, z],
          [x + Math.cos(a - 0.42) * R, h + 0.02, z + Math.sin(a - 0.42) * R],
          [x + Math.cos(a + 0.42) * R, h + 0.02, z + Math.sin(a + 0.42) * R],
        ],
        [1, 1, 1],
      )
    }
  }
  return built(pos, nor, col, index)
}

/** A stone, half in the ground. */
export function stone(seed: number): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, 2)
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const y = p.getY(i)
    const z = p.getZ(i)
    const k = 1 + Math.sin(x * 2.3 + seed) * Math.cos(y * 2.7 + seed * 2) * 0.22 + Math.sin(z * 4.1 + x * 3 + seed * 3) * 0.09
    p.setXYZ(i, x * k * 1.2, Math.max(-0.35, y * k * 0.75), z * k)
  }
  g.computeVertexNormals()
  const col = new Float32Array(p.count * 3)
  // mossy low down, paler on top
  for (let i = 0; i < p.count; i++) {
    const t = Math.max(0, Math.min(1, p.getY(i) + 0.35))
    col.set([0.55 + t * 0.45, 0.62 + t * 0.38, 0.48 + t * 0.52], i * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.deleteAttribute('uv')
  return g
}

function built(pos: number[], nor: number[], col: number[], index: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(index)
  return g
}

const GREENS = ['#6c9034', '#76993a', '#5f8630', '#869d42', '#6a8b38'] as const
const PETALS = ['#ffffff', '#ffe04a', '#fff6d0', '#8f7be0', '#ffd23a', '#e8503a', '#ffffff'] as const
const STONES = ['#a7a296', '#98958c', '#b4ad9d'] as const

const PLANTS: readonly Plant[] = [
  { geometry: tuft(3), count: 7_000, size: 1, on: { grass: 1, rock: 0.05, wood: 0.35 }, sways: true, colours: GREENS },
  { geometry: tuft(8, 13), count: 5_000, size: 1.15, on: { grass: 1, rock: 0.03, wood: 0.2 }, sways: true, colours: GREENS },
  { geometry: clump(11), count: 9_000, size: 1.35, on: { grass: 1, rock: 0.06, wood: 0.2 }, sways: false, colours: GREENS, wide: true },
  { geometry: flowers(5), count: 1_100, size: 1, on: { grass: 0.95, rock: 0, wood: 0.06 }, sways: true, colours: PETALS, drifts: true },
  { geometry: stone(2), count: 150, size: 0.34, on: { grass: 0.16, rock: 1, wood: 0.3 }, sways: false, colours: STONES },
  { geometry: stone(9), count: 260, size: 0.5, on: { grass: 0.08, rock: 1, wood: 0.1 }, sways: false, colours: STONES, wide: true },
]

const uniformsOf = () => ({
  mask: { value: null as THREE.Texture | null },
  heights: { value: null as THREE.Texture | null },
  /** The ground patch: where its middle is in the scene, its side, m, and its cells across. */
  patchAt: { value: new THREE.Vector3() },
  patchM: { value: 1 },
  patchCells: { value: 1 },
  /** The travelling square's middle in the scene, and where the scene's origin is on the ground, wrapped by the square. */
  middle: { value: new THREE.Vector2() },
  origin: { value: new THREE.Vector2() },
  middleWide: { value: new THREE.Vector2() },
  originWide: { value: new THREE.Vector2() },
  rider: { value: new THREE.Vector2() },
  eye: { value: new THREE.Vector3() },
  biasM: { value: 0 },
  time: { value: 0 },
})
type Uniforms = ReturnType<typeof uniformsOf>

function plantMaterial(plant: Plant, uniforms: Uniforms): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: plant.sways ? THREE.DoubleSide : THREE.FrontSide })
  const { grass, rock, wood } = plant.on
  const field = fieldOf(plant)
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        uniform sampler2D mask;
        uniform sampler2D heights;
        uniform vec3 patchAt;
        uniform float patchM;
        uniform float patchCells;
        uniform vec2 ${plant.wide ? 'middleWide' : 'middle'};
        uniform vec2 ${plant.wide ? 'originWide' : 'origin'};
        uniform vec2 rider;
        uniform vec3 eye;
        uniform float biasM;
        uniform float time;
        // where in the square, its own size and turn; and its colour
        attribute vec4 spot;
        attribute vec3 tint;
        // the patch's height at a corner of its grid
        float corner(ivec2 c) { return texelFetch(heights, clamp(c, ivec2(0), ivec2(int(patchCells))), 0).r; }`,
      )
      .replace('#include <color_vertex>', plant.drifts ? '#include <color_vertex>\n// the stem keeps its green\nvColor.rgb = mix(vColor.rgb, vColor.rgb * tint, step(0.9, color.r));' : '#include <color_vertex>\nvColor.rgb *= tint;')
      .replace(
        '#include <beginnormal_vertex>',
        /* glsl */ `
        float ca = cos(spot.w * 6.2831853);
        float sa = sin(spot.w * 6.2831853);
        vec3 objectNormal = vec3(normal.x * ca - normal.z * sa, normal.y, normal.x * sa + normal.z * ca);`,
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        vec2 mid = ${plant.wide ? 'middleWide' : 'middle'};
        vec2 from = mid - ${(field / 2).toFixed(1)};
        vec2 at = from + mod(spot.xy + ${plant.wide ? 'originWide' : 'origin'} - from, ${field.toFixed(1)});
        vec2 onPatch = vec2(at.x - patchAt.x, patchAt.z - at.y) / patchM + 0.5;
        vec4 land = texture2D(mask, onPatch);
        float road = min(land.r, min(land.g, land.b));
        // rough ground is painted some of both grass and rock (ground.ts): drier there, and few flowers
        float dry = smoothstep(0.08, 0.2, min(land.r, land.g) - road);
        // the likelihood of this one here, against its own number
        float chance = max(land.r - road, 0.0) * ${grass.toFixed(2)} + max(land.g - road, 0.0) * ${rock.toFixed(2)} + max(land.b - road, 0.0) * ${wood.toFixed(2)};
        ${plant.drifts ? 'chance *= 1.0 - 0.75 * dry;' : ''}${plant.colours === GREENS ? 'vColor.rgb *= mix(vec3(1.0), vec3(1.75, 1.02, 1.5), dry);' : ''}
        float number = fract(spot.w * 7.31 + spot.z * 3.17);
        float grown = step(number, chance * 0.999) * step(0.5, land.a) * step(road, 0.02);
        vec2 cell = onPatch * patchCells;
        ivec2 c = ivec2(floor(cell));
        vec2 f = fract(cell);
        float h00 = corner(c);
        float h10 = corner(c + ivec2(1, 0));
        float h01 = corner(c + ivec2(0, 1));
        float h11 = corner(c + ivec2(1, 1));
        float ground = mix(mix(h00, h10, f.x), mix(h01, h11, f.x), f.y);
        float slope = max(abs(h10 - h00), abs(h01 - h00)) * patchCells / patchM;
        // none on a cliff, nor where the ground hasn't loaded
        grown *= step(slope, 1.1) * step(-400.0, min(min(h00, h10), min(h01, h11)));
        // up out of the ground at the square's edge, so none of it pops in
        grown *= 1.0 - smoothstep(${(field * 0.36).toFixed(1)}, ${(field * 0.49).toFixed(1)}, distance(at, mid));
        ${plant.wide ? `grown *= smoothstep(${WIDE_FROM_M[0].toFixed(1)}, ${WIDE_FROM_M[1].toFixed(1)}, distance(at, rider));` : ''}
        vec3 p = position * spot.z * grown;
        vec3 transformed = vec3(p.x * ca - p.z * sa, p.y, p.x * sa + p.z * ca);
        ${plant.sways ? 'transformed.x += (sin(time * 1.7 + at.x * 0.35 + at.y * 0.21) + 0.5 * sin(time * 4.3 + spot.w * 30.0)) * 0.22 * p.y * p.y * 1.6;' : ''}
        transformed += vec3(at.x, patchAt.y + ground, at.y);`,
      )
      .replace(
        '#include <project_vertex>',
        /* glsl */ `#include <project_vertex>
        // its depth pulled toward the camera with the ground it stands on, its place kept (ground.ts)
        vec4 nearer = projectionMatrix * viewMatrix * vec4(transformed + normalize(eye - transformed) * biasM, 1.0);
        gl_Position.z = nearer.z / nearer.w * gl_Position.w;`,
      )
    // lit the same from both sides: a blade is thin
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
  }
  m.customProgramCacheKey = () => `ch-meadow-${JSON.stringify(plant.on)}-${plant.sways}-${!!plant.drifts}-${!!plant.wide}`
  return m
}

/** Where each of a plant stands in the square, its size, its turn, and its colour. */
export function sow(plant: Pick<Plant, 'count' | 'size' | 'drifts' | 'colours' | 'wide'>, seed: number): { spot: Float32Array; tint: Float32Array } {
  const field = fieldOf(plant)
  const r = randoms(seed)
  const spot = new Float32Array(plant.count * 4)
  const tint = new Float32Array(plant.count * 3)
  const c = new THREE.Color()
  let drift = { x: 0, z: 0, wide: 1, colour: plant.colours[0]! }
  for (let i = 0; i < plant.count; i++) {
    if (plant.drifts && i % 30 === 0) drift = { x: r() * field, z: r() * field, wide: 2 + r() * 6, colour: plant.colours[Math.floor(r() * plant.colours.length)]! }
    const a = r() * Math.PI * 2
    const d = Math.sqrt(r()) * drift.wide
    spot[i * 4] = plant.drifts ? wrapInto(drift.x + Math.cos(a) * d, 0, field) : r() * field
    spot[i * 4 + 1] = plant.drifts ? wrapInto(drift.z + Math.sin(a) * d, 0, field) : r() * field
    spot[i * 4 + 2] = plant.size * (0.7 + r() * r() * 1.1)
    spot[i * 4 + 3] = r()
    c.set(plant.drifts ? drift.colour : plant.colours[Math.floor(r() * plant.colours.length)]!)
    const light = 0.88 + r() * 0.24
    tint.set([c.r * light, c.g * light, c.b * light], i * 3)
  }
  return { spot, tint }
}

export class Meadow {
  readonly group = new THREE.Group()
  private readonly uniforms = uniformsOf()
  private readonly beds: { mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.MeshLambertMaterial>; count: number }[]
  private heights: THREE.DataTexture | null = null
  private seen: { geometry: THREE.BufferGeometry | null; version: number } = { geometry: null, version: -1 }

  constructor(private readonly ground: GroundDetail) {
    this.uniforms.patchM.value = ground.level.cells * ground.level.cellM
    this.uniforms.patchCells.value = ground.level.cells
    this.uniforms.biasM.value = ground.level.depthBiasM
    this.beds = PLANTS.map((plant, k) => {
      const g = new THREE.InstancedBufferGeometry()
      g.setIndex(plant.geometry.index)
      for (const [name, a] of Object.entries(plant.geometry.attributes)) g.setAttribute(name, (a as THREE.BufferAttribute).clone())
      const { spot, tint } = sow(plant, k + 21)
      g.setAttribute('spot', new THREE.InstancedBufferAttribute(spot, 4))
      g.setAttribute('tint', new THREE.InstancedBufferAttribute(tint, 3))
      g.instanceCount = plant.count
      const mesh = new THREE.Mesh(g, plantMaterial(plant, this.uniforms))
      mesh.frustumCulled = false
      mesh.receiveShadow = true
      this.group.add(mesh)
      return { mesh, count: plant.count }
    })
    this.group.visible = false
  }

  /**
   * Once a frame, after the ground patch has moved. `at` is the rider in the scene facing `heading`, `originM` where the
   * scene's origin is on the ground (east, south, m, any fixed start), `share` how much of it to draw, 0 to 1.
   */
  update(at: THREE.Vector3, heading: number, originM: readonly [number, number], eye: THREE.Vector3, seconds: number, share: number): void {
    const mask = this.ground.mask()
    const { geometry, position } = this.ground.mesh
    this.group.visible = !!mask && share > 0 && this.ground.mesh.visible
    if (!this.group.visible) return
    this.readHeights(geometry)
    const u = this.uniforms
    u.mask.value = mask
    u.patchAt.value.copy(position)
    const h = (heading * Math.PI) / 180
    u.middle.value.set(at.x + Math.sin(h) * AHEAD_M, at.z - Math.cos(h) * AHEAD_M)
    // a spot on the ground is `spot - origin` in the scene, whichever anchor the scene hangs from
    u.origin.value.set(wrapInto(-originM[0], 0, FIELD_M), wrapInto(-originM[1], 0, FIELD_M))
    u.middleWide.value.set(at.x + Math.sin(h) * WIDE_AHEAD_M, at.z - Math.cos(h) * WIDE_AHEAD_M)
    u.originWide.value.set(wrapInto(-originM[0], 0, WIDE_M), wrapInto(-originM[1], 0, WIDE_M))
    u.rider.value.set(at.x, at.z)
    u.eye.value.copy(eye)
    u.time.value = seconds
    for (const b of this.beds) b.mesh.geometry.instanceCount = Math.round(b.count * share)
  }

  /** The patch's heights as a picture the plants look themselves up in, painted again when the patch's have changed. */
  private readHeights(geometry: THREE.BufferGeometry): void {
    const pos = geometry.getAttribute('position') as THREE.BufferAttribute | undefined
    if (!pos || (this.seen.geometry === geometry && this.seen.version === pos.version)) return
    this.seen = { geometry, version: pos.version }
    const n = this.ground.level.cells + 1
    if (!this.heights) {
      this.heights = new THREE.DataTexture(new Float32Array(n * n), n, n, THREE.RedFormat, THREE.FloatType)
      this.uniforms.heights.value = this.heights
    }
    const data = this.heights.image.data as unknown as Float32Array
    for (let i = 0; i < n * n; i++) data[i] = pos.getY(i)
    this.heights.needsUpdate = true
  }

  dispose(): void {
    this.heights?.dispose()
  }
}
