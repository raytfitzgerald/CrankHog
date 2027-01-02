// The moments of Everest worth a picture every time: over a ladder, on the Hillary Step and standing at the top.
import { CREVASSES, STEP_M } from '../nature/everest/sites'
import type { MomentKind } from '../ride/moment-picker'

export type ClimbMomentKind = Extract<MomentKind, 'summit' | 'step' | 'ladder'>

/** How near the middle of a ladder, and of the step, counts as on it, m. */
const ON_LADDER_M = 3
const ON_STEP_M = 9
/** The picture at the top waits this long, s, for the camera to come round the climber. */
const SETTLE_S = 5

/**
 * The picture to take now on the way up, given how far along the climber is and how long they still stand at the top;
 * null anywhere else, and on the way down. The ladder is any of them: one missed leaves the next.
 */
export function climbMomentAt(progressM: number, summitS: number | null, restS: number, restOf: number): ClimbMomentKind | null {
  if (summitS !== null) return restS > 0 && restS <= restOf - SETTLE_S ? 'summit' : null
  if (Math.abs(progressM - STEP_M) <= ON_STEP_M) return 'step'
  return CREVASSES.some((c) => Math.abs(progressM - c.m) <= Math.max(ON_LADDER_M, c.wide / 2)) ? 'ladder' : null
}
