import { EVEREST } from '@core/nature/everest'
import { noise, smooth } from '@core/nature/noise'
import * as THREE from 'three'
import { COUNTRY_PLACE, countryMaterial, type CountryUniforms } from '../country-shaders'
import { unzipped } from '../land-client'
import farUrl from '../everest-far.land?url'

// The Himalayas all round, 300 km across, as far as anyone sees from the top:
// Makalu, Cho Oyu, Kangchenjunga. Real heights, 500 m to a cell
// (scripts/nature/everest.py), lowered by how the Earth curves away.

const BOX_M = 300_000
const N = 600
const STEP_M = 8
const EARTH_M = 6_378_137
/** How much of the far off curve the air bends back. */
const BEND = 0.87

export function unpackFar(bytes: Uint8Array): Float32Array {
  const q = new Int32Array(N * N)
  const out = new Float32Array(N * N)
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const k = y * N + x
      const v = bytes[k]! | (bytes[N * N + k]! << 8)
      const left = x > 0 ? q[k - 1]! : 0
      const up = y > 0 ? q[k - N]! : 0
      q[k] = ((v >>> 1) ^ -(v & 1)) + left + up - (x > 0 && y > 0 ? q[k - N - 1]! : 0)
      out[k] = q[k]! * STEP_M
    }
  }
  return out
}

/** Half a kilometre to a cell rounds every summit off: the sharp of them, put back where the land's high enough to have it. */
function ridges(x: number, y: number, z: number): number {
  const high = smooth(4_300, 5_900, z)
  if (high <= 0) return 0
  const fold = (s: number, k: number) => 1 - Math.abs(noise(x / s + k, y / s - k) - 0.5) * 4
  return high * (fold(4_100, 3) * 210 + fold(1_900, 11) * 190 + fold(1_050, 29) * 90)
}

function shapeOf(h: Float32Array): THREE.BufferGeometry {
  const cell = BOX_M / N
  const position = new Float32Array(N * N * 3)
  const normal = new Int8Array(N * N * 4)
  // the country itself has this much of it
  const inside = EVEREST.boxM / 2
  const at = (i: number) => (i + 0.5) * cell - BOX_M / 2
  for (let b = 0; b < N; b++) {
    for (let a = 0; a < N; a++) {
      const k = b * N + a
      const [x, y] = [at(a), at(b)]
      const peaks = h[k]! + ridges(x, y, h[k]!)
      const drop = ((x * x + y * y) / (2 * EARTH_M)) * BEND
      position.set([x, peaks - drop - (Math.max(Math.abs(x), Math.abs(y)) < inside ? 60 : 0), -y], k * 3)
      const gx = (h[b * N + Math.min(N - 1, a + 1)]! - h[b * N + Math.max(0, a - 1)]!) / (2 * cell)
      const gy = (h[Math.min(N - 1, b + 1) * N + a]! - h[Math.max(0, b - 1) * N + a]!) / (2 * cell)
      const l = 127 / Math.hypot(gx, gy, 1)
      normal.set([-gx * l, l, gy * l, 0], k * 4)
    }
  }
  const idx: number[] = []
  const quad = (a: number, b: number, s: number) => {
    const k = b * N + a
    idx.push(k, k + s, k + s * N, k + s, k + s * N + s, k + s * N)
  }
  // every cell near by, every other one past 90 km, with the join under the nearer ones' edge
  const fine = Math.floor((BOX_M / 2 - 90_000) / cell / 2) * 2
  for (let b = 0; b < N - 2; b += 2) {
    for (let a = 0; a < N - 2; a += 2) {
      const near = a >= fine && b >= fine && a < N - fine && b < N - fine
      if (!near) {
        quad(a, b, 2)
        continue
      }
      for (const [i, j] of [[a, b], [a + 1, b], [a, b + 1], [a + 1, b + 1]] as const) {
        if (Math.max(Math.abs(at(i)), Math.abs(at(i + 1)), Math.abs(at(j)), Math.abs(at(j + 1))) < inside - cell) continue
        quad(i, j, 1)
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(position, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 4, true))
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1))
  return g
}

const farMaterial = (u: CountryUniforms): THREE.MeshLambertMaterial =>
  countryMaterial(u, {
    name: 'everest-far',
    vertexHead: 'varying vec3 vFace;',
    vertex: 'vFace=normal;',
    head: `varying vec3 vFace;uniform sampler2D plain;uniform vec3 deep;uniform float sunBack,bare;${COUNTRY_PLACE}`,
    facing: /* glsl */ `
      vec3 at=placeOf(vWorld);vec2 P=at.xy;float H=at.z+dot(P,P)*${(BEND / (2 * EARTH_M)).toExponential(6)};
      float r1=texture2D(plain,P/vec2(61000.)).b,r2=texture2D(plain,P/vec2(24000.)+.3).b,r3=texture2D(plain,P/7100.).a;
      vec3 N=normalize(vFace);
      // ridges too fine for the grid: sharp along the top, the noise folded back on itself
      vec2 e=vec2(190.,0.);
      #define RIDGE(p) (abs(texture2D(plain,(p)/38000.+.3).b-.5)*1.7+abs(texture2D(plain,(p)/17000.).a-.5)*.8+abs(texture2D(plain,(p)/7900.+.6).b-.5)*.3)
      float h0=RIDGE(P);vec2 g=(vec2(RIDGE(P+e),RIDGE(P+e.yx))-h0)*12.;
      N=normalize(N+vec3(g.x,0.,-g.y)*smoothstep(3000.,5200.,H));
      float slope=1.-N.y;
      float line=mix(4700.,5500.,smoothstep(0.,70000.,P.y));
      float snow=smoothstep(line-250.,line+350.,H+(r2-.5)*420.+(r3-.5)*200.);
      // rock comes through on what's steep, and along the edges the wind keeps clear, in streaks down the fall of it: never in blots
      float down=texture2D(plain,vec2(dot(P,normalize(vec2(-N.z,-N.x)+1e-4))/2600.,H/21000.)).b;
      float own=1.-normalize(vFace).y;
      snow*=1.-smoothstep(.12,.27,own*.85+(slope-own)*.34+(down-.5)*.16-smoothstep(5800.,7200.,H)*.03)*.88;
      vec3 low=mix(vec3(.085,.085,.062),vec3(.29,.235,.17),smoothstep(2800.,4600.,H+P.y*.05));
      vec3 c=mix(low*(.6+.8*r1),vec3(.13,.118,.112)*(.45+1.1*r3),smoothstep(.06,.22,slope)*smoothstep(3800.,5200.,H));
      c=mix(c,vec3(.86,.89,.93),snow);
      diffuseColor.rgb=mix(c,vec3(.3),bare);normal=N;`,
    light: 'reflectedLight.directDiffuse*=sunBack*mix(deep,vec3(1.),smoothstep(5400.,7800.,H));',
  })

export class FarRanges {
  readonly group = new THREE.Group()
  private readonly material: THREE.MeshLambertMaterial
  private closed = false

  constructor(u: CountryUniforms) {
    this.material = farMaterial(u)
    void this.load()
  }

  /** Without them there's the country itself and the haze: nothing to stop a climb for. */
  private async load(): Promise<void> {
    try {
      const h = unpackFar(await unzipped(farUrl))
      if (this.closed) return
      const m = new THREE.Mesh(shapeOf(h), this.material)
      m.frustumCulled = false
      m.matrixAutoUpdate = false
      this.group.add(m)
    } catch {
      /* the haze stands in for it */
    }
  }

  dispose(): void {
    this.closed = true
    for (const m of this.group.children) if (m instanceof THREE.Mesh) (m as THREE.Mesh).geometry.dispose()
    this.material.dispose()
  }
}
