// How the night's people move, for the acts (film-acts.ts): walking along a path, being dragged, struggling, striking,
// riding a bike, and the dead handled as bodies (dragged by the heels, hoisted, carried, laid down). All of it worked
// out from the act's seconds, so any moment of an act can be drawn again exactly.

import { C, type CastDef } from '../../world-art/cast'
import { B, bikePic, type SetId, spanOf } from './film-sets'
import { H } from '../../world-art/grid'
import {
  BAR, clamp, ease, kf, type Limb, path, type Pose, RM, standLimbs, U0, type View, walkLimbs, wobble, zStep,
} from './film-kit'
import { type Act, cam, cleatOf, type F, HEAD_AT, hungPic, onHook, placePic, ropeOff, type Pool, type Shot, type Splash } from './film-frame'
import { TUSKER } from './stills'

export type K3 = readonly (readonly [number, number, number])[]

/** A shot: a set, its seconds, a camera from one framing to another. */
export function S(set: SetId, dur: number, x0: number, z0: number, x1 = x0, z1 = z0, gy0 = 196, gy1 = gy0): Shot {
  // (film round 1: framed closer, at the stills' scale, the ground lower in the taller letterbox)
  const c = cam(x0, z0 * CLOSE, x1, z1 * CLOSE, ground(gy0, z0 * CLOSE), ground(gy1, z1 * CLOSE))
  const [a, b] = spanOf(set)
  // kept on the set: never past its ends
  return { set, dur, cam: (k) => { const q = c(k); return { ...q, x: Math.max(a + 240 / q.z, Math.min(b - 240 / q.z, q.x)) } } }
}

/**
 * A shot up at something off the floor (film round 8: the last hook in the morning): the set wide on its floor, held
 * for `hold` of the shot, then the camera going in and up to frame world height `look` in the middle of the picture at
 * the zoom `z1` names, the floor below the frame. Nobody stands in it (`up`, a test checks); never a face close-up.
 */
export function UP(set: SetId, dur: number, x0: number, z0: number, x1: number, z1: number, look: number, hold: number): Shot {
  const za = z0 * CLOSE, zb = z1 * CLOSE
  const g0 = ground(196, za), g1 = Math.round((H - BAR * 2) / 2 + BAR - look * zb)
  const [a, b] = spanOf(set)
  return {
    set, dur, up: true,
    cam: (k) => {
      const e = ease(clamp((k - hold) / (1 - hold)))
      const q = RM ? (e < 0.5 ? 0 : 1) : e
      const z = zStep(za + (zb - za) * q)
      const x = x0 + (x1 - x0) * q
      return { x: Math.max(a + 240 / z, Math.min(b - 240 / z, x)), z, gy: Math.round(g0 + (g1 - g0) * q) }
    },
  }
}

/**
 * The coverage at the post (film round 5: one front two-shot used eleven times read as the still again). The front shot
 * itself; the same set wider, the room round them; from the leader's side, his back big in the near corner; from the
 * holder's side; and Loin's eyeline from the post down the barn (the 'pov' set, film-frame.ts `fromPost`).
 */
export const POST_FRONT = (d: number, z0 = 1.0, z1 = z0): Shot => S('post', d, 0, z0, 0, z1, 200)
export const POST_WIDE = (d: number, x0 = -20, x1 = x0 + 16): Shot => S('post', d, x0, 0.74, x1, 0.76, 206)
export const POST_LEADER = (d: number, z0 = 0.98, z1 = z0 + 0.04): Shot => S('post', d, 84, z0, 70, z1, 200)
export const POST_HOLDER = (d: number, z0 = 1.0, z1 = z0 + 0.04): Shot => S('post', d, -86, z0, -70, z1, 202)
export const EYE = (d: number, z0 = 0.94, z1 = z0 + 0.05): Shot => S('pov', d, -112, z0, -106, z1, 204)

/** How much closer every shot is framed than the zoom it names: the stills' scale for a medium shot. */
export const CLOSE = 1.3
/** The screen row the ground is on, as a shot names it, moved down into the film's taller frame (feet above the bar). */
function ground(gy: number, z: number): number {
  return Math.max(Math.ceil(BAR + 110 * z), Math.round(Math.min(H - BAR - 26, gy + 14)))
}

/** How far through `a` to `b` the seconds `t` are, 0 to 1. */
export const win = (t: number, a: number, b: number): number => clamp((t - a) / (b - a || 1))
/** A blow: 0 before `at`, up to 1 at it, back to 0 over `back` seconds. */
export const blow = (t: number, at: number, wind = 0.25, back = 0.35): number => (t < at - wind ? 0 : t < at ? ease((t - at + wind) / wind) : 1 - ease((t - at) / back))

/** The way someone faces along a path at `t`: the last way they moved, else `rest`. */
export function faceAlong(t: number, keys: K3, rest: 1 | -1): 1 | -1 {
  let d = 0
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1]!, b = keys[i]!
    if (t <= a[0]) break
    const dx = b[1] - a[1]
    if (Math.abs(dx) > 0.5) d = Math.sign(dx)
  }
  return d ? (d as 1 | -1) : rest
}

/** Someone walking a path (keys [t, x, y]), stood still at its ends; `o` over the walk. */
export function walker(f: F, id: string, who: string | CastDef, keys: K3, o: Partial<Pose> = {}, rest: 1 | -1 = 1, stride = 0.55, pace = 30): { x: number; y: number; moving: boolean; face: 1 | -1 } {
  const p = path(f.t, keys, (k) => k)
  const w = walkLimbs(p.dist / pace, stride)
  const st = standLimbs(f.T + id.length, RM)
  const face = o.face ?? faceAlong(f.t, keys, rest)
  // (film round 8: the face worked out last, so an act's `face: undefined` never turns someone round to the default)
  f.fig(id, who, { x: p.x, y: p.y, view: 'side', legs: p.moving ? w.legs : st.legs, arms: p.moving ? w.arms : st.arms, ...o, face }, o.y ?? p.y)
  f.walks.add(id)
  return { x: p.x, y: p.y, moving: p.moving, face }
}

/** Running: a longer stride, leaning in. */
export function runner(f: F, id: string, who: string | CastDef, keys: K3, o: Partial<Pose> = {}, rest: 1 | -1 = 1): { x: number; y: number; moving: boolean; face: 1 | -1 } {
  const p = path(f.t, keys, (k) => k)
  const w = walkLimbs(p.dist / 46, 0.95)
  const face = o.face ?? faceAlong(f.t, keys, rest)
  const st = standLimbs(f.T + id.length, RM)
  f.fig(id, who, {
    x: p.x, y: p.y, view: 'side', lean: p.moving ? 0.22 : 0.05, legs: p.moving ? w.legs : st.legs,
    arms: p.moving ? [{ a: w.arms[0].a * 1.4, b: 1.3 }, { a: w.arms[1].a * 1.4, b: 1.3 }] : st.arms, ...o, face,
  }, o.y ?? p.y)
  f.walks.add(id)
  return { x: p.x, y: p.y, moving: p.moving, face }
}

/** Arms fighting a grip: thrown about, `k` how hard. */
export function struggleArms(t: number, seed: number, k = 1): [Limb, Limb] {
  return [
    { a: 0.6 + wobble(t, seed, 2.6) * 0.9 * k, b: 0.6 + wobble(t, seed + 3, 2.2) * 0.5 * k },
    { a: 0.3 + wobble(t, seed + 7, 2.4) * 0.9 * k, b: 0.7 + wobble(t, seed + 9, 2) * 0.5 * k },
  ]
}

/** Legs digging in, kicking. */
export function struggleLegs(t: number, seed: number, k = 1): [Limb, Limb] {
  return [
    { a: 0.35 + wobble(t, seed, 2.2) * 0.4 * k, b: 0.3 + Math.abs(wobble(t, seed + 2, 1.8)) * 0.6 * k },
    { a: -0.2 + wobble(t, seed + 5, 2) * 0.4 * k, b: 0.2 + Math.abs(wobble(t, seed + 6, 1.7)) * 0.6 * k },
  ]
}

/** A swing of the arm from back over the head and down onto a point, `k` 0 (wound up) to 1 (landed). */
export function swingArm(k: number): Limb {
  return { a: k < 0.5 ? 2.9 - k * 0.6 : 2.6 - (k - 0.5) * 2 * 2.0, b: 0.2 + Math.sin(k * Math.PI) * 0.3 }
}

/** The world size of a picture's pixels at the camera's zoom. */
const world = (v: View, px: number): number => px / v.cam.z

/**
 * A body handled by its heels: the feet at (fx, fy) (in a hand, on a rope), the head toward `side` along the floor while
 * the feet are low, swinging down under them as they rise, hanging free once they're up off the floor by its length.
 */
/** Where a body handled by its heels lies, feet to head, as `heels` draws it (len and half its picture's, in world pixels). */
export function heelsLine(fx: number, fy: number, side: 1 | -1, floor: number, len: number, half: number): { x0: number; y0: number; x1: number; y1: number } {
  const lie = floor - half
  const th = fy >= lie ? Math.PI / 2 : Math.acos(clamp((lie - fy) / len, -1, 1))
  const rot = side === -1 ? th : -th
  return { x0: fx, y0: fy, x1: fx - len * Math.sin(rot), y1: fy + len * Math.cos(rot) }
}

export function heels(v: View, pic: HTMLCanvasElement, fx: number, fy: number, side: 1 | -1, floor = 0, clipTo = 1): { head: { x: number; y: number } } {
  const len = world(v, pic.height * HEAD_AT)
  const half = world(v, pic.width) * 0.26
  const lie = floor - half
  const c = clamp((lie - fy) / len, -1, 1)
  const th = fy >= lie ? Math.PI / 2 : Math.acos(c)
  const rot = side === -1 ? th : -th
  placePic(v, pic, fx, fy, rot, 0.5, 0, undefined, clipTo)
  return { head: { x: fx - len * Math.sin(rot), y: fy + len * Math.cos(rot) } }
}

/**
 * Someone dead, handled by the heels, as a puppet: the feet at (fx, fy), the head along the floor toward `side` while
 * the feet are low, swinging under them as they rise, hanging straight down once they're up off the floor by the body's
 * length. Face down unless `up`.
 */
export function byHeels(f: F, id: string, who: string | CastDef, fx: number, fy: number, side: 1 | -1, o: Partial<Pose> & { up?: boolean; z?: number; lie?: number } = {}): void {
  // (`lie`: where the body comes level, the floor unless it's carried between two of them, held up by the shoulders)
  const H = 15.6, len = 66, lie = o.lie ?? -9
  // a body on the floor lies on it, its feet no lower than its thickness
  fy = Math.min(fy, lie)
  const th = fy >= lie ? Math.PI / 2 : Math.acos(clamp((lie - fy) / len, -1, 1))
  const r = side === -1 ? -Math.PI + th : Math.PI - th
  const hx = fx + H * Math.sin(r), hy = fy - H * Math.cos(r)
  const face: 1 | -1 = (side === -1) === !!o.up ? 1 : -1
  const { up: _u, z, lie: _l, ...rest } = o
  void _l
  void _u
  f.fig(id, who, {
    x: hx, y: hy + H, view: 'side', face, rot: r * face, legs: [{ a: 0, b: 0 }, { a: 0.08, b: 0.05 }],
    arms: [{ a: 2.7 - (Math.PI / 2 - th) * 0.4, b: 0.2 }, { a: 2.5 - (Math.PI / 2 - th) * 0.4, b: 0.3 }], eyes: 'shut', ...rest,
  }, z ?? 2)
}

/** One of the family dead, by name. */
export const DEF: Readonly<Record<string, CastDef>> = { tusker: TUSKER, marjoram: C.marjoram as CastDef, barnaby: C.barnaby as CastDef }

/** A bike in the world, its wheels on (x, y), facing `face`, the rider's colours or the family's. */
export function bikeAt(v: View, x: number, y: number, face: 1 | -1, rider = true): { w: number; h: number } {
  const pic = bikePic(v.cam.z, rider, face === -1)
  v.g.drawImage(pic, Math.round(v.X(x) - pic.width / 2), Math.round(v.Y(y) - pic.height + 1))
  return { w: pic.width / v.cam.z, h: pic.height / v.cam.z }
}

/** How far a rider's hips go down to sit on a bike's saddle: up, as the saddle is higher than their legs are long. */
export const RIDE_SINK = -5

/** Someone on a bike: the bike, then them sat on it, pedalling at `crank` turns. */
export function riding(f: F, id: string, who: string | CastDef, x: number, y: number, face: 1 | -1, crank: number, o: Partial<Pose> = {}, rider = true): void {
  f.draw(y - 0.1, () => bikeAt(f.v, x, y, face, rider))
  const a = crank * Math.PI * 2
  f.fig(id, who, {
    x: x - face * 3, y, view: 'side', face, sink: RIDE_SINK, lean: 0.42,
    legs: [{ a: 0.9 + Math.sin(a) * 0.35, b: 1.0 + Math.cos(a) * 0.35 }, { a: 0.9 - Math.sin(a) * 0.35, b: 1.0 - Math.cos(a) * 0.35 }],
    arms: [{ a: 1.15, b: 0.2 }, { a: 1.05, b: 0.2 }], ...o,
  }, y)
}

/** A body hung on a hook, scaled to the camera: Tusker's or Marjoram's picture. */
export function bodyPic(f: F, who: 'tusker' | 'marjoram', o: { opened?: boolean; scalded?: boolean } = {}): HTMLCanvasElement {
  return hungPic(who, f.v.cam.z, o)
}

/**
 * One of the family hauled up onto the hook at `hx` at their full length, `up` of the way (0: their feet a man's height
 * up and their shoulders still on the floor; 1: their feet at the hook), the rope from their ankles over the beam and
 * down to the haulers' hands at `end`, or, once `tied`, to the cleat on the wall and nobody's hands.
 */
export function hauled(f: F, picOf: () => HTMLCanvasElement, hx: number, up: number, end: { x: number; y: number }, tied: boolean, sway = 0): void {
  const v = f.v
  const top = Math.round(-64 + (B.hookY + 64) * up)
  f.draw(-6, () => {
    const pic = picOf()
    const ph = pic.height / v.cam.z
    if (tied) {
      // on the hook, the rope tied off at the cleat on the wall: as it hangs the rest of the night
      ropeOff(v, hx)
      onHook(v, hx, pic, B.hookY, sway)
      return
    }
    if (up >= 1) onHook(v, hx, pic, B.hookY, sway)
    else placePic(v, pic, hx + 1, top, 0, 0.5, 0, 0, Math.min(1, (4 - top) / ph))
    v.line(hx + 1, Math.min(top, B.hookY) + 2, hx + 1, B.beam + 2, '#c8b07a', 1.2)
    v.line(hx + 1, B.beam + 2, hx + 6, B.beam - 1, '#c8b07a', 1.2)
    // (from over the beam on into the haulers' hands: `haulers` draws that)
    const c = cleatOf(hx)
    v.rect(c.x - 3, c.y - 1, 7, 2, '#7a5030')
  })
}

/**
 * Two on a rope's end hauling, hand over hand: the rope from over the beam at `hx` down into the front one's hands,
 * on to the back one's, and its tail on the floor out to `end.x`; both a body's width apart, facing the hook, feet
 * braced and leaning back on it (film round 6: the hands on the rope at the chest, not reaching up the wall to it).
 */
export function haulers(f: F, ids: readonly string[], hx: number, end: { x: number; y: number }, pulling: boolean, at: readonly (readonly [number, number])[] = [[54, -4], [126, 8]]): void {
  const hands: { x: number; y: number }[] = []
  for (const [i, id] of ids.entries()) {
    const ph = (loopT(f) * 1.6 + i * 0.5) % 1
    const pull = pulling ? Math.sin(ph * Math.PI) : 0
    // (`at`: where each stands from the hook, and how near; film round 7: clear of a body swinging up off the boards)
    const [dx, y] = at[i] ?? [54 + i * 62, -4 + i * 10]
    const x = hx + dx
    const h = { x: x - 22 + pull * 7, y: y - 30 - pull * 2 }
    hands.push(h)
    f.fig(id, 'rider', {
      x, y, view: 'side', face: -1, lean: -0.3 - pull * 0.08, sink: 1.5 + pull * 1.2,
      legs: [{ a: 0.5, b: 0.05 }, { a: -0.3, b: 0.25 }], reach: [{ x: h.x - 3, y: h.y }, { x: h.x + 4, y: h.y + 1 }],
    }, y)
  }
  f.draw(-4.5, () => {
    const v = f.v
    let p = { x: hx + 6, y: B.beam - 1 }
    for (const h of hands) { v.line(p.x, p.y, h.x, h.y, '#c8b07a', 1.2); p = h }
    // the slack behind the last of them, down to the boards and along them
    v.line(p.x, p.y, p.x + 14, -2, '#c8b07a', 1.2)
    v.line(p.x + 14, -2, Math.max(p.x + 20, end.x), 2, '#c8b07a', 1.2)
  })
}

/** A rope from the beam over the hook at `x` down to a point. */
export function ropeTo(v: View, x: number, y: number, tx: number, ty: number): void {
  v.line(x + 1, B.hookY + 2, tx, ty, '#c8b07a', 1.2)
}

/** Seconds into a looped struggle, held still under Reduce Motion. */
export const loopT = (f: F): number => (RM ? 0 : f.t)

/** A trail of blood along the floor where a body was dragged, from x0 to how far it has come. */
export function smear(set: SetId, t0: number, t1: number, x0: number, x1: number, y: number): Pool[] {
  const out: Pool[] = []
  const n = Math.max(2, Math.round(Math.abs(x1 - x0) / 14))
  for (let i = 0; i <= n; i++) out.push({ set, t: t0 + ((t1 - t0) * i) / n, x: x0 + ((x1 - x0) * i) / n, y: y + ((i * 5) % 3), r: 9 + ((i * 7) % 5), grow: 0.6 })
  return out
}

/** Blood thrown from a wound in pumps: a spray each beat, weaker each time. */
export function pumps(set: SetId, t0: number, n: number, every: number, x: number, y: number, a: number, v: number, floor: number, seed: number): Splash[] {
  return Array.from({ length: n }, (_, i) => ({ set, t0: t0 + i * every, x, y, a, spread: 0.5, v: v * (1 - i * 0.16), n: 26 - i * 3, seed: seed + i, floor, dur: 0.28 }))
}

/** A camera zoom step for a sized thing, so pictures cache. */
export const zs = zStep

export { ease, kf, U0 }
export type { Act, Pose }
