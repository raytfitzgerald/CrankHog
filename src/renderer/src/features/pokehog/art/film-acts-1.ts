// The night's film, first part: Loin brought into the barn and tied to the post, and his father killed at the block,
// hung and opened. Each act is its shots (where the camera is) and what its people do, second by second, over what the
// night has left on the set (film-frame.ts). Explicit by design (the chapter's 18+ warning says so), never a face
// close-up: the camera stays wide enough for whole bodies, and the cuts go on the action.

import { B } from './film-sets'
import { BLOOD, FLESH, kf, lerp, type Pose, RM, standLimbs, walkLimbs, wobble } from './film-kit'
import { type Act, type F, GRIP, holder, HOLDER, LOIN, onHook, placePic, postHolder, ropeOff, seated, sitting, stoolAt } from './film-frame'
import {
  blow, bodyPic, byHeels, DEF, haulers, hauled, loopT, pumps, S, smear, struggleArms, struggleLegs, swingArm, walker, win, POST_FRONT, POST_LEADER, POST_WIDE,
} from './film-moves'

const T = DEF.tusker!
/** Tusker dead: the throat open, the blood all down him. */
const DEAD_T = ['brow', 'mouth', 'throat', 'gore'] as const

/** Loin before he's tied: held, dragged, hit, as the act has him (he's the post's once he's tied). */
function loinFree(f: F, o: Partial<Pose>): void {
  f.fig('loin', 'loin', { x: 372, y: 2, view: 'side', face: 1, ...o }, o.y ?? 2)
}

/** Tusker kneeling at the block, facing Loin down the barn, his head held up by the bristles. */
export const TK = { x: 532, y: 6 } as const
function tuskerKneels(f: F, o: Partial<Pose> = {}): void {
  f.fig('tusker', T, {
    x: TK.x, y: TK.y, view: 'side', face: -1, kneel: true, sink: 2.8, lean: 0.3, head: -0.45,
    legs: [{ a: 0, b: 0 }, { a: 0.05, b: 0 }], arms: [{ a: -0.7, b: -0.4 }, { a: -0.8, b: -0.4 }], marks: ['brow', 'mouth'], ...o,
  }, o.y ?? TK.y)
}

/** The riders at the block: one behind with a fist in Tusker's bristles, the knife man in front of him, one by with a
 * club. A body's width apart, every one of them: only hands meet him. */
function blockRiders(f: F, o: { pull?: number; knife?: Partial<Pose>; club?: Partial<Pose> } = {}): void {
  const st = standLimbs(f.T + 2, RM)
  const pull = o.pull ?? 0
  const sway = RM ? 0 : Math.sin(f.T * 1.3) * 1.5
  f.fig('r5', 'rider', { x: TK.x + 74, y: -6, view: 'side', face: -1, lean: 0.04 + pull * 0.06, legs: [{ a: 0.3, b: 0 }, { a: -0.25, b: 0 }], arms: st.arms, reach: [{ x: TK.x + 18 + pull * 4 + sway, y: -50 + pull * 4 }, null] }, -6)
  f.fig('r8', 'rider', { x: TK.x + 130, y: 4, view: 'side', face: -1, legs: st.legs, arms: [{ a: 0.4, b: 0.5 }, { a: 0.1, b: 0.3 }], hold: ['club', null], grip: -0.4, ...o.club }, 4)
  f.fig('r7', 'rider', { x: TK.x - 68, y: -10, view: 'side', face: 1, legs: st.legs, arms: [{ a: 0.4, b: 0.6 }, { a: 0.1, b: 0.3 }], hold: ['knife', null], ...o.knife }, -10)
}

/** tusker.in: where they hold him while he fights them (in front of the tub, under the lantern by the rack, where the
 * arm breaking reads), and when the club comes down. */
const TX_IN = 806
const CLUB = 7.0
const GRIP_W = 1.6
/** The camera's framings, named. */
const LOIN_MED = (d: number, z = 1.2, x0 = 356, x1 = x0) => S('barn', d, x0, z, x1, z, 204)
const TWO = (d: number, x0 = 440, x1 = x0) => S('barn', d, x0, 0.95, x1, 0.95, 200)

export const ACTS_1: Record<string, Act> = {
  'barn.in': {
    // the knives come down off the rack; then two of them bring him in through the door and down the barn to the post,
    // one in front pulling him by the arms, one behind with both hands in his back, his heels going
    shots: [S('barn', 4.4, 900, 0.85, 880, 0.85, 200), S('barn', 6.2, 840, 1.0, 470, 1.0, 202), S('barn', 3.4, 400, 1.12, 386, 1.15, 204)],
    owns: ['r10', 'extras'],
    cue: 1.6,
    world: (f) => {
      const t = f.t, lw = loopT(f)
      const reach = win(t, 0.3, 0.8) - win(t, 0.95, 1.3)
      // the knife man takes two down off the rack and goes out to the yard with them, for the others (film round 5:
      // the knives in his hands only once they're down at his sides, never across his mask on the way)
      const armed = t > 1.3
      if (t < 2.8) walker(f, 'r10', 'rider', [[0, B.rack + 26, -6], [1.4, B.rack + 26, -6], [2.6, 1090, -6]], {
        reach: reach > 0.05 ? [{ x: B.rack + 26 - 18 * reach, y: -48 - 34 * reach }, null] : [null, null], hold: [armed ? 'knife' : null, armed ? 'knife' : null], grip: armed ? 2.6 : 0,
      }, -1)
      const L0 = 2.8, L1 = 11.2
      const lx = kf(t, [[L0, 1000], [L1, 372]], (k) => k)
      const moving = t > L0 && t < L1
      const ly = 2
      if (t >= L0 - 0.2) loinFree(f, {
        x: lx, y: ly, lean: moving ? -0.2 + wobble(lw, 1, 2) * 0.1 : -0.05 + wobble(lw, 1, 1.6) * 0.06, head: moving ? -0.1 + wobble(lw, 4, 2.4) * 0.2 : wobble(lw, 4, 1.4) * 0.16,
        legs: moving ? [{ a: 0.55 + wobble(lw, 2, 2) * 0.25, b: 0.1 }, { a: 0.25 + wobble(lw, 3, 2.2) * 0.3, b: 0.25 }] : struggleLegs(lw, 2, 0.5),
        reach: t < L1 + 0.8 ? [{ x: lx - 22, y: -44 }, { x: lx - 24, y: -42 }] : [{ x: lx - 22, y: -38 }, { x: lx - 24, y: -38 }], mouth: 'open', eyes: 'wide',
      })
      if (t >= L0) {
        // the one in front, walking backwards, both hands on his arms, then round behind him to hold them there
        const round = win(t, L1, L1 + 1.4)
        if (round <= 0) walker(f, 'r1', 'rider', [[L0, 948, 8], [L1, 320, 8]], { face: -1, lean: 0.3, reach: [{ x: lx - 24, y: -44 }, { x: lx - 22, y: -46 }] }, -1, 0.55)
        else f.fig('r1', 'rider', { x: 320 - 12 * round, y: 8, view: 'side', face: round > 0.4 ? 1 : -1, lean: 0.1, legs: walkLimbs(round * 2, 0.4).legs, reach: [{ x: lx - 22, y: -40 }, { x: lx - 20, y: -38 }] }, 8)
        // the one behind, his hands flat in Loin's chest, shoving him on (in front of the tub as they pass it: film round 4)
        walker(f, 'r2', 'rider', [[L0, 1066, 0], [L0 + 3.9, 760, 0], [L1, 438, -4]], { lean: moving ? 0.15 : 0.05, reach: [{ x: lx + 14, y: -52 }, { x: lx + 12, y: -44 }] }, -1, 0.55)
      }
      if (t > 7) walker(f, 'r9', 'rider', [[7, 1070, -6], [8.6, B.door + 50, -6]], {}, -1)
    },
  },

  'loin.punched': {
    // screaming before anyone's touched him, held from behind; the other steps back, winds the fist up behind his ear
    // (the brass in the glove catching the lantern) and puts it up under his jaw; his head goes back and he sags. Then
    // the one who hit him shakes the hand out and puts it twice into his belly, a step off, the heads a fist apart, wipes
    // the glove down his shirt, and they walk him back toward the post (film round 5: the follow-ups land low, the
    // masks stay clear, never a headbutt)
    shots: [S('barn', 5.2, 380, 1.2, 384, 1.22, 206), S('barn', 3.2, 396, 1.12, 392, 1.12, 204), S('barn', 2.8, 372, 1.15, 364, 1.15, 204)],
    owns: ['r1', 'r2'],
    cue: 0.6,
    contact: [[4.7, 5.5, 'r2', 'loin'], [4.9, 5.4, 'loin', 'r1']],
    // the puncher stepping in and back off him between the blows, facing him
    backs: [[0, 10, 'r2']],
    world: (f) => {
      const t = f.t, lw = loopT(f)
      const HIT = 5.0, GUT = [6.55, 7.45] as const
      const hit = t > HIT
      // the head snapping back off the fist, then sagging, down rather than forward (the one behind has his arms)
      const snap = blow(t, HIT, 0.06, 0.6)
      const sag = win(t, HIT + 0.4, HIT + 1.4)
      // folded by each blow to the belly, and up again
      const gut = Math.max(blow(t, GUT[0], 0.05, 0.55), blow(t, GUT[1], 0.05, 0.7))
      const lx = 372 - 8 * win(t, 8.8, 10.8)
      const walk = t > 8.8 && t < 10.8
      loinFree(f, {
        x: lx,
        lean: hit ? -0.3 * snap + 0.08 * sag + 0.1 * gut + wobble(lw, 7, 1) * 0.03 : -0.08 + wobble(lw, 1, 3) * 0.14,
        head: hit ? -0.6 * snap + 0.32 * sag + 0.2 * gut + (t > 7.9 ? wobble(lw, 8, 0.8) * 0.05 : 0) : wobble(lw, 4, 3.4) * 0.3,
        legs: walk ? [{ a: -0.3 + Math.sin(t * 6) * 0.15, b: 0.3 }, { a: 0.1 - Math.sin(t * 6) * 0.15, b: 0.2 }] : hit ? [{ a: 0.1 + 0.2 * sag + 0.2 * gut, b: 0.3 * sag + 0.3 * gut }, { a: -0.1, b: 0.2 * sag }] : struggleLegs(lw, 1, 0.8),
        reach: [{ x: lx - 22, y: -40 }, { x: lx - 24, y: -42 }], mouth: hit ? (t < HIT + 0.4 || gut > 0.2 ? 'open' : null) : 'scream', eyes: hit ? 'shut' : 'wide', marks: hit ? ['mouth'] : [],
      })
      // the one behind, his arms pinned back, walking him back at the end
      f.fig('r1', 'rider', { x: lx - 72, y: 8, view: 'side', face: 1, lean: 0.1 + (hit ? 0 : wobble(lw, 2, 3) * 0.04), legs: walk ? walkLimbs(t * 1.3, 0.35).legs : [{ a: 0.25, b: 0 }, { a: -0.25, b: 0 }], reach: [{ x: lx - 22, y: -40 }, { x: lx - 24, y: -42 }] }, 8)
      // the other: a step back, the fist wound up behind his ear, the step in, the fist up under the jaw; a step off,
      // the hand shaken out, two into the belly from arm's length, the glove wiped down his shirt
      const back = win(t, 1.0, 2.2), wind = win(t, 3.6, 4.5) * (1 - win(t, 4.75, 4.85))
      const strike = win(t, 4.72, 4.98) * (1 - win(t, HIT + 0.25, HIT + 0.6))
      const shake = hit ? Math.sin(t * 14) * win(t, HIT + 0.6, HIT + 0.9) * (1 - win(t, 5.9, 6.1)) : 0
      const g1 = win(t, GUT[0] - 0.3, GUT[0]) * (1 - win(t, GUT[0] + 0.15, GUT[0] + 0.45))
      const g2 = win(t, GUT[1] - 0.3, GUT[1]) * (1 - win(t, GUT[1] + 0.15, GUT[1] + 0.45))
      const jab = Math.max(g1, g2)
      const wipe = win(t, 8.0, 8.2) * (1 - win(t, 8.7, 8.9))
      walker(f, 'r2', 'rider', [[0, 430], [1.0, 430], [2.2, 466], [3.6, 466], [4.55, 450], [HIT + 0.6, 450], [5.9, 470], [6.3, 470], [6.5, 457], [6.9, 466], [7.25, 466], [7.42, 457], [7.85, 466], [8.9, 466], [9.6, 486]].map(([a, x]) => [a!, x!, -4] as const), {
        face: -1, lean: 0.02 + strike * 0.06 - wind * 0.2 + jab * 0.05,
        // (film round 4: the fist drawn right back past his ear where it shows, and the mask kept a fist clear of him)
        arms: [{ a: -2.3 * wind + 0.3 * (1 - wind) + shake * 0.3, b: 1.6 * wind + 0.3 + Math.abs(shake) * 0.4 }, { a: -0.2 + back * 0.4 * (1 - wind), b: 0.3 + back * 0.6 * (1 - wind) }],
        reach: strike > 0.05 ? [{ x: lx + 40 - strike * 22, y: -30 - strike * 8 }, null]
          : wind > 0.2 ? [{ x: 462 + wind * 14, y: -58 - wind * 12 }, null]
          : jab > 0.05 ? [{ x: lx + 44 - jab * 22, y: -22 }, null]
          : wipe > 0.05 ? [{ x: lx + 22, y: -30 + wipe * 8 }, null] : [null, null],
      }, -1)
      // the brass in the glove, catching the lantern as the fist goes back and comes round
      if (wind > 0.2 || strike > 0.05) {
        const gx = strike > 0.05 ? lx + 40 - strike * 22 : 462 + wind * 14, gy = strike > 0.05 ? -30 - strike * 8 : -58 - wind * 12
        f.draw(40, () => { f.v.rect(gx - 2, gy - 3, 4, 2, '#e8c070'); f.v.rect(gx - 1, gy - 3, 2, 1, '#fff0c0') })
      }
    },
    sprays: [
      { set: 'barn', t0: 5.02, x: 390, y: -44, a: -Math.PI / 2 - 0.4, spread: 0.7, v: 130, n: 22, seed: 11, floor: 4 },
      { set: 'barn', t0: 6.57, x: 384, y: -46, a: 0.4, spread: 0.6, v: 60, n: 8, seed: 12, floor: 4 },
      { set: 'barn', t0: 7.47, x: 384, y: -44, a: 0.2, spread: 0.6, v: 80, n: 12, seed: 15, floor: 4 },
    ],
    shakes: [[5.0, 3, 0.3], [6.55, 2, 0.2], [7.45, 2, 0.2]],
  },

  'loin.tied': {
    // shoved back against the post; the rope round him and it, twice, his arms behind; then a club into his side, twice
    shots: [S('barn', 5.4, 352, 1.15, 344, 1.15, 204), S('barn', 3.8, 366, 1.28, 366, 1.28, 208), S('barn', 2.6, 350, 1.15, 350, 1.15, 204)],
    owns: ['r2', 'r1'],
    cue: 1.0,
    contact: [[6.1, 6.8, 'r2', 'loin'], [7.2, 7.9, 'r2', 'loin']],
    world: (f) => {
      const t = f.t, lw = loopT(f)
      // (film round 3: the same two as in the punch, each on his own side) the one behind the post with the rope, passing it round and round him
      const wrap = win(t, 1.0, 4.6)
      const ph = Math.sin(wrap * Math.PI * 4)
      const off = win(t, 9.0, 11.4)
      if (t < 9.2) f.fig('r1', 'rider', {
        x: B.post - 52 - off * 40, y: -10, view: 'side', face: 1, lean: 0.18 * (1 - win(t, 4.6, 5.2)), legs: standLimbs(f.T, RM).legs,
        reach: wrap > 0 && wrap < 1 ? [{ x: B.post + 4 + ph * 18, y: -40 + (wrap > 0.5 ? 10 : 0) }, { x: B.post - 10, y: -36 }] : [{ x: B.post - 12, y: -34 }, null], hold: [null, 'rope'],
      }, -10)
      else walker(f, 'r1', 'rider', [[9.2, B.post - 52, -10], [11.6, B.post - 150, -10]], {}, -1)
      f.draw(LOIN.y + 0.5, () => {
        for (const [i, ry] of [-40, -30].entries()) {
          const k = win(t, 1.4 + i * 1.6, 2.8 + i * 1.6)
          if (k <= 0) continue
          f.v.rect(B.post - 10, ry, 34 * k, 3, '#c8b07a')
          f.v.rect(B.post - 10, ry + 2, 34 * k, 1, '#8a7040')
        }
      })
      // the one in front: holds him to it by the shoulder, then steps off with a club and puts it into his side, twice
      const sw = Math.max(blow(t, 6.5, 0.45, 0.5), blow(t, 7.6, 0.45, 0.6))
      walker(f, 'r2', 'rider', [[0, 466, 6], [0.8, 424, 6], [4.8, 424, 6], [5.6, 426, 6], [8.6, 426, 6], [10.2, 450, 6]], {
        face: -1, lean: t < 4.8 ? 0.2 : 0.05 + sw * 0.22,
        arms: t < 4.8 ? [{ a: 0.6, b: 0.3 }, { a: 0.2, b: 0.4 }] : [sw > 0.5 ? { a: 0.4 + (1 - sw) * 1.6, b: 0.2 } : { a: 2.2 - sw * 1.2, b: 0.5 }, { a: -0.2, b: 0.4 }],
        grip: -0.4, hold: [t > 5 ? 'club' : null, null],
        reach: t < 4.8 ? [{ x: LOIN.x + 18, y: -48 }, null] : sw > 0.85 ? [{ x: LOIN.x + 20, y: -34 }, null] : [null, null],
      }, -1)
      if (t < 0.9) loinFree(f, { x: 364 - (364 - LOIN.x) * win(t, 0, 0.8), lean: 0.1, head: 0.2, arms: [{ a: -0.5, b: 0.2 }, { a: -0.6, b: 0.2 }], marks: ['mouth'], eyes: 'shut' })
      void lw
    },
    loin: (f) => {
      const t = f.t, lw = loopT(f)
      if (t < 0.9) return null
      const h = Math.max(blow(t, 6.5, 0.05, 0.9), blow(t, 7.6, 0.05, 1.2))
      const pulls = t < 6 ? 0.8 : 0.25
      return { lean: 0.1 + h * 0.3 + wobble(lw, 3, 2.4) * 0.06 * pulls, head: 0.3 + h * 0.2 + wobble(lw, 5, 2) * 0.12 * pulls, mouth: h > 0.15 || t > 8.4 ? 'open' : null, eyes: h > 0.15 ? 'shut' : null, legs: [{ a: 0.2 + h * 0.3 + wobble(lw, 6, 2) * 0.1 * pulls, b: 0.4 * h }, { a: -0.1, b: 0.3 * h }] }
    },
    sprays: [
      { set: 'barn', t0: 6.52, x: LOIN.x + 16, y: -36, a: -0.3, spread: 0.8, v: 70, n: 10, seed: 13, floor: 6 },
      { set: 'barn', t0: 7.62, x: LOIN.x + 16, y: -34, a: -0.1, spread: 0.8, v: 90, n: 14, seed: 14, floor: 6 },
    ],
    shakes: [[6.5, 4, 0.25], [7.6, 5, 0.3]],
  },

  'loin.held': {
    // the one who comes up behind him and the post, gets a fist in the bristles at the back of his head and hauls it
    // up; every time it drops he hauls it up again, and tells him he's going to watch
    shots: [LOIN_MED(4.0, 1.15, 330, 350), POST_FRONT(3.4, 1.0, 1.06), LOIN_MED(3.8, 1.2, 350, 340)],
    owns: ['holder'],
    cue: 1.0,
    world: (f) => {
      const t = f.t
      const yank = Math.max(blow(t, 1.15, 0.12, 0.9), blow(t, 5.2, 0.12, 0.8), blow(t, 9.0, 0.12, 0.8))
      if (f.set === 'barn') {
        if (t < 1.0) walker(f, 'holder', 'rider', [[0, 200, -14], [1.0, HOLDER.x, HOLDER.y]], { reach: t > 0.8 ? [GRIP, null] : [null, null] }, 1)
        else {
          // his other hand out past Loin, at the door: that's where he's to look
          const point = win(t, 2.4, 3.0) - win(t, 7.4, 8.0)
          holder(f, yank, 0, point > 0 ? { x: HOLDER.x + 30 + point * 16, y: -70 - point * 10 } : null)
        }
      } else postHolder(f, -yank * 0.4)
    },
    loin: (f) => {
      const t = f.t, lw = loopT(f)
      const yank = Math.max(blow(t, 1.15, 0.12, 0.9), blow(t, 5.2, 0.12, 0.8), blow(t, 9.0, 0.12, 0.8))
      const up = win(t, 1.1, 1.4)
      const droop = t > 1.4 ? 0.1 * Math.max(win(t, 3.4, 5.0) * (1 - win(t, 5.1, 5.3)), win(t, 7.2, 8.8) * (1 - win(t, 8.9, 9.1))) : 0
      return { head: 0.4 - up * 0.52 + droop - yank * 0.08, lean: 0.25 - up * 0.29 + wobble(lw, 2, 1.2) * 0.03, eyes: t < 1.1 ? 'shut' : 'wide', mouth: t > 1.15 && t < 1.8 ? 'open' : null }
    },
  },

  'stool': {
    // the leader comes down the barn with a stool, puts it down in front of him, sits, leans in and asks, his hand
    // turning over as he does; Loin shakes his head and shakes it, and the holder hauls it up again; the leader sits
    // back, opens his hands, and looks round over his shoulder for someone (film round 3: the line on him sitting
    // down, and every line after it over something happening)
    shots: [
      S('barn', 3.0, 660, 1.0, 580, 1.0, 202), S('barn', 4.6, 396, 1.12, 400, 1.15, 206), POST_LEADER(3.4),
      S('barn', 3.4, 386, 1.15, 380, 1.2, 206), S('barn', 3.4, 420, 1.0, 428, 1.0, 202),
    ],
    owns: ['leader', 'stool', 'holder'],
    cue: 4.6,
    world: (f) => {
      const t = f.t
      const down = win(t, 4.2, 4.8), sit = win(t, 4.8, 5.6)
      const lean = (win(t, 6.0, 6.8) - win(t, 15.4, 16.0)) * 0.1
      // asking: the hand turned over, palm up, and back; then, after "That's a shame", both opened
      const hand = RM ? 0.5 : Math.max(0, Math.sin((t - 6.4) * 2.2)) * win(t, 6.4, 7) * (1 - win(t, 10.6, 11.2))
      const open = win(t, 16.0, 16.4) * (1 - win(t, 17.0, 17.4))
      const look = win(t, 16.9, 17.4)
      const yank = blow(t, 12.8, 0.12, 0.8)
      if (f.set === 'post') {
        postHolder(f, -yank * 0.4)
        f.fig('leader', 'leader', { x: 66, y: 60, view: 'back', face: 1, sink: 2, scale: 1.2, head: lean * 1.2, lean: lean * 0.8, arms: [{ a: 0.6 + hand * 0.7, b: 0.8 - hand * 0.4 }, { a: 0.6, b: 0.8 }] }, 60)
        return
      }
      holder(f, yank)
      if (t < 4.8) {
        walker(f, 'leader', 'leader', [[0, 820, 6], [4.2, B.stool + 6, 6]], { hold: [t < 4.5 ? 'stool' : null, null], grip: Math.PI, lean: down * 0.15 }, -1, 0.45, 34)
      } else {
        f.fig('leader', 'leader', {
          x: B.stool, y: 6, view: 'side', face: -1, ...sitting(sit), lean: 0.02 + lean - open * 0.06, head: 0.04 + lean * 0.4 - look * 0.15,
          arms: [{ a: 0.9 + hand * 0.8 + open * 0.5, b: 0.5 - hand * 0.4 - open * 0.3 }, { a: 0.8 + open * 0.7, b: 0.6 - open * 0.3 }],
        }, 6)
      }
      if (t > 4.5) f.draw(6.2, () => stoolAt(f.v, B.stool, 6))
    },
    loin: (f) => {
      const t = f.t, lw = loopT(f)
      // "I don't know" three times: the head going side to side, dropping, hauled up again
      const no = RM ? 0 : Math.sin(t * 8) * win(t, 11.6, 12.0) * (1 - win(t, 15.4, 15.8))
      const drop = win(t, 12.2, 12.7) * (1 - win(t, 12.8, 13.0))
      return { head: -0.1 + no * 0.08 + drop * 0.3 + wobble(lw, 3, 1) * 0.04, lean: -0.02 + Math.abs(no) * 0.04, mouth: t > 11.6 && t < 15.8 && Math.sin(t * 9) > 0 ? 'open' : null, eyes: 'wide' }
    },
  },

  'nod': {
    shots: [POST_WIDE(1.8), S('barn', 2.4, 900, 1.0, 880, 1.0, 202)],
    owns: ['leader', 'extras'],
    cue: 1.0,
    world: (f) => {
      const t = f.t
      const nod = blow(t, 0.9, 0.2, 0.3)
      if (f.set === 'post') f.fig('leader', 'leader', { x: 66, y: 60, view: 'back', face: 1, sink: 2, scale: 1.2, head: nod * 0.35, arms: [{ a: 0.6, b: 0.8 }, { a: 0.6, b: 0.8 }] }, 60)
      else {
        f.fig('leader', 'leader', seated(B.stool, -1, f.T), 6)
        // the one at the door goes out into the yard for him
        if (t < 4.2) walker(f, 'r9', 'rider', [[1.8, B.door + 50, -6], [3.6, 1090, -6]], {}, 1)
      }
    },
  },

  'tusker.in': {
    // four of them bring him in: one ahead with him by the arm, one behind, two more with clubs. He gets an arm loose,
    // butts the one ahead in the face, takes the arm of the one behind and breaks it over his knee, and laughs; a club
    // across the back of the head, and they take him on down the barn
    shots: [S('barn', 3.6, 920, 1.05, 850, 1.05, 204), S('barn', 3.2, 830, 1.2, 836, 1.2, 208), S('barn', 6.2, 800, 1.1, 640, 1.1, 204)],
    owns: ['extras'],
    cue: 1.5,
    contact: [[3.2, 3.7, 'tusker', 'r5'], [4.3, 4.6, 'tusker', 'r6'], [6.8, 7.3, 'tusker', 'r8']],
    world: (f) => {
      const t = f.t, lw = loopT(f)
      const tx = kf(t, [[0, 1000], [3.0, TX_IN], [7.3, TX_IN], [12.6, 620]], (k) => k)
      const ty = 6
      const butt = blow(t, 3.4, 0.25, 0.4)
      const snap = win(t, 4.0, 4.42)
      const laugh = t > 5.0 && t < 6.9
      const dazed = t > CLUB
      const fight = t < 3.2 ? 1 : t < CLUB ? 0.6 : 0.25
      f.fig('tusker', T, {
        x: tx, y: ty, view: 'side', face: -1, lean: dazed ? 0.4 + wobble(lw, 1, 1) * 0.05 : -0.2 + butt * 0.6 + wobble(lw, 1, 2.4) * 0.1 * fight,
        head: dazed ? 0.35 + wobble(lw, 3, 1.2) * 0.08 : laugh ? -0.4 : butt * 0.3 + wobble(lw, 3, 2.6) * 0.15,
        legs: dazed && tx > 601 ? struggleLegs(lw, 2, 0.4) : struggleLegs(lw, 2, fight),
        arms: t > 3.9 && t < 4.8 ? [{ a: -0.6 - snap * 0.4, b: 0.9 }, { a: -0.4, b: 0.6 }] : struggleArms(lw, 4, fight), mouth: laugh ? 'laugh' : dazed ? 'open' : 'roar',
        marks: t > 3.5 ? ['brow', 'mouth'] : [], eyes: dazed ? 'shut' : null,
      }, ty)
      const st = standLimbs(f.T, RM)
      // r5 ahead with him by the arm: butted, he reels back and comes on again further off, his face in his hand
      const knocked = blow(t, 3.42, 0.16, 1.4)
      const r5x = tx - 58 - knocked * 26 - win(t, 4.4, 6.6) * 30
      f.fig('r5', 'rider', {
        x: r5x, y: ty - 6, view: 'side', face: 1, lean: -0.05 - knocked * 0.4, legs: t > 7.3 ? walkLimbs(t * 1.5).legs : struggleLegs(lw, 5, 0.4),
        reach: knocked > 0.3 ? [{ x: r5x + 14, y: -60 }, null] : [{ x: tx - 16, y: -42 }, { x: tx - 20, y: -40 }], marks: t > 3.5 ? ['bleed'] : [],
      }, ty - 6)
      // r7 out in front with the knives, leading them down the barn to the block
      f.fig('r7', 'rider', { x: tx - 150, y: ty - 12, view: 'side', face: -1, ...(t > 7.3 || t < 3 ? walkLimbs(t * 1.5) : st), hold: ['knife', null] }, ty - 12)
      // r6 behind him with his arm: Tusker takes it and breaks it backwards at the elbow (film round 3: a clear bend
      // the wrong way, the bone out); he reels back off it holding it, goes down on his knees, then over onto his back
      // where he is, and lies there, kicking, while they take Tusker on down the barn without him
      const X6 = TX_IN + 72
      const reel = win(t, 4.45, 5.1), knees = win(t, 5.1, 5.5), over = win(t, 5.6, 6.1)
      const broke = t > 4.42
      const r6x = X6 + reel * 22
      // (film round 4: the break in the lantern's pool by the rack, not the dark of the doorway)
      if (t < 4.42) f.fig('r6', 'rider', { x: tx + 72, y: ty - 4, view: 'side', face: -1, lean: 0.12 + snap * 0.25, ...st, reach: [{ x: tx + 14 - snap * 14, y: -46 + snap * 8 }, null] }, ty - 4)
      else if (over <= 0) f.fig('r6', 'rider', {
        x: r6x, y: ty - 4, view: 'side', face: -1, lean: -0.35 * (1 - knees) + 0.25 * knees, head: -0.3 + knees * 0.4, kneel: knees > 0.5, sink: knees * 3,
        legs: knees > 0 ? [{ a: 0, b: 0 }, { a: 0.05, b: 0 }] : [{ a: -0.3 - reel * 0.2, b: 0.2 }, { a: 0.3, b: 0.1 }],
        // the near arm hanging bent back the wrong way, his other hand on it
        arms: [{ a: 0.7, b: -1.7 }, { a: 0.5, b: 1.2 }], reach: [null, { x: r6x - 6, y: -34 + knees * 8 }], marks: ['arm', 'bleed'],
      }, ty - 4)
      else f.fig('r6', 'rider', {
        x: r6x + over * 6, y: ty - 4 + over * 14, view: 'side', face: -1, rot: -over * Math.PI / 2, legs: struggleLegs(lw, 9, 0.8 * (1 - win(t, 10, 14))), arms: [{ a: 0.7, b: -1.7 }, { a: 0.6, b: 1.6 }],
        marks: ['arm', 'bleed'], head: wobble(lw, 9, 2) * 0.2, mouth: 'open',
      }, ty + 8)
      void broke
      // r8 behind with the club, held down at his side; round r6 once he's down on the boards (in front of him, never
      // through him), up behind Tusker, the club wound up over his shoulder and across the back of Tusker's head
      const r8x = t < 6.1 ? tx + 150 + win(t, 4.2, 4.6) * 44 : t < 6.6 ? lerp(tx + 194, tx + 84, win(t, 6.1, 6.6)) : tx + 84
      const wind = win(t, 6.5, 6.85), strike = win(t, CLUB - 0.15, CLUB)
      const clubArm = t < 6.5 || t > CLUB + 0.6 ? { a: 0.15, b: 0.35 } : t < CLUB - 0.15 ? { a: lerp(0.15, 2.9, wind), b: lerp(0.35, 0.2, wind) } : swingArm(strike)
      f.fig('r8', 'rider', {
        x: r8x, y: ty - 8, view: 'side', face: -1, lean: 0.12 + strike * 0.2 * (1 - win(t, CLUB + 0.2, CLUB + 0.6)), legs: (t > 6.1 && t < 6.6) || t > 7.3 ? walkLimbs(t * 1.6).legs : st.legs,
        arms: [{ a: 0.2, b: 0.3 }, clubArm], hold: [null, 'club'], grip: t < 6.5 || t > CLUB + 0.6 ? 0.9 : t < CLUB - 0.15 ? GRIP_W : 0.5, reach: t > CLUB + 0.6 ? [{ x: tx + 14, y: -44 }, null] : [null, null],
      }, ty - 8)
    },
    sprays: [
      { set: 'barn', t0: 3.42, x: TX_IN - 44, y: -62, a: Math.PI + 0.4, spread: 0.8, v: 110, n: 18, seed: 21, floor: 16 },
      { set: 'barn', t0: 4.44, x: TX_IN + 86, y: -30, a: -0.6, spread: 0.9, v: 120, n: 22, seed: 22, floor: 14 },
      { set: 'barn', t0: CLUB + 0.02, x: TX_IN + 12, y: -70, a: -0.7, spread: 0.7, v: 80, n: 14, seed: 23, floor: 12 },
    ],
    pools: [{ set: 'barn', t: 5.4, x: TX_IN + 104, y: 12, r: 16, grow: 4 }],
    shakes: [[3.4, 4, 0.3], [4.44, 5, 0.35], [CLUB, 3, 0.25]],
  },

  'tusker.block': {
    // clubbed behind the knees onto them at the block, held there by the bristles, the knife man round in front
    shots: [S('barn', 3.4, 560, 1.1, 540, 1.1, 204), TWO(3.6, 470, 450)],
    owns: ['extras'],
    cue: 3.0,
    world: (f) => {
      const t = f.t, lw = loopT(f)
      const club = blow(t, 1.1, 0.3, 0.4)
      const down = win(t, 1.15, 1.6)
      if (t < 1.15) {
        const x = kf(t, [[0, 600], [1.1, TK.x]], (k) => k)
        f.fig('tusker', T, { x, y: 6, view: 'side', face: -1, lean: 0.15, head: 0.3, legs: struggleLegs(lw, 6, 0.4), arms: struggleArms(lw, 6, 0.3), marks: ['brow', 'mouth'] }, 6)
        f.fig('r5', 'rider', { x: x + 74, y: -6, view: 'side', face: -1, ...walkLimbs(t * 1.4), reach: [{ x: x + 18, y: -46 }, null] }, -6)
        f.fig('r8', 'rider', { x: x + 130, y: -10, view: 'side', face: -1, legs: walkLimbs(t * 1.4).legs, arms: [swingArm(club), { a: 0.2, b: 0.3 }], hold: ['club', null], grip: -0.4, reach: club > 0.7 ? [{ x: x + 20, y: -12 }, null] : [null, null] }, -10)
        walker(f, 'r7', 'rider', [[0, 600 - 150, -12], [0.8, TK.x - 68, -10]], { hold: ['knife', null] }, 1)
      } else {
        tuskerKneels(f, { sink: 2.8 * down, y: 6 - down * 6, head: -0.2 + wobble(lw, 2, 1.4) * 0.05, lean: 0.08 + wobble(lw, 5, 1.2) * 0.04, mouth: t > 3.1 && t < 6.4 && !RM && Math.sin(t * 9) > 0 ? 'open' : null })
        // the knife man turns to face him over the block, the knife up where he can see it
        const turn = win(t, 1.4, 2.0)
        blockRiders(f, { knife: { face: turn > 0.5 ? 1 : -1, arms: [{ a: 0.4 + turn * 0.5, b: 0.6 + turn * 0.4 }, { a: 0.1, b: 0.3 }] } })
      }
    },
    loin: (f) => (f.t > 3.0 ? { lean: 0.05 + wobble(loopT(f), 7, 2.6) * 0.08, head: -0.1, mouth: 'open', eyes: 'wide' } : null),
  },

  'loin.looks': {
    // his father held at the block looking only at him, talking to him the whole way through the line; hauled back by
    // the bristles and talking on; his bound hands working at the rope behind him; the knife man trying the edge on his
    // thumb in front of him; Loin pulling at the post, his head hauled up to watch (film round 3: cut between them, and
    // something happening in every shot)
    // (film round 8: "Loin does." over the two of them, Loin's head coming up at the post and his father at the block
    // in the same frame, not the forge side with Tusker out of it)
    shots: [
      S('barn', 2.4, 430, 0.95, 442, 1.0, 202), S('barn', 3.6, 520, 1.2, 516, 1.25, 206), LOIN_MED(2.2, 1.2, 352, 356),
      // (film round 9: the last shot no longer a wide held under the line: it goes in on his father and the knife man
      // at the block as he talks on and leans in to Loin, and is hauled back)
      // (film round 10: both pushes stop with Loin whole at the frame's left, never cut in half by its edge)
      S('barn', 2.8, 468, 1.15, 462, 1.18, 206), S('barn', 4.4, 440, 0.98, 462, 1.2, 202, 208),
    ],
    owns: ['holder'],
    cue: 1.0,
    world: (f) => {
      const t = f.t, lw = loopT(f)
      const talk = t > 2.6 && !RM ? (Math.sin(t * 9) > 0 ? 'open' : null) : null
      // hauled back by the bristles at 4.6, shaking it off; leaning in to Loin at the end, hauled up again
      // (film round 9: and again as the camera goes in on them, so the push-in is on him moving, not a hold)
      const haul = Math.max(blow(t, 4.6, 0.15, 1.2), blow(t, 12.6, 0.15, 0.9), blow(t, 14.7, 0.15, 0.9))
      const toward = win(t, 11.2, 12.0) * (1 - win(t, 12.5, 12.8)) + win(t, 13.4, 14.1) * (1 - win(t, 14.6, 14.9))
      const work = t > 8.2 && t < 11 ? 1 : 0.3
      tuskerKneels(f, {
        mouth: talk, head: -0.25 - haul * 0.35 + toward * 0.15 + wobble(lw, 3, 0.6) * 0.05, lean: 0.06 - haul * 0.15 + toward * 0.2 + wobble(lw, 1, 0.8) * 0.03,
        arms: [{ a: -0.7 + wobble(lw, 11, 3.2) * 0.18 * work, b: -0.4 + wobble(lw, 12, 2.8) * 0.3 * work }, { a: -0.8 + wobble(lw, 13, 3) * 0.18 * work, b: -0.4 + wobble(lw, 14, 3.1) * 0.3 * work }],
      })
      // the knife man steps in front of him and tries the edge on his thumb, slowly
      const step = win(t, 8.4, 9.2) * (1 - win(t, 11.6, 12.4))
      const test = RM ? 0 : Math.sin(t * 3.4) * step
      blockRiders(f, {
        pull: Math.max(haul, Math.max(0, wobble(lw, 5, 0.4)) * 0.3),
        knife: { x: TK.x - 68 + step * 12, face: 1, lean: step * 0.06, arms: [{ a: 0.9 + test * 0.1, b: 1.4 }, { a: 0.7, b: 1.6 }], reach: step > 0.3 ? [null, { x: TK.x - 52 + step * 12 + test * 2, y: -40 }] : [null, null] },
      })
      if (f.set === 'barn') holder(f, blow(t, 6.8, 0.12, 0.8))
      else postHolder(f)
    },
    loin: (f) => {
      const t = f.t
      const up = win(t, 1.0, 1.8)
      const lw = loopT(f)
      // pulling at the rope toward him, the post holding him, while his father talks
      const strain = win(t, 6.0, 6.4) * (1 - win(t, 7.8, 8.2))
      return {
        head: 0.25 - up * 0.35 + wobble(lw, 8, 0.7) * 0.03 - blow(t, 6.8, 0.12, 0.8) * 0.1, eyes: up < 0.3 ? 'shut' : 'wide', mouth: strain > 0.3 ? 'open' : null,
        lean: 0.02 + strain * (0.14 + wobble(lw, 2, 3) * 0.06) + wobble(lw, 2, 1.6) * 0.02,
        legs: [{ a: 0.05 + strain * (0.3 + wobble(lw, 3, 2.6) * 0.15), b: strain * 0.3 }, { a: -0.05 - strain * 0.2, b: strain * 0.2 }],
      }
    },
  },

  'tusker.cut': {
    shots: [S('barn', 2.4, 514, 1.25, 514, 1.25, 206), LOIN_MED(1.4, 1.2), S('barn', 3.4, 500, 1.15, 496, 1.15, 204)],
    owns: [],
    cue: 1.3,
    contact: [[0.85, 1.45, 'r7', 'tusker'], [5.0, 5.5, 'tusker', 'r7']],
    world: (f) => {
      const t = f.t, lw = loopT(f)
      // the head yanked back, the knife across his throat; it pumps, he fights it, he goes over off the block
      const back = win(t, 0.4, 0.7)
      const slash = win(t, 0.95, 1.35)
      const cut = t > 1.15
      const fit = t > 1.2 && t < 4.6 ? 1 - win(t, 3.4, 4.6) : 0
      const fall = win(t, 5.0, 5.5)
      // (film round 6: down onto the boards from the frame his head reaches them, never a frame through them)
      if (fall < 0.74) {
        tuskerKneels(f, {
          head: -0.2 - back * 0.45 + fall * 0.9, lean: 0.08 + fit * wobble(lw, 3, 3.2) * 0.15 + fall * 1.2, rot: fall * 1.3,
          arms: fit > 0 ? struggleArms(lw, 4, fit) : [{ a: -0.7, b: -0.4 }, { a: -0.8, b: -0.4 }],
          marks: cut ? ['brow', 'mouth', 'throat', 'gore'] : ['brow', 'mouth'], eyes: cut ? 'wide' : null, mouth: cut && fit > 0.2 ? 'open' : null,
        })
      } else {
        byHeels(f, 'tusker', T, TK.x + 34, 0, -1, { marks: DEAD_T })
      }
      const step = win(t, 0.5, 0.95) - win(t, 1.6, 2.2)
      blockRiders(f, {
        pull: back * (1 - win(t, 4.8, 5.1)),
        knife: { x: TK.x - 68 + step * 10 - win(t, 2.2, 3.0) * 12, lean: step * 0.12, reach: slash > 0 && slash < 1 ? [{ x: TK.x - 34 + slash * 22, y: -46 + slash * 2 }, null] : [null, null], hold: [cut ? 'knife.wet' : 'knife', null], arms: [{ a: 0.4, b: 0.6 }, { a: 0.1, b: 0.3 }] },
      })
    },
    loin: (f) => (f.t > 1.2 ? { mouth: 'scream', eyes: f.t > 3.8 ? 'shut' : 'wide', lean: 0.05 + wobble(loopT(f), 7, 3.4) * 0.14, head: -0.12 + wobble(loopT(f), 8, 3) * 0.12, legs: struggleLegs(loopT(f), 3, 0.8) } : null),
    sprays: [
      ...pumps('barn', 1.15, 6, 0.62, TK.x - 22, -44, Math.PI + 0.15, 150, 2, 31),
      { set: 'barn', t0: 1.2, x: TK.x - 22, y: -44, a: Math.PI * 0.6, spread: 0.4, v: 40, n: 30, seed: 39, floor: -30, dur: 3.2 },
    ],
    pools: [{ set: 'barn', t: 1.6, x: B.block - 6, y: 4, r: 40, grow: 4 }, { set: 'barn', t: 5.5, x: TK.x + 10, y: 6, r: 34, grow: 5 }],
    shakes: [[1.15, 4, 0.3], [5.5, 3, 0.25]],
  },

  'tusker.hook': {
    // dragged by the heels under the first hook, a rope round them thrown over the beam, and hauled up hand over hand
    // at his full length till his feet are at the hook; then tied off at the cleat on the wall and left
    shots: [S('barn', 3.6, 556, 1.15, 604, 1.15, 210), S('barn', 4.4, 628, 1.1, 640, 1.12, 214)],
    owns: ['tusker'],
    cue: 4.0,
    world: (f) => {
      const t = f.t
      const hx = B.hooks[0]
      const st = standLimbs(f.T, RM)
      const end = { x: hx + 150, y: -40 }
      // (film round 5: the heels go up on the rope and he swings off the floor under them, one continuous hoist, before
      // the haul takes him on up to the hook)
      const LIFT = 4.4
      if (t < 3.0) {
        const fx = kf(t, [[0, TK.x + 34], [3.0, hx + 4]], (k) => k)
        byHeels(f, 'tusker', T, fx, -30 * win(t, 0, 0.4), -1, { marks: DEAD_T, z: 1 })
        walker(f, 'r5', 'rider', [[0, TK.x + 74, 6], [3.0, hx + 48, -4]], { reach: [{ x: fx + 2, y: -36 }, { x: fx - 2, y: -34 }], lean: -0.15 }, 1)
        // the other goes ahead to throw the rope over the beam
        walker(f, 'r8', 'rider', [[0, TK.x + 130, 6], [1.6, hx + 126, 8]], { reach: t > 2.4 ? [{ x: hx + 40, y: -100 - 30 * win(t, 2.6, 3.2) }, null] : [null, null], hold: [null, 'rope'] }, 1)
      } else if (t < LIFT) {
        const fx = hx + 4 - 3 * win(t, 3.0, 3.3)
        const fy = kf(t, [[3.0, -30], [LIFT, -76]])
        byHeels(f, 'tusker', T, fx, fy, -1, { marks: DEAD_T, z: 1 })
        f.draw(-5, () => {
          const v = f.v
          v.line(fx, fy, hx + 1, B.beam + 2, '#c8b07a', 1.2)
          v.line(hx + 1, B.beam + 2, hx + 6, B.beam - 1, '#c8b07a', 1.2)
        })
        haulers(f, ['r5', 'r8'], hx, end, true)
      } else {
        // on from where the heels left him: hanging straight, the haul taking him the rest of the way
        const up0 = (-76 + 64) / (B.hookY + 64)
        const up = RM ? 1 : up0 + (1 - up0) * win(t, LIFT, 6.6)
        const tied = t > 6.8
        hauled(f, () => bodyPic(f, 'tusker'), hx, up, end, tied, RM ? 0 : Math.sin(t * 2.1) * 0.04 * (1 - win(t, 6.6, 8.0)))
        if (!tied) haulers(f, ['r5', 'r8'], hx, end, up < 1)
        else for (const [i, id] of ['r5', 'r8'].entries()) {
          const off = win(t, 6.8, 7.8)
          f.fig(id, 'rider', { x: hx + 54 + i * 72 + off * (20 + i * 10), y: -4 + i * 12, view: 'side', face: -1, lean: 0.05, ...st }, -4 + i * 12)
        }
      }
      // the knife man by the block, wiping it on his sleeve
      const wipe = RM ? 0 : Math.sin(t * 3) * 0.3
      f.fig('r7', 'rider', { x: 470, y: -10, view: 'side', face: 1, legs: st.legs, arms: [{ a: 0.9 + wipe, b: 1.2 }, { a: 0.9, b: 1.4 }], hold: ['knife.wet', null] }, -10)
    },
    pools: smear('barn', 0.2, 3.0, TK.x + 30, B.hooks[0] - 10, 6),
  },

  'tusker.open': {
    // opened from the crotch to the breastbone, and what's in him out into the basin; Loin made to watch, then the knife
    // man wipes his hands and goes back to the block, and the other drags the basin under
    shots: [S('barn', 4.4, 600, 1.15, 610, 1.15, 214), LOIN_MED(3.0, 1.2, 352, 360), S('barn', 4.6, 520, 1.0, 490, 1.0, 206)],
    owns: ['tusker'],
    cue: 1.2,
    world: (f) => {
      const t = f.t
      const hx = B.hooks[0]
      const k = win(t, 0.8, 2.6)
      const v = f.v
      f.draw(-6, () => {
        const shut = bodyPic(f, 'tusker')
        ropeOff(v, hx)
        onHook(v, hx, shut)
        if (k > 0) {
          const open = bodyPic(f, 'tusker', { opened: true })
          placePic(v, open, hx + 1, B.hookY, 0, 0.5, 0, 0, 0.1 + k * 0.33)
        }
      })
      if (t > 2.4 && t < 4.2) f.draw(-5, () => {
        // it comes out of him in a slither, into the basin and over its lip
        const g = f.v.g
        for (let i = 0; i < 7; i++) {
          const born = 2.4 + i * 0.16, d = t - born
          if (d < 0 || d > 0.7) continue
          const y = -84 + d * d * 300
          g.fillStyle = i % 3 ? FLESH.cavity : BLOOD.mid
          const s = Math.round(v.s(4 + (i % 3) * 1.5))
          g.fillRect(Math.round(v.X(hx - 3 + ((i * 5) % 7) - 3)), Math.round(v.Y(Math.min(-22, y))), s, s + 1)
        }
      })
      const cut = k > 0 && k < 1
      // (film round 11: the cutter a step off to the left and nearer, the other a step off to the right, so the hung body
      // and its head read whole between them from the first frame)
      if (t < 7.4) f.fig('r7', 'rider', {
        x: hx - 70, y: 16, view: 'side', face: 1, lean: 0.05, legs: standLimbs(f.T, RM).legs,
        reach: [cut ? { x: hx - 2, y: B.hookY + 28 + k * 44 } : { x: hx - 18, y: -52 }, cut ? { x: hx - 4, y: B.hookY + 20 } : null], hold: ['knife.wet', null], grip: 2.8,
        marks: k > 0.3 ? ['gore'] : [],
      }, 16)
      else walker(f, 'r7', 'rider', [[7.4, hx - 70, 16], [11, TK.x - 50, -10]], { hold: ['knife.wet', null], marks: ['gore'] }, -1)
      f.fig('r5', 'rider', { x: hx + 84, y: -4, view: 'side', face: -1, ...standLimbs(f.T + 1, RM) }, -4)
    },
    loin: (f) => (f.t > 3.4 ? { eyes: 'shut', head: 0.1 + wobble(loopT(f), 9, 1.4) * 0.06, mouth: 'open', lean: 0.12 + wobble(loopT(f), 4, 2) * 0.04 } : null),
    sprays: [{ set: 'barn', t0: 1.0, x: B.hooks[0], y: -80, a: Math.PI / 2, spread: 0.6, v: 30, n: 40, seed: 41, floor: -18, dur: 2 }],
    pools: [{ set: 'barn', t: 2.4, x: B.hooks[0] + 4, y: 4, r: 30, grow: 3 }],
  },
}
