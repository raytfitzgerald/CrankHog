import type { CountryLook } from '@core/nature'
import * as THREE from 'three'

// What every material in a country shares: haze, the noise picture, and where
// the camera is. The scene's camera has no place of its own (the rider layer
// hands three.js one finished matrix), so shaders get the eye from here.

export interface CountryUniforms {
  /** The camera, and the country's own frame in the scene: where its middle at sea level is, and how much it's stretched east. */
  eye: { value: THREE.Vector3 }
  frame: { value: THREE.Vector4 }
  /** -1 while the country is upside down for a lake's mirror picture. */
  upright: { value: number }
  hazeCol: { value: THREE.Color }
  hazeSun: { value: THREE.Color }
  toSun: { value: THREE.Vector3 }
  hazeM: { value: number }
  /** The haze lies up to this height, m, and thins from there. */
  hazeBase: { value: number }
  /** What the sun's light is low down next to up on the tops, a share of each colour. */
  deep: { value: THREE.Color }
  noise: { value: THREE.Texture | null }
  /** The same picture without the sharper look at a slant, which costs up to four times as much. */
  plain: { value: THREE.Texture | null }
  shade: { value: THREE.Texture | null }
  hollows: { value: THREE.Texture | null }
  boxM: { value: number }
  /** Undoes the scene's sun being dimmed for a rider in a mountain's shadow: the ground has its own. */
  sunBack: { value: number }
  /** The moon pack's grey ground, 0 or 1. */
  bare: { value: number }
}

export function countryUniforms(boxM: number, hazeBaseM = 1_400): CountryUniforms {
  return {
    eye: { value: new THREE.Vector3() },
    frame: { value: new THREE.Vector4(0, 0, 0, 1) },
    upright: { value: 1 },
    hazeCol: { value: new THREE.Color() },
    hazeSun: { value: new THREE.Color() },
    toSun: { value: new THREE.Vector3(0, 1, 0) },
    hazeM: { value: 15_000 },
    hazeBase: { value: hazeBaseM },
    deep: { value: new THREE.Color(1, 1, 1) },
    noise: { value: null },
    plain: { value: null },
    shade: { value: null },
    hollows: { value: null },
    boxM: { value: boxM },
    sunBack: { value: 1 },
    bare: { value: 0 },
  }
}

/** Toward the sun: x east, y up, z south. */
export function sunDirection(look: Pick<CountryLook, 'sunAz' | 'sunEl'>, out = new THREE.Vector3()): THREE.Vector3 {
  const az = (look.sunAz * Math.PI) / 180
  const el = (look.sunEl * Math.PI) / 180
  return out.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el))
}

/** `ns` is one size of noise, `ns2` another like it, `fb` and `fb2` five sizes together, all 0 to 1 with a cell to a unit. */
export const NOISE = /* glsl */ `
uniform sampler2D noise;
float ns(vec2 p){return texture2D(noise,p/32.).r;}
float ns2(vec2 p){return texture2D(noise,p/32.).g;}
float fb(vec2 p){return texture2D(noise,p/32.).b;}
float fb2(vec2 p){return texture2D(noise,p/32.).a;}
`

export const HAZE = /* glsl */ `
#define HAZE_M 950.
uniform vec3 eye,hazeCol,hazeSun,toSun;uniform float hazeM,hazeBase,upright;uniform vec4 frame;
vec3 hazed(vec3 c,vec3 w){
  vec3 v=w-eye;float d=length(v);vec3 r=v/max(d,.001);
  // it lies in the valleys and thins with height, so the tops stand out of it: all there is of it along the way
  float a=max(0.,(eye.y-frame.y)*upright-hazeBase)/HAZE_M,b=max(0.,(w.y-frame.y)*upright-hazeBase)/HAZE_M,k=b-a;
  float t=d/hazeM*(abs(k)<.01?exp(-a):(exp(-a)-exp(-b))/k);
  t+=2.6*smoothstep(6e4,1.5e5,d);
  float s=pow(max(dot(r,toSun),0.),6.);
  // (right out at the edge of what can be seen it's the sky's own foot)
  vec3 col=mix(hazeCol,hazeSun,max(s*.75,.55*smoothstep(5e4,1.4e5,d)));
  // blue goes first, as it does through air
  vec3 ext=exp(-vec3(.75,1.,1.45)*pow(t,1.1));
  return c*ext+col*(1.-ext);
}
`

/**
 * A plain matt material in the country's light and haze. `vertex` goes after a point's own place is known (`transformed`),
 * `colour` where its colour is (`diffuseColor`), `facing` where its normal is (`normal`), `light` where the lights have been
 * added up.
 */
export function countryMaterial(
  shared: CountryUniforms,
  parts: {
    name: string
    uniforms?: Record<string, { value: unknown }>
    vertexHead?: string
    vertexNormal?: string
    vertex?: string
    vertexEnd?: string
    head?: string
    colour?: string
    facing?: string
    light?: string
  },
  params: THREE.MeshLambertMaterialParameters = {},
): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ ...params })
  m.customProgramCacheKey = () => `country:${parts.name}`
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, parts.uniforms)
    const into = (code: string, at: string, more: string | undefined, before = false) => (more ? code.replace(at, before ? `${more}\n${at}` : `${at}\n${more}`) : code)
    let v = s.vertexShader
    v = into(v, '#include <common>', `varying vec3 vWorld;uniform vec3 eye;uniform vec4 frame;\n${parts.vertexHead ?? ''}`)
    v = into(v, '#include <beginnormal_vertex>', parts.vertexNormal)
    v = into(v, '#include <begin_vertex>', parts.vertex)
    v = into(v, '#include <project_vertex>', `vWorld=(modelMatrix*vec4(transformed,1.)).xyz;\n${parts.vertexEnd ?? ''}`)
    s.vertexShader = v
    let f = s.fragmentShader
    f = into(f, '#include <common>', `varying vec3 vWorld;\n${HAZE}\n${NOISE}\n${parts.head ?? ''}`)
    f = into(f, '#include <color_fragment>', parts.colour)
    f = into(f, '#include <normal_fragment_maps>', parts.facing)
    f = into(f, '#include <lights_fragment_end>', parts.light)
    f = into(f, '#include <tonemapping_fragment>', 'gl_FragColor.rgb=hazed(gl_FragColor.rgb,vWorld);', true)
    s.fragmentShader = f
  }
  return m
}

/** Where a point of the scene is in the country: metres east and north, and its height. */
export const COUNTRY_PLACE = /* glsl */ `
vec3 placeOf(vec3 w){return vec3((w.x-frame.x)/frame.w,frame.z-w.z,(w.y-frame.y)*upright);}
`
