import * as THREE from 'three'
import type { Stuff } from '../mountaineer/stuff'
import { trueEye } from '../extras-3d/pets/surface'

// What the Lavawalker is made of: cooled lava in plates, molten in the cracks between them. Everything that isn't glass
// has one material, which reads on every corner what's there (`KIND`), so each bone's pieces are a single draw. The
// suit's cloth is painted with the same functions (cloth.ts).

export const CRUST_GLSL = /* glsl */ `
uniform float lavaHeat;
float lh(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 lh3(vec3 p) { return vec3(lh(p), lh(p + 17.3), lh(p + 41.7)); }
float ln3(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(lh(i), lh(i + vec3(1, 0, 0)), f.x), mix(lh(i + vec3(0, 1, 0)), lh(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(lh(i + vec3(0, 0, 1)), lh(i + vec3(1, 0, 1)), f.x), mix(lh(i + vec3(0, 1, 1)), lh(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// how far it is to the nearest crack between the plates, and the plate's own number
vec2 lavaPlate(vec3 p) {
  vec3 i = floor(p), f = fract(p), id = vec3(0.0), va = vec3(0.0), vb = vec3(0.0);
  float a = 9.0, b = 9.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 g = vec3(x, y, z), o = g + 0.12 + 0.76 * lh3(i + g) - f;
    float d = dot(o, o);
    if (d < a) { b = a; vb = va; a = d; va = o; id = i + g; } else if (d < b) { b = d; vb = o; }
  }
  return vec2(dot(0.5 * (va + vb), normalize(vb - va + 1e-5)), lh(id + 3.0));
}
vec3 lavaWarp(vec3 q) { return q + 0.018 * (vec3(ln3(q * 16.0), ln3(q * 16.0 + 9.0), ln3(q * 16.0 + 21.0)) - 0.5) + 0.006 * (vec3(ln3(q * 60.0), ln3(q * 60.0 + 9.0), ln3(q * 60.0 + 21.0)) - 0.5); }
// the rock of a plate, pitted, and how high it stands, m
vec3 lavaRock(vec3 q, float id, out float h) {
  float n = ln3(q * 38.0), n2 = ln3(q * 120.0), n3 = ln3(q * 9.0 + 4.0);
  h = 0.0016 * n + 0.0008 * n2;
  vec3 v = q * 85.0, vi = floor(v), vf = fract(v) - 0.5;
  float pit = smoothstep(0.36, 0.12, length(vf - 0.25 * (lh3(vi) - 0.5))) * step(0.80, lh(vi + 7.0));
  h -= 0.0011 * pit;
  vec3 c = mix(vec3(0.020, 0.019, 0.020), vec3(0.075, 0.068, 0.066), n * 0.6 + 0.25 * id);
  c = mix(c, vec3(0.13, 0.085, 0.06), 0.5 * smoothstep(0.55, 0.8, n3));
  c = mix(c, vec3(0.17, 0.165, 0.16), 0.35 * smoothstep(0.62, 0.85, n2) * n);
  return c * (1.0 - 0.6 * pit);
}
// a crack's light, \`e\` from its middle and \`w\` wide; never thinner than a pixel (\`px\`), only fainter, or it shimmers;
// the hotter it runs, the wider it opens
vec3 lavaMolten(float e, float w, float px) {
  w *= 0.5 + 0.5 * lavaHeat;
  float wide = max(w, px);
  float k = smoothstep(wide, 0.0, e), core = smoothstep(wide * 0.45, 0.0, e);
  return (vec3(1.5, 0.13, 0.006) * k + vec3(3.4, 1.15, 0.10) * core) * pow(w / wide, 0.8);
}
vec3 lavaQuilt(vec2 uv, out float h) {
  float a = min(abs(fract(uv.x) - 0.5), abs(fract(uv.y) - 0.5));
  h = 0.0022 * smoothstep(0.0, 0.25, a);
  return vec3(0.034, 0.035, 0.040) * (0.6 + 0.6 * smoothstep(0.0, 0.12, a));
}
`

/** What a corner is made of, for the one material: an edge that glows below a height goes after the point, m. */
const KIND = { plain: 0, block: 1, crust: 2, hot: 3, quilt: 4, slab: 5 } as const

const PAINT = /* glsl */ `
float partH = 0.0; vec3 partGlow = vec3(0.0);
{
  vec3 q = vPlace, c = diffuseColor.rgb; float kind = vFinish.z, px = length(fwidth(q)), h0;
  if (kind > 3.5 && kind < 4.5) c = lavaQuilt(vec2(q.x + q.y + q.z, q.x - q.y + q.z) * 34.0, partH);
  else if (kind > 2.5 && kind < 3.5) { c = vec3(0.0); partGlow = mix(vec3(1.1, 0.09, 0.004), vec3(3.6, 1.1, 0.10), smoothstep(0.3, 0.75, ln3(q * 45.0))); }
  else if (kind > 1.5 && kind < 2.5) {
    vec2 p = lavaPlate(lavaWarp(q) * 17.0);
    c = lavaRock(q, p.y, h0) * (smoothstep(0.0, 0.07, p.x) * 0.8 + 0.2);
    partH = h0 + 0.0055 * smoothstep(0.0, 0.16, p.x);
    float vary = 0.35 + 0.65 * smoothstep(0.35, 0.65, ln3(q * 7.0 + 2.0));
    partGlow = lavaMolten(p.x, 0.066 * vary, px * 17.0) * vary;
  } else if (kind > 0.5) {
    vec2 p = lavaPlate(lavaWarp(q) * 13.0);
    c = lavaRock(q, p.y, h0);
    float on = smoothstep(0.52, 0.62, ln3(q * 9.0));
    partH = h0 + 0.002 * smoothstep(0.0, 0.1, p.x) * on;
    partGlow = lavaMolten(p.x, 0.045 * on + 1e-4, px * 13.0) * on;
    if (kind > 4.5) partGlow += vec3(2.2, 0.36, 0.02) * smoothstep(5.0 - kind, 4.988 - kind, q.y + 0.012 * (ln3(q * 40.0) - 0.5));
  }
  diffuseColor.rgb = c;
}
`
const LEANED = /* glsl */ `
// the normal leaned by a height, going by how the picture changes from pixel to pixel
vec3 lavaLeaned(vec3 n, vec3 view, float h) {
  vec3 sx = dFdx(view), sy = dFdy(view);
  float l = length(sx) + length(sy) + 1e-9;
  sx /= l; sy /= l;
  vec3 a = cross(sy, n), b = cross(n, sx);
  float d = dot(sx, a);
  vec3 r = abs(d) * n - sign(d) * (dFdx(h) / l * a + dFdy(h) / l * b);
  return dot(r, r) > 1e-9 ? normalize(r) : n;
}
`

/** A material's own glow, which the ride turns up and down (`Glow`). */
export function glowing(m: THREE.Material): { value: number } {
  const heat = { value: 1 }
  m.userData.lavaHeat = heat
  return heat
}
/** Every glow in a dressed rider, turned together. */
export class Glow {
  private readonly all: { value: number }[] = []

  constructor(root: THREE.Object3D) {
    root.traverse((o) => {
      const of = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined
      for (const m of Array.isArray(of) ? of : of ? [of] : []) {
        const heat = m.userData.lavaHeat as { value: number } | undefined
        if (heat) this.all.push(heat)
      }
    })
  }

  set(value: number): void {
    for (const h of this.all) h.value = value
  }
}

function crustMaterial(): THREE.Material {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide })
  const heat = glowing(m)
  m.onBeforeCompile = (s) => {
    // the highlight is worked out from the camera, which the map gives as one bare matrix
    trueEye(s)
    s.uniforms.lavaHeat = heat
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 finish;\nattribute vec3 place;\nvarying vec3 vFinish;\nvarying vec3 vPlace;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinish = finish;\nvPlace = place;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vFinish;\nvarying vec3 vPlace;\n${CRUST_GLSL}${LEANED}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${PAINT}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vFinish.x;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vFinish.y;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = lavaLeaned(normal, -vViewPosition, partH * (1.0 - smoothstep(0.004, 0.012, length(fwidth(vPlace)))));')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular *= mix(0.35, 1.0, metalnessFactor);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += partGlow * lavaHeat;')
  }
  m.customProgramCacheKey = () => 'crankhog-lavawalker'
  return m
}

const of = (kind: number, colour: string, rough: number, metal = 0, shift = 0): Stuff => ({ colour, rough, metal, glow: kind, paint: 'lavawalker', shift, make: crustMaterial })
export const plain = (colour: string, rough = 0.8, metal = 0): Stuff => of(KIND.plain, colour, rough, metal)
export const crust = (shift: number): Stuff => of(KIND.crust, '#ffffff', 0.82, 0, shift)
export const block = (shift: number): Stuff => of(KIND.block, '#ffffff', 0.8, 0, shift)
/** A block whose underside is still molten, below `edge` m from its middle. */
export const slab = (shift: number, edge: number): Stuff => of(KIND.slab + edge, '#ffffff', 0.8, 0, shift)
export const HOT = of(KIND.hot, '#ffffff', 0.6)
export const QUILT = of(KIND.quilt, '#ffffff', 0.86)

/** A broken block of basalt: a ball cut by a dozen planes, the same for the same `seed`. */
export function rock(sx: number, sy: number, sz: number, seed: number, cuts = 13): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, 5)
  const at = g.getAttribute('position')
  const r = (k: number) => {
    const x = Math.sin(seed * 91.7 + k * 47.3) * 43758.5
    return x - Math.floor(x)
  }
  const planes = Array.from({ length: cuts }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / cuts
    const [a, q] = [i * 2.399 + r(i) * 1.1, Math.sqrt(1 - y * y)]
    return new THREE.Vector4(q * Math.cos(a), y, q * Math.sin(a), 0.66 + 0.26 * r(i + 50))
  })
  const v = new THREE.Vector3()
  for (let i = 0; i < at.count; i++) {
    v.fromBufferAttribute(at, i).normalize()
    let m = 1.05
    for (const p of planes) {
      const d = v.x * p.x + v.y * p.y + v.z * p.z
      if (d > 0.05) m = Math.min(m, p.w / d)
    }
    v.multiplyScalar(m)
    at.setXYZ(i, v.x * sx, v.y * sy, v.z * sz)
  }
  g.deleteAttribute('uv')
  g.computeVertexNormals()
  return g
}
