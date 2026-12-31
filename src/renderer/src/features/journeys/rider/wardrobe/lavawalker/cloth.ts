import { CRUST_GLSL } from './crust'

// The Lavawalker's suit, painted on the kit's own cloth (kit-paint.ts): crust over the big muscles, quilted cloth where
// the body bends. Places are in the kit's paint frame: the male body standing with its arms out, `y` up from the ground.

interface Place {
  x: number
  y: number
  z: number
}
const ease = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Where the jacket is quilted cloth rather than crust, 0 to 1: the elbows, the wrists, the waist and under the arms. */
const softTop = (p: Place): number => {
  const ax = Math.abs(p.x)
  if (ax > 0.2) return Math.max(1 - ease(0.025, 0.055, Math.abs(ax - 0.47)), ease(0.62, 0.66, ax))
  return Math.max(1 - ease(1.095, 1.135, p.y), ease(0.13, 0.175, ax) * ease(1.27, 1.33, p.y) * (1 - ease(1.4, 1.43, p.y)))
}
/** And the trousers: the seat and hips, inside the thighs and behind the knees. */
const softLegs = (p: Place): number =>
  Math.max(ease(0.93, 0.97, p.y), (1 - ease(0.04, 0.075, Math.abs(p.x))) * ease(0.62, 0.7, p.y), (1 - ease(0.03, 0.07, Math.abs(p.y - 0.53))) * (1 - ease(-0.02, 0, p.z)))

/** How far each stands off the body, m, over the kit's own. */
export const crustTopOff = (p: Place): number => 0.004 + 0.009 * (1 - softTop(p))
export const crustLegsOff = (p: Place): number => (0.003 + 0.01 * (1 - softLegs(p))) * ease(0.28, 0.34, p.y)

/** The paint, put on after the kit's own: KIT_CRUST_TOP has the suit's top on, KIT_CRUST_LEGS its legs. */
export const CRUST_PARS = /* glsl */ `
${CRUST_GLSL}
vec3 crustGlow = vec3(0.0);
float crustH = 0.0;
float crustSoft(vec3 p, bool legs) {
  float ax = abs(p.x);
  if (legs) return max(max(smoothstep(0.93, 0.97, p.y), (1.0 - smoothstep(0.04, 0.075, ax)) * smoothstep(0.62, 0.70, p.y)), (1.0 - smoothstep(0.03, 0.07, abs(p.y - 0.53))) * (1.0 - smoothstep(-0.02, 0.0, p.z)));
  if (ax > 0.2) return max(1.0 - smoothstep(0.025, 0.055, abs(ax - 0.47)), smoothstep(0.62, 0.66, ax));
  return max(1.0 - smoothstep(1.095, 1.135, p.y), smoothstep(0.13, 0.175, ax) * smoothstep(1.27, 1.33, p.y) * (1.0 - smoothstep(1.40, 1.43, p.y)));
}
vec3 crustSuit(vec3 p, bool legs) {
  float h0, ch, px = length(fwidth(p));
  vec2 plate = lavaPlate(lavaWarp(p) * vec3(15.0, 13.0, 15.0) + vec3(2.3, 0.4, 7.0));
  vec3 rk = lavaRock(p, plate.y, h0) * (smoothstep(0.0, 0.08, plate.x) * 0.8 + 0.2);
  float vary = 0.24 + 0.76 * smoothstep(0.40, 0.68, ln3(p * 6.0 + 2.0));
  bool arm = abs(p.x) > 0.2;
  float along = arm ? p.x : 0.0, round = arm ? 0.0 : p.x;
  vec3 cloth = lavaQuilt(vec2(round + p.y + p.z + along, round - p.y + p.z + along) * 30.0, ch);
  float k = smoothstep(0.35, 0.65, crustSoft(p, legs) + 0.25 * (ln3(p * 40.0) - 0.5));
  crustGlow = lavaMolten(plate.x, 0.068 * vary, px * 14.0) * vary * (1.0 - k);
  crustH = mix(h0 + 0.0045 * smoothstep(0.0, 0.14, plate.x), ch - 0.003, k);
  return mix(rk, cloth, k);
}
`
export const CRUST_PAINT = /* glsl */ `
#ifdef KIT_CRUST_TOP
if (kitPart == 1) diffuseColor.rgb = crustSuit(vRest, false);
if (kitPart == 4) diffuseColor.rgb = vec3(0.030, 0.031, 0.036) * (0.7 + 0.6 * ln3(vRest * 60.0));
#endif
#ifdef KIT_CRUST_LEGS
if (kitPart == 2) diffuseColor.rgb = crustSuit(vRest, true);
#endif
`
/** In place of the kit's own height, just before it leans the light. */
export const CRUST_HEIGHT = /* glsl */ `
#ifdef KIT_CRUST_TOP
  if (kitPart == 1) h = crustH;
#endif
#ifdef KIT_CRUST_LEGS
  if (kitPart == 2) h = crustH;
#endif
`
export const CRUST_LIGHT = 'totalEmissiveRadiance += crustGlow * lavaHeat;'
