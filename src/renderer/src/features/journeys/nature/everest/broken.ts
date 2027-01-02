import type { RoadPath } from '@core/nature'
import { BLOCK_SHAPES, blocksFrom, ICE as ICE_BLOCK, type Block } from '@core/nature/everest/blocks'
import * as THREE from 'three'
import { COUNTRY_PLACE, countryMaterial, type CountryUniforms } from '../country-shaders'
import type { KitContext } from '../kits'
import { blockShape } from './block-shapes'
import { ICE } from './ice'

// The icefall's towers and every ledge, rib and stone beside the way, drawn a
// shape at a time: sixteen shapes, each once for what's close and once for
// what's further off.

const STRETCH_M = 100
/** How many times its own size away one is still worth drawing, and as far as any is. */
const SEEN = 90
const MOST_M = 950
/** Closer than this, and bigger than that, it gets the finer shape. */
const FINE_M = 130
const FINE_SIZE = 1.6
const ROOM = 420
/** Wider than it's high by this much, a stone lies along the hillside, most of the way over to it. */
const FLAT = 0.75
const LIES = 0.95
/** The steepest ground a flat stone lies on, and the least of it that stands out of the ground, next to its size. */
const STEEPEST = 1.3
const LEAST_OUT = 0.07
/** The height of a block that has no ground to stand on, so it isn't drawn. */
const NOWHERE = -1e4
const UP = new THREE.Vector3(0, 1, 0)
const CORNERS = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const

const material = (u: CountryUniforms): THREE.MeshLambertMaterial =>
  countryMaterial(u, {
    name: 'everest-blocks',
    vertexHead: 'attribute vec3 kind;varying vec3 vKind;varying float vTop;',
    vertex: 'vKind=kind;vTop=position.y;',
    vertexEnd: 'vWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;',
    head: /* glsl */ `
      varying vec3 vKind;varying float vTop;
      uniform sampler2D shade;uniform float boxM,sunBack,bare;uniform vec3 deep;float gSun=1.,gIce=0.,gSnow=0.,gOpen=1.;
      ${COUNTRY_PLACE}${ICE}`,
    facing: /* glsl */ `
      vec3 at=placeOf(vWorld);float dist=length(vWorld-eye),of=floor(vKind.x+.5);
      vec3 N=normalize(normal);vec3 t=normalize(vec3(N.z,0.,-N.x)+vec3(.0001,0.,0.));
      vec2 Q=mix(vec2(at.x*t.x-at.y*t.z,at.z),at.xy,smoothstep(.75,.9,abs(N.y)))+vKind.y*17.;
      float n1=fb(Q/3.3),n2=fb2(Q/.9);vec3 c;
      float near1=exp(-dist/60.),ht0;
      if(of<.5){
        c=glacierIce(vec3(at.x,at.z,at.y),Q,dist,0.,ht0);
        c=mix(c,vec3(.74,.815,.85),.20+.30*vKind.y+.3*smoothstep(.42,.62,fb(Q/5.1+3.)));c*=.82+.2*vKind.y;
      }else{
        // beds, grain and broken faces
        float l=at.z*1.9+dot(at.xy,vec2(.35,.22))+n1*1.1,bed=ns(vec2(l,vKind.y*9.)),bed2=ns2(vec2(l*4.7,n1*2.));
        float g=fb2(Q*2.7),j=fb(Q/vec2(.8,2.1)+5.);
        vec3 a,b;
        if(of<1.5){a=vec3(.030,.030,.033);b=vec3(.155,.150,.150);}
        else if(of<2.5){a=vec3(.25,.15,.062);b=vec3(.56,.40,.22);}
        else if(of<3.5){a=vec3(.075,.074,.078);b=vec3(.285,.272,.258);}
        else{a=vec3(.11,.10,.094);b=vec3(.40,.37,.335);}
        c=mix(a,b,clamp(bed*.45+n1*.4+(vKind.y-.5)*.55+.06,0.,1.));
        c*=.62+.3*bed2+.5*g*mix(.6,1.,near1);c*=mix(1.,.6,smoothstep(.06,.0,abs(j-.48))*(.3+.7*near1));
        // grain and grit close by: without them its faces looked like glass
        c*=mix(1.,(.45+1.1*smoothstep(.25,.75,fb(Q*6.3)))*(.6+.8*ns2(Q*19.)),near1*.8);
        if(of>1.5&&of<2.5)c=mix(c,vec3(.40,.33,.24),smoothstep(.58,.72,n1)*.4);
      }
      // what's fallen on it lies where it's flat enough
      float flat1=N.y+(n1-.5)*.45+(n2-.5)*.2;
      float lies=of<.5?smoothstep(.50,.66,flat1):of>3.5?smoothstep(.97,1.15,flat1)*.7:smoothstep(.72,.90,flat1)*step(.35,fract(vKind.y*7.3+.2));
      // the rough of it, from the noise's own slope either way along the face
      vec3 up=cross(t,N);if(up.y<0.)up=-up;
      vec2 e=vec2(.11,0.);float hb=fb2(Q*1.3),hc=fb(Q*5.1);
      vec2 g1=vec2(fb2((Q+e)*1.3),fb2((Q+e.yx)*1.3))-hb,g2=vec2(fb((Q+e*.3)*5.1),fb((Q+e.yx*.3)*5.1))-hc;
      if(of>.5)g1.y+=(ns(vec2((at.z+.1)*1.9+dot(at.xy,vec2(.35,.22))+n1*1.1,vKind.y*9.))-ns(vec2(at.z*1.9+dot(at.xy,vec2(.35,.22))+n1*1.1,vKind.y*9.)))*1.2;
      vec2 g0=(g1*1.5*exp(-dist/160.)+g2*.9*near1)*(1.-lies*.7)*(of<.5?.75:1.25);
      N=normalize(N-t*g0.x*1.6-up*g0.y*1.6);
      c=mix(c,vec3(.86,.885,.92),lies);
      c=mix(c,vec3(.3)*(.5+.6*n1),bare);
      // dark down where it meets the ground and the next one
      gOpen=mix(of<.5?.62:.5,1.,smoothstep(-.3,.25,vTop+(n1-.5)*.2));
      gSun=texture2D(shade,at.xy/boxM+.5).r;gIce=of<.5?(1.-lies)*(1.-bare):0.;gSnow=lies;
      diffuseColor.rgb=c;normal=N;`,
    light: /* glsl */ `
      reflectedLight.directDiffuse*=gSun*sunBack*mix(deep,vec3(1.),smoothstep(5400.,7800.,placeOf(vWorld).z));reflectedLight.indirectDiffuse*=gOpen*mix(1.5,1.,gIce);
      #if NUM_DIR_LIGHTS>0
      if(gIce>.01){
        vec3 v=normalize(eye-vWorld),l=(vec4(directionalLights[0].direction,0.)*viewMatrix).xyz,h=normalize(v+l);
        float on=min(1.,dot(reflectedLight.directDiffuse,vec3(.333))/max(.001,dot(diffuseColor.rgb,vec3(.333))));
        reflectedLight.directDiffuse+=directionalLights[0].color*on*gIce*(pow(max(dot(normal,h),0.),60.)*.5+pow(max(dot(normal,h),0.),10.)*.05);
        // the sun behind it comes through
        reflectedLight.directDiffuse+=directionalLights[0].color*vec3(.012,.04,.052)*gIce*gSun*sunBack*pow(max(0.,dot(-v,l)*.5+.5),3.);
      }
      reflectedLight.indirectDiffuse+=vec3(.008,.045,.075)*gIce*gOpen;
      #endif`,
  })

interface Seat {
  b: Block
  /** The ground under it when it was last looked at. */
  z: number
  /** How the ground falls there, metres up for each metre east and north: a flat stone lies along it. */
  east: number
  north: number
}

export class Broken {
  readonly group = new THREE.Group()
  private readonly material: THREE.MeshLambertMaterial
  /** Further off first, then the finer ones. */
  private readonly meshes: THREE.InstancedMesh[] = []
  private readonly stretches = new Map<number, Seat[]>()
  private at = Infinity
  private stale = false
  private turn = 0

  constructor(
    private readonly c: KitContext,
    private readonly path: RoadPath,
    private readonly topM: number,
  ) {
    this.material = material(c.u)
    for (const finer of [false, true]) {
      for (let s = 0; s < BLOCK_SHAPES; s++) {
        const g = blockShape(s, finer)
        g.setAttribute('kind', new THREE.InstancedBufferAttribute(new Float32Array(ROOM * 3), 3))
        const m = new THREE.InstancedMesh(g, this.material, ROOM)
        m.frustumCulled = false
        m.castShadow = m.receiveShadow = true
        m.count = 0
        this.meshes.push(m)
        this.group.add(m)
      }
    }
  }

  /** `m` is how far up the way the climber is. */
  update(m: number): void {
    const first = Math.max(0, Math.floor((m - MOST_M) / STRETCH_M))
    const last = Math.min(Math.ceil(this.topM / STRETCH_M) - 1, Math.floor((m + MOST_M) / STRETCH_M))
    // the nearest stretch that isn't worked out yet, one a frame
    let next = -1
    for (let k = first; k <= last; k++) {
      if (!this.stretches.has(k) && (next < 0 || Math.abs(k * STRETCH_M + 50 - m) < Math.abs(next * STRETCH_M + 50 - m))) next = k
    }
    if (next >= 0) {
      this.stretches.set(next, blocksFrom(this.path, next * STRETCH_M, (next + 1) * STRETCH_M).map((b) => ({ b, z: NaN, east: 0, north: 0 })))
      this.stale = true
    }
    for (const k of this.stretches.keys()) if (k < first - 2 || k > last + 2) this.stretches.delete(k)
    this.turn++
    // the ground comes in finer as it's neared: look again, a stretch at a time
    const all = [...this.stretches.values()]
    for (const seat of (next >= 0 ? this.stretches.get(next) : all[this.turn % Math.max(1, all.length)]) ?? []) {
      const z = this.under(seat)
      if (z !== null && !(Math.abs(z - seat.z) < 0.04 * seat.b.size)) {
        seat.z = z
        this.stale = true
      }
    }
    if (!this.stale && Math.abs(m - this.at) < 12) return
    if (this.stale && Math.abs(m - this.at) < 12 && this.turn % 6 !== 0) return
    this.at = m
    this.stale = false
    this.lay()
  }

  /** The lowest of the ground under it, so none stands on air where the hillside drops away. */
  private under(seat: Seat): number | null {
    const { b } = seat
    if (b.from !== undefined) return b.from
    const flat = b.high < FLAT && b.of !== ICE_BLOCK
    const r = b.size * (flat ? 0.48 : 0.44)
    let [low, east, north] = [Infinity, 0, 0]
    for (const [dx, dy] of CORNERS) {
      const z = this.c.groundAt(b.x + dx * r, b.y + dy * r)
      if (z === null) return null
      low = Math.min(low, z)
      east += (dx * z) / (4 * r)
      north += (dy * z) / (4 * r)
    }
    const mid = this.c.groundAt(b.x, b.y)!
    if (flat) {
      seat.east = east * LIES
      seat.north = north * LIES
      // down by as much as the ground falls away from under it, and more the steeper it is: none sticks out of a wall
      let gap = 0
      for (const [dx, dy] of CORNERS) gap = Math.min(gap, this.c.groundAt(b.x + dx * r, b.y + dy * r)! - mid - (dx * east + dy * north) * r)
      const steep = Math.hypot(east, north)
      const down = gap - b.size * 0.15 * Math.min(1, steep)
      // on a wall it would stick out, and sunk till it only just shows it's a smear of crumbs on the ground: neither is drawn
      if (gap < -0.5 * b.size || steep > STEEPEST || b.up + b.size * b.high * b.out + down < LEAST_OUT * b.size) return NOWHERE
      return mid + down
    }
    // on an edge with a drop either side there's nothing for it to stand on: it would hang off into the sky
    return mid - low > b.size * b.high * (b.of === ICE_BLOCK ? 1.1 : 0.62) ? NOWHERE : low + 0.05 * (mid - low)
  }

  private readonly m4 = new THREE.Matrix4()
  private readonly q = new THREE.Quaternion()
  private readonly along = new THREE.Quaternion()
  private readonly e = new THREE.Euler()
  private readonly p = new THREE.Vector3()
  private readonly s = new THREE.Vector3()

  private lay(): void {
    for (const m of this.meshes) m.count = 0
    const { x: ex, z: ez } = this.c.u.eye.value
    const f = this.c.u.frame.value
    const [hereX, hereY] = [(ex - f.x) / f.w, f.z - ez]
    for (const seats of this.stretches.values()) {
      for (const { b, z, east, north } of seats) {
        if (Number.isNaN(z) || z === NOWHERE) continue
        const d = Math.hypot(b.x - hereX, b.y - hereY)
        if (d > Math.min(MOST_M, b.size * SEEN + 25)) continue
        const mesh = this.meshes[b.shape + (d < FINE_M && b.size > FINE_SIZE ? BLOCK_SHAPES : 0)]!
        if (mesh.count >= ROOM) continue
        const k = mesh.count++
        this.q.setFromEuler(this.e.set(b.leanY, -b.turn, b.leanX, 'XZY'))
        if (east || north) this.q.premultiply(this.along.setFromUnitVectors(UP, this.p.set(-east, 1, north).normalize()))
        this.m4.compose(this.p.set(b.x, z + b.up + b.size * b.high * (b.out - 0.5), -b.y), this.q, this.s.set(b.size, b.size * b.high, b.size * b.long))
        mesh.setMatrixAt(k, this.m4)
        ;(mesh.geometry.getAttribute('kind') as THREE.InstancedBufferAttribute).setXYZ(k, b.of, (Math.abs(b.x * 7.13 + b.y * 3.77) % 1 + b.shape * 0.37) % 1, b.size)
      }
    }
    for (const m of this.meshes) {
      m.visible = m.count > 0
      m.instanceMatrix.needsUpdate = true
      m.geometry.getAttribute('kind').needsUpdate = true
    }
  }

  dispose(): void {
    for (const m of this.meshes) {
      m.geometry.dispose()
      m.dispose()
    }
    this.material.dispose()
  }
}

