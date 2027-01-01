import type { CountryHour } from '@core/nature'
import { herdsAt, type Animal } from '@core/nature/rustback'
import * as THREE from 'three'
import { COUNTRY_PLACE, countryMaterial, type CountryUniforms } from '../country-shaders'
import type { Extras, ExtrasFrame, KitContext } from '../kits'
import { beast, type BeastShape } from './beast-shapes'
import type { Sculpted } from './beast-worker'
import { drawEarly } from './draw-early'
import { HerdMoves, KIND, type Beast } from './herd-moves'

// Draws the canyon's animals: every one of a kind in one draw, its legs, neck
// and wings turned in the shader. A kind is sculpted in a worker the first
// time a group of it comes near.

/** A kind is made ready once a group of it's this close, m, past where it's first drawn. */
const AHEAD_M = 500
const STRIDE = 18
/** Past this long without a frame nothing's made up for, s. */
const LONGEST_S = 0.1

const HORSES: readonly (readonly [coat: string, mane: string])[] = [['#6b3a1e', '#17100c'], ['#c08a4e', '#e9d6ae'], ['#2b1f1a', '#0f0b0a'], ['#9c9188', '#4a433f'], ['#8a4a24', '#8a4a24']]

/**
 * `hangs` is a point's part and its share of two joints' turns (beast-shapes.ts); each animal has where it is and its
 * heading, its gait (walk, gallop, how far through a stride, nose up), its neck (down, round), size and roll.
 */
const POSED = /* glsl */ `
attribute vec4 bend,aAt,aGait,aHead;attribute vec3 aCoat,aMane;
uniform vec4 jFront,jBack,jNeck;uniform vec2 jTail;
void tip(inout vec3 p,inout vec3 n,vec2 o,float a){
  float c=cos(a),s=sin(a);vec2 q=vec2(p.y-o.x,p.z-o.y);
  p.y=o.x+q.x*c+q.y*s;p.z=o.y+q.y*c-q.x*s;n.yz=vec2(n.y*c+n.z*s,n.z*c-n.y*s);}
void pose(inout vec3 p,inout vec3 n){
  float part=bend.x,a=bend.y/255.,b=bend.z/255.,t=aGait.z*6.2832,walk=aGait.x,run=aGait.y;
  if(part>6.5){
    float f=walk*sin(t-a*1.1)*a,r=abs(p.x),s=sign(p.x),c=cos(f),k=sin(f);
    p.x=s*r*c;p.y+=r*k;n.xy=vec2(n.x*c-s*n.y*k,n.y*c+s*n.x*k);
  }else if(part>5.5){
    tip(p,n,jTail,-(run*.9+walk*.12)*a);
    p.x+=sin(t*.5+aAt.w)*.05*a*(walk+run);
  }else if(part>4.5){
    tip(p,n,jNeck.zw,-aHead.x*.5*b);
    tip(p,n,jNeck.xy,(aHead.x+walk*.05*sin(t*2.)+run*.10*sin(t))*a);
    float y=aHead.y*(a*.5+b*.5),c=cos(y),s=sin(y);
    p.z-=jNeck.y;p.xz=vec2(p.x*c-p.z*s,p.x*s+p.z*c);p.z+=jNeck.y;n.xz=vec2(n.x*c-n.z*s,n.x*s+n.z*c);
  }else if(part>.5){
    vec4 j=part>2.5?jBack:jFront;
    float w=t+6.2832*(part<1.5?.25:part<2.5?.75:part<3.5?0.:.5),g=t+6.2832*(part<1.5?.45:part<2.5?.55:part<3.5?0.:.1);
    tip(p,n,j.zw,-(walk*.7*max(0.,cos(w))+run*1.3*max(0.,cos(g)))*b);
    tip(p,n,j.xy,(walk*.38*sin(w)+run*.85*sin(g))*a);
  }
  float hip=jFront.x;
  tip(p,n,vec2(hip,0.),aGait.w+run*.09*sin(t+2.2));
  p.y+=run*hip*.09*(1.+sin(t*1.+.6))+walk*hip*.012*sin(t*2.);
  float c=cos(aHead.w),s=sin(aHead.w);
  p.xy=vec2(p.x*c-p.y*s,p.x*s+p.y*c);n.xy=vec2(n.x*c-n.y*s,n.x*s+n.y*c);
  c=-cos(aAt.w);s=sin(aAt.w);
  p.xz=vec2(p.x*c+p.z*s,p.z*c-p.x*s);n.xz=vec2(n.x*c+n.z*s,n.z*c-n.x*s);
}`
const PLACED = 'vec3 pn=objectNormal,pp=position;pose(pp,pn);transformed=pp*aHead.z+aAt.xyz;'

interface Shown {
  meshes: [near: THREE.Mesh<THREE.InstancedBufferGeometry>, far: THREE.Mesh<THREE.InstancedBufferGeometry>]
  buffers: [THREE.InstancedInterleavedBuffer, THREE.InstancedInterleavedBuffer]
}

export class HerdScene implements Extras {
  readonly group = new THREE.Group()
  private herds: HerdMoves[] = []
  private hour: CountryHour | null = null
  private readonly shown = new Map<Animal, Shown>()
  private readonly asked = new Set<Animal>()
  private worker: Worker | null = null
  private last: { x: number; y: number; seconds: number } | null = null
  private speed = 0
  private closed = false
  private readonly early: () => void
  private readonly u: CountryUniforms
  private readonly trash: { dispose: () => void }[] = []
  private readonly tints = new Map<string, readonly [THREE.Color, THREE.Color]>()

  constructor(
    private readonly c: KitContext,
    private readonly bounce: { value: THREE.Color },
  ) {
    this.u = c.u
    // every kind's shaders are the same two
    const speck: BeastShape = { pos: new Float32Array(3), nor: new Int8Array(3), col: new Uint8Array(3), bend: new Uint8Array(4), index: new Uint32Array(3), joints: new Array<number>(14).fill(0) }
    const [mesh] = this.meshOf(speck, 1, this.hide(speck.joints), true)
    mesh.geometry.instanceCount = 1
    this.early = drawEarly([mesh])
  }

  /** Sculpts a kind in the background, or here, plainly, where there can be no worker. */
  private sculpt(kind: Animal): void {
    if (this.asked.has(kind)) return
    this.asked.add(kind)
    const here = () => {
      const far = beast(kind, false)
      this.add({ kind, near: far, far })
    }
    if (typeof Worker === 'undefined') return here()
    try {
      if (!this.worker) {
        this.worker = new Worker(new URL('./beast-worker.ts', import.meta.url), { type: 'module' })
        this.worker.onmessage = (e: MessageEvent<Sculpted>) => this.add(e.data)
        this.worker.onerror = (e) => {
          console.warn('[animals] sculpting in the background failed', e.message)
          this.worker?.terminate()
          this.worker = null
        }
      }
      this.worker.postMessage(kind)
    } catch (e) {
      console.warn('[animals] sculpting in the background is not possible', e)
      here()
    }
  }

  private add({ kind, near, far }: Sculpted): void {
    if (this.closed) return
    const hide = this.hide(near.joints)
    const most = this.countOf(kind)
    const [a, b] = [near, far].map((shape) => this.meshOf(shape, most, hide, kind !== 'condor')) as [ReturnType<HerdScene['meshOf']>, ReturnType<HerdScene['meshOf']>]
    this.shown.set(kind, { meshes: [a[0], b[0]], buffers: [a[1], b[1]] })
  }

  private hide(at: readonly number[]): { material: THREE.Material; dark: THREE.Material } {
    const [fy, fz, ky, kz, by, bz, hy, hz, ny, nz, ty, tz, ry, rz] = at as [number, number, number, number, number, number, number, number, number, number, number, number, number, number]
    const joints = {
      jFront: { value: new THREE.Vector4(fy, fz, ky, kz) },
      jBack: { value: new THREE.Vector4(by, bz, hy, hz) },
      jNeck: { value: new THREE.Vector4(ny, nz, ty, tz) },
      jTail: { value: new THREE.Vector2(ry, rz) },
    }
    const material = countryMaterial(
      this.u,
      {
        name: 'desert-animal',
        uniforms: { ...joints, bounce: this.bounce },
        vertexHead: `${POSED}attribute vec3 aCol;varying vec3 vCoat;`,
        vertexNormal: 'vec3 pq=position;pose(pq,objectNormal);',
        vertex: `${PLACED}vCoat=aCol*aCol*(bend.w>200.?aCoat:bend.w>60.?aMane:vec3(1.));`,
        head: `uniform sampler2D shade;uniform float sunBack,boxM;uniform vec3 deep,bounce;varying vec3 vCoat;${COUNTRY_PLACE}`,
        colour: 'diffuseColor.rgb*=vCoat;',
        facing: 'normal=normalize(vNormal);',
        light: 'reflectedLight.directDiffuse*=sunBack*deep*texture2D(shade,placeOf(vWorld).xy/boxM+.5).r;reflectedLight.indirectDiffuse+=diffuseColor.rgb*bounce*(.3-.2*normal.y);',
      },
      { side: THREE.DoubleSide },
    )
    const dark = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide })
    dark.customProgramCacheKey = () => 'desert-animal-shadow'
    dark.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, joints)
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>\n${POSED}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvec3 objectNormal=vec3(0.,1.,0.);${PLACED}`)
    }
    this.trash.push(material, dark)
    return { material, dark }
  }

  private meshOf(shape: BeastShape, most: number, { material, dark }: { material: THREE.Material; dark: THREE.Material }, shadow: boolean) {
    const g = new THREE.InstancedBufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(shape.pos, 3))
    g.setAttribute('normal', new THREE.BufferAttribute(shape.nor, 3, true))
    g.setAttribute('aCol', new THREE.BufferAttribute(shape.col, 3, true))
    g.setAttribute('bend', new THREE.BufferAttribute(shape.bend, 4))
    g.setIndex(new THREE.BufferAttribute(shape.index, 1))
    const buffer = new THREE.InstancedInterleavedBuffer(new Float32Array(most * STRIDE), STRIDE)
    buffer.setUsage(THREE.DynamicDrawUsage)
    ;(['aAt', 'aGait', 'aHead'] as const).forEach((name, i) => g.setAttribute(name, new THREE.InterleavedBufferAttribute(buffer, 4, i * 4)))
    g.setAttribute('aCoat', new THREE.InterleavedBufferAttribute(buffer, 3, 12))
    g.setAttribute('aMane', new THREE.InterleavedBufferAttribute(buffer, 3, 15))
    g.instanceCount = 0
    const mesh = new THREE.Mesh(g, material)
    mesh.customDepthMaterial = dark
    mesh.castShadow = mesh.receiveShadow = shadow
    mesh.frustumCulled = false
    mesh.layers.enable(this.c.mirrored)
    this.group.add(mesh)
    this.trash.push(g)
    return [mesh, buffer] as const
  }

  /** The most there could ever be of a kind at once, whatever the hour. */
  private countOf(kind: Animal): number {
    return Math.max(...(['day', 'sunrise', 'sunset'] as const).map((h) => herdsAt(h).reduce((s, herd) => s + herd.each.filter((e) => e[0] === kind).length, 0)), 1)
  }

  private tint(b: Beast): readonly [THREE.Color, THREE.Color] {
    const key = `${b.kind}/${b.own}`
    let t = this.tints.get(key)
    if (!t) {
      const v = 0.86 + 0.28 * b.own
      const warm = (b.own * 7.3) % 1
      const [coat, mane] = b.kind === 'horse' ? HORSES[Math.floor(b.own * 97) % HORSES.length]! : ['#ffffff', '#ffffff']
      const c = new THREE.Color(coat).multiplyScalar(v)
      c.b *= 0.94 + 0.12 * warm
      this.tints.set(key, (t = [c, new THREE.Color(mane)]))
    }
    return t
  }

  update(f: ExtrasFrame): number {
    this.early()
    if (f.hour !== this.hour) {
      this.hour = f.hour
      this.herds = herdsAt(f.hour).map((h) => new HerdMoves(h))
    }
    const { last } = this
    const dt = last ? Math.min(LONGEST_S, Math.max(0, f.seconds - last.seconds)) : 0
    if (last && dt > 0) {
      const v = Math.hypot(f.x - last.x, f.y - last.y) / dt
      // a jump to another place on the road isn't speed
      if (v < 40) this.speed += (v - this.speed) * Math.min(1, dt * 3)
    }
    this.last = { x: f.x, y: f.y, seconds: f.seconds }
    const rider = { x: f.x, y: f.y, speed: this.speed }
    let coming = 0
    for (const s of this.shown.values()) for (const m of s.meshes) m.geometry.instanceCount = 0
    for (const h of this.herds) {
      const away = Math.hypot(h.x - f.x, h.y - f.y)
      const reach = Math.max(...h.beasts.map((b) => KIND[b.kind].reachM))
      if (away > reach + AHEAD_M) continue
      h.update(rider, dt, f.seconds)
      for (const b of h.beasts) {
        const kind = this.shown.get(b.kind)
        if (!kind) {
          this.sculpt(b.kind)
          if (away < reach) coming = 1
          continue
        }
        this.put(b, kind, f)
      }
    }
    for (const s of this.shown.values()) {
      s.meshes.forEach((m, i) => {
        const n = m.geometry.instanceCount
        m.visible = n > 0
        const buffer = s.buffers[i]!
        buffer.clearUpdateRanges()
        if (n) {
          buffer.addUpdateRange(0, n * STRIDE)
          buffer.needsUpdate = true
        }
      })
    }
    return coming
  }

  private put(b: Beast, { meshes, buffers }: Shown, f: ExtrasFrame): void {
    const d = Math.hypot(b.x - f.x, b.y - f.y)
    const { reachM, nearM, leg } = KIND[b.kind]
    // no bigger than nothing at the edge of what's drawn, so none pops in
    const size = b.size * Math.min(1, Math.max(0, (reachM - d) / (reachM * 0.12)))
    if (size <= 0.01) return
    let z = b.z
    let pitch = 0
    if (!b.flies) {
      const ground = this.c.groundAt(b.x, b.y)
      if (ground === null) return
      z += Math.max(b.wade, b.kind === 'heron' ? ground - 0.02 : ground)
      if (d < 90 && leg > 0.3 && b.kind !== 'heron') {
        // on its four feet, whichever way the ground leans
        const [e, n] = [Math.sin(b.heading) * leg, Math.cos(b.heading) * leg]
        const [fore, hind] = [this.c.groundAt(b.x + e, b.y + n), this.c.groundAt(b.x - e, b.y - n)]
        if (fore !== null && hind !== null) {
          pitch = Math.max(-0.6, Math.min(0.6, Math.atan2(fore - hind, 2 * leg) * 0.85))
          z = b.z + Math.min(ground, (fore + hind) / 2)
        }
      }
    }
    const which = d < nearM * (0.4 + 0.6 * f.amount) ? 0 : 1
    const g = meshes[which].geometry
    const at = g.instanceCount * STRIDE
    const v = buffers[which].array as Float32Array
    if (at + STRIDE > v.length) return
    const [coat, mane] = this.tint(b)
    v.set([b.x, z, -b.y, b.heading, b.walk, b.run, b.phase % 64, pitch, b.neck, b.turn, size, b.roll, coat.r, coat.g, coat.b, mane.r, mane.g, mane.b], at)
    g.instanceCount++
  }

  /** By the scene's own sun and sky, as everything else is. */
  lit(): void {}

  dispose(): void {
    this.closed = true
    this.worker?.terminate()
    for (const t of this.trash) t.dispose()
  }
}
