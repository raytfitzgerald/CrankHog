import { DESERT } from '@core/wardrobe'
import { painted, plain } from '../mountaineer/stuff'

// What the desert outfit is made of (see `Stuff`: `c` is the colour, `h` the height of its folds in m, `q` where on the piece).

/** Loose woven cloth, creased and stained by dust. */
const cloth = (colour: string, folds: number) =>
  painted(
    colour,
    0.95,
    /* glsl */ `float a = 1.0 - abs(nn(q * vec3(19.0, 11.0, 19.0)) * 2.0 - 1.0), b = 1.0 - abs(nn(q * vec3(42.0, 27.0, 42.0) + 4.0) * 2.0 - 1.0);
 h = ${folds.toFixed(4)} * pow(a, 2.5) + ${(folds * 0.32).toFixed(4)} * pow(b, 3.0);
 c *= 0.74 + 0.42 * nn(q * 7.0 + 2.0);
 c *= 0.94 + 0.12 * nn(q * vec3(90.0, 300.0, 90.0));
 c = mix(c, c * vec3(0.72, 0.58, 0.46), 0.55 * smoothstep(0.55, 0.85, nn(q * 3.3 + 9.0)));`,
  )
export const SAND = cloth(DESERT.sand, 0.005)
export const LINEN = cloth(DESERT.linen, 0.0045)
export const HIDE = painted(DESERT.hide, 0.72, 'h = 0.0012 * nn(q * 150.0) + 0.001 * nn(q * 60.0); c *= 0.7 + 0.6 * nn(q * 22.0);')
export const BRASS = plain(DESERT.brass, 0.36, 0.85)
export const DARK = plain(DESERT.dark, 0.55)
export const HOSE = painted(DESERT.hose, 0.45, 'h = 0.0011 * sin((q.x + q.y + q.z) * 1100.0);')
export const POUCH = painted(DESERT.pouch, 0.75, 'c *= 0.7 + 0.6 * nn(q * 40.0);')
export const SHEATH = painted(DESERT.sheath, 0.75, 'h = 0.0015 * abs(sin(q.y * 210.0 + q.z * 120.0)); c *= 0.7 + 0.6 * nn(q * 50.0);')
export const BONE = painted(DESERT.bone, 0.42, 'h = 0.0008 * sin(q.y * 420.0); c *= 0.86 + 0.2 * nn(q * vec3(80.0, 14.0, 80.0));')
/** Soft boot hide, over a sole wrapped up round the edge. */
export const BOOT = painted(
  DESERT.boot,
  0.85,
  /* glsl */ `float sl = q.y - 0.028 - 0.012 * smoothstep(0.12, 0.18, q.z);
 float px = fwidth(q.y);
 float k = 1.0 - smoothstep(-px, px, sl);
 c = mix(c * (0.7 + 0.6 * nn(q * 26.0)), vec3(0.035, 0.024, 0.017), k);
 h = 0.0022 * nn(q * 55.0) + 0.003 * k + 0.0018 * smoothstep(0.0, 0.6, sin((q.z + q.y * 0.6) * 150.0)) * (1.0 - k) * step(q.z, 0.09);`,
)
