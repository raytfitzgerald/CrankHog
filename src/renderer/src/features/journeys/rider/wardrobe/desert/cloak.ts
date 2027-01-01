import * as THREE from 'three'
import { DESERT } from '@core/wardrobe'
import { Cape, type CapeMake } from '../spartan/cape'

// The sand cloak: the Spartan cape's cloth (spartan/cape.ts) over a body padded by the suit, worn deep and torn at the
// hem, with two woven bands above it.

/** Where it's pinned, on the male body, m: from one collarbone round behind the neck to the other. */
export const CLOAK_PINS: readonly (readonly [number, number, number])[] = [
  [0.155, 1.465, 0.055],
  [0.18, 1.5, 0],
  [0.172, 1.515, -0.09],
  [0.1, 1.5, -0.195],
  [0, 1.485, -0.222],
  [-0.1, 1.5, -0.195],
  [-0.172, 1.515, -0.09],
  [-0.18, 1.5, 0],
  [-0.155, 1.465, 0.055],
]
/** The body under it, thicker than the Spartan's bare one, m. */
const THICK = [0.15, 0.168, 0.158, 0.128, 0.15, 0.112, 0.112, 0.1, 0.1, 0.095, 0.095]

const FOLDS = /* glsl */ `
// folds, deeper away from the shoulders, m
float cloakFold(vec2 u) {
  return smoothstep(0.0, 0.5, u.y) * (0.016 * sin(u.x * 31.0 + 1.6 * sin(u.y * 3.0)) + 0.007 * sin(u.x * 57.0 + u.y * 4.0));
}
`
const NOISE = /* glsl */ `
float cloakHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
float cloakNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(cloakHash(i), cloakHash(i + vec2(1, 0)), f.x), mix(cloakHash(i + vec2(0, 1)), cloakHash(i + vec2(1, 1)), f.x), f.y);
}
`
function stuff(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: DESERT.sand, roughness: 0.95, side: THREE.DoubleSide })
  m.defines = { USE_UV: '' }
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${FOLDS}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * cloakFold(uv);')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${FOLDS}${NOISE}`)
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
{
  vec2 u = vUv;
  if (u.y - 1.0 + 0.035 * cloakNoise(vec2(u.x * 34.0, 1.0)) + 0.02 * cloakNoise(vec2(u.x * 90.0, 2.0)) > 0.0) discard;
  diffuseColor.rgb *= 0.74 + 0.42 * cloakNoise(u * vec2(7.0, 9.0));
  diffuseColor.rgb *= 1.0 - 0.45 * smoothstep(0.78, 1.0, u.y) * cloakNoise(u * vec2(12.0, 6.0) + 3.0);
  float band = 1.0 - smoothstep(0.0, 0.006, abs(u.y - 0.90) - 0.012) + 1.0 - smoothstep(0.0, 0.004, abs(u.y - 0.872) - 0.004);
  band *= step(0.35, cloakNoise(u * vec2(140.0, 20.0))) * 0.8 + 0.2;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.10, 0.045, 0.022), 0.75 * clamp(band, 0.0, 1.0));
}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        /* glsl */ `#include <normal_fragment_maps>
{
  float h = 1.8 * cloakFold(vUv) + 0.010 * cloakNoise(vUv * vec2(20.0, 14.0)) + 0.003 * cloakNoise(vUv * vec2(70.0, 50.0));
  vec3 at = -vViewPosition, sx = dFdx(at), sy = dFdy(at);
  float far = length(sx) + length(sy) + 1e-9;
  sx /= far;
  sy /= far;
  vec3 a = cross(sy, normal), b = cross(normal, sx);
  float d = dot(sx, a);
  vec3 lean = abs(d) * normal - sign(d) * (dFdx(h) / far * a + dFdy(h) / far * b);
  if (dot(lean, lean) > 1e-9) normal = normalize(lean);
}`,
      )
  }
  m.customProgramCacheKey = () => 'crankhog-desert-cloak'
  return m
}

/** The cloak on `root`, the rider's own frame, hanging from `pins`. */
export function cloak(root: THREE.Object3D, pins: readonly THREE.Object3D[], bone: (name: string) => THREE.Object3D): Cape {
  const make: CapeMake = { thick: THICK, stuff: stuff() }
  return new Cape(root, pins, bone, DESERT.sand, make)
}
