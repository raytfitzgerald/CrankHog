import { pick } from '@core/nature'
import { FLIGHTS, HERDS, PODS, standsAt, type AnimalKind, type Flight, type Herd, type Pod } from '@core/nature/bristlefern-herds'
import * as THREE from 'three'
import { countryMaterial } from '../country-shaders'
import type { KitContext } from '../kits'
import type { Animal } from './animal-shapes'
import { puffs } from './flames'
import type { CoastUniforms } from './light'
import type { ShapeMaker } from './shape-client'

// The coast's animals, up only while the rider's near them. Those on the
// ground stay where they are and move in the shader: heads down to the grass
// and up to look, a raft of otters on the swell. Birds go round on the wing
// and orcas swim, by their matrices. All of it goes by `seconds`, so all of it
// holds still under Reduce Motion.

const SHAPE: Readonly<Record<AnimalKind, readonly [shape: Animal, plus: number]>> = {
  elk: ['elk', 0], bear: ['bear', 0], wolf: ['wolf', 0], sealion: ['sealion', 0], otter: ['otter', 0], puffin: ['puffin', 0], orca: ['orca', 0], eagle: ['flyer', 0], raven: ['flyer', 1],
}

/** Where a shape's neck turns: height, how far forward, and which way the neck goes from there (radians up from ahead). */
type Neck = readonly [y: number, z: number, up: number]
const NECKS: Partial<Record<AnimalKind, readonly Neck[]>> = {
  elk: [[1.35, 0.62, 0.95], [1.1, 0.74, 0], [1.35, 0.62, 0.95], [1.1, 0.74, 0]],
  bear: [[0.86, 0.72, 0], [0.86, 0.72, 0], [0.86, 0.72, 0]],
  wolf: [[0.78, 0.44, 0.5], [0.78, 0.44, 0.7]],
  sealion: [[0.8, 0.26, 1.3], [0.32, 0.55, 0], [0.8, 0.26, 1.3]],
  puffin: [[0.25, 0, 1.5]],
}

type Moves = 'stands' | 'flies' | 'swims' | 'floats'
const MOVES: Readonly<Record<AnimalKind, Moves>> = { elk: 'stands', bear: 'stands', wolf: 'stands', sealion: 'stands', puffin: 'stands', otter: 'floats', orca: 'swims', eagle: 'flies', raven: 'flies' }

const MOVING: Readonly<Record<Moves, string>> = {
  // about the neck: slow looks round, held a while, and a nod; the ribs go out and in
  stands: /* glsl */ `
    float w=smoothstep(0.,.34*life.w+.06,dot(p.yz-life.yz,vec2(sin(neckUp),cos(neckUp))));
    float look=sin(t*.23+f)+sin(t*.41+f*2.7);look=sign(look)*smoothstep(.35,1.1,abs(look));
    float yaw=look*.42*w,nod=(sin(t*.9+f*3.)*.05+sin(t*.31+f)*.09)*w;
    vec3 q=p-vec3(0.,life.yz);
    q.yz=mat2(cos(nod),-sin(nod),sin(nod),cos(nod))*q.yz;m.yz=mat2(cos(nod),-sin(nod),sin(nod),cos(nod))*m.yz;
    q.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*q.xz;m.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*m.xz;
    p=mix(p,q+vec3(0.,life.yz),step(.0001,w));
    p.x*=1.+.018*sin(t*1.5+f*5.)*(1.-w);`,
  // a few beats, then a glide
  flies: /* glsl */ `
    float go=smoothstep(-.35,.25,sin(t*.37+f)),beat=t*life.w+f*4.,out1=abs(p.x);
    float up=(sin(beat)*.62-.05)*go+.07*sin(t*.8+f)*(1.-go),tip=(sin(beat-.9)*.45)*go;
    float x1=min(out1,.75),x2=max(0.,out1-.75);
    float a=up,b=up+tip;
    float s=sign(p.x);
    float rise=x1*sin(a)+x2*sin(b);
    if(out1>.07){p.y+=rise;p.x=s*(x1*cos(a)+x2*cos(b));m=normalize(m+vec3(-s*sin(a)*.8,0.,0.));}`,
  // the tail goes, and the back bends with it
  swims: /* glsl */ `
    float back=smoothstep(1.2,-3.6,p.z);
    p.y+=sin(t*2.1+f*3.+p.z*.55)*.5*back*back;`,
  floats: /* glsl */ `
    float roll=sin(t*.9+f*3.)*.10;
    p.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*p.xy;
    p.y+=sin(t*.8+f)*.05-.02;`,
}

/** One for each way of moving; what a part's made of comes with the shape. */
function hide(u: CoastUniforms, moves: Moves, neckUp: number): THREE.MeshLambertMaterial {
  return countryMaterial(u, {
    name: `coast-animal-${moves}`,
    uniforms: { seconds: u.seconds, neckUp: { value: neckUp }, sunLight: u.sunLight, skyLight: u.skyLight },
    vertexHead: /* glsl */ `attribute vec4 hide,life;uniform float seconds,neckUp;varying vec4 vHide;varying vec3 vAt,vOut;
      vec3 moved(inout vec3 m){vec3 p=position;float t=seconds,f=life.x;${MOVING[moves]}return p;}`,
    vertexNormal: 'vec3 at1=moved(objectNormal);vHide=vec4(hide.rgb/255.,hide.a);vHide.rgb*=vHide.rgb;vAt=position;',
    vertex: 'transformed=at1;',
    vertexEnd: 'vWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;vOut=mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal;',
    head: 'varying vec4 vHide;varying vec3 vAt,vOut;uniform vec3 sunLight,skyLight;float gloss=0.,tight=20.;',
    colour: /* glsl */ `
      float kind=floor(vHide.a+.5),far=length(vWorld-eye);
      diffuseColor.rgb=vHide.rgb;
      if(kind<.5){
        // hair lies back and down
        float h=ns(vec2(vAt.x*46.+vAt.y*30.,vAt.z*11.+vAt.y*9.))*.6+ns(vec2(vAt.x*17.-vAt.y*13.,vAt.z*6.))*.4;
        diffuseColor.rgb*=mix(1.,.45+1.1*h,exp(-far/45.));gloss=.035;tight=9.;
      }else if(kind<1.5){gloss=.34;tight=38.;diffuseColor.rgb*=.85+.3*ns(vAt.xz*9.);}
      else if(kind<2.5){diffuseColor.rgb*=mix(1.,.72+.5*ns(vec2(vAt.x*30.,vAt.z*70.)),exp(-far/30.));gloss=.05;tight=14.;}
      else if(kind<3.5){diffuseColor.rgb*=.75+.5*ns(vAt.xy*40.);gloss=.06;}
      else{gloss=1.3;tight=90.;}`,
    light: /* glsl */ `
      vec3 on=normalize(vOut),see=normalize(eye-vWorld),half1=normalize(toSun+see);
      reflectedLight.directSpecular+=sunLight*.32*gloss*pow(max(dot(on,half1),0.),tight)*step(0.,dot(on,toSun));
      // light through the edges of a coat, and the sky on wet hide
      float edge=pow(1.-max(dot(on,see),0.),3.);
      reflectedLight.indirectDiffuse+=skyLight*edge*(gloss>.2?.10:.035);`,
  }, { side: moves === 'flies' ? THREE.DoubleSide : THREE.FrontSide })
}

/** Something that comes up near the rider and goes again. */
interface Up {
  x: number
  y: number
  within: number
  group: THREE.Group
  asked: boolean
  /** Its meshes, once they're made. */
  make: () => void
  frame?: (seconds: number) => void
}

const M = new THREE.Matrix4()
const E = new THREE.Euler()
const Q = new THREE.Quaternion()
const P = new THREE.Vector3()
const S = new THREE.Vector3()

export class Animals {
  readonly group = new THREE.Group()
  private readonly ups: Up[]
  private readonly hides = new Map<string, THREE.Material>()
  private frames = 0

  constructor(private readonly u: CoastUniforms, private readonly c: KitContext, private readonly shapes: ShapeMaker) {
    this.ups = [...HERDS.map((h) => this.herd(h)), ...FLIGHTS.map((f) => this.flight(f)), ...PODS.map((p) => this.pod(p))]
    for (const { group } of this.ups) {
      group.visible = false
      this.group.add(group)
    }
  }

  private hide(moves: Moves, neckUp = 0): THREE.Material {
    const id = `${moves}/${neckUp}`
    let m = this.hides.get(id)
    if (!m) this.hides.set(id, (m = hide(this.u, moves, neckUp)))
    return m
  }

  /** `count` of one shape, each with its own beat. */
  private some(kind: AnimalKind, which: number, count: number, round: THREE.Sphere, into: THREE.Group, done: (m: THREE.InstancedMesh) => void, beat = 0): void {
    const [shape, plus] = SHAPE[kind]
    this.shapes.ask(({ pieces }) => {
      const g = pieces[0]!
      const [ny, nz, up] = NECKS[kind]?.[which] ?? [0, 0, 0]
      const life = new Float32Array(count * 4)
      for (let i = 0; i < count; i++) life.set([pick(i, 71 + which) * 6.28, ny, nz, beat || (g.boundingSphere?.radius ?? 1)], i * 4)
      g.setAttribute('life', new THREE.InstancedBufferAttribute(life, 4))
      const m = new THREE.InstancedMesh(g, this.hide(MOVES[kind], up), count)
      m.boundingSphere = round
      m.castShadow = m.receiveShadow = true
      done(m)
      into.add(m)
      m.updateMatrixWorld(true)
    }, shape, [which + plus])
  }

  private herd(h: Herd): Up {
    const group = new THREE.Group()
    const [x, y] = [h.stand.reduce((s, a) => s + standsAt(h, a).x, 0) / h.stand.length, h.stand.reduce((s, a) => s + standsAt(h, a).y, 0) / h.stand.length]
    const settle: (() => void)[] = []
    const round = new THREE.Sphere(new THREE.Vector3(x, h.at.z, -y), 32)
    const make = () => {
      for (const which of new Set(h.stand.map((s) => s.shape))) {
        const mine = h.stand.filter((s) => s.shape === which)
        this.some(h.kind, which, mine.length, round, group, (m) => {
          const down = () => {
            mine.forEach((s, i) => {
              const at = standsAt(h, s)
              const z = h.kind === 'otter' ? 0.03 : (this.c.groundAt(at.x, at.y) ?? h.at.z) - 0.02 * s.size
              m.setMatrixAt(i, M.compose(P.set(at.x, z, -at.y), Q.setFromEuler(E.set(0, at.turn, 0)), S.setScalar(s.size)))
              round.center.y = z
            })
            m.instanceMatrix.needsUpdate = true
          }
          down()
          if (h.kind !== 'otter') settle.push(down)
        })
      }
    }
    // the ground under them comes in finer as the rider nears
    return { x, y, within: h.within, group, asked: false, make, frame: () => void (this.frames % 40 === 0 && settle.forEach((s) => s())) }
  }

  private flight(f: Flight): Up {
    const group = new THREE.Group()
    let flock: THREE.InstancedMesh | null = null
    const round = new THREE.Sphere(new THREE.Vector3(f.x, f.z, -f.y), f.r * 1.5 + f.deep + 4)
    const frame = (t: number) => {
      if (!flock) return
      for (let i = 0; i < f.count; i++) {
        const [r, way] = [f.r * (0.55 + 0.75 * pick(i, 81)), pick(i, 82) > 0.35 ? 1 : -1]
        const speed = ((f.kind === 'eagle' ? 7 : 8.5) * (0.85 + 0.3 * pick(i, 83))) / r
        const a = i * 2.4 + t * speed * way
        // rounds that wander, never quite the same twice
        const [ox, oy] = [Math.sin(t * 0.07 + i) * f.r * 0.2, Math.cos(t * 0.09 + i * 2) * f.r * 0.2]
        const z = f.z + (pick(i, 84) - 0.5) * f.deep * 2 + Math.sin(t * 0.21 + i * 1.7) * f.deep * 0.25
        // (cos, sin) goes round to the left with z south turned over; it faces along the round and leans into it
        P.set(f.x + ox + Math.cos(a) * r, z, -(f.y + oy + Math.sin(a) * r))
        const facing = Math.atan2(-Math.sin(a) * way, -Math.cos(a) * way)
        flock.setMatrixAt(i, M.compose(P, Q.setFromEuler(E.set(Math.sin(t * 0.21 + i) * 0.06, facing, -0.38 * way, 'YXZ')), S.setScalar(f.size)))
      }
      flock.instanceMatrix.needsUpdate = true
    }
    return { x: f.x, y: f.y, within: f.within, group, asked: false, frame, make: () => this.some(f.kind, 0, f.count, round, group, (m) => { flock = m; m.castShadow = false }, f.kind === 'eagle' ? 5.2 : 8.4) }
  }

  private pod(p: Pod): Up {
    const group = new THREE.Group()
    const spots = Array.from({ length: p.count * 2 }, () => ({ x: p.x, y: 0, z: -p.y, size: 0.01 }))
    const blows = puffs(this.u, 'spray', spots)
    blows.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(p.x, 0, -p.y), 90)
    const spot = blows.geometry.getAttribute('spot') as THREE.InstancedBufferAttribute
    group.add(blows)
    let pod: THREE.InstancedMesh | null = null
    const [e, n] = [Math.sin(p.heading), Math.cos(p.heading)]
    const frame = (t: number) => {
      if (!pod) return
      for (let i = 0; i < p.count; i++) {
        const leaps = i === 0
        // to and fro along the bay on a long thin round
        const lap = t / 62 + i * 0.045 + (leaps ? 0.12 : 0)
        const a = lap * Math.PI * 2
        const along = Math.sin(a) * 58
        const off = Math.cos(a) * 13 + (i - 1.5) * 6
        const [x, y] = [p.x + e * along + n * off, p.y + n * along - e * off]
        const [vx, vy] = [e * Math.cos(a) * 58 - n * Math.sin(a) * 13, n * Math.cos(a) * 58 + e * Math.sin(a) * 13]
        // up for air, over and down; the first one leaps clear now and then
        const every = leaps ? 17 : 9 + i
        const k = (t / every + (leaps ? 0.09 : 0.16 + i * 0.03)) % 1
        const span = leaps ? 0.2 : 0.42
        const s = k < span ? k / span : -1
        const arc = s < 0 ? 0 : Math.sin(Math.PI * s)
        const z = leaps ? -3.4 + arc * 7.4 : -1.9 + arc * 1.75
        const pitch = s < 0 ? 0 : -Math.cos(Math.PI * s) * (leaps ? 1.05 : 0.24)
        pod.setMatrixAt(i, M.compose(P.set(x, z * p.size, -y), Q.setFromEuler(E.set(pitch, Math.atan2(vx, -vy), leaps ? arc * 0.7 : 0, 'YXZ')), S.setScalar(p.size)))
        // a blow as it comes up, and white water where a leap ends
        const since = s < 0 ? 9 : s * span * every
        const blow = since < 2.6 && !leaps ? Math.min(1, since * 3) * (1 - since / 2.6) : 0
        spot.setXYZW(i, x, 1.4 + since * 0.8, -y, blow * 5 + 0.01)
        const splash = leaps && s > 0.78 ? Math.min(1, (s - 0.78) * 9) : leaps && s < 0 && (k - span) * every < 1.8 ? 1 - ((k - span) * every) / 1.8 : 0
        spot.setXYZW(p.count + i, x, 0.6, -y, splash * 11 + 0.01)
      }
      pod.instanceMatrix.needsUpdate = true
      spot.needsUpdate = true
    }
    return { x: p.x, y: p.y, within: p.within, group, asked: false, frame, make: () => this.some('orca', 0, p.count, new THREE.Sphere(new THREE.Vector3(p.x, 0, -p.y), 90), group, (m) => (pod = m)) }
  }

  update(x: number, y: number, seconds: number): void {
    this.frames++
    for (const up of this.ups) {
      const d = Math.hypot(up.x - x, up.y - y)
      up.group.visible = d < up.within
      // made a little before they're seen
      if (!up.asked && d < up.within + 300) {
        up.asked = true
        up.make()
      }
      if (up.group.visible) up.frame?.(seconds)
    }
  }
}
