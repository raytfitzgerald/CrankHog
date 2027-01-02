import { MOUNTAINEER, SUMMIT } from '@core/wardrobe'
import { glsl } from './colours'

// The shell jacket and the climbing trousers: how far each stands off the body, and what's painted on them. Places are
// in the kit's paint frame (kit-paint.ts): the male body standing with its arms out, `y` up from the ground.

interface Place {
  x: number
  y: number
  z: number
}
const ease = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/** A slow unevenness, so it hangs like cloth. */
const hang = (p: Place) => 0.0022 * Math.sin(p.y * 58 + p.x * 31) * Math.sin(p.z * 44 + p.y * 23)

/** How far the jacket stands off, m, over a jersey's own: fuller at the waist and the upper arms, in at the wrists. */
export function jacketOff(p: Place): number {
  const ax = Math.abs(p.x)
  const arm = (0.012 - 0.002 * ease(0.2, 0.46, ax)) * (1 - 0.55 * ease(0.6, 0.67, ax))
  const body = 0.013 + 0.006 * (1 - ease(1.02, 1.2, p.y))
  const k = ease(0.17, 0.22, ax)
  return body + (arm - body) * k + hang(p)
}
/** How far the trousers do: loose from the thigh down, fullest at the calf, then in, down the boots. */
export function trousersOff(p: Place): number {
  const thigh = 1 - ease(0.72, 0.95, p.y)
  const calf = (1 - ease(0.36, 0.5, p.y)) * ease(0.25, 0.36, p.y)
  return 0.004 + 0.01 * thigh + 0.01 * calf - 0.03 * (1 - ease(0.315, 0.345, p.y)) + hang(p) * (1 - ease(0.8, 1, p.y))
}

/** The summit suit's rings of down: how far apart their seams are, m, and how far each swells between them. */
const RING = 0.066
const swell = (s: number) => Math.abs(Math.sin((Math.PI * s) / RING)) ** 0.6
/** How far its top stands off: thick all over, pinched at each seam and at the wrists. */
export function downTopOff(p: Place): number {
  const ax = Math.abs(p.x)
  const wrist = 1 - 0.75 * ease(0.6, 0.67, ax)
  return jacketOff(p) + (0.016 + 0.013 * swell(ax > 0.205 ? ax : p.y)) * wrist * (1 - 0.6 * ease(1.44, 1.5, p.y))
}
/** And its legs, thick down to the boots. */
export function downLegsOff(p: Place): number {
  return trousersOff(p) + (0.014 + 0.013 * swell(p.y)) * ease(0.335, 0.4, p.y)
}

const M = MOUNTAINEER
/** The paint, put on after the kit's own: KIT_SHELL has the jacket on, KIT_CLIMB the trousers. */
export const ALPINE_PARS = /* glsl */ `
float alpEdge(float d, float w) { float px = fwidth(d) + 1e-5; return 1.0 - smoothstep(w, w + px * 1.5, abs(d)); }
float alpSide(float d) { float px = fwidth(d) + 1e-5; return smoothstep(-px, px, d); }
vec3 alpShell(vec3 p) {
  float ax = abs(p.x);
  vec3 em = ${glsl(M.ember)}, coal = ${glsl(M.coal)}, deep = ${glsl(M.emberDark)}, lit = ${glsl(M.line)};
  vec3 c = em;
  if (ax > 0.205) { // the sleeves: charcoal from the elbow
    float d = ax - (0.475 + 0.55 * (p.z + 0.02) + 0.25 * (1.44 - p.y));
    c = mix(em, coal, alpSide(d));
    c = mix(c, lit, alpEdge(d + 0.012, 0.0022));
    c = mix(c, deep, alpEdge(ax - 0.29 - 0.3 * (1.44 - p.y), 0.0011));
    c = mix(c, vec3(0.01), alpEdge(ax - 0.585, 0.0010));
  } else { // charcoal sweeping up the flanks
    float d = (1.085 + 0.95 * ax + 0.10 * smoothstep(0.0, 0.06, -p.z)) - p.y;
    c = mix(em, coal, alpSide(d));
    c = mix(c, lit, alpEdge(d + 0.012, 0.0024));
    if (p.z > 0.0) { // the storm flap, the zip and two slanted chest pockets
      c = mix(c, mix(deep, c, 0.35), alpSide(0.020 - ax) * alpSide(p.y - 1.0) * 0.9);
      c = mix(c, vec3(0.012), alpEdge(p.x - 0.004, 0.0032));
      float zp = ax - (0.072 + 0.28 * (1.40 - p.y));
      c = mix(c, vec3(0.012), alpEdge(zp, 0.0036) * alpSide(p.y - 1.235) * alpSide(1.375 - p.y));
      c = mix(c, lit, alpEdge(zp, 0.0036) * alpSide(p.y - 1.358) * alpSide(1.375 - p.y));
    } else c = mix(c, deep, alpEdge(p.y - 1.405, 0.0011));
  }
  return c;
}
vec3 alpTrousers(vec3 p) {
  float ax = abs(p.x);
  vec3 em = ${glsl(M.ember)}, dark = ${glsl(M.panel)};
  vec3 c = ${glsl(M.slate)};
  // the knee panels, edged, and a kick panel inside the shins
  float ky = p.y - 0.535, ku = ax - 0.112;
  float kd = max(abs(ku) * 0.86 + abs(ky) * 0.42 - 0.062, abs(ky) - 0.098);
  float front = alpSide(p.z + 0.004);
  c = mix(c, dark, alpSide(-kd) * front);
  c = mix(c, em, alpEdge(kd - 0.004, 0.0016) * front);
  c = mix(c, dark, alpSide(0.375 - p.y + 0.5 * (0.11 - ax)));
  // the side zips, with a flash of orange at the thigh
  float od = p.z + 0.018, outside = step(0.105, ax) * alpSide(p.y - 0.62);
  c = mix(c, em, alpEdge(od, 0.0045) * outside * alpSide(0.93 - p.y));
  c = mix(c, vec3(0.01), alpEdge(od, 0.0014) * outside);
  return c;
}
// the summit suit: swollen rings with a seam between, orange over the shoulders
float downRing(vec3 p, int part) { return (part == 1 && abs(p.x) > 0.205 ? abs(p.x) : p.y) / ${RING.toFixed(4)}; }
vec3 downSuit(vec3 p, int part) {
  float ax = abs(p.x);
  vec3 c = ${glsl(SUMMIT.down)};
  if (part == 1) c = mix(c, ${glsl(SUMMIT.yoke)}, alpSide(p.y - 1.395 - 0.25 * max(0.0, ax - 0.1)) * alpSide(0.235 - ax));
  float r = downRing(p, part), d = abs(fract(r + 0.5) - 0.5) * ${RING.toFixed(4)};
  c *= 1.0 - 0.42 * (1.0 - smoothstep(0.0, 0.007, d)) * min(1.0, 0.02 / (fwidth(r) * ${RING.toFixed(4)} + 1e-4));
  if (part == 1 && p.z > 0.0 && ax < 0.2) c = mix(c, vec3(0.012), alpEdge(p.x, 0.0036));
  return c;
}
/** Gathers in the cloth either side of each seam, and the down lying unevenly under it, m. */
float downPuffs(vec3 p, int part) {
  float r = downRing(p, part), s = abs(sin(3.14159 * r));
  vec3 w = p + 0.02 * vec3(kitNoise(p * 9.0), kitNoise(p * 10.0 + 7.0), kitNoise(p * 11.0 + 3.0));
  float gathers = pow(1.0 - abs(kitNoise(w * (part == 1 && abs(p.x) > 0.205 ? vec3(12.0, 48.0, 48.0) : vec3(48.0, 12.0, 48.0))) * 2.0 - 1.0), 2.0);
  return 0.009 * pow(s, 0.6) + 0.0045 * gathers * (1.0 - 0.6 * s) + 0.006 * kitNoise(w * 22.0);
}
/** Creases, m: deep at the elbows, the knees and the waist, shallow between. */
float alpCreases(vec3 p, int part) {
  float ax = abs(p.x);
  bool sleeve = part == 1 && ax > 0.2;
  vec3 w = p + 0.018 * vec3(kitNoise(p * 11.0), kitNoise(p * 12.0 + 7.0), kitNoise(p * 13.0 + 3.0));
  float bend = sleeve ? smoothstep(0.16, 0.02, abs(ax - 0.47)) : part == 1 ? smoothstep(1.24, 1.04, p.y) : max(smoothstep(0.13, 0.02, abs(p.y - 0.54)), smoothstep(0.12, 0.02, abs(p.y - 0.36)));
  vec3 run = sleeve ? vec3(34.0, 10.0, 12.0) : vec3(9.0, 26.0, 12.0);
  return 0.0052 * pow(1.0 - abs(kitNoise(w * run) * 2.0 - 1.0), 2.5) * (0.42 + 0.9 * bend);
}
`
export const ALPINE_PAINT = /* glsl */ `
#ifdef KIT_SHELL
if (kitPart == 1) diffuseColor.rgb = alpShell(vRest);
#endif
#ifdef KIT_CLIMB
if (kitPart == 2) diffuseColor.rgb = alpTrousers(vRest);
#endif
#ifdef KIT_DOWN_TOP
if (kitPart == 1) diffuseColor.rgb = downSuit(vRest, 1);
#endif
#ifdef KIT_DOWN_LEGS
if (kitPart == 2) diffuseColor.rgb = downSuit(vRest, 2);
#endif
`
/** Added to the kit's own height, just before it leans the light. */
export const ALPINE_CREASES = /* glsl */ `
#ifdef KIT_SHELL
  if (kitPart == 1) h += alpCreases(vRest, 1);
#endif
#ifdef KIT_CLIMB
  if (kitPart == 2) h += alpCreases(vRest, 2);
#endif
#ifdef KIT_DOWN_TOP
  if (kitPart == 1) h += downPuffs(vRest, 1);
#endif
#ifdef KIT_DOWN_LEGS
  if (kitPart == 2) h += downPuffs(vRest, 2);
#endif
`
