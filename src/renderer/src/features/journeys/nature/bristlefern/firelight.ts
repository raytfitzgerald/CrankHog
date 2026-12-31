import { streetAt } from '@core/nature/bristlefern-city'
import { CASTLE } from '@core/nature/bristlefern-shape'
import * as THREE from 'three'
import { carts, FIRE_M } from './street'
import { castleBraziers, TORCHES } from './yards'

// What the torches and the braziers light up in the city and the castle: a warm
// glow on the stones near them, worked out where a stone is drawn rather than
// with lamps of the scene's own, which every material there would pay for.

/** Each brazier, in the country's own metres. */
export const FIRES: { value: THREE.Vector3[] } = {
  value: [
    ...castleBraziers().map(({ x, y, z }) => new THREE.Vector3(CASTLE.x + x, CASTLE.y - z, CASTLE.z + y + 0.4)),
    ...carts().filter((c) => c.kind === 'fire').map((c) => {
      const at = streetAt(c.m, c.right)
      return new THREE.Vector3(at.x, at.y, at.z + FIRE_M + 0.4)
    }),
  ],
}

const n = (v: number) => v.toFixed(2)

/** Needs the country's `placeOf`. Nothing's looked at past where it'd show. */
export const FIRELIGHT = /* glsl */ `
uniform float fire;uniform vec3 fires[${FIRES.value.length}];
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
  for(int i=0;i<${FIRES.value.length};i++){vec3 d=p-fires[i];float q=dot(d,d);if(q<100.)lit+=2.6/(q+1.2)*smoothstep(100.,20.,q);}
  return vec3(1.,.44,.13)*min(lit,2.4)*fire;
}`
