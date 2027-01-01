import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { lavaRocketBurn, type BikeLook } from '@core/wardrobe'
import { block, crust, CRUST_GLSL, Glow, glowing, HOT, plain } from '../lavawalker/crust'
import { add, fused, tube, type P3 } from '../mountaineer/stuff'
import type { Built, Kx } from './frame'
import { EYE } from './pets/surface'
import { hash, onBike, Particles, v, world } from './kit'

// The lava rocket over the back wheel, for 100 km on Cindermaw Island: cooled lava outside, live lava behind glass in
// the middle, and an exhaust that follows the legs. It's in six draws however hard it burns, and it lights nothing: a
// real light would be worked out again on every tree. It's only for looks.

const BRASS = plain('#b98a3c', 0.32, 0.85)
const METAL = plain('#3c3a3c', 0.42, 0.8)
const DARK = plain('#1a191a', 0.6, 0.3)
/** Its nose up a touch, rad; and how far behind its middle the nozzle opens, m. */
const TILT = -0.1
const NOZZLE = -0.262
const TAU = Math.PI * 2

/** A shape turned about the z axis, from (z, radius) pairs. */
const turned = (p: readonly (readonly [number, number])[], n = 40) => new THREE.LatheGeometry(p.map(([z, r]) => new THREE.Vector2(r, z)), n).rotateX(Math.PI / 2)

/** A turned shape cut by a couple of dozen flats, so it reads as broken stone. */
function chipped(g: THREE.BufferGeometry, seed: number): THREE.BufferGeometry {
  const at = g.getAttribute('position')
  const cuts = Array.from({ length: 26 }, (_, i) => {
    const a = hash(i, seed) * TAU
    return { x: Math.cos(a), y: Math.sin(a), lean: (hash(i, seed + 1) * 2 - 1) * 1.65, r: 0.9 + 0.08 * hash(i, seed + 2), z: (hash(i, seed + 3) - 0.5) * 0.24 }
  })
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)]
    const q = Math.hypot(x, y)
    if (q < 1e-4) continue
    let m = 1
    for (const c of cuts) {
      const d = (x * c.x + y * c.y) / q + (z - c.z) * c.lean
      if (d > 0.4) m = Math.min(m, c.r / d)
    }
    m = 1 + (m - 1) * 0.8
    at.setXYZ(i, x * m, y * m, z)
  }
  g.computeVertexNormals()
  return g
}

/** The lava in the chamber, turning over slowly. */
function moltenMaterial(clock: { value: number }): THREE.ShaderMaterial {
  const m = new THREE.ShaderMaterial({
    vertexShader: 'varying vec3 q; void main() { q = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `varying vec3 q; uniform float t; ${CRUST_GLSL}
void main() {
  vec3 w = q; w.z += t * 0.05;
  float k = 1.0 - smoothstep(0.0, 0.24, lavaPlate(w * 24.0 + 0.4 * ln3(q * 40.0)).x), n = ln3(w * 16.0);
  vec3 c = mix(vec3(0.45, 0.022, 0.002), vec3(1.9, 0.36, 0.022), clamp(k * k * 0.9 + 0.5 * n - 0.2, 0.0, 1.0));
  gl_FragColor = vec4(c * 1.2 * lavaHeat / (lavaHeat + 0.15), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  })
  m.uniforms = { t: clock, lavaHeat: glowing(m) }
  return m
}

/** The rocket itself, its middle at the origin and its nose along +z. */
function pod(clock: { value: number }): THREE.Group {
  const p = new THREE.Group()
  add(p, chipped(turned([[0.247, 0.0001], [0.24, 0.014], [0.215, 0.034], [0.18, 0.052], [0.14, 0.064], [0.105, 0.068], [0.09, 0.064], [0.09, 0]], 48), 7), crust(5))
  add(p, chipped(turned([[-0.2, 0.034], [-0.185, 0.046], [-0.165, 0.062], [-0.13, 0.069], [-0.1, 0.069], [-0.085, 0.064], [-0.085, 0]], 48), 11), crust(9))
  // brass collars and their bolts
  for (const z of [0.088, -0.082]) {
    add(p, turned([[z - 0.012, 0.05], [z - 0.012, 0.07], [z - 0.008, 0.074], [z + 0.008, 0.074], [z + 0.012, 0.07], [z + 0.012, 0.05]]), BRASS)
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU
      add(p, new THREE.SphereGeometry(0.0048, 8, 6), METAL, [Math.cos(a) * 0.0745, Math.sin(a) * 0.0745, z])
    }
  }
  // the cage over the glass
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.314
    const [c, s] = [Math.cos(a), Math.sin(a)]
    add(p, tube([[c * 0.068, s * 0.068, 0.082], [c * 0.074, s * 0.074, 0.04], [c * 0.074, s * 0.074, -0.034], [c * 0.068, s * 0.068, -0.076]], 0.0048, 12, 8), DARK)
  }
  // the nozzle: a bell with a brass lip, molten inside
  add(p, turned([[-0.195, 0.033], [-0.21, 0.032], [-0.23, 0.042], [-0.255, 0.058], [-0.275, 0.066]]), METAL)
  add(p, new THREE.TorusGeometry(0.036, 0.0032, 8, 36), DARK, [0, 0, -0.216])
  add(p, new THREE.TorusGeometry(0.049, 0.0032, 8, 36), DARK, [0, 0, -0.236])
  add(p, new THREE.TorusGeometry(0.0655, 0.0045, 10, 44), BRASS, [0, 0, -0.275])
  add(p, turned([[-0.273, 0.0615], [-0.252, 0.053], [-0.228, 0.037], [-0.212, 0.02], [-0.21, 0]]), HOT)
  // three fins, shards of basalt
  for (const a of [Math.PI / 2, Math.PI / 2 + TAU / 3, Math.PI / 2 - TAU / 3]) {
    const s = new THREE.Shape()
    s.moveTo(0.055, -0.075)
    for (const [x, y] of [[0.128, -0.2], [0.137, -0.262], [0.112, -0.252], [0.05, -0.19]] as const) s.lineTo(x, y)
    s.closePath()
    const fin = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelSize: 0.0045, bevelThickness: 0.0045, bevelSegments: 2 }).translate(0, 0, -0.004)
    // the shape's x is out from the body and its y along it
    fin.applyMatrix4(new THREE.Matrix4().makeBasis(v(Math.cos(a), Math.sin(a), 0), v(0, 0, 1), v(Math.sin(a), -Math.cos(a), 0)))
    fin.deleteAttribute('uv')
    add(p, fin, block(3 + a))
  }
  // a gauge on the left, and the fuel line
  add(p, new THREE.CylinderGeometry(0.019, 0.019, 0.012, 24), BRASS, [0.072, 0.03, -0.082], [0, 0, -Math.PI / 2 + 0.4])
  add(p, tube([[0.045, -0.055, 0.09], [0.075, -0.075, 0.03], [0.078, -0.07, -0.05], [0.05, -0.05, -0.11]], 0.0062, 24, 8), DARK)
  const g = new THREE.Group()
  g.add(
    fused(p),
    new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.17, 40, 1, true).rotateX(Math.PI / 2), moltenMaterial(clock)),
    new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.168, 40, 1, true).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ffd9b0', roughness: 0.06, transparent: true, opacity: 0.15, depthWrite: false })),
  )
  return g
}

/** The flame's three shells, one inside the other, in one draw: each is unit length, and the shader gives them their size. */
function flame(clock: { value: number }, burn: { value: number }): THREE.Mesh {
  const SHELLS = [[1, 1, 0.62], [0.66, 0.8, 0.6], [0.34, 0.5, 0.75]] as const
  const N = 40
  const AROUND = 28
  const [along, shell, index]: [number[], number[], number[]] = [[], [], []]
  SHELLS.forEach((s, k) => {
    for (let i = 0; i <= N; i++)
      for (let j = 0; j <= AROUND; j++) {
        const a = (j / AROUND) * TAU
        along.push(Math.cos(a), Math.sin(a), i / N)
        shell.push(...s)
        if (i === N || j === AROUND) continue
        const at = (k * (N + 1) + i) * (AROUND + 1) + j
        index.push(at, at + 1, at + AROUND + 1, at + 1, at + AROUND + 2, at + AROUND + 1)
      }
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(along, 3))
  g.setAttribute('shell', new THREE.Float32BufferAttribute(shell, 3))
  g.setIndex(index)
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    // partly in front of what's behind it, not only added to it: a bright sky would turn it white
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { t: clock, burn, lavaHeat: { value: 1 } },
    vertexShader: /* glsl */ `attribute vec3 shell; varying vec3 q; varying float u, f, bright; uniform float t, burn; ${CRUST_GLSL}${EYE}
// how wide it is \`u\` of the way along: a bulge just out of the nozzle, then drawn out to a point
float wide(float u) { return 0.052 * (1.0 + 0.22 * burn * sin(min(1.0, u * 2.6) * 3.1416)) * pow(max(0.0, 1.0 - u), 0.7) + 0.0004; }
void main() {
  u = position.z; bright = shell.z;
  float len = (0.1 + 0.95 * burn) * shell.y;
  vec3 p = vec3(position.xy * wide(u) * shell.x, -u * len);
  q = p;
  p.xy *= 1.0 + 0.5 * u * (ln3(vec3(p.xy * 20.0, p.z * 9.0 + t * 9.0)) - 0.5);
  p.xy += 0.05 * u * u * (vec2(ln3(vec3(1.0, 2.0, p.z * 6.0 + t * 7.0)), ln3(vec3(5.0, 2.0, p.z * 6.0 + t * 7.0))) - 0.5);
  vec4 at = modelViewMatrix * vec4(p, 1.0);
  // how squarely it's seen, from where the camera really is (surface.ts): its edges are soft
  f = abs(dot(normalize(petEye() - at.xyz), normalize(mat3(modelViewMatrix) * vec3(position.xy, 0.0))));
  gl_Position = projectionMatrix * at;
}`,
    fragmentShader: /* glsl */ `varying vec3 q; varying float u, f, bright; uniform float t; ${CRUST_GLSL}
void main() {
  vec2 round = normalize(q.xy + 1e-5);
  vec3 w = vec3(round * 1.6, q.z * 7.0 + t * 8.0);
  float n = ln3(w) * 0.6 + ln3(w * 2.3) * 0.4, st = ln3(vec3(round * 3.4, q.z * 3.0 + t * 8.0));
  vec3 c = mix(vec3(1.15, 0.36, 0.035), vec3(0.72, 0.06, 0.005), smoothstep(0.0, 0.7, u + 0.7 * (st - 0.5)));
  float a = smoothstep(1.0, 0.4, u + 1.05 * (n - 0.35)) * bright * pow(clamp(f, 0.0, 1.0), 1.3) * (0.45 + smoothstep(0.3, 0.7, st));
  gl_FragColor = vec4(c * a, min(1.0, a * 1.8));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  })
  const mesh = new THREE.Mesh(g, m)
  // its corners are unit sized until the shader has them
  mesh.frustumCulled = false
  return mesh
}

/** Where the rocket's middle goes on the shop's stranger bikes, m from the back wheel's middle or the road (y). */
const SPOTS: Readonly<Partial<Record<BikeLook['frame'], P3>>> = {
  // strapped on over the rump
  horse: [0, 1.33, -0.6],
  warhog: [0, 1.36, -0.72],
  // bolted on behind the car's floor, clear of the driver's legs
  chariot: [0, 0.5, -0.67],
  // strapped on over the bedroll
  snowmobile: [0, 0.79, -1.06],
  // low on the back of the cab, and cold there
  rickshaw: [0, 0.62, -1.42],
}

/** Where the rocket goes on this bike, and the hub its struts come up from (none on a bike with nothing to bolt to). */
function mount(k: Kx): { at: THREE.Vector3; hub: THREE.Vector3 | null } {
  const spot = SPOTS[k.bikeFrame]
  if (spot) return { at: v(...spot), hub: null }
  const r = k.wheelSpots.reduce((a, b) => (b.at.z < a.at.z ? b : a), k.wheelSpots[0] ?? { at: k.rear, r: 0.336 }).r
  return { at: v(0, k.rear.y + r + 0.133, k.rear.z - 0.09), hub: k.rear }
}

/** The struts down to the hub on either side of the wheel, and the cradle they hold the rocket in. */
function struts(at: THREE.Vector3, hub: THREE.Vector3): THREE.Group {
  const m = new THREE.Group()
  const lean = new THREE.Euler(TILT, 0, 0)
  const on = (x: number, y: number, z: number): P3 => v(x, y, z).applyEuler(lean).add(at).toArray()
  // part of the way up from the hub to the rocket
  const up = (q: number, x: number, z: number): P3 => [x, hub.y + (at.y - hub.y) * q, hub.z + z]
  for (const s of [-1, 1]) {
    const foot: P3 = [s * 0.071, hub.y + 0.009, hub.z]
    add(m, tube([foot, up(0.35, s * 0.07, -0.04), up(0.69, s * 0.066, -0.09), on(s * 0.058, -0.045, -0.082)], 0.0058, 24, 8), DARK)
    add(m, tube([foot, up(0.39, s * 0.068, 0), up(0.73, s * 0.062, 0.01), on(s * 0.056, -0.047, 0.088)], 0.0058, 24, 8), DARK)
    add(m, new THREE.CylinderGeometry(0.013, 0.013, 0.012, 16), BRASS, [s * 0.072, hub.y + 0.009, hub.z], [0, 0, Math.PI / 2])
  }
  for (const z of [0.088, -0.082]) add(m, new RoundedBoxGeometry(0.1, 0.012, 0.03, 2, 0.004), DARK, on(0, -0.068, z))
  return fused(m)
}

/** Drops of lava thrown back, splashes of it cooling on the road, and the smoke. */
const DROPS = 80
const SPLASHES = 46
const SMOKE = 26
/** Lava as it cools, `q` from 0 out of the nozzle to 1 on the road. */
const cooling = (q: number): string => (q < 0.25 ? '#ffb04a' : q < 0.5 ? '#ff7a14' : q < 0.75 ? '#e05208' : '#8a2c08')
/** How far back the splashes reach, m. */
const REACH = 5.5

export function lavaRocket(k: Kx): Built {
  const clock = { value: 0 }
  const burn = { value: 0.3 }
  const { at, hub } = mount(k)
  const rocket = pod(clock)
  const jet = flame(clock, burn)
  jet.position.z = NOZZLE
  rocket.add(jet)
  rocket.position.copy(at)
  rocket.rotation.x = TILT
  // laid over what's behind rather than added to it, which would turn them pink on a road in daylight
  const drops = new Particles(DROPS + SPLASHES, false)
  const smoke = new Particles(SMOKE, false)
  const glow = new Glow(rocket)
  const mouth = v()
  const p = v()
  const off = v()
  let rolled = 0
  return {
    objs: onBike(k, rocket, ...(hub ? [struts(at, hub)] : [])).concat(world(k, drops.obj, smoke.obj)),
    update(t, dt) {
      const ride = k.ride
      const out = !!ride.noFire
      const over = ride.preview ? Math.sin(t * 0.9) > -0.2 : (ride.overFtp ?? ride.effort >= 1)
      const to = lavaRocketBurn(ride.effort, over)
      // it answers the legs over about half a second; under Reduce Motion it's simply there
      burn.value = ride.still ? to : burn.value + (to - burn.value) * (1 - Math.exp(-dt / 0.45))
      const b = burn.value
      clock.value = t
      if (ride.moving || ride.preview) rolled += dt * (ride.preview ? 6 : ride.speedMps)
      glow.set(out ? 0 : 0.45 + 0.65 * b)
      jet.visible = drops.obj.visible = smoke.obj.visible = !out
      if (out) return
      k.toRider(rocket, mouth.set(0, 0, NOZZLE - 0.02))
      // how far off the road behind is at the nozzle, which what comes out of it starts from
      k.onRoad(off.set(mouth.x, 0, mouth.z)).sub(p.set(mouth.x, 0, mouth.z))
      // most of it only once it's really burning
      const hard = Math.max(0, (b - 0.3) / 0.7)
      for (let i = 0; i < DROPS; i++) {
        const age = (t * (1.5 + 0.5 * hash(i, 4)) + hash(i, 1)) % 1
        const s = age * 0.55
        const back = (0.9 + 2.6 * b) * (0.7 + 0.5 * hash(i, 5))
        const y = mouth.y + (0.05 + (hash(i, 6) - 0.35) * 0.9 * b) * s - 3.4 * s * s
        k.onRoad(p.set(mouth.x + (hash(i, 7) - 0.5) * 0.7 * s * (0.4 + b), 0, mouth.z - back * s)).sub(off)
        const lit = i < DROPS * (0.06 + 0.94 * hard) && y > 0.02
        drops.set(i, p.x, p.y + y, p.z, cooling(age * 0.9), lit ? 1 : 0, (0.014 + 0.024 * hash(i, 8) ** 2) * (1 - age * 0.6))
      }
      for (let i = 0; i < SPLASHES; i++) {
        // left on the road where it fell, cooling as the bike rides away from it
        const q = ((rolled + hash(i, 9) * REACH) % REACH) / REACH
        k.onRoad(p.set((hash(i, 10) - 0.5) * (0.2 + 0.3 * q), 0, mouth.z - 0.35 - q * REACH))
        drops.set(DROPS + i, p.x, p.y + 0.022, p.z, cooling(0.2 + q), ride.moving || ride.preview ? hard * (1 - q) ** 1.4 : 0, 0.024 + 0.032 * hash(i, 11) ** 2)
      }
      drops.done()
      for (let i = 0; i < SMOKE; i++) {
        const age = (t * 0.55 + hash(i, 12)) % 1
        k.onRoad(p.set(mouth.x + (hash(i, 13) - 0.5) * 0.2 * age, 0, mouth.z - 0.05 - (0.1 + 0.95 * b) * 0.7 - age * (0.35 + 1.5 * b))).sub(off)
        smoke.set(i, p.x, p.y + mouth.y + 0.02 + age * (0.3 + 0.12 * b), p.z, age < 0.25 ? '#8a807a' : '#77716d', Math.min(1, age * 6) * (1 - age) * (0.05 + 0.09 * b), 0.08 + age * (0.2 + 0.4 * b))
      }
      smoke.done()
    },
  }
}
