// The water suit's cloth: a dark quilted skin in panels, ribbed at the elbows, the knees and down the spine. How far it
// stands off the body, and what's painted on it. Places are in the kit's paint frame (kit-paint.ts): the male body
// standing with its arms out, `y` up from the ground.

interface Place {
  x: number
  y: number
}
const ease = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** How far the suit's top stands off, m, over a jersey's own: padded, and thin again at the wrists. */
export function suitTopOff(p: Place): number {
  const ax = Math.abs(p.x)
  return ax > 0.2 ? 0.006 * (1 - ease(0.62, 0.68, ax)) : 0.008
}
/** How far its legs do. */
export const suitLegsOff = (p: Place): number => 0.006 * ease(0.1, 0.2, p.y)

/** The paint, put on after the kit's own: KIT_SUIT_TOP has the top on, KIT_SUIT_LEGS the legs. */
export const DESERT_PARS = /* glsl */ `
float suitSeam;
float suitRibs;
// how far to the nearest seam between two panels, m, and how ribbed it is here
void suitAt(vec3 p, bool legs) {
  float ax = abs(p.x), y = p.y, d = 1.0;
  suitRibs = 0.0;
  if (legs) {
    d = min(d, abs(y - 0.845 + 0.55 * (ax - 0.09) - 0.10 * p.z));
    d = min(d, abs(y - 0.66 - 0.30 * (ax - 0.10)));
    d = min(d, min(abs(y - 0.602), abs(y - 0.468)));
    suitRibs = 1.0 - smoothstep(0.0, 0.010, abs(y - 0.535) - 0.060);
    if (y > 0.602 && y < 0.93) d = min(d, abs(p.z + 0.022 - 0.12 * (y - 0.75)));
    if (y > 0.66 && y < 0.93 && p.z > -0.02) d = min(d, abs(ax - 0.115 + 0.16 * (y - 0.75)));
    if (y < 0.468) d = min(d, abs(p.z + 0.03));
  } else if (ax > 0.205) {
    // the sleeves: a shoulder cap, upper bands, bellows at the elbow, long panels down the forearm
    d = min(d, abs(ax - 0.285 - 0.35 * (y - 1.44)));
    d = min(d, abs(ax - 0.395 + 0.25 * p.z));
    d = min(d, abs(ax - 0.53));
    float a = y - 1.435;
    if (ax > 0.53) d = min(d, abs(a - 0.010 + 0.10 * (ax - 0.53)));
    else if (ax > 0.285) d = min(d, abs(p.z + 0.020));
    suitRibs = 1.0 - smoothstep(0.0, 0.012, abs(ax - 0.462) - 0.055);
  } else if (p.z > -0.02) {
    // two breast plates either side of the breastbone, then the belly in a lattice
    if (y > 1.25) d = min(d, abs(ax - 0.012 - 0.10 * smoothstep(1.40, 1.47, y)));
    d = min(d, abs(y - 1.255 - 1.4 * ax * ax - 0.16 * max(0.0, ax - 0.09)));
    if (y < 1.255) {
      float r = (y - 0.985 + 0.34 * ax) / 0.052;
      d = min(d, min(fract(r), 1.0 - fract(r)) * 0.050);
      d = min(d, min(abs(ax - 0.062), abs(ax - 0.118)));
    } else {
      d = min(d, abs(ax - 0.155 + 0.20 * (y - 1.30)));
      suitRibs = (1.0 - smoothstep(-0.004, 0.004, 0.158 - ax - 0.2 * (y - 1.30))) * 0.8;
    }
  } else {
    d = min(d, min(abs(ax - 0.034), abs(ax - 0.125)));
    float r = (y - 0.985 - 0.55 * ax) / 0.066;
    d = min(d, min(fract(r), 1.0 - fract(r)) * 0.064);
    suitRibs = step(ax, 0.034);
  }
  suitSeam = d;
}
vec3 suitPaint(vec3 p, bool legs) {
  suitAt(p, legs);
  float px = fwidth(p.x) + fwidth(p.y) + fwidth(p.z);
  vec3 c = mix(vec3(0.030, 0.024, 0.020), vec3(0.082, 0.058, 0.042), smoothstep(0.0015, 0.0060 + px, suitSeam));
  c = mix(c, vec3(0.040, 0.033, 0.030), suitRibs * 0.8);
  c *= 0.78 + 0.5 * (kitNoise(p * 34.0) * 0.6 + kitNoise(p * 90.0) * 0.4);
  // sand worked into it, most of it low on the legs
  float dust = legs ? 1.2 - 0.8 * smoothstep(0.3, 0.9, p.y) : 0.7;
  return mix(c, vec3(0.30, 0.20, 0.115), 0.34 * smoothstep(0.45, 0.95, kitNoise(p * 9.0 + 3.0)) * dust);
}
// the padding between the seams, and the ribs
float suitCreases(vec3 p, bool legs) {
  suitAt(p, legs);
  float ax = abs(p.x);
  float along = !legs && ax > 0.205 ? ax : !legs && p.z > -0.02 && ax > 0.1 ? p.y + 0.5 * ax : p.y;
  // ribs finer than a pixel would only shimmer
  float near = 1.0 - smoothstep(0.003, 0.008, fwidth(along));
  return 0.0085 * (1.0 - exp(-suitSeam / 0.0055)) * (1.0 - 0.5 * suitRibs) + 0.0030 * suitRibs * near * abs(sin(along * 300.0));
}
`
export const DESERT_PAINT = /* glsl */ `
#ifdef KIT_SUIT_TOP
if (kitPart == 1) diffuseColor.rgb = suitPaint(vRest, false);
#endif
#ifdef KIT_SUIT_LEGS
if (kitPart == 2) diffuseColor.rgb = suitPaint(vRest, true);
#endif
`
/** Added to the kit's own height, just before it leans the light. */
export const DESERT_CREASES = /* glsl */ `
#ifdef KIT_SUIT_TOP
  if (kitPart == 1) h += suitCreases(vRest, false);
#endif
#ifdef KIT_SUIT_LEGS
  if (kitPart == 2) h += suitCreases(vRest, true);
#endif
`
