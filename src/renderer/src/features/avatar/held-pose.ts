// A pose an avatar strikes and holds (the announcement that something hidden was found), as plain numbers and pure
// functions of the time since it came on, so any outfit can bring its own without touching the scene that draws it
// (avatar-3d.ts, createAvatar3D's `held`).
import type { Pose } from '@core/avatar/animate'
import type { ArmTarget } from './avatar-3d'

/** Everything in a pose. Angles are degrees, lengths metres; +X is the rider's left, +Z the way they face. */
export interface HeldPose {
  /** Each arm's reach from its shoulder, both written for the left arm: the right one mirrors x (see ARM_POSES). */
  l: ArmTarget
  r: ArmTarget
  /** Each foot moved from where it stands: x outward on either side, y up, z forward. */
  feet: { l: [number, number, number]; r: [number, number, number] }
  /** The hips to their left, -1 .. 1. */
  sway: number
  /** Knees bent, 0 .. 1. */
  crouch: number
  /** The back bent forward; negative arches it, chest out. */
  bend: number
  /** The chest turned to their left. */
  twist: number
  /** The head turned to their left, bowed (negative lifts the chin) and tipped to a shoulder. */
  yaw: number
  pitch: number
  tilt: number
  /** The whole rider turned to their left. */
  turn: number
  /** The whole rider off the ground. */
  lift: number
  eyes: Pose['eyes']
  mouth: Pose['mouth']
}

/** A pose at `t` seconds since it came on. Under Reduce Motion it's asked for once, at HELD_STILL_S. */
export type PoseAt = (t: number) => HeldPose

/** The moment a pose is drawn at when nothing may move: late enough that any striking of it is over. */
export const HELD_STILL_S = 60

const smooth = (k: number) => {
  const x = Math.min(1, Math.max(0, k))
  return x * x * (3 - 2 * x)
}
const mix = (a: number, b: number, k: number) => a + (b - a) * k
const mix3 = (a: [number, number, number], b: [number, number, number], k: number): [number, number, number] => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]
const mixArm = (a: ArmTarget, b: ArmTarget, k: number): ArmTarget => ({ hand: mix3(a.hand, b.hand, k), elbow: mix3(a.elbow, b.elbow, k), fingers: mix3(a.fingers, b.fingers, k) })

/** `k` of the way from one pose to another (0 .. 1); the face changes halfway. */
export function between(a: HeldPose, b: HeldPose, k: number): HeldPose {
  if (k >= 1) return b
  const n = (key: 'sway' | 'crouch' | 'bend' | 'twist' | 'yaw' | 'pitch' | 'tilt' | 'turn' | 'lift') => mix(a[key], b[key], k)
  const face = k < 0.5 ? a : b
  return {
    l: mixArm(a.l, b.l, k),
    r: mixArm(a.r, b.r, k),
    feet: { l: mix3(a.feet.l, b.feet.l, k), r: mix3(a.feet.r, b.feet.r, k) },
    sway: n('sway'),
    crouch: n('crouch'),
    bend: n('bend'),
    twist: n('twist'),
    yaw: n('yaw'),
    pitch: n('pitch'),
    tilt: n('tilt'),
    turn: n('turn'),
    lift: n('lift'),
    eyes: face.eyes,
    mouth: face.mouth,
  }
}

/** Standing easy, arms down: where a pose is struck from. */
export const AT_EASE: HeldPose = {
  l: { hand: [0.055, -0.47, 0.05], elbow: [0.35, 0, -1], fingers: [0, -1, 0.15] },
  r: { hand: [0.055, -0.47, 0.05], elbow: [0.35, 0, -1], fingers: [0, -1, 0.15] },
  feet: { l: [0, 0, 0], r: [0, 0, 0] },
  sway: 0,
  crouch: 0,
  bend: 0,
  twist: 0,
  yaw: 0,
  pitch: 0,
  tilt: 0,
  turn: 0,
  lift: 0,
  eyes: 'open',
  mouth: 'flat',
}

/**
 * Goes through poses in turn, each struck over `over` seconds and then held for `hold`, the last one held for good with
 * a slow breath in it, so it never looks frozen.
 */
export function strike(steps: readonly { pose: HeldPose; over: number; hold?: number }[], from: HeldPose = AT_EASE): PoseAt {
  return (t) => {
    let at = 0
    let last = from
    for (const s of steps) {
      if (t < at + s.over) return between(last, s.pose, smooth((t - at) / s.over))
      at += s.over + (s.hold ?? 0)
      last = s.pose
      if (t < at) break
    }
    const breath = t >= HELD_STILL_S ? 0 : Math.sin(t * 1.9)
    return { ...last, bend: last.bend - breath * 0.7, pitch: last.pitch + breath * 0.5 }
  }
}
