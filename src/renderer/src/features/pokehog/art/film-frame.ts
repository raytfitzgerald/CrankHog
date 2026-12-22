// One frame of the night's film: what an act puts on a set at a moment, over what the night has left there (the
// scenery: whoever is on the hooks, the blood on the boards, Loin at the post, the tub, the fire, the lanterns), all
// worked out from where the night is (the act and the seconds into it), so a reload at any act draws the same frame.

import { C, type CastDef } from './cast'
import { H, W } from './grid'
import { canvas, FIRE, hanging, IRON, somethingSmall, TUSKER, WOOD } from './stills'
import { prop } from './props'
import {
  BAR, BLOOD, clamp, drawDrops, floorPool, kf, type Lamp, lerp, lightPass, NIGHT, type Placed, type Pose, puppet, RM, run, type Spray, standLimbs, U0, View,
  wisps, wobble, zStep, type Cam, grade, type G,
} from './film-kit'
import { B, bikePic, chain, drawSet, R, rackAt, type SetId, tubAt, Y } from './film-sets'

export interface Shot {
  set: SetId
  /** Seconds. The act's last shot is held after its end, under the line. */
  dur: number
  /** The camera, `k` the shot's eased progress (0 to 1) and `t` its seconds. */
  cam: (k: number, t: number) => Cam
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
  const hit = hungCache.get(key)
  if (hit) return hit
  if (hungCache.size > 40) hungCache.clear()
  const def = who === 'tusker' ? TUSKER : (C.marjoram as CastDef)
  const c = hanging(def, { u, opened: o.opened, scalded: o.scalded, seed: who === 'tusker' ? 3 : 5 })
  hungCache.set(key, c)
  return c
}
/** The small bundle in its sacking: small, a child's size and no more, never anything shown of what's in it. */
export function smallPic(z: number): HTMLCanvasElement {
  const u = uAt(z * 0.58)
  const key = `small|${u}`
  const hit = hungCache.get(key)
  if (hit) return hit
  const c = somethingSmall(u)
  hungCache.set(key, c)
  return c
}
/** Where the head's foot is on a hung picture, as a share of its height (the drips run on below it). */
export const HEAD_AT = 37 / 53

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
  'barnaby.fights', 'barnaby.river', 'river.after', 'iron.walk', 'iron', 'iron.hold', 'branded', 'handkerchief', 'riders.go', 'crate',
]
const at = (id: string): number => ACT_ORDER.indexOf(id)

/** Loin at the post, side on, in the barn: in front of it, facing down the barn toward the hooks and the door. */
export const LOIN = { x: B.post + 14, y: 2 } as const
/** Where the leader stands to ask Marjoram, and she stands, by the tub. */
export const LEADER_ASKS = 706
export const MARJORAM_AT = 760

/** The rider holding Loin's head up, behind the post. */
export const HOLDER = { x: B.post - 20, y: -2 } as const

/** How grey the light is, from the night (0) through the grey (about 0.5) to the sun up (1), at an act's start. */
const DAWN: Readonly<Record<string, number>> = { 'barnaby.free': 0.12, 'barnaby.fights': 0.22, 'barnaby.river': 0.3, 'river.after': 0.38, 'iron.walk': 0.45, 'iron': 0.48, 'iron.hold': 0.5, 'branded': 0.52, 'handkerchief': 0.55, 'riders.go': 0.62, 'crate': 0.95 }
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
  readonly people = new Map<string, { who: string; pose: Pose; z: number }>()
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
    this.people.set(id, { who: typeof who === 'string' ? who : who.name ?? '', pose: p, z })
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
  if (f.done('iron') || (f.act === 'iron' && f.t > 4.6)) m.push('brand')
  return m
}

/** Loin at the post: tied, held, hurt, as the night has him, moved by the act. */
function loinAtPost(f: F): void {
  if (!f.done('loin.tied') && f.act !== 'loin.tied') return
  if (f.act === 'loin.tied' && f.t < 3.2) return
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
    // the rope round him and the post, three turns, his arms behind
    f.draw(LOIN.y + 0.5, () => {
      for (const ry of [-30, -40]) {
        f.v.rect(B.post - 10, ry, 34, 3, '#c8b07a')
        f.v.rect(B.post - 10, ry + 2, 34, 1, '#8a7040')
        for (let x = B.post - 8; x < B.post + 24; x += 5) f.v.rect(x, ry, 2, 1, '#9a8050')
      }
    })
    if (held && !f.owns('holder')) holder(f)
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
      const y = f.v.cam.z
      void y
      f.fig('holder', 'rider', { x: 22, y: -6, view: 'front', face: 1, arms: [{ a: 0.2, b: 0.3 }, { a: 0.3, b: 0.4 }], reach: [null, { x: 6, y: -66 + (over.head ?? 0) * 8 }] }, -6)
    }
  }
}

/** The rider behind the post, a fist in Loin's neck, side on in the barn. */
export function holder(f: F, pull = 0): void {
  const p = f.placed
  void p
  f.fig('holder', 'rider', {
    x: HOLDER.x, y: HOLDER.y, view: 'side', face: 1, lean: 0.05 - pull * 0.1, arms: [{ a: 0.8, b: 0.4 }, { a: 0.2, b: 0.3 }],
    reach: [{ x: LOIN.x - 5 - pull * 3, y: -62 + pull * 2 }, null], legs: [{ a: 0.12, b: 0 }, { a: -0.12, b: 0 }],
  }, HOLDER.y)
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
  if (tz && !f.owns('tusker')) f.draw(-6, () => onHook(v, B.hooks[0], hungPic('tusker', v.cam.z, { opened: tz === 'opened' }), B.hookY, sway))
  if (mz && !f.owns('marjoram')) f.draw(-6, () => onHook(v, B.hooks[1], hungPic('marjoram', v.cam.z, { opened: true, scalded: true }), B.hookY, -sway))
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
  if (!f.owns('r10')) f.fig('r10', 'rider', { x: B.rack + 26, y: -6, view: 'side', face: -1, legs: st.legs, arms: [{ a: 0.3, b: 0.4 }, { a: 0.2, b: 0.3 }], hold: [f.done('barn.in') ? 'knife' : null, null] }, -6)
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
  // sat down on the stool, his knees out in front of him and his boots on the floor, the stool's legs showing under him
  return {
    x, y: 6, view: 'side', face, sink: SAT, lean: -0.04 + Math.sin(t * 1.3) * 0.01, head: 0.04,
    legs: [{ a: 1.3, b: 1.3 }, { a: 1.2, b: 1.2 }], arms: [{ a: 0.9, b: 0.5 }, { a: 0.8, b: 0.6 }], ...o,
  }
}
/** The leader part way between standing (0) and sat on the stool (1). */
export function sitting(k: number): Partial<Pose> {
  return { sink: SAT * k, legs: [{ a: 1.3 * k, b: 1.3 * k }, { a: 1.2 * k, b: 1.2 * k }] }
}
/** How far the leader's hips go down to sit on the stool. */
export const SAT = 4

function stool(f: F): void {
  if (f.owns('stool') || !f.done('stool') || f.since('iron.walk')) return
  f.draw(6.5, () => {
    const v = f.v, x = B.stool
    // a milking stool wider than his coat, sticking out behind him, splay-legged, so he reads as sat on it
    v.rect(x - 8, -14, 34, 4, '#120a06')
    v.rect(x - 7, -13, 32, 3, '#b08454')
    v.rect(x - 7, -10, 32, 1, '#5a3a22')
    for (const [dx, sl] of [[-4, -2], [22, 2]] as const) v.line(x + dx, -10, x + dx + sl, 6, '#5a3a22', 2)
  })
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
  return [lerp(0.2, 0.62, grey), lerp(0.2, 0.65, grey), lerp(0.34, 0.74, grey)]
}

/** The barn's light: a lantern over each place things happen (lower in the hours, guttering in the grey), the fire under
 * the tub, the forge, the grey coming in at the door. */
function barnLamps(f: F): Lamp[] {
  const grey = greyAt(f.dawn)
  const low = (f.since('hours') ? 0.88 : 1) * (1 - 0.6 * grey)
  const fl = RM ? 1 : 0.94 + 0.06 * Math.sin(f.T * 7.3) * Math.sin(f.T * 2.9 + 1)
  const ls: Lamp[] = B.lamps.map((l, i) => ({ x: l.x, y: l.y + 30, r: 158, tint: [1.0, 0.74, 0.46] as const, power: low * (i % 2 ? fl : 2 - fl) }))
  if (!f.done('branded')) ls.push({ x: B.tub, y: -10, r: 150, tint: [0.8, 0.36, 0.12], power: RM ? 1 : 0.9 + 0.1 * Math.sin(f.T * 11) })
  const forge = f.act === 'iron.walk' ? kf(f.t, [[4.2, 0.6], [4.8, 1.7], [6, 1.2]]) : f.act === 'iron' ? 1.1 : 0.55
  ls.push({ x: B.forge, y: -48, r: 130, tint: [0.8, 0.36, 0.12], power: forge })
  if (f.dawn > 0.12) ls.push({ x: B.door + B.doorW / 2, y: -40, r: 300, tint: [0.5, 0.54, 0.66], power: clamp((f.dawn - 0.12) * 3) })
  return ls
}

let rimC: HTMLCanvasElement | null = null
/** The canvas the people are drawn on a second time for the rim light, cleared (none where there's no DOM). */
function rimCanvas(w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null
  if (!rimC || rimC.width !== w || rimC.height !== h) { rimC = document.createElement('canvas'); rimC.width = w; rimC.height = h }
  const g = rimC.getContext('2d')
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
    if (dawn > 0.05 && !dry) {
      const k = clamp(dawn * 1.4)
      v.rect(B.door, -104, B.doorW, 70, mix('#141c34', '#a8a8b0', k))
      v.rect(B.door, -34, B.doorW, 34, mix('#18221e', '#4a5444', k))
    }
    // the rack loses its knives as they're taken
    if (f.done('barn.in') || (f.act === 'barn.in' && t > 1.4)) f.draw(-9, () => { v.rect(B.rack - 2, -100, 46, 70, WOOD.base); for (let x = B.rack; x < B.rack + 44; x += 12) v.rect(x - 2, -100, 1, 70, WOOD.seam); rackAt(v, B.rack, -96, 2) })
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
    // his father, on the hook at the edge of the door, close
    f.draw(-6, () => onHook(v, -120, hungPic('tusker', v.cam.z * 1.25, { opened: true }), -168))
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
  if (setId === 'barn') {
    const dx = v.X(B.door), dx1 = v.X(B.door + B.doorW), dy = v.Y(-104), dy1 = v.Y(0)
    lightPass(v, barnLamps(f), inside(grey), clamp(dawn * 2.5), dawn > 0.05 ? (x, y) => x >= dx && x < dx1 && y >= dy && y < dy1 : undefined, rim)
  } else if (setId === 'post') {
    const fl = RM ? 1 : 0.94 + 0.06 * Math.sin(t * 7.3)
    const low = (f.since('hours') ? 0.85 : 1) * (1 - 0.55 * grey)
    lightPass(v, [
      { x: 30, y: -100, r: 170, tint: [1.0, 0.76, 0.48], power: low * fl },
      { x: -170, y: -48, r: 130, tint: [0.9, 0.4, 0.14], power: f.act === 'iron.walk' || f.act === 'iron' || f.act === 'iron.hold' ? 1.2 : 0.6 },
      ...(dawn > 0.3 ? [{ x: 200, y: -60, r: 420, tint: [0.42, 0.45, 0.55] as const, power: clamp((dawn - 0.3) * 3) }] : []),
    ], inside(grey), clamp(dawn * 2.5), undefined, rim)
  } else if (setId === 'pov') {
    lightPass(v, [{ x: -60, y: -150, r: 200, tint: [1.0, 0.8, 0.56], power: 0.7 }], [0.3 + dawn * 0.5, 0.3 + dawn * 0.5, 0.4 + dawn * 0.5], 1)
  } else {
    const lamps: Lamp[] = []
    if (setId === 'lane' || setId === 'yard') for (const l of f.lamps) lamps.push(l)
    // moonlight out of doors: never so dark the riders go, cooling toward the grey, warm at the sun
    const night: readonly [number, number, number] = setId === 'lane' ? [0.56, 0.6, 0.82] : [0.42, 0.45, 0.66]
    const cool: readonly [number, number, number] = [0.66, 0.7, 0.84]
    const sun: readonly [number, number, number] = [1.06, 0.98, 0.88]
    const k1 = clamp(dawn / 0.45), k2 = clamp((dawn - 0.55) / 0.4)
    const amb: [number, number, number] = [0, 1, 2].map((i) => lerp(lerp(night[i]!, cool[i]!, k1), sun[i]!, k2)) as [number, number, number]
    lightPass(v, lamps, amb, clamp(dawn * 3), undefined, rim)
  }
  if (dawn > 0.08 && setId !== 'barn' && setId !== 'post') grade(g, clamp(1 - Math.abs(dawn - 0.4) * 2.4) * 0.8, dawn > 0.6 ? (dawn - 0.6) * 1.4 : 0)
  else if (grey > 0) grade(g, grey * 0.75)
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

function mix(a: string, b: string, k: number): string {
  const A = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), Bc = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16))
  return '#' + A.map((x, i) => Math.round(lerp(x, Bc[i] ?? x, k)).toString(16).padStart(2, '0')).join('')
}

/**
 * Bracken across the barn door, lying the night through where she stopped, her chin on her paws: in every shot of the
 * door, inside and out. The riders step over her.
 */
function bracken(f: F, x: number, y: number): void {
  const v = f.v
  f.draw(y - 3, () => {
    const c = prop('bracken.lying', 0, 0, Math.max(1, Math.round(v.cam.z * 2.4 * 2) / 2))
    v.g.drawImage(c, Math.round(v.X(x) - c.width / 2), Math.round(v.Y(y) - c.height + 1))
  })
}

/** The tub where they dragged it out at sunrise, on its side against the barn wall. */
export const TUB_OUT = Y.door + Y.doorW + 8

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
    for (const x of PARKED) v.g.drawImage(bk, Math.round(v.X(x) - bk.width / 2), Math.round(v.Y(-6) - bk.height))
  })
  // the dead rider's bike, on its side by the hedge
  if (f.done('barnaby.free')) f.draw(-11, () => { const bk = bikePic(v.cam.z, true); placePic(v, bk, DEAD_BIKE.x, DEAD_BIKE.y, -1.45, 0.5, 1) })
  // the dead rider, where he fell, till they take him
  if (f.done('barnaby.free') && !f.done('riders.go') && !f.owns('dead')) f.draw(2, () => deadRider(f, DEAD.x, DEAD.y))
  if (f.done('barnaby.free')) f.draw(1, () => floorPool(v, DEAD.x + 10, DEAD.y + 3, 34, 1))
}

/** Where the riders' bikes stand in the yard, and the rider Barnaby kills falls. */
export const PARKED = [250, 334, 418, 502, 586] as const
export const DEAD = { x: 600, y: 12 } as const
/** Where Barnaby sits tied at the plough all night, and the guard stands over him. */
export const TIED = { x: Y.plough - 16, y: 6 } as const
export const GUARD = { x: 640, y: 12 } as const
/** The dead rider's bike, on its side by the hedge. */
export const DEAD_BIKE = { x: 652, y: -14 } as const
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
  L(R2(ox, -26), R2(ox + 78, -22), 5)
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
