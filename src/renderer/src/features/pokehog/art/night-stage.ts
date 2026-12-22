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
  bayer, BLOOD, BURN, canvas, dith, FIRE, gash, glow, hanging, IRON, line, pool, rect, rnd, scald, SCALD, somethingSmall,
  splat, stained, TUSKER, WOOD,
} from './stills'
import { drawMap } from './tiles'

type G = CanvasRenderingContext2D
type Face = 'down' | 'left' | 'up' | 'right'
interface P { readonly x: number; readonly y: number }

const RM = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

// ---------------- the set: where everything is, in the stage's pixels ----------------

/** Loin's feet at the post, facing the door. */
const POST: P = { x: 288, y: 140 }
/** The rider who holds Loin's head up, behind him and the post. */
const HOLDER: P = { x: 288, y: 127 }
/** The leader's stool, in front of the post. */
const STOOL: P = { x: 288, y: 200 }
/** The block, to the left of the post, where Tusker is held down, and where he kneels at it. */
const BLOCK: P = { x: 204, y: 170 }
const KNEEL: P = { x: 182, y: 174 }
/** The floor under the hooks, and the hooks, from the roof beam across the barn in front of the post, either side of the door. */
const HOOK_Y = 232
const HOOK = { first: 226, next: 350, last: 398, spare: 178 } as const
/** The scalding tub, on its bricks with the fire under it, at the back on the right. */
const TUB: P = { x: 432, y: 100 }
/** The middle of the doorway, and just out of it. */
const DOOR: P = { x: 288, y: 270 }
const OUT: P = { x: 288, y: 302 }
/** Loin's bike against the barn, the crate on its back. */
const BIKE: P = { x: 372, y: 306 }
/** The plough in the yard, where Barnaby's tied. */
const PLOUGH: P = { x: 168, y: 392 }
/** The lane away from the yard, to the left and down out of sight. */
const LANE: readonly P[] = [{ x: 210, y: 330 }, { x: 72, y: 336 }, { x: 72, y: 600 }]
/** The gate in the hedge, and the bend in the river where they hold Barnaby under. */
const GATE: P = { x: 312, y: 420 }
const BEND: P = { x: 330, y: 500 }
/** The riders' bikes in the yard. */
const PARKED: readonly (readonly [number, number, Face])[] = [
  [226, 318, 'left'] as const,
  ...[322, 350, 378].flatMap((y, r) => [412, 456, 500, 544].map((x) => [x - (r % 2) * 14, y, 'left'] as const)),
].slice(0, 12)

// ---------------- the people ----------------

type Pose = 'stand' | 'kneel' | 'sit' | 'crouch' | 'lie' | 'hang' | 'tub' | 'swim' | 'ride' | 'gone'
type Hold = 'club' | 'knife' | 'knife.wet' | 'iron' | 'iron.hot' | 'stool' | 'bundle' | 'cloth' | 'share' | 'lamp' | 'glove' | null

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
    fig('r6', 'rider', 214, 356, 'up'),
    fig('r7', 'rider', 258, 356, 'up'),
    fig('r8', 'rider', 236, 376, 'up'),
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

interface Op { at: number; dur: number; fx?: boolean; run: (s: NightStage, k: number) => void; done?: boolean }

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
  stage(at: number, dur: number, key: 'tied' | 'gutter' | 'gloves' | 'held' | 'lantern' | 'dawn' | 'sun' | 'ironHeat', to: number): void {
    let from: number | null = null
    this.add(at, dur, (s, k) => { if (from === null) from = s[key]; s[key] = lerp(from, to, ease(k)) })
  }
  mark(at: number, id: string, ...marks: string[]): void {
    this.add(at, 0, (s) => { const f = s.fig(id); f.marks = [...new Set([...f.marks, ...marks])] })
  }
  /** The camera goes to frame a point (eased, at `rate`). */
  cam(at: number, x: number, y: number, rate = 2.4): void {
    this.add(at, 0, (s) => { s.camTo = { x, y }; s.camRate = rate })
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
  blow(at: number, by: string, on: string, o: { hand?: boolean; from?: number; to?: number; kx?: number; ky?: number; blood?: number; at?: P; z?: number; amp?: number; seed?: number; mark?: string } = {}): void {
    const from = o.from ?? -2.2, to = o.to ?? 1.3
    if (o.hand) {
      // a fist: a lunge in and back
      const w = this.where(by), t = this.where(on)
      const d = Math.hypot(t.x - w.x, t.y - w.y) || 1
      const ux = (t.x - w.x) / d, uy = (t.y - w.y) / d
      this.add(at - 0.16, 0.16, (s, k) => { const f = s.fig(by); f.x = w.x + ux * 7 * k; f.y = w.y + uy * 7 * k })
      this.add(at + 0.05, 0.3, (s, k) => { const f = s.fig(by); f.x = w.x + ux * 7 * (1 - k); f.y = w.y + uy * 7 * (1 - k) })
    } else {
      this.tween(at - 0.45, 0.3, by, 'swing', from)
      this.tween(at - 0.12, 0.12, by, 'swing', to, (k) => k)
      this.tween(at + 0.35, 0.35, by, 'swing', 0)
    }
    const kx = o.kx ?? 0, ky = o.ky ?? 0
    this.add(at, 0.35, (s, k) => {
      const f = s.fig(on)
      if (k === 0 || !f.hit) f.hit = 0.18
      const p = k < 0.3 ? k / 0.3 : 1 - (k - 0.3) / 0.7
      s.knock.set(on, { x: kx * p, y: ky * p })
      if (k >= 1) s.knock.delete(on)
    }, true)
    this.shake(at, o.amp ?? 3, 0.28)
    const p = o.at ?? this.where(on)
    if (o.blood) this.spray(at, p.x, p.y, o.z ?? 20, kx || 1, ky, o.blood, 46, o.seed ?? 1)
    if (o.mark) this.mark(at, on, o.mark)
  }
  get end(): number {
    return this.ops.reduce((m, o) => Math.max(m, o.at + o.dur), 0)
  }
}

type ActFn = (p: Plan) => void

/** The riders who'll ride away at sunrise, and the bike each takes. */
const RIDERS_OUT = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8', 'r9', 'r11'] as const

const ACTS: Readonly<Record<string, ActFn>> = {
  // the fire under the tub, the knives coming down off the rack, along the back wall, to the door: Loin dragged in
  'barn.in': (p) => {
    p.add(0, 0, (s) => { if (!s.instant) { s.cam = { x: TUB.x - 40, y: TUB.y + 20 }; s.camTo = s.cam } })
    p.cam(0.9, 90, 90, 1.4)
    p.set(1.6, 'r4', { hold: 'knife', dir: 'down' })
    p.walk(2, 'r4', [{ x: 120, y: 120 }, { x: 150, y: 150 }], 34)
    p.cam(2.8, OUT.x, 214, 1.5)
    const end = p.walk(2.8, 'loin', [{ x: 288, y: 288 }, { x: 288, y: 196 }], 30, 'up')
    p.walk(2.8, 'r1', [{ x: 268, y: 290 }, { x: 270, y: 198 }], 30, 'up')
    p.walk(2.8, 'r2', [{ x: 308, y: 290 }, { x: 306, y: 198 }], 30, 'up')
    p.walk(3.6, 'leader', [{ x: OUT.x + 26, y: 290 }, { x: 352, y: 222 }], 30)
    p.set(end, 'leader', { dir: 'left' })
    p.tween(end - 0.6, 0.6, 'loin', 'fight', 1)
  },
  // a fist full of something hard in his mouth, and he stops
  'loin.punched': (p) => {
    p.cam(0, 288, 186, 3)
    p.set(0.1, 'r1', { dir: 'right' })
    p.set(0.1, 'loin', { dir: 'left' })
    p.blow(0.6, 'r1', 'loin', { hand: true, kx: 4, ky: -1, blood: 16, z: 30, amp: 3, seed: 3, mark: 'mouth' })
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
    p.walk(0, 'r1', [{ x: 266, y: POST.y + 2 }], 30, 'up')
    p.walk(0, 'r2', [{ x: 310, y: POST.y + 2 }], 30, 'up')
    p.set(1.95, 'loin', { dir: 'down' })
    p.set(2, 'r1', { dir: 'right' })
    p.set(2, 'r2', { dir: 'left' })
    p.stage(2.1, 1.4, 'tied', 1)
    p.tween(2.1, 0.4, 'loin', 'fight', 0.8)
    p.tween(3.5, 0.4, 'loin', 'fight', 0)
    // the one from the fire with a club
    p.set(1.4, 'r3', { hold: 'club' })
    p.walk(1.4, 'r3', [{ x: 360, y: 128 }, { x: 314, y: POST.y + 1 }], 44)
    p.set(3.8, 'r3', { dir: 'left' })
    p.walk(3.6, 'r2', [{ x: 340, y: 168 }], 36)
    p.set(4.6, 'r2', { dir: 'left' })
    p.blow(4.4, 'r3', 'loin', { kx: -3, blood: 8, z: 14, amp: 4, seed: 5, mark: 'ribs' })
    p.blow(5.3, 'r3', 'loin', { kx: -4, blood: 10, z: 14, amp: 5, seed: 6 })
    p.tween(5.35, 0.2, 'loin', 'bob', 2)
    p.tween(5.8, 0.6, 'loin', 'bob', 1)
    p.walk(6.1, 'r3', [{ x: 352, y: 150 }], 34)
    p.set(6.7, 'r3', { dir: 'left' })
  },
  // a fist in the bristles at the back of his neck, holding his head up
  'loin.held': (p) => {
    p.cam(0, POST.x, POST.y - 4, 2.6)
    p.walk(0, 'r1', [{ x: 252, y: 118 }, HOLDER], 30)
    p.set(1.5, 'r1', { dir: 'down' })
    p.stage(1.5, 0.25, 'held', 1)
    p.tween(1.5, 0.15, 'loin', 'bob', -1)
    p.tween(1.6, 0.2, 'loin', 'fight', 0.6)
    p.tween(2.2, 0.4, 'loin', 'fight', 0)
    p.shake(1.55, 1.5, 0.2)
  },
  // the leader fetches a stool from by the bench and sits down in front of him
  'stool': (p) => {
    p.cam(0, 380, 170, 1.8)
    const at = p.walk(0.2, 'leader', [{ x: 430, y: 198 }], 34)
    p.add(at, 0, (s) => { s.stool = null })
    p.set(at, 'leader', { hold: 'stool' })
    p.cam(at, 300, 176, 1.8)
    const sat = p.walk(at + 0.2, 'leader', [{ x: STOOL.x + 20, y: STOOL.y + 4 }, { x: STOOL.x, y: STOOL.y + 1 }], 34)
    p.add(sat, 0, (s) => { s.stool = { ...STOOL } })
    p.set(sat, 'leader', { hold: null, dir: 'up', pose: 'sit', x: STOOL.x, y: STOOL.y + 1 })
    p.home(sat + 0.3)
  },
  'nod': (p) => {
    p.tween(0.1, 0.18, 'leader', 'bob', 3)
    p.tween(0.35, 0.25, 'leader', 'bob', 0)
    p.cam(0.7, OUT.x, 250, 1.6)
  },
  // Tusker through the door, fighting all the way: a head into one of them, the arm, laughing
  'tusker.in': (p) => {
    p.cam(0, OUT.x, 280, 2)
    p.set(0, 'r5', { x: 236, y: 330, dir: 'up' })
    const door = p.walk(0, 'tusker', [{ x: 288, y: 300 }], 28)
    p.walk(0, 'r6', [{ x: 266, y: 300 }], 28)
    p.walk(0, 'r7', [{ x: 310, y: 300 }], 28)
    p.walk(0, 'r8', [{ x: 288, y: 318 }], 28)
    p.walk(0, 'r5', [{ x: 290, y: 282 }], 26)
    p.set(door, 'r5', { dir: 'down' })
    // the head into the one in front, who goes over
    p.tween(door + 0.3, 0.12, 'tusker', 'bob', -3)
    p.blow(door + 0.42, 'tusker', 'r5', { hand: true, ky: -6, blood: 12, at: { x: 290, y: 282 }, z: 34, amp: 4, seed: 8, mark: 'bleed' })
    p.tween(door + 0.45, 0.5, 'r5', 'rot', -Math.PI / 2)
    p.walk(door + 0.45, 'r5', [{ x: 302, y: 262 }], 40)
    p.mark(door + 0.5, 'tusker', 'bleed')
    // in through the door, still fighting
    const inn = p.walk(door + 1.1, 'tusker', [{ x: 288, y: 252 }], 26, 'up')
    p.walk(door + 1.1, 'r6', [{ x: 264, y: 254 }], 26, 'up')
    p.walk(door + 1.1, 'r7', [{ x: 312, y: 254 }], 26, 'up')
    p.walk(door + 1.1, 'r8', [{ x: 288, y: 272 }], 26, 'up')
    p.cam(door + 1.1, 288, 220, 1.8)
    // the arm: he gets it, turns it, and it goes
    p.set(inn + 0.1, 'tusker', { dir: 'left' })
    p.blow(inn + 0.45, 'tusker', 'r6', { hand: true, kx: -4, blood: 14, at: { x: 262, y: 252 }, z: 18, amp: 5, seed: 9, mark: 'arm' })
    p.flash(inn + 0.45, '#ffffff', 0.25)
    p.tween(inn + 0.5, 0.45, 'r6', 'rot', -Math.PI / 2)
    p.walk(inn + 0.5, 'r6', [{ x: 236, y: 258 }], 40)
    p.pool(inn + 0.9, 226, 260, 9, 3, 3)
    // and laughs about it, bleeding
    p.set(inn + 1.2, 'tusker', { dir: 'up' })
    p.tween(inn + 1.2, 0.2, 'tusker', 'fight', 1)
    p.add(inn + 1.2, 1.4, (s, k) => { s.laugh = k < 1 ? 1 : 0 })
    p.add(inn + 1.3, 0, (s) => s.drip('tusker', 2))
    // the one he put over gets up again
    p.tween(inn + 1.6, 0.6, 'r5', 'rot', 0)
  },
  // clubbed to his knees from behind and dragged to the block, the knife waiting
  'tusker.block': (p) => {
    p.cam(0, 250, 210, 2)
    p.set(0, 'r3', { x: 352, y: 150 })
    p.walk(0, 'r3', [{ x: 300, y: 268 }], 60)
    p.set(0.9, 'r3', { dir: 'up' })
    p.blow(1.2, 'r3', 'tusker', { ky: -3, blood: 12, z: 36, amp: 5, seed: 11, mark: 'beaten' })
    p.blow(2, 'r3', 'tusker', { ky: -3, blood: 10, z: 30, amp: 5, seed: 12 })
    p.set(2.1, 'tusker', { pose: 'kneel' })
    p.tween(2.1, 0.3, 'tusker', 'fight', 0.4)
    p.shake(2.1, 3)
    // dragged on his knees to the block
    const at = p.walk(2.7, 'tusker', [{ x: 228, y: 210 }, KNEEL], 26, 'up')
    p.walk(2.7, 'r6', [{ x: 236, y: 258 }], 1)
    p.walk(2.7, 'r7', [{ x: 250, y: 206 }, { x: KNEEL.x + 2, y: KNEEL.y - 13 }], 26)
    p.walk(2.7, 'r8', [{ x: 206, y: 214 }, { x: KNEEL.x - 26, y: KNEEL.y - 2 }], 26)
    p.smear(2.7, at - 2.7, { x: 288, y: 254 }, KNEEL, 3)
    p.walk(2.8, 'r3', [{ x: 330, y: 210 }, { x: 352, y: 158 }], 34)
    p.set(at, 'tusker', { dir: 'right' })
    p.set(at, 'r7', { dir: 'down' })
    p.set(at, 'r8', { dir: 'right' })
    // the one with the knife, behind him
    p.walk(1.6, 'r4', [{ x: 150, y: 150 }], 30)
    p.set(at, 'r4', { dir: 'right' })
    p.cam(at - 0.5, 236, 160, 2)
    // the one with the arm gets up holding it
    p.tween(2, 0.8, 'r6', 'rot', 0)
    p.walk(3, 'r6', [{ x: 120, y: 254 }], 20)
    p.set(8, 'r6', { dir: 'right' })
  },
  'loin.looks': (p) => {
    p.cam(0, POST.x, POST.y, 2.8)
    p.tween(0.3, 0.2, 'loin', 'bob', 2)
    p.tween(0.6, 0.4, 'loin', 'bob', 1)
    p.cam(1, 236, 160, 2)
  },
  // the knife: his head pulled back over the block and his throat opened across, and the blood out of it
  'tusker.cut': (p) => {
    p.cam(0, 216, 164, 3)
    p.walk(0.1, 'r4', [{ x: KNEEL.x - 12, y: KNEEL.y - 6 }], 24)
    p.tween(0.6, 0.25, 'tusker', 'bob', -3)
    p.tween(0.6, 0.4, 'r4', 'swing', -2.2)
    p.tween(1.3, 0.14, 'r4', 'swing', 1.4, (k) => k)
    const t = 1.45
    p.set(t, 'r4', { hold: 'knife.wet' })
    p.mark(t, 'tusker', 'throat')
    p.spray(t, KNEEL.x + 6, KNEEL.y, 26, 1, -0.15, 70, 90, 21)
    // and pumping out of him in spurts with his heart, weaker each time
    for (let i = 0; i < 14; i++) p.spray(t + 0.12 + i * 0.16, KNEEL.x + 6, KNEEL.y, 24 - i, 1, 0.05 * i, 10, 70 - i * 4, 80 + i)
    p.flash(t, BLOOD.bright, 0.5)
    p.shake(t, 6, 0.45)
    p.spray(t + 0.45, KNEEL.x + 6, KNEEL.y, 22, 1, 0.1, 28, 56, 22)
    p.spray(t + 0.9, KNEEL.x + 6, KNEEL.y, 18, 1, 0.2, 22, 44, 23)
    p.spray(t + 1.35, KNEEL.x + 6, KNEEL.y, 14, 1, 0.3, 16, 30, 24)
    p.pool(t + 0.3, BLOCK.x + 2, BLOCK.y + 6, 26, 9, 5)
    p.pool(t + 0.6, KNEEL.x + 6, KNEEL.y + 4, 16, 6, 4)
    p.tween(t + 0.2, 1.4, 'tusker', 'fight', 0)
    // he goes forward over the block
    p.tween(t + 1.8, 0.8, 'tusker', 'rot', Math.PI / 2)
    p.tween(t + 1.9, 0.4, 'r4', 'swing', 0)
    p.walk(t + 2, 'r7', [{ x: KNEEL.x + 18, y: KNEEL.y - 22 }], 20)
    p.walk(t + 2, 'r8', [{ x: KNEEL.x - 30, y: KNEEL.y + 6 }], 20)
    p.mark(t + 2.6, 'r4', 'gore')
  },
  // dragged by the feet to the first hook, hauled up on it by the heels, and opened
  'tusker.hook': (p) => {
    p.cam(0, 250, 200, 2)
    p.set(0, 'r7', { dir: 'right' })
    const to = { x: HOOK.first, y: HOOK_Y }
    const at = p.walk(0.2, 'tusker', [to], 22, 'right')
    p.walk(0.2, 'r7', [{ x: HOOK.first + 24, y: HOOK_Y - 6 }], 22)
    p.walk(0.2, 'r8', [{ x: HOOK.first - 26, y: HOOK_Y - 8 }], 22)
    p.smear(0.2, at - 0.2, { x: KNEEL.x + 10, y: KNEEL.y + 2 }, { x: to.x - 10, y: to.y }, 6)
    p.set(at, 'r7', { dir: 'left' })
    p.set(at, 'r8', { dir: 'right' })
    // up by the heels, the chain taking him
    p.set(at + 0.2, 'tusker', { pose: 'hang', hung: 'tusker', lift: 0, rot: 0 })
    p.tween(at + 0.2, 1.6, 'tusker', 'lift', 1)
    p.shake(at + 0.3, 1.2, 1.4)
    p.add(at + 1.9, 0, (s) => s.drip('tusker', 6))
    p.pool(at + 1.9, to.x, to.y + 4, 18, 6, 8)
    p.stage(at + 2, 8, 'gutter', 0.45)
    // the knife: he opens him from the legs down
    p.walk(at + 1, 'r4', [{ x: 186, y: 200 }, { x: to.x - 20, y: to.y - 3 }], 34)
    p.set(at + 2.2, 'r4', { dir: 'right' })
    for (const [i, dt] of [0, 0.5, 1].entries()) {
      p.tween(at + 2.4 + dt, 0.18, 'r4', 'swing', -1.2)
      p.tween(at + 2.58 + dt, 0.12, 'r4', 'swing', 1.2, (k) => k)
      p.spray(at + 2.7 + dt, to.x, to.y, 34 - i * 8, -0.4, 0.4, 14, 30, 30 + i)
      p.shake(at + 2.7 + dt, 2, 0.18)
    }
    p.set(at + 3.7, 'tusker', { hung: 'tusker.open' })
    p.pool(at + 3.7, to.x, to.y + 6, 28, 9, 6)
    p.walk(at + 4, 'r4', [{ x: 160, y: 196 }], 30)
    p.set(at + 4.9, 'r4', { dir: 'right' })
    p.walk(at + 3.4, 'r7', [{ x: 246, y: 176 }], 30)
    p.walk(at + 3.4, 'r8', [{ x: 130, y: 236 }], 30)
    // and the leader gets up and goes out to the yard: the hours start
    p.set(at + 4.4, 'leader', { pose: 'stand' })
    p.walk(at + 4.6, 'leader', [{ x: 300, y: 262 }, { x: 306, y: 286 }], 34)
    p.add(at + 4.6, 0, (s) => { s.stool = { ...STOOL } })
    p.home(at + 4.8, 2)
  },
  // the hours after: the lantern lower, the leader back to the stool, his gloves off one finger at a time
  'hours': (p) => {
    p.home(0)
    p.stage(0, 2.5, 'lantern', 0.8)
    p.set(0, 'leader', { x: 306, y: 286, pose: 'stand' })
    const at = p.walk(0.6, 'leader', [{ x: 304, y: 214 }, { x: STOOL.x, y: STOOL.y + 1 }], 30)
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
    const door = p.walk(0, 'marjoram', [{ x: 300, y: 340 }, { x: 288, y: 280 }], 26)
    p.walk(0, 'r9', [{ x: 470, y: 260 }, { x: 330, y: 262 }], 40)
    p.walk(0.2, 'r11', [{ x: 300, y: 316 }, { x: 308, y: 292 }], 26)
    p.cam(door - 0.6, 300, 200, 1.6)
    const at = p.walk(door, 'marjoram', [{ x: 288, y: 254 }, { x: 352, y: 214 }, { x: 368, y: 168 }], 26)
    p.walk(door + 0.4, 'r11', [{ x: 300, y: 262 }, { x: 384, y: 210 }, { x: 396, y: 176 }], 26)
    p.walk(door + 1, 'r9', [{ x: 350, y: 236 }, { x: 386, y: 150 }], 26)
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
    p.walk(0.2, 'leader', [{ x: 340, y: 168 }], 30)
    p.add(0.2, 0, (s) => { s.stool = { ...STOOL } })
    p.set(1.1, 'leader', { dir: 'right' })
    p.cam(0.4, 350, 150, 2.4)
  },
  // she spits in the eye-slit of his mask
  'marjoram.spits': (p) => {
    p.tween(0.2, 0.15, 'marjoram', 'bob', -2)
    p.add(0.35, 0.3, (s, k) => { s.spit = k < 1 ? { x: lerp(362, 344, k), y: lerp(140, 136, k) } : null })
    p.tween(0.4, 0.2, 'marjoram', 'bob', 0)
    p.tween(0.62, 0.12, 'leader', 'bob', -2)
    p.tween(0.8, 0.4, 'leader', 'bob', 0)
    p.walk(0.65, 'leader', [{ x: 336, y: 168 }], 20)
  },
  // they take her by the arms, lift her and put her in the tub, and hold her under
  'marjoram.tub': (p) => {
    p.cam(0, 410, 130, 2.2)
    p.walk(0, 'r11', [{ x: 384, y: 172 }], 40)
    p.walk(0, 'r9', [{ x: 386, y: 160 }], 40)
    p.set(0.5, 'r11', { dir: 'left' })
    p.set(0.5, 'r9', { dir: 'left' })
    p.tween(0.6, 0.3, 'marjoram', 'fight', 0.5)
    // walked to the tub between them
    const at = p.walk(0.8, 'marjoram', [{ x: TUB.x - 10, y: TUB.y + 30 }], 30, 'right')
    p.walk(0.8, 'r11', [{ x: TUB.x - 18, y: TUB.y + 40 }], 30)
    p.walk(0.8, 'r9', [{ x: TUB.x - 30, y: TUB.y + 26 }], 30)
    p.walk(0.8, 'leader', [{ x: 360, y: 150 }], 26)
    // lifted, and in
    p.tween(at, 0.5, 'marjoram', 'z', 24)
    p.walk(at, 'marjoram', [{ x: TUB.x, y: TUB.y + 2 }], 40)
    p.set(at + 0.6, 'marjoram', { pose: 'tub', z: 0, sink: 4, dir: 'down' })
    p.add(at + 0.6, 0, (s) => s.splash(TUB.x, TUB.y, 30, 51))
    p.shake(at + 0.6, 3, 0.3)
    p.walk(at + 0.5, 'r11', [{ x: TUB.x - 32, y: TUB.y - 2 }], 30)
    p.walk(at + 0.5, 'r9', [{ x: TUB.x + 32, y: TUB.y - 2 }], 30)
    p.set(at + 1, 'r11', { dir: 'right' })
    p.set(at + 1, 'r9', { dir: 'left' })
    p.mark(at + 0.7, 'marjoram', 'scald')
    p.tween(at + 0.6, 0.3, 'marjoram', 'thrash', 1)
    // held under: up once, under again, the water going over the side, the steam
    p.tween(at + 1.2, 0.4, 'marjoram', 'sink', 18)
    p.tween(at + 2.4, 0.3, 'marjoram', 'sink', 8)
    p.add(at + 2.5, 0, (s) => s.splash(TUB.x, TUB.y, 18, 52))
    p.tween(at + 2.9, 0.4, 'marjoram', 'sink', 22)
    for (let i = 0; i < 5; i++) p.add(at + 1.4 + i * 0.7, 0, (s) => s.splash(TUB.x + (i % 2 ? 8 : -8), TUB.y, 10 - i, 53 + i))
    p.tween(at + 3, 3.4, 'marjoram', 'thrash', 0, (k) => k)
    p.add(at + 0.6, 7, (s, k) => { s.steamBoost = k < 1 ? 1 : 0.3 })
    p.cam(at + 5.5, 380, 140, 1.4)
  },
  // lifted out of the tub scalded and hung on the next hook, beside him, and opened
  'marjoram.hook': (p) => {
    p.cam(0, 360, 170, 1.8)
    p.tween(0.2, 0.6, 'marjoram', 'sink', 0)
    p.set(0.9, 'marjoram', { pose: 'lie', rot: -Math.PI / 2, z: 18, thrash: 0, sink: 0, x: TUB.x - 10, y: TUB.y + 30 })
    p.add(0.9, 0, (s) => s.splash(TUB.x, TUB.y, 14, 60))
    const to = { x: HOOK.next, y: HOOK_Y }
    const at = p.walk(1, 'marjoram', [{ x: 380, y: 190 }, to], 28)
    p.walk(1, 'r11', [{ x: 392, y: 196 }, { x: to.x - 24, y: to.y - 6 }], 28)
    p.walk(1, 'r9', [{ x: 410, y: 186 }, { x: to.x + 26, y: to.y - 8 }], 28)
    p.cam(1.2, 330, 200, 1.6)
    p.set(at + 0.2, 'marjoram', { pose: 'hang', hung: 'marjoram', lift: 0, rot: 0, z: 0 })
    p.tween(at + 0.2, 1.4, 'marjoram', 'lift', 1)
    p.shake(at + 0.3, 1.2, 1.2)
    p.walk(at, 'r4', [{ x: 250, y: 214 }, { x: to.x - 20, y: to.y - 3 }], 40)
    p.set(at + 1.6, 'r4', { dir: 'right' })
    for (const [i, dt] of [0, 0.5].entries()) {
      p.tween(at + 1.8 + dt, 0.18, 'r4', 'swing', -1.2)
      p.tween(at + 1.98 + dt, 0.12, 'r4', 'swing', 1.2, (k) => k)
      p.spray(at + 2.1 + dt, to.x, to.y, 30 - i * 8, -0.3, 0.4, 14, 30, 40 + i)
      p.shake(at + 2.1 + dt, 2, 0.18)
    }
    p.set(at + 2.8, 'marjoram', { hung: 'marjoram.open' })
    p.add(at + 2.8, 0, (s) => s.drip('marjoram', 6))
    p.pool(at + 2.8, to.x, to.y + 6, 26, 8, 6)
    p.stage(at + 2.8, 6, 'gutter', 0.75)
    p.walk(at + 3, 'r4', [{ x: 170, y: 200 }], 34)
    p.walk(at + 3, 'r11', [{ x: 150, y: 240 }], 34)
    p.walk(at + 3, 'r9', [{ x: 440, y: 190 }], 34)
    p.set(at + 4.4, 'r11', { dir: 'right' })
    p.home(at + 3.2, 2)
  },
  // one of them out of the door after her, onto his bike and away down the lane with his lamp
  'rider.after': (p) => {
    p.cam(0, OUT.x, 250, 2)
    const out = p.walk(0, 'r11', [{ x: 214, y: 254 }, { x: 288, y: 258 }, { x: 288, y: 300 }, { x: 216, y: 318 }], 46)
    p.cam(0.8, 250, 330, 1.6)
    p.add(out, 0, (s) => { s.parked[0] = false })
    p.set(out, 'r11', { pose: 'ride', hold: 'lamp' })
    const gone = p.walk(out + 0.2, 'r11', LANE, 70)
    p.cam(out + 0.3, 120, 380, 1.2)
    p.set(gone, 'r11', { pose: 'gone' })
    p.home(gone - 1, 1.6)
  },
  // later, back up the lane slowly, alone, with something small under sacking, to the last hook
  'lamp.back': (p) => {
    p.cam(0, 140, 400, 1.6)
    p.set(0, 'r11', { pose: 'ride', hold: 'lamp', x: LANE[2]!.x, y: 560, dir: 'up' })
    const back = p.walk(0.2, 'r11', [LANE[1]!, LANE[0]!], 26)
    p.cam(1.6, 160, 340, 1)
    p.add(back, 0, (s) => { s.parked[0] = true })
    p.set(back, 'r11', { pose: 'stand', hold: 'bundle', x: 228, y: 324 })
    p.cam(back, OUT.x, 270, 1.6)
    const at = p.walk(back + 0.3, 'r11', [{ x: 288, y: 300 }, { x: 288, y: 254 }, { x: HOOK.last + 18, y: HOOK_Y + 2 }], 24)
    p.set(at, 'r11', { dir: 'left' })
    // on the last hook, without a word
    p.add(at + 0.6, 0, (s) => {
      const f = s.fig('bundle')
      Object.assign(f, { pose: 'hang', hung: 'bundle', lift: s.instant ? 1 : 0.6, x: HOOK.last, y: HOOK_Y, alpha: 1 })
    })
    p.set(at + 0.6, 'r11', { hold: null, marks: ['gore'] })
    p.tween(at + 0.6, 0.6, 'bundle', 'lift', 1)
    p.add(at + 1.2, 0, (s) => s.drip('bundle', 8))
    p.pool(at + 1.4, HOOK.last, HOOK_Y + 4, 12, 4, 6)
    p.walk(at + 1.4, 'r11', [{ x: HOOK.last + 30, y: HOOK_Y - 6 }], 16)
    p.set(at + 2.2, 'r11', { dir: 'left' })
    p.home(at + 1.6, 1.8)
  },
  'untidy': (p) => {
    p.cam(0, 320, 210, 2)
    p.set(0.1, 'leader', { dir: 'right' })
    p.set(1.2, 'leader', { dir: 'up' })
    p.home(1.4)
  },
  // out of the door and down the yard to the plough: Barnaby tied there all night, listening
  'barnaby.yard': (p) => {
    p.cam(0, OUT.x, 300, 1.4)
    p.cam(1.4, PLOUGH.x + 40, PLOUGH.y - 20, 1.4)
    p.tween(2.2, 0.3, 'barnaby', 'fight', 0.5)
    p.tween(3.4, 0.6, 'barnaby', 'fight', 0)
  },
  // near dawn: his hands free on the plough's edge, the share into one of them, then down the yard and the field to
  // the river, through all of them
  'barnaby.free': (p) => {
    p.stage(0, 3, 'dawn', 1)
    p.cam(0, PLOUGH.x + 40, PLOUGH.y - 10, 2)
    p.tween(0.2, 0.2, 'barnaby', 'fight', 1)
    p.tween(1.6, 0.2, 'barnaby', 'fight', 0)
    p.add(1.7, 0, (s) => { s.ropeCut = true })
    p.set(1.8, 'barnaby', { pose: 'stand', dir: 'right', hold: 'share' })
    p.tween(1.8, 0.2, 'barnaby', 'bob', -2)
    p.tween(2, 0.2, 'barnaby', 'bob', 0)
    // the share into the one stood over him, who never gets up again
    p.set(1.8, 'r10', { dir: 'left' })
    p.blow(2.6, 'barnaby', 'r10', { kx: 6, blood: 34, z: 30, amp: 6, seed: 61, mark: 'bleed', from: -2.4, to: 1.6 })
    p.flash(2.6, BLOOD.bright, 0.4)
    p.tween(2.7, 0.5, 'r10', 'rot', Math.PI / 2)
    p.walk(2.7, 'r10', [{ x: PLOUGH.x + 58, y: PLOUGH.y + 4 }], 40)
    p.mark(2.8, 'r10', 'throat')
    p.pool(2.9, PLOUGH.x + 70, PLOUGH.y + 2, 22, 8, 5)
    p.spray(3.2, PLOUGH.x + 66, PLOUGH.y, 8, 1, 0, 18, 26, 62)
    // the rest come out of the barn for him
    const runners = ['r5', 'r7', 'r8', 'r3'] as const
    runners.forEach((id, i) => {
      p.set(2.4, id, { x: 288 + (i - 1.5) * 18, y: 262 + (i % 2) * 8, rot: 0 })
      p.walk(2.6 + i * 0.15, id, [{ x: 288 + (i - 1.5) * 16, y: 300 }, { x: 224 + i * 16, y: 372 + (i % 2) * 14 }], 70)
    })
    p.cam(3.4, 260, 400, 1.8)
    // he goes through them: one, two
    p.walk(3.6, 'barnaby', [{ x: 236, y: 390 }], 60)
    p.blow(4.3, 'barnaby', 'r5', { kx: 5, ky: -3, blood: 16, z: 30, amp: 4, seed: 63, from: -2, to: 1.5, mark: 'bleed' })
    p.tween(4.4, 0.4, 'r5', 'rot', -Math.PI / 2)
    p.blow(5, 'barnaby', 'r7', { kx: 5, blood: 14, z: 26, amp: 4, seed: 64, from: -2, to: 1.5 })
    p.tween(5.1, 0.4, 'r7', 'rot', Math.PI / 2)
    p.set(5.4, 'barnaby', { hold: null })
    // down the yard, through the gate, across the field, roaring
    const run = p.walk(5.4, 'barnaby', [{ x: 280, y: 400 }, GATE, { x: 320, y: 458 }, { x: BEND.x, y: BEND.y - 6 }], 58)
    p.add(5.4, run - 5.4, (s, k) => { s.roar = k < 1 ? 1 : 0 })
    p.walk(5.8, 'r8', [{ x: 268, y: 408 }, GATE, { x: 300, y: 462 }, { x: BEND.x - 22, y: BEND.y - 4 }], 56)
    p.walk(6, 'r3', [{ x: 300, y: 402 }, { x: GATE.x + 14, y: GATE.y }, { x: 352, y: 470 }, { x: BEND.x + 22, y: BEND.y - 2 }], 56)
    p.walk(6.6, 'r5', [{ x: 292, y: 400 }, GATE, { x: BEND.x - 8, y: BEND.y + 16 }], 52)
    p.tween(6.2, 0.4, 'r5', 'rot', 0)
    p.walk(6.9, 'r9', [{ x: 288, y: 300 }, { x: 300, y: 398 }, GATE, { x: BEND.x + 12, y: BEND.y + 16 }], 66)
    p.cam(5.6, GATE.x, GATE.y + 20, 1.4)
    p.cam(run - 1, BEND.x, BEND.y - 30, 1.6)
  },
  // four of them hold him under at the bend; it takes a long time; then back to Loin, made to look
  'barnaby.river': (p) => {
    p.cam(0, BEND.x, BEND.y - 30, 2)
    p.set(0, 'barnaby', { pose: 'swim', sink: 10, dir: 'down', thrash: 1 })
    for (const [id, dx, dy] of [['r8', -28, -6], ['r3', 28, -4], ['r5', -22, 14], ['r9', 22, 14]] as const) {
      p.set(0, id, { pose: 'swim', sink: 5, x: BEND.x + dx, y: BEND.y + dy, rot: 0 })
    }
    p.set(0, 'r8', { dir: 'right' })
    p.set(0, 'r3', { dir: 'left' })
    p.set(0, 'r5', { dir: 'up' })
    p.set(0, 'r9', { dir: 'up' })
    p.add(0.1, 0, (s) => s.splash(BEND.x, BEND.y, 40, 70))
    p.tween(0.4, 0.6, 'barnaby', 'sink', 30)
    p.tween(2, 0.3, 'barnaby', 'sink', 12)
    p.add(2.1, 0, (s) => s.splash(BEND.x, BEND.y, 30, 71))
    p.shake(2.1, 2, 0.3)
    p.tween(2.8, 0.5, 'barnaby', 'sink', 32)
    p.tween(4.2, 0.2, 'barnaby', 'sink', 22)
    p.add(4.3, 0, (s) => s.splash(BEND.x, BEND.y, 16, 72))
    p.tween(4.7, 0.5, 'barnaby', 'sink', 34)
    for (let i = 0; i < 9; i++) p.add(0.6 + i * 0.6, 0, (s) => s.splash(BEND.x + ((i * 7) % 15) - 7, BEND.y, 14 - i, 73 + i))
    p.tween(1, 6, 'barnaby', 'thrash', 0, (k) => k)
    p.add(1, 6.5, (s, k) => { s.bubbles = k < 1 ? 1 - k * 0.8 : 0 })
    // back up through the door to the post: the fist in his neck makes sure he does
    p.cam(6.8, POST.x, POST.y + 40, 1.3)
    p.tween(8, 0.15, 'loin', 'bob', -2)
    p.shake(8, 1.5, 0.2)
    p.tween(8.3, 0.4, 'loin', 'bob', 0)
    p.tween(8, 0.3, 'loin', 'fight', 0.7)
    p.tween(9, 0.6, 'loin', 'fight', 0)
  },
  // the current takes him round the bend
  'river.after': (p) => {
    p.cam(0, BEND.x - 30, BEND.y, 1.6)
    p.set(0.8, 'barnaby', { pose: 'swim', sink: 26, thrash: 0, rot: Math.PI / 2 })
    p.walk(1, 'barnaby', [{ x: 300, y: 520 }, { x: 262, y: 540 }, { x: 230, y: 560 }], 14)
    p.tween(4.6, 1.4, 'barnaby', 'alpha', 0)
    for (const [id, x, y] of [['r8', 288, 470], ['r3', 352, 466], ['r5', 300, 452], ['r9', 340, 448]] as const) {
      p.set(1.4, id, { pose: 'stand', sink: 0 })
      p.walk(1.4, id, [{ x, y }], 22)
    }
    p.set(6, 'barnaby', { pose: 'gone' })
  },
  // in the grey light: the iron from the fire, white at the tip, into his shoulder
  'iron': (p) => {
    p.cam(0, POST.x + 60, POST.y, 1.6)
    p.set(0, 'leader', { x: 306, y: 286, pose: 'stand', hold: null })
    const at = p.walk(0.3, 'leader', [{ x: 300, y: 250 }, { x: 304, y: 178 }, { x: TUB.x - 22, y: TUB.y + 36 }], 40)
    p.set(at, 'leader', { dir: 'up' })
    p.add(at + 0.4, 0, (s) => { s.ironInFire = false })
    p.set(at + 0.4, 'leader', { hold: 'iron.hot' })
    p.stage(at + 0.4, 0.1, 'ironHeat', 1)
    const there = p.walk(at + 0.7, 'leader', [{ x: 344, y: 156 }, { x: POST.x + 22, y: POST.y + 2 }], 34)
    p.cam(at + 0.7, POST.x, POST.y - 10, 2)
    p.set(there, 'leader', { dir: 'left', swing: 1.2 })
    // into his shoulder, and held there while he screams himself hoarse
    p.tween(there + 0.3, 0.2, 'leader', 'swing', 1.5)
    const t = there + 0.5
    p.mark(t, 'loin', 'brand')
    p.flash(t, FIRE.orange, 0.35)
    p.shake(t, 4, 2.4)
    p.tween(t, 0.2, 'loin', 'fight', 1)
    p.add(t, 2.6, (s, k) => { s.burning = k < 1 ? 1 : 0 })
    p.tween(t + 2.6, 0.8, 'loin', 'fight', 0.1)
    p.stage(t, 3, 'ironHeat', 0.3)
  },
  // the iron off him, the smoke off the mark, and Loin hanging in the rope
  'branded': (p) => {
    p.tween(0, 0.3, 'leader', 'swing', 0.6)
    p.walk(0.3, 'leader', [{ x: POST.x + 34, y: POST.y + 10 }], 20)
    p.add(0.6, 0, (s) => { s.ironOnFloor = { x: POST.x + 46, y: POST.y + 20 } })
    p.set(0.6, 'leader', { hold: null, dir: 'left' })
    p.add(0.4, 4, (s, k) => { s.smoking = k < 1 ? 1 - k * 0.6 : 0.4 })
    p.tween(0.5, 1, 'loin', 'bob', 3)
    p.cam(0.2, POST.x, POST.y - 8, 2)
  },
  // he crouches in front of the post and wipes Loin's face with his handkerchief
  'handkerchief': (p) => {
    p.walk(0, 'leader', [{ x: POST.x + 4, y: POST.y + 22 }], 24)
    p.set(1, 'leader', { dir: 'up', pose: 'crouch', hold: 'cloth' })
    for (let i = 0; i < 3; i++) {
      p.tween(1.3 + i * 0.5, 0.25, 'leader', 'swing', -0.5)
      p.tween(1.55 + i * 0.5, 0.25, 'leader', 'swing', 0.4)
    }
    p.tween(1.3, 1.2, 'loin', 'bob', 1)
    p.add(1.6, 0, (s) => { const f = s.fig('loin'); f.marks = f.marks.filter((m) => m !== 'mouth').concat('wiped') })
    p.cam(0, POST.x, POST.y, 2)
  },
  // gloves on, and out, all of them, onto their bikes and away down the lane in no hurry, the sun coming up
  'riders.go': (p) => {
    p.stage(0, 1.6, 'gloves', 0)
    p.set(0, 'leader', { pose: 'stand', hold: 'glove', swing: 0 })
    p.set(1.6, 'leader', { hold: null })
    p.stage(1.2, 0.4, 'held', 0)
    p.tween(1.4, 0.6, 'loin', 'bob', 4)
    p.stage(0.5, 12, 'sun', 1)
    // out of the door one by one, to their bikes, and away
    const order = ['leader', ...RIDERS_OUT] as const
    // each to his own bike (the lamp rider's back by the lane where he left it)
    const bikeOf = (id: string, i: number): number => (id === 'r11' ? 0 : id === 'leader' ? 1 : i + 1)
    let last = 0
    order.forEach((id, i) => {
      const start = 1.8 + i * 0.35
      const k = bikeOf(id, i) % PARKED.length
      const bike = PARKED[k]!
      const inside = p.where(id).y < 270
      p.set(start - 0.01, id, { pose: 'stand', sink: 0, rot: 0, hold: null })
      const out = p.walk(start, id, [...(inside ? [{ x: 288 + ((i % 3) - 1) * 8, y: 254 }, { x: 288, y: 300 }] : []), { x: bike[0], y: bike[1] + 2 }], 56)
      p.add(out, 0, (s) => { s.parked[k] = false })
      p.set(out, id, { pose: 'ride', dir: bike[2] })
      last = Math.max(last, p.walk(Math.max(out + 0.3, 3 + i * 0.5), id, [LANE[0]!, ...LANE.slice(1)], 90))
    })
    p.cam(1.8, OUT.x, 260, 1.6)
    p.cam(4, 260, 350, 1.2)
    p.cam(last - 3, 120, 400, 1)
    p.home(last - 1, 1.2)
  },
  // the bike against the barn in the morning sun, the crate on its back
  'crate': (p) => {
    p.cam(0, BIKE.x, BIKE.y - 30, 1.4)
  },
}

/** The acts, in the story's order: `set(at)` does every one up to and including `at`. */
export const ACT_ORDER: readonly string[] = [
  'barn.in', 'loin.punched', 'loin.tied', 'loin.held', 'stool', 'nod', 'tusker.in', 'tusker.block', 'loin.looks', 'tusker.cut',
  'tusker.hook', 'hours', 'loin.begs', 'leader.listens', 'marjoram.in', 'marjoram.looks', 'crate.door', 'leader.asks',
  'marjoram.spits', 'marjoram.tub', 'marjoram.hook', 'rider.after', 'lamp.back', 'untidy', 'barnaby.yard', 'barnaby.free',
  'barnaby.river', 'river.after', 'iron', 'branded', 'handkerchief', 'riders.go', 'crate',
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
  ironOnFloor: P | null = null
  stool: P | null = { x: 432, y: 196 }
  parked = PARKED.map(() => true)
  ropeCut = false
  laugh = 0
  roar = 0
  burning = 0
  smoking = 0
  bubbles = 0
  steamBoost = 0
  spit: P | null = null
  pools: Pool[] = []
  private drops: Drop[] = []
  private puffs: Puff[] = []
  private drips: { id: string; until: number; next: number }[] = []
  private time = 0
  /** The floor's stains, the size of the stage: blood thrown, run and dragged, which stays. */
  readonly stains: G
  private readonly floor: HTMLCanvasElement
  private readonly stainCanvas: HTMLCanvasElement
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
    const art = map ? drawMap(map) : canvas(576, 552)[0]
    this.mapW = art.width
    this.mapH = art.height
    const [floor, fg] = canvas(this.mapW, this.mapH)
    fg.drawImage(art, 0, 0)
    dressFloor(fg)
    this.floor = floor
    const [sc, sg] = canvas(this.mapW, this.mapH)
    this.stainCanvas = sc
    this.stains = sg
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
    this.plan = p.ops.sort((a, b) => a.at - b.at)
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
    this.laugh = 0; this.roar = 0; this.burning = 0; this.spit = null; this.steamBoost = 0; this.bubbles = 0
    for (const pl of this.pools) pl.k = 1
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
    // the camera eases toward where the act wants it
    const k = 1 - Math.exp(-dt * this.camRate)
    this.cam = { x: this.cam.x + (this.camTo.x - this.cam.x) * k, y: this.cam.y + (this.camTo.y - this.cam.y) * k }
    this.shakeFor = Math.max(0, this.shakeFor - dt)
    if (!this.shakeFor) this.shakeAmp = 0
    if (this.flash) { this.flash.a -= dt * 1.6; if (this.flash.a <= 0) this.flash = null }
    for (const pl of this.pools) pl.k = Math.min(1, pl.k + dt / Math.max(0.1, pl.grow))
    this.stepDrops(dt)
    this.stepPuffs(dt)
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
      if (this.smoking && Math.random() < this.smoking * dt * 12) this.puffs.push({ x: POST.x + 9, y: POST.y - 28, t: 0, life: 1.8, vx: (Math.random() - 0.5) * 3, vy: -16, r: 2, col: '#8a8480' })
      if (this.burning && Math.random() < dt * 30) this.puffs.push({ x: POST.x + 9, y: POST.y - 28, t: 0, life: 1.4, vx: (Math.random() - 0.5) * 6, vy: -22, r: 2, col: '#a09890' })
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
    // the box's top over the floor: the camera frames what's left over it, easing as the box comes and goes
    this.view += ((boxUp ? H - 86 : H) - this.view) * (this.instant ? 1 : 0.08)
    const view = this.view
    let cx = Math.round(Math.max(0, Math.min(this.mapW - W, this.cam.x - W / 2)))
    let cy = Math.round(Math.max(0, Math.min(this.mapH - view, this.cam.y - view / 2)))
    if (this.shakeAmp && !RM) {
      cx += Math.round((Math.random() - 0.5) * 2 * this.shakeAmp)
      cy += Math.round((Math.random() - 0.5) * 2 * this.shakeAmp)
    }
    g.save()
    g.fillStyle = '#05070c'
    g.fillRect(0, 0, W, H)
    g.translate(-cx, -cy)
    g.drawImage(this.floor, 0, 0)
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
    items.push({ y: BLOCK.y + 4, draw: () => drawBlock(g) })
    items.push({ y: TUB.y - 12, draw: () => drawTubBack(g) })
    items.push({ y: TUB.y + 16, draw: () => drawTubFront(g, this.ironInFire) })
    items.push({ y: PLOUGH.y + 2, draw: () => drawPlough(g, this.ropeCut) })
    items.push({ y: BIKE.y, draw: () => g.drawImage(this.bikeArt(), Math.round(BIKE.x - 27), Math.round(BIKE.y - 30)) })
    for (const [i, [x, y, d]] of PARKED.entries()) if (this.parked[i]) items.push({ y, draw: () => this.drawParked(g, x, y, d) })
    if (this.stool) { const st = this.stool; items.push({ y: st.y - 1, draw: () => drawStool(g, st.x, st.y) }) }
    for (const x of Object.values(HOOK)) if (!this.figs.some((f) => f.pose === 'hang' && f.x === x && f.lift > 0.5)) items.push({ y: HOOK_Y - 40, draw: () => drawHook(g, x, HOOK_Y - 66) })
    for (const f of this.figs) if (f.pose !== 'gone') items.push({ y: f.pose === 'hang' ? HOOK_Y : f.y + (f.pose === 'tub' ? 0 : 0.1), draw: () => this.drawFig(g, f) })
    items.sort((a, b) => a.y - b.y)
    for (const it of items) it.draw()
    // the rope round Loin and the post, and the fist in the back of his neck
    this.drawRope(g)
    for (const d of this.drops) {
      rect(g, d.x, d.y - d.z, d.size, d.size, d.col)
      if (d.z > 4) rect(g, d.x, d.y, 1, 1, 'rgba(10,4,6,.35)')
    }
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
    g.restore()
    if (this.flash && !RM) {
      g.globalAlpha = Math.max(0, Math.min(1, this.flash.a))
      g.fillStyle = this.flash.col
      g.fillRect(0, 0, W, H)
      g.globalAlpha = 1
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
        : which.startsWith('marjoram') ? hanging(C.marjoram as CastDef, { u: S, opened: which.endsWith('open'), scalded: true, seed: 5 })
          : hanging(TUSKER, { u: S, opened: which.endsWith('open'), seed: 3 })
      this.sprites.set(key, c)
    }
    return c
  }

  private drawFig(g: G, f: Fig): void {
    const kn = this.knock.get(f.id)
    const jit = !RM && f.fight > 0.05 ? Math.round(Math.sin(this.time * 31 + f.x) * 1.4 * f.fight) : 0
    const laugh = !RM && this.laugh && f.id === 'tusker' ? Math.round(Math.sin(this.time * 26)) : 0
    const x = Math.round(f.x + (kn?.x ?? 0) + jit)
    const y = Math.round(f.y + (kn?.y ?? 0) + laugh)
    g.globalAlpha = f.alpha
    if (f.pose === 'hang') { this.drawHung(g, f, x); g.globalAlpha = 1; return }
    const walking = f.moved && f.pose !== 'ride' && f.pose !== 'kneel' && f.pose !== 'lie' && f.pose !== 'swim'
    const struggling = !RM && f.fight > 0.4 && Math.floor(this.time * 8 + f.x) % 2 === 0
    const frame = walking || struggling ? [1, 0, 3, 0][Math.floor(f.walked / 5 + (struggling ? this.time * 8 : 0)) % 4] ?? 0 : Math.floor(this.time * 2 + f.x) % 13 === 0 && f.id !== 'tusker' ? 5 : 0
    const s = this.spriteOf(f, frame)
    const bob = Math.round(f.bob)
    // in the shadow first, on the floor, unless they're under water
    if (f.pose !== 'swim' && f.pose !== 'tub' && f.pose !== 'lie') oval(g, x, y - 1, 9, 2.7, 'rgba(10,6,4,.35)')
    if (f.pose === 'lie' || Math.abs(f.rot) > 0.01) {
      g.save()
      g.translate(x, y - f.z)
      g.rotate(f.rot)
      g.drawImage(s, -Math.round(s.width / 2), -s.height + (f.pose === 'lie' ? 6 : 0))
      g.restore()
      if (f.hit > 0) this.hitFlash(g, s, x, y - f.z, f.rot)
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
      if (show > 0) g.drawImage(s, 0, 0, s.width, Math.min(s.height, show), sx, sy, s.width, Math.min(s.height, show))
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
    if (cut) g.drawImage(s, 0, 0, s.width, s.height - cut, sx, sy, s.width, s.height - cut)
    else g.drawImage(s, sx, sy)
    if (f.hit > 0) this.hitFlash(g, s, x, sy + s.height - cut, 0, cut)
    if (!behind) this.drawHold(g, f, x, y)
    g.globalAlpha = 1
  }

  private hitFlash(g: G, s: HTMLCanvasElement, x: number, bottom: number, rot: number, cut = 0): void {
    if (RM) return
    const key = `white|${s.width}x${s.height}`
    let wc = this.sprites.get(key)
    if (!wc) { [wc] = canvas(s.width, s.height); this.sprites.set(key, wc) }
    const wg = wc.getContext('2d')!
    wg.clearRect(0, 0, s.width, s.height)
    wg.globalCompositeOperation = 'source-over'
    wg.drawImage(s, 0, 0)
    wg.globalCompositeOperation = 'source-in'
    wg.fillStyle = '#ffffff'
    wg.fillRect(0, 0, s.width, s.height)
    g.save()
    g.globalAlpha = 0.6
    g.translate(x, bottom)
    g.rotate(rot)
    g.drawImage(wc, 0, 0, s.width, s.height - cut, -Math.round(s.width / 2), -s.height + cut, s.width, s.height - cut)
    g.restore()
  }

  private drawHung(g: G, f: Fig, x: number): void {
    const c = this.hungArt(f.hung)
    // hauled up by the heels: until it's up, the head end still on the floor and the rest rising off it
    const top0 = HOOK_Y - 6 - (c.height - Math.round(S * 16)) + (f.hung === 'bundle' ? 22 : 0)
    const sway = RM ? 0 : Math.sin(this.time * 0.8 + x) * 0.6
    const drop = Math.round((1 - f.lift) * 38)
    const top = top0 + drop
    drawChain(g, x, HOOK_Y - 112, top + 3)
    const show = Math.max(0, Math.min(c.height, HOOK_Y + 4 - top))
    g.save()
    g.translate(Math.round(x + sway), top)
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
      case 'knife': case 'knife.wet': blade(g, hand.x, hand.y, a, f.hold === 'knife.wet'); break
      case 'share': stick(g, hand.x, hand.y, a, 14, IRON.dark, IRON.mid, 5); if (f.marks.includes('bleed') || f.swing > 1) rect(g, hand.x - 2, hand.y - 12, 3, 4, BLOOD.mid); break
      case 'iron': case 'iron.hot': {
        const ang = f.dir === 'left' || f.dir === 'right' ? (Math.PI / 2) * toward * Math.min(1.1, Math.max(0.4, f.swing)) : a
        stick(g, hand.x, hand.y, ang, 22, '#2a2a30', '#4a4a54', 2)
        break
      }
      case 'stool': drawStool(g, hand.x + toward * 4, hand.y + 10); break
      case 'bundle': g.drawImage(this.hungArt('bundle'), hand.x - 8, hand.y - 18, 16, 26); break
      case 'cloth': rect(g, hand.x - 3 + Math.round(f.swing * 4), hand.y - 18, 6, 5, '#ecebe4'); rect(g, hand.x - 3 + Math.round(f.swing * 4), hand.y - 14, 6, 1, '#b8b4a8'); break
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
    if (this.held > 0.5) {
      // the fist in the bristles at the back of his neck, over his head from behind
      const hy = POST.y - 40 + slump
      oval(g, POST.x + 3, hy, 4, 3, '#2a1c16')
      oval(g, POST.x + 3, hy, 3, 2, '#4a3428')
      rect(g, POST.x + 1, hy - 3, 4, 1, '#7a5a44')
    }
    if (this.burning || loin.marks.includes('brand')) {
      // the mark on his shoulder, raw and black
      const bx = POST.x + 7, by = POST.y - 27 + slump
      rect(g, bx, by, 5, 4, BURN.char)
      rect(g, bx + 1, by + 1, 3, 2, this.burning ? FIRE.white : BURN.raw)
      rect(g, bx - 1, by + 4, 7, 1, BURN.weep)
    }
  }

  /** The lantern, the fire, the hot iron, the bike's lamp, and the light they throw: what's lit and how much. */
  private lamps(): { x: number; y: number; r: number; t: readonly [number, number, number]; p: number }[] {
    const flick = RM ? 1 : 1 + Math.sin(this.time * 9.3) * 0.05 + Math.sin(this.time * 3.1) * 0.04
    const out: { x: number; y: number; r: number; t: readonly [number, number, number]; p: number }[] = [
      { x: POST.x + 22, y: POST.y - 40, r: 190 * flick * (0.85 + this.lantern * 0.15), t: [1.1, 0.86, 0.58], p: 0.75 + this.lantern * 0.25 },
      { x: TUB.x, y: TUB.y + 24, r: 120 * flick, t: [1.1, 0.5, 0.2], p: 0.9 },
      { x: 288, y: 330, r: 260, t: [0.32, 0.38, 0.6], p: 0.5 + this.dawn * 0.3 },
    ]
    const r11 = this.fig('r11')
    if (r11.hold === 'lamp' && r11.pose !== 'gone') out.push({ x: r11.x + (r11.dir === 'left' ? -14 : 14), y: r11.y - 8, r: 70, t: [1.1, 1, 0.8], p: 0.9 })
    const iron = this.ironHeat
    if (this.fig('leader').hold === 'iron.hot' && iron > 0.2) { const l = this.fig('leader'); out.push({ x: l.x + (l.dir === 'left' ? -18 : 18), y: l.y - 18, r: 50, t: [1.2, 0.7, 0.4], p: iron }) }
    if (this.sun > 0) out.push({ x: 560, y: 560, r: 520, t: [0.5, 0.38, 0.22], p: this.sun })
    return out
  }

  /** The light, in bands as the game lights a map: the dark of the night (or the grey of the dawn) and the lamps in it. */
  private light(g: G, cx: number, cy: number): void {
    const amb: [number, number, number] = [
      lerp(lerp(0.2, 0.4, this.dawn), 0.62, this.sun), lerp(lerp(0.22, 0.43, this.dawn), 0.56, this.sun), lerp(lerp(0.36, 0.52, this.dawn), 0.5, this.sun),
    ]
    const n = W * H
    if (!this.lightBuf) this.lightBuf = new Float32Array(n * 3)
    const L = this.lightBuf
    for (let i = 0; i < n; i++) { L[i * 3] = amb[0]; L[i * 3 + 1] = amb[1]; L[i * 3 + 2] = amb[2] }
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
          const t = f * 5, k = Math.floor(t)
          const q = (k + (t - k > bayer(x + cx, y + cy) ? 1 : 0)) / 5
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

  private drawLit(g: G): void {
    const t = RM ? 0 : this.time
    // the lantern on its wire from the roof, over the post
    const lx = POST.x + 22, ly = POST.y - 52
    rect(g, lx, ly - 40, 1, 40, IRON.dark)
    rect(g, lx - 3, ly, 7, 8, '#2a2a30')
    const fl = RM ? 1 : 0.85 + 0.15 * Math.sin(t * 11)
    rect(g, lx - 2, ly + 1, 5, 6, fl > 0.9 ? FIRE.white : FIRE.yellow)
    rect(g, lx - 3, ly + 8, 7, 1, '#2a2a30')
    // the fire under the tub
    for (let k = 0; k < 40; k += 4) {
      const h = 3 + Math.round(3 * (0.5 + 0.5 * Math.sin(t * 9 + k)))
      rect(g, TUB.x - 20 + k, TUB.y + 26 - h, 3, h, k % 8 ? FIRE.orange : FIRE.yellow)
    }
    if (this.ironInFire) { rect(g, TUB.x + 6, TUB.y + 22, 3, 3, this.ironHeat > 0.5 ? FIRE.white : FIRE.orange) }
    const l = this.fig('leader')
    if (l.hold === 'iron.hot' && l.pose !== 'gone') {
      const toward = l.dir === 'left' ? -1 : 1
      const ang = (Math.PI / 2) * toward * Math.min(1.1, Math.max(0.4, l.swing))
      const hx = l.x + (l.dir === 'left' ? -7 : 7), hy = l.y - 14
      const tx = hx + Math.sin(ang) * 22, ty = hy - Math.cos(ang) * 22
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

function drawBlock(g: G): void {
  const { x, y } = BLOCK
  oval(g, x, y + 4, 16, 5, 'rgba(10,6,4,.4)')
  rect(g, x - 14, y - 10, 28, 12, '#5a3a20')
  for (let k = -12; k < 14; k += 5) rect(g, x + k, y - 10, 1, 12, '#3a2414')
  oval(g, x, y - 10, 14, 5, '#a08060')
  oval(g, x, y - 10, 9, 3, '#8a6a48')
  oval(g, x, y - 10, 4, 1.5, '#a08060')
  // the cleaver in it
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

function drawTubFront(g: G, iron: boolean): void {
  const { x, y } = TUB
  // the front of the tub, its staves and hoops, down to the bricks
  for (let i = -26; i <= 26; i++) {
    const r = Math.sqrt(Math.max(0, 1 - (i / 27) ** 2))
    const top = y + Math.round(r * 9)
    rect(g, x + i, top, 1, 16 - Math.round(r * 2), i % 6 === 0 ? '#4a3018' : '#6a4a2a')
  }
  for (const dy of [4, 11]) for (let i = -26; i <= 26; i++) rect(g, x + i, y + Math.round(Math.sqrt(Math.max(0, 1 - (i / 27) ** 2)) * 9) + dy, 1, 2, IRON.dark)
  // the iron in the coals, its handle out of the fire
  if (iron) { line(g, x + 8, y + 24, x + 26, y + 30, '#2a2a30', 2); line(g, x + 8, y + 23, x + 26, y + 29, '#4a4a54', 1) }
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

/** A long knife in a gloved fist, its blade red with `wet`. */
function blade(g: G, x: number, y: number, a: number, wet: boolean): void {
  const tx = x + Math.sin(a) * 15, ty = y - Math.cos(a) * 15
  line(g, x, y, x - Math.sin(a) * 3, y + Math.cos(a) * 3, WOOD.dark, 2)
  line(g, x, y, tx, ty, '#b8bec8', 2)
  line(g, x, y, tx, ty, '#f4f8ff', 1)
  if (wet) { line(g, (x + tx) / 2, (y + ty) / 2, tx, ty, BLOOD.mid, 2); rect(g, tx, ty, 1, 1, BLOOD.bright) }
  oval(g, x, y, 2.5, 2.5, '#2a1c16')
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
      if (dir !== 'up') { rect(p, w * 0.6, h * 0.16, 2, h * 0.14, BLOOD.mid); rect(p, w * 0.44, h * 0.42, w * 0.12, 2, BLOOD.mid) }
      dith(p, w * 0.25, h * 0.55, w * 0.5, h * 0.22, BLOOD.mid, 0.35)
      splat(p, w * 0.5, h * 0.3, w * 0.35, 14, 7)
      return
    case 'beaten':
      dith(p, w * 0.2, h * 0.1, w * 0.6, h * 0.3, BLOOD.dark, 0.3)
      rect(p, w * 0.36, h * 0.2, w * 0.3, 2, BLOOD.bright)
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
