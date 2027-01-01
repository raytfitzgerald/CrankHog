import * as THREE from 'three'
import { trueEye } from '../../rider/wardrobe/extras-3d/pets/surface'
import type { RiderRig } from '../../rider/rider-rig'

// The rider on their feet on the giant worm: knees bent, leaning back against two long hooks set under the edge of its
// plates, the bike lying strapped down behind them. In the rig's own metres: x to the rider's left, y up, z ahead.

const X = new THREE.Vector3(1, 0, 0)
const Y = new THREE.Vector3(0, 1, 0)
const Z = new THREE.Vector3(0, 0, 1)
/** Where the hands hold and where the hooks go in, out to each side. */
const HOLD = [0.27, 1.06, 0.5] as const
const SET = [0.44, 1.36] as const
/**
 * How far its hide really is under `over` (worm-carry.ts, which clears a bike's wheels) where each of them stands, m:
 * their feet, the bike behind them and where the hooks go in, under the edge of the next plate. Measured on the drawn
 * worm; a test checks.
 */
export const UNDER = {
  rider: { front: 0.33, back: 0.07, bike: 0.33, hooks: -0.25 },
  coach: { front: 0.27, back: 0.19, bike: 0.33, hooks: 0.04 },
} as const
/** The feet: to the side, ahead, and turned out, degrees. */
export const FEET = { front: [0.15, 0.24, 24], back: [0.17, -0.24, 38] } as const
const CROUCH_M = 0.13
/** The shaft from the hand down, and what sticks out above it, m. */
const DOWN_M = 1.2
const ABOVE_M = 0.2
/** Where the bike lies: along one plate, its nose down a little as the plate is. */
export const BIKE = { left: 0.5, back: 2, up: 0.28, over: 82, nose: 7 } as const
const HOP_M = 0.35
/** A horse isn't strapped down on its side, nor a snowmobile on its skis: it goes under the sand as they step off it, and comes up again under them, m. */
const UNDER_M = 3

const [_a, _b, _c, _q, _q2, _m] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Matrix4()]

interface Held {
  rig: RiderRig
  bones: THREE.Bone[]
  was: THREE.Quaternion[]
  hooks: Record<'l' | 'r', THREE.Group>
}

export class WormStance {
  private held: Held | null = null
  private made: { shaft: THREE.BufferGeometry; hook: THREE.BufferGeometry; wrap: THREE.BufferGeometry; wood: THREE.Material; bone: THREE.Material; cloth: THREE.Material } | null = null
  private forS: number

  /** The foot in front. */
  private readonly lead: 'l' | 'r'

  constructor(private readonly who: 'rider' | 'coach' = 'rider') {
    // two side by side don't stand or sway as one
    this.lead = who === 'rider' ? 'l' : 'r'
    this.forS = who === 'rider' ? 0 : 2.3
  }

  /** The hooks as they'll be, for getting them ready to be drawn. */
  hooks(): THREE.Object3D[] {
    return [this.hook()]
  }

  /** `on` 0 to 1: from the bike to its back. `over`: how far off the road they are, m. `slope`: how much higher it is a metre to their left, m. */
  pose(rig: RiderRig, on: number, dt: number, over: number, slope = 0): void {
    if (rig.shadow) rig.shadow.visible = over < 0.25
    if (on <= 0) return this.let(rig)
    this.forS += dt
    const held = this.hold(rig)
    held.bones.forEach((b, i) => held.was[i]!.copy(b.quaternion))
    const from = _a.copy(rig.model.position).clone()
    rig.posed(() => {
      this.stand(rig, slope)
      held.bones.forEach((b, i) => b.quaternion.slerpQuaternions(held.was[i]!, b.quaternion.clone(), on))
      rig.model.position.lerpVectors(from, rig.model.position.clone(), on)
      rig.model.position.y += HOP_M * Math.sin(Math.PI * on)
      const { bikeGroup } = rig
      if (rig.cantLie) {
        bikeGroup.position.y -= UNDER_M * on
        bikeGroup.visible = on < 1
      } else {
        bikeGroup.position.lerp(_a.set(BIKE.left, BIKE.up + BIKE.left * slope - UNDER[this.who].bike, -BIKE.back), on)
        _q.setFromAxisAngle(Z, (BIKE.over * Math.PI) / 180 + Math.atan(slope)).premultiply(_q2.setFromAxisAngle(X, (BIKE.nose * Math.PI) / 180))
        bikeGroup.quaternion.slerp(_q, on)
      }
      rig.root.updateMatrixWorld(true)
      for (const side of ['l', 'r'] as const) this.put(rig, held.hooks[side], side, on, slope)
    })
  }

  private stand(rig: RiderRig, slope: number): void {
    const t = this.forS
    const turn = this.lead === 'l' ? 1 : -1
    const under = UNDER[this.who]
    const low = (under.front + under.back) / 2
    const breath = Math.sin(t * 1.9)
    const sway = Math.sin(t * 0.9) * 0.6 + Math.sin(t * 2.3) * 0.25
    rig.toRest()
    const feet = (['l', 'r'] as const).map((side) => {
      const ankle = rig.bone(`foot_${side}`).getWorldPosition(new THREE.Vector3())
      const ball = rig.bone(`ball_${side}`).getWorldPosition(new THREE.Vector3()).sub(ankle)
      return { side, ankle, ball }
    })
    // back off the hooks, the weight in the heels
    rig.model.position.set(sway * 0.02, -CROUCH_M - low + breath * 0.006, -0.1)
    rig.root.updateMatrixWorld(true)
    rig.turnBone('pelvis', X, -6)
    rig.turnBone('pelvis', Y, -14 * turn)
    rig.turnBone('pelvis', Z, sway * 2)
    for (const b of ['spine_01', 'spine_02', 'spine_03']) {
      rig.turnBone(b, X, 1 + breath * 0.5)
      rig.turnBone(b, Y, 4 * turn)
      rig.turnBone(b, Z, -sway * 0.8)
    }
    rig.turnBone('neck_01', X, 3)
    rig.turnBone('Head', X, 4)
    for (const { side, ankle, ball } of feet) {
      const sx = Math.sign(ankle.x) || 1
      const foot = side === this.lead ? 'front' : 'back'
      const [out, ahead, turned] = FEET[foot]
      const to = new THREE.Vector3(sx * out, ankle.y + sx * out * slope - under[foot], ahead)
      ball.applyQuaternion(_q.setFromAxisAngle(Y, (sx * turned * Math.PI) / 180))
      rig.reach('leg', side, to, _b.set(sx * 0.5, 0, 1).clone(), to.clone().add(ball))
    }
    for (const side of ['l', 'r'] as const) {
      const sx = side === 'l' ? 1 : -1
      const hand = new THREE.Vector3(sx * HOLD[0], HOLD[1] - low + breath * 0.008, HOLD[2] + sway * 0.012 * sx)
      // round the shaft from outside, the elbows down and out
      rig.reach('arm', side, hand, new THREE.Vector3(sx * 0.7, -0.8, -0.3), hand.clone().add(new THREE.Vector3(-sx * 0.05, 0.03, 0.07)))
      rig.curlHand(side, 1)
    }
  }

  /** A hook in the hand, its point at where it's set in the worm. */
  private put(rig: RiderRig, hook: THREE.Group, side: 'l' | 'r', on: number, slope: number): void {
    const sx = side === 'l' ? 1 : -1
    const hand = rig.bone(`hand_${side}`).getWorldPosition(_a)
    // the middle of the fist, not the wrist
    hand.lerp(rig.bone(`middle_01_${side}`).getWorldPosition(_b), 0.95)
    const down = _b.set(sx * SET[0], sx * SET[0] * slope - UNDER[this.who].hooks, SET[1]).sub(hand).normalize()
    // the point turned in toward the worm's middle
    const x = _c.set(-sx, 0, 0).addScaledVector(down, sx * down.x).normalize()
    hook.quaternion.setFromRotationMatrix(_m.makeBasis(x, down.clone().negate(), x.clone().cross(down.clone().negate())))
    hook.position.copy(hand)
    hook.scale.setScalar(Math.min(1, on * 2.5))
    hook.visible = on > 0.05
  }

  private hold(rig: RiderRig): Held {
    if (this.held?.rig === rig) return this.held
    if (this.held) this.let(this.held.rig)
    const bones: THREE.Bone[] = []
    rig.model.traverse((o) => {
      if (o instanceof THREE.Bone) bones.push(o)
    })
    const hooks = { l: this.hook(), r: this.hook() }
    rig.root.add(hooks.l, hooks.r)
    return (this.held = { rig, bones, was: bones.map(() => new THREE.Quaternion()), hooks })
  }

  /** Back as it was: the rig puts the rest of the bike's place back itself, each frame. */
  private let(rig: RiderRig): void {
    if (this.held?.rig !== rig) return
    rig.root.remove(this.held.hooks.l, this.held.hooks.r)
    rig.bikeGroup.position.x = rig.bikeGroup.position.z = 0
    rig.bikeGroup.visible = true
    this.held = null
  }

  /** A long shaft along y with a barbed point below, the hand at 0. */
  private hook(): THREE.Group {
    const g = (this.made ??= make())
    const out = new THREE.Group()
    for (const [geometry, material] of [
      [g.shaft, g.wood],
      [g.hook, g.bone],
      [g.wrap, g.cloth],
    ] as const) {
      const mesh = new THREE.Mesh(geometry, material)
      mesh.castShadow = mesh.receiveShadow = true
      out.add(mesh)
    }
    return out
  }

  dispose(): void {
    if (this.held) this.let(this.held.rig)
    for (const t of Object.values(this.made ?? {})) t.dispose()
    this.made = null
  }
}

function make() {
  const matt = (color: string) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0 })
    m.onBeforeCompile = trueEye
    return m
  }
  const shaft = new THREE.CylinderGeometry(0.0125, 0.015, DOWN_M + ABOVE_M, 10)
  shaft.translate(0, (ABOVE_M - DOWN_M) / 2, 0)
  // down past the end of the shaft, round, and back up to a point
  const bend = new THREE.CatmullRomCurve3([
    [0, 0.14],
    [0, 0],
    [0.03, -0.09],
    [0.11, -0.12],
    [0.18, -0.07],
    [0.2, 0.03],
  ].map(([x, y]) => new THREE.Vector3(x, y! - DOWN_M, 0)))
  const hook = new THREE.TubeGeometry(bend, 28, 0.019, 9)
  const pos = hook.getAttribute('position')
  // it tapers to its point
  for (let i = 0; i < pos.count; i++) {
    const t = Math.floor(i / 10) / 28
    const c = bend.getPointAt(Math.min(1, t))
    const k = t < 0.45 ? 1 : Math.max(0.06, 1 - (t - 0.45) / 0.55)
    pos.setXYZ(i, c.x + (pos.getX(i) - c.x) * k, c.y + (pos.getY(i) - c.y) * k, c.z + (pos.getZ(i) - c.z) * k)
  }
  hook.computeVertexNormals()
  // cord wound round the grip
  const turns = 11
  const wound = new THREE.CatmullRomCurve3(Array.from({ length: turns * 8 + 1 }, (_, i) => new THREE.Vector3(Math.cos((i / 8) * Math.PI * 2) * 0.0165, (i / (turns * 8) - 0.5) * 0.26, Math.sin((i / 8) * Math.PI * 2) * 0.0165)))
  const wrap = new THREE.TubeGeometry(wound, turns * 12, 0.0075, 5)
  return { shaft, hook, wrap, wood: matt('#4a3626'), bone: matt('#c9b48c'), cloth: matt('#8a5a34') }
}
