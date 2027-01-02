import { pathAt, type RoadPath } from '@core/nature'
import * as THREE from 'three'
import type { RiderRig } from '../../rider/rider-rig'
import type { RopeGrip } from '../kits'
import { GREEN_ON_M, GREEN_RIGHT_M, ROPE_FROM_M, ROPE_LEFT_M, ropeUpAt, tiedAbout } from './ropes'
import { CAMPS } from '@core/nature/everest'
import { CLIMB_MASK } from '../../rider/wardrobe/mountaineer'

// A rider climbing on foot: no bike, crampons on, one hand on the fixed rope
// they're clipped to and an ice axe in the other, a stride to each turn of the
// cranks. The boots stay where they're put down while the body goes over them,
// on the slope as it is there, so nobody slides up a mountain. Down the steepest
// they turn round and climb down facing it, as anyone would.

const TAU = Math.PI * 2
const X = new THREE.Vector3(1, 0, 0)
const Y = new THREE.Vector3(0, 1, 0)
const Z = new THREE.Vector3(0, 0, 1)
/** How much of a stride each boot is on the ground. */
const STANCE = 0.62
/** The longest stride and the shortest, two steps, m. */
const STRIDE_M = [0.24, 1.35] as const
/** The stride a climber takes with nothing said about cadence, a second. */
const STRIDES_PER_S = 1.1
const CRAMPON_M = 0.014
const AXE_M = 0.66
/** How far up the rope the hand is, and how far along it the rope's lifted by it. */
const REACH_M = 0.44
/** Steeper than this going down they turn to face it, and turn back once it's eased to that. */
const BACK_DOWN = 0.66
const BACK_UP = 0.5
const TURN_S = 1.6
/** The mask goes on at Camp 3, as it does up there, and comes off again at it on the way down. */
const MASK_FROM_M = CAMPS[2]
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** A boot `u` of the way through its stride of `long` metres: how far ahead of the body, how far off the ground, how far its heel's up. */
export function bootAt(u: number, long: number): { ahead: number; up: number; heel: number } {
  const half = (long * STANCE) / 2
  if (u < STANCE) {
    const t = u / STANCE
    return { ahead: half * (1 - 2 * t), up: 0, heel: Math.max(0, (t - 0.72) / 0.28) ** 2 }
  }
  const t = (u - STANCE) / (1 - STANCE)
  const s = t * t * (3 - 2 * t)
  return { ahead: half * (2 * s - 1), up: Math.sin(Math.PI * t) ** 1.2, heel: Math.max(0, 1 - t * 2.2) }
}

export interface ClimberFrame {
  /** Where they are along the way, m, and how fast they go up (or down) it. */
  m: number
  speedMps: number
  cadence: number | null
  /** How hard, as a share of FTP. */
  effort: number
  waving: boolean
  still: boolean
}

const metal = (color: string, rough = 0.38) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.45 })

/** Ten points under a steel frame, the ankle over its origin and the toes toward +Z. */
function crampon(steel: THREE.Material, strap: THREE.Material): THREE.Group {
  const g = new THREE.Group()
  const bar = (w: number, h: number, l: number, x: number, y: number, z: number, m: THREE.Material) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), m)
    b.position.set(x, y, z)
    g.add(b)
    return b
  }
  for (const s of [-1, 1]) {
    bar(0.006, 0.014, 0.12, s * 0.043, -0.004, 0.105, steel)
    bar(0.006, 0.014, 0.08, s * 0.034, -0.004, -0.05, steel)
    for (const z of [0.055, 0.1, 0.145, -0.02, -0.078]) {
      const p = new THREE.Mesh(new THREE.ConeGeometry(0.0075, 0.034, 4), steel)
      p.rotation.x = Math.PI
      p.position.set(s * (z < 0 ? 0.034 : 0.043), -0.022, z)
      g.add(p)
    }
    const front = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.05, 4), steel)
    front.rotation.x = Math.PI / 2 + 0.35
    front.position.set(s * 0.02, -0.01, 0.208)
    g.add(front)
  }
  bar(0.02, 0.005, 0.14, 0, -0.004, 0.02, steel)
  for (const [z, w, y] of [[0.13, 0.1, 0.082], [-0.03, 0.094, 0.05]] as const) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(w / 2 + 0.004, 0.005, 5, 18, Math.PI), strap)
    t.scale.y = (y + 0.008) / (w / 2)
    t.position.set(0, 0, z)
    g.add(t)
  }
  return g
}

/** An ice axe for walking with: its head at the origin, the pick toward +Z, the shaft down -Y. */
function iceAxe(steel: THREE.Material, shaft: THREE.Material, grip: THREE.Material): THREE.Group {
  const g = new THREE.Group()
  const rod = (r: number, l: number, y: number, m: THREE.Material) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 8), m)
    c.position.y = y
    c.scale.z = 1.5
    g.add(c)
  }
  rod(0.0095, AXE_M - 0.08, -(AXE_M - 0.08) / 2, shaft)
  rod(0.0115, 0.16, -AXE_M + 0.17, grip)
  const spike = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.085, 6), steel)
  spike.rotation.x = Math.PI
  spike.position.y = -AXE_M + 0.042
  g.add(spike)
  const pick = new THREE.Shape()
  pick.moveTo(-0.014, 0.012).lineTo(0.06, 0.014).quadraticCurveTo(0.13, 0.008, 0.178, -0.032).lineTo(0.12, -0.014).lineTo(0.05, -0.012).lineTo(-0.014, -0.014).closePath()
  const blade = new THREE.ExtrudeGeometry(pick, { depth: 0.006, bevelEnabled: false })
  blade.translate(0, 0, -0.003).rotateY(-Math.PI / 2)
  g.add(new THREE.Mesh(blade, steel))
  const adze = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.005, 0.075), steel)
  adze.position.set(0, -0.003, -0.05)
  adze.rotation.x = 0.22
  g.add(adze)
  return g
}

export class Climber {
  private readonly kit = new THREE.Group()
  private readonly onFeet: THREE.Object3D[] = []
  private readonly axe: THREE.Group
  private readonly ascender: THREE.Group
  private readonly sling: THREE.Mesh
  private readonly stuff: THREE.Material[]
  private readonly feet: { side: 'l' | 'r'; sx: number; ankle: number; ball: THREE.Vector3 }[] = []
  private readonly legM: number
  private readonly hipM: number
  private phase = Math.random()
  private rate = 0
  private go = 0
  private drop = 0.04
  private slope = 0
  private clock = 0
  private wave = 0
  private readonly pull = new THREE.Vector3()
  private readonly hold = { m: 0, from: 0, to: 0, pull: this.pull, on: false }
  /** Turned to face the slope on the way down, 0 to 1. */
  private face = 0
  private backing = false
  private rest = 0
  private readonly mask: THREE.Object3D | null

  constructor(
    private readonly rig: RiderRig,
    private readonly path: RoadPath,
    private readonly topM: number,
  ) {
    const steel = metal('#c3c8ce')
    const orange = metal('#d8641c', 0.5)
    const dark = new THREE.MeshStandardMaterial({ color: '#1a1c20', roughness: 0.8 })
    const tape = new THREE.MeshStandardMaterial({ color: '#2b6fb8', roughness: 0.8 })
    this.stuff = [steel, orange, dark, tape]
    rig.bikeGroup.visible = false
    if (rig.shadow) rig.shadow.visible = false
    let leg = 0.85
    let hip = 0.9
    rig.posed(() => {
      rig.toRest()
      const a = new THREE.Vector3()
      const b = new THREE.Vector3()
      for (const side of ['l', 'r'] as const) {
        const foot = rig.bone(`foot_${side}`)
        const ankle = foot.getWorldPosition(new THREE.Vector3())
        const ball = rig.bone(`ball_${side}`).getWorldPosition(new THREE.Vector3())
        this.feet.push({ side, sx: side === 'l' ? 1 : -1, ankle: ankle.y, ball: ball.clone().sub(ankle).setX(0) })
        rig.bone(`thigh_${side}`).getWorldPosition(a)
        rig.bone(`calf_${side}`).getWorldPosition(b)
        leg = a.distanceTo(b) + b.distanceTo(ankle)
        hip = a.y
        const c = crampon(steel, dark)
        c.position.set(ankle.x, 0.004, ankle.z)
        c.rotation.y = Math.atan2(ball.x - ankle.x, ball.z - ankle.z)
        rig.root.add(c)
        foot.attach(c)
        this.onFeet.push(c)
      }
    })
    this.mask = rig.root.getObjectByName(CLIMB_MASK) ?? null
    this.legM = leg
    this.hipM = hip
    this.axe = iceAxe(steel, orange, dark)
    this.ascender = new THREE.Group()
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.15, 0.05), orange)
    const cam = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.045, 0.03), steel)
    cam.position.set(0, 0.06, -0.022)
    this.ascender.add(body, cam)
    this.sling = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 1, 6), tape)
    this.kit.add(this.axe, this.ascender, this.sling)
    rig.root.add(this.kit)
    this.kit.traverse((o) => void (o.castShadow = true))
  }

  /** What the hand does to the rope. */
  get rope(): RopeGrip | null {
    return this.hold.on ? this.hold : null
  }

  /** Where the harness is, for a rope to somebody else: into `at`, in the scene. */
  waist(at: THREE.Vector3): THREE.Vector3 {
    return this.rig.bone('pelvis').getWorldPosition(at)
  }

  /** The rig is where it stands already, upright, facing the way it's going. */
  update(dt: number, f: ClimberFrame): void {
    const { rig } = this
    this.clock += dt
    const ease = (k: number) => 1 - Math.exp(-dt * k)
    const walking = f.speedMps > 0.05
    const want = walking ? (f.cadence && f.cadence > 20 ? Math.min(f.cadence, 110) / 60 : STRIDES_PER_S) : 0
    this.rate += (want - this.rate) * ease(3)
    this.go += ((walking ? 1 : 0) - this.go) * ease(3.5)
    const [least, most] = STRIDE_M
    // a stride as long as the ground gone over in it, so the boot that's down stays put; too long or too short for that, more or fewer of them
    let long = f.speedMps / Math.max(0.2, this.rate)
    let rate = this.rate
    if (walking && (long < least || long > most)) {
      long = Math.min(most, Math.max(least, long))
      rate = f.speedMps / long
    }
    const stride = Math.max(0.16, long * this.go)

    const down = f.m > this.topM
    const here = pathAt(this.path, f.m)
    const [ahead, behind] = [pathAt(this.path, f.m + 0.7).z, pathAt(this.path, f.m - 0.7).z]
    this.slope += ((ahead - behind) / 1.4 - this.slope) * ease(6)
    if (!down || this.slope > -BACK_UP) this.backing = false
    else if (this.slope < -BACK_DOWN) this.backing = true
    this.face = Math.min(1, Math.max(0, this.face + ((this.backing ? 1 : -1) * dt) / TURN_S))
    const turn = Math.PI * smooth(0, 1, this.face)
    const inward = turn > Math.PI / 2
    rig.root.rotation.y += turn
    // facing it, each stride goes the other way
    if (walking) this.phase = (this.phase + (inward ? -rate : rate) * dt + 1) % 1
    const tan = Math.max(-1.1, Math.min(1.3, this.slope * Math.cos(turn)))
    /** How much the hands have hold of things, as the axe changes hands half way round. */
    const firm = smooth(0.25, 0.9, Math.abs(Math.cos(turn)))
    const steep = smooth(0.42, 0.8, tan)
    const deg = (Math.atan(tan) * 180) / Math.PI
    const upM = down ? 2 * this.topM - f.m : f.m
    const roped = upM > ROPE_FROM_M + 2
    // the red rope's for going up, on the left; the green one's for going down, on the left again until they turn round
    const rope: 'l' | 'r' = inward ? 'r' : 'l'
    const ropeX = rope === 'l' ? 1 : -1
    const waving = f.waving ? 1 : 0
    this.wave += (waving - this.wave) * ease(7)
    this.rest += ((walking || f.waving ? 0 : 1) - this.rest) * ease(1.2)
    if (this.mask) this.mask.visible = upM > MASK_FROM_M
    const thin = smooth(5_400, 8_400, here.z)

    rig.posed(() => {
      rig.toRest()
      const swing = Math.sin(this.phase * TAU) * this.go
      const hard = Math.min(1, f.effort / 1.2)
      // stopped, they hang on the axe and fight for air, the more of it the higher up, and have a look about
      const breath = Math.sin(this.clock * TAU * (0.3 + 0.25 * Math.max(hard, this.rest * (0.3 + 0.5 * thin)))) * (0.8 + hard + this.rest * (1.2 + 2.6 * thin))
      const about = f.still ? 0 : this.rest * (Math.sin(this.clock * 0.41) * 24 + Math.sin(this.clock * 0.97 + 1) * 9)
      const boots = this.feet.map((b) => {
        const u = (this.phase + (b.sx > 0 ? 0.5 : 0)) % 1
        const at = bootAt(u, stride)
        const lift = at.up * (0.075 + 0.13 * Math.abs(tan)) * this.go
        const heel = at.heel * 0.075 * this.go
        // on the steep the boot stands on its front points, the heel out over the drop
        const sole = Math.max(-24, Math.min(24, deg * 0.8)) - at.heel * 24 * this.go
        const ankle = new THREE.Vector3(b.sx * 0.1, b.ankle + CRAMPON_M + at.ahead * tan + lift + heel, at.ahead - b.ball.z * 0.45)
        const ball = b.ball.clone().applyAxisAngle(X, (-sole * Math.PI) / 180).add(ankle)
        ball.x += b.sx * 0.018
        return { ...b, ankle, ball, planted: u < STANCE }
      })
      // the hips as high as the legs that are down let them be, over the feet and into the slope
      const forward = 0.02 + 0.15 * Math.max(-0.35, tan) + 0.05 * steep
      let high = this.hipM
      for (const b of boots) if (b.planted) high = Math.min(high, b.ankle.y + Math.sqrt(Math.max(0.1, (this.legM * 0.975) ** 2 - (b.ankle.z - forward) ** 2)))
      this.drop += (this.hipM - high - this.drop) * ease(16)
      rig.model.position.set(-swing * 0.022, -this.drop, forward)
      rig.root.updateMatrixWorld(true)
      const lean = Math.max(-4, 7 + Math.max(-9, deg * 0.52)) + 3 * hard + 11 * steep + this.rest * (7 + 6 * thin)
      rig.turnBone('pelvis', X, lean)
      rig.turnBone('pelvis', Y, swing * 5)
      rig.turnBone('pelvis', Z, swing * 1.6)
      rig.turnBone('spine_01', X, lean * 0.22)
      rig.turnBone('spine_02', X, lean * 0.24 + breath * 0.7)
      rig.turnBone('spine_03', X, lean * 0.1 - breath * 1.1)
      rig.turnBone('spine_02', Y, -swing * 5)
      rig.turnBone('spine_03', Y, -swing * 5)
      rig.turnBone('neck_01', Y, about * 0.45)
      rig.turnBone('Head', Y, about * 0.55)
      rig.turnBone('neck_01', X, -lean * 0.55 - Math.max(0, deg) * 0.12)
      rig.turnBone('Head', X, -lean * 0.5 - Math.max(0, deg) * 0.16 - (deg < -5 ? -10 : 0))
      for (const b of boots) rig.reach('leg', b.side, b.ankle, new THREE.Vector3(b.sx * 0.16, 0.25, 1), b.ball)

      // the hand on the rope slides up it with every other step
      const other: 'l' | 'r' = rope === 'l' ? 'r' : 'l'
      const sh = (s: 'l' | 'r') => rig.bone(`upperarm_${s}`).getWorldPosition(new THREE.Vector3())
      const handed = new THREE.Vector3()
      if (roped) {
        const downward = down && !inward
        const on = (downward ? 0.2 : REACH_M + 0.2 * steep) + swing * 0.07
        handed.set(ropeX * 0.33, (downward ? 0.86 : 0.98 + 0.1 * steep) - this.drop * 0.6 + on * Math.max(0, tan) * 0.72, on)
      } else {
        handed.copy(sh(rope)).add(new THREE.Vector3(ropeX * 0.1, -0.49, 0.1 + swing * 0.2 * ropeX))
      }
      // the axe goes from one hand to the other in front of them as they turn
      const middle = new THREE.Vector3(0, this.hipM + 0.12 - this.drop, 0.34)
      handed.lerp(middle.clone().setX(ropeX * 0.05), 1 - firm)
      // the other is for waving, when there's somebody to wave at
      rig.reach('arm', rope, handed, new THREE.Vector3(ropeX * 0.8, -0.5, -0.5), handed.clone().add(roped ? new THREE.Vector3(-ropeX * 0.03, 0.03, 0.1) : new THREE.Vector3(0, -0.09, 0.05)))
      rig.curlHand(rope, roped ? 0.9 : 0.45)
      const held = roped && firm > 0.96
      this.ascender.visible = this.sling.visible = held

      // the axe goes in beside the far boot and is left there while the body comes past it
      const ou = (this.phase + (rope === 'l' ? 0.5 : 0)) % 1
      const stick = bootAt(ou, Math.max(0.5, stride))
      const foot = new THREE.Vector3(-ropeX * 0.34, (stick.ahead + 0.2) * tan + stick.up * 0.12 * this.go - 0.03, stick.ahead + 0.2)
      const grip = new THREE.Vector3(-ropeX * 0.31, foot.y + AXE_M - 0.02, foot.z * 0.72 + 0.03)
      const reachable = sh(other)
      if (grip.distanceTo(reachable) > 0.56) grip.sub(reachable).setLength(0.56).add(reachable)
      if (this.wave > 0.01) {
        const up = reachable.clone().add(new THREE.Vector3(-ropeX * (0.2 + (f.still ? 0 : Math.sin(this.clock * 9) * 0.1)), 0.46, 0.14))
        grip.lerp(up, this.wave)
      }
      grip.lerp(middle.setX(-ropeX * 0.05), 1 - firm)
      rig.reach('arm', other, grip, new THREE.Vector3(-ropeX * 0.5, -0.3, -0.9), grip.clone().add(new THREE.Vector3(0, -0.035 + 0.13 * this.wave, 0.1 * (1 - this.wave))))
      rig.curlHand(other, 0.85)
      rig.root.updateMatrixWorld(true)
      const palm = rig.bone(`middle_01_${other}`).getWorldPosition(new THREE.Vector3())
      this.axe.position.copy(palm).add(new THREE.Vector3(0, 0.01, 0))
      const shaft = this.wave > 0.3 ? new THREE.Vector3(0, -1, 0) : foot.sub(palm)
      this.axe.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), shaft.normalize())
      if (held) {
        const hold = rig.bone(`middle_01_${rope}`).getWorldPosition(new THREE.Vector3())
        this.ascender.position.copy(hold)
        this.ascender.quaternion.setFromUnitVectors(Y, new THREE.Vector3(0, tan, 1).normalize())
        // the sling from the harness to it
        const waist = rig.bone('pelvis').getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(ropeX * 0.05, 0.03, 0.15))
        const to = hold.clone().sub(waist)
        this.sling.position.copy(waist).addScaledVector(to, 0.5)
        this.sling.scale.set(1, to.length(), 1)
        this.sling.quaternion.setFromUnitVectors(Y, to.normalize())
        // where that is in the country, and where the rope would have hung
        const way = here.heading + turn
        const [fx, fy] = [Math.sin(way), Math.cos(way)]
        const m = upM + (down && !inward ? -hold.z : hold.z)
        const p = pathAt(this.path, m)
        const [hx, hy] = [here.x + fx * hold.z - fy * hold.x, here.y + fy * hold.z + fx * hold.x]
        const left = down ? -GREEN_RIGHT_M : ROPE_LEFT_M
        const [rx, ry] = [p.x - Math.cos(p.heading) * left, p.y + Math.sin(p.heading) * left]
        const ties = tiedAbout(down ? m + GREEN_ON_M : m)
        // the rope down counts backwards, so the two are never taken for one
        if (down) Object.assign(this.hold, { m: -m, from: GREEN_ON_M - ties.to, to: GREEN_ON_M - ties.from })
        else Object.assign(this.hold, { m, ...ties })
        this.pull.set(hx - rx, here.z + hold.y - (p.z + ropeUpAt(down ? m + GREEN_ON_M : m)), -(hy - ry))
      }
      this.hold.on = held
    })
    rig.animateExtras(f.still ? 0 : dt, f.speedMps, 0)
  }

  dispose(): void {
    for (const o of [this.kit, ...this.onFeet]) {
      o.removeFromParent()
      o.traverse((c) => c instanceof THREE.Mesh && (c.geometry as THREE.BufferGeometry).dispose())
    }
    for (const m of this.stuff) m.dispose()
  }
}
