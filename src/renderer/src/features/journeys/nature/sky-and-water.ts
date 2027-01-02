import { lakeEdge, type Lake } from '@core/nature'
import * as THREE from 'three'
import { HAZE, NOISE, type CountryUniforms } from './country-shaders'

// The sky over a country and the water of its lakes.

export interface SkyUniforms {
  [name: string]: { value: unknown }
  top: { value: THREE.Color }
  mid: { value: THREE.Color }
  horizon: { value: THREE.Color }
  sunCol: { value: THREE.Color }
  /** Thin cloud, 0 to 1. */
  cirrus: { value: number }
  /** 1 with the sun on the horizon: the glow opposite it, and the clouds lit from below (countries.ts, LowSun). */
  low: { value: number }
  far: { value: THREE.Color }
  cloud: { value: THREE.Color }
  cloudShade: { value: THREE.Color }
  /** -1 while the lakes' mirror picture is taken. */
  up: { value: number }
}

export const skyUniforms = (): SkyUniforms => ({
  top: { value: new THREE.Color() },
  mid: { value: new THREE.Color() },
  horizon: { value: new THREE.Color() },
  sunCol: { value: new THREE.Color() },
  cirrus: { value: 0 },
  low: { value: 0 },
  far: { value: new THREE.Color() },
  cloud: { value: new THREE.Color() },
  cloudShade: { value: new THREE.Color() },
  up: { value: 1 },
})

/** Round the camera and behind everything, whatever its size. */
export function skyDome(shared: CountryUniforms, u: SkyUniforms): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const m = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    depthWrite: false,
    uniforms: { ...shared, ...u },
    vertexShader: /* glsl */ `
      uniform vec3 eye;varying vec3 vWay;
      void main(){vWay=position;gl_Position=projectionMatrix*viewMatrix*vec4(eye+position*1000.,1.);gl_Position.z=gl_Position.w*.999999;}`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec3 vWay;uniform vec3 toSun,top,mid,horizon,hazeSun,sunCol,far,cloud,cloudShade;uniform float cirrus,up,low;
      void main(){
        vec3 r=normalize(vWay);r.y*=up;float y=max(r.y,0.);
        float s=max(dot(r,toSun),0.);
        // how far round toward the sun, 0 to 1
        float to=dot(normalize(r.xz+1e-5),normalize(toSun.xz))*.5+.5;
        vec3 c=mix(horizon,mid,smoothstep(0.,.22,y));c=mix(c,top,smoothstep(.12,.75,y));
        c=mix(c,hazeSun,pow(s,5.)*.6*(1.-y));
        vec3 plainSky=c;
        if(low>0.){
          // it glows all the way round, highest over the sun, over a band of the earth's own shadow on the other side
          vec3 edge=mix(far,horizon,smoothstep(.25,.95,to));
          c=mix(edge,mid,smoothstep(.0,mix(.26,.36,to),y));
          c=mix(c,mid*.8,smoothstep(.10,.0,y)*smoothstep(.45,.1,to)*.6);
          c=mix(c,top,smoothstep(.16,.72,y));
          c=mix(c,hazeSun*1.2,(pow(s,14.)*.7+pow(s,3.)*.22)*(1.-y*.7));
          c=mix(plainSky,c,low);
        }
        // high thin cloud, combed out by the wind
        vec2 p=r.xz/(y+.09)*1.5;vec2 w=vec2(fb(p*.8),fb2(p*.8))*1.7;
        float k=fb(vec2(p.x*.9+p.y*.5,p.y*2.6-p.x*.9)+w),k2=fb2(vec2(p.x*3.+p.y,p.y*7.)+w*2.2);
        float cl=smoothstep(.46,.86,k*.78+k2*.3)*smoothstep(.02,.16,y)*cirrus;
        cl=clamp(cl+smoothstep(.55,.8,fb(p*1.1+20.))*smoothstep(.03,.12,y)*cirrus*.65*k2,0.,1.);
        plainSky=mix(c,mix(vec3(.93,.95,.98),sunCol*1.12,.25+.6*pow(s,3.))*1.05,cl*.85);
        if(low<=0.)c=plainSky;
        else{
          // alight along the edges that hang toward the sun, the thick of them in shade; dimmer round the other side
          float thick=smoothstep(.2,.85,cl);
          float edge=clamp((k2-fb2(vec2(p.x*3.+p.y,p.y*7.)+w*2.2+vec2(.22,-.34)))*4.5+.42,0.,1.);
          vec3 fire=mix(mix(cloud,far,.45),mix(cloud*1.25,hazeSun*1.5,pow(s,6.)),smoothstep(.25,1.,to));
          c=mix(c,mix(fire,cloudShade,thick*(1.-edge)*.9),smoothstep(.0,.7,cl)*.92);
          c=mix(plainSky,c,low);
        }
        c+=sunCol*(pow(s,900.)*6.+pow(s,60.)*.35);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), m)
  mesh.frustumCulled = false
  // after the land, so what the land hides is never worked out
  mesh.renderOrder = 5
  return mesh
}

export interface WaterUniforms {
  [name: string]: { value: unknown }
  mirror: { value: THREE.Texture | null }
  /** What the mirror picture was seen through. */
  through: { value: THREE.Matrix4 }
  /** 1 with a mirror picture, 0 without (the sky's own colours stand in). */
  mirrored: { value: number }
  seconds: { value: number }
}

const CELLS = 110

/** The corners of the smallest fence with no dents round some places, one after the other. */
export function fenceRound(places: readonly (readonly [number, number])[]): [number, number][] {
  const sorted = [...places].sort((p, q) => p[0] - q[0] || p[1] - q[1])
  const side = (from: readonly (readonly [number, number])[]): [number, number][] => {
    const out: [number, number][] = []
    for (const [x, y] of from) {
      for (let a = out.at(-2), b = out.at(-1); a && b && (b[0] - a[0]) * (y - a[1]) <= (b[1] - a[1]) * (x - a[0]); a = out.at(-2), b = out.at(-1)) out.pop()
      out.push([x, y])
    }
    return out.slice(0, -1)
  }
  return [...side(sorted), ...side(sorted.reverse())]
}

export interface LakeWater {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>
  /** All of its water is inside these, x and z from the mesh's own place. */
  fence: [number, number][]
}

/** A lake's water; `skyU` for what it shows with no mirror picture. */
export function lakeWater(lake: Lake, shared: CountryUniforms, water: WaterUniforms, skyU: SkyUniforms): LakeWater {
  const half = Math.max(lake.a, lake.b) * 1.3
  const position = new Float32Array((CELLS + 1) ** 2 * 3)
  const deep = new Float32Array((CELLS + 1) ** 2)
  const idx: number[] = []
  for (let b = 0; b <= CELLS; b++) {
    for (let a = 0; a <= CELLS; a++) {
      const k = b * (CELLS + 1) + a
      const x = ((a / CELLS) * 2 - 1) * half
      const y = ((b / CELLS) * 2 - 1) * half
      position[k * 3] = x
      position[k * 3 + 2] = -y
      const edge = lakeEdge(lake, lake.x + x, lake.y + y)
      deep[k] = Math.max(-6, Math.min(20, -edge * 0.16))
    }
  }
  for (let b = 0; b < CELLS; b++) {
    for (let a = 0; a < CELLS; a++) {
      const k = b * (CELLS + 1) + a
      const corners = [k, k + 1, k + CELLS + 1, k + CELLS + 2]
      // nothing where it's all dry
      if (corners.every((c) => deep[c]! < -1.2)) continue
      idx.push(k, k + 1, k + CELLS + 1, k + 1, k + CELLS + 2, k + CELLS + 1)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(position, 3))
  g.setAttribute('deep', new THREE.BufferAttribute(deep, 1))
  g.setIndex(idx)
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), half * Math.SQRT2)
  const fence = fenceRound([...new Set(idx)].map((k) => [position[k * 3]!, position[k * 3 + 2]!]))
  const m = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: { ...shared, ...skyU, ...water },
    vertexShader: /* glsl */ `
      attribute float deep;varying float vDeep;varying vec3 vWorld;
      void main(){vDeep=deep;vWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}`,
    fragmentShader: /* glsl */ `
      ${NOISE}${HAZE}
      varying vec3 vWorld;varying float vDeep;uniform sampler2D mirror;uniform mat4 through;uniform float mirrored,seconds;uniform vec3 mid,horizon;
      void main(){
        if(vDeep<-.05)discard;
        vec3 v=normalize(eye-vWorld);float d=length(eye-vWorld);vec2 P=vWorld.xz-frame.xz;float t=seconds;
        // still in places, ruffled in others; far off the ripples are too small to see
        float a=.35*(.25+.75*smoothstep(.35,.7,fb(P/140.)))*(1.-.6*smoothstep(150.,1200.,d));
        vec3 N=normalize(vec3((ns(P*vec2(.9,1.7)+t*.35)-.5+(ns2(P*3.1-t*.6)-.5)*.6)*a*.10,1.,(ns2(P*vec2(1.3,.8)-t*.3)-.5+(ns(P*2.7+t*.5)-.5)*.6)*a*.16));
        vec4 q=through*vec4(vWorld+vec3(N.x,0.,N.z)*min(d,160.)*.55,1.);
        vec3 r=reflect(-v,N);
        vec3 R=mix(mix(horizon,mid,smoothstep(0.,.35,r.y))*.8,texture2D(mirror,q.xy/q.w*.5+.5).rgb,mirrored);
        float f=clamp((.03+.97*pow(1.-max(dot(N,v),0.),4.))*1.15,0.,.93);
        vec3 body=mix(vec3(.0782,.4793,.4233),vec3(.003,.117,.181),smoothstep(.3,9.,vDeep))*.62;
        vec3 c=mix(body,R,f);
        float al=mix(smoothstep(-.05,1.4,vDeep)*.9,1.,f);
        gl_FragColor=vec4(hazed(c,vWorld),max(al,.35*smoothstep(-.05,.1,vDeep)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new THREE.Mesh(g, m)
  mesh.position.set(lake.x, lake.z, -lake.y)
  mesh.renderOrder = 6
  return { mesh, fence }
}
