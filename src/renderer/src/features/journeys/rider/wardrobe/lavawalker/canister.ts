import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { LAVAWALKER as L } from '@core/wardrobe'
import { add, fused, strap, tube, vec, type P3 } from '../mountaineer/stuff'
import type { Surface } from '../mountaineer/surface'
import type { Worn } from '../mountaineer'
import { block, CRUST_GLSL, glowing, HOT, plain, rock } from './crust'
import { trueEye } from '../extras-3d/pets/surface'

const METAL = plain('#3b3c41', 0.4, 0.6)
const DARK = plain('#17181b', 0.5, 0.5)
const BRASS = plain(L.brass, 0.32, 0.7)
const STEEL = plain(L.steel, 0.3, 0.6)
const WEB = plain('#101114', 0.8)
/** The glass stands this far behind the slab it's strapped to, m. */
const BACK = -0.035

/** Live lava, hotter toward the top, its crust in slow plates. */
function moltenMaterial(): THREE.Material {
  const m = new THREE.MeshStandardMaterial({ color: '#000', roughness: 0.5 })
  const heat = glowing(m)
  m.onBeforeCompile = (s) => {
    trueEye(s)
    s.uniforms.lavaHeat = heat
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMolten;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMolten = position;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vMolten;\n${CRUST_GLSL}`)
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `#include <emissivemap_fragment>
{
  vec3 q = vMolten, w = q * vec3(1.0, 0.7, 1.0);
  w.y -= 0.02 * ln3(q * 18.0);
  float k = 1.0 - smoothstep(0.0, 0.20, lavaPlate(w * 26.0 + 0.03 * ln3(q * 40.0)).x), t = ln3(q * 14.0 + 3.0);
  vec3 em = mix(vec3(0.55, 0.035, 0.002), vec3(2.5, 0.62, 0.045), clamp(k * k + 0.22 * t - 0.14, 0.0, 1.0));
  em = mix(em, vec3(2.6, 0.9, 0.10), smoothstep(0.07, 0.125, q.y) * 0.5);
  totalEmissiveRadiance += em * (0.45 + 0.55 * lavaHeat);
}`,
      )
  }
  m.customProgramCacheKey = () => 'crankhog-lavawalker-molten'
  return m
}

/** The canister of live lava, with the rock hammer on one side and the sample tubes on the other. */
function buildCanister(): THREE.Group {
  const p = new THREE.Group()
  add(p, rock(0.15, 0.215, 0.04, 31, 17), block(31), [0, 0, 0.055])
  p.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.262, 32, 1).translate(0, 0, BACK), moltenMaterial()))
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.059, 0.059, 0.27, 32, 1, true).translate(0, 0, BACK),
    new THREE.MeshStandardMaterial({ color: '#ffd9b0', roughness: 0.08, transparent: true, opacity: 0.16, depthWrite: false }),
  )
  p.add(glass)
  for (const s of [-1, 1]) {
    const y = s * 0.15
    add(p, new THREE.CylinderGeometry(0.068, 0.072, 0.034, 32), METAL, [0, y, BACK])
    add(p, new THREE.TorusGeometry(0.0665, 0.0045, 8, 40), BRASS, [0, y - s * 0.02, BACK], [Math.PI / 2, 0, 0])
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      add(p, new THREE.CylinderGeometry(0.0052, 0.0052, 0.008, 6), BRASS, [Math.cos(a) * 0.054, y + s * 0.019, BACK + Math.sin(a) * 0.054])
    }
  }
  add(p, new THREE.CylinderGeometry(0.02, 0.026, 0.028, 20), DARK, [0, 0.18, BACK])
  add(p, new THREE.TorusGeometry(0.024, 0.0055, 8, 28), BRASS, [0, 0.2, BACK], [Math.PI / 2, 0, 0])
  // the cage
  for (const a of [-2.45, -1.57, -0.69]) {
    const [x, z] = [Math.cos(a) * 0.0665, BACK + Math.sin(a) * 0.0665]
    add(p, tube([[x, -0.14, z], [x * 1.08, -0.05, z - 0.004], [x * 1.08, 0.05, z - 0.004], [x, 0.14, z]], 0.0055, 16, 8), DARK)
  }
  // hoses up to the hood, with a ring of heat on each
  for (const s of [1, -1]) {
    add(p, tube([[s * 0.045, 0.165, -0.03], [s * 0.085, 0.215, -0.03], [s * 0.105, 0.265, 0.01], [s * 0.095, 0.3, 0.045]], 0.0105, 30, 10), DARK)
    add(p, new THREE.TorusGeometry(0.0125, 0.003, 6, 20), HOT, [s * 0.087, 0.218, -0.029], [0.9, s * 0.5, 0])
  }
  // the rock hammer
  const h = new THREE.Group()
  h.position.set(-0.118, -0.005, -0.012)
  h.rotation.z = 0.1
  p.add(h)
  add(h, new RoundedBoxGeometry(0.02, 0.23, 0.016, 2, 0.006), plain(L.wood, 0.55), [0, -0.03, 0])
  add(h, new RoundedBoxGeometry(0.026, 0.1, 0.021, 2, 0.008), DARK, [0, -0.115, 0])
  add(h, new RoundedBoxGeometry(0.044, 0.032, 0.026, 2, 0.006), STEEL, [0, 0.095, 0])
  add(h, new RoundedBoxGeometry(0.03, 0.026, 0.026, 2, 0.004), STEEL, [0.032, 0.095, 0])
  add(h, new THREE.ConeGeometry(0.0145, 0.095, 4), STEEL, [-0.064, 0.091, 0], [0, 0, Math.PI / 2 + 0.12])
  // the sample tubes
  for (let i = 0; i < 3; i++) {
    const at: P3 = [0.098 + 0.02 * i, -0.02 - 0.012 * i, -0.02 + 0.016 * i]
    add(p, new THREE.CylinderGeometry(0.0105, 0.0105, 0.12, 14), plain(['#5a2c14', '#3a3330', '#74421e'][i]!, 0.6), at)
    for (const y of [0.064, -0.064]) add(p, new THREE.CylinderGeometry(0.0125, 0.0125, 0.014, 14), BRASS, [at[0], at[1] + y, at[2]])
  }
  for (const y of [-0.055, 0.045]) {
    add(p, strap([vec(-0.15, y, 0.03), vec(-0.14, y, -0.03), vec(-0.105, y, -0.036), vec(-0.085, y, -0.01)], () => vec(-0.6, 0, -1).normalize(), 0.016, 0.003, false, 12), WEB)
  }
  add(p, strap([vec(0.07, -0.02, -0.02), vec(0.1, -0.02, -0.036), vec(0.135, -0.02, -0.022), vec(0.16, -0.02, 0.02), vec(0.15, -0.02, 0.05)], (q) => vec(q.x * 0.6, 0, -0.06).normalize(), 0.016, 0.003, false, 14), WEB)
  return fused(p)
}

/** The canister on the back and its straps over the shoulders, for `body` standing in its rest pose, its chest bone `chest` m up. */
export function wearCanister(body: Surface, chest: number): Worn[] {
  // heights on the male body, moved to this one's
  const k = chest / CHEST_AT
  const h = (y: number) => y * k
  const can = buildCanister()
  can.position.set(0, h(1.275), body.reach(0, h(1.32), -1) - 0.085)
  const g = new THREE.Group()
  for (const s of [1, -1]) {
    const on = (x: number, y: number, way: 1 | -1, off: number, at = x) => vec(s * x, h(y), body.reach(at, h(y), way) + off)
    add(
      g,
      strap(
        [on(0.085, 1.36, -1, -0.014), on(0.095, 1.45, -1, -0.018), vec(s * 0.105, h(1.515), -0.035), on(0.112, 1.46, 1, 0.02), on(0.125, 1.35, 1, 0.026, 0.12), on(0.14, 1.25, 1, 0.02, 0.13), vec(s * (body.wide(h(1.17)) + 0.014), h(1.17), 0.03)],
        (p, t) => (t < 0.5 ? vec(0, p.y - h(1.33), (p.z + 0.03) * 1.5) : vec((p.x - s * 0.05) * 0.9, 0, p.z + 0.02)).normalize(),
        0.036,
        0.007,
        false,
        36,
      ),
      plain(L.strap, 0.8),
    )
    add(g, new RoundedBoxGeometry(0.044, 0.022, 0.012, 2, 0.004), BRASS, on(0.121, 1.375, 1, 0.036, 0.12).toArray() as unknown as P3)
  }
  return [
    { bone: 'spine_03', made: can },
    { bone: 'spine_03', made: fused(g) },
  ]
}
/** The chest bone's height on the male body, m. */
const CHEST_AT = 1.3109
