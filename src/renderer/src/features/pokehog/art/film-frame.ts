// One frame of the night's film: what an act puts on a set at a moment, over what the night has left there (the
// scenery: whoever is on the hooks, the blood on the boards, Loin at the post, the tub, the fire, the lanterns), all
// worked out from where the night is (the act and the seconds into it), so a reload at any act draws the same frame.

import { C, type CastDef } from '../../world-art/cast'
import { H, W } from '../../world-art/grid'
import { canvas, FIRE, hanging, IRON, somethingSmall, TUSKER, WOOD } from './stills'
import { prop } from './props'
import {
  BAR, BLOOD, clamp, drawDrops, headBox, floorPool, kf, type Lamp, lerp, lightPass, NIGHT, type Placed, type Pose, puppet, RM, run, type Spray, standLimbs, U0, View,
  wisps, wobble, zStep, type Cam, grade, gradeData, trim, used, type G,
} from './film-kit'
import { B, bikePic, chain, drawSet, fieldGate, R, rackAt, type SetId, tubAt, Y } from './film-sets'

export interface Shot {
  set: SetId
  /** Seconds. The act's last shot is held after its end, under the line. */
  dur: number
  /** The camera, `k` the shot's eased progress (0 to 1) and `t` its seconds. */
  cam: (k: number, t: number) => Cam
  /** Looking up off the floor at something hung (film-moves.ts `UP`): the floor below the frame, nobody standing in it. */
  up?: boolean
}

export interface Pool { set: SetId; t: number; x: number; y: number; r: number; grow?: number }
export interface Splash extends Spray { set: SetId }

export interface Act {
  shots: readonly Shot[]
  /** The act's own people and things, on whichever set the shot is on. */
  world?: (f: F) => void
  /** What the act draws itself that the scenery would otherwise (a body, the leader, the tub, the extras). */
  owns?: readonly string[]
  /** Loin at the post while the act plays: how he moves (over his resting pose). */
  loin?: (f: F) => Partial<Pose> | null
  sprays?: readonly Splash[]
  pools?: readonly Pool[]
  shakes?: readonly (readonly [number, number, number])[]
  flashes?: readonly (readonly [number, string, number])[]
  /** Seconds in when the line that follows the act comes up over it (night-film.ts `cueOf`). */
  cue?: number
  /**
   * For an act with several lines after it (film round 6): the seconds each line's own business plays, [from, to], in
   * the lines' order (a line split into two subtitles counts once). Each line comes up inside its own (a test checks).
   */
  under?: readonly (readonly [number, number])[]
  /**
   * When two heads may meet, [from, to, one, other] (`*` anyone): a blow landing, a head butted. Anywhere else no two
   * heads overlap on screen (a test checks every act every tenth of a second).
   */
  contact?: readonly (readonly [number, number, string, string])[]
  /** Who is off the floor on purpose, [from, to, who]: lifted, carried, hung (a test checks everyone else stands on it). */
  lifts?: readonly (readonly [number, number, string])[]
  /**
   * Who walks a path backwards on purpose, [from, to, who]: backing away, hauling, dragging something (film round 8: a
   * test checks everyone else walking faces the way they go).
   */
  backs?: readonly (readonly [number, number, string])[]
}

/** A camera that holds, or moves from one framing to another over the shot (cut halfway under Reduce Motion). */
export function cam(x0: number, z0: number, x1 = x0, z1 = z0, gy0 = 180, gy1 = gy0, rm = RM): (k: number) => Cam {
  return (k) => {
    const q = rm ? (k < 0.5 ? 0 : 1) : k
    return { x: lerp(x0, x1, q), z: zStep(lerp(z0, z1, q)), gy: Math.round(lerp(gy0, gy1, q)) }
  }
}

/** The scale a body is drawn at on the hooks (the cast's pixels to the unit), at a zoom. */
const uAt = (z: number): number => Math.round(U0 * z * 10) / 10

const hungCache = new Map<string, HTMLCanvasElement>()
/** One of the family as they hang on a hook (stills.ts `hanging`), kept by its look and size. */
export function hungPic(who: 'tusker' | 'marjoram', z: number, o: { opened?: boolean; scalded?: boolean }): HTMLCanvasElement {
  const u = uAt(z)
  const key = `${who}|${u}|${o.opened ? 1 : 0}|${o.scalded ? 1 : 0}`
  const hit = used(hungCache, key)
  if (hit) return hit
  trim(hungCache, 64)
  const def = who === 'tusker' ? TUSKER : (C.marjoram as CastDef)
  const c = longer(hanging(def, { u, opened: o.opened, scalded: o.scalded, seed: who === 'tusker' ? 3 : 5 }))
  hungCache.set(key, c)
  return c
}

/** Where the hung picture's head starts (the throat), as a share of its height, before it's drawn out. */
const NECK_AT = 20.2 / 53
/** How much longer the legs and the body are drawn on the hook than the cast's own, and the whole a little smaller. */
const LONG = 1.45, SMALLER = 0.9
/**
 * A body on the hook at full length: the hung picture's legs and body drawn out long (the cast's own are a child's
 * proportions, which hung read as a big head on short legs), the head as it was, the whole a touch smaller so the
 * head hangs clear over the basin.
 */
function longer(c: HTMLCanvasElement): HTMLCanvasElement {
  const top = Math.round(c.height * NECK_AT)
  const w = Math.round(c.width * SMALLER), a = Math.round(top * LONG * SMALLER), b = Math.round((c.height - top) * SMALLER)
  const [o, g] = canvas(w, a + b)
  g.imageSmoothingEnabled = false
  g.drawImage(c, 0, 0, c.width, top, 0, 0, w, a)
  g.drawImage(c, 0, top, c.width, c.height - top, 0, a, w, b)
  return o
}
/** The small bundle in its sacking: small, a child's size and no more, never anything shown of what's in it. */
export function smallPic(z: number): HTMLCanvasElement {
  const u = uAt(z * 0.58)
  const key = `small|${u}`
  const hit = used(hungCache, key)
  if (hit) return hit
  const c = somethingSmall(u)
  hungCache.set(key, c)
  return c
}
/** Where the head's foot is on a hung picture, as a share of its height (the drips run on below it). */
export const HEAD_AT = (20.2 * LONG + 16.8) / (20.2 * LONG + 32.8)

/** A picture placed with its point (ax, ay), as shares of its size, on the world point (x, y), turned `rot`. */
export function placePic(v: View, pic: HTMLCanvasElement, x: number, y: number, rot: number, ax: number, ay: number, clipFrom?: number, clipTo = 1): void {
  const g = v.g
  g.save()
  g.translate(Math.round(v.X(x)), Math.round(v.Y(y)))
  if (rot) g.rotate(rot)
  if (clipFrom !== undefined || clipTo < 1) {
    const c0 = clipFrom ?? 0
    g.beginPath()
    g.rect(-pic.width * ax, -pic.height * ay + c0 * pic.height, pic.width, Math.max(0, clipTo - c0) * pic.height)
    g.clip()
  }
  g.drawImage(pic, Math.round(-pic.width * ax), Math.round(-pic.height * ay))
  g.restore()
}

/** A body on a hook at `x` on the barn's beam: the rope over the hook, the picture hung from it. */
export function onHook(v: View, x: number, pic: HTMLCanvasElement, top: number = B.hookY, sway = 0): void {
  chain(v, x, top + 4)
  placePic(v, pic, x + 1, top, sway, 0.5, 0)
  v.rect(x - 5, top + 2, 2, 5, IRON.light)
  v.rect(x - 5, top + 6, 8, 2, IRON.light)
}

export const ACT_ORDER: readonly string[] = [
  'barn.in', 'loin.punched', 'loin.tied', 'loin.held', 'stool', 'nod', 'tusker.in', 'tusker.block', 'loin.looks', 'tusker.cut',
  'tusker.hook', 'tusker.open', 'hours', 'loin.begs', 'leader.listens', 'marjoram.in', 'marjoram.looks', 'crate.door', 'leader.asks',
  'marjoram.spits', 'marjoram.tub', 'marjoram.hook', 'rider.after', 'lamp.back', 'lamp.hook', 'untidy', 'barnaby.yard', 'barnaby.free',
  'barnaby.fights', 'barnaby.river', 'river.after', 'iron.walk', 'iron', 'iron.hold', 'branded', 'handkerchief', 'riders.go', 'crate', 'dawn', 'dawn.yard', 'dawn.graves',
]
const at = (id: string): number => ACT_ORDER.indexOf(id)

/** Loin at the post, side on, in the barn: in front of it, facing down the barn toward the hooks and the door. */
export const LOIN = { x: B.post + 14, y: 2 } as const
/** Where the leader stands to ask Marjoram, and she stands, by the tub. */
export const LEADER_ASKS = 690
export const MARJORAM_AT = 760

/** The rider holding Loin's head up, behind the post. */
export const HOLDER = { x: LOIN.x - 68, y: -14 } as const
/** Where the holder's glove is: a fist in the bristles at the back of Loin's head. */
export const GRIP = { x: LOIN.x - 12, y: -64 } as const

/** The night outside the barn door, moonlit: the sky, and the yard under it. */
const MOON_SKY = '#2c3a5e', MOON_YARD = '#232e2c'

/** How grey the light is, from the night (0) through the grey (about 0.5) to the sun up (1), at an act's start. */
// (film round 3: the grey all there as the leader walks in, under the line that names it, as in round 2)
const DAWN: Readonly<Record<string, number>> = { 'barnaby.free': 0.12, 'barnaby.fights': 0.22, 'barnaby.river': 0.3, 'river.after': 0.38, 'iron.walk': 0.49, 'iron': 0.49, 'iron.hold': 0.5, 'branded': 0.52, 'handkerchief': 0.55, 'riders.go': 0.62, 'crate': 0.95, 'dawn': 1 }
export function dawnAt(idx: number, t: number, dur: number): number {
  const id = ACT_ORDER[idx] ?? ''
  const a = DAWN[id] ?? (idx > at('crate') ? 1 : 0)
  const next = DAWN[ACT_ORDER[idx + 1] ?? ''] ?? a
  return lerp(a, next, clamp(t / Math.max(1, dur)))
}

type Q = { z: number; fn: () => void }

/** A frame being drawn: the act, its seconds, the set and the camera, and what's been put in it. */
export class F {
  readonly q: Q[] = []
  /** Lamps the act carries out of doors (a rider's lamp down the lane), in world pixels. */
  readonly lamps: Lamp[] = []
  /** Where people were drawn on the screen this frame, by id (for the tests: faces, and who is in the shot). */
  readonly placed = new Map<string, Placed & { pose: Pose }>()
  /** Everyone put in the frame, by id, as they were posed (world pixels), who they are, and how near: for the tests. */
  readonly people = new Map<string, { who: string; pose: Pose; z: number; head: ReturnType<typeof headBox> }>()
  /** Bodies hauled up by the heels this frame, from the feet to the head (world pixels), by id: for the tests. */
  readonly hoisted = new Map<string, { x0: number; y0: number; x1: number; y1: number }>()
  /** Who was put in the frame walking or running a path (film-moves.ts `walker`, `runner`): for the tests. */
  readonly walks = new Set<string>()
  /** Seconds for what moves on its own (flicker, breath, water): held still under Reduce Motion. */
  readonly T: number
  /** The people again, on a canvas of their own, for the light's rim on their edges (none for the tests). */
  rimView: View | null = null
  constructor(
    readonly v: View,
    readonly set: SetId,
    readonly idx: number,
    /** Seconds into the act. */
    readonly t: number,
    readonly look: (who: string) => string,
    readonly dawn: number,
    readonly acts: Readonly<Record<string, Act>>,
  ) {
    this.T = RM ? 0 : t
  }
  get act(): string { return ACT_ORDER[this.idx] ?? '' }
  /** Whether an act is over (before the one playing). */
  done(id: string): boolean { return at(id) < this.idx }
  /** Whether the act playing (or a later one) is this one. */
  since(id: string): boolean { return at(id) <= this.idx }
  owns(what: string): boolean { return !!this.acts[this.act]?.owns?.includes(what) }
  draw(z: number, fn: () => void): void { this.q.push({ z, fn }) }
  /** Someone, as a puppet; nearer people (y > 0) come forward and a little bigger. */
  fig(id: string, who: string | CastDef, p: Pose, z = p.y): void {
    const pose = { ...p, scale: (p.scale ?? 1) * (1 + p.y * 0.004) }
    this.people.set(id, { who: typeof who === 'string' ? who : who.name ?? '', pose: p, z, head: headBox(who === 'loin' ? 'loin' : who, pose) })
    this.q.push({ z, fn: () => {
      const w = who === 'loin' ? this.look('loin') : who
      this.placed.set(id, { ...puppet(this.v, w, pose, U0), pose })
      if (this.rimView) puppet(this.rimView, w, pose, U0)
    } })
  }
  /** Something drawn that the light should rim like a person (a body on a hook): drawn on the rim's canvas too. */
  lit(v: View, fn: (v: View) => void): void {
    fn(v)
    if (this.rimView) fn(this.rimView)
  }
  flush(): void {
    this.q.sort((a, b) => a.z - b.z)
    for (const it of this.q) it.fn()
    this.q.length = 0
  }
}

/** Loin's marks by where the night is. */
function loinMarks(f: F): string[] {
  const m: string[] = []
  if (f.done('loin.punched') || (f.act === 'loin.punched' && f.t > 1.05)) m.push('mouth')
  if (f.done('loin.tied') || (f.act === 'loin.tied' && f.t > 5.2)) m.push('ribs')
  if (f.done('iron') || (f.act === 'iron' && f.t > 6.6)) m.push('brand')
  return m
}

/** Loin at the post: tied, held, hurt, as the night has him, moved by the act. */
function loinAtPost(f: F): void {
  if (!f.done('loin.tied') && f.act !== 'loin.tied') return
  // (film round 8: in the morning he's out in the yard with them; the barn has nobody at the post)
  if (f.since('dawn')) return
  // (film round 3: at the post from the moment he's shoved back into it, never an empty post under the line)
  if (f.act === 'loin.tied' && f.t < 0.9) return
  const tying = f.act === 'loin.tied' && f.t < 4.6
  const over = f.acts[f.act]?.loin?.(f) ?? {}
  const held = f.done('loin.held') || (f.act === 'loin.held' && f.t > 1.1)
  const grief = f.done('tusker.cut')
  const breathe = Math.sin(f.T * 2.2) * 0.03
  const st = standLimbs(f.T, RM)
  if (f.set === 'barn') {
    const base: Pose = {
      x: LOIN.x, y: LOIN.y, view: 'side', face: 1, marks: loinMarks(f), lean: (held ? -0.04 : 0.12) + breathe, head: held ? -0.12 : 0.18,
      legs: [{ a: 0.05, b: 0 }, { a: -0.05, b: 0 }], arms: [{ a: -0.5, b: 0.2 }, { a: -0.6, b: 0.2 }], eyes: grief ? 'wide' : null,
    }
    f.fig('loin', 'loin', { ...base, ...over }, LOIN.y)
    // the rope round him and the post, three turns, his arms behind (while it's going on, the act draws it)
    if (!tying) f.draw(LOIN.y + 0.5, () => {
      for (const ry of [-30, -40]) {
        f.v.rect(B.post - 10, ry, 34, 3, '#c8b07a')
        f.v.rect(B.post - 10, ry + 2, 34, 1, '#8a7040')
        for (let x = B.post - 8; x < B.post + 24; x += 5) f.v.rect(x, ry, 2, 1, '#9a8050')
      }
    })
    if (held && !f.owns('holder')) holder(f, 0, over.head ?? 0)
  } else if (f.set === 'post') {
    const base: Pose = {
      x: 0, y: 4, view: 'front', face: 1, marks: loinMarks(f), lean: breathe, head: held ? -0.08 : 0.2, legs: [{ a: 0.08, b: 0 }, { a: -0.08, b: 0 }],
      arms: [{ a: -0.35, b: 0.1 }, { a: -0.35, b: 0.1 }], eyes: grief ? 'wide' : null,
    }
    void st
    f.fig('loin', 'loin', { ...base, ...over }, 4)
    f.draw(4.5, () => {
      for (const ry of [-32, -42]) {
        f.v.rect(-17, ry, 34, 3, '#c8b07a')
        f.v.rect(-17, ry + 2, 34, 1, '#8a7040')
        for (let x = -15; x < 16; x += 5) f.v.rect(x, ry, 2, 1, '#9a8050')
      }
    })
    if (held && !f.owns('holder')) {
      // behind him and the post, over his shoulder, a fist in the bristles at the back of his neck
      postHolder(f, over.head ?? 0)
    }
  }
}

/** The rider behind the post, side on in the barn, an arm out past it and a fist in the bristles at the back of Loin's
 * head, holding it up to see (well clear of him: only the glove meets him). */
export function holder(f: F, pull = 0, head = 0, far: { x: number; y: number } | null = null): void {
  const sway = Math.sin(f.T * 1.7) * 1.2
  f.fig('holder', 'rider', {
    x: HOLDER.x, y: HOLDER.y, view: 'side', face: 1, lean: 0.14 - pull * 0.08 + sway * 0.01, arms: [{ a: 0.8, b: 0.4 }, { a: 0.1, b: 0.3 }],
    reach: [{ x: GRIP.x - pull * 3 + sway, y: GRIP.y + pull * 2 + head * 8 }, far], legs: [{ a: 0.22, b: 0 }, { a: -0.22, b: 0 }],
  }, HOLDER.y)
}
/**
 * Where the leader sits in Loin's eyeline from the post (the 'pov' set): against the night in the door, his father on
 * the hook beside him (film round 6: no longer in front of him, where the leader's mask hid Tusker's head).
 */
export const EYE_LEADER = { x: -16, y: 22 } as const
/** Where Tusker's hook is in that shot, behind the leader: his head just over and to the side of the leader's mask. */
export const EYE_TUSKER = { x: -46, top: -204 } as const
/**
 * Loin's eyeline from the post, down the barn (the 'pov' set, film round 5): the leader on his stool facing him, face on,
 * against the door, Tusker hanging on his hook beside him, and Loin's own back in the near corner, his shoulders and
 * ears in the lamp, the ropes round him. Medium: the leader whole on his stool, never a face filling the frame.
 */
export function fromPost(f: F, o: Partial<Pose> = {}): void {
  const L = EYE_LEADER
  f.draw(L.y - 0.4, () => stoolAt(f.v, L.x + 7, L.y, 1))
  f.fig('leader', 'leader', { x: L.x, y: L.y, view: 'front', face: 1, ...sitting(1), lean: 0.02 + Math.sin(f.T * 1.3) * 0.015, head: 0.04, arms: [{ a: 0.5, b: 0.9 }, { a: 0.5, b: 0.9 }], ...o }, L.y)
  const lw = RM ? 0 : f.T
  const pull = Math.sin(lw * 2.3) * 0.03
  f.fig('loin', 'loin', { x: -258, y: 52, view: 'back', face: 1, scale: 1.25, lean: pull, head: -0.05 + pull, marks: [], legs: [{ a: 0.05, b: 0 }, { a: -0.05, b: 0 }], arms: [{ a: -0.3, b: 0.1 }, { a: -0.3, b: 0.1 }] }, 92)
  // the ropes round his back and the post, bowed over his shoulders, a knot at his spine
  f.draw(92.5, () => {
    const v = f.v
    for (const [ry, bow] of [[10, 5], [24, 4]] as const) {
      for (let x = -306; x < -206; x += 2) {
        const k = (x + 258) / 52
        const y = ry - (1 - k * k) * bow
        v.rect(x, y, 2, 4, NIGHT); v.rect(x, y + 0.5, 2, 2.5, '#c8b07a'); v.rect(x, y + 2.5, 2, 1, '#8a7040')
        if (((x + 306) / 2) % 4 === 0) v.rect(x, y + 1, 1, 1, '#7a6036')
      }
    }
    v.rect(-262, 13, 8, 8, NIGHT); v.rect(-261, 14, 6, 6, '#b49a64'); v.rect(-260, 15, 2, 2, '#e0cc98')
  })
}

/** The lamp over the post on Loin's back in his eyeline shot, so his shoulders and ears read in the dark. */
export const POST_LAMP = { x: -290, y: -80, r: 150, tint: [1.0, 0.76, 0.52] as const, power: 0.9 }

/** The holder over Loin's shoulder in the post's front shot: behind him, a glove in the bristles at the back of his head. */
export function postHolder(f: F, head = 0): void {
  f.fig('holder', 'rider', { x: -52, y: -8, view: 'front', face: 1, arms: [{ a: 0.3, b: 0.4 }, { a: 0.2, b: 0.3 }], reach: [{ x: -12, y: -70 + head * 8 }, null] }, -8)
}

/** The scalding tub as the night leaves it: on its fire, the steam off it; over on its side; gone. */
function tub(f: F): void {
  if (f.owns('tub')) return
  if (f.done('branded')) {
    // over on its side by the bricks, the fire out under the water, the water across the boards
    // (and once they've gone, dragged out into the yard: only its water left on the boards)
    f.draw(-2, () => { flood(f.v, 1); if (!f.done('riders.go')) tubOver(f.v, B.tub - 20, 0) })
    return
  }
  tubOnFire(f, 1)
}

export function tubOnFire(f: F, steam: number, front = false): void {
  const v = f.v, x = B.tub - B.tubW / 2
  f.draw(front ? 30 : -3, () => {
    tubAt(v, x, B.tubW)
    // the fire under it, flames coming and going
    for (let k = 0; k < B.tubW - 20; k += 6) {
      const h = 3 + Math.round(3 * (0.5 + 0.5 * Math.sin(f.T * 9 + k)))
      v.rect(x + 10 + k, -2 - h, 3, h, k % 12 ? FIRE.orange : FIRE.yellow)
    }
  })
  if (steam > 0) f.draw(40, () => wisps(v, x + 6, -64, B.tubW - 12, 90, f.T, '#c8c4bc', 18, 0.6 * steam))
}

/** The tub's water out across the floor, `k` of the way. */
export function flood(v: View, k: number): void {
  if (k <= 0) return
  const r = 30 + 150 * Math.sqrt(k)
  v.oval(B.tub - 30, 6, r, Math.max(2, r * 0.07), '#2a3438')
  v.oval(B.tub - 36, 5, r * 0.8, Math.max(1.5, r * 0.05), '#3a4a52')
  v.rect(B.tub - 36 - r * 0.5, 4, r * 0.3, 1, '#6a7a84')
  // the bricks under it black and wet, the fire out
  v.rect(B.tub - B.tubW / 2 - 6, -14, B.tubW + 12, 14, '#3a2420')
}

/** The tub kicked over on its side, the water out across the boards. */
export function tubOver(v: View, x: number, lift: number): void {
  const w = B.tubW
  v.rect(x, -40 - lift, w + 4, 40, '#6a4a2a')
  for (let k = 0; k < w; k += 7) v.rect(x + k, -40 - lift, 1, 40, '#4a3018')
  for (const xx of [x + 8, x + w - 10]) { v.rect(xx, -40 - lift, 3, 40, IRON.dark) }
  v.oval(x + w + 4, -20 - lift, 6, 20, WOOD.dark)
  v.oval(x + w + 4, -20 - lift, 4, 17, '#2a3438')
}

/** Where the rope a body was hauled up on is tied off: a cleat on the wall beside its hook. */
export const cleatOf = (hx: number): { x: number; y: number } => ({ x: hx + 32, y: -96 })
/** The rope from a hung body's ankles up over the beam and down the wall to its cleat, tied off, and the cleat. */
export function ropeOff(v: View, hx: number, from: number = B.hookY + 2): void {
  const c = cleatOf(hx)
  v.line(hx + 1, from, hx + 1, B.beam + 2, '#c8b07a', 1.2)
  v.line(hx + 1, B.beam + 2, hx + 6, B.beam - 1, '#c8b07a', 1.2)
  v.line(hx + 6, B.beam - 1, c.x, c.y, '#c8b07a', 1.2)
  // the cleat, and the rope's turns round it and its end hanging
  v.rect(c.x - 4, c.y - 2, 9, 4, NIGHT)
  v.rect(c.x - 3, c.y - 1, 7, 2, '#7a5030')
  v.rect(c.x - 1, c.y - 2, 3, 4, '#c8b07a')
  v.line(c.x + 1, c.y + 2, c.x + 2, c.y + 14, '#c8b07a', 1.2)
}

/** The hooks as the night leaves them. */
function hooks(f: F): void {
  const v = f.v
  const tz = f.done('tusker.open') ? 'opened' : f.done('tusker.hook') ? 'hung' : null
  const mz = f.done('marjoram.hook') ? 'opened' : null
  f.draw(-8, () => {
    for (const [i, x] of B.hooks.entries()) {
      const taken = (i === 0 && tz && !f.owns('tusker')) || (i === 1 && mz && !f.owns('marjoram')) || (i === 2 && f.done('lamp.hook') && !f.owns('small'))
      if (!taken) chain(v, x, B.hookY + 4)
    }
    // the basins fill
    for (const [i, x] of B.hooks.entries()) {
      const full = i === 0 ? (tz ? 1 : 0) : i === 1 ? (mz ? 1 : 0) : f.done('lamp.hook') ? 0.5 : 0
      if (full > 0) { v.oval(x, -20, 18, 2.6, BLOOD.dark); v.rect(x - 6, -21, 5, 1, BLOOD.bright); v.rect(x + 14, -20, 2, 8, BLOOD.mid) }
    }
  })
  const sway = Math.sin(f.T * 0.7) * 0.015
  if (tz && !f.owns('tusker')) f.draw(-6, () => { ropeOff(v, B.hooks[0]); onHook(v, B.hooks[0], hungPic('tusker', v.cam.z, { opened: tz === 'opened' }), B.hookY, sway) })
  if (mz && !f.owns('marjoram')) f.draw(-6, () => { ropeOff(v, B.hooks[1]); onHook(v, B.hooks[1], hungPic('marjoram', v.cam.z, { opened: true, scalded: true }), B.hookY, -sway) })
  if (f.done('lamp.hook') && !f.owns('small')) f.draw(-6, () => onHook(v, B.hooks[2], smallPic(v.cam.z), B.hookY + 6, sway * 0.6))
  // what's dripping off them into the basins
  if (tz && !f.owns('tusker')) f.draw(-5, () => run(v, B.hooks[0], -36, -20, 1, 1.5, f.T))
  if (mz && !f.owns('marjoram')) f.draw(-5, () => run(v, B.hooks[1] + 1, -36, -20, 1, 1.5, f.T + 0.4))
}

/** The riders standing about the barn while the night goes on, unless the act has them doing something. */
function extras(f: F): void {
  if (f.owns('extras') || f.since('barnaby.yard')) return
  const st = standLimbs(f.T * 0.8 + 3, RM)
  f.fig('r9', 'rider', { x: B.door + 50, y: -4, view: 'side', face: -1, legs: st.legs, arms: st.arms, dim: 1 }, -4)
  if (!f.owns('r10') && !f.since('marjoram.in')) f.fig('r10', 'rider', { x: B.rack + 26, y: -6, view: 'side', face: -1, legs: st.legs, arms: [{ a: 0.3, b: 0.4 }, { a: 0.2, b: 0.3 }], hold: [f.done('barn.in') ? 'knife' : null, null] }, -6)
}

/** The leader where the night has him, unless the act moves him. */
function leader(f: F): void {
  if (f.owns('leader')) return
  const st = standLimbs(f.T + 1, RM)
  if (f.set === 'barn') {
    if (f.done('stool') && !f.since('leader.asks')) {
      f.fig('leader', 'leader', seated(B.stool, -1, f.T, { hold: [f.done('hours') ? 'gloves' : null, null] }), 6)
    } else if (f.done('marjoram.hook') && !f.done('untidy')) {
      // he walked to the hooks to watch her opened, and stays there
      f.fig('leader', 'leader', { x: 536, y: 10, view: 'side', face: 1, legs: st.legs, arms: st.arms, hold: [null, 'gloves'] }, 10)
    } else if (f.done('leader.asks') && !f.done('untidy')) {
      f.fig('leader', 'leader', { x: LEADER_ASKS, y: 8, view: 'side', face: 1, legs: st.legs, arms: st.arms, hold: [null, 'gloves'] }, 8)
    }
  } else if (f.set === 'post' && f.done('stool') && !f.since('leader.asks')) {
    // over his shoulder: the leader's back, close, sat low in front of the post
    f.fig('leader', 'leader', { x: 66, y: 60, view: 'back', face: 1, sink: 2, scale: 1.2, arms: [{ a: 0.6, b: 0.8 }, { a: 0.6, b: 0.8 }] }, 60)
  }
}

/** Someone sat on the stool at `x`, facing `face`. */
export function seated(x: number, face: 1 | -1, t: number, o: Partial<Pose> = {}): Pose {
  // sat on the stool: the hips on its seat, the coat over his lap to the knees, the shins down to his boots on the floor
  return { x, y: 6, view: 'side', face, ...sitting(1), lean: 0.02 + Math.sin(t * 1.3) * 0.015, head: 0.06, arms: [{ a: 0.9, b: 0.5 }, { a: 0.8, b: 0.6 }], ...o }
}
/** The leader part way between standing (0) and sat on the stool (1). */
export function sitting(k: number): Partial<Pose> {
  return { sit: k, seat: SEAT, legs: [{ a: 1.5 * k, b: 1.55 * k }, { a: 1.38 * k, b: 1.42 * k }] }
}
/** The stool's seat, in the cast's units over the floor. */
export const SEAT = 6
/** Kept for the acts that crouch: how far the hips go down. */
export const SAT = 4

/** A three-legged milking stool, its seat at `SEAT` units, under someone sat at `x` facing `face` (its back under him). */
export function stoolAt(v: View, x: number, y: number, face: 1 | -1 = -1): void {
  // (film round 3: the seat under his hips, a little behind them, not off behind his knee)
  const top = y - SEAT * U0 - 1, cx = x - face * 7
  // the legs splayed out to the floor, the far one darker
  v.line(cx + 2, top + 3, cx + 9, y, '#3a2414', 2)
  v.line(cx - 7, top + 3, cx - 13, y, '#5a3a22', 2)
  v.line(cx + 6, top + 3, cx + 12, y - 1, '#5a3a22', 2)
  // the round seat, side on: a thick disc
  v.rect(cx - 12, top - 1, 25, 6, NIGHT)
  v.rect(cx - 11, top, 23, 3, '#b08454')
  v.rect(cx - 11, top + 3, 23, 1, '#5a3a22')
}

function stool(f: F): void {
  if (f.owns('stool') || !f.done('stool') || f.since('iron.walk')) return
  // (under him while he sits; behind him, so his lap and boots are in front)
  f.draw(6.2, () => stoolAt(f.v, B.stool, 6))
}

/** The blood the night has left on a set: every pool and spray of the acts before, and the act's own as it goes. */
function stains(f: F, dur: (id: string) => number): void {
  const v = f.v
  for (let i = 0; i <= f.idx; i++) {
    const id = ACT_ORDER[i]!
    const a = f.acts[id]
    if (!a) continue
    const t = i < f.idx ? dur(id) + 99 : f.t
    for (const p of a.pools ?? []) {
      if (p.set !== f.set || t < p.t) continue
      const k = clamp((t - p.t) / (p.grow ?? 2.5))
      f.draw(-1 + p.y * 0.01, () => floorPool(v, p.x, p.y, p.r, k))
    }
    for (const s of a.sprays ?? []) {
      if (s.set !== f.set || t < s.t0) continue
      const done = i < f.idx
      f.draw(done ? -1 : 50, () => { if (!done) jet(v, s, t); drawDrops(v, s, t, done) })
    }
  }
}

/** A spurt while it's coming: the arc it makes through the air, solid, as the drops go out along it. */
function jet(v: View, s: Spray, t: number): void {
  const span = s.dur ?? 0
  if (span <= 0 || t > s.t0 + span + 0.12) return
  const g = 420
  const vx = Math.cos(s.a) * s.v * 0.8, vy = Math.sin(s.a) * s.v * 0.8
  const from = Math.max(0, t - s.t0 - span), to = Math.min(t - s.t0, 0.5)
  const w = Math.max(2, Math.round(v.cam.z * 3))
  v.g.fillStyle = BLOOD.bright
  for (let q = from; q <= to; q += 0.008) {
    const x = s.x + vx * q, y = s.y + vy * q + 0.5 * g * q * q
    if (y > s.floor) break
    v.g.fillRect(Math.round(v.X(x)), Math.round(v.Y(y)), w, w)
  }
}

/** How far the barn has gone to the cold grey of the morning: none in the night, all of it once the leader walks in. */
export function greyAt(dawn: number): number {
  return clamp((dawn - 0.4) / 0.08)
}
/** The light in the barn away from the lanterns: a deep night blue, then the grey. */
function inside(grey: number): [number, number, number] {
  return [lerp(0.13, 0.62, grey), lerp(0.12, 0.65, grey), lerp(0.22, 0.74, grey)]
}

/** A lantern's pool: its reach in world pixels and its colour (film round 4: smaller and less orange, so the barn is
 * dark between them and the pools carry the picture, as in the stills). */
const LAMP_R = 82
const LAMP_TINT = [1.0, 0.8, 0.58] as const
/** The barn's light: a lantern over each place things happen (lower in the hours, guttering in the grey), the fire under
 * the tub, the forge, the grey coming in at the door. */
function barnLamps(f: F): Lamp[] {
  const grey = greyAt(f.dawn)
  const low = (f.since('hours') ? 0.88 : 1) * (1 - 0.75 * grey)
  const fl = RM ? 1 : 0.94 + 0.06 * Math.sin(f.T * 7.3) * Math.sin(f.T * 2.9 + 1)
  // (film round 3: harder pools, as in the stills: a bright cone down onto the floor under each lantern and a glow round
  // the lantern itself, falling off into the dark between them)
  const ls: Lamp[] = B.lamps.flatMap((l, i) => {
    const p = low * (i % 2 ? fl : 2 - fl)
    return [
      { x: l.x, y: l.y + 14, r: LAMP_R, down: 2.0, tint: LAMP_TINT, power: 1.7 * p },
      { x: l.x, y: l.y + 9, r: 26, tint: [1.0, 0.84, 0.6] as const, power: 0.9 * p },
    ]
  })
  if (!f.done('branded')) ls.push({ x: B.tub, y: -10, r: 96, tint: [0.75, 0.38, 0.16], power: RM ? 0.8 : 0.72 + 0.08 * Math.sin(f.T * 11) })
  const forge = f.act === 'iron.walk' ? kf(f.t, [[4.2, 0.45], [4.8, 1.2], [6, 0.9]]) : f.act === 'iron' ? 0.9 : 0.55
  ls.push({ x: B.forge, y: -48, r: 100, tint: [0.75, 0.38, 0.16], power: forge })
  if (f.dawn > 0.12) ls.push({ x: B.door + B.doorW / 2, y: -40, r: 300, tint: [0.5, 0.54, 0.66], power: clamp((f.dawn - 0.12) * 3) })
  // the moon in at the door at night: a cool edge on whoever is in the doorway
  else ls.push({ x: B.door + B.doorW / 2, y: -50, r: 90, tint: [0.55, 0.62, 0.86], power: 0.7 })
  return ls
}

let rimC: HTMLCanvasElement | null = null
/** The canvas the people are drawn on a second time for the rim light, cleared (none where there's no DOM). */
function rimCanvas(w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null
  if (!rimC || rimC.width !== w || rimC.height !== h) { rimC = document.createElement('canvas'); rimC.width = w; rimC.height = h }
  const g = rimC.getContext('2d', { willReadFrequently: true })
  if (!g) return null
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.clearRect(0, 0, w, h)
  g.imageSmoothingEnabled = false
  return rimC
}

/** Everything on a set at this moment. */
export function drawFrame(g: G, setId: SetId, c: Cam, idx: number, t: number, actDur: (id: string) => number, acts: Readonly<Record<string, Act>>, look: (who: string) => string, shake = { x: 0, y: 0 }, dry = false): F {
  const v = new View(g, c)
  v.ox = shake.x
  v.oy = shake.y
  const id = ACT_ORDER[idx] ?? ''
  const dawn = dawnAt(idx, t, actDur(id))
  const f = new F(v, setId, idx, t, look, dawn, acts)
  // the set (dry: only who is where, for the tests, nothing drawn)
  if (!dry) {
    drawSet(g, v, setId)
    const rc = rimCanvas(g.canvas.width, g.canvas.height)
    if (rc) { const rv = new View(rc.getContext('2d')!, c); rv.ox = v.ox; rv.oy = v.oy; f.rimView = rv }
  }
  if (setId === 'barn') {
    // the door out to the yard, grey and then light as the morning comes
    // (film round 8: moonlit at night, a shade over the barn's dark, so whoever stands in it or comes through it reads)
    if (!dry) {
      const k = clamp(dawn * 1.4)
      v.rect(B.door, -104, B.doorW, 70, mix(MOON_SKY, '#a8a8b0', k))
      v.rect(B.door, -34, B.doorW, 34, mix(MOON_YARD, '#4a5444', k))
    }
    // the rack loses its knives as they're taken
    if (f.done('barn.in') || (f.act === 'barn.in' && t > 0.95)) f.draw(-9, () => { v.rect(B.rack - 2, -100, 46, 70, WOOD.base); for (let x = B.rack; x < B.rack + 44; x += 12) v.rect(x - 2, -100, 1, 70, WOOD.seam); rackAt(v, B.rack, -96, 2) })
    hooks(f)
    bracken(f, B.door + B.doorW / 2, -2)
    tub(f)
    stool(f)
    loinAtPost(f)
    leader(f)
    extras(f)
    // the lanterns, swinging a little
    f.draw(-7, () => { for (const l of B.lamps) { v.rect(l.x, B.beam + 12, 1, l.y - B.beam - 12, IRON.dark); v.rect(l.x - 4, l.y + 3, 9, 12, '#2a2a30'); v.rect(l.x - 3, l.y + 5, 7, 8, FIRE.yellow); v.rect(l.x - 1, l.y + 6, 3, 6, FIRE.white) } })
  } else if (setId === 'post') {
    loinAtPost(f)
    leader(f)
  } else if (setId === 'pov') {
    // his father, on the hook, close: hanging just behind the leader's head and over it, his own head clear of the
    // mask (film round 7: "behind the leader's head", from where Loin is tied); off by the door's edge when the leader
    // isn't there and the door is what Loin is made to look at
    const behind = f.act !== 'barnaby.river'
    f.draw(-6, () => onHook(v, behind ? EYE_TUSKER.x : -120, hungPic('tusker', v.cam.z * 1.25, { opened: true }), behind ? EYE_TUSKER.top : -168))
  } else if (setId === 'yard') {
    yardScenery(f)
  } else if (setId === 'river' && dawn > 0.05) {
    // the grey over the river as over the yard: the same hour in every shot
    f.draw(-100, () => {
      dawnSky(v, dawn, 0, R.w, -260, -40)
      for (let x = 0; x < R.w; x += 2) v.rect(x, -54 - Math.round(Math.sin(x / 60) * 8 + Math.sin(x / 17) * 3), 2, 44, mix('#0e1810', '#34402e', clamp(dawn * 1.3)))
      for (const tx of [180, 470, 690]) { v.oval(tx, -96, 40, 30, mix('#0c160e', '#2a3424', clamp(dawn * 1.3))); v.rect(tx - 3, -70, 6, 30, '#1a140c') }
    })
  }
  stains(f, actDur)
  acts[id]?.world?.(f)
  if (dry) return f
  f.flush()
  // the light: lanterns in pools with a lit edge on whoever's in them, graded by the hour (night, the grey, the sun)
  const rim = f.rimView ? (f.rimView.g.canvas as HTMLCanvasElement) : null
  const grey = greyAt(dawn)
  // the grade by the hour, done on the light's own pixels (film round 11: one read and write of the frame, not two)
  const gk = dawn > 0.08 && setId !== 'barn' && setId !== 'post' ? clamp(1 - Math.abs(dawn - 0.4) * 2.4) * 0.8 : grey > 0 ? grey * 0.75 : 0
  const gw = dawn > 0.08 && setId !== 'barn' && setId !== 'post' && dawn > 0.6 ? (dawn - 0.6) * 1.4 : 0
  const whole = g.canvas.width === W && g.canvas.height === H
  const post = whole && (gk > 0 || gw > 0) ? (a: Uint8ClampedArray) => gradeData(a, gk, gw) : null
  if (setId === 'barn') {
    // the doorway keeps its own light (the moon, the grey, the day), but not whoever stands in it: they're lit as the
    // barn is, the door's light on their edge (film round 8: never black shapes on a black door)
    lightPass(v, [...barnLamps(f), ...f.lamps], inside(grey), clamp(dawn * 2.5), { x0: v.X(B.door), x1: v.X(B.door + B.doorW), y0: v.Y(-104), y1: v.Y(0) }, rim, post)
  } else if (setId === 'post') {
    const fl = RM ? 1 : 0.94 + 0.06 * Math.sin(t * 7.3)
    const low = (f.since('hours') ? 0.85 : 1) * (1 - 0.55 * grey)
    lightPass(v, [
      { x: 20, y: -110, r: 140, down: 1.5, tint: [1.0, 0.76, 0.48], power: 1.25 * low * fl },
      { x: -170, y: -48, r: 130, tint: [0.9, 0.4, 0.14], power: f.act === 'iron.walk' || f.act === 'iron' || f.act === 'iron.hold' ? 1.2 : 0.6 },
      ...(dawn > 0.3 ? [{ x: 200, y: -60, r: 420, tint: [0.42, 0.45, 0.55] as const, power: clamp((dawn - 0.3) * 3) }] : []),
    ], inside(grey), clamp(dawn * 2.5), undefined, rim, post)
  } else if (setId === 'pov') {
    lightPass(v, [{ x: -60, y: -150, r: 200, tint: [1.0, 0.8, 0.56], power: 0.7 }, POST_LAMP], [0.3 + dawn * 0.5, 0.3 + dawn * 0.5, 0.4 + dawn * 0.5], 1, undefined, rim, post)
  } else {
    const lamps: Lamp[] = []
    if (setId === 'lane' || setId === 'yard') for (const l of f.lamps) lamps.push(l)
    // moonlight out of doors: never so dark the riders go, cooling toward the grey, warm at the sun
    const night: readonly [number, number, number] = setId === 'lane' ? [0.56, 0.6, 0.82] : [0.42, 0.45, 0.66]
    const cool: readonly [number, number, number] = [0.66, 0.7, 0.84]
    const sun: readonly [number, number, number] = [1.06, 0.98, 0.88]
    const k1 = clamp(dawn / 0.45), k2 = clamp((dawn - 0.55) / 0.4)
    const amb: [number, number, number] = [0, 1, 2].map((i) => lerp(lerp(night[i]!, cool[i]!, k1), sun[i]!, k2)) as [number, number, number]
    lightPass(v, lamps, amb, clamp(dawn * 3), undefined, rim, post)
  }
  if (!whole) grade(g, gk, gw)
  // the film's bars
  g.fillStyle = '#000'
  g.fillRect(0, 0, W, BAR)
  g.fillRect(0, H - BAR, W, BAR)
  return f
}

/** The sky at an hour of the dawn (0 night, 0.5 the grey, 1 the sun up), from x0 to x1, top down to the horizon. */
export function dawnSky(v: View, dawn: number, x0: number, x1: number, top = -260, low = -20): void {
  const a = dawn < 0.5 ? mix('#141c34', '#6a7488', dawn / 0.5) : mix('#6a7488', '#8aa0bc', (dawn - 0.5) / 0.5)
  const b = dawn < 0.5 ? mix('#1c2644', '#b4b2b2', dawn / 0.5) : mix('#b4b2b2', '#f2c48c', clamp((dawn - 0.5) / 0.4))
  // a row every two world pixels: no bands to be seen
  for (let y = top; y < low; y += 2) v.rect(x0, y, x1 - x0, 2, mix(a, b, Math.pow((y - top) / (low - top), 1.4)))
}

const rgbs = new Map<string, readonly number[]>()
const rgbOf = (h: string): readonly number[] => {
  let c = rgbs.get(h)
  if (!c) { c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); rgbs.set(h, c) }
  return c
}
const hex2 = (n: number): string => (n < 16 ? '0' : '') + n.toString(16)
function mix(a: string, b: string, k: number): string {
  const A = rgbOf(a), Bc = rgbOf(b)
  return '#' + hex2(Math.round(lerp(A[0]!, Bc[0] ?? A[0]!, k))) + hex2(Math.round(lerp(A[1]!, Bc[1] ?? A[1]!, k))) + hex2(Math.round(lerp(A[2]!, Bc[2] ?? A[2]!, k)))
}

/**
 * Bracken across the barn door, lying the night through where she stopped, her chin on her paws: in every shot of the
 * door, inside and out. The riders step over her.
 */
function bracken(f: F, x: number, y: number): void {
  if (f.owns('bracken')) return
  brackenAt(f, x, y)
}
/** Bracken lying across the door, her head lifted `head` (0 down on her paws, 1 up) and her tail going `wag`. */
export function brackenAt(f: F, x: number, y: number, head = 0, wag = 0): void {
  const v = f.v
  f.draw(y - 3, () => {
    const u = Math.max(1, Math.round(v.cam.z * 2.4 * 2) / 2)
    const c = prop('bracken.lying', 0, 0, u)
    const X = Math.round(v.X(x) - c.width / 2), Y = Math.round(v.Y(y) - c.height + 1)
    // her head (the sprite's left ten units, facing left) drawn apart, up off her paws as far as she lifts it
    const cut = Math.round(10.2 * u), up = Math.round(head * 2.2 * u), tail = Math.round(19.6 * u)
    v.g.drawImage(c, cut, 0, tail - cut, c.height, X + cut, Y, tail - cut, c.height)
    v.g.drawImage(c, tail, 0, c.width - tail, c.height, X + tail, Y - Math.round(Math.max(0, wag) * 1.2 * u), c.width - tail, c.height)
    v.g.drawImage(c, 0, 0, cut, c.height, X, Y - up, cut, c.height)
    // her paws stay put on the boards under it
    if (up > 0) v.g.drawImage(c, 0, Math.round(26.4 * u), cut, Math.round(2 * u), X, Y + Math.round(26.4 * u), cut, Math.round(2 * u))
  })
}

/** The tub where they dragged it out at sunrise, on its side against the barn wall left of the door (where the yard
 * map has it in the morning). */
export const TUB_OUT = 2

/** The yard as the night leaves it: Loin's bike against the barn, the riders' bikes, the plough, the dead rider. */
function yardScenery(f: F): void {
  const v = f.v
  bracken(f, Y.door + Y.doorW / 2, -2)
  if (f.done('riders.go') && !f.owns('tub')) f.draw(-9, () => tubOver(v, TUB_OUT, 0))
  // the sky by the dawn: drawn over the set's night sky behind the hills, a smooth fall from top to the hills
  if (f.dawn > 0.05) {
    const k = clamp(f.dawn * 1.3)
    f.draw(-100, () => {
      dawnSky(v, f.dawn, 170, Y.w)
      for (let x = 170; x < Y.w; x += 2) v.rect(x, -40 - Math.round(Math.sin(x / 140) * 10 + Math.sin(x / 37) * 3), 2, 40, mix('#0e1810', '#3e4a3c', k))
      if (f.dawn > 0.6) v.oval(1250, -46 - (f.dawn - 0.6) * 80, 16, 16, '#ffe0a0')
      // the hedge again over the sky
      for (let x = 600; x < Y.w; x += 6) {
        if (x > Y.gate - 20 && x < Y.gate + 24) continue
        v.rect(x, -34 - ((x * 7) % 5), 7, 34, mix('#142414', '#2a3a24', k))
      }
      fieldGate(v, k)
    })
  }
  f.draw(-20, () => {
    const bk = bikePic(v.cam.z, false)
    v.g.drawImage(bk, Math.round(v.X(Y.bike) - bk.width / 2), Math.round(v.Y(0) - bk.height + 1))
  })
  // the plough, where Barnaby was tied
  if (!f.owns('plough')) f.draw(-10, () => plough(v, Y.plough, false, 0, f.done('barnaby.free')))
  // Barnaby, tied to it all night, and the one watching him
  if (!f.since('barnaby.yard') && f.since('tusker.in')) { tiedBarnaby(f, 0); guard(f) }
  // the riders' bikes, parked in the yard till they go
  if (!f.done('riders.go') && !f.owns('bikes')) f.draw(-12, () => {
    const bk = bikePic(v.cam.z, true)
    for (const [i, x] of PARKED.entries()) if (i !== DOWN || !f.done('barnaby.free')) v.g.drawImage(bk, Math.round(v.X(x) - bk.width / 2), Math.round(v.Y(-6) - bk.height))
  })
  // the dead rider's bike, on its side by the hedge
  if (f.done('barnaby.free')) f.draw(-11, () => {
    // (film round 8: one bike, on its side in the foot of the hedge, its frame between its wheels: squashed flatter,
    // its two wheels read as two bikes)
    // (film round 9: crashed, not parked: down on its side in the hedge's foot, its front end shoved up into the hedge
    // and the leaves over it, its back wheel up off the grass; never standing up on top of the hedge)
    const bk = bikePic(v.cam.z, true), h = Math.max(5, Math.round(bk.height * 0.42))
    const z = v.cam.z, bx = DEAD_BIKE.x, by = DEAD_BIKE.y
    v.oval(bx, by + 1, bk.width / z / 2 + 4, 2.4, '#1a2014')
    const g = v.g
    g.save()
    g.translate(Math.round(v.X(bx)), Math.round(v.Y(by)))
    g.rotate(-0.16)
    g.drawImage(bk, -Math.round(bk.width / 2), -h, bk.width, h)
    g.restore()
    // the hedge's leaves over its front wheel, where it went in
    const fx = bx + bk.width / z / 2 - 8
    for (const [dx, dy, r] of [[-2, -14, 6], [4, -10, 7], [9, -16, 5], [1, -5, 5]] as const) {
      v.oval(fx + dx, by + dy, r, r * 0.8, '#142414')
      v.oval(fx + dx - 1, by + dy - 1, r * 0.6, r * 0.45, '#1e3420')
    }
  })
  // the dead rider, where he fell, till they take him
  if (f.done('barnaby.free') && !f.done('riders.go') && !f.owns('dead')) f.draw(2, () => deadRider(f, DEAD.x, DEAD.y))
  if (f.done('barnaby.free')) f.draw(1, () => floorPool(v, DEAD.x + 10, DEAD.y + 3, 34, 1))
}

/** Where the riders' bikes stand in the yard, and the rider Barnaby kills falls. */
/** (Twelve, a bike's length apart so none overlaps another; the fifth is the one knocked over by the hedge when Barnaby
 * gets free, its rider dead.) */
export const PARKED: readonly number[] = Array.from({ length: 12 }, (_, i) => 300 + i * 88)
/** Which of the parked bikes is the dead rider's, knocked over. */
export const DOWN = 4
export const DEAD = { x: 600, y: 12 } as const
/** Where Barnaby sits tied at the plough all night, and the guard stands over him. */
export const TIED = { x: Y.plough - 16, y: 6 } as const
export const GUARD = { x: 640, y: 12 } as const
/** The dead rider's bike, on its side by the hedge. */
export const DEAD_BIKE = { x: 300 + DOWN * 88, y: -3 } as const
/** How far a body lying on its back or front is put down its depth row, so it lies on the ground, not over it. */
export const LIE = 7


/** The plough side on, pulled from the left; with `red`, its share red to the beam. */
export function plough(v: View, x: number, red: boolean, swing = 0, noShare = false): void {
  const beam = (x0: number, y0: number, x1: number, y1: number, w: number) => { v.line(x0, y0, x1, y1, NIGHT, w + 2); v.line(x0, y0, x1, y1, WOOD.dark, w) }
  const ox = x - 50
  const R2 = (px: number, py: number) => {
    // turned about the share's heel by `swing`
    const dx = px - (ox + 80), dy = py
    return [ox + 80 + dx * Math.cos(swing) - dy * Math.sin(swing), dx * Math.sin(swing) + dy * Math.cos(swing)] as const
  }
  const L = (a: readonly [number, number], b: readonly [number, number], w: number) => beam(a[0], a[1], b[0], b[1], w)
  // (film round 6: its front end down toward the ground, so it runs under Barnaby's chin, not into his mouth)
  L(R2(ox, -12), R2(ox + 78, -22), 5)
  L(R2(ox + 82, -8), R2(ox + 118, -52), 4)
  L(R2(ox + 76, -6), R2(ox + 108, -48), 4)
  L(R2(ox + 76, -22), R2(ox + 72, -4), 4)
  const share = [R2(ox + 52, 0), R2(ox + 74, -6), R2(ox + 82, 0)] as const
  if (!noShare) {
    v.tri(share.map(([a, b]) => [a, b - 1] as const), NIGHT)
    v.tri(share, IRON.light)
  }
  const mould = [R2(ox + 68, -2), R2(ox + 80, -18), R2(ox + 94, -20), R2(ox + 90, -4)] as const
  v.tri(mould, IRON.mid)
  if (red && !noShare) { const [a, b] = share; v.line(a[0], a[1] - 1, b[0], b[1] - 1, BLOOD.bright, 2); v.rect(share[0][0] + 6, -3, 6, 2, BLOOD.mid) }
}

/** Barnaby sat on the ground against the plough's beam, his hands tied behind him to it, `saw` working the rope. */
export function tiedBarnaby(f: F, saw: number, o: Partial<Pose> = {}): void {
  const s = Math.sin(saw * Math.PI * 2)
  f.fig('barnaby', 'barnaby', {
    x: TIED.x, y: TIED.y, view: 'side', face: -1, sink: 5.4, lean: -0.08 + s * 0.06, head: -0.1,
    legs: [{ a: 1.45, b: 0.15 }, { a: 1.35, b: 0.3 }], arms: [{ a: -0.6 + s * 0.15, b: -0.2 }, { a: -0.7 + s * 0.15, b: -0.2 }], ...o,
  }, TIED.y)
  f.draw(TIED.y + 0.2, () => { f.v.rect(TIED.x + 6, -22, 10, 2, '#c8b07a'); f.v.rect(TIED.x + 14, -26, 2, 6, '#c8b07a') })
}
/** The rider set to watch Barnaby. */
export function guard(f: F, o: Partial<Pose> = {}): void {
  const st = standLimbs(f.T + 5, RM)
  f.fig('guard', 'rider', { x: GUARD.x, y: GUARD.y, view: 'side', face: 1, ...st, ...o }, GUARD.y)
}

/** The rider Barnaby killed, on his back in the grass, his throat opened under the mask. */
export function deadRider(f: F, x: number, y: number, rot = -Math.PI / 2, twitch = 0): void {
  const v = f.v
  f.fig('dead', 'rider', { x, y: y + LIE, view: 'side', face: -1, rot: rot + twitch * 0.05, marks: ['throat', 'gore'], legs: [{ a: 0.3 + twitch * 0.3, b: 0.4 }, { a: 0.1, b: 0.2 }], arms: [{ a: 1.4, b: 0.3 }, { a: 0.8, b: 0.4 }] }, y)
  void v
}

export const hold = (k: number): number => k

export { canvas, wobble, RM }
