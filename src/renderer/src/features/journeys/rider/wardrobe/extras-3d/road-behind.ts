// The road behind the rider, for the trails to stream along: where the rider has really been (a crumb every half
// metre ridden), measured back from where they are now into the frame that follows them. A trail is drawn as if the
// road ran straight back from the rider (down -Z), and `bend` then takes each of its points onto the road as it ran,
// through its dips, rises and bends. Until the rider has ridden a metre (at the start, after a jump, or after turning
// round), it leaves them straight, and past what they've ridden it goes on straight back from where that ends.
import * as THREE from 'three'

type V3 = THREE.Vector3

/** How far back the road is followed, m (the rainbow, the longest trail, reaches about 15), and how finely. */
const REACH_M = 16
const STEP_M = 1
const SAMPLES = REACH_M / STEP_M + 1
/** A crumb is dropped every this many metres ridden, and this many are kept (over 20 m of road). */
const CRUMB_M = 0.5
const CRUMBS = 48
/** Further than this in one frame is a jump (a new stretch of road, the scene moved without saying): it starts again. */
const JUMP_M = 20
/**
 * Up or down this much more than the distance ridden, in one frame, is the ground being set again (finer terrain
 * coming in, a bridge's deck taking over), not road: the road behind moves up or down with it.
 */
const LEVEL_M = 0.25

const _inv = new THREE.Matrix4()
const _v = new THREE.Vector3()

export class RoadBehind {
  /** Where the rider has been, in the frame the follow group sits in: a ring, newest at `head`. */
  private readonly crumbs = new Float64Array(CRUMBS * 3)
  private head = -1
  private count = 0
  /** Where they are now, in the same frame. */
  private readonly now = new Float64Array(3)
  private tracked = false
  /** The road behind, a sample every STEP_M from the rider back, in the follow group's frame: the point, and across and up there. */
  private readonly at = new Float64Array(SAMPLES * 3)
  private readonly across = new Float64Array(SAMPLES * 3)
  private readonly up = new Float64Array(SAMPLES * 3)
  /** Whether there's road enough behind to follow; without it, points stay as they were laid. */
  private bent = false

  /** Whether there's road behind to follow (or the trails go straight back as they're laid). */
  get following(): boolean {
    return this.bent
  }

  /** The rider is at `p` now (in the frame the follow group sits in). */
  track(p: V3): void {
    const n = this.now
    if (this.tracked) {
      const rise = p.y - n[1]!
      const ground = Math.hypot(p.x - n[0]!, p.z - n[2]!)
      if (Math.hypot(ground, rise) > JUMP_M) this.forget()
      else if (Math.abs(rise) > ground + LEVEL_M) this.relevel(rise)
    }
    n[0] = p.x
    n[1] = p.y
    n[2] = p.z
    this.tracked = true
    const c = this.crumbs
    const h = this.head * 3
    if (this.count === 0 || Math.hypot(p.x - c[h]!, p.y - c[h + 1]!, p.z - c[h + 2]!) >= CRUMB_M) {
      // turned round (a ride longer than its route folds back along it, or a scrub back): what they rode is now ahead
      // of them, so the road behind starts again from here
      if (this.count >= 2) {
        const g = ((this.head - 1 + CRUMBS) % CRUMBS) * 3
        const sx = p.x - c[h]!, sy = p.y - c[h + 1]!, sz = p.z - c[h + 2]!
        const tx = c[h]! - c[g]!, ty = c[h + 1]! - c[g + 1]!, tz = c[h + 2]! - c[g + 2]!
        if (sx * tx + sy * ty + sz * tz < -0.5 * Math.hypot(sx, sy, sz) * Math.hypot(tx, ty, tz)) {
          this.head = -1
          this.count = 0
        }
      }
      this.head = (this.head + 1) % CRUMBS
      c[this.head * 3] = p.x
      c[this.head * 3 + 1] = p.y
      c[this.head * 3 + 2] = p.z
      this.count = Math.min(CRUMBS, this.count + 1)
    }
  }

  /** Forgets where the rider has been: the trails go straight back until they've ridden a metre again. */
  forget(): void {
    this.head = -1
    this.count = 0
    this.tracked = false
    this.bent = false
  }

  /** Moves the road behind up or down by `rise`, m: the ground under the rider was set again, so all of it was. */
  private relevel(rise: number): void {
    const c = this.crumbs
    for (let i = 0; i < this.count; i++) {
      const j = ((this.head - i + CRUMBS) % CRUMBS) * 3 + 1
      c[j] = c[j]! + rise
    }
  }

  /** The frame the rider is tracked in moved (the scene's origin moved on): `move` takes a point from the old to the new. */
  rebase(move: (p: V3) => void): void {
    const c = this.crumbs
    for (let i = 0; i < this.count; i++) {
      const j = ((this.head - i + CRUMBS) % CRUMBS) * 3
      move(_v.set(c[j]!, c[j + 1]!, c[j + 2]!))
      c[j] = _v.x
      c[j + 1] = _v.y
      c[j + 2] = _v.z
    }
    if (this.tracked) {
      const n = this.now
      move(_v.set(n[0]!, n[1]!, n[2]!))
      n[0] = _v.x
      n[1] = _v.y
      n[2] = _v.z
    }
  }

  /** Measures the road behind into `group`'s frame (its matrix up to date): where it is now, and the crumbs back from there. */
  measure(group: THREE.Object3D): void {
    this.bent = false
    if (!this.tracked || this.count === 0) return
    const at = this.at
    const c = this.crumbs
    // walked back from where they are now, through the crumbs, newest first, a sample every STEP_M
    let ax = this.now[0]!, ay = this.now[1]!, az = this.now[2]!
    at[0] = ax
    at[1] = ay
    at[2] = az
    let k = 1
    let walked = 0
    for (let i = 0; i < this.count && k < SAMPLES; i++) {
      const j = ((this.head - i + CRUMBS) % CRUMBS) * 3
      const bx = c[j]! - ax, by = c[j + 1]! - ay, bz = c[j + 2]! - az
      const len = Math.hypot(bx, by, bz)
      if (len < 1e-6) continue
      const dx = bx / len, dy = by / len, dz = bz / len
      for (; k < SAMPLES && k * STEP_M <= walked + len; k++) {
        const f = k * STEP_M - walked
        at[k * 3] = ax + dx * f
        at[k * 3 + 1] = ay + dy * f
        at[k * 3 + 2] = az + dz * f
      }
      walked += len
      ax = c[j]!
      ay = c[j + 1]!
      az = c[j + 2]!
    }
    // too little road yet: the trails go straight back, as they're laid
    if (walked < STEP_M) return
    // into the follow group's frame
    _inv.copy(group.matrix).invert()
    for (let i = 0; i < k; i++) {
      _v.set(at[i * 3]!, at[i * 3 + 1]!, at[i * 3 + 2]!).applyMatrix4(_inv)
      at[i * 3] = _v.x
      at[i * 3 + 1] = _v.y
      at[i * 3 + 2] = _v.z
    }
    // the metre behind them ahead of them, or off to the side: not the road they came along (they've just turned
    // round, and haven't dropped a crumb since), so straight back it is
    if (at[5]! > -0.5) return
    // further back than they've ridden: on straight back from where that ends, as the trails were laid before they
    // followed the road (the rider's own heading and grade, not the last few centimetres of the track)
    _v.set(ax, ay, az).applyMatrix4(_inv)
    for (; k < SAMPLES; k++) {
      at[k * 3] = _v.x
      at[k * 3 + 1] = _v.y
      at[k * 3 + 2] = _v.z - (k * STEP_M - walked)
    }
    // across and up at each sample, from the way back through it (the samples either side): across is level, up
    // square to the road
    const across = this.across, up = this.up
    for (let i = 0; i < SAMPLES; i++) {
      const a = Math.max(0, i - 1) * 3, b = Math.min(SAMPLES - 1, i + 1) * 3
      let bx = at[b]! - at[a]!, by = at[b + 1]! - at[a + 1]!, bz = at[b + 2]! - at[a + 2]!
      const bl = Math.hypot(bx, by, bz) || 1
      bx /= bl
      by /= bl
      bz /= bl
      // across = back × Y
      const hl = Math.hypot(bx, bz)
      const sx = hl > 1e-6 ? -bz / hl : 1
      const sz = hl > 1e-6 ? bx / hl : 0
      across[i * 3] = sx
      across[i * 3 + 1] = 0
      across[i * 3 + 2] = sz
      // up = across × back
      up[i * 3] = -sz * by
      up[i * 3 + 1] = sz * bx - sx * bz
      up[i * 3 + 2] = sx * by
    }
    this.bent = true
  }

  /**
   * Takes a point in the follow group's frame, laid as if the road ran straight back from the rider (x across, y up,
   * z down -Z behind them), onto the road as it ran. Points in front of the rider, and all of them until there's a
   * metre of road behind, stay as they are.
   */
  bend(p: V3): V3 {
    if (!this.bent || p.z >= 0) return p
    const d = -p.z / STEP_M
    // past the last sample, on along the last step
    const i = Math.min(Math.floor(d), SAMPLES - 2)
    const f = d - i
    const a = i * 3, b = a + 3
    const at = this.at, across = this.across, up = this.up
    const x = p.x, y = p.y
    return p.set(
      at[a]! + (at[b]! - at[a]!) * f + (across[a]! + (across[b]! - across[a]!) * f) * x + (up[a]! + (up[b]! - up[a]!) * f) * y,
      at[a + 1]! + (at[b + 1]! - at[a + 1]!) * f + (across[a + 1]! + (across[b + 1]! - across[a + 1]!) * f) * x + (up[a + 1]! + (up[b + 1]! - up[a + 1]!) * f) * y,
      at[a + 2]! + (at[b + 2]! - at[a + 2]!) * f + (across[a + 2]! + (across[b + 2]! - across[a + 2]!) * f) * x + (up[a + 2]! + (up[b + 2]! - up[a + 2]!) * f) * y,
    )
  }

  /**
   * How far the road `-z` m behind the rider (z < 0) turns from the way they face now, radians about the follow
   * group's Y (as a rotation.y turns the model): what the afterimages face. Nothing until there's road to follow.
   */
  turnAt(z: number): number {
    if (!this.bent || z >= 0) return 0
    const d = -z / STEP_M
    const i = Math.min(Math.floor(d), SAMPLES - 2)
    const f = d - i
    const a = i * 3, b = a + 3
    const across = this.across
    const sx = across[a]! + (across[b]! - across[a]!) * f
    const sz = across[a + 2]! + (across[b + 2]! - across[a + 2]!) * f
    // across is (cos, 0, -sin) of the turn: square to the way back, level
    return Math.atan2(-sz, sx)
  }
}
