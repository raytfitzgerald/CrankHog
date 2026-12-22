// pokeHog's live stage: Chapter 4's night in the barn, acted out in the game's own style (December 2026, Ray: "get rid
// of all the face close up shots in the family butcher scenes and make it more action and less still frames please",
// "kind of like how we had it in the mock up but better", and before that "this is supposed to be very explicit so
// make sure it is. thats the point of the 18+ warning"). The barn from above on the 480 x 270 grid, with the yard,
// the plough, the field and the river at the bend out of its door (the world's `lowfield.barn.night`), and the cast's
// own sprites acting on it: dragged, struck, cut, hung, held under; blood that's thrown, runs, pools and stays; the
// camera going where it happens and always back to Loin at the post; a shake on the blows; the lantern and the fire
// flickering. Sir Loin's family are pigs, killed the way a farm kills pigs, shown in full. Hester is a child and never
// on the stage: her picture is the still of her running, and afterwards only something small under sacking.
//
// The script's `act` steps name the acts here (ACTS), in the story's order (ORDER). An act is a list of timed changes
// to the stage; what it leaves stays, so `set(at)` puts the stage as it stood when an act ended by doing every act up
// to it at once (a reload into the night). Under Reduce Motion nothing shakes, flashes or flickers.

import { MAPS } from '@core/campaign'
import { animal, bike as drawBike, C, sprite, withGrid, type CastDef, type SpriteDir } from './cast'
import { H, S, W } from './grid'
import { oval } from './paint'
import { prop } from './props'
import {
  bayer, BLOOD, BURN, canvas, dith, FIRE, gash, GLOVE, glow, hanging, IRON, line, pool, rect, rnd, scald, SCALD, somethingSmall,
  splat, stained, TUSKER, WOOD,
} from './stills'
import { drawMap } from './tiles'

type G = CanvasRenderingContext2D
type Face = 'down' | 'left' | 'up' | 'right'
interface P { readonly x: number; readonly y: number }

/**
 * The hung body's art: drawn on the living cast's own scale (round 24: at the stills' scale it stood half as tall again
 * as the riders), one art pixel a stage pixel, so hanging it is about as long as anyone standing (53 px with what drips
 * off it, against a rider's 45); and its height where there's no canvas to measure (the tests).
 */
const HUNG_U = 1
const HUNG_H = 53
/** Where the hung body's heels go when it's all the way up: this far over the floor under the hook. */
const HANG_UP = 62
/** From the middle of a body on the floor to its heels (and its head), along it. */
const heelLen = (h: number): number => h / 2 - 6
/** The family, whose sprites get a rim of lamplight; and its colour. */
const VICTIMS = new Set(['loin', 'tusker', 'marjoram', 'barnaby'])
const RIM = '#ffdca0'

const RM = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

// ---------------- the set: where everything is, in the stage's pixels ----------------

/** Loin's feet at the post, facing the door. */
const POST: P = { x: 288, y: 140 }
/**
 * The rider who holds Loin's head up: beside the post and a step behind it, his arm round to the back of Loin's neck,
 * so Loin stays in full view (never a figure over him: he's the player's eyes).
 */
const HOLDER: P = { x: 258, y: 134 }
/** The leader's stool, in front of the post. */
const STOOL: P = { x: 288, y: 200 }
/**
 * The block, to the left of the post, where Tusker is held down; and where he kneels at it, behind it, so he's held
 * over it with his face to us (round 23), the holder on his right and the one with the knife and the cleaver on his left.
 */
const BLOCK: P = { x: 204, y: 170 }
const KNEEL: P = { x: BLOCK.x, y: BLOCK.y - 14 }
const BLOCK_HOLDER: P = { x: BLOCK.x + 30, y: BLOCK.y - 16 }
const BLOCK_KILLER: P = { x: BLOCK.x - 27, y: BLOCK.y - 10 }
/** Where he falls, off the front of the block, and lies till they take him by the heels. */
const FALLEN: P = { x: BLOCK.x - 4, y: BLOCK.y + 20 }
/** The floor under the hooks, and the hooks, from the roof beam across the barn in front of the post, either side of the door. */
const HOOK_Y = 232
const HOOK = { first: 226, next: 350, last: 398, spare: 446 } as const
/** The scalding tub, on its bricks with the fire under it, at the back on the right. */
const TUB: P = { x: 432, y: 100 }
/** The middle of the doorway, and just out of it. */
const DOOR: P = { x: 288, y: 270 }
const OUT: P = { x: 288, y: 302 }
/** Loin's bike against the barn, the crate on its back. */
const BIKE: P = { x: 372, y: 306 }
/** The plough in the yard, where Barnaby's tied. */
const PLOUGH: P = { x: 168, y: 392 }
/** The plough's own box (its share to its handles' tops), for the tests: nobody stands on it. */
export const PLOUGH_BOX = { l: PLOUGH.x - 24, r: PLOUGH.x + 31, t: PLOUGH.y - 17, b: PLOUGH.y + 3 } as const
/** The lane away from the yard, off to the left and out of sight: ridden side on, so a bike always reads as a bike. */
const LANE: readonly P[] = [{ x: 210, y: 330 }, { x: 72, y: 336 }, { x: -70, y: 340 }]
/** The gate in the hedge, and the bend in the river where they hold Barnaby under. */
const GATE: P = { x: 312, y: 420 }
const BEND: P = { x: 330, y: 500 }
/**
 * The riders' bikes in the yard, one for each who rides away (round 25: rows of them a bike's length apart still made a
 * knot of wheels as they got on, and the file rode over Loin's bike against the barn). Two rows with a clear road
 * between them (CHANNEL): along the barn wall either side of the door, and along the hedge; every bike a good bike's
 * width from the next, so whoever stands at his own is never stood in another. The first is the lamp rider's, nearest
 * the lane; the barn wall left of the door is kept for the tub they drag out at the end.
 */
const PARKED: readonly (readonly [number, number, Face])[] = [
  [164, 304, 'left'], [100, 304, 'left'], [40, 304, 'left'], [36, 404, 'left'],
  [428, 304, 'left'], [484, 304, 'left'], [540, 304, 'left'],
  [364, 404, 'left'], [424, 404, 'left'], [484, 404, 'left'], [544, 404, 'left'],
]
/** The road through the yard between the rows of bikes, out along the lane: walked to the bikes and ridden away on. */
export const CHANNEL_Y = 348
/** Where the riders are gone, off the lane's end. */
const LANE_END = -30
/** A bike parked in the yard, as the tests see it: its middle and how it stands. */
export const PARKED_BIKES: readonly P[] = PARKED.map(([x, y]) => ({ x, y }))
/** Loin's bike against the barn, for the tests: nobody stands in it or rides over it. */
export const LOIN_BIKE: P = BIKE
/** Where they leave the scalding tub, on its side in the yard by the barn wall, left of the door, as the morning finds it. */
export const TUB_LEFT: P = { x: 232, y: 300 }
/**
 * The bike of the rider Barnaby kills at the plough, which nobody rides away: on its side in the grass by the hedge
 * where it went down, as the morning finds it by the fence (round 24: it stood upright mid yard till sunrise).
 */
export const DEAD_BIKE: P = { x: 112, y: 404 }
/** The forge by Barnaby's bench, its coals up all night, where the iron is heated (round 24: the line says a forge). */
export const FORGE: P = { x: 512, y: 104 }
/**
 * The lanterns: the one on its wire over the post, one hung over the block and one over the hooks by the door, so every
 * kill is done in a pool of light and the dark only frames it (the tub has its fire).
 */
const LANTERNS: readonly P[] = [{ x: POST.x + 22, y: POST.y - 52 }, { x: BLOCK.x + 8, y: BLOCK.y - 64 }, { x: 258, y: HOOK_Y - 58 }]

// ---------------- the people ----------------

/** `tipped`: the scalding tub on its side, kicked over and dragged out (round 25). `body`: a dead weight on the floor, drawn as the hung body laid along it (round 23), turned by `rot` (heels that way). */
type Pose = 'stand' | 'kneel' | 'sit' | 'crouch' | 'lie' | 'hang' | 'tub' | 'swim' | 'ride' | 'body' | 'gone' | 'tipped'
type Hold = 'club' | 'knife' | 'knife.wet' | 'cleaver' | 'iron' | 'iron.hot' | 'stool' | 'bundle' | 'cloth' | 'share' | 'lamp' | 'glove' | null

interface Fig {
  id: string
  look: string
  x: number
  y: number
  dir: Face
  pose: Pose
  /** Lifted off the floor (carried), pixels. */
  z: number
  /** Turned about the feet (a fall): a quarter turn lies them down. */
  rot: number
  marks: string[]
  hold: Hold
  /** The held thing's angle: 0 up, a quarter turn pointing ahead. */
  swing: number
  /** How hard they're fighting: a jitter and their feet going. */
  fight: number
  /** Seconds of a blow's flash left, and its knock. */
  hit: number
  /** Arms going (in the tub, in the river), 0 to 1. */
  thrash: number
  /** In the tub or the river: how far under, pixels. */
  sink: number
  alpha: number
  /** What hangs: which body (`tusker`, `tusker.open`, `marjoram`, `bundle`), and how far it's been hauled up (0 to 1). */
  hung: string
  lift: number
  /** Walking: the distance walked, for the step frames, and whether they moved this frame. */
  walked: number
  moved: boolean
  /** A nod, a jerk of the head: pixels down for a moment. */
  bob: number
}

const fig = (id: string, look: string, x: number, y: number, dir: Face, more: Partial<Fig> = {}): Fig => ({
  id, look, x, y, dir, pose: 'stand', z: 0, rot: 0, marks: [], hold: null, swing: 0, fight: 0, hit: 0, thrash: 0, sink: 0,
  alpha: 1, hung: '', lift: 1, walked: 0, moved: false, bob: 0, ...more,
})

/** The night's people as they stand when the barn comes up: Loin in the door between two of them, the rest about the place. */
function cast(): Fig[] {
  return [
    fig('loin', 'loin', 288, 318, 'up', { fight: 1 }),
    fig('r1', 'rider', 266, 320, 'up'),
    fig('r2', 'rider', 310, 320, 'up'),
    fig('leader', 'leader', 330, 340, 'up'),
    // stoking the fire under the tub; at the rack, lifting the long knives down
    fig('r3', 'rider', 410, 132, 'up'),
    fig('r4', 'rider', 72, 66, 'up'),
    fig('r5', 'rider', 132, 214, 'right'),
    fig('r9', 'rider', 470, 196, 'left'),
    // out in the yard with Tusker and Marjoram, and the one with the lamp on his bike
    fig('tusker', 'tusker', 236, 360, 'up', { fight: 0.6 }),
    fig('r6', 'rider', 204, 360, 'up'),
    fig('r7', 'rider', 268, 360, 'up'),
    fig('r8', 'rider', 236, 392, 'up'),
    fig('marjoram', 'marjoram', 330, 372, 'up'),
    fig('r11', 'rider', 352, 372, 'left'),
    // Barnaby tied at the plough all night, sat against it, listening; one of them stood over him
    fig('barnaby', 'barnaby', PLOUGH.x + 14, PLOUGH.y + 4, 'up', { pose: 'sit' }),
    fig('r10', 'rider', PLOUGH.x + 46, PLOUGH.y + 2, 'left'),
  ]
}

/** Who's who in the cast: Tusker without his cane or cap. */
function defOf(look: string): CastDef {
  if (look === 'tusker') return TUSKER
  return (C[look] ?? C.loin) as CastDef
}

// ---------------- blood and the rest that stays ----------------

interface Pool { x: number; y: number; rx: number; ry: number; grow: number; k: number }
interface Drop { x: number; y: number; z: number; vx: number; vy: number; vz: number; col: string; size: number }
interface Puff { x: number; y: number; t: number; life: number; vx: number; vy: number; r: number; col: string }

/** The floor's gutter: under the hooks, then out through the door into the yard. */
const GUTTER: readonly P[] = [{ x: 160, y: HOOK_Y + 9 }, { x: 424, y: HOOK_Y + 9 }]
const GUTTER_OUT: readonly P[] = [{ x: 294, y: HOOK_Y + 9 }, { x: 294, y: 300 }, { x: 282, y: 330 }]

// ---------------- acts: timed changes to the stage ----------------

interface Op { at: number; dur: number; fx?: boolean; run: (s: NightStage, k: number) => void; done?: boolean; cam?: P }

/**
 * Under Reduce Motion the camera never eases, and it never hops after a walker either (round 23: it cut every time its
 * target moved, 30 to 60 px at a time): an act's camera targets that sit within a dead zone of the first are one
 * framing, their middle, cut to once; a target outside it starts the next framing. Returns when to cut, and where.
 */
export function rmCuts(cams: readonly { at: number; x: number; y: number }[], w = W * 0.3, h = (H - 86) * 0.3): { at: number; x: number; y: number }[] {
  const out: { at: number; x: number; y: number; n: number; x0: number; y0: number }[] = []
  for (const c of [...cams].sort((a, b) => a.at - b.at)) {
    const cur = out.at(-1)
    if (cur && Math.abs(c.x - cur.x0) <= w && Math.abs(c.y - cur.y0) <= h) {
      cur.n++
      cur.x += (c.x - cur.x) / cur.n
      cur.y += (c.y - cur.y) / cur.n
    } else out.push({ at: c.at, x: c.x, y: c.y, n: 1, x0: c.x, y0: c.y })
  }
  return out.map(({ at, x, y }) => ({ at, x, y }))
}

const ease = (k: number): number => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2)
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k
const faceOf = (dx: number, dy: number, was: Face): Face => {
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return was
  return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'
}

/** An act as it's put together: the changes, and where each person will be once the ones before have happened. */
class Plan {
  ops: Op[] = []
  private pos = new Map<string, P>()
  constructor(private readonly s: NightStage) {}
  where(id: string): P {
    const f = this.s.fig(id)
    return this.pos.get(id) ?? { x: f.x, y: f.y }
  }
  add(at: number, dur: number, run: (s: NightStage, k: number) => void, fx = false): void {
    this.ops.push({ at, dur, run, fx })
  }
  /** Snaps some of someone's state at a moment. */
  set(at: number, id: string, patch: Partial<Fig>): void {
    if (patch.x !== undefined || patch.y !== undefined) {
      const w = this.where(id)
      this.pos.set(id, { x: patch.x ?? w.x, y: patch.y ?? w.y })
    }
    this.add(at, 0, (s) => Object.assign(s.fig(id), patch))
  }
  /** Walks (or is dragged) through points at a speed, facing the way they go unless `face` holds them; returns when they get there. */
  walk(at: number, id: string, pts: readonly P[], speed = 40, face?: Face): number {
    let t = at
    let from = this.where(id)
    for (const to of pts) {
      const d = Math.hypot(to.x - from.x, to.y - from.y)
      const dur = d / speed
      const a = from, b = to
      const dir = face ?? faceOf(b.x - a.x, b.y - a.y, 'down')
      this.add(t, dur, (s, k) => { const f = s.fig(id); f.x = lerp(a.x, b.x, k); f.y = lerp(a.y, b.y, k); if (dur > 0) f.dir = dir })
      t += dur
      from = to
    }
    this.pos.set(id, from)
    return t
  }
  /** A number of someone's eased from what it is to `to`. */
  tween(at: number, dur: number, id: string, key: 'z' | 'rot' | 'swing' | 'fight' | 'thrash' | 'sink' | 'alpha' | 'lift' | 'bob', to: number, curve = ease): void {
    let from: number | null = null
    this.add(at, dur, (s, k) => { const f = s.fig(id); if (from === null) from = f[key]; f[key] = lerp(from, to, curve(k)) })
  }
  /** A number of the stage's eased from what it is to `to`. */
  stage(at: number, dur: number, key: 'tied' | 'gutter' | 'gloves' | 'held' | 'lantern' | 'dawn' | 'sun' | 'ironHeat' | 'grief' | 'fireOut', to: number): void {
    let from: number | null = null
    this.add(at, dur, (s, k) => { if (from === null) from = s[key]; s[key] = lerp(from, to, ease(k)) })
  }
  mark(at: number, id: string, ...marks: string[]): void {
    this.add(at, 0, (s) => { const f = s.fig(id); f.marks = [...new Set([...f.marks, ...marks])] })
  }
  /** The camera goes to frame a point (eased, at `rate`). */
  cam(at: number, x: number, y: number, rate = 2.4): void {
    this.ops.push({ at, dur: 0, run: (s) => { s.camTo = { x, y }; s.camRate = rate }, cam: { x, y } })
  }
  /** The camera there at once, as the act starts (a cut on the line between acts). */
  cut(at: number, x: number, y: number): void {
    this.ops.push({ at, dur: 0, run: (s) => { s.cam = { x, y }; s.camTo = { x, y } }, cam: { x, y } })
  }
  /** The camera back on Loin at the post. */
  home(at: number, rate = 2.4): void {
    this.cam(at, POST.x, POST.y + 6, rate)
  }
  shake(at: number, amp: number, dur = 0.3): void {
    this.add(at, 0, (s) => { if (!RM && !s.instant) { s.shakeAmp = Math.max(s.shakeAmp, amp); s.shakeFor = Math.max(s.shakeFor, dur) } }, true)
  }
  flash(at: number, col: string, a = 0.45): void {
    this.add(at, 0, (s) => { if (!RM && !s.instant) s.flash = { col, a } }, true)
  }
  /** Blood thrown from (x, y) at height z, toward (dx, dy): drops that fly and land, and stay where they land. */
  spray(at: number, x: number, y: number, z: number, dx: number, dy: number, n: number, force: number, seed: number): void {
    this.add(at, 0, (s) => s.spray(x, y, z, dx, dy, n, force, seed))
  }
  /** A pool spreading from (x, y) to its size over `grow` seconds, and staying. */
  pool(at: number, x: number, y: number, rx: number, ry: number, grow: number): void {
    this.add(at, 0, (s) => s.pools.push({ x, y, rx, ry, grow, k: s.instant ? 1 : 0 }))
  }
  /** A smear along the floor from a to b (a body dragged through it), drawn as it goes. */
  smear(at: number, dur: number, a: P, b: P, w = 5): void {
    let last = 0
    this.add(at, dur, (s, k) => {
      const g = s.stains
      if (!g) return
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
      for (let t = last; t <= k; t += 1 / len) {
        const wob = Math.sin(t * len * 0.15) * 2 + Math.sin(t * len * 0.37) * 1.2
        const nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len
        const x = lerp(a.x, b.x, t) + nx * wob, y = lerp(a.y, b.y, t) + ny * wob
        const ww = w * (0.6 + 0.4 * Math.abs(Math.sin(t * len * 0.09)))
        for (let i = -ww / 2; i < ww / 2; i++) {
          const px = Math.round(x + nx * i), py = Math.round(y + ny * i)
          if (bayer(px, py) < 0.85 - Math.abs(i) / ww) rect(g, px, py, 1, 1, Math.abs(i) < ww / 4 ? BLOOD.mid : BLOOD.dark)
        }
      }
      last = k
    })
  }
  /** A blow: the striker swings what's in his hand (or his fist), and it lands on `on` at `at`, knocking them. */
  blow(at: number, by: string, on: string, o: { hand?: boolean; reach?: number; from?: number; to?: number; kx?: number; ky?: number; blood?: number; at?: P; z?: number; amp?: number; seed?: number; mark?: string } = {}): void {
    const from = o.from ?? -2.2, to = o.to ?? 1.3
    if (o.hand) {
      // a fist (or a head): a lunge in and back, far enough to land from where they stand, a body's width off
      const w = this.where(by), t = this.where(on)
      const d = Math.hypot(t.x - w.x, t.y - w.y) || 1
      const ux = (t.x - w.x) / d, uy = (t.y - w.y) / d
      const r = o.reach ?? 7
      this.add(at - 0.16, 0.16, (s, k) => { const f = s.fig(by); f.x = w.x + ux * r * k; f.y = w.y + uy * r * k })
      this.add(at + 0.05, 0.3, (s, k) => { const f = s.fig(by); f.x = w.x + ux * r * (1 - k); f.y = w.y + uy * r * (1 - k) })
    } else {
      this.tween(at - 0.45, 0.3, by, 'swing', from)
      this.tween(at - 0.12, 0.12, by, 'swing', to, (k) => k)
      this.tween(at + 0.35, 0.35, by, 'swing', 0)
    }
    const kx = o.kx ?? 0, ky = o.ky ?? 0
    const p0 = o.at ?? this.where(on)
    // the flash on whoever's hit: once, for a moment, and a burst where it lands (drawn over any flash of the screen, so
    // it's never tinted: round 23's pink pig at the plough was a white flash under a red one)
    let struck = false
    this.add(at, 0.35, (s, k) => {
      const f = s.fig(on)
      if (!struck) { struck = true; f.hit = 0.09; s.impact(p0.x, p0.y - (o.z ?? 20) + 4) }
      const p = k < 0.3 ? k / 0.3 : 1 - (k - 0.3) / 0.7
      s.knock.set(on, { x: kx * p, y: ky * p })
      if (k >= 1) s.knock.delete(on)
    }, true)
    this.shake(at, o.amp ?? 3, 0.28)
    const p = o.at ?? this.where(on)
    if (o.blood) this.spray(at, p.x, p.y, o.z ?? 20, kx || 1, ky, o.blood, 46, o.seed ?? 1)
    if (o.mark) this.mark(at, on, o.mark)
  }
  /** Someone's hand in someone else's bristles (holding a head up, pulling one back), from `at` for `dur` (or for good). */
  grip(at: number, by: string, on: string, dur = Infinity): void {
    this.add(at, 0, (s) => { s.grips.set(on, by) })
    if (Number.isFinite(dur)) this.add(at + dur, 0, (s) => { if (s.grips.get(on) === by) s.grips.delete(on) })
  }
  /**
   * Thrown by a blow (round 23, never a ghost floating off): off his feet back to `to` in an arc, turning over as he
   * goes (`turn`, a quarter turn lies him down), landing hard with the dust coming up, a bounce, and lying there.
   */
  thrown(at: number, id: string, to: P, turn: number, o: { dur?: number; peak?: number } = {}): number {
    const from = this.where(id)
    const dur = o.dur ?? 0.5, peak = o.peak ?? 12
    this.add(at, dur, (s, k) => {
      const f = s.fig(id)
      const e = 1 - (1 - k) * (1 - k)
      f.x = lerp(from.x, to.x, e)
      f.y = lerp(from.y, to.y, e)
      f.z = 4 * peak * k * (1 - k)
      f.rot = turn * Math.min(1, k * 1.25)
      f.fight = 0
    })
    this.pos.set(id, to)
    const land = at + dur
    this.add(land, 0, (s) => { s.dust(to.x, to.y, 10); const f = s.fig(id); f.z = 0; f.rot = turn })
    this.add(land, 0.24, (s, k) => { s.fig(id).z = Math.sin(k * Math.PI) * 3 })
    this.shake(land, 2, 0.18)
    return land
  }
  /**
   * Someone's gloved hands on someone else, from `at` for `dur`: on a part of them (`frac` of the way from their feet
   * to their head), drawn as the arm and the fist, so a lift, a drag or a holding under shows who's holding what.
   */
  hold(at: number, dur: number, by: string, on: string, frac: number): void {
    const key = `${by}>${on}`
    this.add(at, 0, (s) => { s.holds.set(key, { by, on, frac }) })
    this.add(at + dur, 0, (s) => { s.holds.delete(key) })
  }
  /**
   * Someone kept at a part of someone else as it moves (a body dragged and swung round by the heels): stood off to
   * `side` of it, square to the body's length, close enough that the hand on it is at the end of a short arm (round 24:
   * the arms reached across as long rods). Returns where they'll be at the end, given where the body will be.
   */
  follow(at: number, dur: number, by: string, on: string, frac: number, side: number): void {
    this.add(at, dur, (s) => {
      const o = s.fig(on)
      const spot = besideAt(s.partAt(on, frac), o.pose === 'hang' ? 0 : o.rot, side)
      const f = s.fig(by)
      f.dir = faceOf(o.x - spot.x, 0, f.dir) === 'left' ? 'left' : 'right'
      f.x = spot.x
      f.y = spot.y
    })
  }
  /** Hauling on the hook's fall, hand over hand, from `at` for `dur` (a body going up on it). */
  haul(at: number, dur: number, by: string): void {
    this.add(at, 0, (s) => { s.hauling.add(by) })
    this.add(at + dur, 0, (s) => { s.hauling.delete(by) })
  }
  /** Loin flinching at a blow he's made to watch: his eyes wide, his head jerked, for a moment. */
  flinch(at: number): void {
    this.add(at, 0.7, (s, k) => { s.flinch = k < 1 ? 1 : 0 }, true)
    this.tween(at, 0.1, 'loin', 'bob', -2)
    this.tween(at + 0.15, 0.4, 'loin', 'bob', 1)
  }
  /** The knife's stroke, drawn bright across from a to b over a moment, then the wound it leaves. */
  slash(at: number, a: P, b: P): void {
    this.add(at, 0.5, (s, k) => { s.slashing = k < 1 && !s.instant ? { a, b, k } : null }, true)
  }
  /**
   * Something dragged along by two of them (the tub on its side): it goes through the points at a speed, and they go
   * with it ahead of it, one either side, their hands on it, pulling; they step to it first. Returns when it gets there.
   */
  drag(at: number, thing: string, by: readonly string[], pts: readonly P[], speed: number): number {
    // one at the front pulling, one at the back pushing, along its length, so it's never hid behind either of them
    const spot = (o: P, ux: number, uy: number, i: number): P => {
      const k = i ? -30 : 40
      return { x: o.x + ux * k, y: o.y + uy * k + 1 }
    }
    let from = this.where(thing)
    const first = pts[0]!
    const d0 = Math.hypot(first.x - from.x, first.y - from.y) || 1
    by.forEach((id, i) => {
      const to = spot(from, (first.x - from.x) / d0, (first.y - from.y) / d0, i)
      const w = this.where(id)
      const d = Math.hypot(to.x - w.x, to.y - w.y)
      if (d > 0.5) this.walk(at - 0.45, id, [to], Math.max(30, d / 0.4))
    })
    let t = at
    for (const to of pts) {
      const a = from, b = to
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 1
      const dur = d / speed
      const ux = (b.x - a.x) / d, uy = (b.y - a.y) / d
      this.add(t, dur, (s, k) => {
        const f = s.fig(thing)
        f.x = lerp(a.x, b.x, k)
        f.y = lerp(a.y, b.y, k)
        by.forEach((id, i) => { const r = s.fig(id); const q = spot(f, ux, uy, i); r.x = q.x; r.y = q.y; r.dir = i ? faceOf(ux, uy, r.dir) : faceOf(-ux, -uy, r.dir) })
      })
      by.forEach((id, i) => this.pos.set(id, spot(b, ux, uy, i)))
      t += dur
      from = to
    }
    this.pos.set(thing, from)
    for (const id of by) this.hold(at, t - at, id, thing, 0.5)
    return t
  }
  get end(): number {
    return this.ops.reduce((m, o) => Math.max(m, o.at + o.dur), 0)
  }
}

type ActFn = (p: Plan) => void

/**
 * Where someone stands to hold a point on a body lying at `rot` (or hanging, rot 0): off to `side` of it, square to the
 * body's length, their feet under their hand.
 */
function besideAt(h: P, rot: number, side: number): P {
  const px = Math.cos(rot), py = Math.sin(rot)
  return { x: h.x + px * side * 22, y: h.y + py * side * 22 + 14 }
}
/** A body's heels, lying with its middle at (x, y) turned `rot`: where the plan sends the riders who take them. */
function heelsAt(x: number, y: number, rot: number, h = HUNG_H): P {
  const len = heelLen(h)
  return { x: x + Math.sin(rot) * len, y: y - 7 - Math.cos(rot) * len }
}

/** How fast they ride away at sunrise, grid px a second. */
const RIDE_OFF = 210

/**
 * Where they hold Barnaby under at the bend: one either side of him and two behind him, all a little up the bank from
 * him, so he's drawn in front of every one of them (round 25: the two at his sides stood lower in the picture than he
 * did, and hid him behind their backs); their arms reach down onto him.
 */
const RIVER_RING: readonly (readonly [string, number, number, Face])[] = [
  ['r8', BEND.x - 44, BEND.y - 2, 'right'], ['r3', BEND.x + 46, BEND.y - 4, 'left'],
  ['r5', BEND.x - 18, BEND.y - 18, 'down'], ['r9', BEND.x + 20, BEND.y - 20, 'down'],
]

/**
 * Out of the river after it: where each of the four comes up the bank, and where he goes in the yard, through the gap
 * in the hedge (clear of the rider on the ground and of the bikes along the hedge), in the order they wade out.
 */
const RIVER_BACK: readonly (readonly [string, P, P])[] = [
  ['r9', { x: 352, y: 470 }, { x: 352, y: 374 }],
  ['r5', { x: 316, y: 472 }, { x: 264, y: 378 }],
  ['r3', { x: 384, y: 474 }, { x: 322, y: 380 }],
  ['r8', { x: 282, y: 476 }, { x: 214, y: 374 }],
]
/** The order they go up through the gap (round 26). */
export const GAP_ORDER: string[] = ['r8', 'r5', 'r9', 'r3']

/**
 * Round 26: the one who stands over the dead rider by the gap in the hedge (one coming back went right behind him and
 * their heads made one two-headed shape) steps out of the gap round the top of the body and stands over it on the far
 * side, by the plough; they come up through the gap and go to the left of the yard along the front, a good body's
 * width above him: nobody passes within GUARD_CLEAR of him. Round 27: at the body's feet, right of the plough (he
 * stood on it, its beam into his waist), where he takes the feet in the morning.
 */
export const RIVER_GUARD: P = { x: 232, y: 408 }
const GAP_IN: readonly P[] = [{ x: GATE.x, y: GATE.y + 16 }, { x: GATE.x, y: GATE.y - 14 }]
const BACK_LANE_Y = 352
/** How close anyone coming back from the river comes to the guard (px), and how far apart in time they go through the gap. */
export const GUARD_CLEAR = 34
const GAP_GAP = 0.75
const BACK_WALK = 64

/** The iron's tip in the leader's fist, from where he stands, facing left or right with it held out at `swing`. */
export function ironTip(x: number, y: number, dir: Face, swing: number): P {
  const toward = dir === 'left' ? -1 : 1
  const ang = (Math.PI / 2) * toward * Math.min(1.1, Math.max(0.4, swing))
  const hx = x + (dir === 'left' ? -7 : 7), hy = y - 14
  return { x: hx + Math.sin(ang) * 22, y: hy - Math.cos(ang) * 22 }
}

/**
 * Loin's left shoulder at the post (his left, our right, the leader's side): the top of his arm, under his jaw and
 * between the rope's first two turns, where the line and Chapter 5's Fell put the mark (round 23: it was mid chest).
 */
export const SHOULDER: P = { x: POST.x + 11, y: POST.y - 21 }
/** Where the leader stands with the iron, and how he holds it to put its tip on Loin's shoulder. */
const IRON_AT: P = { x: POST.x + 42, y: POST.y - 3 }
const IRON_PRESS = 0.86
/** How long the iron's act plays on after the press before its line comes up over the scream (round 26). */
const IRON_SCREAM = 1.3
/** Where he crouches for the handkerchief: in front of the post, a little to the side, so Loin's face is clear over him. */
const CROUCH: P = { x: POST.x + 20, y: POST.y + 24 }
/** Where the brand goes: the iron's tip as he presses it in, on the shoulder. */
export const BRAND = ironTip(IRON_AT.x, IRON_AT.y, 'left', IRON_PRESS)
/**
 * The leader's way in to the forge (round 25: he walked through the scalding tub, its fire over his face): in at the
 * door, along the front of the barn in front of the hooks, and up past the tub's right side, a body's width clear of
 * it, to the forge; and where he turns back with the iron, right of the tub and over its fire.
 */
export const IRON_IN: readonly P[] = [{ x: 300, y: 296 }, { x: 300, y: 262 }, { x: 480, y: 262 }, { x: FORGE.x - 16, y: FORGE.y + 34 }]
export const IRON_TURN: P = { x: 476, y: 190 }
/** The tub dragged out on its side: round the right of the hooks, along the front of the barn, out of the door, to the wall. */
const TUB_OUT: readonly P[] = [{ x: 480, y: 160 }, { x: 480, y: 252 }, { x: 300, y: 256 }, { x: 288, y: 284 }, TUB_LEFT]
/** The tub's own box where it stands (its rim to its bricks), for the tests: nobody walks through it. */
export const TUB_BOX = { l: TUB.x - 27, r: TUB.x + 27, t: TUB.y - 11, b: TUB.y + 26 } as const

/** A path walked or ridden from a moment at a speed: where it is at any time (before it starts, where it starts). */
interface Track { t0: number; pts: P[]; ts: number[] }
function track(t0: number, from: P, pts: readonly P[], speed: number): Track {
  const all = [from, ...pts], ts = [t0]
  for (let i = 1; i < all.length; i++) ts.push(ts[i - 1]! + Math.hypot(all[i]!.x - all[i - 1]!.x, all[i]!.y - all[i - 1]!.y) / speed)
  return { t0, pts: all, ts }
}
function at(tr: Track, t: number): P {
  if (t <= tr.ts[0]!) return tr.pts[0]!
  for (let i = 1; i < tr.ts.length; i++) {
    if (t <= tr.ts[i]!) { const k = (t - tr.ts[i - 1]!) / Math.max(1e-6, tr.ts[i]! - tr.ts[i - 1]!); return { x: lerp(tr.pts[i - 1]!.x, tr.pts[i]!.x, k), y: lerp(tr.pts[i - 1]!.y, tr.pts[i]!.y, k) } }
  }
  return tr.pts.at(-1)!
}
const endOf = (tr: Track): number => tr.ts.at(-1)!

/**
 * Who rides away on which bike, and when each sets off from where he is at sunrise: the ones in the yard first, to
 * the far bikes; then out of the door, the right-hand bikes before the left. [id, bike, when, from inside the barn].
 */
const GOING: readonly (readonly [string, number, number, boolean])[] = [
  ['r2', 2, 0.45, false], ['r11', 0, 0.6, false],
  // (round 26: r3 and r5 swapped bikes, as they swapped places coming back from the river. Round 27: the two who
  // carry the dead rider out set off once he's across the saddle, so their start is CARRY's; the one at his head takes
  // the hedge bike they lay him on, the other the next one along, and the bike on the left goes to one from the barn)
  ['r9', 10, 0.3, false], ['r3', 6, 0.5, false], ['r7', 8, 0, false], ['r5', 5, 0.9, false], ['r8', 7, 0, false],
  ['r4', 4, 0.6, true], ['r6', 3, 0.7, true], ['r1', 9, 1.2, true], ['leader', 1, 1.75, true],
]
/** How close (px) anyone comes to anyone else in the yard as they go, and how far apart in time they reach the lane's end. */
const GO_CLEAR = 34
/** Whose bike is whose, by its place in PARKED (for the tests). */
export const BIKE_OF: Readonly<Record<string, number>> = Object.fromEntries(GOING.map(([id, k]) => [id, k]))
const GO_GAP = 0.4
const GO_WALK = 170

/**
 * The riders going (round 25): each walks the road between the rows to his own bike and steps off it to get on, then
 * rides off along it, setting off only once nobody's left on the road who he'd come up on, and a good gap behind the
 * one before him; planned by trying each set-off time in turn.
 */
function goPlan(p: Plan, starts: Readonly<Record<string, number>> = {}): Map<string, Track> {
  const walks = new Map<string, Track>()
  const bikes = new Map<string, number>()
  for (const [id, k, start0, inside] of GOING) {
    const start = starts[id] ?? start0
    const from = p.where(id)
    const [bx, by] = PARKED[k]!
    const stand = { x: bx, y: by + 2 }
    const pts: P[] = []
    const near = !inside && Math.hypot(stand.x - from.x, stand.y - from.y) < 50
    if (inside) pts.push({ x: 288 + (from.x < 288 ? -8 : 8), y: 256 }, { x: 288, y: 300 }, { x: 288, y: CHANNEL_Y })
    else if (!near) pts.push({ x: from.x, y: CHANNEL_Y })
    if (!near) pts.push({ x: bx, y: CHANNEL_Y })
    pts.push(stand)
    p.set(start - 0.01, id, { pose: 'stand', sink: 0, rot: 0, hold: null })
    walks.set(id, track(start, from, pts, GO_WALK))
    p.walk(start, id, pts, GO_WALK)
    bikes.set(id, k)
  }
  // each rides from his bike down (or up) onto the road and away along it
  const rideOf = (id: string, leave: number): Track => {
    const [bx, by] = PARKED[bikes.get(id)!]!
    return track(leave, { x: bx, y: by + 2 }, [{ x: bx - 24, y: CHANNEL_Y }, { x: LANE_END, y: CHANNEL_Y }], RIDE_OFF)
  }
  const done = new Map<string, Track>()
  const left = [...walks.keys()]
  /** Where someone else is at a moment: on his way, waiting on his bike, or riding off. */
  const where = (o: string, t: number): P => {
    const w = walks.get(o)!
    if (t <= endOf(w)) return at(w, t)
    const r = done.get(o)
    if (r && t > endOf(r)) return { x: -9999, y: -9999 }
    return r ? at(r, t) : w.pts.at(-1)!
  }
  const clash = (id: string, ride: Track): boolean => {
    const t1 = endOf(ride)
    for (let t = ride.t0; t <= t1; t += 0.04) {
      const me = at(ride, t)
      for (const o of walks.keys()) {
        if (o === id) continue
        const q = where(o, t)
        if (Math.hypot(q.x - me.x, q.y - me.y) < GO_CLEAR) return true
      }
    }
    return false
  }
  while (left.length) {
    let best: { id: string; ride: Track } | null = null
    for (const id of left) {
      let leave = endOf(walks.get(id)!) + 0.25
      for (let n = 0; n < 400; n++, leave += 0.05) {
        const ride = rideOf(id, leave)
        const arrive = endOf(ride)
        if ([...done.values()].some((r) => Math.abs(endOf(r) - arrive) < GO_GAP)) continue
        // walkers still out are checked even after they've got on (they're riders then, checked below once planned)
        if (!clash(id, ride)) { if (!best || arrive < endOf(best.ride)) best = { id, ride }; break }
      }
    }
    if (!best) break
    done.set(best.id, best.ride)
    left.splice(left.indexOf(best.id), 1)
  }
  for (const [id, ride] of done) {
    const k = bikes.get(id)!
    const on = endOf(walks.get(id)!)
    p.add(on, 0, (s) => { s.parked[k] = false })
    p.set(on, id, { pose: 'ride', dir: 'left' })
    const end = p.walk(ride.t0, id, ride.pts.slice(1), RIDE_OFF, 'left')
    p.set(end, id, { pose: 'gone' })
  }
  return done
}

/**
 * The dead rider taken with them (round 27: he lay by the hedge through the riders going and the crate, and the morning
 * said they took him): the one stood over him takes his feet and the one coming back from the river his shoulders,
 * from behind him, so he's in front of them both; they lift him to their waists and carry him along the hedge to the
 * bike nearest the gap, and lay him across it, over the top tube; its rider gets on behind him and rides him off down
 * the lane with the file. A good body's length between the two of them all the way.
 */
const CARRY = {
  /** When they go to him, and how fast they walk to him and carry him. */
  start: 0.9, walk: 52, speed: 50,
  /** Where his feet are once he's across the bike, and how high he's lifted, carried and on it. */
  bike: 7, lift: 12, on: 16,
  /** Who takes which end: the feet stood off his feet, the shoulders stood off his head (their hands at `frac`). */
  feet: { id: 'r7', dx: -20, frac: 0.02 }, head: { id: 'r8', dx: 46, frac: 0.85 },
  /** How far behind him they stand (he lies a little in front of them). */
  back: 10,
} as const
/** His feet across the bike: the bike's middle less half of him. */
const ACROSS_DX = -22
/** Who rides the dead rider away (for the tests), and where he lies before they take him. */
export const CARRIER_IDS: readonly string[] = [CARRY.feet.id, CARRY.head.id]
export const DEAD_RIDER = 'r10'

function carryOff(p: Plan): { start: number; starts: Record<string, number>; after: (rides: Map<string, Track>) => void } {
  const body = p.where(DEAD_RIDER)
  const [bx, by] = PARKED[CARRY.bike]!
  const y0 = body.y - CARRY.back
  const at0 = { feet: { x: body.x + CARRY.feet.dx, y: y0 }, head: { x: body.x + CARRY.head.dx, y: y0 } }
  // to him: the feet's man up from where he stood over him, the shoulders' round the top of him
  // (the shoulders' man goes round the top of the feet's first, so the two never meet on the way)
  const hw = p.where(CARRY.head.id)
  const b = p.walk(CARRY.start, CARRY.head.id, [{ x: (hw.x + at0.head.x) / 2 + 6, y: Math.min(hw.y, y0) - 4 }, at0.head], CARRY.walk)
  const a = p.walk(b - 0.45, CARRY.feet.id, [at0.feet], CARRY.walk)
  const grab = Math.max(a, b) + 0.15
  p.set(grab - 0.05, CARRY.feet.id, { dir: 'right' })
  p.set(grab - 0.05, CARRY.head.id, { dir: 'left' })
  // up off the grass
  p.tween(grab + 0.1, 0.35, DEAD_RIDER, 'z', CARRY.lift)
  p.tween(grab + 0.1, 0.35, CARRY.feet.id, 'bob', 1)
  p.tween(grab + 0.1, 0.35, CARRY.head.id, 'bob', 1)
  // along the hedge to the bike, the three together
  const go = grab + 0.5
  const to = { x: bx + ACROSS_DX, y: by + 2 }
  const dur = Math.hypot(to.x - body.x, to.y - body.y) / CARRY.speed
  p.add(go, dur, (s, k) => {
    const f = s.fig(DEAD_RIDER)
    f.x = lerp(body.x, to.x, k)
    f.y = lerp(body.y, to.y, k)
    f.z = lerp(CARRY.lift, CARRY.on, k)
    for (const end of [CARRY.feet, CARRY.head]) {
      const r = s.fig(end.id)
      r.x = f.x + end.dx
      r.y = y0
    }
  })
  p.set(go + dur, DEAD_RIDER, { x: to.x, y: to.y, z: CARRY.on })
  p.set(go + dur, CARRY.feet.id, { x: to.x + CARRY.feet.dx, y: y0, bob: 0 })
  p.set(go + dur, CARRY.head.id, { x: to.x + CARRY.head.dx, y: y0, bob: 0 })
  const laid = go + dur + 0.15
  for (const end of [CARRY.feet, CARRY.head]) p.hold(grab, laid - grab, end.id, DEAD_RIDER, end.frac)
  p.shake(laid - 0.1, 1, 0.12)
  // the one he's laid on steps round the back of the bike to get on behind him; the other goes for his own
  p.walk(laid + 0.05, CARRY.head.id, [{ x: bx + 25, y: by + 1 }], 60)
  const starts = { [CARRY.head.id]: laid + 0.5, [CARRY.feet.id]: laid + 0.2 }
  return {
    start: CARRY.start,
    starts,
    // across the bike as it's ridden off, in front of its rider: wherever the ride has him
    after: (rides) => {
      const ride = rides.get(CARRY.head.id)
      if (!ride) return
      const from = ride.ts[0]!, end = endOf(ride)
      p.add(from, end - from, (s, k) => {
        const q = at(ride, from + k * (end - from))
        const f = s.fig(DEAD_RIDER)
        f.x = q.x + ACROSS_DX
        f.y = q.y + 0.3
        f.z = CARRY.on
        if (k >= 1) f.pose = 'gone'
      })
      p.set(end, DEAD_RIDER, { pose: 'gone' })
    },
  }
}

const ACTS: Readonly<Record<string, ActFn>> = {
  // the fire under the tub, the knives coming down off the rack, along the back wall, to the door: Loin dragged in
  'barn.in': (p) => {
    p.add(0, 0, (s) => { if (!s.instant) { s.cam = { x: TUB.x - 40, y: TUB.y + 20 }; s.camTo = s.cam } })
    p.cam(0.9, 90, 90, 1.4)
    p.set(1.6, 'r4', { hold: 'knife', dir: 'down' })
    p.walk(2, 'r4', [{ x: 120, y: 120 }, { x: 150, y: 150 }], 34)
    p.cam(2.8, OUT.x, 214, 1.5)
    const end = p.walk(2.8, 'loin', [{ x: 288, y: 288 }, { x: 288, y: 196 }], 30, 'up')
    // a body's width either side of him, so he's in view between them
    p.walk(2.8, 'r1', [{ x: 260, y: 290 }, { x: 258, y: 194 }], 30, 'up')
    p.walk(2.8, 'r2', [{ x: 316, y: 290 }, { x: 318, y: 198 }], 30, 'up')
    p.walk(3.6, 'leader', [{ x: OUT.x + 26, y: 290 }, { x: 352, y: 222 }], 30)
    p.set(end, 'leader', { dir: 'left' })
    p.tween(end - 0.6, 0.6, 'loin', 'fight', 1)
  },
  // a fist full of something hard in his mouth, and he stops
  'loin.punched': (p) => {
    p.cam(0, 288, 186, 3)
    p.set(0.1, 'r1', { dir: 'right' })
    p.set(0.1, 'loin', { dir: 'left' })
    p.blow(0.6, 'r1', 'loin', { hand: true, reach: 12, kx: 4, ky: -1, blood: 16, z: 30, amp: 3, seed: 3, mark: 'mouth' })
    p.tween(0.62, 0.5, 'loin', 'fight', 0)
    p.tween(0.62, 0.2, 'loin', 'bob', 3)
    p.tween(1.1, 0.5, 'loin', 'bob', 0)
    p.add(0.9, 0, (s) => s.drip('loin', 1.2))
    p.pool(1, 290, 199, 6, 2.5, 2)
  },
  // to the post, the rope, and two of his ribs
  'loin.tied': (p) => {
    p.home(0, 2)
    p.walk(0, 'loin', [POST], 30, 'up')
    p.walk(0, 'r1', [{ x: 256, y: POST.y + 2 }], 30, 'up')
    p.walk(0, 'r2', [{ x: 320, y: POST.y + 2 }], 30, 'up')
    p.set(1.95, 'loin', { dir: 'down' })
    p.set(2, 'r1', { dir: 'right' })
    p.set(2, 'r2', { dir: 'left' })
    p.stage(2.1, 1.4, 'tied', 1)
    p.tween(2.1, 0.4, 'loin', 'fight', 0.8)
    p.tween(3.5, 0.4, 'loin', 'fight', 0)
    // the one from the fire with a club, at his side, out of the way of him
    p.walk(2.8, 'r2', [{ x: 342, y: 170 }], 40)
    p.set(3.4, 'r2', { dir: 'left' })
    p.set(1.4, 'r3', { hold: 'club' })
    p.walk(1.4, 'r3', [{ x: 360, y: 128 }, { x: POST.x + 30, y: POST.y - 2 }], 44)
    p.set(3.8, 'r3', { dir: 'left' })
    p.blow(4.2, 'r3', 'loin', { kx: -3, blood: 8, z: 14, amp: 4, seed: 5, mark: 'ribs' })
    p.blow(5, 'r3', 'loin', { kx: -4, blood: 10, z: 14, amp: 5, seed: 6 })
    p.tween(5.05, 0.2, 'loin', 'bob', 2)
    p.tween(5.5, 0.6, 'loin', 'bob', 1)
    p.walk(5.7, 'r3', [{ x: 352, y: 150 }], 40)
    p.set(6.2, 'r3', { dir: 'left' })
  },
  // a fist in the bristles at the back of his neck, holding his head up: from beside the post, his arm round behind
  'loin.held': (p) => {
    p.cam(0, POST.x, POST.y - 4, 2.6)
    p.walk(0, 'r1', [{ x: 248, y: 122 }, HOLDER], 30)
    p.set(1.3, 'r1', { dir: 'right' })
    p.grip(1.35, 'r1', 'loin')
    p.stage(1.35, 0.25, 'held', 1)
    p.tween(1.35, 0.15, 'loin', 'bob', -1)
    p.tween(1.45, 0.2, 'loin', 'fight', 0.6)
    p.tween(2, 0.4, 'loin', 'fight', 0)
    p.shake(1.4, 1.5, 0.2)
  },
  // the leader fetches a stool from by the bench and sits down in front of him
  'stool': (p) => {
    p.cam(0, 380, 170, 1.8)
    const at = p.walk(0.2, 'leader', [{ x: 430, y: 198 }], 40)
    p.add(at, 0, (s) => { s.stool = null })
    p.set(at, 'leader', { hold: 'stool' })
    p.cam(at, 300, 176, 1.8)
    const sat = p.walk(at + 0.2, 'leader', [{ x: STOOL.x + 20, y: STOOL.y + 4 }, { x: STOOL.x, y: STOOL.y + 1 }], 40)
    p.add(sat, 0, (s) => { s.stool = { ...STOOL } })
    p.set(sat, 'leader', { hold: null, dir: 'up', pose: 'sit', x: STOOL.x, y: STOOL.y + 1 })
    p.home(sat + 0.3)
  },
  'nod': (p) => {
    p.tween(0.1, 0.18, 'leader', 'bob', 3)
    p.tween(0.35, 0.25, 'leader', 'bob', 0)
    p.cam(0.7, OUT.x, 250, 1.6)
  },
  // Tusker through the door, fighting all the way: a head into one of them, the arm, laughing. The four on him keep a
  // body's width off him (one each side, one behind, one in front in the door), so it's him you see doing it.
  'tusker.in': (p) => {
    p.cam(0, OUT.x, 280, 2)
    p.set(0, 'r5', { x: 236, y: 330, dir: 'up' })
    const door = p.walk(0, 'tusker', [{ x: 288, y: 300 }], 32)
    p.walk(0, 'r6', [{ x: 254, y: 300 }], 32)
    p.walk(0, 'r7', [{ x: 322, y: 300 }], 32)
    p.walk(0, 'r8', [{ x: 288, y: 334 }], 32)
    p.walk(0, 'r5', [{ x: 296, y: 264 }], 30)
    p.set(door, 'r5', { dir: 'down' })
    p.set(door, 'tusker', { dir: 'up' })
    // the head into the one in the door, who goes over backwards
    p.tween(door + 0.2, 0.12, 'tusker', 'bob', -3)
    p.blow(door + 0.36, 'tusker', 'r5', { hand: true, reach: 16, ky: -6, blood: 14, at: { x: 296, y: 262 }, z: 34, amp: 4, seed: 8, mark: 'bleed' })
    // thrown back off his feet, over, and down on the boards
    p.thrown(door + 0.38, 'r5', { x: 330, y: 240 }, Math.PI / 2, { dur: 0.5, peak: 14 })
    p.tween(door + 0.5, 0.3, 'tusker', 'bob', 0)
    p.mark(door + 0.5, 'tusker', 'bleed')
    // in through the door, still fighting
    const inn = p.walk(door + 0.9, 'tusker', [{ x: 288, y: 254 }], 32, 'up')
    p.walk(door + 0.9, 'r6', [{ x: 254, y: 256 }], 32, 'up')
    p.walk(door + 0.9, 'r7', [{ x: 322, y: 256 }], 32, 'up')
    p.walk(door + 0.9, 'r8', [{ x: 288, y: 288 }], 32, 'up')
    p.cam(door + 0.9, 288, 226, 1.8)
    // the arm: he gets it, turns it, and it goes
    p.set(inn, 'tusker', { dir: 'left' })
    p.set(inn, 'r6', { dir: 'right' })
    p.blow(inn + 0.35, 'tusker', 'r6', { hand: true, reach: 14, kx: -4, blood: 14, at: { x: 258, y: 252 }, z: 18, amp: 5, seed: 9, mark: 'arm' })
    p.flash(inn + 0.35, '#ffffff', 0.25)
    p.tween(inn + 0.4, 0.45, 'r6', 'rot', -Math.PI / 2)
    p.walk(inn + 0.4, 'r6', [{ x: 226, y: 262 }], 40)
    p.pool(inn + 0.8, 214, 264, 9, 3, 3)
    // and laughs about it, bleeding
    p.set(inn + 1, 'tusker', { dir: 'down' })
    p.tween(inn + 1, 0.2, 'tusker', 'fight', 1)
    p.add(inn + 1, 1.4, (s, k) => { s.laugh = k < 1 ? 1 : 0 })
    p.add(inn + 1.1, 0, (s) => s.drip('tusker', 2))
    // the one he put over gets up again
    p.tween(inn + 1.4, 0.6, 'r5', 'rot', 0)
  },
  // clubbed to his knees from behind and dragged to the block, under its lantern, the knife waiting
  'tusker.block': (p) => {
    p.cam(0, 260, 220, 2)
    p.set(0, 'r3', { x: 352, y: 150 })
    p.walk(0, 'r3', [{ x: 330, y: 230 }, { x: 314, y: 282 }], 90)
    p.set(1, 'r3', { dir: 'up' })
    p.set(1, 'tusker', { dir: 'up' })
    p.blow(1.3, 'r3', 'tusker', { ky: -3, blood: 12, z: 36, amp: 5, seed: 11, mark: 'beaten', from: 2.2, to: -1.4 })
    p.blow(2, 'r3', 'tusker', { ky: -3, blood: 10, z: 30, amp: 5, seed: 12, from: 2.2, to: -1.4 })
    // and Loin at the post can't look away from it, and it's in his face from now on
    p.flinch(1.3)
    p.flinch(2)
    p.stage(1.3, 1, 'grief', 0.6)
    p.set(2.1, 'tusker', { pose: 'kneel' })
    p.tween(2.1, 0.3, 'tusker', 'fight', 0.4)
    p.shake(2.1, 3)
    // dragged on his knees round behind the block, one either side of him, and held there over it, his face to us
    const at = p.walk(2.6, 'tusker', [{ x: 250, y: 210 }, { x: KNEEL.x + 26, y: KNEEL.y - 2 }, KNEEL], 36, 'up')
    p.walk(2.6, 'r7', [{ x: 278, y: 204 }, { x: BLOCK_HOLDER.x + 10, y: BLOCK_HOLDER.y - 6 }, BLOCK_HOLDER], 36)
    p.walk(2.6, 'r8', [{ x: 232, y: 224 }, { x: 150, y: 214 }], 36)
    p.smear(2.6, at - 2.6, { x: 288, y: 254 }, { x: KNEEL.x + 26, y: KNEEL.y }, 3)
    p.walk(2.7, 'r3', [{ x: 330, y: 210 }, { x: 352, y: 158 }], 50)
    p.set(at, 'tusker', { dir: 'down' })
    p.set(at, 'r7', { dir: 'left' })
    p.set(at + 0.4, 'r8', { dir: 'right' })
    p.grip(at, 'r7', 'tusker', 1.2)
    // the one with the knife, at his other side
    p.walk(1.4, 'r4', [{ x: 150, y: 176 }, BLOCK_KILLER], 30)
    p.set(at, 'r4', { dir: 'right' })
    p.cam(at - 0.6, KNEEL.x + 8, KNEEL.y - 8, 2)
    // the one with the arm gets up holding it
    p.tween(2, 0.8, 'r6', 'rot', 0)
    p.walk(2.8, 'r6', [{ x: 120, y: 254 }], 30)
    p.set(at + 0.5, 'r6', { dir: 'right' })
  },
  'loin.looks': (p) => {
    p.cam(0, POST.x, POST.y, 2.8)
    p.tween(0.3, 0.2, 'loin', 'bob', 2)
    p.tween(0.6, 0.4, 'loin', 'bob', 1)
    p.cam(1, KNEEL.x + 8, KNEEL.y - 8, 2)
  },
  // the knife and the cleaver: held down over the block by the bristles, his face to us, his throat opened across in
  // the lantern's light and the blood out of it onto the block; then the cleaver off the block into the back of his
  // neck, and he goes over off the front of it, a dead weight (round 23)
  'tusker.cut': (p) => {
    p.cam(0, KNEEL.x + 6, KNEEL.y - 6, 3)
    p.set(0, 'tusker', { dir: 'down', x: KNEEL.x, y: KNEEL.y })
    p.grip(0.3, 'r7', 'tusker', 3.2)
    p.tween(0.35, 0.3, 'tusker', 'bob', 6)
    p.tween(0.35, 0.3, 'tusker', 'fight', 0.6)
    p.tween(0.5, 0.4, 'r4', 'swing', -2.2)
    p.tween(1.15, 0.14, 'r4', 'swing', 1.5, (k) => k)
    const t = 1.3
    // the throat, as his sprite has it held down: half way down him
    const throat = { x: KNEEL.x, y: KNEEL.y - 9 }
    p.slash(t - 0.06, { x: throat.x - 10, y: throat.y - 1 }, { x: throat.x + 10, y: throat.y + 1 })
    p.set(t, 'r4', { hold: 'knife.wet' })
    p.mark(t, 'tusker', 'throat')
    // out of him forward, over the block and the floor in front of it, and pumping with his heart, weaker each time
    p.spray(t, throat.x, KNEEL.y + 1, 10, 0, 1, 70, 80, 21)
    for (let i = 0; i < 12; i++) p.spray(t + 0.12 + i * 0.16, throat.x + (i % 3) - 1, KNEEL.y + 1, 10 - i * 0.5, 0.1 * ((i % 3) - 1), 1, 10, 66 - i * 4, 80 + i)
    p.flash(t, BLOOD.bright, 0.5)
    p.shake(t, 6, 0.45)
    p.flinch(t)
    p.stage(t, 0.8, 'grief', 1)
    p.pool(t + 0.3, BLOCK.x + 2, BLOCK.y + 2, 24, 8, 5)
    p.pool(t + 0.6, BLOCK.x - 2, BLOCK.y + 14, 18, 6, 4)
    p.mark(t + 0.4, 'r7', 'gore')
    p.tween(t + 0.2, 1, 'tusker', 'fight', 0.3)
    // the knife down, the cleaver up out of the block, and into the back of his neck
    const c = t + 1.2
    p.set(c - 0.3, 'r4', { swing: 0 })
    p.add(c - 0.25, 0, (s) => { s.cleaverIn = false })
    p.set(c - 0.25, 'r4', { hold: 'cleaver' })
    p.tween(c - 0.1, 0.35, 'r4', 'swing', -2.6)
    p.tween(c + 0.35, 0.1, 'r4', 'swing', 1.75, (k) => k)
    p.blow(c + 0.45, 'r4', 'tusker', { blood: 30, z: 14, amp: 7, seed: 25, kx: 0, ky: 2, at: { x: throat.x, y: KNEEL.y }, from: -2.6, to: 1.75 })
    p.flash(c + 0.45, BLOOD.bright, 0.45)
    p.flinch(c + 0.45)
    p.tween(c + 0.5, 0.25, 'tusker', 'fight', 0)
    p.add(c + 0.5, 0, (s) => s.drip('tusker', 3))
    // over off the front of the block, and down: a body on the floor, never a blot
    p.tween(c + 0.7, 0.3, 'tusker', 'rot', -0.7)
    const down = c + 1
    p.set(down, 'tusker', { pose: 'body', hung: 'tusker', x: FALLEN.x, y: FALLEN.y, rot: Math.PI / 2, bob: 0 })
    p.add(down, 0, (s) => { s.dust(FALLEN.x, FALLEN.y, 8) })
    p.shake(down, 3, 0.25)
    p.pool(down + 0.1, FALLEN.x - 18, FALLEN.y + 2, 16, 6, 4)
    p.tween(down + 0.2, 0.4, 'r4', 'swing', 0)
    p.mark(down + 0.4, 'r4', 'gore')
    p.set(down + 0.6, 'r4', { hold: 'knife.wet' })
    p.add(down + 0.6, 0, (s) => { s.cleaverIn = true })
  },
  // dragged by the heels to the first hook, a rider on each leg: they take him by the heels where he fell, swing them
  // round and drag him heels first across the boards to under the hook, swing him round again under it and he goes up
  // on the fall, one of them hauling hand over hand (round 24: one body, one size, from the floor to the hook, never a
  // jump to another picture; the riders at his heels on short arms, never rods across him)
  'tusker.hook': (p) => {
    p.cam(0, 214, 206, 2.2)
    const to = { x: HOOK.first, y: HOOK_Y }
    const r0 = Math.PI / 2
    const lay = { x: to.x, y: HOOK_Y + 6 }
    const heels0 = heelsAt(FALLEN.x, FALLEN.y, r0)
    // one either side of his heels where he lies, coming round the far side of him, never over him
    const a7 = p.walk(0, 'r7', [besideAt(heels0, r0, -1)], 62)
    const a8 = p.walk(0, 'r8', [{ x: 190, y: 224 }, besideAt(heels0, r0, 1)], 62)
    const grab = Math.max(a7, a8) + 0.1
    // his heels swung round toward the door, and dragged heels first to under the hook
    p.tween(grab + 0.1, 0.5, 'tusker', 'rot', Math.PI)
    const dragged = p.walk(grab + 0.65, 'tusker', [lay], 30, 'down')
    p.smear(grab + 0.65, dragged - grab - 0.65, { x: FALLEN.x + 2, y: FALLEN.y - 4 }, { x: lay.x, y: lay.y - 4 }, 6)
    p.shake(grab + 0.65, 1, 0.3)
    // under the hook, the heels round to it, and they lift them to it
    p.tween(dragged + 0.05, 0.9, 'tusker', 'rot', Math.PI * 2)
    const up = dragged + 1.05
    p.set(up, 'tusker', { rot: 0 })
    p.follow(grab, up - grab, 'r7', 'tusker', 0, -1)
    p.follow(grab, up - grab, 'r8', 'tusker', 0, 1)
    // where they'll be then: the heels up toward the hook, one each side
    const heels1 = heelsAt(lay.x, lay.y, 0)
    p.set(up, 'r7', besideAt(heels1, 0, -1))
    p.set(up, 'r8', besideAt(heels1, 0, 1))
    // up by the heels, the fall taking him, as he lay: the same body, the same size, rising off the floor
    p.set(up + 0.05, 'tusker', { pose: 'hang', hung: 'tusker', lift: 0, rot: 0 })
    p.tween(up + 0.1, 1.7, 'tusker', 'lift', 1)
    p.hold(grab, up + 0.45 - grab, 'r7', 'tusker', 0)
    p.hold(grab, up + 0.45 - grab, 'r8', 'tusker', 0.02)
    // one of them on the fall, hand over hand; the other steps back from him
    const atFall = p.walk(up + 0.2, 'r7', [{ x: to.x - 42, y: to.y + 2 }], 60)
    p.set(atFall, 'r7', { dir: 'right' })
    p.haul(atFall, up + 1.8 - atFall, 'r7')
    p.flinch(up + 0.3)
    p.shake(up + 0.2, 1.2, 1.4)
    p.walk(up + 0.5, 'r8', [{ x: to.x + 34, y: to.y - 6 }], 30)
    p.set(up + 1.9, 'r8', { dir: 'left' })
    p.walk(up + 1.9, 'r7', [{ x: to.x - 62, y: to.y - 10 }], 40)
    p.set(up + 2.6, 'r7', { dir: 'right' })
    p.add(up + 1.8, 0, (s) => s.drip('tusker', 6))
    p.pool(up + 1.8, to.x, to.y + 4, 18, 6, 8)
    p.stage(up + 1.6, 1.4, 'gutter', 0.3)
    p.walk(up + 1, 'r4', [{ x: 170, y: 200 }, { x: to.x - 28, y: to.y - 3 }], 40)
    p.set(up + 2.8, 'r4', { dir: 'right' })
  },
  // the knife: he opens him from the legs down; and the leader gets up and goes out to the yard
  'tusker.open': (p) => {
    const to = { x: HOOK.first, y: HOOK_Y }
    p.cam(0, to.x + 20, to.y - 30, 2.4)
    p.set(0, 'r4', { dir: 'right', x: to.x - 26, y: to.y - 3 })
    for (const [i, dt] of [0, 0.45, 0.9].entries()) {
      p.tween(0.2 + dt, 0.16, 'r4', 'swing', -1.2)
      p.tween(0.36 + dt, 0.1, 'r4', 'swing', 1.2, (k) => k)
      p.spray(0.46 + dt, to.x, to.y, 34 - i * 8, -0.4, 0.4, 14, 30, 30 + i)
      p.shake(0.46 + dt, 2, 0.18)
      p.flinch(0.46 + dt)
    }
    p.set(1.4, 'tusker', { hung: 'tusker.open' })
    p.pool(1.4, to.x, to.y + 6, 28, 9, 6)
    p.stage(1.4, 2.5, 'gutter', 0.45)
    p.tween(1.6, 0.3, 'r4', 'swing', 0)
    p.walk(2, 'r4', [{ x: 160, y: 196 }], 40)
    p.set(4.2, 'r4', { dir: 'right' })
    p.walk(1.8, 'r8', [{ x: 246, y: 176 }], 36)
    p.walk(1.8, 'r7', [{ x: 130, y: 236 }], 36)
    // the hours start
    p.set(1.6, 'leader', { pose: 'stand' })
    p.walk(1.8, 'leader', [{ x: 306, y: 262 }, { x: 306, y: 286 }], 44)
    p.add(1.8, 0, (s) => { s.stool = { ...STOOL } })
    p.home(2.2, 2)
  },
  // the hours after: the lantern lower, the leader back to the stool, his gloves off one finger at a time
  'hours': (p) => {
    p.home(0)
    p.stage(0, 2.5, 'lantern', 0.8)
    p.set(0, 'leader', { x: 306, y: 286, pose: 'stand' })
    const at = p.walk(0.4, 'leader', [{ x: 304, y: 214 }, { x: STOOL.x, y: STOOL.y + 1 }], 40)
    p.set(at, 'leader', { pose: 'sit', dir: 'up' })
    p.set(at + 0.2, 'leader', { hold: 'glove' })
    p.stage(at + 0.3, 2.4, 'gloves', 1)
    p.set(at + 2.8, 'leader', { hold: null })
  },
  // he pulls at the rope; the fist in his neck pulls his head back up
  'loin.begs': (p) => {
    p.cam(0, POST.x, POST.y, 3)
    p.tween(0, 0.2, 'loin', 'fight', 1)
    p.tween(1.2, 0.2, 'loin', 'bob', -2)
    p.shake(1.2, 1.5, 0.2)
    p.tween(1.3, 0.5, 'loin', 'fight', 0.15)
    p.tween(1.8, 0.4, 'loin', 'bob', 0)
  },
  // the leader with his father hanging behind his head, listening, nodding
  'leader.listens': (p) => {
    p.cam(0, 278, 200, 2)
    p.tween(0.6, 0.18, 'leader', 'bob', 2)
    p.tween(0.85, 0.25, 'leader', 'bob', 0)
  },
  // Marjoram walks in, between two of them, not held: to the tub's side, facing Loin
  'marjoram.in': (p) => {
    p.cam(0, OUT.x, 272, 1.8)
    p.set(0, 'r11', { x: 352, y: 330 })
    // (the rider with the broken arm out of her way, off to the side nursing it)
    p.walk(0, 'r5', [{ x: 244, y: 250 }], 30, 'right')
    const door = p.walk(0, 'marjoram', [{ x: 300, y: 340 }, { x: 288, y: 280 }], 32)
    p.walk(0, 'r9', [{ x: 470, y: 260 }, { x: 330, y: 262 }], 44)
    p.walk(0.2, 'r11', [{ x: 330, y: 318 }, { x: 334, y: 300 }], 32)
    p.cam(door - 0.6, 300, 200, 1.6)
    const at = p.walk(door, 'marjoram', [{ x: 288, y: 254 }, { x: 352, y: 214 }, { x: 368, y: 168 }], 32)
    p.walk(door + 0.9, 'r11', [{ x: 310, y: 262 }, { x: 384, y: 214 }, { x: 398, y: 176 }], 36)
    p.walk(door + 0.8, 'r9', [{ x: 350, y: 236 }, { x: 404, y: 146 }], 32)
    p.set(at, 'marjoram', { dir: 'left' })
    p.set(at + 0.4, 'r11', { dir: 'left' })
    p.set(at + 0.4, 'r9', { dir: 'left' })
    p.cam(at, 330, 160, 2)
  },
  'marjoram.looks': (p) => {
    p.cam(0, 330, 154, 2.4)
  },
  // the bike against the barn, out of the door, the crate on its back: she never looks at it
  'crate.door': (p) => {
    p.cam(0, BIKE.x - 30, BIKE.y - 30, 1.6)
    p.cam(2.2, 330, 156, 1.8)
  },
  // the leader gets up and stands in front of her
  'leader.asks': (p) => {
    p.set(0, 'leader', { pose: 'stand', dir: 'right' })
    p.walk(0.2, 'leader', [{ x: 334, y: 170 }], 34)
    p.add(0.2, 0, (s) => { s.stool = { ...STOOL } })
    p.set(1.2, 'leader', { dir: 'right' })
    p.cam(0.4, 350, 150, 2.4)
  },
  // she spits in the eye-slit of his mask
  'marjoram.spits': (p) => {
    p.tween(0.2, 0.15, 'marjoram', 'bob', -2)
    p.add(0.35, 0.3, (s, k) => { s.spit = k < 1 ? { x: lerp(360, 338, k), y: lerp(142, 132, k) } : null })
    p.tween(0.4, 0.2, 'marjoram', 'bob', 0)
    p.tween(0.62, 0.12, 'leader', 'bob', -2)
    p.tween(0.8, 0.4, 'leader', 'bob', 0)
    p.walk(0.65, 'leader', [{ x: 328, y: 172 }], 20)
  },
  // they take her by the arms, walk her to the tub, lift her and put her in, and hold her under: by the fire's light,
  // one either side of her and the tub, clear of her face, their hands on her all the way (round 23: she floated
  // between them), and the camera on the tub from the start
  'marjoram.tub': (p) => {
    p.cut(0, 396, 138)
    p.walk(0, 'leader', [{ x: 322, y: 184 }], 40)
    p.walk(0, 'r9', [{ x: 344, y: 170 }], 50)
    p.walk(0, 'r11', [{ x: 392, y: 172 }], 50)
    p.set(0.45, 'r9', { dir: 'right' })
    p.set(0.45, 'r11', { dir: 'left' })
    p.hold(0.5, 1.2, 'r9', 'marjoram', 0.62)
    p.hold(0.5, 1.2, 'r11', 'marjoram', 0.62)
    p.tween(0.5, 0.3, 'marjoram', 'fight', 0.6)
    const by = { x: TUB.x - 8, y: TUB.y + 40 }
    const at = p.walk(0.7, 'marjoram', [by], 40, 'right')
    p.walk(0.7, 'r9', [{ x: by.x - 24, y: by.y + 2 }], 46)
    p.walk(0.7, 'r11', [{ x: by.x + 24, y: by.y + 2 }], 40)
    p.set(at + 0.05, 'r9', { dir: 'right' })
    p.set(at + 0.05, 'r11', { dir: 'left' })
    // lifted between them, held out flat by the shoulders and the knees, and in
    const lift = at + 0.15
    p.hold(lift, 1, 'r9', 'marjoram', 0.72)
    p.hold(lift, 1, 'r11', 'marjoram', 0.18)
    // (turned about her feet as she goes flat: her feet go over as her head comes down, so she stays between them)
    p.walk(lift, 'marjoram', [{ x: by.x + 20, y: by.y }], 57, 'right')
    p.walk(lift, 'r9', [{ x: by.x - 14, y: by.y + 2 }], 60)
    p.walk(lift, 'r11', [{ x: by.x + 36, y: by.y + 2 }], 60)
    p.tween(lift, 0.35, 'marjoram', 'z', 24)
    p.tween(lift, 0.35, 'marjoram', 'rot', -Math.PI / 2)
    p.walk(lift + 0.35, 'marjoram', [{ x: TUB.x + 22, y: TUB.y + 6 }], 60)
    p.walk(lift + 0.35, 'r9', [{ x: TUB.x - 30, y: TUB.y + 10 }], 60)
    p.walk(lift + 0.35, 'r11', [{ x: TUB.x + 40, y: TUB.y + 10 }], 60)
    const drop = lift + 1.05
    p.set(drop, 'marjoram', { pose: 'tub', z: 0, rot: 0, sink: 4, dir: 'down', x: TUB.x, y: TUB.y + 2 })
    p.walk(drop, 'r11', [{ x: TUB.x + 32, y: TUB.y + 10 }], 40)
    p.set(drop + 0.2, 'r11', { dir: 'left' })
    p.add(drop, 0, (s) => s.splash(TUB.x, TUB.y, 30, 51))
    p.flinch(drop)
    p.shake(drop, 3, 0.3)
    p.mark(drop + 0.1, 'marjoram', 'scald')
    p.tween(drop, 0.3, 'marjoram', 'thrash', 1)
    // held under by the head and the shoulders, both of them leaning on her: up once, under again, the water over the
    // side, the steam
    p.hold(drop + 0.3, 3.6, 'r9', 'marjoram', 1)
    p.hold(drop + 0.3, 3.6, 'r11', 'marjoram', 0.9)
    p.tween(drop + 0.5, 0.4, 'marjoram', 'sink', 18)
    p.tween(drop + 1.5, 0.3, 'marjoram', 'sink', 6)
    p.add(drop + 1.6, 0, (s) => s.splash(TUB.x, TUB.y, 18, 52))
    p.tween(drop + 2, 0.4, 'marjoram', 'sink', 22)
    for (let i = 0; i < 4; i++) p.add(drop + 0.6 + i * 0.6, 0, (s) => s.splash(TUB.x + (i % 2 ? 8 : -8), TUB.y, 10 - i, 53 + i))
    p.tween(drop + 2, 2.2, 'marjoram', 'thrash', 0, (k) => k)
    p.add(drop, 4.6, (s, k) => { s.steamBoost = k < 1 ? 1 : 0.3 })
  },
  // lifted out of the tub scalded, carried to the next hook, beside him, hung up and opened
  'marjoram.hook': (p) => {
    p.cam(0, 380, 170, 2)
    p.tween(0.1, 0.4, 'marjoram', 'sink', 0)
    // out of the water a dead weight, as she'll hang (feet up the way they carry her), between the two of them by her
    // shoulders and her knees; and up on the fall from where they set her down under it, the same body all the way
    p.set(0.6, 'marjoram', { pose: 'body', hung: 'marjoram', rot: 0, z: 16, thrash: 0, sink: 0, x: TUB.x, y: TUB.y + 50 })
    p.add(0.6, 0, (s) => s.splash(TUB.x, TUB.y, 14, 60))
    const to = { x: HOOK.next, y: HOOK_Y }
    const lay = { x: to.x, y: HOOK_Y + 6 }
    const at = p.walk(0.7, 'marjoram', [{ x: 388, y: 196 }, lay], 50)
    // (each at her side, by the part of her he has: walking her across with her)
    p.follow(0.6, at - 0.6, 'r9', 'marjoram', 0.72, -1)
    p.follow(0.6, at - 0.6, 'r11', 'marjoram', 0.2, 1)
    p.set(at, 'r9', besideAt({ x: lay.x, y: lay.y - 7 - 16 + (heelLen(HUNG_H) * (2 * 0.72 - 1)) }, 0, -1))
    p.set(at, 'r11', besideAt({ x: lay.x, y: lay.y - 7 - 16 + (heelLen(HUNG_H) * (2 * 0.2 - 1)) }, 0, 1))
    p.set(at, 'r9', { dir: 'right' })
    p.set(at, 'r11', { dir: 'left' })
    p.tween(at, 0.3, 'marjoram', 'z', 4)
    p.cam(0.9, 340, 200, 1.8)
    p.set(at + 0.3, 'marjoram', { pose: 'hang', hung: 'marjoram', lift: 0, rot: 0 })
    p.tween(at + 0.35, 1.5, 'marjoram', 'lift', 1)
    p.hold(0.6, at + 0.1, 'r9', 'marjoram', 0.72)
    p.hold(0.6, at + 0.1, 'r11', 'marjoram', 0.2)
    // (this hook's fall comes down on the side away from the door)
    const fall = p.walk(at + 0.5, 'r11', [{ x: to.x + 42, y: to.y + 2 }], 60)
    p.set(fall, 'r11', { dir: 'left' })
    p.haul(fall, at + 1.85 - fall, 'r11')
    p.walk(at + 0.8, 'r9', [{ x: to.x - 48, y: to.y - 4 }], 40)
    p.flinch(at + 0.5)
    p.shake(at + 0.4, 1.2, 1.3)
    p.walk(0.4, 'r4', [{ x: 250, y: 214 }, { x: to.x - 26, y: to.y - 3 }], 70)
    p.set(at + 1.7, 'r4', { dir: 'right' })
    for (const [i, dt] of [0, 0.45].entries()) {
      p.tween(at + 1.9 + dt, 0.16, 'r4', 'swing', -1.2)
      p.tween(at + 2.06 + dt, 0.1, 'r4', 'swing', 1.2, (k) => k)
      p.spray(at + 2.16 + dt, to.x, to.y, 30 - i * 8, -0.3, 0.4, 14, 30, 40 + i)
      p.flinch(at + 2.16 + dt)
      p.shake(at + 2.16 + dt, 2, 0.18)
    }
    p.set(at + 2.7, 'marjoram', { hung: 'marjoram.open' })
    p.add(at + 2.7, 0, (s) => s.drip('marjoram', 6))
    p.pool(at + 2.7, to.x, to.y + 6, 26, 8, 6)
    p.stage(at + 2.7, 2.5, 'gutter', 0.75)
    p.tween(at + 2.8, 0.3, 'r4', 'swing', 0)
    p.walk(at + 2.9, 'r4', [{ x: 170, y: 200 }], 60)
    p.walk(at + 2.9, 'r9', [{ x: 440, y: 190 }], 60)
    p.set(at + 2.9, 'r11', { dir: 'down' })
    p.home(at + 3.0, 2.2)
  },
  // one of them out of the door after her, onto his bike and away down the lane with his lamp
  'rider.after': (p) => {
    p.cam(0, OUT.x, 270, 2.2)
    const out = p.walk(0, 'r11', [{ x: 300, y: 262 }, { x: 288, y: 300 }, { x: PARKED[0]![0] + 30, y: 316 }, { x: PARKED[0]![0], y: PARKED[0]![1] + 2 }], 90)
    p.cam(0.6, 220, 320, 2)
    p.add(out, 0, (s) => { s.parked[0] = false })
    p.set(out, 'r11', { pose: 'ride', hold: 'lamp', dir: 'left' })
    const gone = p.walk(out + 0.2, 'r11', [{ x: PARKED[0]![0] - 30, y: 332 }, ...LANE.slice(1)], 110, 'left')
    p.cam(out + 0.3, 110, 330, 1.8)
    p.set(gone, 'r11', { pose: 'gone' })
    p.home(gone - 0.4, 2)
  },
  // later, back up the lane slowly, alone, with something small under sacking, to the door
  'lamp.back': (p) => {
    p.cam(0, 110, 330, 4)
    p.set(0, 'r11', { pose: 'ride', hold: 'lamp', x: LANE[2]!.x, y: LANE[2]!.y, dir: 'right' })
    const back = p.walk(0.2, 'r11', [LANE[1]!, { x: PARKED[0]![0] - 20, y: 330 }, { x: PARKED[0]![0], y: PARKED[0]![1] + 2 }], 62, 'right')
    p.cam(1.4, 190, 320, 1.2)
    p.add(back, 0, (s) => { s.parked[0] = true })
    p.set(back, 'r11', { pose: 'stand', hold: 'bundle', x: PARKED[0]![0] + 26, y: 322, dir: 'right' })
    p.cam(back, OUT.x, 276, 1.8)
    p.walk(back + 0.2, 'r11', [{ x: 288, y: 300 }, { x: 288, y: 258 }], 54)
  },
  // on the last hook, without a word
  'lamp.hook': (p) => {
    p.cam(0, HOOK.last - 20, HOOK_Y - 20, 2.2)
    const at = p.walk(0, 'r11', [{ x: HOOK.last + 22, y: HOOK_Y + 2 }], 46)
    p.set(at, 'r11', { dir: 'left' })
    p.add(at + 0.4, 0, (s) => {
      const f = s.fig('bundle')
      Object.assign(f, { pose: 'hang', hung: 'bundle', lift: s.instant ? 1 : 0.6, x: HOOK.last, y: HOOK_Y, alpha: 1 })
    })
    p.set(at + 0.4, 'r11', { hold: null, marks: ['gore'] })
    p.tween(at + 0.4, 0.5, 'bundle', 'lift', 1)
    p.flinch(at + 0.4)
    p.add(at + 0.9, 0, (s) => s.drip('bundle', 8))
    p.pool(at + 1, HOOK.last, HOOK_Y + 4, 12, 4, 6)
    p.walk(at + 1, 'r11', [{ x: HOOK.last + 32, y: HOOK_Y - 6 }], 20)
    p.set(at + 1.6, 'r11', { dir: 'left' })
    p.home(at + 1.4, 2)
  },
  'untidy': (p) => {
    p.cam(0, 320, 210, 2)
    p.set(0.1, 'leader', { dir: 'right' })
    p.set(1.2, 'leader', { dir: 'up' })
    p.home(1.4)
  },
  // out of the door and down the yard to the plough: Barnaby tied there all night, listening. The leader goes out
  // into the yard ahead of the camera to watch, and stays out there till he comes back in for the iron.
  'barnaby.yard': (p) => {
    p.cam(0, OUT.x, 300, 1.6)
    p.walk(0, 'leader', [{ x: 318, y: 212 }, { x: 300, y: 262 }, { x: 300, y: 300 }, { x: 336, y: 322 }], 60)
    p.set(2.8, 'leader', { dir: 'left' })
    p.cam(1.4, PLOUGH.x + 40, PLOUGH.y - 20, 1.6)
    p.tween(2.2, 0.3, 'barnaby', 'fight', 0.5)
    p.tween(3.4, 0.6, 'barnaby', 'fight', 0)
  },
  // near dawn: his hands free on the plough's edge, and the share into the one stood over him, who's thrown back off
  // his feet and never gets up again (round 23: the kill has its own line, and the fight down to the river its own act)
  'barnaby.free': (p) => {
    p.stage(0, 2.5, 'dawn', 0.45)
    p.cam(0, PLOUGH.x + 44, PLOUGH.y - 10, 2.4)
    p.tween(0.1, 0.2, 'barnaby', 'fight', 1)
    p.tween(0.9, 0.2, 'barnaby', 'fight', 0)
    p.add(1, 0, (s) => { s.ropeCut = true })
    p.set(1.1, 'barnaby', { pose: 'stand', dir: 'right', hold: 'share' })
    p.tween(1.1, 0.2, 'barnaby', 'bob', -2)
    p.tween(1.3, 0.2, 'barnaby', 'bob', 0)
    p.set(1.1, 'r10', { dir: 'left' })
    p.blow(1.8, 'barnaby', 'r10', { kx: 6, blood: 34, z: 30, amp: 6, seed: 61, mark: 'bleed', from: -2.4, to: 1.6 })
    p.flash(1.8, BLOOD.bright, 0.4)
    const down = p.thrown(1.85, 'r10', { x: PLOUGH.x + 82, y: PLOUGH.y + 8 }, Math.PI / 2, { dur: 0.55, peak: 16 })
    p.mark(1.9, 'r10', 'throat')
    p.spray(1.95, PLOUGH.x + 60, PLOUGH.y, 24, 1, -0.1, 30, 60, 60)
    p.pool(down + 0.1, PLOUGH.x + 74, PLOUGH.y + 9, 22, 8, 5)
    p.spray(down + 0.3, PLOUGH.x + 78, PLOUGH.y + 4, 6, 1, 0, 18, 26, 62)
    // a twitch, and still
    p.tween(down + 0.5, 0.1, 'r10', 'rot', Math.PI / 2 + 0.12)
    p.tween(down + 0.6, 0.2, 'r10', 'rot', Math.PI / 2)
    p.add(down + 0.4, 0, (s) => s.drip('r10', 4))
    // he looks up the yard at the barn door, the share red
    p.set(down + 0.9, 'barnaby', { dir: 'up' })
    p.tween(down + 0.9, 0.3, 'barnaby', 'fight', 0.5)
  },
  // the rest come out of the barn for him, and he goes through them, down the yard, through the gate and across the
  // field to the river, roaring
  'barnaby.fights': (p) => {
    p.cam(0, 250, 380, 2.2)
    p.stage(0, 4, 'dawn', 0.75)
    p.set(0, 'barnaby', { dir: 'right' })
    const runners = ['r5', 'r7', 'r8', 'r3'] as const
    runners.forEach((id, i) => {
      p.set(0, id, { x: 288 + (i - 1.5) * 22, y: 262 + (i % 2) * 8, rot: 0, z: 0 })
      p.walk(0.1 + i * 0.12, id, [{ x: 288 + (i - 1.5) * 22, y: 300 }, { x: 222 + i * 24, y: 372 + (i % 2) * 14 }], 100)
    })
    // through them: one, two
    p.walk(1, 'barnaby', [{ x: 236, y: 390 }], 80)
    p.blow(1.6, 'barnaby', 'r5', { kx: 5, ky: -3, blood: 16, z: 30, amp: 4, seed: 63, from: -2, to: 1.5, mark: 'bleed' })
    p.thrown(1.65, 'r5', { x: 258, y: 362 }, -Math.PI / 2, { dur: 0.4, peak: 10 })
    p.blow(2.1, 'barnaby', 'r7', { kx: 5, blood: 14, z: 26, amp: 4, seed: 64, from: -2, to: 1.5 })
    p.thrown(2.15, 'r7', { x: 290, y: 392 }, Math.PI / 2, { dur: 0.4, peak: 10 })
    p.set(2.4, 'barnaby', { hold: null })
    // down the yard, through the gate, across the field, roaring
    const run = p.walk(2.4, 'barnaby', [{ x: 280, y: 400 }, GATE, { x: 320, y: 458 }, { x: BEND.x, y: BEND.y - 6 }], 84)
    p.add(2.4, run - 2.4, (s, k) => { s.roar = k < 1 ? 1 : 0 })
    const ring = new Map(RIVER_RING.map(([id, x, y]) => [id, { x, y }]))
    p.walk(2.6, 'r8', [{ x: 268, y: 408 }, GATE, { x: 300, y: 462 }, ring.get('r8')!], 82)
    p.walk(2.8, 'r3', [{ x: 300, y: 402 }, { x: GATE.x + 14, y: GATE.y }, { x: 352, y: 470 }, ring.get('r3')!], 82)
    p.tween(2.9, 0.4, 'r5', 'rot', 0)
    p.tween(2.9, 0.4, 'r7', 'rot', 0)
    p.walk(3.3, 'r5', [{ x: 292, y: 400 }, GATE, ring.get('r5')!], 80)
    p.walk(3.3, 'r9', [{ x: 288, y: 300 }, { x: 300, y: 398 }, GATE, ring.get('r9')!], 96)
    p.cam(2.7, GATE.x, GATE.y + 20, 2)
    p.cam(run - 0.8, BEND.x, BEND.y - 30, 2)
  },
  // four of them hold him under at the bend, and he fights it all the way (round 24: it was close to a still): he comes
  // up three times, roaring, his arms going, the water thrown white; they shove him down by the head and the shoulders,
  // lunging on him in turn; he throws one of them off backwards into the river, who wades back in; the current pulling
  // the lot of them along. Then, made to look, Loin; and back to the river as the last of it goes out of him.
  'barnaby.river': (p) => {
    p.cam(0, BEND.x, BEND.y - 30, 2)
    p.set(0, 'barnaby', { pose: 'swim', sink: 10, dir: 'down', thrash: 1, x: BEND.x, y: BEND.y, rot: 0 })
    for (const [id, x, y, dir] of RIVER_RING) p.set(0, id, { pose: 'swim', sink: 5, x, y, rot: 0, dir })
    p.add(0.1, 0, (s) => s.splash(BEND.x, BEND.y, 40, 70))
    const END = 8.4
    // their hands on him: his head and his shoulders (the one thrown off lets go till he's back)
    const grips = [1, 0.85, 0.9, 0.8]
    RIVER_RING.forEach(([id], i) => {
      if (id === 'r3') { p.hold(0.2, 1.7, id, 'barnaby', grips[i]!); p.hold(3, END - 3.2, id, 'barnaby', grips[i]!) }
      else p.hold(0.2, END - 0.4, id, 'barnaby', grips[i]!)
    })
    p.add(0, END, (s, k) => riverStruggle(s, k * END))
    // the splashes as he comes up and goes down, wherever the current has him
    for (let i = 0; i < 14; i++) {
      const at = 0.4 + i * 0.42
      p.add(at, 0, (s) => { const b = s.fig('barnaby'); s.splash(b.x + ((i * 7) % 15) - 7, b.y, Math.max(6, 22 - i), 73 + i) })
    }
    for (const at of [1.25, 3.75]) { p.shake(at, 2, 0.3); p.add(at, 0, (s) => { const b = s.fig('barnaby'); s.splash(b.x, b.y, 34, 90 + at) }) }
    // he gets an arm free and throws the one on his right off him, backwards into the water
    p.add(1.9, 0, (s) => { const r = s.fig('r3'); s.impact(r.x - 6, r.y - 18); s.splash(r.x + 10, r.y, 26, 95) })
    p.shake(1.9, 3, 0.25)
    p.add(0.8, 5, (s, k) => { s.bubbles = k < 1 ? 0.3 + k * 0.7 : 0 })
    // back up through the door to the post: the fist in his neck makes sure he does
    p.cam(5.6, POST.x, POST.y + 40, 2.6)
    p.tween(6.3, 0.15, 'loin', 'bob', -2)
    p.shake(6.3, 1.5, 0.2)
    p.tween(6.6, 0.4, 'loin', 'bob', 0)
    p.tween(6.3, 0.3, 'loin', 'fight', 0.7)
    p.tween(7, 0.4, 'loin', 'fight', 0)
    p.flinch(6.3)
    // and the river again, the last of it: one arm up, and down
    p.cam(7.2, BEND.x - 8, BEND.y - 30, 3)
    p.add(7.9, 0, (s) => { const b = s.fig('barnaby'); s.splash(b.x, b.y, 12, 99) })
    p.add(7.6, 1.4, (s, k) => { s.bubbles = k < 1 ? 1 - k : 0 })
  },
  // the current takes him round the bend: face down, turning slowly, carried off the bottom of the picture where the
  // river goes on round the bend (round 24: he faded out in open water)
  'river.after': (p) => {
    p.cam(0, BEND.x - 30, BEND.y, 2)
    p.set(0.5, 'barnaby', { pose: 'swim', sink: 26, thrash: 0, rot: Math.PI / 2, alpha: 1 })
    const gone = p.walk(0.6, 'barnaby', [{ x: 312, y: 522 }, { x: 290, y: 556 }, { x: 270, y: 596 }], 30)
    p.tween(0.6, gone - 0.6, 'barnaby', 'rot', Math.PI / 2 + 0.9, (k) => k)
    p.set(gone, 'barnaby', { pose: 'gone' })
    // (round 25: once he'd gone they stood in a row for two seconds) they wade out up the bank, shake the river off
    // their arms and heads, and go back up through the gap in the hedge into the yard, one after another
    const outs = new Map<string, number>()
    RIVER_BACK.forEach(([id, bank], i) => {
      const t0 = 0.3 + i * 0.2
      const out = p.walk(t0, id, [bank], 34)
      outs.set(id, out)
      p.tween(t0, out - t0, id, 'sink', 0)
      p.set(out, id, { pose: 'stand', sink: 0, rot: 0 })
      p.add(out, 0, (s) => s.splash(bank.x, bank.y + 2, 10, 140 + i))
      // the shake: a jerk of the head and the arms going, the water thrown off
      p.tween(out + 0.05, 0.12, id, 'bob', -2)
      p.tween(out + 0.17, 0.2, id, 'bob', 0)
      p.tween(out, 0.15, id, 'fight', 0.9)
      p.tween(out + 0.5, 0.2, id, 'fight', 0)
      p.add(out + 0.1, 0, (s) => s.splash(bank.x, bank.y - 18, 8, 150 + i))
    })
    // the one stood by the gap steps out of it, round the top of the body, and stands over it on the far side
    p.set(p.walk(0.4, 'r7', [{ x: 250, y: 376 }, { x: RIVER_GUARD.x, y: 384 }, RIVER_GUARD], 40), 'r7', { dir: 'right' })
    // up through the gap one at a time, the nearest it first: the first two go left along the front of the yard, the
    // furthest first, the other two right (above the bikes by the hedge), the furthest first, so nobody walks past one
    // already stood where he stopped; everyone ends a body's width off the road the bikes go out along at sunrise
    const order = GAP_ORDER.map((id) => RIVER_BACK.find((r) => r[0] === id)!)
    let gapFree = 0
    for (const [id, bank, yard] of order) {
      const ready = outs.get(id)! + 0.8
      const up = { x: bank.x, y: GAP_IN[0]!.y + 10 }
      const toGap = (bank.y - up.y + Math.hypot(GAP_IN[0]!.x - up.x, GAP_IN[0]!.y - up.y)) / BACK_WALK
      const start = Math.max(ready, 1.9, gapFree - toGap)
      gapFree = start + toGap + GAP_GAP
      const turn = yard.x < GATE.x ? [{ x: GAP_IN[1]!.x, y: BACK_LANE_Y }, { x: yard.x, y: BACK_LANE_Y }] : []
      const pts = [up, ...GAP_IN, ...turn, yard]
      p.walk(start, id, pts, BACK_WALK)
    }
    p.cam(gone - 0.4, GATE.x, GATE.y + 10, 1.6)
  },
  // in the grey light the leader comes back in from the yard (round 25: the whole act played before its line, so the
  // line about him coming in landed over the iron already on Loin's shoulder; now the walk in is an act of its own):
  // in at the door, along the front of the barn and up past the tub's right side, never through it, to the forge by
  // Barnaby's bench; the coals blown up as he takes the iron out, white at the tip, and he turns back with it
  'iron.walk': (p) => {
    p.cam(0, OUT.x, 270, 2.2)
    p.stage(0, 2.5, 'dawn', 1)
    p.set(0, 'leader', { pose: 'stand', hold: null })
    const at = p.walk(0.1, 'leader', IRON_IN, 120)
    p.cam(0.9, 420, 200, 1.8)
    p.set(at, 'leader', { dir: 'up' })
    p.add(at + 0.1, 0.3, (s, k) => { s.forgeFlare = k < 1 ? 1 : 0 })
    p.add(at + 0.25, 0, (s) => { s.ironInFire = false })
    p.set(at + 0.25, 'leader', { hold: 'iron.hot' })
    p.stage(at + 0.25, 0.1, 'ironHeat', 1)
    p.walk(at + 0.45, 'leader', [IRON_TURN], 105)
    p.cam(at + 0.3, 440, 170, 2)
  },
  // to the post with it, round the front of the tub and under the hooks, and into his shoulder from beside him, so
  // the iron and the mark are both in view; held there while he screams himself hoarse: his eyes screwed shut and
  // his mouth wide, the smoke coming off the tip at the shoulder
  'iron': (p) => {
    p.stage(0, 0.1, 'dawn', 1)
    p.set(0, 'leader', { pose: 'stand', hold: 'iron.hot' })
    p.add(0, 0, (s) => { s.ironInFire = false; if (s.ironHeat < 1) s.ironHeat = 1 })
    const there = p.walk(0.1, 'leader', [{ x: 392, y: IRON_TURN.y }, IRON_AT], 105)
    // (round 27) the one stood by the hooks steps back a pace as he comes, so the leader passes behind him clear
    const r11 = p.where('r11')
    p.walk(0, 'r11', [{ x: r11.x + 4, y: r11.y + 12 }], 40)
    // the one stood by the post steps back out of his way, up beside the post on the far side
    // (round 27: he stepped aside as the leader came, and the two of them made one shape): at once, and clear of the
    // leader's way to the post before the leader turns up it
    p.walk(0, 'r2', [{ x: 384, y: 112 }], 64)
    p.cam(0, POST.x + 40, POST.y - 6, 2.4)
    p.set(there, 'leader', { dir: 'left', swing: 0.6 })
    p.tween(there + 0.2, 0.2, 'leader', 'swing', IRON_PRESS)
    const t = there + 0.4
    p.mark(t, 'loin', 'brand')
    p.flash(t, FIRE.orange, 0.3)
    p.shake(t, 4, 1.6)
    p.tween(t, 0.2, 'loin', 'fight', 1)
    p.tween(t, 0.12, 'loin', 'bob', -2)
    // (round 26: the line that tells the press came before it was shown) the act ends with the iron in him and Loin
    // screaming, and both go on under the line: nothing here turns them off; the next act does
    p.add(t, 0, (s) => { s.burning = 1; s.scream = 1 })
    p.add(t, IRON_SCREAM, () => undefined)
  },
  // still in him under the line, then off the boil: the scream going hoarse, Loin sagging against the rope, the iron
  // still on his shoulder and its smoke thinning (round 26: the aftermath, after the line that tells the press)
  'iron.hold': (p) => {
    p.cam(0, POST.x + 36, POST.y - 6, 2.2)
    p.add(0, 0, (s) => { if (!s.instant) { s.burning = 1; s.scream = 1 } })
    p.shake(0, 2, 0.8)
    p.add(0, 1.4, (s, k) => { s.burning = k < 1 ? 1 : 0; s.scream = k < 1 ? 1 : 0 })
    p.tween(1.2, 0.8, 'loin', 'fight', 0.1)
    p.tween(1.2, 0.8, 'loin', 'bob', 1)
    p.stage(0, 2, 'ironHeat', 0.3)
    p.add(1.4, 1, (s, k) => { s.smoking = k < 1 ? 1 - k * 0.5 : 0.5 })
  },
  // the iron off him, the smoke off the mark, and Loin hanging in the rope; at the back two of them kick the tub over
  // (the water across the boards and onto the fire, the steam going up) and start dragging it out on its side
  'branded': (p) => {
    p.tween(0, 0.3, 'leader', 'swing', 0.5)
    p.walk(0.3, 'leader', [{ x: POST.x + 42, y: POST.y + 8 }], 24)
    p.add(0.6, 0, (s) => { s.ironOnFloor = { x: POST.x + 50, y: POST.y + 20 } })
    p.set(0.6, 'leader', { hold: null, dir: 'left' })
    p.add(0.4, 2.5, (s, k) => { s.smoking = k < 1 ? 1 - k * 0.6 : 0.4 })
    p.tween(0.5, 1, 'loin', 'bob', 3)
    p.cam(0.2, POST.x + 30, POST.y - 4, 2)
    // to the front of the tub, one either side, and over it goes toward them
    const a = p.walk(0, 'r2', [{ x: 392, y: 150 }, { x: TUB.x - 36, y: TUB.y + 30 }], 110)
    const b = p.walk(0, 'r11', [{ x: 476, y: 200 }, { x: TUB.x + 36, y: TUB.y + 30 }], 110)
    const tip = Math.max(a, b) + 0.1
    p.set(tip - 0.05, 'r2', { dir: 'up' })
    p.set(tip - 0.05, 'r11', { dir: 'up' })
    p.add(tip, 0, (s) => s.tipTub())
    p.set(tip, 'tub', { x: TUB.x, y: TUB.y + 32 })
    p.tween(tip, 0.12, 'tub', 'z', 6)
    p.tween(tip + 0.12, 0.2, 'tub', 'z', 0)
    p.shake(tip, 2, 0.25)
    p.walk(tip, 'r2', [{ x: TUB.x - 40, y: TUB.y + 44 }], 60)
    p.walk(tip, 'r11', [{ x: TUB.x + 40, y: TUB.y + 44 }], 60)
    p.add(tip, 1.4, (s, k) => { s.steamBoost = k < 1 ? 2.5 * (1 - k) : 0 })
    p.stage(tip, 0.6, 'fireOut', 1)
    // and off with it, round the right of the hooks, one at each end
    p.drag(tip + 0.6, 'tub', ['r11', 'r2'], TUB_OUT.slice(0, 2), 80)
  },
  // he crouches in front of the post, low and close, and wipes Loin's face with his handkerchief; behind him the tub
  // goes along the front of the barn and out of the door, lifted over Bracken, and is left on its side by the wall
  'handkerchief': (p) => {
    const at = p.walk(0, 'leader', [{ x: POST.x + 34, y: POST.y + 16 }, CROUCH], 30)
    p.set(at, 'leader', { dir: 'left', pose: 'crouch', hold: 'cloth' })
    p.tween(at, 0.2, 'leader', 'bob', 2)
    p.tween(at + 0.2, 0.2, 'leader', 'bob', 0)
    for (let i = 0; i < 3; i++) {
      p.tween(at + 0.4 + i * 0.5, 0.25, 'leader', 'swing', -0.5)
      p.tween(at + 0.65 + i * 0.5, 0.25, 'leader', 'swing', 0.4)
    }
    p.tween(0.9, 1.2, 'loin', 'bob', 1)
    p.add(1.2, 0, (s) => { const f = s.fig('loin'); f.marks = f.marks.filter((m) => m !== 'mouth').concat('wiped') })
    p.cam(0, POST.x + 10, POST.y + 2, 2)
    const out = p.drag(0, 'tub', ['r11', 'r2'], TUB_OUT.slice(2), 80)
    // lifted over Bracken in the door, and down
    const door = 0 + Math.hypot(TUB_OUT[2]!.x - TUB_OUT[1]!.x, TUB_OUT[2]!.y - TUB_OUT[1]!.y) / 80
    p.tween(door - 0.2, 0.3, 'tub', 'z', 9)
    p.tween(door + 0.4, 0.3, 'tub', 'z', 0)
    p.add(out, 0, (s) => s.dust(TUB_LEFT.x, TUB_LEFT.y, 8))
    p.walk(out + 0.1, 'r11', [{ x: 199, y: 324 }], 50)
    p.walk(out + 0.1, 'r2', [{ x: 268, y: 328 }], 50)
  },
  // gloves on, the fist lets go, and out, all of them, each onto his own bike and away down the lane in single file,
  // in no hurry, the sun coming up (round 25: they got on in a knot of wheels among the rows, and the file rode over
  // Loin's bike): the bikes stand in two rows with the road between, everyone walks that road to his own and steps
  // off it to get on, and nobody rides off along it while anyone's still walking it ahead of him
  'riders.go': (p) => {
    p.set(0, 'leader', { pose: 'stand', hold: 'glove', swing: 0 })
    p.stage(0, 1.2, 'gloves', 0)
    p.set(1.2, 'leader', { hold: null })
    p.stage(1, 0.3, 'held', 0)
    p.add(1, 0, (s) => s.grips.delete('loin'))
    p.tween(1.1, 0.6, 'loin', 'bob', 4)
    p.stage(0.5, 7, 'sun', 1)
    const carry = carryOff(p)
    carry.after(goPlan(p, carry.starts))
    p.cam(1.0, 300, 330, 2)
    p.cam(3.6, 290, 340, 1.4)
    p.cam(6.2, 200, 340, 1.4)
  },
  // the bike against the barn in the morning sun, the crate on its back
  'crate': (p) => {
    p.cam(0, BIKE.x, BIKE.y - 30, 1.4)
  },
}

/** The acts, in the story's order: `set(at)` does every one up to and including `at`. */
export const ACT_ORDER: readonly string[] = [
  'barn.in', 'loin.punched', 'loin.tied', 'loin.held', 'stool', 'nod', 'tusker.in', 'tusker.block', 'loin.looks', 'tusker.cut',
  'tusker.hook', 'tusker.open', 'hours', 'loin.begs', 'leader.listens', 'marjoram.in', 'marjoram.looks', 'crate.door', 'leader.asks',
  'marjoram.spits', 'marjoram.tub', 'marjoram.hook', 'rider.after', 'lamp.back', 'lamp.hook', 'untidy', 'barnaby.yard', 'barnaby.free',
  'barnaby.fights', 'barnaby.river', 'river.after', 'iron.walk', 'iron', 'iron.hold', 'branded', 'handkerchief', 'riders.go', 'crate',
]

/** Every act there is, by id (for the tests' sake: every act the story names is here). */
export const ACT_IDS: readonly string[] = Object.keys(ACTS)

// ---------------- the stage ----------------

/** The night in the barn, live: the people, what they've done, the camera and the light. */
export class NightStage {
  readonly id: string
  private figs: Fig[] = cast()
  /** The last act done (played to its end, or done at once). */
  last: string | null = null
  private plan: Op[] = []
  private t = 0
  private end = 0
  private playing: string | null = null
  /** Doing acts at once (a reload): nothing thrown, nothing shakes, pools at their size. */
  instant = false
  cam: P = { x: POST.x, y: POST.y }
  camTo: P = { x: POST.x, y: POST.y }
  camRate = 2.4
  shakeAmp = 0
  shakeFor = 0
  flash: { col: string; a: number } | null = null
  knock = new Map<string, P>()
  // what the night has done to the place
  tied = 0
  held = 0
  gutter = 0
  gloves = 0
  lantern = 1
  dawn = 0
  sun = 0
  ironHeat = 1
  ironInFire = true
  /** The forge's coals blown up as the iron's taken out of them. */
  forgeFlare = 0
  ironOnFloor: P | null = null
  /** The tub kicked over off its bricks (it's a thing on the floor then, `tub`), and its water on the fire. */
  tubOff = false
  fireOut = 0
  /** The water across the boards from the tub, spreading. */
  wet: Pool[] = []
  stool: P | null = { x: 432, y: 196 }
  parked = PARKED.map(() => true)
  ropeCut = false
  laugh = 0
  roar = 0
  burning = 0
  /** Loin screaming (the iron): his eyes screwed shut and his mouth wide. */
  scream = 0
  /** The cleaver in the block (out of it while it's in a hand). */
  cleaverIn = true
  /** Who's hauling on a hook's fall. */
  hauling = new Set<string>()
  /** Loin flinching at what he's made to watch (eyes wide), and how much the night's in his face since the first kill. */
  flinch = 0
  grief = 0
  /** Hands on someone (a lift, a drag, holding under): by key, who holds whom and where. */
  holds = new Map<string, { by: string; on: string; frac: number }>()
  /** Where a blow lands, for a moment: a burst drawn over everything. */
  private impacts: { x: number; y: number; t: number }[] = []
  smoking = 0
  bubbles = 0
  /** Barnaby up out of the water, his mouth open on a breath. */
  gasp = 0
  steamBoost = 0
  spit: P | null = null
  /** Whose hand is in whose bristles: the held one's id to the holder's. */
  grips = new Map<string, string>()
  /** The knife's stroke as it's drawn across (a to b, k of the way). */
  slashing: { a: P; b: P; k: number } | null = null
  pools: Pool[] = []
  private drops: Drop[] = []
  private puffs: Puff[] = []
  private drips: { id: string; until: number; next: number }[] = []
  private time = 0
  /** The floor's stains, the size of the stage: blood thrown, run and dragged, which stays (null with no canvas: a test). */
  readonly stains: G | null
  private readonly floor: HTMLCanvasElement | null
  private readonly stainCanvas: HTMLCanvasElement | null
  private readonly sprites = new Map<string, HTMLCanvasElement>()
  private readonly look: (who: string) => string
  private readonly mapW: number
  private readonly mapH: number
  private lightBuf: Float32Array | null = null
  private view = H - 86

  constructor(id: string, look: (who: string) => string) {
    this.id = id
    this.look = look
    const map = MAPS['lowfield.barn.night']
    this.mapW = (map?.rows[0]?.length ?? 24) * 24
    this.mapH = (map?.rows.length ?? 23) * 24
    // where there's no canvas to draw on (the tests), the stage still acts: only the paint is left out
    const drawable = typeof document !== 'undefined' && !!document.createElement('canvas').getContext?.('2d')
    if (drawable) {
      const art = map ? drawMap(map) : canvas(this.mapW, this.mapH)[0]
      const [floor, fg] = canvas(art.width, art.height)
      fg.drawImage(art, 0, 0)
      dressFloor(fg)
      this.floor = floor
      const [sc, sg] = canvas(art.width, art.height)
      this.stainCanvas = sc
      this.stains = sg
    } else {
      this.floor = null
      this.stainCanvas = null
      this.stains = null
    }
    this.figs.push(fig('bundle', 'bundle', HOOK.last, HOOK_Y, 'down', { pose: 'gone' }))
  }

  fig(id: string): Fig {
    let f = this.figs.find((x) => x.id === id)
    if (!f) { f = fig(id, 'rider', 0, 0, 'down', { pose: 'gone' }); this.figs.push(f) }
    return f
  }

  /** Whether an act is still playing. */
  get busy(): boolean {
    return this.playing !== null
  }

  /** Puts the stage as it stood at the end of `at` (every act up to it done at once), unless it's there already. */
  set(at: string): void {
    if (this.last === at) return
    const upto = ACT_ORDER.indexOf(at)
    if (upto < 0) return
    this.instant = true
    for (const id of ACT_ORDER.slice(0, upto + 1)) this.doAll(id)
    this.instant = false
    this.cam = { ...this.camTo }
    this.last = at
  }

  /** Plays an act from its start; the script waits on `busy`. */
  play(id: string): void {
    if (!ACTS[id]) { this.last = id; return }
    const p = new Plan(this)
    ACTS[id]!(p)
    let ops = p.ops
    if (RM) {
      // one cut per framing, never a hop after every move
      const cams = ops.filter((o) => o.cam).map((o) => ({ at: o.at, x: o.cam!.x, y: o.cam!.y }))
      ops = [...ops.filter((o) => !o.cam), ...rmCuts(cams).map(({ at, x, y }) => ({ at, dur: 0, run: (s: NightStage) => { s.cam = { x, y }; s.camTo = { x, y } } }))]
    }
    this.plan = ops.sort((a, b) => a.at - b.at)
    this.t = 0
    this.end = p.end + 0.35
    this.playing = id
  }

  private doAll(id: string): void {
    const fn = ACTS[id]
    if (!fn) return
    const p = new Plan(this)
    fn(p)
    for (const op of p.ops.sort((a, b) => a.at - b.at)) if (!op.fx) op.run(this, 1)
    for (const f of this.figs) { f.hit = 0; f.bob = 0; f.fight = 0; f.thrash = f.pose === 'swim' ? f.thrash : 0 }
    this.knock.clear()
    this.hauling.clear(); this.flinch = 0
    this.laugh = 0; this.roar = 0; this.burning = 0; this.scream = 0; this.spit = null; this.steamBoost = 0; this.bubbles = 0; this.gasp = 0; this.slashing = null
    this.impacts = []
    for (const pl of this.pools) pl.k = 1
    for (const w of this.wet) w.k = 1
    this.drips = []
  }

  update(dt: number): void {
    this.time += dt
    const before = new Map(this.figs.map((f) => [f, { x: f.x, y: f.y }]))
    if (this.playing) {
      this.t += dt
      for (const op of this.plan) {
        if (op.done || op.at > this.t) continue
        const k = op.dur > 0 ? Math.min(1, (this.t - op.at) / op.dur) : 1
        op.run(this, k)
        if (k >= 1) op.done = true
      }
      if (this.t >= this.end && this.plan.every((o) => o.done)) { this.last = this.playing; this.playing = null }
    }
    for (const f of this.figs) {
      const b = before.get(f)!
      const d = Math.hypot(f.x - b.x, f.y - b.y)
      f.moved = d > 0.01
      if (f.moved) f.walked += d
      f.hit = Math.max(0, f.hit - dt)
    }
    // the camera eases toward where the act wants it; under Reduce Motion it cuts there instead, never drifting
    const k = RM ? 1 : 1 - Math.exp(-dt * this.camRate)
    this.cam = { x: this.cam.x + (this.camTo.x - this.cam.x) * k, y: this.cam.y + (this.camTo.y - this.cam.y) * k }
    this.shakeFor = Math.max(0, this.shakeFor - dt)
    if (!this.shakeFor) this.shakeAmp = 0
    if (this.flash) { this.flash.a -= dt * 1.6; if (this.flash.a <= 0) this.flash = null }
    for (const pl of [...this.pools, ...this.wet]) pl.k = Math.min(1, pl.k + dt / Math.max(0.1, pl.grow))
    this.stepDrops(dt)
    this.stepPuffs(dt)
    for (const im of this.impacts) im.t += dt
    this.impacts = this.impacts.filter((im) => im.t < 0.16)
    // blood still running off the hung and the hurt, a drop at a time
    for (const d of this.drips) {
      if (this.time > d.until) continue
      d.next -= dt
      if (d.next > 0) continue
      d.next = 0.25 + Math.random() * 0.35
      const f = this.fig(d.id)
      const z = f.pose === 'hang' ? 8 : 22
      this.drops.push({ x: f.x + (Math.random() - 0.5) * 6, y: f.y + 1, z, vx: 0, vy: 0, vz: 0, col: BLOOD.mid, size: 1 })
    }
    this.drips = this.drips.filter((d) => this.time <= d.until)
    // the steam off the tub, the smoke off the brand
    if (!RM) {
      const steam = 0.25 + this.steamBoost * 0.9
      if (Math.random() < steam * dt * 10) this.puffs.push({ x: TUB.x + (Math.random() - 0.5) * 34, y: TUB.y - 4, t: 0, life: 2.4, vx: (Math.random() - 0.5) * 4, vy: -14, r: 3, col: '#c8c4bc' })
      // the smoke off the iron's tip at his shoulder, and off the mark after: up and away from his face, out over the
      // leader's arm
      if (this.smoking && Math.random() < this.smoking * dt * 12) this.puffs.push({ x: SHOULDER.x + 2, y: SHOULDER.y - 1, t: 0, life: 1.6, vx: 8 + Math.random() * 6, vy: -9, r: 1.5, col: '#8a8480' })
      if (this.burning && Math.random() < dt * 30) this.puffs.push({ x: BRAND.x, y: BRAND.y - 1, t: 0, life: 1.2, vx: 10 + Math.random() * 8, vy: -12, r: 1.5, col: '#a09890' })
      if (this.bubbles && Math.random() < this.bubbles * dt * 8) this.puffs.push({ x: BEND.x + (Math.random() - 0.5) * 14, y: BEND.y - 2, t: 0, life: 0.6, vx: 0, vy: 0, r: 1.5, col: '#e8f0f8' })
    }
  }

  /** Blood thrown from a point: drops that fly, land and stay (at once, where they'd land, when done at once). */
  spray(x: number, y: number, z: number, dx: number, dy: number, n: number, force: number, seed: number): void {
    const R = rnd(seed)
    const len = Math.hypot(dx, dy) || 1
    const ux = dx / len, uy = dy / len
    for (let i = 0; i < n; i++) {
      const a = (R() - 0.5) * 1.3
      const sp = force * (0.35 + R() * 0.8)
      const vx = (ux * Math.cos(a) - uy * Math.sin(a)) * sp
      const vy = (ux * Math.sin(a) + uy * Math.cos(a)) * sp * 0.6
      const vz = 10 + R() * 30
      const d: Drop = { x, y, z, vx, vy, vz, col: R() < 0.45 ? BLOOD.bright : BLOOD.mid, size: R() < 0.5 ? 2 : 1 }
      if (this.instant) {
        // where it would have come down
        const tLand = (vz + Math.sqrt(vz * vz + 2 * 160 * z)) / 160
        this.land({ ...d, x: x + vx * tLand, y: y + vy * tLand })
      } else this.drops.push(d)
    }
  }

  /** A body that goes on dripping for a while. */
  drip(id: string, seconds: number): void {
    if (this.instant || RM) return
    this.drips.push({ id, until: this.time + seconds, next: 0 })
  }

  /** The tub kicked over toward the door: on its side on the floor in front of its bricks, its water across the boards and the fire. */
  tipTub(): void {
    this.tubOff = true
    Object.assign(this.fig('tub'), { look: 'tub', pose: 'tipped', x: TUB.x, y: TUB.y + 32, dir: 'down', z: 0, rot: 0, alpha: 1, marks: [] })
    this.wet.push({ x: TUB.x - 14, y: TUB.y + 50, rx: 46, ry: 14, grow: 1.2, k: this.instant ? 1 : 0 })
    this.splash(TUB.x, TUB.y + 30, 50, 120)
    this.dust(TUB.x, TUB.y + 30, 6)
  }

  /** A blow landing: a burst for a moment, over everything. */
  impact(x: number, y: number): void {
    if (this.instant || RM) return
    this.impacts.push({ x, y, t: 0 })
  }

  /** Dust up off the floor where someone lands. */
  dust(x: number, y: number, n: number): void {
    if (this.instant || RM) return
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      this.puffs.push({ x: x + Math.cos(a) * 6, y: y + Math.sin(a) * 2, t: 0, life: 0.5, vx: Math.cos(a) * 14, vy: Math.sin(a) * 4 - 4, r: 2, col: '#8a7a64' })
    }
  }

  /** The colour a hit flashes someone, or none: only the family flash, white, and never under a flash of the screen in red. */
  hitTint(id: string): string | null {
    if (!VICTIMS.has(id)) return null
    if (this.flash && this.flash.col.toLowerCase() !== '#ffffff') return null
    return '#ffffff'
  }

  /** Water thrown up white (the tub, the river). */
  splash(x: number, y: number, n: number, seed: number): void {
    if (this.instant) return
    const R = rnd(seed)
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2, sp = 10 + R() * 34
      this.drops.push({ x, y, z: 2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.5, vz: 20 + R() * 30, col: R() < 0.5 ? '#f4f8ff' : '#b8c8d8', size: R() < 0.3 ? 2 : 1 })
    }
  }

  private land(d: Drop): void {
    if (d.col.startsWith('#f4') || d.col.startsWith('#b8')) return
    const g = this.stains
    if (!g) return
    rect(g, d.x, d.y, d.size, d.size, d.col === BLOOD.bright ? BLOOD.mid : BLOOD.dark)
    if (d.size > 1) rect(g, d.x + 1, d.y + 1, 1, 1, BLOOD.deep)
  }

  private stepDrops(dt: number): void {
    const out: Drop[] = []
    for (const d of this.drops) {
      d.x += d.vx * dt
      d.y += d.vy * dt
      d.vz -= 160 * dt
      d.z += d.vz * dt
      if (d.z <= 0) this.land(d)
      else out.push(d)
    }
    this.drops = out.length > 900 ? out.slice(-900) : out
  }

  private stepPuffs(dt: number): void {
    for (const p of this.puffs) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt }
    this.puffs = this.puffs.filter((p) => p.t < p.life)
    if (this.puffs.length > 300) this.puffs = this.puffs.slice(-300)
  }

  // ---------------- drawing ----------------

  /**
   * The stage on the game's grid, `boxUp` with a line's box over its foot: the camera then frames what it's on in what
   * the box leaves.
   */
  draw(g: G, boxUp: boolean): void {
    if (!this.floor || !this.stainCanvas) return
    // the box's top over the floor: the camera frames what's left over it, easing as the box comes and goes
    this.view += ((boxUp ? H - 86 : H) - this.view) * (this.instant || RM ? 1 : 0.2)
    const view = this.view
    // (a shake stays inside the map too: round 24, the iron's shake showed the black over the barn's top wall)
    const sx = this.shakeAmp && !RM ? (Math.random() - 0.5) * 2 * this.shakeAmp : 0
    const sy = this.shakeAmp && !RM ? (Math.random() - 0.5) * 2 * this.shakeAmp : 0
    const { cx, cy } = viewAt(this.cam.x + sx, this.cam.y + sy, this.mapW, this.mapH, view)
    g.save()
    g.fillStyle = '#05070c'
    g.fillRect(0, 0, W, H)
    g.translate(-cx, -cy)
    g.drawImage(this.floor, 0, 0)
    // past the map's foot (the camera low on the river as a line's box goes), the river runs on, mirrored, never black
    if (cy + H > this.mapH) {
      const band = Math.min(96, this.mapH)
      g.save()
      g.translate(0, this.mapH * 2)
      g.scale(1, -1)
      g.drawImage(this.floor, 0, this.mapH - band, this.mapW, band, 0, this.mapH - band, this.mapW, band)
      g.restore()
    }
    // the tub's water over the boards: darker wood, a cold sheen on it
    for (const w of this.wet) {
      const k = Math.sqrt(w.k)
      if (k < 0.05) continue
      g.globalAlpha = 0.5
      oval(g, w.x, w.y, w.rx * k, w.ry * k, '#1c1610')
      g.globalAlpha = 0.25
      oval(g, w.x - 6, w.y - 2, w.rx * k * 0.55, w.ry * k * 0.4, '#8a9aa8')
      g.globalAlpha = 1
    }
    this.drawGutter(g)
    g.drawImage(this.stainCanvas, 0, 0)
    for (const pl of this.pools) {
      const k = Math.sqrt(pl.k)
      if (k > 0.05) pool(g, pl.x, pl.y, pl.rx * k, pl.ry * k)
    }
    // Bracken, lying across the door all night: they step over her
    const dog = this.dogArt()
    g.drawImage(dog, Math.round(DOOR.x - dog.width / 2), Math.round(DOOR.y + 16 - dog.height))
    if (this.ironOnFloor) drawIron(g, this.ironOnFloor.x, this.ironOnFloor.y, 2.6, this.ironHeat * 0.4)
    // everything that stands, back to front
    const items: { y: number; draw: () => void }[] = []
    items.push({ y: POST.y - 4, draw: () => drawPost(g) })
    items.push({ y: BLOCK.y + 4, draw: () => drawBlock(g, this.cleaverIn) })
    if (!this.tubOff) {
      items.push({ y: TUB.y - 12, draw: () => drawTubBack(g) })
      items.push({ y: TUB.y + 16, draw: () => drawTubFront(g) })
    } else items.push({ y: TUB.y + 16, draw: () => drawBricks(g) })
    items.push({ y: FORGE.y + 4, draw: () => drawForge(g, this.ironInFire) })
    items.push({ y: PLOUGH.y + 2, draw: () => drawPlough(g, this.ropeCut) })
    items.push({ y: BIKE.y, draw: () => g.drawImage(this.bikeArt(), Math.round(BIKE.x - 27), Math.round(BIKE.y - 30)) })
    for (const [i, [x, y, d]] of PARKED.entries()) if (this.parked[i]) items.push({ y, draw: () => this.drawParked(g, x, y, d) })
    items.push({ y: DEAD_BIKE.y - 6, draw: () => this.drawDeadBike(g) })
    if (this.stool) { const st = this.stool; items.push({ y: st.y - 1, draw: () => drawStool(g, st.x, st.y) }) }
    for (const x of Object.values(HOOK)) if (!this.figs.some((f) => f.pose === 'hang' && f.x === x && f.lift > 0.5)) items.push({ y: HOOK_Y - 40, draw: () => drawHook(g, x, HOOK_Y - 66) })
    // the falls the bodies were hauled up on, from the beam down to where they're tied off
    for (const f of this.figs) if (f.pose === 'hang' && f.hung !== 'bundle') { const hx = f.x; items.push({ y: HOOK_Y - 30, draw: () => drawFall(g, hx) }) }
    for (const f of this.figs) if (f.pose !== 'gone') items.push({ y: this.depth(f), draw: () => this.drawFig(g, f) })
    items.sort((a, b) => a.y - b.y)
    for (const it of items) it.draw()
    // the rope round Loin and the post, the brand, the hands in the bristles, the handkerchief at his face
    this.drawRope(g)
    for (const [on, by] of this.grips) this.drawGrip(g, by, on)
    for (const h of this.holds.values()) this.drawHands(g, h.by, h.on, h.frac)
    for (const id of this.hauling) this.drawHaul(g, this.fig(id))
    // the knives last of all: a blade at work is never lost behind the one it's at work on
    for (const k of this.knives) k()
    this.knives = []
    this.drawCloth(g)
    for (const d of this.drops) if (d.z > 4) rect(g, d.x, d.y, 1, 1, 'rgba(10,4,6,.35)')
    for (const p of this.puffs) {
      const k = p.t / p.life
      g.globalAlpha = (1 - k) * (p.col === '#e8f0f8' ? 0.9 : 0.45)
      glow(g, p.x, p.y, p.r + k * 6, p.r * 0.8 + k * 4, p.col, 0.8)
      g.globalAlpha = 1
    }
    if (this.spit) { rect(g, this.spit.x, this.spit.y, 2, 1, '#e8ecf0'); rect(g, this.spit.x + 1, this.spit.y + 1, 1, 1, '#b8c0c8') }
    g.restore()
    this.light(g, cx, cy)
    // what gives its own light, over the dark
    g.save()
    g.translate(-cx, -cy)
    this.drawLit(g)
    // the blood in the air and the knife's stroke, over the dark, so they're never lost in it
    for (const d of this.drops) rect(g, d.x, d.y - d.z, d.size, d.size, d.col)
    if (this.slashing) {
      const { a, b, k } = this.slashing
      const e = Math.min(1, k * 3)
      const x1 = lerp(a.x, b.x, e), y1 = lerp(a.y, b.y, e)
      g.globalAlpha = k < 0.6 ? 1 : (1 - k) / 0.4
      line(g, a.x, a.y + 1, x1, y1 + 1, BLOOD.bright, 2)
      line(g, a.x, a.y, x1, y1, '#ffffff', 1)
      g.globalAlpha = 1
    }
    g.restore()
    if (this.flash && !RM) {
      const a = Math.max(0, Math.min(1, this.flash.a))
      if (this.flash.col.toLowerCase() === '#ffffff') {
        g.globalAlpha = a
        g.fillStyle = this.flash.col
        g.fillRect(0, 0, W, H)
      } else {
        // a red flash comes in from the edges, the middle (where it happens) left clear: a red wash over the pale masks
        // and the light floor would make pink of them, and Sir Loin is the only pink (round 23)
        const v = g.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, W * 0.62)
        v.addColorStop(0, 'rgba(0,0,0,0)')
        v.addColorStop(1, this.flash.col)
        g.globalAlpha = Math.min(1, a * 1.6)
        g.fillStyle = v
        g.fillRect(0, 0, W, H)
      }
      g.globalAlpha = 1
    }
    // where a blow lands, a burst for a moment, over the flash so nothing tints it
    if (this.impacts.length) {
      g.save()
      g.translate(-cx, -cy)
      for (const im of this.impacts) {
        const r = im.t < 0.06 ? 2 : 4
        const x = Math.round(im.x), y = Math.round(im.y)
        rect(g, x - r, y, r * 2 + 1, 1, '#ffffff')
        rect(g, x, y - r, 1, r * 2 + 1, '#ffffff')
        if (im.t < 0.1) { rect(g, x - 1, y - 1, 3, 3, FIRE.white); rect(g, x - r + 1, y - r + 1, 1, 1, '#ffffff'); rect(g, x + r - 1, y - r + 1, 1, 1, '#ffffff'); rect(g, x - r + 1, y + r - 1, 1, 1, '#ffffff'); rect(g, x + r - 1, y + r - 1, 1, 1, '#ffffff') }
      }
      g.restore()
    }
  }

  private dogCanvas: HTMLCanvasElement | null = null
  private dogArt(): HTMLCanvasElement {
    if (!this.dogCanvas) this.dogCanvas = withGrid(S, () => animal('bracken', 1, 0))
    return this.dogCanvas
  }

  private bikeCanvas: HTMLCanvasElement | null = null
  private bikeArt(): HTMLCanvasElement {
    if (!this.bikeCanvas) this.bikeCanvas = withGrid(S, () => drawBike({ crate: true }))
    return this.bikeCanvas
  }

  private drawParked(g: G, x: number, y: number, d: Face): void {
    const b = prop('bike.rider', 1, 0)
    const flip = d === 'right'
    g.save()
    g.translate(Math.round(x), Math.round(y - b.height))
    if (flip) { g.translate(b.width, 0); g.scale(-1, 1) }
    g.drawImage(b, -Math.round(b.width / 2), 0)
    g.restore()
  }

  /** The dead rider's bike on its side in the grass by the hedge: the side-on picture laid flat, a wheel up. */
  private drawDeadBike(g: G): void {
    const b = prop('bike.rider', 1, 0)
    g.save()
    g.translate(DEAD_BIKE.x, DEAD_BIKE.y)
    oval(g, 0, 0, b.width / 2, 4, 'rgba(10,14,8,.35)')
    g.rotate(-0.12)
    g.scale(1, 0.5)
    g.drawImage(b, -Math.round(b.width / 2), -b.height)
    g.restore()
  }

  private drawGutter(g: G): void {
    const fill = Math.max(0, Math.min(1, this.gutter))
    if (fill <= 0) return
    // along the hooks first, then out of the door into the yard
    const a = GUTTER[0]!, b = GUTTER[1]!
    const along = Math.min(1, fill / 0.6)
    const mid = (a.x + b.x) / 2
    const half = ((b.x - a.x) / 2) * along
    rect(g, mid - half, a.y, half * 2, 2, BLOOD.dark)
    rect(g, mid - half, a.y, half * 2, 1, BLOOD.mid)
    const out = Math.max(0, (fill - 0.3) / 0.7)
    let left = out * 100
    for (let i = 1; i < GUTTER_OUT.length && left > 0; i++) {
      const p0 = GUTTER_OUT[i - 1]!, p1 = GUTTER_OUT[i]!
      const L = Math.hypot(p1.x - p0.x, p1.y - p0.y)
      const k = Math.min(1, left / L)
      line(g, p0.x, p0.y, lerp(p0.x, p1.x, k), lerp(p0.y, p1.y, k), BLOOD.dark, 2)
      left -= L
    }
  }

  /** A person's sprite, with what the night has done to them painted on. */
  private spriteOf(f: Fig, frame: number): HTMLCanvasElement {
    const look = f.look === 'loin' ? this.look('loin') : f.look
    const key = `${look}|${f.dir}|${frame}|${f.marks.join(',')}`
    const c = this.sprites.get(key)
    if (c) return c
    const def = defOf(look)
    const d: SpriteDir = f.dir === 'down' ? 0 : f.dir === 'up' ? 2 : 1
    let base = withGrid(S, () => sprite(def, d, frame))
    if (f.marks.includes('scald')) base = scald(base, def, 5)
    if (f.marks.length) base = stained(base, (p, w, h) => { for (const m of f.marks) paintMark(p, m, w, h, f.dir) })
    if (f.dir === 'right') {
      const [o, og] = canvas(base.width, base.height)
      og.translate(base.width, 0)
      og.scale(-1, 1)
      og.drawImage(base, 0, 0)
      base = o
    }
    if (this.sprites.size > 400) this.sprites.clear()
    this.sprites.set(key, base)
    return base
  }

  private hungArt(which: string): HTMLCanvasElement {
    const key = `hung|${which}`
    let c = this.sprites.get(key)
    if (!c) {
      c = which === 'bundle' ? somethingSmall(S * 1.1)
        : which.startsWith('marjoram') ? hanging(C.marjoram as CastDef, { u: HUNG_U, opened: which.endsWith('open'), scalded: true, seed: 5 })
          : hanging(TUSKER, { u: HUNG_U, opened: which.endsWith('open'), seed: 3 })
      this.sprites.set(key, c)
    }
    return c
  }

  /**
   * Where someone sorts back to front: their feet, but Loin at the post goes in front of all that stand round it, since
   * he's the player's eyes and the night is about him.
   */
  depth(f: Fig): number {
    if (f.pose === 'hang') return HOOK_Y
    if (f.id === 'loin' && this.tied > 0 && Math.abs(f.x - POST.x) < 3 && Math.abs(f.y - POST.y) < 3) return POST.y + 45
    return f.y + 0.1
  }

  /** Everyone on the stage now, as the tests see them: where each stands, how, and where they sort. */
  people(): readonly { id: string; x: number; y: number; z: number; pose: string; rot: number; depth: number }[] {
    return this.figs.filter((f) => f.pose !== 'gone').map((f) => ({ id: f.id, x: f.x, y: f.y, z: f.z, pose: f.pose, rot: f.rot, depth: this.depth(f) }))
  }

  private knives: (() => void)[] = []

  private drawFig(g: G, f: Fig): void {
    const kn = this.knock.get(f.id)
    const jit = !RM && f.fight > 0.05 ? Math.round(Math.sin(this.time * 31 + f.x) * 1.4 * f.fight) : 0
    const laugh = !RM && this.laugh && f.id === 'tusker' ? Math.round(Math.sin(this.time * 26)) : 0
    const x = Math.round(f.x + (kn?.x ?? 0) + jit)
    const y = Math.round(f.y + (kn?.y ?? 0) + laugh)
    g.globalAlpha = f.alpha
    if (f.pose === 'hang') { this.drawHung(g, f, x); g.globalAlpha = 1; return }
    if (f.pose === 'body') { this.drawBody(g, f, x, y); g.globalAlpha = 1; return }
    if (f.pose === 'tipped') { drawTipped(g, x, y - Math.round(f.z)); g.globalAlpha = 1; return }
    // (a body carried, turned on its side, never walks its legs: round 27)
    const walking = f.moved && f.pose !== 'ride' && f.pose !== 'kneel' && f.pose !== 'lie' && f.pose !== 'swim' && Math.abs(f.rot) < 0.5
    const struggling = !RM && f.fight > 0.4 && Math.floor(this.time * 8 + f.x) % 2 === 0
    const frame = walking || struggling ? [1, 0, 3, 0][Math.floor(f.walked / 5 + (struggling ? this.time * 8 : 0)) % 4] ?? 0 : Math.floor(this.time * 2 + f.x) % 13 === 0 && f.id !== 'tusker' ? 5 : 0
    const s = this.spriteOf(f, frame)
    // Loin breathing hard through it, his shoulders heaving, from the first blow he's made to watch
    const heave = f.id === 'loin' && !RM && (this.grief > 0 || f.marks.includes('brand')) && Math.sin(this.time * (f.marks.includes('brand') ? 7 : 3.4)) > 0.55 ? 1 : 0
    const bob = Math.round(f.bob) + heave
    // in the shadow first, on the floor, unless they're under water
    if (f.pose !== 'swim' && f.pose !== 'tub' && f.pose !== 'lie') oval(g, x, y - 1, 9, 2.7, 'rgba(10,6,4,.35)')
    const rim = VICTIMS.has(f.id) ? this.rimOf(s) : null
    if (f.pose === 'lie' || Math.abs(f.rot) > 0.01) {
      g.save()
      g.translate(x, y - f.z)
      g.rotate(f.rot)
      if (rim) g.drawImage(rim, -Math.round(s.width / 2), -s.height + (f.pose === 'lie' ? 6 : 0))
      g.drawImage(s, -Math.round(s.width / 2), -s.height + (f.pose === 'lie' ? 6 : 0))
      g.restore()
      if (f.hit > 0) this.hitFlash(g, f, s, x, y - f.z, f.rot)
      this.drawHold(g, f, x, y)
      g.globalAlpha = 1
      return
    }
    const cut = f.pose === 'kneel' ? 9 : f.pose === 'sit' ? 8 : f.pose === 'crouch' ? 11 : f.pose === 'ride' ? 6 : 0
    const sx = x - Math.round(s.width / 2)
    let sy = y - s.height + cut - f.z + bob
    if (f.pose === 'tub' || f.pose === 'swim') {
      // under the water or in the tub to the waist and more: what's above the line, and the arms going
      const waterline = f.pose === 'tub' ? TUB.y + 2 : y - 2
      sy = y - s.height + 8 + Math.round(f.sink)
      const show = Math.max(0, waterline - sy)
      if (show > 0) {
        if (rim) g.drawImage(rim, 0, 0, s.width, Math.min(s.height, show), sx, sy, s.width, Math.min(s.height, show))
        g.drawImage(s, 0, 0, s.width, Math.min(s.height, show), sx, sy, s.width, Math.min(s.height, show))
      }
      // up for air: his mouth open wide on it, and the water off his head
      if (f.id === 'barnaby' && this.gasp && f.dir === 'down' && show > 22) {
        rect(g, sx + Math.round(s.width / 2) - 3, sy + 18, 6, 3, '#111d36')
        rect(g, sx + Math.round(s.width / 2) - 2, sy + 18, 4, 2, '#2a0c10')
        if (!RM) for (const dx of [-8, 7]) rect(g, x + dx, sy + 4 + Math.round((this.time * 30) % 10), 1, 2, '#e8f0f8')
      }
      if (f.thrash > 0.05) {
        for (const side of [-1, 1]) {
          const ws = Math.sin(this.time * (RM ? 0 : 14) + f.x + side * 1.7)
          const hx = x + side * (10 + ws * 4 * f.thrash), hy = waterline - 8 - Math.abs(ws) * 13 * f.thrash
          line(g, x + side * 5, waterline, hx, hy, '#111d36', 4)
          line(g, x + side * 5, waterline, hx, hy, f.id === 'marjoram' ? SCALD.sh : '#b98f6c', 2)
          rect(g, hx - 1, hy - 2, 3, 3, f.id === 'marjoram' ? SCALD.raw : '#d8b090')
        }
      }
      oval(g, x, waterline, 13, 3, 'rgba(230,240,250,.35)')
      if (f.pose === 'swim' && f.id === 'barnaby' && f.sink > 24) oval(g, x, waterline - 1, 7, 2, 'rgba(10,14,24,.5)')
      g.globalAlpha = 1
      return
    }
    if (f.pose === 'ride') {
      const b = prop('bike.rider', f.dir === 'up' ? 2 : f.dir === 'down' ? 0 : 1, 0)
      const flip = f.dir === 'right'
      g.drawImage(s, sx, sy - 3)
      g.save()
      g.translate(x, y - b.height + 2)
      if (flip) g.scale(-1, 1)
      g.drawImage(b, -Math.round(b.width / 2), 0)
      g.restore()
      this.drawHold(g, f, x, y)
      g.globalAlpha = 1
      return
    }
    const behind = f.dir === 'up'
    if (behind) this.drawHold(g, f, x, y)
    if (rim) g.drawImage(rim, 0, 0, s.width, s.height - cut, sx, sy, s.width, s.height - cut)
    if (cut) g.drawImage(s, 0, 0, s.width, s.height - cut, sx, sy, s.width, s.height - cut)
    else g.drawImage(s, sx, sy)
    if (f.hit > 0) this.hitFlash(g, f, s, x, sy + s.height - cut, 0, cut)
    if (f.id === 'loin') this.loinAt = { x: sx, y: sy }
    if (!behind) this.drawHold(g, f, x, y)
    g.globalAlpha = 1
  }

  /** A one-pixel rim of lamplight round a sprite: the family stand out from the riders' dark cloaks in any light. */
  private rimOf(s: HTMLCanvasElement): HTMLCanvasElement {
    const hit = this.rims.get(s)
    if (hit) return hit
    const [c, cg] = canvas(s.width, s.height)
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) cg.drawImage(s, dx, dy)
    cg.globalCompositeOperation = 'source-in'
    cg.fillStyle = RIM
    cg.fillRect(0, 0, s.width, s.height)
    if (this.rims.size > 200) this.rims.clear()
    this.rims.set(s, c)
    return c
  }
  private readonly rims = new Map<HTMLCanvasElement, HTMLCanvasElement>()

  /** Where Loin's sprite was last drawn (its top left), for his face over it. */
  private loinAt: P = { x: 0, y: 0 }

  private hitFlash(g: G, f: Fig, s: HTMLCanvasElement, x: number, bottom: number, rot: number, cut = 0): void {
    const tint = this.hitTint(f.id)
    if (RM || !tint) return
    const key = `white|${s.width}x${s.height}`
    let wc = this.sprites.get(key)
    if (!wc) { [wc] = canvas(s.width, s.height); this.sprites.set(key, wc) }
    const wg = wc.getContext('2d')!
    wg.clearRect(0, 0, s.width, s.height)
    wg.globalCompositeOperation = 'source-over'
    wg.drawImage(s, 0, 0)
    wg.globalCompositeOperation = 'source-in'
    wg.fillStyle = tint
    wg.fillRect(0, 0, s.width, s.height)
    g.save()
    g.globalAlpha = 0.5
    g.translate(x, bottom)
    g.rotate(rot)
    g.drawImage(wc, 0, 0, s.width, s.height - cut, -Math.round(s.width / 2), -s.height + cut, s.width, s.height - cut)
    g.restore()
  }

  /**
   * A body on the floor (round 23: not a sprite turned on its side, which read as two discs): the hung body laid along
   * the boards, its heels the way `rot` turns them (a quarter turn: heels to the right), a little flattened as anything
   * lying down is from above, with its shadow and the lamplight's rim.
   */
  private drawBody(g: G, f: Fig, x: number, y: number): void {
    const c = this.hungArt(f.hung || 'tusker')
    const lift = Math.round(f.z)
    oval(g, x, y, c.height / 2, 6, 'rgba(10,6,4,.4)')
    g.save()
    g.translate(x, y - 7 - lift)
    g.rotate(f.rot)
    const w = c.width, h = c.height
    g.drawImage(this.rimOf(c), -Math.round(w / 2), -Math.round(h / 2))
    g.drawImage(c, -Math.round(w / 2), -Math.round(h / 2))
    g.restore()
  }

  /** A point on someone, `frac` of the way from their feet (0) to their head (1), where a hand takes hold of them. */
  partAt(id: string, frac: number): P {
    return this.partOf(this.fig(id), frac)
  }

  /** How tall the hung body's art is (its heels to the blood off its head). */
  private hungH(which: string): number {
    return this.floor ? this.hungArt(which || 'tusker').height : HUNG_H
  }

  /**
   * Where the hung body's art stands: its top (the heels, on the hook) and its height. On its way up it rises from
   * where it lay as a body (round 24: it went from the body on the floor to another picture, lower, then grew), the
   * same art at the same size, so the hoist is one movement.
   */
  hangBox(f: Fig): { top: number; h: number } {
    const h = this.hungH(f.hung)
    if (f.hung === 'bundle') return { top: HOOK_Y - 6 - (h - Math.round(S * 16)) + 22 + Math.round((1 - f.lift) * 38), h }
    const lying = f.y - 7 - f.z - h / 2
    const up = HOOK_Y - HANG_UP
    return { top: Math.round(lerp(lying, up, Math.max(0, Math.min(1, f.lift)))), h }
  }

  private partOf(f: Fig, frac: number): P {
    if (f.pose === 'body') {
      const len = heelLen(this.hungH(f.hung))
      const k = 1 - 2 * frac
      return { x: f.x + Math.sin(f.rot) * len * k, y: f.y - 7 - f.z - Math.cos(f.rot) * len * k }
    }
    if (f.pose === 'hang') {
      const { top, h } = this.hangBox(f)
      return { x: f.x, y: top + 4 + frac * (h - 16) }
    }
    if (f.pose === 'tipped') return { x: f.x, y: f.y - 9 - f.z }
    if (f.pose === 'tub' || f.pose === 'swim') {
      // the head and shoulders at the water: pressed down there
      const water = f.pose === 'tub' ? TUB.y + 2 : f.y - 2
      const top = f.y - 44 + 8 + Math.round(f.sink)
      return { x: f.x, y: Math.max(top + 6 + (1 - frac) * 10, water - 6) }
    }
    const tall = f.id === 'tusker' ? 48 : 44
    const along = tall * frac
    // turned about the feet: up the body the way it points
    return { x: f.x + Math.sin(f.rot) * along, y: f.y - f.z - Math.cos(f.rot) * along }
  }

  /** A rider's hands on someone: his arm from the shoulder, the gloved fist closed on them. */
  private drawHands(g: G, byId: string, onId: string, frac: number): void {
    const by = this.fig(byId), on = this.fig(onId)
    if (by.pose === 'gone' || on.pose === 'gone') return
    const to = this.partOf(on, frac)
    const side = to.x < by.x ? -1 : 1
    const from = { x: by.x + side * 7, y: by.y - 21 - by.z + Math.round(by.bob) }
    arm(g, from, { x: to.x - side * 2, y: to.y }, side)
  }

  /** The one on the fall, hand over hand: his fists on the rope by his shoulder, pulling down and taking a new grip. */
  private drawHaul(g: G, by: Fig): void {
    if (by.pose === 'gone') return
    const hook = Object.values(HOOK).reduce((a, b) => (Math.abs(b - by.x) < Math.abs(a - by.x) ? b : a))
    const fall = fallOf(hook)
    const sh = { x: by.x + (fall.side < 0 ? 7 : -7), y: by.y - 21 }
    const beat = RM ? 0 : (this.time * 2.4) % 1
    for (const [i, ph] of [0, 0.5].entries()) {
      const k = (beat + ph) % 1
      // up the rope from the shoulder, and pulled down past it
      const y = sh.y - 10 + k * 14
      const x = fall.x(y)
      arm(g, { x: sh.x + (i ? 2 : -2), y: sh.y }, { x, y }, -fall.side)
    }
  }

  private drawHung(g: G, f: Fig, x: number): void {
    const c = this.hungArt(f.hung)
    const bundle = f.hung === 'bundle'
    const { top } = this.hangBox(f)
    const sway = RM ? 0 : Math.sin(this.time * 0.8 + x) * 0.6 * Math.max(0, f.lift)
    drawChain(g, x, HOOK_Y - 112, top + 3)
    // the bundle comes up out of the dark under the hook; a body rises whole off the boards, where it lay
    const show = bundle ? Math.max(0, Math.min(c.height, HOOK_Y + 4 - top)) : c.height
    if (!bundle && f.lift < 1) oval(g, x, f.y, (c.height / 2) * (1 - f.lift * 0.6), 6 - f.lift * 2, 'rgba(10,6,4,.4)')
    g.save()
    g.translate(Math.round(x + sway), top)
    if (!bundle) g.drawImage(this.rimOf(c), 0, 0, c.width, show, -Math.round(c.width / 2), 0, c.width, show)
    g.drawImage(c, 0, 0, c.width, show, -Math.round(c.width / 2), 0, c.width, show)
    g.restore()
    // the hook's point through the rope round the heels
    rect(g, x - 4, top + 1, 2, 4, IRON.light)
    rect(g, x - 4, top + 4, 6, 2, IRON.light)
  }

  /** What's in someone's hand, at the hand. */
  private drawHold(g: G, f: Fig, x: number, y: number): void {
    if (!f.hold) return
    const hand = f.dir === 'down' ? { x: x + 10, y: y - 14 } : f.dir === 'up' ? { x: x - 10, y: y - 14 } : f.dir === 'left' ? { x: x - 7, y: y - 14 } : { x: x + 7, y: y - 14 }
    if (f.pose === 'sit' || f.pose === 'crouch' || f.pose === 'kneel') hand.y += 8
    if (f.pose === 'ride') hand.y -= 3
    hand.y -= f.z
    const toward = f.dir === 'left' ? -1 : 1
    const a = f.swing * toward
    switch (f.hold) {
      case 'club': stick(g, hand.x, hand.y, a, 16, '#8a5a30', '#b07a44'); break
      case 'knife': case 'knife.wet': { const wet = f.hold === 'knife.wet'; const hx = hand.x, hy = hand.y; this.knives.push(() => blade(g, hx, hy, a, wet)); break }
      case 'cleaver': { const hx = hand.x, hy = hand.y; this.knives.push(() => cleaver(g, hx, hy, a)); break }
      case 'share': stick(g, hand.x, hand.y, a, 14, IRON.dark, IRON.mid, 5); if (f.marks.includes('bleed') || f.swing > 1) rect(g, hand.x - 2, hand.y - 12, 3, 4, BLOOD.mid); break
      case 'iron': case 'iron.hot': {
        if (f.dir === 'left' || f.dir === 'right') { const tip = ironTip(x, y, f.dir, f.swing); line(g, hand.x, hand.y, tip.x, tip.y, '#111d36', 4); line(g, hand.x, hand.y, tip.x, tip.y, '#4a4a54', 2); oval(g, hand.x, hand.y, 2.5, 2.5, '#2a1c16') }
        else stick(g, hand.x, hand.y, a, 22, '#2a2a30', '#4a4a54', 2)
        break
      }
      case 'stool': drawStool(g, hand.x + toward * 4, hand.y + 10); break
      case 'bundle': g.drawImage(this.hungArt('bundle'), hand.x - 8, hand.y - 18, 16, 26); break
      case 'cloth': break // drawn over Loin, at his face (drawCloth)
      case 'lamp': rect(g, hand.x - 1, hand.y - 2, 3, 3, '#2a2a30'); break
      case 'glove': {
        const k = this.gloves
        rect(g, hand.x - 2, hand.y + 2, 4, 3 + Math.round(k * 3), '#d8d0c0')
        rect(g, hand.x - 2, hand.y + 5 + Math.round(k * 3), 1, 2, '#d8d0c0')
        rect(g, hand.x + 1, hand.y + 5 + Math.round(k * 3), 1, 2, '#d8d0c0')
        break
      }
    }
  }

  private drawRope(g: G): void {
    const loin = this.fig('loin')
    if (this.tied <= 0 || Math.abs(loin.x - POST.x) > 2 || Math.abs(loin.y - POST.y) > 2) return
    const turns = Math.ceil(this.tied * 3)
    const slump = Math.round(loin.bob)
    for (let i = 0; i < turns; i++) {
      const y = POST.y - 26 + i * 7 + slump
      rect(g, POST.x - 13, y, 26, 2, '#c8b07a')
      rect(g, POST.x - 13, y + 2, 26, 1, '#8a7040')
      for (let k = 0; k < 26; k += 4) rect(g, POST.x - 13 + k, y, 2, 1, '#9a8050')
    }
    if (this.burning || loin.marks.includes('brand')) {
      // the mark on his shoulder, raw and black, where the iron's tip went in, between the rope's first two turns
      const bx = SHOULDER.x - 3, by = SHOULDER.y - 2 + slump
      rect(g, bx, by, 5, 4, BURN.char)
      rect(g, bx + 1, by + 1, 3, 2, this.burning ? FIRE.white : BURN.raw)
      rect(g, bx, by + 4, 5, 1, BURN.crust)
    }
    if (this.scream > 0) this.drawScream(g, loin)
    else if (this.flinch > 0) this.drawFlinch(g, loin)
    else if (this.grief > 0 || loin.marks.includes('brand')) this.drawGrief(g, loin)
  }

  /** The skin and its shade on Loin's face, whatever he's wearing. */
  private loinSkin(): { skin: string; shade: string } {
    const def = defOf(this.look('loin'))
    return { skin: typeof def.hide === 'string' ? def.hide : '#e9a2ab', shade: typeof def.dk === 'string' ? def.dk : '#a86470' }
  }

  /**
   * Loin through the night once it's begun (round 24: his face stayed calm through the kills and straight after the
   * brand): his lids half down over wet eyes, his brows up and in, tears down both cheeks a drop at a time, his mouth
   * open on his breath. After the iron, hurt as well: his eyes screwed half shut and the sweat on him.
   */
  private drawGrief(g: G, loin: Fig): void {
    if (loin.dir !== 'down' || loin.pose === 'gone') return
    const { x: sx, y: sy } = this.loinAt
    const { skin, shade } = this.loinSkin()
    const branded = loin.marks.includes('brand')
    const t = RM ? 0 : this.time
    // the lids down over the top of his eyes (further after the brand), the eye a dark slit under them
    const lid = branded ? 3 : 2
    for (const ex of [sx + 12, sx + 21]) {
      rect(g, ex, sy + 9, 3, lid, skin)
      rect(g, ex, sy + 9 + lid, 3, 1, '#111d36')
    }
    // the brows up at their inner ends
    rect(g, sx + 11, sy + 8, 2, 1, shade); rect(g, sx + 13, sy + 7, 2, 1, shade)
    rect(g, sx + 21, sy + 7, 2, 1, shade); rect(g, sx + 23, sy + 8, 2, 1, shade)
    // the tears: wet tracks down from the outer corners, and a drop running down each
    for (const [tx, ph] of [[sx + 12, 0], [sx + 24, 0.45]] as const) {
      rect(g, tx, sy + 13, 1, 5, '#a8c8e0')
      const k = (t * 0.9 + ph) % 1
      rect(g, tx, sy + 13 + Math.round(k * 7), 1, 2, '#e8f4ff')
    }
    // his mouth open on each breath, under the snout
    const breath = RM ? 0.5 : 0.5 + 0.5 * Math.sin(t * (branded ? 7 : 3.4))
    if (breath > 0.35) rect(g, sx + 16, sy + 19, 5, breath > 0.75 ? 2 : 1, '#2a0c10')
    if (branded && !RM && Math.floor(t * 3) % 2 === 0) { rect(g, sx + 9, sy + 5, 1, 2, '#e8f0f8'); rect(g, sx + 27, sy + 6, 1, 2, '#e8f0f8') }
  }

  /** Loin flinching at a blow: his eyes wide, the whites round them, his mouth open. */
  private drawFlinch(g: G, loin: Fig): void {
    if (loin.dir !== 'down' || loin.pose === 'gone') return
    const { x: sx, y: sy } = this.loinAt
    const { shade } = this.loinSkin()
    // (round 25: square whites with a dot read as a cartoon stare beside the grief; now round, the pupils small and
    // high, the brows up and drawn in)
    for (const ex of [sx + 11, sx + 21]) {
      rect(g, ex + 1, sy + 8, 3, 1, '#111d36'); rect(g, ex, sy + 9, 5, 3, '#111d36'); rect(g, ex + 1, sy + 12, 3, 1, '#111d36')
      rect(g, ex + 1, sy + 9, 3, 3, '#d8d4c8'); rect(g, ex + 2, sy + 9, 1, 3, '#ecebe0')
      rect(g, ex + 2, sy + 9, 1, 2, '#111d36')
    }
    rect(g, sx + 10, sy + 7, 2, 1, shade); rect(g, sx + 12, sy + 6, 2, 1, shade)
    rect(g, sx + 23, sy + 6, 2, 1, shade); rect(g, sx + 25, sy + 7, 2, 1, shade)
    rect(g, sx + 15, sy + 18, 7, 3, '#111d36')
    rect(g, sx + 16, sy + 18, 5, 2, '#2a0c10')
  }

  /**
   * Loin screaming himself hoarse (the iron, round 23: his face stayed calm): his eyes screwed shut, his brows down,
   * his mouth wide open under his snout. Drawn over his sprite where it was last drawn, so it shakes with him.
   */
  private drawScream(g: G, loin: Fig): void {
    if (loin.dir !== 'down' || loin.pose === 'gone') return
    const { x: sx, y: sy } = this.loinAt
    const def = defOf(this.look('loin'))
    const skin = typeof def.hide === 'string' ? def.hide : '#e9a2ab'
    const shade = typeof def.dk === 'string' ? def.dk : '#a86470'
    // the eyes screwed shut: the skin over them, and a crease each, down and in
    rect(g, sx + 12, sy + 8, 5, 5, skin)
    rect(g, sx + 20, sy + 8, 5, 5, skin)
    for (const [ex, d] of [[sx + 12, 1], [sx + 24, -1]] as const) {
      rect(g, ex, sy + 9, 1, 1, '#111d36')
      rect(g, ex + d, sy + 10, 1, 1, '#111d36')
      rect(g, ex + d * 2, sy + 10, 1, 1, '#111d36')
      rect(g, ex + d * 3, sy + 11, 1, 1, '#111d36')
      // the brow pulled down hard over it
      rect(g, ex + (d > 0 ? 0 : -3), sy + 7, 4, 1, shade)
    }
    // the mouth wide: dark, the teeth along its top, a tongue in it, his jaw dropped onto the rope
    rect(g, sx + 14, sy + 16, 9, 6, '#111d36')
    rect(g, sx + 15, sy + 16, 7, 5, '#2a0c10')
    rect(g, sx + 15, sy + 16, 7, 1, '#ecebe0')
    rect(g, sx + 16, sy + 19, 5, 2, BLOOD.bright)
    // and the sweat off him
    if (!RM && Math.floor(this.time * 6) % 2 === 0) { rect(g, sx + 9, sy + 6, 1, 2, '#e8f0f8'); rect(g, sx + 27, sy + 5, 1, 2, '#e8f0f8') }
  }

  /**
   * A gloved hand in someone's bristles: the holder's arm out to the side of the held one's head, the fist at the back
   * of the neck behind the ear, never over the face.
   */
  private drawGrip(g: G, byId: string, onId: string): void {
    const by = this.fig(byId), on = this.fig(onId)
    if (by.pose === 'gone' || on.pose === 'gone' || on.pose === 'hang' || Math.abs(on.rot) > 0.3) return
    const side = by.x < on.x ? -1 : 1
    const drop = on.pose === 'kneel' ? 9 : on.pose === 'sit' ? 8 : 0
    const fx = Math.round(on.x + side * 11), fy = Math.round(on.y - 34 + drop + on.bob)
    const hx = by.x + side * -8, hy = by.y - 17
    line(g, hx, hy, fx, fy + 2, '#111d36', 4)
    line(g, hx, hy, fx, fy + 2, GLOVE.blackL, 2)
    oval(g, fx, fy, 3, 3, GLOVE.black)
    rect(g, fx - 1 + side, fy - 1, 2, 1, GLOVE.blackL)
    // the bristles caught up in it
    rect(g, fx - side * 2, fy - 4, 1, 2, '#e8c8a0')
    rect(g, fx + side, fy - 4, 1, 2, '#e8c8a0')
  }

  /** The handkerchief at Loin's face, wiping, in the leader's crouched reach. */
  private drawCloth(g: G): void {
    const l = this.fig('leader')
    if (l.hold !== 'cloth' || l.pose === 'gone') return
    const loin = this.fig('loin')
    const near = Math.abs(l.x - loin.x) < 44 && Math.abs(l.y - loin.y) < 34
    const x = near ? Math.round(loin.x + (l.x > loin.x ? 6 : -12) + l.swing * 4) : Math.round(l.x - 10)
    const y = near ? Math.round(loin.y - 31 + loin.bob) : Math.round(l.y - 24)
    if (near) line(g, l.x + (l.x > loin.x ? -8 : 8), l.y - 10, x + 3, y + 3, '#111d36', 3)
    rect(g, x, y, 7, 5, '#ecebe4')
    rect(g, x, y + 4, 7, 1, '#b8b4a8')
    rect(g, x + 1, y + 1, 2, 1, BLOOD.mid)
  }

  /** The lantern, the fire, the hot iron, the bike's lamp, and the light they throw: what's lit and how much. */
  private lamps(): { x: number; y: number; r: number; t: readonly [number, number, number]; p: number }[] {
    const flick = RM ? 1 : 1 + Math.sin(this.time * 9.3) * 0.05 + Math.sin(this.time * 3.1) * 0.04
    const [post, block, hooks] = LANTERNS as [P, P, P]
    const out: { x: number; y: number; r: number; t: readonly [number, number, number]; p: number }[] = [
      { x: post.x, y: post.y + 12, r: 190 * flick * (0.85 + this.lantern * 0.15), t: [1.1, 0.86, 0.58], p: 0.75 + this.lantern * 0.25 },
      // the lanterns over the block and the hooks: each kill in a pool of light
      { x: block.x, y: block.y + 34, r: 120 * flick, t: [1.15, 0.9, 0.62], p: 1 },
      { x: hooks.x, y: hooks.y + 34, r: 130 * flick, t: [1.1, 0.86, 0.58], p: 0.9 },
      { x: TUB.x, y: TUB.y + 24, r: 120 * flick, t: [1.1, 0.5, 0.2], p: 0.9 * (1 - this.fireOut * 0.8) },
      { x: FORGE.x, y: FORGE.y - 8, r: (70 + this.forgeFlare * 30) * flick, t: [1.15, 0.6, 0.25], p: 0.8 + this.forgeFlare * 0.3 },
    ]
    // the lamps go weak in the grey before the dawn (round 24: it was full lantern orange under "In the grey light")
    for (const l of out) l.p *= 1 - Math.min(1, this.dawn) * 0.62
    // and the light off the yard through the door, grey with it
    out.push({ x: 288, y: 330, r: 260, t: [0.32, 0.38, 0.6], p: 0.5 + this.dawn * 0.3 })
    const r11 = this.fig('r11')
    if (r11.hold === 'lamp' && r11.pose !== 'gone') out.push({ x: r11.x + (r11.dir === 'left' ? -14 : 14), y: r11.y - 8, r: 70, t: [1.1, 1, 0.8], p: 0.9 })
    const iron = this.ironHeat
    if (this.fig('leader').hold === 'iron.hot' && iron > 0.2) { const l = this.fig('leader'); const tip = ironTip(l.x, l.y, l.dir, l.swing); out.push({ x: tip.x, y: tip.y, r: 50, t: [1.2, 0.7, 0.4], p: iron }) }
    // the lamps go pale against the sun as it comes in low and gold off the yard
    if (this.sun > 0) for (const l of out) l.p *= 1 - this.sun * 0.7
    if (this.sun > 0) out.push({ x: 600, y: 380, r: 560, t: [0.42, 0.3, 0.1], p: this.sun })
    return out
  }

  /** The light, in bands as the game lights a map: the dark of the night (or the grey of the dawn) and the lamps in it. */
  private light(g: G, cx: number, cy: number): void {
    const amb: [number, number, number] = [
      // and the sun up over it all, warm, through riders.go and the crate (round 23: it never warmed)
      // (the grey first: cold and blue-grey, the barn coming up out of the dark)
      lerp(lerp(0.26, 0.5, this.dawn), 0.98, this.sun), lerp(lerp(0.27, 0.56, this.dawn), 0.84, this.sun), lerp(lerp(0.4, 0.7, this.dawn), 0.6, this.sun),
    ]
    const n = W * H
    if (!this.lightBuf) this.lightBuf = new Float32Array(n * 3)
    const L = this.lightBuf
    for (let i = 0; i < n; i++) { L[i * 3] = amb[0]; L[i * 3 + 1] = amb[1]; L[i * 3 + 2] = amb[2] }
    // the lamps' light in dithered bands at night; graded smooth as the grey comes (round 25: the bands' checker lay over
    // Loin's crying face at dawn, grainy, where the weak lamps put it right across him)
    const smooth = greyGrade(this.dawn)
    for (const l of this.lamps()) {
      const lx = l.x - cx, ly = l.y - cy
      const x0 = Math.max(0, Math.floor(lx - l.r)), x1 = Math.min(W, Math.ceil(lx + l.r))
      const y0 = Math.max(0, Math.floor(ly - l.r)), y1 = Math.min(H, Math.ceil(ly + l.r))
      const r2 = l.r * l.r
      for (let y = y0; y < y1; y++) {
        const dy = y - ly
        for (let x = x0; x < x1; x++) {
          const dx = x - lx
          const d2 = dx * dx + dy * dy
          if (d2 >= r2) continue
          const f = (1 - Math.sqrt(d2) / l.r) * l.p
          const q = lampLevel(f, smooth, bayer(x + cx, y + cy))
          const i = (y * W + x) * 3
          L[i] = (L[i] ?? 0) + l.t[0] * q
          L[i + 1] = (L[i + 1] ?? 0) + l.t[1] * q
          L[i + 2] = (L[i + 2] ?? 0) + l.t[2] * q
        }
      }
    }
    const img = g.getImageData(0, 0, W, H)
    const a = img.data
    for (let i = 0, j = 0; i < n; i++, j += 4) {
      a[j] = (a[j] ?? 0) * Math.min(1.1, L[i * 3] ?? 1)
      a[j + 1] = (a[j + 1] ?? 0) * Math.min(1.1, L[i * 3 + 1] ?? 1)
      a[j + 2] = (a[j + 2] ?? 0) * Math.min(1.1, L[i * 3 + 2] ?? 1)
    }
    g.putImageData(img, 0, 0)
  }

  /**
   * Who stands in front of the lanterns: everyone upright, as the box their sprite fills. The lanterns hang behind
   * them all (round 23: the one over the post was drawn over the leader's mask, and its wire down the holder's legs).
   */
  private standing(inFront = -Infinity): { l: number; t: number; w: number; h: number }[] {
    const out: { l: number; t: number; w: number; h: number }[] = []
    for (const f of this.figs) {
      if (f.y <= inFront) continue
      if (f.pose === 'gone' || f.pose === 'body' || f.pose === 'hang' || f.pose === 'tipped' || Math.abs(f.rot) > 0.3) continue
      const tall = f.look === 'leader' ? 60 : f.id === 'tusker' ? 50 : 46
      const cut = f.pose === 'kneel' ? 9 : f.pose === 'sit' ? 8 : f.pose === 'crouch' ? 11 : 0
      const top = f.y - f.z - tall + cut + Math.round(f.bob)
      out.push({ l: f.x - 12, t: top, w: 24, h: f.y - top + 1 })
    }
    return out
  }

  private lampCanvas: HTMLCanvasElement | null = null

  private drawLit(g: G): void {
    const t = RM ? 0 : this.time
    // the lanterns on their wires from the roof, behind whoever stands in front of them
    if (!this.lampCanvas) this.lampCanvas = canvas(this.mapW, this.mapH)[0]
    const lc = this.lampCanvas
    const lg = lc.getContext('2d')!
    lg.clearRect(0, 0, lc.width, lc.height)
    for (const [i, { x: lx, y: ly }] of LANTERNS.entries()) {
      rect(lg, lx, ly - 40, 1, 40, IRON.dark)
      rect(lg, lx - 3, ly, 7, 8, '#2a2a30')
      const fl = RM ? 1 : 0.85 + 0.15 * Math.sin(t * 11 + i * 2)
      rect(lg, lx - 2, ly + 1, 5, 6, fl > 0.9 ? FIRE.white : FIRE.yellow)
      rect(lg, lx - 3, ly + 8, 7, 1, '#2a2a30')
    }
    for (const b of this.standing()) lg.clearRect(b.l, b.t, b.w, b.h)
    g.drawImage(lc, 0, 0)
    // the fire under the tub, and the forge's coals, blown up white as the iron comes out of them, and the iron's tip
    // in them: each behind whoever stands in front of it (round 25: the tub's fire was drawn across the leader's face)
    lg.clearRect(0, 0, lc.width, lc.height)
    const out = 1 - this.fireOut * 0.75
    for (let k = 0; k < 40; k += 4) {
      const h = Math.max(1, Math.round((3 + 3 * (0.5 + 0.5 * Math.sin(t * 9 + k))) * out))
      rect(lg, TUB.x - 20 + k, TUB.y + 26 - h, 3, h, this.fireOut > 0.5 ? (k % 8 ? FIRE.ember : FIRE.orange) : k % 8 ? FIRE.orange : FIRE.yellow)
    }
    for (const b of this.standing(TUB.y + 16)) lg.clearRect(b.l, b.t, b.w, b.h)
    g.drawImage(lc, 0, 0)
    lg.clearRect(0, 0, lc.width, lc.height)
    for (let k = 0; k < 22; k += 3) {
      const h = 1 + Math.round((1.5 + this.forgeFlare * 2) * (0.5 + 0.5 * Math.sin(t * 7 + k * 1.7)))
      rect(lg, FORGE.x - 11 + k, FORGE.y - 13 - h, 2, h, this.forgeFlare > 0 && k % 6 === 0 ? FIRE.white : k % 6 ? FIRE.orange : FIRE.yellow)
    }
    if (this.ironInFire) rect(lg, FORGE.x - 5, FORGE.y - 15, 3, 3, this.ironHeat > 0.5 ? FIRE.white : FIRE.orange)
    for (const b of this.standing(FORGE.y + 4)) lg.clearRect(b.l, b.t, b.w, b.h)
    g.drawImage(lc, 0, 0)
    const l = this.fig('leader')
    if (l.hold === 'iron.hot' && l.pose !== 'gone') {
      const { x: tx, y: ty } = ironTip(l.x, l.y, l.dir, l.swing)
      rect(g, tx - 1, ty - 1, 3, 3, this.ironHeat > 0.6 ? FIRE.white : this.ironHeat > 0.3 ? FIRE.orange : FIRE.red)
    }
    const r11 = this.fig('r11')
    if (r11.hold === 'lamp' && r11.pose !== 'gone') {
      const hx = r11.x + (r11.dir === 'left' ? -14 : r11.dir === 'right' ? 14 : 0), hy = r11.y - 10
      rect(g, hx - 1, hy - 1, 3, 3, '#fff8e0')
      g.globalAlpha = 0.35
      glow(g, hx, hy, 10, 6, '#fff2c0', 0.6)
      g.globalAlpha = 1
    }
  }
}

// ---------------- the set's pieces ----------------

/** What stands on the floor for the whole night and never moves, painted once onto the floor. */
function dressFloor(g: G): void {
  // the gutter cut in the floor under the hooks, and on out through the door
  rect(g, GUTTER[0]!.x, GUTTER[0]!.y - 1, GUTTER[1]!.x - GUTTER[0]!.x, 4, '#2a180c')
  rect(g, GUTTER[0]!.x, GUTTER[0]!.y - 1, GUTTER[1]!.x - GUTTER[0]!.x, 1, '#6a4a2a')
  for (let i = 1; i < GUTTER_OUT.length; i++) line(g, GUTTER_OUT[i - 1]!.x, GUTTER_OUT[i - 1]!.y, GUTTER_OUT[i]!.x, GUTTER_OUT[i]!.y, '#2a1c10', 3)
  // the old stains of autumns, in the boards
  for (const [x, y, rx, ry] of [[200, 176, 22, 7], [252, 240, 16, 5], [430, 132, 20, 6], [320, 238, 14, 5]] as const) {
    g.globalAlpha = 0.35
    oval(g, x, y, rx, ry, '#3a0c0e')
    g.globalAlpha = 1
  }
  // the bricks and the fire pit under the tub
  rect(g, TUB.x - 30, TUB.y + 16, 60, 12, '#6a3a2a')
  for (let k = 0; k < 60; k += 10) rect(g, TUB.x - 30 + k, TUB.y + 16, 1, 12, '#3a2018')
  rect(g, TUB.x - 22, TUB.y + 20, 44, 7, FIRE.ember)
  // Bracken's bed by the wall, empty all night (she's across the door): old sacks, brown in the lamplight
  for (const [x, y] of [[36, 228], [58, 230]] as const) {
    oval(g, x, y, 12, 6, '#5a3e22')
    oval(g, x, y - 1, 10, 4, '#8a6a40')
    dith(g, x - 9, y - 3, 18, 6, '#6a4a2a', 0.4)
  }
  // the lane's ruts, the field's grass long, a dark edge to the water
  dith(g, 0, 432, 576, 48, '#2e5a26', 0.25)
}

function drawPost(g: G): void {
  const x = POST.x, top = POST.y - 96, bottom = POST.y - 2
  rect(g, x - 7, top, 14, bottom - top, WOOD.deep)
  rect(g, x - 6, top, 12, bottom - top, '#5a3a20')
  rect(g, x - 6, top, 3, bottom - top, '#7a5030')
  rect(g, x + 3, top, 3, bottom - top, '#3a2414')
  // up into the dark of the roof
  for (let y = top; y < top + 24; y++) for (let i = x - 7; i < x + 7; i++) if (bayer(i, y) > (y - top) / 24) rect(g, i, y, 1, 1, '#05070c')
  oval(g, x, bottom + 1, 10, 3, 'rgba(10,6,4,.4)')
}

function drawBlock(g: G, withCleaver: boolean): void {
  const { x, y } = BLOCK
  oval(g, x, y + 4, 16, 5, 'rgba(10,6,4,.4)')
  rect(g, x - 14, y - 10, 28, 12, '#5a3a20')
  for (let k = -12; k < 14; k += 5) rect(g, x + k, y - 10, 1, 12, '#3a2414')
  oval(g, x, y - 10, 14, 5, '#a08060')
  oval(g, x, y - 10, 9, 3, '#8a6a48')
  oval(g, x, y - 10, 4, 1.5, '#a08060')
  // the cleaver in it, till it's taken up
  if (!withCleaver) { rect(g, x + 4, y - 11, 5, 1, '#2a1a10'); return }
  rect(g, x + 2, y - 20, 8, 7, '#aab0ba')
  rect(g, x + 2, y - 20, 8, 1, '#e8ecf2')
  rect(g, x + 10, y - 18, 6, 2, '#3a2a22')
}

function drawTubBack(g: G): void {
  const { x, y } = TUB
  oval(g, x, y, 27, 11, '#3a2414')
  oval(g, x, y, 25, 9, '#6a4a2a')
  oval(g, x, y + 1, 21, 7, '#2a3438')
  oval(g, x - 5, y - 1, 6, 2, '#4a585e')
}

function drawTubFront(g: G): void {
  const { x, y } = TUB
  // the front of the tub, its staves and hoops, down to the bricks
  for (let i = -26; i <= 26; i++) {
    const r = Math.sqrt(Math.max(0, 1 - (i / 27) ** 2))
    const top = y + Math.round(r * 9)
    rect(g, x + i, top, 1, 16 - Math.round(r * 2), i % 6 === 0 ? '#4a3018' : '#6a4a2a')
  }
  for (const dy of [4, 11]) for (let i = -26; i <= 26; i++) rect(g, x + i, y + Math.round(Math.sqrt(Math.max(0, 1 - (i / 27) ** 2)) * 9) + dy, 1, 2, IRON.dark)
}

/** The tub's bricks once it's kicked off them: a ring of them round the fire pit, the fire drowned to embers in it. */
function drawBricks(g: G): void {
  const { x, y } = TUB
  oval(g, x, y + 16, 26, 9, '#3a2018')
  oval(g, x, y + 15, 20, 6, '#140c0a')
  for (let i = -24; i <= 20; i += 8) {
    const dy = Math.round(Math.sqrt(Math.max(0, 1 - (i / 26) ** 2)) * 7)
    rect(g, x + i, y + 16 + dy, 7, 4, '#6a3a2a')
    rect(g, x + i, y + 16 + dy, 7, 1, '#8a5040')
  }
}

/** The scalding tub on its side (kicked over and dragged): its staves along the floor, the open mouth dark at one end. */
function drawTipped(g: G, x: number, y: number): void {
  oval(g, x, y, 26, 5, 'rgba(10,6,4,.4)')
  rect(g, x - 22, y - 20, 40, 18, '#6a4a2a')
  for (let i = -22; i < 18; i += 6) rect(g, x + i, y - 20, 1, 18, '#4a3018')
  rect(g, x - 22, y - 20, 40, 2, '#8a6a40')
  for (const dx of [-12, 6]) rect(g, x + dx, y - 20, 2, 18, IRON.dark)
  // the open mouth, toward us at the right end, dark and wet inside
  oval(g, x + 18, y - 11, 6, 10, '#3a2414')
  oval(g, x + 18, y - 11, 4, 8, '#1a2228')
  rect(g, x + 17, y - 6, 2, 3, '#4a585e')
}

/**
 * The forge by Barnaby's bench: a brick hearth with its coals, the bellows on its far side and the anvil on the near,
 * and the iron in the coals with its handle out toward the yard (the coals' glow is drawn over the dark, drawLit).
 */
function drawForge(g: G, iron: boolean): void {
  const { x, y } = FORGE
  oval(g, x, y + 3, 18, 4, 'rgba(10,6,4,.4)')
  rect(g, x - 13, y - 12, 26, 15, '#6a3a2a')
  for (let k = -12; k < 13; k += 6) rect(g, x + k, y - 12, 1, 15, '#3a2018')
  for (const dy of [-7, -2]) rect(g, x - 13, y + dy, 26, 1, '#3a2018')
  rect(g, x - 13, y - 14, 26, 3, '#4a2a1e')
  rect(g, x - 11, y - 14, 22, 2, FIRE.ember)
  // the bellows, its boards and its leather, the nozzle into the hearth
  rect(g, x + 14, y - 10, 9, 7, '#5a3a20')
  rect(g, x + 15, y - 9, 7, 5, '#3a2a1a')
  rect(g, x + 12, y - 8, 3, 2, IRON.dark)
  // the anvil on its stump
  rect(g, x - 30, y - 2, 6, 8, '#5a3a20')
  rect(g, x - 33, y - 6, 12, 4, IRON.dark)
  rect(g, x - 36, y - 5, 4, 2, IRON.dark)
  rect(g, x - 33, y - 6, 12, 1, IRON.light)
  // the iron in the coals, its handle out over the hearth's edge
  if (iron) { line(g, x - 4, y - 13, x - 18, y - 4, '#2a2a30', 2); line(g, x - 4, y - 14, x - 18, y - 5, '#4a4a54', 1) }
}

function drawStool(g: G, x: number, y: number): void {
  oval(g, x, y + 1, 8, 2.5, 'rgba(10,6,4,.35)')
  rect(g, x - 6, y - 4, 2, 5, WOOD.dark)
  rect(g, x + 4, y - 4, 2, 5, WOOD.dark)
  oval(g, x, y - 6, 8, 3, '#7a5030')
  oval(g, x, y - 6, 6, 2, '#9a6a40')
}

function drawPlough(g: G, cut: boolean): void {
  const { x, y } = PLOUGH
  oval(g, x + 6, y + 2, 20, 5, 'rgba(10,14,8,.4)')
  // the beam and the handles, the share at its foot
  line(g, x - 18, y - 6, x + 20, y - 2, WOOD.dark, 4)
  line(g, x - 18, y - 7, x + 20, y - 3, '#7a5030', 2)
  line(g, x + 16, y - 2, x + 26, y - 16, WOOD.dark, 3)
  line(g, x + 20, y - 2, x + 30, y - 14, WOOD.dark, 3)
  rect(g, x - 24, y - 6, 9, 8, IRON.dark)
  rect(g, x - 24, y - 6, 9, 2, IRON.light)
  if (cut) for (const dx of [-4, 4]) line(g, x + 12 + dx, y - 4, x + 14 + dx * 2, y + 2, '#c8b07a', 1)
  else { rect(g, x + 8, y - 5, 10, 2, '#c8b07a'); rect(g, x + 8, y - 3, 10, 1, '#8a7040') }
}

function drawHook(g: G, x: number, y: number): void {
  drawChain(g, x, y - 46, y)
  rect(g, x, y, 2, 6, IRON.light)
  rect(g, x - 4, y + 5, 6, 2, IRON.light)
  rect(g, x - 4, y + 1, 2, 5, IRON.light)
  rect(g, x - 4, y, 1, 1, IRON.shine)
}

/** A chain from the dark of the roof down to `bottom`, fading into the dark at its top. */
function drawChain(g: G, x: number, top: number, bottom: number): void {
  for (let y = top; y < bottom; y += 3) {
    if (bayer(x, y) > (y - top) / 30 && y < top + 30) continue
    rect(g, x, y, 2, 2, '#8a909c')
    rect(g, x, y + 2, 2, 1, IRON.dark)
  }
}

function drawIron(g: G, x: number, y: number, len: number, heat: number): void {
  line(g, x, y, x + len * 8, y + 2, '#2a2a30', 2)
  if (heat > 0.1) rect(g, x + len * 8, y + 1, 2, 2, FIRE.red)
}

/** A stick from a hand at an angle (0 straight up): a club, the plough's share, the iron. */
function stick(g: G, x: number, y: number, a: number, len: number, dark: string, light: string, w = 3): void {
  const tx = x + Math.sin(a) * len, ty = y - Math.cos(a) * len
  line(g, x, y, tx, ty, '#111d36', w + 2)
  line(g, x, y, tx, ty, dark, w)
  line(g, x, y, tx, ty, light, 1)
  oval(g, x, y, 2.5, 2.5, '#2a1c16')
}

/** The block's cleaver in a gloved fist: a short handle and the broad blade, its edge the way it swings. */
function cleaver(g: G, x: number, y: number, a: number): void {
  const ux = Math.sin(a), uy = -Math.cos(a)
  const nx = -uy, ny = ux
  const hx = x + ux * 7, hy = y + uy * 7
  line(g, x, y, hx, hy, '#111d36', 4)
  line(g, x, y, hx, hy, '#3a2a22', 2)
  // the blade: from the handle's end, out along the swing and broad to its edge
  for (let i = 0; i < 9; i++) {
    const bx = hx + ux * i, by = hy + uy * i
    line(g, bx - nx, by - ny, bx + nx * 6, by + ny * 6, '#111d36', 3)
  }
  for (let i = 1; i < 8; i++) {
    const bx = hx + ux * i, by = hy + uy * i
    line(g, bx, by, bx + nx * 5, by + ny * 5, '#aab0ba', 1)
  }
  line(g, hx + ux * 8, hy + uy * 8, hx + ux * 8 + nx * 5, hy + uy * 8 + ny * 5, '#e8ecf2', 1)
  line(g, hx + nx * 5, hy + ny * 5, hx + ux * 8 + nx * 5, hy + uy * 8 + ny * 5, BLOOD.mid, 1)
  oval(g, x, y, 2.5, 2.5, '#2a1c16')
}

/** A long knife in a gloved fist, its blade red with `wet`. */
function blade(g: G, x: number, y: number, a: number, wet: boolean): void {
  // a long knife: a dark edge round it so it reads against anything, the steel, and a point of light on it
  const tx = x + Math.sin(a) * 21, ty = y - Math.cos(a) * 21
  line(g, x, y, x - Math.sin(a) * 4, y + Math.cos(a) * 4, WOOD.dark, 3)
  line(g, x, y, tx, ty, '#111d36', 4)
  line(g, x, y, tx, ty, '#b8bec8', 2)
  line(g, x, y, tx, ty, '#f4f8ff', 1)
  rect(g, Math.round(x + Math.sin(a) * 12), Math.round(y - Math.cos(a) * 12), 1, 1, '#ffffff')
  if (wet) { line(g, (x + tx) / 2, (y + ty) / 2, tx, ty, BLOOD.mid, 2); rect(g, tx, ty, 1, 1, BLOOD.bright) }
  oval(g, x, y, 2.5, 2.5, '#2a1c16')
}

/**
 * Barnaby held under at the bend, `t` seconds in: he surges up (three times, fainter each) and is shoved down again,
 * thrashing; the four on him lunge on him in turn; the one he throws off goes back and wades in again; and the current
 * pulls all of them along the bend. Fading out of him over the last of it.
 */
function riverStruggle(s: NightStage, t: number): void {
  const fight = t < 5.4 ? 1 : Math.max(0.08, 1 - (t - 5.4) / 2.6)
  const drift = -Math.min(t, 8.4) * 1.6
  const b = s.fig('barnaby')
  // up four times in the fight, each time to the chest, gasping, and never far under between (round 25: he was under
  // all but once, his arms the only thing showing)
  const up = Math.pow(Math.max(0, Math.sin(t * 4.6 - 0.5)), 1.4) * fight
  b.x = BEND.x + drift + Math.sin(t * 5.3) * 4 * fight
  b.y = BEND.y + Math.sin(t * 3.1) * 2 * fight
  b.sink = fight > 0.5 ? 20 - up * 18 : lerp(30, 20 - up * 18, fight)
  s.gasp = up > 0.55 ? 1 : 0
  b.thrash = Math.max(0.12, fight * (0.6 + up * 0.4))
  RIVER_RING.forEach(([id, rx, ry], i) => {
    const f = s.fig(id)
    const dx = b.x - (rx + drift), dy = b.y - ry
    const d = Math.hypot(dx, dy) || 1
    // shoving down on him, in turn, harder when he's up
    const lunge = (Math.max(0, Math.sin(t * 4.2 + i * 1.6)) * 3 + up * 3) * Math.max(0.3, fight)
    // the one he throws off: back off him into the water, and wading in again
    const off = id === 'r3' && t > 1.9 && t < 3.1 ? Math.sin(((t - 1.9) / 1.2) * Math.PI) * 18 : 0
    f.x = rx + drift + (dx / d) * (lunge - off)
    // never down the bank past him: he stays in front of them
    f.y = Math.min(b.y - 4, ry + (dy / d) * (lunge - off) * 0.6)
    f.sink = 5 + (off > 0 ? Math.min(8, off * 0.5) : 0)
    f.rot = off > 0 ? -0.5 * Math.min(1, off / 12) : 0
  })
}

/** How far the lamps' light is graded smooth rather than in dithered bands: all of it a quarter way into the grey. */
export function greyGrade(dawn: number): number {
  return Math.max(0, Math.min(1, dawn * 4))
}
/** A lamp's light at a pixel: `f` its strength there, in five dithered bands at night (by the pixel's `dither`), smooth in the grey. */
export function lampLevel(f: number, smooth: number, dither: number): number {
  if (smooth >= 1) return f
  const t = f * 5, k = Math.floor(t)
  return lerp((k + (t - k > dither ? 1 : 0)) / 5, f, smooth)
}

/** The view's top left for a camera on (x, y): never past the map's edges, shaken or not. */
export function viewAt(x: number, y: number, mapW: number, mapH: number, view: number): { cx: number; cy: number } {
  return { cx: Math.round(Math.max(0, Math.min(mapW - W, x - W / 2))), cy: Math.round(Math.max(0, Math.min(mapH - view, y - view / 2))) }
}

/** A hook's fall: the rope from its pulley on the beam slanting down to a cleat, on the side away from the door. */
function fallOf(hook: number): { side: number; top: P; cleat: P; x: (y: number) => number } {
  const side = hook < DOOR.x ? -1 : 1
  const top = { x: hook + side * 2, y: HOOK_Y - 108 }, cleat = { x: hook + side * 36, y: HOOK_Y - 22 }
  return { side, top, cleat, x: (y) => lerp(top.x, cleat.x, (y - top.y) / (cleat.y - top.y)) }
}

function drawFall(g: G, hook: number): void {
  const { top, cleat } = fallOf(hook)
  line(g, top.x, top.y, cleat.x, cleat.y, '#5a4628', 1)
  rect(g, cleat.x - 2, cleat.y, 4, 2, IRON.dark)
}

/**
 * A rider's arm, from the shoulder to the fist on whatever it holds: short, bent at the elbow (down and out, to
 * `side`), the gloved fist closed on it (round 24: straight black bars from the shoulder, crossing over the body).
 * Never longer than an arm: a hold further off is reached for, not stretched to.
 */
function arm(g: G, from: P, to: P, side: number): void {
  const dx = to.x - from.x, dy = to.y - from.y
  const d = Math.hypot(dx, dy) || 1
  const reach = Math.min(d, 14)
  const hx = Math.round(from.x + (dx / d) * reach), hy = Math.round(from.y + (dy / d) * reach)
  const ex = Math.round((from.x + hx) / 2 + side * 2), ey = Math.round((from.y + hy) / 2 + 3)
  for (const [a, b] of [[from, { x: ex, y: ey }], [{ x: ex, y: ey }, { x: hx, y: hy }]] as const) line(g, a.x, a.y, b.x, b.y, '#111d36', 4)
  for (const [a, b] of [[from, { x: ex, y: ey }], [{ x: ex, y: ey }, { x: hx, y: hy }]] as const) line(g, a.x, a.y, b.x, b.y, GLOVE.blackL, 2)
  oval(g, hx, hy, 2.6, 2.6, '#111d36')
  oval(g, hx, hy, 1.9, 1.9, GLOVE.black)
  rect(g, hx - 1, hy - 1, 2, 1, GLOVE.blackL)
}

/** What the night does to someone, painted onto their sprite: a mouth hit, the ribs, the brand, the throat, the gore. */
function paintMark(p: G, m: string, w: number, h: number, dir: Face): void {
  const front = dir === 'down'
  switch (m) {
    case 'mouth':
      if (dir === 'up') return
      rect(p, w * (front ? 0.42 : 0.2), h * 0.4, w * 0.16, h * 0.04, BLOOD.deep)
      for (const fx of [0.44, 0.5, 0.55]) rect(p, w * (front ? fx : fx - 0.22), h * 0.42, 1, h * (0.16 + (fx % 0.05) * 2), BLOOD.mid)
      dith(p, w * 0.32, h * 0.56, w * 0.36, h * 0.16, BLOOD.mid, 0.45)
      return
    case 'wiped':
      if (dir === 'up') return
      dith(p, w * 0.32, h * 0.56, w * 0.36, h * 0.16, BLOOD.dark, 0.3)
      return
    case 'ribs':
      dith(p, w * 0.62, h * 0.6, w * 0.16, h * 0.16, '#3a1a3a', 0.6)
      rect(p, w * 0.66, h * 0.62, 2, 2, BLOOD.mid)
      return
    case 'brand':
      return
    case 'bleed':
      // from the nose and a cut at the temple, down the front: the eyes left clear, so the face still reads
      if (dir !== 'up') { rect(p, w * 0.7, h * 0.14, 2, h * 0.14, BLOOD.mid); rect(p, w * 0.46, h * 0.41, w * 0.1, 2, BLOOD.mid) }
      dith(p, w * 0.25, h * 0.55, w * 0.5, h * 0.22, BLOOD.mid, 0.35)
      splat(p, w * 0.52, h * 0.6, w * 0.3, 14, 7)
      return
    case 'beaten':
      // a split brow at one side and the bruise round it, running down his cheek (round 23: a bar across his eyes hid
      // whose face it was)
      rect(p, w * 0.62, h * 0.13, w * 0.14, 2, BLOOD.bright)
      rect(p, w * 0.7, h * 0.15, 1, h * 0.14, BLOOD.mid)
      dith(p, w * 0.6, h * 0.17, w * 0.16, h * 0.09, BLOOD.dark, 0.35)
      return
    case 'arm':
      // the forearm the wrong way, the bone through the sleeve
      rect(p, w * 0.08, h * 0.6, w * 0.16, h * 0.12, BLOOD.mid)
      rect(p, w * 0.1, h * 0.62, 3, 2, '#ecebe0')
      rect(p, w * 0.12, h * 0.64, 1, 2, '#ecebe0')
      return
    case 'throat':
      if (dir === 'up') { dith(p, w * 0.25, h * 0.5, w * 0.5, h * 0.3, BLOOD.mid, 0.5); return }
      gash(p, w * 0.3, h * 0.5, w * 0.7, h * 0.49, 2)
      for (const fx of [0.34, 0.42, 0.5, 0.58, 0.66]) rect(p, w * fx, h * 0.5, 2, h * (0.25 + (fx * 10 % 3) * 0.05), BLOOD.mid)
      dith(p, w * 0.22, h * 0.52, w * 0.56, h * 0.3, BLOOD.dark, 0.5)
      return
    case 'gore':
      dith(p, 0, h * 0.5, w, h * 0.3, BLOOD.mid, 0.3)
      splat(p, w * 0.5, h * 0.62, w * 0.4, 20, 9)
      return
  }
}
