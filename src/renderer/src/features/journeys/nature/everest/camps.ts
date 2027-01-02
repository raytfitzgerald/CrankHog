import { pathAt, type RoadPath } from '@core/nature'
import { BALCONY_M, COL_M } from '@core/nature/everest'
import { TENTS, type Tent } from '@core/nature/everest/blocks'
import { pick } from '@core/nature/noise'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { COUNTRY_PLACE, countryMaterial, type CountryUniforms } from '../country-shaders'
import type { KitContext } from '../kits'
import { blockShape } from './block-shapes'
import { line } from './ropes'

// What people have carried up: tents, prayer flags, the cairn at Base Camp, the
// empty oxygen bottles at the South Col, and what's tied down at the top.

const SEEN_M = 700
const COLOURS: Record<Tent['colour'], number> = { yellow: 0xd79a12, orange: 0xd9600c, red: 0xb32a12, blue: 0x1f5a9c, white: 0xd9d8d2 }
/** Sky, wind, fire, water, earth, always in that order. */
const FLAGS = [0x1d4fa3, 0xe9e7de, 0xc2281c, 0x1d7a3e, 0xe0a917] as const

const cloth = (u: CountryUniforms, seconds: { value: number }): THREE.MeshLambertMaterial =>
  countryMaterial(
    u,
    {
      name: 'everest-cloth',
      uniforms: { seconds },
      vertexHead: 'attribute float blow;uniform float seconds;varying float vBlow;',
      vertex: '{float s=seconds*6.5+position.x*1.7+position.z*2.3;transformed+=vec3(sin(s)*.10+.07,cos(s*1.3)*.05,sin(s*.8+1.)*.10)*blow;vBlow=sin(s+blow*2.)*blow;}',
      head: `varying float vBlow;uniform sampler2D shade;uniform float boxM,sunBack;${COUNTRY_PLACE}`,
      colour: 'diffuseColor.rgb*=.9+.2*fb(vWorld.xz*1.7+vWorld.y)+.12*vBlow;',
      light: 'float lit=texture2D(shade,placeOf(vWorld).xy/boxM+.5).r;reflectedLight.directDiffuse*=sunBack*lit;reflectedLight.indirectDiffuse*=1.25;',
    },
    { vertexColors: true, side: THREE.DoubleSide },
  )

function paint(g: THREE.BufferGeometry, colour: number | ((x: number, y: number, z: number, out: THREE.Color) => void), blow: (x: number, y: number, z: number) => number = () => 0): THREE.BufferGeometry {
  const flat = g.index ? g.toNonIndexed() : g
  for (const k of Object.keys(flat.attributes)) if (k !== 'position' && k !== 'normal') flat.deleteAttribute(k)
  const at = flat.getAttribute('position')
  const color = new Float32Array(at.count * 3)
  const b = new Float32Array(at.count)
  const c = new THREE.Color()
  for (let i = 0; i < at.count; i++) {
    if (typeof colour === 'number') c.set(colour)
    else colour(at.getX(i), at.getY(i), at.getZ(i), c)
    color.set([c.r, c.g, c.b], i * 3)
    b[i] = blow(at.getX(i), at.getY(i), at.getZ(i))
  }
  flat.setAttribute('color', new THREE.BufferAttribute(color, 3))
  flat.setAttribute('blow', new THREE.BufferAttribute(b, 1))
  return flat
}

/** A dome on crossed poles, with a porch, a door and a band of darker cloth down in the snow. */
function dome(t: Tent, seed: number): THREE.BufferGeometry {
  const R = t.size / 2
  const H = R * 0.86
  const g = new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2)
  const at = g.getAttribute('position')
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)]
    const turn = Math.atan2(z, x)
    // pulled tight between four poles, so it sags in between
    const tight = 0.9 + 0.1 * Math.abs(Math.cos(turn * 2)) ** 0.6
    const k = tight + (1 - tight) * y * 0.6
    const porch = 1 + 0.34 * Math.max(0, Math.cos(turn)) ** 8 * (1 - y * 0.8)
    at.setXYZ(i, x * k * R * porch, y ** 0.86 * H, z * k * R)
  }
  g.computeVertexNormals()
  const main = new THREE.Color(COLOURS[t.colour])
  const body = paint(g, (x, y, z, c) => {
    const turn = Math.atan2(z, x)
    c.copy(main)
    const pole = Math.abs(((turn / (Math.PI / 2) + 4.5) % 1) - 0.5)
    if (pole < 0.05) c.multiplyScalar(0.45)
    if (Math.abs(turn) < 0.36 && y < H * 0.62) c.set(0x2a2622).lerp(main, 0.25)
    else if (y < H * 0.16) c.multiplyScalar(0.55)
  })
  // pulled out tight to pegs all round
  const from = new THREE.Vector3()
  const guys = Array.from({ length: 6 }, (_, k) => {
    const a = ((k + 0.5) / 6) * Math.PI * 2 + pick(seed, k) * 0.2
    const [c, s] = [Math.cos(a), Math.sin(a)]
    return bare(line([new THREE.Vector3(c * R * 0.72, H * 0.62, s * R * 0.72), new THREE.Vector3(c * R * 1.55, 0.02, s * R * 1.55)], from, 0.006, 0xd8d2c0))
  })
  return mergeGeometries([body, ...guys])
}

/** A line as cloth's material wants it: it doesn't blow, and no hand has hold of it. */
const bare = (g: THREE.BufferGeometry): THREE.BufferGeometry => {
  const at = g.getAttribute('color') as THREE.BufferAttribute
  const c = new THREE.Color().fromBufferAttribute(at, 0)
  return paint(g, (_x, _y, _z, out) => out.copy(c))
}

/** The cook tent: a frame of poles showing through the cloth, which hangs in between, and a door with its flaps tied back. */
function mess(t: Tent): THREE.BufferGeometry {
  const [w, l, wall, top] = [t.size * 0.42, t.size * 0.72, 1.7, 2.7]
  const s = new THREE.Shape([new THREE.Vector2(-w, 0), new THREE.Vector2(w, 0), new THREE.Vector2(w * 1.02, wall), new THREE.Vector2(0, top), new THREE.Vector2(-w * 1.02, wall)])
  const g = new THREE.ExtrudeGeometry(s, { depth: l * 2, bevelEnabled: false, steps: 6 })
  g.translate(0, 0, -l)
  const pos = g.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)]
    if (Math.abs(z) > l - 0.01) continue
    // no pole here: the cloth's in a little, and the ridge down
    const between = (Math.abs(((z / l + 1) * 1.5) % 1) - 0.5) ** 2 < 0.2 ? 1 : 0
    pos.setXYZ(i, x * (1 - 0.05 * between), y * (1 - 0.035 * between), z)
  }
  g.computeVertexNormals()
  const main = new THREE.Color(COLOURS[t.colour])
  const dark = new THREE.Color(0x3a3d42)
  const body = paint(g, (x, y, z, c) => {
    c.copy(main)
    if (Math.abs(z) > l - 0.01 && Math.abs(x) < 0.1 && y > 2.6) c.copy(dark)
    if (y < 0.1) c.multiplyScalar(0.6)
  })
  const door = paint(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.55, 0), new THREE.Vector2(0.55, 0), new THREE.Vector2(0.5, 1.55), new THREE.Vector2(0.28, 1.95), new THREE.Vector2(-0.28, 1.95), new THREE.Vector2(-0.5, 1.55)])), 0x15171b)
  door.translate(0, 0, l + 0.02)
  const parts = [body, door]
  for (const side of [-1, 1]) {
    const flap = paint(new THREE.CylinderGeometry(0.07, 0.1, 1.75, 8), (_x, _y, _z, c) => c.copy(main).multiplyScalar(0.8))
    flap.translate(side * 0.6, 0.9, l + 0.07)
    parts.push(flap)
  }
  const from = new THREE.Vector3()
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
  const pole = (...at: THREE.Vector3[]) => parts.push(bare(line(at, from, 0.035, 0x4a4d52)))
  const guy = (...at: THREE.Vector3[]) => parts.push(bare(line(at, from, 0.008, 0xd8d2c0)))
  const out = 1.015
  for (const z of [-l, -l / 3, l / 3, l]) {
    pole(v(-w * out, 0, z), v(-w * 1.02 * out, wall, z), v(0, top * out, z), v(w * 1.02 * out, wall, z), v(w * out, 0, z))
    for (const side of [-1, 1]) guy(v(side * w * 1.03, wall, z), v(side * (w + 1.5), 0.02, z))
  }
  pole(v(0, top * out, -l), v(0, top * out, l))
  for (const side of [-1, 1]) pole(v(side * w * 1.03, wall, -l), v(side * w * 1.03, wall, l))
  return mergeGeometries(parts)
}

/** Flags on a string between two places, hanging and blowing. */
export function flags(a: THREE.Vector3, b: THREE.Vector3, sag: number, size: number, seed: number): THREE.BufferGeometry[] {
  const long = a.distanceTo(b)
  const n = Math.max(3, Math.floor(long / (size * 1.25)))
  const on = (t: number) => a.clone().lerp(b, t).add(new THREE.Vector3(0, -sag * 4 * t * (1 - t), 0))
  const out: THREE.BufferGeometry[] = []
  for (let i = 0; i < n; i++) {
    const [p, q] = [on((i + 0.1) / n), on((i + 0.9) / n)]
    const h = size * (1.05 + 0.2 * pick(i, seed))
    const swing = (pick(i, seed + 5) - 0.3) * 0.5 * h
    const away = new THREE.Vector3(-(q.z - p.z), 0, q.x - p.x).normalize().multiplyScalar(swing)
    const g = new THREE.BufferGeometry()
    const [lp, lq] = [p.clone().add(away).setY(p.y - h), q.clone().add(away).setY(q.y - h)]
    g.setAttribute('position', new THREE.Float32BufferAttribute([...p.toArray(), ...lp.toArray(), ...q.toArray(), ...q.toArray(), ...lp.toArray(), ...lq.toArray()], 3))
    g.computeVertexNormals()
    const f = paint(g, FLAGS[i % 5]!)
    f.getAttribute('blow').array.set([0, 1, 0, 0, 1, 1].map((v) => v * size * 2.4))
    out.push(f)
  }
  return out
}

export const stringOf = (a: THREE.Vector3, b: THREE.Vector3, sag: number, from: THREE.Vector3): THREE.BufferGeometry =>
  line(
    Array.from({ length: 13 }, (_, k) => a.clone().lerp(b, k / 12).add(new THREE.Vector3(0, -sag * 4 * (k / 12) * (1 - k / 12), 0))),
    from,
    0.006,
    0xb8b2a4,
  )

interface Placed {
  mesh: THREE.Object3D
  m: number
  /** Where it stands, and how far over the ground its middle is. */
  x: number
  y: number
  up: number
  /** Once the ground's as fine as it gets there's no need to look again. */
  looks: number
}

export class Camps {
  readonly group = new THREE.Group()
  private readonly placed: Placed[] = []
  private readonly cloth: THREE.MeshLambertMaterial
  private turn = 0

  constructor(
    private readonly c: KitContext,
    path: RoadPath,
    topM: number,
    seconds: { value: number },
    lines: THREE.Material,
  ) {
    this.cloth = cloth(c.u, seconds)
    TENTS.forEach((t, i) => {
      const p = pathAt(path, t.m)
      const g = t.colour === 'white' || t.size > 4.5 ? mess(t) : dome(t, i)
      const mesh = new THREE.Mesh(g, this.cloth)
      mesh.rotation.y = -p.heading + t.turn
      this.add(mesh, t.m, p.x + Math.cos(p.heading) * t.off, p.y - Math.sin(p.heading) * t.off, -0.04)
    })
    this.cairn(path, lines)
    this.bottles(path)
    this.top(path, topM, lines)
  }

  private add(mesh: THREE.Object3D, m: number, x: number, y: number, up: number): void {
    mesh.visible = false
    mesh.traverse((o) => {
      if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true
    })
    this.placed.push({ mesh, m, x, y, up, looks: 0 })
    this.group.add(mesh)
  }

  /** Base Camp's stone altar, with strings of flags from its pole to the ground all round. */
  private cairn(path: RoadPath, lines: THREE.Material): void {
    const M = 118
    const p = pathAt(path, M)
    const all = new THREE.Group()
    const stones: THREE.BufferGeometry[] = []
    let up = 0
    for (let row = 0; row < 7; row++) {
      const r = 1.25 * (1 - row / 9.5)
      const n = Math.max(3, Math.round(r * 7))
      const h = 0.34
      for (let k = 0; k < n; k++) {
        const g = blockShape((row * 5 + k) % 16, false)
        const a = (k / n + row * 0.13) * Math.PI * 2
        g.scale(0.66, h * 1.15, 0.5)
        g.rotateY(-a + pick(k, row))
        g.translate(Math.cos(a) * r * 0.72, up + h / 2, Math.sin(a) * r * 0.72)
        const grey = 0.2 + 0.25 * pick(k + 3, row)
        stones.push(paint(g, (_x, _y, _z, c) => c.setRGB(grey, grey * 0.94, grey * 0.87)))
      }
      up += h * 0.86
    }
    const from = new THREE.Vector3()
    const top = new THREE.Vector3(0, 5.6, 0)
    const strings: THREE.BufferGeometry[] = [line([new THREE.Vector3(0, 1.5, 0), top], from, 0.045, 0x8a7a62)]
    for (let k = 0; k < 7; k++) {
      const a = 0.35 + (k / 7) * Math.PI * 2
      const far = 15 + 5 * pick(k, 71)
      const end = new THREE.Vector3(Math.cos(a) * far, 0.5, Math.sin(a) * far)
      strings.push(stringOf(top, end, 1.1, from))
      stones.push(...flags(top, end, 1.1, 0.34, k))
    }
    all.add(new THREE.Mesh(mergeGeometries(stones), this.cloth), new THREE.Mesh(mergeGeometries(strings), lines))
    const LEFT = 7.5
    this.add(all, M, p.x - Math.cos(p.heading) * LEFT, p.y + Math.sin(p.heading) * LEFT, 0)
  }

  private bottles(path: RoadPath): void {
    for (let heap = 0; heap < 5; heap++) {
      const m = heap === 4 ? BALCONY_M : COL_M + 4 + heap * 11
      const p = pathAt(path, m)
      const parts: THREE.BufferGeometry[] = []
      for (let k = 0; k < 9; k++) {
        // about 60 cm with its valve, lying where it was dropped
        const turn = pick(k, heap) * Math.PI
        const [x, z] = [(k % 3) * 0.62 - 0.62 + (pick(k, heap + 9) - 0.5) * 0.3, Math.floor(k / 3) * 0.5 - 0.5 + (pick(k, heap + 19) - 0.5) * 0.25]
        const body = paint(new THREE.CapsuleGeometry(0.048, 0.38, 5, 14), k % 4 === 0 ? 0xb9bcc0 : [0xc4561a, 0xc4561a, 0x2f6fae][k % 3]!)
        const neck = paint(new THREE.CylinderGeometry(0.016, 0.02, 0.05, 8).translate(0, 0.255, 0), 0x9a9da2)
        const valve = paint(new THREE.BoxGeometry(0.055, 0.045, 0.03).translate(0, 0.298, 0), 0x3a3d42)
        for (const g of [body, neck, valve]) {
          g.rotateZ(Math.PI / 2)
          g.rotateY(turn)
          g.translate(x, 0.035, z)
          parts.push(g)
        }
      }
      const off = (heap % 2 ? 1 : -1) * (2.6 + pick(heap, 7) * 2)
      this.add(new THREE.Mesh(mergeGeometries(parts), this.cloth), m, p.x + Math.cos(p.heading) * off, p.y - Math.sin(p.heading) * off, 0)
    }
  }

  /** The top of the world: a pole, flags by the armful, and scarves. */
  private top(path: RoadPath, topM: number, lines: THREE.Material): void {
    const p = pathAt(path, topM - 0.5)
    const all = new THREE.Group()
    const from = new THREE.Vector3()
    const pole = new THREE.Vector3(0, 1.75, 0)
    const strings = [line([new THREE.Vector3(0, -0.5, 0), pole], from, 0.022, 0xb9bcc0)]
    const parts: THREE.BufferGeometry[] = []
    for (let k = 0; k < 6; k++) {
      const a = 0.5 + (k / 6) * Math.PI * 2
      const end = new THREE.Vector3(Math.cos(a) * 4.2, -1.1, Math.sin(a) * 4.2)
      strings.push(stringOf(pole, end, 0.25, from))
      parts.push(...flags(pole, end, 0.25, 0.24, k + 20))
    }
    for (let k = 0; k < 26; k++) {
      const a = pick(k, 41) * Math.PI * 2
      const r = pick(k, 42) * 0.8
      const [u, v] = [new THREE.Vector3(Math.cos(a) * r, 0.1 + 0.35 * (1 - r), Math.sin(a) * r), new THREE.Vector3(Math.cos(a + 1) * (r + 0.4), 0.05, Math.sin(a + 1) * (r + 0.4))]
      parts.push(...flags(u, v, 0, 0.2, k))
    }
    all.add(new THREE.Mesh(mergeGeometries(parts), this.cloth), new THREE.Mesh(mergeGeometries(strings), lines))
    const on = 2.2
    this.add(all, topM, p.x + Math.sin(p.heading) * on + Math.cos(p.heading) * 1.1, p.y + Math.cos(p.heading) * on - Math.sin(p.heading) * 1.1, 0)
  }

  update(m: number): void {
    // a few a frame look where the ground is, as it comes in finer
    const n = this.placed.length
    for (let k = 0; k < 6; k++) {
      const s = this.placed[this.turn++ % n]!
      const near = Math.abs(s.m - m) < SEEN_M
      const z = near ? this.c.groundAt(s.x, s.y) : null
      s.mesh.visible = z !== null
      if (z !== null) s.mesh.position.set(s.x, z + s.up, -s.y)
    }
  }

  dispose(): void {
    this.group.traverse((o) => {
      if (o instanceof THREE.Mesh) (o as THREE.Mesh).geometry.dispose()
    })
    this.cloth.dispose()
  }
}
