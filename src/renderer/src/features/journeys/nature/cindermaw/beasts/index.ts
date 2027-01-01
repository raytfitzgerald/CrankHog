import * as THREE from 'three'
import { FLOCK, poseOf, type BeastKind, type Herd, type Pose } from '@core/nature/cindermaw-herds'
import { PLACES } from '@core/nature/cindermaw-places'
import { countryMaterial } from '../../country-shaders'
import type { ExtrasFrame, KitContext } from '../../kits'
import type { AllUniforms } from '../light'
import { MOTION } from './motion'
import { stockIsland } from './stock'

// The island's animals along the road: only the herds near enough to be seen
// are drawn, each kind in one draw, where poseOf has each of them this moment.

interface Look {
  /** How far off they're still drawn, m. */
  reach: number
  /** Their size beside the sculpture's, and how much that differs. */
  size: number
  spread: number
  /** The most drawn at once. */
  most: number
  /** How wet or glossy they are. */
  shine: number
  /** How much light comes through or up into its shaded side. */
  glow: number
}

const LOOKS: Readonly<Record<BeastKind, Look>> = {
  crab: { reach: 95, size: 1.15, spread: 0.35, most: 34, shine: 0.35, glow: 0.03 },
  turtle: { reach: 260, size: 1.55, spread: 0.2, most: 6, shine: 0.22, glow: 0.04 },
  iguana: { reach: 170, size: 1.05, spread: 0.35, most: 11, shine: 0.1, glow: 0.05 },
  boar: { reach: 230, size: 1.25, spread: 0.1, most: 2, shine: 0.04, glow: 0.07 },
  piglet: { reach: 230, size: 1.25, spread: 0.15, most: 6, shine: 0.04, glow: 0.05 },
  macaw: { reach: 300, size: 1.55, spread: 0.1, most: 8, shine: 0.08, glow: 0.16 },
  frigate: { reach: 900, size: 1.5, spread: 0.1, most: 8, shine: 0.1, glow: 0.03 },
  dolphin: { reach: 700, size: 2.2, spread: 0.15, most: 6, shine: 0.8, glow: 0.04 },
}

const material = (u: AllUniforms, kind: BeastKind) =>
  countryMaterial(
    u,
    {
      name: `island-${kind}`,
      vertexHead: 'attribute vec4 how;varying vec3 vMade;',
      // three asks for the normal first, so both are bent there
      vertexNormal: `vec3 p=position,n=objectNormal;{float ph=how.x,go=how.y,lean=how.z;${MOTION[kind]}}objectNormal=n;vMade=position;`,
      vertex: 'transformed=p;',
      vertexEnd: 'vWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;',
      head: 'varying vec3 vMade;uniform vec3 sunLight;',
      colour: 'diffuseColor.rgb*=.82+.36*ns(vMade.zy*31.+vMade.x*17.);',
      light: `{vec3 vv=normalize(eye-vWorld),nn=inverseTransformDirection(normal,viewMatrix),hh=normalize(vv+toSun);
        float wet=pow(max(dot(nn,hh),0.),42.)+.12*pow(1.-max(dot(nn,vv),0.),4.);
        reflectedLight.directDiffuse+=sunLight*wet*${LOOKS[kind].shine.toFixed(2)}*.22;
        // light through a wing, and off the ground under a dark coat
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*sunLight*${LOOKS[kind].glow.toFixed(2)};}`,
      uniforms: { sunLight: u.sunLight },
    },
    { vertexColors: true, side: THREE.DoubleSide },
  )

interface Drawn {
  mesh: THREE.InstancedMesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>
  how: THREE.InstancedBufferAttribute
}

export class IslandBeasts {
  readonly group = new THREE.Group()
  private readonly drawn = new Map<BeastKind, Drawn>()
  private readonly stop: () => void
  private readonly pose: Pose = { x: 0, y: 0, up: 0, dir: 0, pitch: 0, roll: 0, phase: 0, going: 0 }
  private readonly at = new THREE.Matrix4()
  private readonly turn = new THREE.Quaternion()
  private readonly euler = new THREE.Euler(0, 0, 0, 'YXZ')
  private readonly spot = new THREE.Vector3()
  private readonly scale = new THREE.Vector3()

  constructor(
    private readonly u: AllUniforms,
    private readonly groundAt: KitContext['groundAt'],
  ) {
    this.stop = stockIsland((kind, shape) => this.add(kind, shape))
  }

  private add(kind: BeastKind, shape: THREE.BufferGeometry): void {
    const { most } = LOOKS[kind]
    const how = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage)
    shape.setAttribute('how', how)
    const mesh = new THREE.InstancedMesh(shape, material(this.u, kind), most)
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    mesh.frustumCulled = false
    mesh.visible = false
    mesh.castShadow = mesh.receiveShadow = kind !== 'dolphin' && kind !== 'frigate'
    this.group.add(mesh)
    this.drawn.set(kind, { mesh, how })
  }

  update({ x, y, seconds, amount }: ExtrasFrame): void {
    for (const [kind, { mesh, how }] of this.drawn) {
      const { reach, most } = LOOKS[kind]
      let n = 0
      for (const herd of PLACES.herds) {
        if (herd.kind !== kind || n === most) continue
        const [hx, hy] = herd.homes[0]!
        if (Math.hypot(hx - x, hy - y) > reach) continue
        n = this.place(herd, mesh, how, n, seconds, amount)
      }
      mesh.count = n
      mesh.visible = n > 0
      if (!n) continue
      mesh.instanceMatrix.needsUpdate = true
      how.needsUpdate = true
    }
  }

  private place(herd: Herd, mesh: Drawn['mesh'], how: Drawn['how'], from: number, seconds: number, amount: number): number {
    const { kind, homes, z } = herd
    const { size, spread, most } = LOOKS[kind]
    const flock = FLOCK[kind]
    // fewer of a big herd on a device that can't keep up
    const all = flock ?? Math.ceil(homes.length * (homes.length > 8 && amount < 0.6 ? 0.6 : 1))
    const o = this.pose
    let n = from
    for (let i = 0; i < all && n < most; i++) {
      const home = homes[flock ? 0 : i]!
      poseOf(kind, home, i, seconds, o)
      let base = z
      let slope = 0
      let bank = 0
      if (base === null) {
        base = this.groundAt(o.x, o.y)
        if (base === null) continue
        // stood on the slope it's on
        const [s, c] = [Math.sin(o.dir) * 0.35, Math.cos(o.dir) * 0.35]
        const h = (dx: number, dy: number) => this.groundAt(o.x + dx, o.y + dy) ?? base!
        slope = Math.atan((h(s, c) - h(-s, -c)) / 0.7)
        bank = Math.atan((h(c, -s) - h(-c, s)) / 0.7)
        base = (h(s, c) + h(-s, -c) + 2 * base) / 4
      }
      const own = Math.abs(Math.sin(i * 12.9898 + home[0]) * 43758.5453) % 1
      this.euler.set(-(o.pitch + slope), Math.PI - o.dir, bank - o.roll)
      this.at.compose(this.spot.set(o.x, base + o.up, -o.y), this.turn.setFromEuler(this.euler), this.scale.setScalar(size * (1 + spread * (own - 0.5))))
      mesh.setMatrixAt(n, this.at)
      how.setXYZW(n, o.phase, o.going, own * 2 - 1, own)
      n++
    }
    return n
  }

  dispose(): void {
    this.stop()
    for (const { mesh } of this.drawn.values()) mesh.dispose()
  }
}
