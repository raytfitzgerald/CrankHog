// What the 3D extras are built with: materials, shapes, soft particles, and the
// drawings more than one item uses (a sword, a dragon, its fire, a bird, a
// flag). Ported from the approved 3D mockups (December 2026).
import * as THREE from 'three'
import type { Kx, Built } from './frame'

export type V3 = THREE.Vector3
export const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const TAU = Math.PI * 2
export function hash(a: number, b: number): number {
  let h = (a * 374761393 + b * 668265263) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

// ---------------- materials and shapes ----------------
export interface MatOpts { rough?: number; metal?: number; emissive?: string; ei?: number; opacity?: number; side?: THREE.Side; flat?: boolean; additive?: boolean; vc?: boolean; map?: THREE.Texture; depthWrite?: boolean }
export function mat(color: string, o: MatOpts = {}): THREE.Material {
  if (o.additive) return new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o.opacity ?? 1, blending: THREE.AdditiveBlending, depthWrite: false, side: o.side ?? THREE.FrontSide, vertexColors: !!o.vc, map: o.map ?? null })
  return new THREE.MeshStandardMaterial({
    color, roughness: o.metal ? Math.max(0.3, o.rough ?? 0.6) : o.rough ?? 0.6, metalness: Math.min(0.45, o.metal ?? 0), emissive: o.emissive ?? '#000000', emissiveIntensity: o.ei ?? 1,
    transparent: o.opacity !== undefined, opacity: o.opacity ?? 1, side: o.side ?? THREE.FrontSide, flatShading: !!o.flat, vertexColors: !!o.vc, map: o.map ?? null,
    depthWrite: o.depthWrite ?? true,
  })
}
export const Y = v(0, 1, 0)
export function mesh(g: THREE.BufferGeometry, m: THREE.Material, p?: V3 | [number, number, number], r?: [number, number, number], s?: [number, number, number]): THREE.Mesh {
  const o = new THREE.Mesh(g, m)
  if (Array.isArray(p)) o.position.set(...p)
  else if (p) o.position.copy(p)
  if (r) o.rotation.set(...r)
  if (s) o.scale.set(...s)
  return o
}
export const sphere = (r: number, m: THREE.Material, p?: [number, number, number], s?: [number, number, number], seg = 16) => mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.75)), m, p, undefined, s)
export const box = (w: number, h: number, d: number, m: THREE.Material, p?: [number, number, number], r?: [number, number, number]) => mesh(new THREE.BoxGeometry(w, h, d), m, p, r)
/** A cylinder from a to b. */
export function rod(a: V3, b: V3, r: number, m: THREE.Material, r2 = r, seg = 10): THREE.Mesh {
  const d = b.clone().sub(a)
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, d.length(), seg), m)
  o.position.copy(a).addScaledVector(d, 0.5)
  o.quaternion.setFromUnitVectors(Y, d.normalize())
  return o
}
/** How finely a tube's length is measured: three's default for a curve. */
const ARC = 200
/**
 * A tube along points whose radius runs from r0 to r1 (or follows `rf(u)`), with optional per-vertex colour. `arc` is
 * how many steps its length is measured in to space the rings evenly (three's 200 by default): a short tube laid
 * again every frame can do with far fewer.
 */
export function taper(pts: V3[], r0: number, r1: number, opts: { radial?: number; segs?: number; arc?: number; rf?: (u: number) => number; colour?: (u: number, ang: number) => THREE.Color } = {}): THREE.BufferGeometry {
  const radial = opts.radial ?? 8
  const segs = opts.segs ?? Math.max(8, pts.length * 4)
  const g = new THREE.BufferGeometry()
  const pos = new Float32Array((segs + 1) * (radial + 1) * 3)
  const col = opts.colour ? new Float32Array((segs + 1) * (radial + 1) * 3) : null
  const idx: number[] = []
  for (let i = 0; i < segs; i++) for (let j = 0; j < radial; j++) { const a = i * (radial + 1) + j, b = a + radial + 1; idx.push(a, b, a + 1, b, b + 1, a + 1) }
  g.setIndex(idx)
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  ;g.userData = { segs, radial, r0, r1, arc: Math.max(1, Math.round(opts.arc ?? ARC)), rf: opts.rf, colour: opts.colour }
  retaper(g, pts)
  return g
}
export const _t = v(), _n = v(), _b = v(), _p = v()
const _t0 = v(), _ax = v(), _q1 = v(), _q2 = v(), _e0 = v(), _e3 = v(), _rot = new THREE.Matrix4()
/**
 * The point at parameter `t` on the centripetal Catmull-Rom curve through
 * `pts`: what three's CatmullRomCurve3.getPoint gives, without the garbage its
 * polynomials make on every call. Each axis is worked out inline, as three
 * works it: as a function of its own, called for each axis, its doubles were
 * boxed on the way in and out (about 160 bytes of garbage a point).
 */
export function crPoint(pts: V3[], t: number, out: V3): V3 {
  const l = pts.length
  const p = (l - 1) * t
  let i = Math.floor(p)
  let w = p - i
  if (w === 0 && i === l - 1) {
    i = l - 2
    w = 1
  }
  const p0 = i > 0 ? pts[i - 1]! : _e0.subVectors(pts[0]!, pts[1]!).add(pts[0]!)
  const p1 = pts[i]!
  const p2 = pts[i + 1]!
  const p3 = i + 2 < l ? pts[i + 2]! : _e3.subVectors(pts[l - 1]!, pts[l - 2]!).add(pts[l - 1]!)
  let dt0 = Math.pow(p0.distanceToSquared(p1), 0.25)
  let dt1 = Math.pow(p1.distanceToSquared(p2), 0.25)
  let dt2 = Math.pow(p2.distanceToSquared(p3), 0.25)
  if (dt1 < 1e-4) dt1 = 1.0
  if (dt0 < 1e-4) dt0 = dt1
  if (dt2 < 1e-4) dt2 = dt1
  const w2 = w * w
  const w3 = w2 * w
  // per axis: the span's tangents at p1 and p2, scaled to it, then the cubic at w
  let x0 = p0.x, x1 = p1.x, x2 = p2.x, x3 = p3.x
  let t1 = ((x1 - x0) / dt0 - (x2 - x0) / (dt0 + dt1) + (x2 - x1) / dt1) * dt1
  let t2 = ((x2 - x1) / dt1 - (x3 - x1) / (dt1 + dt2) + (x3 - x2) / dt2) * dt1
  const x = x1 + t1 * w + (-3 * x1 + 3 * x2 - 2 * t1 - t2) * w2 + (2 * x1 - 2 * x2 + t1 + t2) * w3
  x0 = p0.y
  x1 = p1.y
  x2 = p2.y
  x3 = p3.y
  t1 = ((x1 - x0) / dt0 - (x2 - x0) / (dt0 + dt1) + (x2 - x1) / dt1) * dt1
  t2 = ((x2 - x1) / dt1 - (x3 - x1) / (dt1 + dt2) + (x3 - x2) / dt2) * dt1
  const y = x1 + t1 * w + (-3 * x1 + 3 * x2 - 2 * t1 - t2) * w2 + (2 * x1 - 2 * x2 + t1 + t2) * w3
  x0 = p0.z
  x1 = p1.z
  x2 = p2.z
  x3 = p3.z
  t1 = ((x1 - x0) / dt0 - (x2 - x0) / (dt0 + dt1) + (x2 - x1) / dt1) * dt1
  t2 = ((x2 - x1) / dt1 - (x3 - x1) / (dt1 + dt2) + (x3 - x2) / dt2) * dt1
  const z = x1 + t1 * w + (-3 * x1 + 3 * x2 - 2 * t1 - t2) * w2 + (2 * x1 - 2 * x2 + t1 + t2) * w3
  return out.set(x, y, z)
}
/** The curve parameter `u` of the way along it, from lengths measured at even steps (three's getUtoTmapping). */
function arcToT(len: Float64Array, u: number): number {
  const il = len.length
  const target = u * len[il - 1]!
  let low = 0, high = il - 1, i: number
  while (low <= high) {
    i = Math.floor(low + (high - low) / 2)
    const c = len[i]! - target
    if (c < 0) low = i + 1
    else if (c > 0) high = i - 1
    else {
      high = i
      break
    }
  }
  i = high
  if (len[i] === target) return i / (il - 1)
  return (i + (target - len[i]!) / (len[i + 1]! - len[i]!)) / (il - 1)
}
/**
 * Lays a `taper` tube along new points, making no garbage: the same rings
 * three's arc-length points and Frenet frames would give (the tube's length
 * measured into a buffer it keeps, the frames carried ring to ring), worked
 * out here because three's curve allocates on every point it's asked for.
 */
export function retaper(g: THREE.BufferGeometry, pts: V3[]): void {
  const d = g.userData as { segs: number; radial: number; r0: number; r1: number; arc: number; rf?: (u: number) => number; colour?: (u: number, ang: number) => THREE.Color; len?: Float64Array }
  const { segs, radial, r0, r1, arc, rf, colour } = d
  const len = (d.len ??= new Float64Array(arc + 1))
  crPoint(pts, 0, _q1)
  let sum = 0
  for (let k = 1; k <= arc; k++) {
    crPoint(pts, k / arc, _q2)
    sum += _q2.distanceTo(_q1)
    len[k] = sum
    _q1.copy(_q2)
  }
  const pos = g.getAttribute('position') as THREE.BufferAttribute
  const col = g.getAttribute('color') as THREE.BufferAttribute | undefined
  for (let i = 0; i <= segs; i++) {
    const u = i / segs
    const t = arcToT(len, u)
    crPoint(pts, t, _p)
    // the tangent as three's getTangent takes it
    crPoint(pts, Math.max(0, t - 1e-4), _q1)
    crPoint(pts, Math.min(1, t + 1e-4), _q2)
    _t.subVectors(_q2, _q1).normalize()
    if (i === 0) {
      // the first normal: square to the tangent, toward its smallest axis
      const tx = Math.abs(_t.x), ty = Math.abs(_t.y), tz = Math.abs(_t.z)
      let min = Number.MAX_VALUE
      if (tx <= min) {
        min = tx
        _n.set(1, 0, 0)
      }
      if (ty <= min) {
        min = ty
        _n.set(0, 1, 0)
      }
      if (tz <= min) _n.set(0, 0, 1)
      _ax.crossVectors(_t, _n).normalize()
      _n.crossVectors(_t, _ax)
    } else {
      // each next normal turned with the tangent (parallel transport)
      _ax.crossVectors(_t0, _t)
      if (_ax.length() > Number.EPSILON) {
        _ax.normalize()
        _n.applyMatrix4(_rot.makeRotationAxis(_ax, Math.acos(THREE.MathUtils.clamp(_t0.dot(_t), -1, 1))))
      }
    }
    _b.crossVectors(_t, _n)
    _t0.copy(_t)
    const r = rf ? rf(u) : r0 + (r1 - r0) * u
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * TAU
      const k = i * (radial + 1) + j
      pos.setXYZ(k, _p.x + r * (Math.cos(a) * _n.x + Math.sin(a) * _b.x), _p.y + r * (Math.cos(a) * _n.y + Math.sin(a) * _b.y), _p.z + r * (Math.cos(a) * _n.z + Math.sin(a) * _b.z))
      if (col && colour) {
        const c = colour(u, Math.cos(a) * _n.y + Math.sin(a) * _b.y)
        col.setXYZ(k, c.r, c.g, c.b)
      }
    }
  }
  pos.needsUpdate = true
  if (col) col.needsUpdate = true
  g.computeVertexNormals()
  g.computeBoundingSphere()
}
export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}
export let softTex: THREE.Texture | null = null
/** The soft dot every glow and particle shares: marked shared, so freeing one item never frees it from the rest. */
export const soft = () => {
  if (!softTex) {
    softTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64) })
    softTex.userData.shared = true
  }
  return softTex
}

// ---------------- particles: points with their own size and alpha ----------------
export class Particles {
  readonly obj: THREE.Points
  private pos: Float32Array
  private col: Float32Array
  private size: Float32Array
  /** The drawing buffer's height, px (frame.ts setParticleViewport): a particle's size is its world size projected. */
  static viewH = { value: 800 }
  private static readonly colours = new Map<string, readonly [number, number, number]>()
  constructor(
    readonly n: number,
    additive = true,
  ) {
    const g = new THREE.BufferGeometry()
    this.pos = new Float32Array(n * 3)
    this.col = new Float32Array(n * 4)
    this.size = new Float32Array(n)
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3))
    g.setAttribute('pcolor', new THREE.BufferAttribute(this.col, 4))
    g.setAttribute('psize', new THREE.BufferAttribute(this.size, 1))
    // sized by projecting a point its size above it, so it works with any projection (the map's is a plain matrix)
    const m = new THREE.ShaderMaterial({
      uniforms: { uTex: { value: soft() }, uViewH: Particles.viewH },
      vertexShader:
        'attribute vec4 pcolor; attribute float psize; uniform float uViewH; varying vec4 vC; void main(){ vC = pcolor; vec4 mv = modelViewMatrix * vec4(position,1.0); vec4 c = projectionMatrix * mv; vec4 u = projectionMatrix * (mv + vec4(0.0, psize, 0.0, 0.0)); gl_PointSize = c.w > 0.0 && u.w > 0.0 ? abs(u.y / u.w - c.y / c.w) * uViewH * 0.5 : 0.0; gl_Position = c; }',
      fragmentShader: 'uniform sampler2D uTex; varying vec4 vC; void main(){ vec4 t = texture2D(uTex, gl_PointCoord); gl_FragColor = vec4(vC.rgb, vC.a * t.a); }',
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    })
    this.obj = new THREE.Points(g, m)
    this.obj.frustumCulled = false
  }
  private c = new THREE.Color()
  set(i: number, x: number, y: number, z: number, hex: string, a: number, s: number): void {
    this.pos[i * 3] = x
    this.pos[i * 3 + 1] = y
    this.pos[i * 3 + 2] = z
    // colours parsed once each, not per particle per frame
    let c = Particles.colours.get(hex)
    if (!c) {
      this.c.set(hex)
      c = [this.c.r, this.c.g, this.c.b]
      Particles.colours.set(hex, c)
    }
    const j = i * 4
    this.col[j] = c[0]
    this.col[j + 1] = c[1]
    this.col[j + 2] = c[2]
    this.col[j + 3] = Math.max(0, Math.min(1, a))
    this.size[i] = s
  }
  done(): void {
    for (const key of ['position', 'pcolor', 'psize']) (this.obj.geometry.getAttribute(key) as THREE.BufferAttribute).needsUpdate = true
  }
}
export const FIRE = (q: number) => (q < 0.2 ? '#fff3c4' : q < 0.45 ? '#ffd04a' : q < 0.7 ? '#ff8a2a' : '#e8501a')

// ---------------- shared builders ----------------
export const C = { steel: '#d9dde3', gold: '#f2c230', goldD: '#b8862b', red: '#e0383b', redD: '#a8212b', orange: '#ec7a1c', white: '#f4f4f0', ink: '#1b1d22', leather: '#5a3a1e', wood: '#b07a45', woodD: '#7a5230', azure: '#77c3ff', hair: '#3b2518' }
export function sword(o: { len: number; w: number; blade: string; edge?: string; grip: string; pommel: string; guard: string; guardW: number; emissive?: string; ei?: number; thick?: number }): { g: THREE.Group; tip: V3 } {
  const g = new THREE.Group()
  const bm = mat(o.blade, { metal: o.emissive ? 0.2 : 0.85, rough: 0.28, emissive: o.emissive, ei: o.ei ?? 1 })
  const th = o.thick ?? 0.012
  // the blade along +Y from the guard, a diamond section, and a point
  const shape = new THREE.Shape()
  shape.moveTo(-o.w / 2, 0); shape.lineTo(o.w / 2, 0); shape.lineTo(o.w / 2, o.len * 0.88); shape.lineTo(0, o.len); shape.lineTo(-o.w / 2, o.len * 0.88); shape.closePath()
  const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: th, bevelEnabled: true, bevelThickness: th * 0.5, bevelSize: o.w * 0.18, bevelSegments: 1 }), bm)
  blade.position.z = -th / 2
  g.add(blade)
  if (o.edge) g.add(mesh(new THREE.BoxGeometry(o.w * 0.12, o.len * 0.85, th * 2.2), mat(o.edge, { emissive: o.edge, ei: 1.2 }), [0, o.len * 0.44, 0]))
  g.add(box(o.guardW, 0.025, 0.035, mat(o.guard, { metal: 0.7, rough: 0.3 }), [0, -0.012, 0]))
  g.add(mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.2, 10), mat(o.grip, { rough: 0.8 }), [0, -0.125, 0]))
  g.add(sphere(0.026, mat(o.pommel, { metal: 0.7, rough: 0.3, emissive: o.emissive ? o.pommel : undefined, ei: 0.6 }), [0, -0.235, 0]))
  return { g, tip: v(0, o.len, 0) }
}
/** Lays `g` (built along +Y from its origin) from `a` toward `b`, in the frame both are given in. */
export function lay(g: THREE.Object3D, a: V3, b: V3, spin = 0): void {
  g.position.copy(a)
  g.quaternion.setFromUnitVectors(Y, b.clone().sub(a).normalize())
  if (spin) g.rotateY(spin)
}
export function strapAcross(k: Kx, m = mat(C.leather, { rough: 0.8 })): THREE.Mesh {
  const z = k.backZ
  return new THREE.Mesh(taper([v(-0.16, 0.16, z + 0.02), v(-0.12, 0.2, 0.06), v(0, 0.05, 0.14), v(0.13, -0.2, 0.13), v(0.18, -0.3, z + 0.08), v(0.05, -0.1, z - 0.005), v(-0.16, 0.16, z + 0.02)], 0.012, 0.012, { radial: 4, segs: 60 }), m)
}

/** A bat-winged, horned, spade-tailed dragon facing +Z, 1 m from snout to the middle of its body at s = 1. */
export function dragon(p: { body: string; belly: string; wing: string; horn: string; eye: string }, flapSpeed: number, opts: { walk?: boolean; shell?: boolean; wingK?: number } = {}): { g: THREE.Group; update: (t: number) => void; mouth: THREE.Object3D } {
  const g = new THREE.Group()
  const body = mat(p.body, { rough: 0.55, flat: true })
  const bodyC = new THREE.Color(p.body), bellyC = new THREE.Color(p.belly)
  const spineGeom = taper(
    [v(0, 0.1, -1.7), v(0, 0.18, -1.2), v(0, 0.05, -0.75), v(0, 0, -0.35), v(0, 0, 0), v(0, 0.06, 0.3), v(0, 0.3, 0.52), v(0, 0.58, 0.66), v(0, 0.72, 0.8)],
    0, 0,
    { radial: 12, segs: 70, rf: (u) => (u < 0.55 ? 0.015 + 0.24 * Math.pow(u / 0.55, 1.6) : u < 0.72 ? 0.255 - (u - 0.55) * 0.9 : 0.1), colour: (_u, ny) => (ny < -0.25 ? bellyC : bodyC) },
  )
  const spineMesh = new THREE.Mesh(spineGeom, mat('#ffffff', { rough: 0.55, vc: true, flat: true }))
  g.add(spineMesh)
  const head = new THREE.Group()
  head.position.set(0, 0.76, 0.86)
  head.add(sphere(0.13, body, [0, 0, 0], [1, 0.85, 1.15], 12))
  head.add(sphere(0.1, body, [0, -0.03, 0.17], [0.85, 0.65, 1.35], 12))
  head.add(sphere(0.085, mat(p.belly, { rough: 0.6 }), [0, -0.075, 0.15], [0.8, 0.35, 1.3], 10))
  const hornM = mat(p.horn, { rough: 0.4 })
  for (const sx of [-1, 1]) {
    head.add(new THREE.Mesh(taper([v(sx * 0.06, 0.07, -0.03), v(sx * 0.09, 0.13, -0.13), v(sx * 0.1, 0.16, -0.27)], 0.03, 0.004, { radial: 6 }), hornM))
    head.add(sphere(0.022, mat(p.eye, { emissive: p.eye, ei: 0.8 }), [sx * 0.085, 0.04, 0.09], undefined, 8))
    head.add(sphere(0.012, mat('#111111'), [sx * 0.035, 0.0, 0.33], undefined, 6))
  }
  g.add(head)
  const mouth = new THREE.Object3D()
  mouth.position.set(0, -0.05, 0.36)
  head.add(mouth)
  // spikes down the back
  const spikeM = mat(p.horn, { rough: 0.5 })
  const curve = new THREE.CatmullRomCurve3([v(0, 0.1, -1.7), v(0, 0.18, -1.2), v(0, 0.05, -0.75), v(0, 0, -0.35), v(0, 0, 0), v(0, 0.06, 0.3), v(0, 0.3, 0.52), v(0, 0.58, 0.66)])
  for (let i = 1; i < 12; i++) {
    const u = 0.08 + i * 0.07
    const pt = curve.getPointAt(Math.min(0.98, u))
    const r = u < 0.55 ? 0.015 + 0.24 * Math.pow(u / 0.55, 1.6) : 0.255 - (u - 0.55) * 0.9
    g.add(mesh(new THREE.ConeGeometry(0.03 + r * 0.12, 0.07 + r * 0.25, 4), spikeM, [pt.x, pt.y + r * 0.9, pt.z], [-0.35, 0, 0]))
  }
  // the tail's spade
  g.add(mesh(new THREE.ConeGeometry(0.09, 0.22, 4), mat(p.body, { flat: true }), [0, 0.1, -1.78], [-Math.PI / 2, 0, 0], [1, 1, 0.25]))
  // legs: tucked flying, or standing
  const legs: THREE.Object3D[] = []
  for (const [sx, z] of [[-1, 0.18], [1, 0.18], [-1, -0.25], [1, -0.25]] as const) {
    const leg = new THREE.Group()
    leg.position.set(sx * 0.15, -0.08, z)
    leg.add(rod(v(0, 0, 0), v(0, -0.2, opts.walk ? 0.02 : -0.12), 0.05, body, 0.035))
    leg.add(rod(v(0, -0.2, opts.walk ? 0.02 : -0.12), v(0, -0.36, opts.walk ? 0.06 : -0.26), 0.035, body, 0.025))
    leg.add(sphere(0.04, mat(p.horn), [0, -0.37, opts.walk ? 0.09 : -0.29], [1, 0.5, 1.4], 8))
    legs.push(leg)
    g.add(leg)
  }
  // wings: a bone from the shoulder to the wrist, fingers to four tips, a scalloped membrane between
  const wk = opts.wingK ?? 1
  const memM = mat(p.wing, { side: THREE.DoubleSide, rough: 0.7, flat: true })
  const boneM = mat(p.body, { rough: 0.5 })
  const wings: THREE.Group[] = []
  for (const sx of [-1, 1]) {
    const w = new THREE.Group()
    w.position.set(sx * 0.16, 0.16, 0.16)
    const P = (x: number, y: number, z: number) => v(sx * x * wk, y * wk, z * wk)
    const wrist = P(0.75, 0.38, -0.08)
    const tips = [P(1.55, 0.22, -0.15), P(1.45, 0.02, -0.55), P(1.15, -0.06, -0.85), P(0.72, -0.06, -0.98)]
    const root = P(0.05, -0.02, -0.62)
    const pts = [v(), wrist, ...tips, root]
    const geo = new THREE.BufferGeometry()
    const verts: number[] = []
    const tri = (a: V3, b: V3, c: V3) => verts.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
    tri(pts[0]!, wrist, tips[0]!)
    const ring = [...tips, root]
    for (let i = 0; i + 1 < ring.length; i++) {
      const a = ring[i]!, b = ring[i + 1]!
      const mid = a.clone().lerp(b, 0.5).lerp(wrist, 0.22)
      tri(wrist, a, mid)
      tri(wrist, mid, b)
    }
    tri(pts[0]!, wrist, root)
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3))
    geo.computeVertexNormals()
    w.add(new THREE.Mesh(geo, memM))
    w.add(rod(v(), wrist, 0.035 * wk, boneM, 0.025 * wk))
    for (const tp of tips) w.add(rod(wrist, tp, 0.016 * wk, boneM, 0.006 * wk))
    w.add(mesh(new THREE.ConeGeometry(0.03 * wk, 0.1 * wk, 5), mat(p.horn), [wrist.x, wrist.y + 0.05 * wk, wrist.z]))
    wings.push(w)
    g.add(w)
  }
  if (opts.shell) {
    const sh = new THREE.Group()
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 6, 0, TAU, 0, Math.PI * 0.42), mat('#f4f1e6', { rough: 0.5, side: THREE.DoubleSide, flat: true }))
    sh.add(cap)
    for (let i = 0; i < 8; i++) sh.add(mesh(new THREE.ConeGeometry(0.03, 0.07, 3), mat('#f4f1e6', { flat: true }), [Math.cos((i / 8) * TAU) * 0.12, 0.02, Math.sin((i / 8) * TAU) * 0.12], [Math.PI, 0, 0]))
    sh.position.set(0, 0.08, -0.03)
    sh.rotation.x = -0.25
    head.add(sh)
  }
  const tailPts = [v(0, 0.1, -1.7), v(0, 0.18, -1.2), v(0, 0.05, -0.75), v(0, 0, -0.35), v(0, 0, 0), v(0, 0.06, 0.3), v(0, 0.3, 0.52), v(0, 0.58, 0.66), v(0, 0.72, 0.8)]
  const base = tailPts.map((q) => q.clone())
  const update = (t: number) => {
    const f = Math.sin(t * flapSpeed)
    wings[0]!.rotation.set(0.15 * f, 0, -0.9 * f + 0.1)
    wings[1]!.rotation.set(0.15 * f, 0, 0.9 * f - 0.1)
    for (let i = 0; i < 4; i++) tailPts[i]!.set(base[i]!.x + Math.sin(t * 1.3 - i * 0.9) * 0.12 * (4 - i), base[i]!.y + Math.sin(t * 0.9 - i) * 0.05 * (4 - i), base[i]!.z)
    retaper(spineGeom, tailPts)
    if (opts.walk) legs.forEach((l, i) => (l.rotation.x = Math.sin(t * 9 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.55))
    head.rotation.x = Math.sin(t * 0.8) * 0.06
  }
  return { g, update, mouth }
}
export function breath(len: number, n = 90): { p: Particles; update: (t: number, from: V3, dir: V3) => void } {
  const p = new Particles(n, false)
  return {
    p,
    update(t, from, dir) {
      const cyc = (t % 4.5) / 4.5
      const on = cyc < 0.45
      const reach = Math.min(1, cyc / 0.12)
      const side = v(1, 0, 0), up = v(0, 1, 0)
      for (let i = 0; i < n; i++) {
        const q = ((i / n + t * 1.7) % 1) * reach
        const d = q * len
        const sp = d * 0.22
        const x = from.x + dir.x * d + (hash(i, 1) - 0.5) * sp * side.x
        const y = from.y + dir.y * d + (hash(i, 2) - 0.5) * sp + up.y * 0
        const z = from.z + dir.z * d + (hash(i, 3) - 0.5) * sp
        p.set(i, x, y, z, FIRE(q), on ? 0.85 - q * 0.55 : 0, 0.12 + q * len * 0.22)
      }
      p.done()
    },
  }
}
export function textSprite(text: string, colour: string, h = 0.25): THREE.Sprite {
  const tex = canvasTex(256, 96, (g) => { g.font = '900 64px "Saira", "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = '#111d36'; g.strokeText(text, 128, 52); g.fillStyle = colour; g.fillText(text, 128, 52) })
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }))
  s.scale.set(h * 2.67, h, 1)
  return s
}
export function noteSprite(colour: string): THREE.Sprite {
  const tex = canvasTex(64, 64, (g) => { g.fillStyle = colour; g.strokeStyle = '#111d36'; g.lineWidth = 4; g.beginPath(); g.ellipse(24, 46, 11, 8, -0.4, 0, TAU); g.fill(); g.stroke(); g.fillRect(32, 10, 5, 38); g.strokeRect(32, 10, 5, 38); g.beginPath(); g.moveTo(37, 10); g.quadraticCurveTo(54, 18, 50, 32); g.lineTo(46, 30); g.quadraticCurveTo(48, 20, 37, 18); g.fill() })
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }))
  s.scale.set(0.16, 0.16, 1)
  return s
}
/** A waving flag: a plane whose free edge ripples. */
export function flag(w: number, h: number, m: THREE.Material): { m: THREE.Mesh; update: (t: number) => void } {
  const g = new THREE.PlaneGeometry(w, h, 14, 4)
  g.translate(-w / 2, -h / 2, 0)
  const base = (g.getAttribute('position') as THREE.BufferAttribute).array.slice()
  const o = new THREE.Mesh(g, m)
  return {
    m: o,
    update(t) {
      const pos = g.getAttribute('position') as THREE.BufferAttribute
      for (let i = 0; i < pos.count; i++) { const x = base[i * 3]!; const k = -x / w; pos.setZ(i, Math.sin(t * 7 + x * 14) * 0.06 * k) }
      pos.needsUpdate = true
      g.computeVertexNormals()
    },
  }
}
/** A simple bird: a body, head, beak, wings and legs. */
export function bird(o: { body: string; belly?: string; head?: string; neck?: string; beak: string; legs: string; size: number; longNeck?: boolean }): { g: THREE.Group; wings: THREE.Object3D[]; headG: THREE.Group; legs: THREE.Object3D[] } {
  const g = new THREE.Group()
  const s = o.size
  const bm = mat(o.body, { rough: 0.8 })
  g.add(sphere(s * 0.5, bm, [0, s * 0.62, 0], [0.75, 0.62, 1.1]))
  if (o.belly) g.add(sphere(s * 0.42, mat(o.belly, { rough: 0.85 }), [0, s * 0.52, s * 0.08], [0.68, 0.55, 0.9]))
  const headG = new THREE.Group()
  const neckTop = o.longNeck ? v(0, s * 1.5, s * 0.55) : v(0, s * 0.98, s * 0.42)
  if (o.longNeck) g.add(new THREE.Mesh(taper([v(0, s * 0.75, s * 0.35), v(0, s * 1.1, s * 0.5), v(0, s * 1.38, s * 0.48), neckTop], s * 0.14, s * 0.1, { radial: 8 }), mat(o.neck ?? o.body, { rough: 0.8 })))
  else if (o.neck) g.add(sphere(s * 0.24, mat(o.neck, { rough: 0.5, metal: 0.3 }), [0, s * 0.85, s * 0.35], [1, 0.9, 1]))
  headG.position.copy(neckTop)
  headG.add(sphere(s * 0.2, mat(o.head ?? o.body, { rough: 0.8 }), [0, 0, 0]))
  headG.add(mesh(new THREE.ConeGeometry(s * 0.07, s * 0.24, 6), mat(o.beak, { rough: 0.5 }), [0, -s * 0.03, s * 0.26], [Math.PI / 2, 0, 0], [1, 1, 0.6]))
  for (const sx of [-1, 1]) headG.add(sphere(s * 0.035, mat('#111111'), [sx * s * 0.13, s * 0.05, s * 0.1], undefined, 6))
  g.add(headG)
  const wings: THREE.Object3D[] = []
  for (const sx of [-1, 1]) {
    const w = new THREE.Group()
    w.position.set(sx * s * 0.3, s * 0.72, 0)
    w.add(sphere(s * 0.38, mat(o.body, { rough: 0.8 }), [sx * s * 0.08, 0, -s * 0.12], [0.25, 0.45, 1.1]))
    wings.push(w)
    g.add(w)
  }
  g.add(mesh(new THREE.ConeGeometry(s * 0.2, s * 0.35, 4), bm, [0, s * 0.68, -s * 0.6], [-Math.PI / 2 - 0.3, 0, 0], [1.2, 1, 0.4]))
  const legs: THREE.Object3D[] = []
  for (const sx of [-1, 1]) {
    const l = new THREE.Group()
    l.position.set(sx * s * 0.14, s * 0.3, 0)
    l.add(rod(v(0, 0, 0), v(0, -s * 0.3, s * 0.03), s * 0.03, mat(o.legs)))
    l.add(box(s * 0.12, s * 0.02, s * 0.16, mat(o.legs), [0, -s * 0.3, s * 0.08]))
    legs.push(l)
    g.add(l)
  }
  return { g, wings, headG, legs }
}


/** Glasses go under a helmet worn up off the brow, as the rig does for shades (HELMET_UP). */
export function helmetUp(k: Kx): Pick<Built, 'show' | 'hide'> {
  // (the rig wears it up already for shades and up close: once is enough)
  const h = k.rig.helmetLifted ? null : k.helmet
  const y0 = h?.position.y ?? 0, r0 = h?.rotation.x ?? 0
  return { show() { if (h) { h.position.y = y0 + 0.012; h.rotation.x = r0 - (13 * Math.PI) / 180 } }, hide() { if (h) { h.position.y = y0; h.rotation.x = r0 } } }
}

// ---------------- the items ----------------
export const head = (k: Kx, ...o: THREE.Object3D[]) => { k.head.add(...o); return o }
export const back = (k: Kx, ...o: THREE.Object3D[]) => { k.back.add(...o); return o }
export const onBike = (k: Kx, ...o: THREE.Object3D[]) => { k.bike.add(...o); return o }
export const world = (k: Kx, ...o: THREE.Object3D[]) => { k.scene.add(...o); return o }
