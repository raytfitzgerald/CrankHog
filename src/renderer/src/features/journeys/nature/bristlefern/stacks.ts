import { noise, smooth } from '@core/nature'
import { STACKS } from '@core/nature/bristlefern-shape'
import * as THREE from 'three'
import { COUNTRY_PLACE, countryMaterial, type CountryUniforms } from '../country-shaders'
import { ROCK } from './rock'

// The rock that stands in the sea: stacks, fluted and ledged with turf on
// their tops, and the arch below the cliff road.

const DEEP_M = 9

function rows(across: number, up: number, more: number): number[] {
  const idx: number[] = []
  for (let j = 0; j < up + more; j++) {
    for (let i = 0; i < across; i++) {
      const [a, b] = [j * across + i, j * across + ((i + 1) % across)]
      idx.push(a, a + across, b, b, a + across, b + across)
    }
  }
  return idx
}

function built(at: number[], idx: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}

/** `flat` is a stack with a castle on it. */
function stack(r: number, h: number, seed: number, flat: boolean): THREE.BufferGeometry {
  const [across, up, over] = [80, 44, 7]
  const at: number[] = []
  const ridge = (v: number) => 1 - Math.abs(2 * v - 1)
  for (let j = 0; j <= up; j++) {
    const t = j / up
    const y = -DEEP_M + (h + DEEP_M) * t
    for (let i = 0; i < across; i++) {
      const a = (i / across) * Math.PI * 2
      const [c, s] = [Math.cos(a), Math.sin(a)]
      const round = (f: number, o: number) => noise(c * f + seed * 3.1 + 50, s * f + o + 50 + y * 0.012 * f)
      let R = r * (1.22 - 0.34 * Math.pow(t, 0.7) + (flat ? 0.12 * t : 0)) * (0.78 + 0.5 * round(1.6, 3))
      R -= r * (0.13 * ridge(round(5.5, 9)) ** 2 + 0.05 * ridge(round(14, 19)))
      R += (noise(y * 0.16 + seed, a * 1.2) - 0.5) * r * 0.11 + (noise(y * 0.6 + seed, a * 3) - 0.5) * r * 0.035
      R *= 1 - smooth(flat ? 0.93 : 0.8, 1, t) * (flat ? 0.05 : 0.35)
      R += smooth(0.16, 0.04, t) * r * 0.1 - smooth(0.1, 0.17, t) * smooth(0.26, 0.17, t) * r * 0.07
      const top = h * (flat ? 1 : 0.8 + 0.34 * noise(c * 1.5 + seed, s * 1.5 + 7))
      at.push(c * R, -DEEP_M + (top + DEEP_M) * t, s * R)
    }
  }
  const rim = up * across * 3
  for (let q = 1; q <= over; q++) {
    const k = 1 - q / over
    for (let i = 0; i < across; i++) {
      const [X, e, Z] = [at[rim + i * 3]! * k, at[rim + i * 3 + 1]!, at[rim + i * 3 + 2]! * k]
      const rough = (noise(X * 0.25 + seed, Z * 0.25) - 0.5) * (flat ? 0.8 : 3) * (1 - k)
      at.push(X, e + rough + (flat ? 0 : (1 - k * k) * r * 0.1 + (h * 0.97 - e) * (1 - k)), Z)
    }
  }
  return built(at, rows(across, up, over))
}

/** A rough bar of rock bent over from one foot to the other. */
export function seaArch(span: number, h: number, r: number, seed: number): THREE.BufferGeometry {
  const [across, along] = [40, 90]
  const at: number[] = []
  for (let j = 0; j <= along; j++) {
    const t = j / along
    const a = Math.PI * t
    const [x, y] = [(-Math.cos(a) * span) / 2, -DEEP_M + (h + DEEP_M) * Math.pow(Math.sin(a), 0.55)]
    const [tx, ty] = [Math.sin(a), Math.cos(a) * (h / span) * 2]
    const l = Math.hypot(tx, ty) || 1
    const R = r * (1.25 - 0.5 * Math.sin(a) + 0.6 * Math.pow(1 - t, 3))
    for (let i = 0; i < across; i++) {
      const b = (i / across) * Math.PI * 2
      const [c, s] = [Math.cos(b), Math.sin(b)]
      const f = 1 - Math.abs(2 * noise(c * 4 + seed + t * 17, s * 4 + t * 13) - 1)
      const q = R * (0.75 + 0.5 * noise(c * 1.4 + t * 7 + seed, s * 1.4 + t * 5 + 9) - 0.2 * f * f + (noise(t * 60 + seed, b * 3) - 0.5) * 0.16)
      at.push(x - (ty / l) * c * q, y + (tx / l) * c * q * 1.1, s * q * 1.35)
    }
  }
  const idx = rows(across, along, 0)
  for (let k = 0; k < idx.length; k += 3) [idx[k + 1], idx[k + 2]] = [idx[k + 2]!, idx[k + 1]!]
  return built(at, idx)
}

export const stackAt = (i: number): THREE.BufferGeometry => {
  const [, , r, h] = STACKS[i]!
  return stack(r, h, i + 1, i === 0)
}

export const rockMaterial = (shared: CountryUniforms): THREE.MeshLambertMaterial =>
  countryMaterial(shared, {
    name: 'coast-stack',
    vertexHead: 'varying vec3 vOut;',
    vertexNormal: 'vOut=mat3(modelMatrix)*objectNormal;',
    head: /* glsl */ `varying vec3 vOut;float turf=0.;vec3 rockN;${COUNTRY_PLACE}${ROCK}`,
    colour: /* glsl */ `
      vec3 pl=placeOf(vWorld),W=vec3(pl.x,pl.z,pl.y),nw=normalize(vOut),n=vec3(nw.x,nw.y,-nw.z);
      float dist=length(vWorld-eye),ht,h1,h2,e=max(.14,dist*.002);
      vec3 rk=coastRock(W,n,dist,ht);
      vec3 t1=normalize(cross(n,vec3(0.,1.,.01)));coastRock(W+t1*e,n,dist,h1);coastRock(W+vec3(0.,e,0.),n,dist,h2);
      float n3=fb(W.xz/2.3),n2=fb(W.xz/9.);
      turf=clamp(smoothstep(.52,.8,n.y+(n3-.5)*.5)*smoothstep(8.,16.,W.y+n2*8.)*1.1,0.,1.);
      rk=mix(rk,mix(vec3(.07,.105,.025),vec3(.19,.195,.06),n3)*(.6+.8*n2),turf);
      diffuseColor.rgb=rk;
      vec3 d=(t1*(h1-ht)+vec3(0.,1.,0.)*(h2-ht)*.7)*clamp(.6/e,0.,1.8)*(1.-turf*.7);
      rockN=normalize(n-d);rockN.z=-rockN.z;`,
    facing: 'normal=normalize((viewMatrix*vec4(rockN,0.)).xyz);',
  })
