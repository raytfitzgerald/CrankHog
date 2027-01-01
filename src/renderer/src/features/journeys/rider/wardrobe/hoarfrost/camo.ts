import * as THREE from 'three'
import { HOARFROST_KIT as K } from '@core/wardrobe'
import { glsl } from '../mountaineer/colours'
import { painted, type Stuff } from '../mountaineer/stuff'

// The snow camo: torn patches of blue-grey shadow on white, slate inside the biggest, and dark twigs and grass scratched
// across it. One paint for the cloth (kit-paint.ts) and for everything made of it, each with its own noise function.

/** `snowCamo(p)` in GLSL, by the noise function `n`; places in m. */
export const camoGlsl = (n: string) => /* glsl */ `
float snowTorn(vec3 p) {
  vec3 w = p + 0.030 * vec3(${n}(p * 23.0), ${n}(p * 21.0 + 5.0), ${n}(p * 25.0 + 9.0));
  return 0.62 * ${n}(w * vec3(8.0, 11.0, 8.0) + 3.7) + 0.26 * ${n}(w * vec3(26.0, 17.0, 26.0)) + 0.12 * ${n}(w * 75.0);
}
float snowTwig(vec3 p, vec3 run, float seed) {
  float a = dot(p, run);
  vec3 off = p - run * a;
  vec3 w = off * 62.0 + run * a * 7.0 + seed + 1.4 * ${n}(p * 20.0 + seed);
  return ${n}(w) * smoothstep(0.42, 0.66, ${n}(p * 9.0 + seed * 3.1));
}
vec3 snowCamo(vec3 p) {
  float px = length(fwidth(p));
  vec3 c = ${glsl(K.snow)} * (0.93 + 0.07 * ${n}(p * 14.0));
  float d = snowTorn(p), e = 0.012 + px * 5.0;
  c = mix(c, ${glsl(K.shade)}, smoothstep(0.505 - e, 0.505 + e, d));
  c = mix(c, ${glsl(K.slate)}, smoothstep(0.615 - e, 0.615 + e, d));
  float t = max(snowTwig(p, normalize(vec3(0.35, 0.9, 0.2)), 2.0), snowTwig(p, normalize(vec3(-0.55, 0.75, -0.3)), 11.0));
  c = mix(c, ${glsl(K.twig)}, smoothstep(0.66, 0.70 + px * 8.0, t) * 0.9);
  return c;
}
`
/** Cloth of it, creased, for a part whose place is `q` (turned and moved by `at` so two parts differ). */
export const camoCloth = (seed = 0, creased = 0.004): Stuff =>
  painted(K.snow, 0.86, `c = snowCamo(q * 1.25 + ${seed.toFixed(1)}); h = ${creased.toFixed(4)} * pow(1.0 - abs(nn(q * vec3(17.0, 30.0, 17.0)) * 2.0 - 1.0), 2.0) + 0.0007 * nn(q * 260.0);`, camoGlsl('nn'))
export const KNITTED = painted(K.knit, 0.95, 'h = 0.0026 * sin(q.y * 340.0 + 2.0 * nn(q * 20.0)) * (0.6 + 0.4 * sin(atan(q.x, q.z) * 90.0));')
/** The pouches' cloth: plain grey, so they stand out from the smock. */
export const POUCH = painted(K.shade, 0.88, 'c *= 0.74 + 0.3 * nn(q * 34.0); h = 0.0028 * nn(q * 46.0) + 0.0004 * step(0.5, fract((q.x + q.y) * 240.0));')
export const FLAP = painted(K.slate, 0.88, 'c *= 0.8 + 0.34 * nn(q * 34.0); h = 0.002 * nn(q * 46.0) + 0.0004 * step(0.5, fract((q.x + q.y) * 240.0));')
/** Strong white nylon, woven. */
export const WEBBED = painted(K.web, 0.8, 'h = 0.0008 * step(0.5, fract((q.x + q.y + q.z) * 210.0)); c *= 0.9 + 0.14 * nn(q * 40.0);')

/** What the smock and the trousers are painted with, after the kit's own paint; the mask on the face with the hood up. */
export const SNOW_PARS = /* glsl */ `
${camoGlsl('kitNoise')}
vec3 snowSmock(vec3 p) {
  vec3 c = snowCamo(p);
  float ax = abs(p.x);
  // a storm flap with a zip, the hem's drawcord, and seams at the elbow patches
  if (ax < 0.2 && p.z > 0.0) {
    c *= 1.0 - 0.5 * kitLine(ax - 0.024, 0.0012);
    c = mix(c, vec3(0.05), 0.85 * kitLine(p.x - 0.002, 0.0022));
  }
  if (ax > 0.2) c *= 1.0 - 0.4 * max(kitLine(ax - 0.415, 0.0011), kitLine(ax - 0.535, 0.0011));
  return c;
}
vec3 snowTrousers(vec3 p) {
  vec3 c = snowCamo(p + 7.3);
  float ax = abs(p.x), ky = p.y - 0.535, ku = ax - 0.112;
  // padded knees, quilted, and a seam down the side
  float kd = max(abs(ku) - 0.058, abs(ky) - 0.088), front = step(0.0, p.z + 0.004);
  float px = fwidth(kd) + 1e-5;
  c = mix(c, ${glsl(K.shade)} * (0.92 - 0.35 * max(kitLine(fract((ky + ku) * 26.0) / 26.0, 0.0011), kitLine(fract((ky - ku) * 26.0) / 26.0, 0.0011))), (1.0 - smoothstep(-px, px, kd)) * front);
  c *= 1.0 - 0.5 * front * kitLine(kd + 0.004, 0.0012);
  c *= 1.0 - 0.4 * step(0.105, ax) * kitLine(p.z + 0.02, 0.0012);
  return c;
}
/** Creases, m: folds running round the limbs, deep where they bend. */
float snowCreases(vec3 p, int part) {
  float ax = abs(p.x);
  bool sleeve = part == 1 && ax > 0.2;
  vec3 w = p + 0.022 * vec3(kitNoise(p * 10.0), kitNoise(p * 11.0 + 7.0), kitNoise(p * 12.0 + 3.0));
  float bend = sleeve ? smoothstep(0.18, 0.02, abs(ax - 0.47)) : part == 1 ? smoothstep(1.26, 1.04, p.y) : max(smoothstep(0.15, 0.02, abs(p.y - 0.62)), smoothstep(0.16, 0.02, abs(p.y - 0.36)));
  vec3 run = sleeve ? vec3(30.0, 9.0, 11.0) : vec3(8.0, 24.0, 11.0);
  float a = pow(1.0 - abs(kitNoise(w * run) * 2.0 - 1.0), 2.0);
  float b = pow(1.0 - abs(kitNoise(w * run * 2.1 + 4.0) * 2.0 - 1.0), 2.0);
  return (0.0072 * a + 0.0026 * b) * (0.5 + 0.8 * bend);
}
`
export const SNOW_PAINT = /* glsl */ `
#ifdef KIT_SMOCK
if (kitPart == 1) diffuseColor.rgb = snowSmock(vRest);
#endif
#ifdef KIT_SNOWLEGS
if (kitPart == 2) diffuseColor.rgb = snowTrousers(vRest);
#endif
#ifdef KIT_MASK
// knitted over the whole head and neck but for a band across the eyes
bool kitMasked = kitPart == 0 && vRest.y > 1.44 && kitAx < 0.16 && !(vRest.z > 0.02 && abs(vRest.y - uKitEyes.y) < 0.021 && kitAx < 0.066);
if (kitMasked) diffuseColor.rgb = ${glsl(K.knit)} * (0.85 + 0.3 * kitNoise(vRest * 60.0));
#endif
`
export const SNOW_CREASES = /* glsl */ `
#ifdef KIT_SMOCK
  if (kitPart == 1) h += snowCreases(vRest, 1);
#endif
#ifdef KIT_SNOWLEGS
  if (kitPart == 2) h += snowCreases(vRest, 2);
#endif
`
/** The mask's ribs: outside the kit's own `kitPart > 0`, as it's painted on the skin. */
export const SNOW_KNIT = /* glsl */ `
#ifdef KIT_MASK
if (kitMasked) normal = kitBump(normal, -vViewPosition, 0.0011 * sin(vRest.y * 620.0) * (1.0 - smoothstep(0.002, 0.006, fwidth(vRest.y))));
#endif
`

interface Place {
  x: number
  y: number
  z: number
}
const ease = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const hang = (p: Place) => 0.004 * Math.sin(p.y * 52 + p.x * 27) * Math.sin(p.z * 40 + p.y * 21)
/** How far the smock stands off the body, m: loose all over, bloused at the waist, gathered at the wrists. */
export function smockOff(p: Place): number {
  const ax = Math.abs(p.x)
  const arm = 0.019 * (1 - 0.62 * ease(0.6, 0.67, ax))
  const body = 0.017 + 0.014 * (1 - ease(1.0, 1.18, p.y)) - 0.006 * ease(1.4, 1.5, p.y)
  return body + (arm - body) * ease(0.17, 0.22, ax) + hang(p)
}
/** How far the trousers do: baggy, bloused over the top of the boots. */
export function snowTrousersOff(p: Place): number {
  const thigh = 1 - ease(0.72, 0.95, p.y)
  const calf = (1 - ease(0.44, 0.56, p.y)) * ease(0.375, 0.415, p.y)
  return 0.007 + 0.014 * thigh + 0.013 * calf - 0.045 * (1 - ease(0.365, 0.4, p.y)) + hang(p) * (1 - ease(0.8, 1, p.y))
}

const _c = new THREE.Color()
/** A rag's colour: mostly snow, some shadow, a few dark, a little dead grass. `r` is a number from 0 to 1. */
export function ragColour(r: number): THREE.Color {
  return _c.set(r < 0.42 ? K.snow : r < 0.58 ? '#c3ced6' : r < 0.76 ? K.shade : r < 0.87 ? K.slate : r < 0.94 ? K.straw : K.twig)
}
