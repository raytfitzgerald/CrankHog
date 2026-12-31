import { streetAt } from '@core/nature/bristlefern-city'
import { CASTLE } from '@core/nature/bristlefern-shape'
import * as THREE from 'three'
import { carts, FIRE_M, streetTorches } from './street'
import { castleBraziers, TORCHES } from './yards'

// What the torches and the braziers light up in the city and the castle: a warm
// glow on the stones near them, worked out where a stone is drawn rather than
// with lamps of the scene's own, which every material there would pay for.
// There are far more fires than a stone can look at, so it's only given those
// nearest the rider.

/** Every fire but the gatehouse's torches: where it is in the country's own metres, and how bright. */
const ALL: readonly { x: number; y: number; z: number; bright: number }[] = [
  ...castleBraziers().map(({ x, y, z }) => ({ x: CASTLE.x + x, y: CASTLE.y - z, z: CASTLE.z + y + 0.4, bright: 2.6 })),
  ...carts().filter((c) => c.kind === 'fire').map((c) => {
    const at = streetAt(c.m, c.right)
    return { x: at.x, y: at.y, z: at.z + FIRE_M + 0.4, bright: 2.6 }
  }),
  ...streetTorches().map(([x, y, z]) => ({ x, y: -z, z: y + 0.3, bright: 3.4 })),
]

/** How many fires a stone looks at. */
export const NEAR_FIRES = 18
/** The fires nearest the rider, and how bright each is. */
export const FIRES: { value: THREE.Vector4[] } = { value: Array.from({ length: NEAR_FIRES }, () => new THREE.Vector4()) }

const order = ALL.map((fire) => ({ fire, d: 0 }))
let seen = { x: Infinity, y: Infinity }

/** Picks the nearest again. The furthest of them fade, so none goes out or lights up as the rider passes. */
export function nearFires(x: number, y: number): void {
  if (x === seen.x && y === seen.y) return
  seen = { x, y }
  for (const o of order) o.d = Math.hypot(o.fire.x - x, o.fire.y - y)
  order.sort((a, b) => a.d - b.d)
  const reach = order[NEAR_FIRES]!.d
  FIRES.value.forEach((v, i) => {
    const { fire, d } = order[i]!
    v.set(fire.x, fire.y, fire.z, fire.bright * THREE.MathUtils.smoothstep(reach - d, 0, reach * 0.25))
  })
}

const n = (v: number) => v.toFixed(2)

/** Needs the country's `placeOf`. Nothing's looked at past where it'd show. */
export const FIRELIGHT = /* glsl */ `
uniform float fire;uniform vec4 fires[${NEAR_FIRES}];
vec3 firelight(vec3 w){
  vec3 p=placeOf(w);float lit=0.;
  if(length(w-eye)>220.||p.y>-2300.||p.y<${n(CASTLE.y - 120)})return vec3(0.);
  vec3 c=p-vec3(${n(CASTLE.x)},${n(CASTLE.y)},${n(CASTLE.z)});
  float along=(-c.y-(${n(TORCHES.from)}))/${n(TORCHES.stepM)};
  if(abs(c.x)<11.&&along>-2.&&along<${n(TORCHES.pairs + 1)}){
    for(int i=0;i<2;i++){
      float k=clamp(floor(along)+float(i),0.,${n(TORCHES.pairs - 1)});
      vec3 d=vec3(abs(c.x)-${n(TORCHES.x)},(along-k)*${n(TORCHES.stepM)},c.z-${n(TORCHES.y + 0.25)});
      lit+=1.1/(dot(d,d)*1.1+.35)*smoothstep(8.,3.,length(d));
    }
  }
  for(int i=0;i<${NEAR_FIRES};i++){vec3 d=p-fires[i].xyz;float q=dot(d,d);if(q<100.)lit+=fires[i].w/(q+1.2)*smoothstep(100.,20.,q);}
  return vec3(1.,.44,.13)*min(lit,2.4)*fire;
}`
