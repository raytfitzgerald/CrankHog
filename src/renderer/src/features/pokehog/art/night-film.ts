// Chapter 4's full night as a film (art/film-*.ts): each act of the barn scripts played as animated shots, side on, at
// the stills' scale, cut on the action. The script waits while an act plays (`busy`) and the act's last shot is held
// under the line that follows it, still moving where it should (a struggle, a flame, a body drifting) until it comes to
// rest. Everything on screen is worked out from where the night is (the act and the seconds into it), so a reload
// rebuilds the frame exactly: `set` puts the film at the end of an act, as the checkpoints do.

import { H, W } from '../../world-art/grid'
import { BAR, clamp, RM, wobble } from './film-kit'
export { BAR }
import { type Act, ACT_ORDER, drawFrame, type F, type Shot } from './film-frame'
import type { Cam } from './film-kit'
import { spanOf } from './film-sets'
import { ACTS_1 } from './film-acts-1'
import { ACTS_2 } from './film-acts-2'
import { ACTS_3 } from './film-acts-3'

export const ACTS: Readonly<Record<string, Act>> = { ...ACTS_1, ...ACTS_2, ...ACTS_3 }
export { ACT_ORDER }

/** An act's seconds: its shots end to end. */
export function actSeconds(id: string): number {
  return (ACTS[id]?.shots ?? []).reduce((s, x) => s + x.dur, 0)
}

/**
 * Seconds into an act when the line after it comes up as a subtitle over it: the act's own `cue` (the moment the line
 * names: the blow, the cut, the hook), else a little way in. The line plays over the action, never after it.
 */
export function cueOf(id: string): number {
  const a = ACTS[id]
  if (!a) return 0
  return Math.min(actSeconds(id), a.cue ?? Math.min(1.2, actSeconds(id)))
}

/** How long a subtitle stays up on its own: time to read it, and a moment more. */
export function readSeconds(text: string): number {
  return Math.max(2.4, 1.2 + text.length * 0.056)
}

/**
 * At a section's last line: whether the film goes on to the next section now. Z (or a tap) takes the line off at once,
 * but the cut (a still, the morning's fade, the next checkpoint) waits for the act under the line to play out, so the
 * action the line names is always seen (film round 4: the hoist onto the hook was cut off by Hester's still).
 */
export function breakGoesOn(film: Pick<NightFilm, 'busy'> | null, passed: boolean): boolean {
  return passed && !film?.busy
}

/**
 * An ordinary line over the film (not a section's last): whether the film goes on to what follows it. It goes on once
 * it's been read; Z (or a tap) takes it off at once (`hurried`), but while the act under it is still playing the next
 * line keeps its own moment in the action, the one it has unhurried, so a subtitle never runs ahead of its picture
 * (film round 5: "Where is the receipt?" came up at 2.1 s, its picture at 8.2 s). Once the act is over nothing waits.
 */
export function lineGoesOn(film: Pick<NightFilm, 'busy'> | null, up: number, read: number, hurried: boolean): boolean {
  return up >= read || (hurried && !film?.busy)
}

/**
 * How long Z is ignored after the picture changes hands: a fade finished, the film gone, the map given back (film round 6:
 * Z mashed through the film's last lines carried on through the morning's lines and the burial in a second, then on into
 * talking to Pip). Every hand-off waits this long before a Z counts.
 */
export const HANDOFF_GUARD = 0.6

/**
 * How long Pip at his side waits after the picture changes hands before a Z with nothing ahead of Loin is for her (film
 * round 8: Z still mashed out of the film opened her box from beside him, facing away from her).
 */
export const PAL_HANDOFF_GUARD = 1.2
/**
 * How long Z must have been let be before a press with nothing ahead goes to Pip at his side (film round 9: Z still
 * mashed after the film opened her box, and opened it again each time it closed, about twice a second). A mash is
 * presses close together, as the choices read it; a press after a pause is meant.
 */
export const PAL_PAUSE = 0.4
/**
 * Whether a Z with nothing ahead may go to Pip at his side: past the hand-off's guard, and, until Z has first been let
 * be after the hand-off (`settled`), a fresh press after a pause (`gap` the seconds since the Z before it), never one of
 * a mash. Once settled every press talks, however quick (film round 10: a quick press after her box closed got the
 * hint, as if she ignored him).
 */
export function palPastHandoff(now: number, handAt: number, gap = Infinity, settled = false): boolean {
  return now - handAt >= PAL_HANDOFF_GUARD - 1e-9 && (settled || gap >= PAL_PAUSE - 1e-9)
}
/**
 * Whether the hand-off's mash is over: past its guard with Z let be for a pause (`quiet` the seconds since the last
 * press). From then on in normal play the pause rule is off until the picture next changes hands.
 */
export function palSettles(now: number, handAt: number, quiet: number): boolean {
  return now - handAt >= PAL_HANDOFF_GUARD - 1e-9 && quiet >= PAL_PAUSE - 1e-9
}
/** Whether a Z pressed now counts, `handAt` the moment the picture last changed hands. */
export function pastHandoff(now: number, handAt: number): boolean {
  return now - handAt >= HANDOFF_GUARD - 1e-9
}

/** The subtitles' type, in grid pixels, and their lines' step: two lines fit the film's bottom bar. */
export const SUB_SIZE = 11.25
export const SUB_STEP = 13
/** How wide a subtitle runs, in grid pixels. */
export const SUB_W = 440

/** Where a rebuilt act is put: well past its end, so everything in its held shot has come to rest. */
export const REST = 60

/** The shot playing at `t` seconds into an act (the last one held past its end), and the seconds and share into it. */
export function shotAt(id: string, t: number): { shot: Shot; i: number; st: number; k: number } | null {
  const shots = ACTS[id]?.shots ?? []
  if (!shots.length) return null
  let at = 0
  for (const [i, s] of shots.entries()) {
    if (t < at + s.dur || i === shots.length - 1) {
      const st = t - at
      return { shot: s, i, st, k: clamp(st / s.dur) }
    }
    at += s.dur
  }
  return null
}

/**
 * The camera on an act's last shot once the act is over and its line (or a section break) still holds it: never a
 * frozen frame, it drifts on slowly across the shot and back. Held still under Reduce Motion.
 */
function held(id: string, t: number, c: Cam): Cam {
  const over = t - actSeconds(id)
  if (over <= 0 || RM) return c
  const k = Math.min(1, over / 2)
  const sh = shotAt(id, t)
  const [a, b] = sh ? spanOf(sh.shot.set) : [-1e9, 1e9]
  const x = c.x + (Math.sin(over * 0.45) * 10 * k) / c.z
  return { ...c, x: Math.max(a + 240 / c.z, Math.min(b - 240 / c.z, x)) }
}

export class NightFilm {
  /** The last act played (to its end, or put in place at once). */
  last: string | null = null
  private idx = -1
  private t = 0
  constructor(readonly id: string, private readonly look: (who: string) => string) {}

  /** Whether an act is still playing (the script waits on it). */
  get busy(): boolean {
    return this.idx >= 0 && this.last === ACT_ORDER[this.idx] && this.t < actSeconds(this.last)
  }

  /** The act on screen and the seconds into it. */
  get where(): { act: string | null; t: number } {
    return { act: this.idx >= 0 ? (ACT_ORDER[this.idx] ?? null) : null, t: this.t }
  }

  /** Puts the film as it stands at the end of `at`, its held shot come to rest, unless it's there already. */
  set(at: string): void {
    if (this.last === at) return
    const i = ACT_ORDER.indexOf(at)
    if (i < 0) return
    this.idx = i
    this.t = Math.max(REST, actSeconds(at) + 1)
    this.last = at
  }

  /** Plays an act from its start. */
  play(id: string): void {
    this.last = id
    const i = ACT_ORDER.indexOf(id)
    if (i < 0 || !ACTS[id]) return
    this.idx = i
    this.t = 0
  }

  update(dt: number): void {
    if (this.idx >= 0) this.t = Math.min(this.t + dt, REST + 30)
  }

  /** The frame now, on the world canvas (480 x 270). */
  draw(g: CanvasRenderingContext2D, _boxUp = false): F | null {
    return this.frame(g, Math.max(0, this.idx), this.idx < 0 ? 0 : this.t)
  }

  /** Who is where at a moment of an act, on its shot, nothing drawn (for the tests). */
  static cast(idx: number, t: number, look: (who: string) => string = (w) => w): { set: string; cam: { x: number; z: number; gy: number }; f: F } | null {
    const id = ACT_ORDER[idx] ?? ''
    const sa = shotAt(id, t)
    if (!sa) return null
    const c = held(id, t, sa.shot.cam(sa.k, sa.st))
    const f = drawFrame(null as unknown as CanvasRenderingContext2D, sa.shot.set, c, idx, t, actSeconds, ACTS, look, { x: 0, y: 0 }, true)
    return { set: sa.shot.set, cam: c, f }
  }

  /** A frame of any act at any second: the same frame every time. */
  frame(g: CanvasRenderingContext2D, idx: number, t: number): F | null {
    const id = ACT_ORDER[idx] ?? ''
    const sa = shotAt(id, t)
    if (!sa) return null
    const c = held(id, t, sa.shot.cam(sa.k, sa.st))
    const a = ACTS[id]
    // the camera shaken by a blow, a flash over a wound: never under Reduce Motion
    let sx = 0, sy = 0
    if (!RM) for (const [at, amp, dur] of a?.shakes ?? []) {
      if (t < at || t > at + dur) continue
      const k = 1 - (t - at) / dur
      sx += Math.round(wobble(t * 9, at * 7, 4) * amp * k)
      sy += Math.round(wobble(t * 9, at * 3 + 1, 4) * amp * k * 0.6)
    }
    g.save()
    g.imageSmoothingEnabled = false
    const f = drawFrame(g, sa.shot.set, c, idx, t, actSeconds, ACTS, this.look, { x: sx, y: sy })
    // a flash is brief and only ever a dim grey over the picture, whatever colour an act asks for: never a white frame
    if (!RM) for (const [at, , dur] of a?.flashes ?? []) {
      const d = Math.min(dur, 0.08)
      if (t < at || t > at + d) continue
      g.globalAlpha = 0.28 * (1 - (t - at) / d)
      g.fillStyle = '#8a8a8a'
      g.fillRect(0, BAR, W, H - BAR * 2)
      g.globalAlpha = 1
    }
    g.restore()
    return f
  }
}
