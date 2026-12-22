// The night's film, first part: Loin brought into the barn and tied to the post, and his father killed at the block,
// hung and opened. Each act is its shots (where the camera is) and what its people do, second by second, over what the
// night has left on the set (film-frame.ts). Explicit by design (the chapter's 18+ warning says so), never a face
// close-up: the camera stays wide enough for whole bodies, and the cuts go on the action.

import { B } from './film-sets'
import { BLOOD, FLESH, kf, type Pose, RM, standLimbs, wobble } from './film-kit'
import { type Act, type F, HOLDER, LOIN, onHook, placePic, seated, sitting } from './film-frame'
import {
  blow, bodyPic, byHeels, DEF, haulers, hauled, loopT, pumps, S, smear, struggleArms, struggleLegs, swingArm, walker, win,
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

/** The riders at the block: one behind with a fist in Tusker's bristles, one on his arms, the knife across it. */
function blockRiders(f: F, o: { pull?: number; knife?: Partial<Pose>; arms?: Partial<Pose> } = {}): void {
  const st = standLimbs(f.T + 2, RM)
  const pull = o.pull ?? 0
  f.fig('r5', 'rider', { x: TK.x + 40, y: -6, view: 'side', face: -1, lean: 0.15 + pull * 0.15, legs: st.legs, arms: st.arms, reach: [{ x: TK.x - 4 + pull * 6, y: -58 + pull * 2 }, null] }, -6)
  f.fig('r8', 'rider', { x: TK.x + 62, y: 2, view: 'side', face: -1, lean: 0.3, legs: [{ a: 0.35, b: 0.2 }, { a: -0.3, b: 0 }], arms: st.arms, reach: [{ x: TK.x + 18, y: -32 }, { x: TK.x + 16, y: -34 }], ...o.arms }, 2)
  f.fig('r7', 'rider', { x: B.block - 30, y: -12, view: 'side', face: 1, legs: st.legs, arms: [{ a: 0.4, b: 0.6 }, { a: 0.1, b: 0.3 }], hold: ['knife', null], ...o.knife }, -12)
}

/** The camera's framings, named. */
const WIDE_DOOR = (d: number, x0 = 673, x1 = 560) => S('barn', d, x0, 0.8, x1, 0.8, 200)
const LOIN_MED = (d: number, z = 1.2) => S('barn', d, 356, z, 356, z, 204)
const TWO = (d: number) => S('barn', d, 440, 0.95, 440, 0.95, 200)
const POST_FRONT = (d: number, z0 = 1.0, z1 = z0) => S('post', d, 0, z0, 0, z1, 200)

export const ACTS_1: Record<string, Act> = {
  'barn.in': {
    shots: [WIDE_DOOR(3.4, 900, 860), S('barn', 4.6, 800, 0.95, 400, 1.0, 200)],
    owns: ['r10', 'extras'],
    world: (f) => {
      const t = f.t
      // the knives come down off the rack, the fire's going under the tub, and they bring him in through the door
      const reach = win(t, 0.4, 1.0) - win(t, 1.3, 1.8)
      f.fig('r10', 'rider', {
        x: B.rack + 26, y: -6, view: 'side', face: -1, legs: standLimbs(f.T, RM).legs, arms: [{ a: 0.2, b: 0.3 }, { a: 0.1, b: 0.3 }],
        reach: reach > 0.05 ? [{ x: B.rack + 26 - 18 * reach, y: -48 - 34 * reach }, null] : [null, null], hold: [t > 1.0 ? 'knife' : null, null], grip: t > 1.0 ? 2.6 : 0,
      }, -6)
      f.fig('r9', 'rider', { x: B.door + 40, y: -4, view: 'side', face: -1, legs: standLimbs(f.T + 3, RM).legs, arms: standLimbs(f.T + 3, RM).arms }, -4)
      // Loin between two of them, dragged backwards down the barn, his heels going
      const lx = kf(t, [[1.4, 990], [7.6, 372]], (k) => k)
      const ly = kf(t, [[1.4, -4], [2.6, 6], [7.6, 2]])
      const moving = t > 1.4 && t < 7.6
      const lw = loopT(f)
      const hands = { x: lx - 14, y: -46 }
      loinFree(f, {
        x: lx, y: ly, lean: moving ? -0.22 + wobble(lw, 1, 2) * 0.08 : 0.05, head: moving ? -0.15 + wobble(lw, 4, 2.4) * 0.2 : 0.1,
        legs: moving ? [{ a: 0.55 + wobble(lw, 2, 2) * 0.2, b: 0.1 }, { a: 0.25 + wobble(lw, 3, 2.2) * 0.25, b: 0.25 }] : undefined,
        reach: moving ? [hands, { x: hands.x - 4, y: hands.y + 2 }] : [null, null], mouth: moving ? 'open' : null, eyes: 'wide',
      })
      if (t > 1.2) {
        const pull = (dx: number, y: number, id: string, s: number) => walker(f, id, 'rider', [[1.4, 990 + dx, y - 6], [7.6, 372 + dx, y]], {
          lean: moving ? 0.42 : 0.05, reach: [{ x: hands.x + (y > 0 ? 2 : -2), y: hands.y + 1 }, null],
        }, -1, 0.5 + s * 0.05)
        pull(-64, 12, 'r1', 1)
        pull(-56, -8, 'r2', 2)
      }
    },
  },

  'loin.punched': {
    shots: [S('barn', 4.4, 372, 1.25, 372, 1.25, 206)],
    owns: ['r1', 'r2'],
    world: (f) => {
      const t = f.t, lw = loopT(f)
      const hit = t > 2.0
      const snap = blow(t, 2.0, 0.08, 0.5)
      const sag = win(t, 2.3, 3.4)
      loinFree(f, {
        lean: hit ? -0.25 * snap + 0.35 * sag : -0.1 + wobble(lw, 1, 3) * 0.12, head: hit ? -0.5 * snap + 0.5 * sag : wobble(lw, 4, 3.4) * 0.3,
        legs: hit ? [{ a: 0.1 + 0.2 * sag, b: 0.3 * sag }, { a: -0.1, b: 0.2 * sag }] : struggleLegs(lw, 1, 0.6),
        reach: [{ x: 346, y: -40 }, { x: 344, y: -42 }], mouth: hit ? (t < 2.3 ? 'open' : null) : 'scream', eyes: hit ? 'shut' : 'wide', marks: hit ? ['mouth'] : [],
      })
      // one holds his arms behind him; the other steps up and hits him in the mouth with a glove full of something hard
      f.fig('r1', 'rider', { x: 334, y: -4, view: 'side', face: 1, lean: 0.1, legs: [{ a: 0.2, b: 0 }, { a: -0.25, b: 0 }], reach: [{ x: 350, y: -40 }, { x: 348, y: -42 }] }, -4)
      const step = win(t, 0.3, 1.3)
      const wind = win(t, 1.4, 1.9)
      const strike = blow(t, 2.0, 0.12, 0.6)
      walker(f, 'r2', 'rider', [[0.3, 470, 8], [1.3, 428, 8]], {
        lean: -0.05 + strike * 0.12 - wind * (1 - strike) * 0.2,
        arms: [{ a: 0.2 + wind * 1.4 * (1 - strike), b: 1.6 * wind * (1 - strike) }, { a: -0.2, b: 0.3 }],
        reach: strike > 0.2 ? [{ x: 386, y: -60 + (1 - strike) * 6 }, null] : [null, null],
        legs: step >= 1 ? [{ a: 0.3 * wind, b: 0 }, { a: -0.3 * wind, b: 0.1 }] : undefined,
      }, -1)
    },
    sprays: [{ set: 'barn', t0: 2.02, x: 382, y: -62, a: Math.PI + 0.5, spread: 0.7, v: 130, n: 22, seed: 11, floor: 4 }],
    shakes: [[2.0, 3, 0.3]],
  },

  'loin.tied': {
    shots: [S('barn', 3.6, 360, 1.15, 352, 1.15, 204), S('barn', 3.4, 362, 1.3, 362, 1.3, 208)],
    owns: ['r1', 'r2'],
    world: (f) => {
      const t = f.t
      if (t < 3.2) {
        // shoved back against the post, the rope round him and it, twice
        const back = win(t, 0, 0.8)
        loinFree(f, { x: 372 - (372 - LOIN.x) * back, lean: 0.3 - back * 0.15, head: 0.4, arms: [{ a: -0.5, b: 0.2 }, { a: -0.6, b: 0.2 }], marks: ['mouth'], eyes: 'shut' })
        f.fig('r1', 'rider', { x: 420 - back * 10, y: 8, view: 'side', face: -1, lean: 0.25 * (1 - back), legs: [{ a: 0.3, b: 0 }, { a: -0.3, b: 0 }], reach: [{ x: LOIN.x + 10, y: -46 }, { x: LOIN.x + 8, y: -40 }] }, 8)
        const turn = win(t, 0.8, 3.0)
        f.fig('r2', 'rider', { x: B.post - 22, y: -8, view: 'side', face: 1, lean: 0.2, legs: standLimbs(f.T, RM).legs, reach: [{ x: LOIN.x + 10 * Math.sin(turn * 12), y: -40 + (turn > 0.5 ? 10 : 0) }, { x: B.post - 6, y: -36 }], hold: [null, 'rope'] }, -8)
        f.draw(LOIN.y + 0.5, () => {
          for (const [i, ry] of [-40, -30].entries()) {
            const k = win(t, 1.0 + i, 2.0 + i)
            if (k <= 0) continue
            f.v.rect(B.post - 10, ry, 34 * k, 3, '#c8b07a')
            f.v.rect(B.post - 10, ry + 2, 34 * k, 1, '#8a7040')
          }
        })
      } else {
        // then a club, into his side, twice, so he won't pull at it
        f.fig('r2', 'rider', { x: B.post - 22, y: -8, view: 'side', face: 1, legs: standLimbs(f.T, RM).legs, arms: standLimbs(f.T, RM).arms }, -8)
        const sw = Math.max(blow(t, 4.4, 0.4, 0.5), blow(t, 5.2, 0.4, 0.6))
        walker(f, 'r1', 'rider', [[3.2, 426, 2], [3.8, 418, 2], [6.2, 418, 2], [7, 440, 2]], {
          lean: 0.05 + sw * 0.2, arms: [sw > 0.5 ? { a: 0.4 + (1 - sw) * 1.6, b: 0.2 } : { a: 2.2 - sw * 1.2, b: 0.5 }, { a: -0.2, b: 0.4 }], grip: -0.4, hold: ['club', null],
          reach: sw > 0.85 ? [{ x: LOIN.x + 20, y: -34 }, null] : [null, null],
        }, -1)
      }
    },
    loin: (f) => {
      const t = f.t
      const h = Math.max(blow(t, 4.4, 0.05, 0.9), blow(t, 5.2, 0.05, 1.2))
      return { lean: 0.3 + h * 0.3, head: 0.4 + h * 0.2, mouth: h > 0.15 ? 'scream' : null, eyes: h > 0.15 ? 'shut' : null, legs: [{ a: 0.2 + h * 0.3, b: 0.4 * h }, { a: -0.1, b: 0.3 * h }] }
    },
    sprays: [
      { set: 'barn', t0: 4.42, x: LOIN.x + 10, y: -62, a: -0.3, spread: 0.8, v: 70, n: 10, seed: 13, floor: 6 },
      { set: 'barn', t0: 5.22, x: LOIN.x + 10, y: -60, a: -0.1, spread: 0.8, v: 90, n: 14, seed: 14, floor: 6 },
    ],
    shakes: [[4.4, 4, 0.25], [5.2, 5, 0.3]],
  },

  'loin.held': {
    shots: [LOIN_MED(2.4, 1.15), POST_FRONT(2.2, 1.0, 1.05)],
    owns: ['holder'],
    world: (f) => {
      const t = f.t
      const yank = blow(t, 1.15, 0.12, 0.9)
      if (f.set === 'barn') {
        walker(f, 'holder', 'rider', [[0, 250, -4], [1.0, HOLDER.x, HOLDER.y]], {
          lean: 0.05 - yank * 0.12, reach: t > 0.9 ? [{ x: LOIN.x - 5 - yank * 4, y: -62 + yank * 2 }, null] : [null, null],
        }, 1)
      } else {
        f.fig('holder', 'rider', { x: 22, y: -6, view: 'front', face: 1, arms: [{ a: 0.2, b: 0.3 }, { a: 0.3, b: 0.4 }], reach: [null, { x: 6, y: -68 }] }, -6)
      }
    },
    loin: (f) => {
      const t = f.t
      const up = win(t, 1.1, 1.4)
      return { head: 0.4 - up * 0.52, lean: 0.25 - up * 0.29, eyes: t < 1.1 ? 'shut' : 'wide', mouth: t > 1.15 && t < 1.8 ? 'open' : null }
    },
  },

  'stool': {
    shots: [S('barn', 3.4, 640, 1.0, 470, 1.0, 202), S('barn', 3.1, 400, 1.15, 400, 1.15, 206)],
    owns: ['leader', 'stool'],
    world: (f) => {
      const t = f.t
      const down = win(t, 4.0, 4.6), sit = win(t, 4.6, 5.4)
      if (t < 4.6) {
        walker(f, 'leader', 'leader', [[0, 800, 10], [4.0, B.stool + 4, 8]], { hold: [t < 4.3 ? 'stool' : null, null], grip: Math.PI, lean: down * 0.4 }, -1, 0.45, 34)
      } else {
        f.fig('leader', 'leader', {
          x: B.stool, y: 6, view: 'side', face: -1, ...sitting(sit), lean: 0.3 - sit * 0.34, head: 0.04, arms: [{ a: 0.9, b: 0.5 }, { a: 0.8, b: 0.6 }],
        }, 6)
      }
      if (t > 4.3) f.draw(6.5, () => {
        const v = f.v, x = B.stool
        // a milking stool wider than his coat, sticking out behind him, splay-legged, so he reads as sat on it
        v.rect(x - 8, -14, 34, 4, '#120a06')
        v.rect(x - 7, -13, 32, 3, '#b08454')
        v.rect(x - 7, -10, 32, 1, '#5a3a22')
        for (const [dx, sl] of [[-4, -2], [22, 2]] as const) v.line(x + dx, -10, x + dx + sl, 6, '#5a3a22', 2)
      })
    },
  },

  'nod': {
    shots: [POST_FRONT(1.7, 1.05), S('barn', 1.9, 900, 1.0, 880, 1.0, 202)],
    owns: ['leader', 'extras'],
    world: (f) => {
      const t = f.t
      const nod = blow(t, 0.9, 0.2, 0.3)
      if (f.set === 'post') f.fig('leader', 'leader', { x: 66, y: 60, view: 'back', face: 1, sink: 2, scale: 1.2, head: nod * 0.35, arms: [{ a: 0.6, b: 0.8 }, { a: 0.6, b: 0.8 }] }, 60)
      else {
        f.fig('leader', 'leader', seated(B.stool, -1, f.T), 6)
        // the two at the door go out into the yard for him
        f.fig('r10', 'rider', { x: B.rack + 26, y: -6, view: 'side', face: -1, ...standLimbs(f.T, RM), hold: ['knife', null] }, -6)
        if (t < 3.3) walker(f, 'r9', 'rider', [[1.9, B.door + 40, -4], [3.3, B.door + 24, -30]], {}, 1)
      }
    },
  },

  'tusker.in': {
    shots: [S('barn', 3.4, 930, 1.0, 870, 1.0, 202), S('barn', 3.0, 850, 1.1, 840, 1.1, 204), S('barn', 3.1, 800, 1.0, 640, 1.0, 202)],
    owns: ['extras'],
    world: (f) => {
      const t = f.t, lw = loopT(f)
      f.fig('r10', 'rider', { x: B.rack + 26, y: -6, view: 'side', face: -1, ...standLimbs(f.T, RM), hold: ['knife', null] }, -6)
      // four of them drag him in; he gets an arm loose and butts one in the face, breaks another's arm, and laughs
      const tx = kf(t, [[0, 1010], [3.2, 850], [6.4, 850], [9.5, 600]], (k) => k)
      const ty = kf(t, [[0, -2], [1.5, 12], [6.4, 12], [9.5, 6]])
      const butt = blow(t, 3.4, 0.25, 0.4)
      const snap = win(t, 4.3, 4.7)
      const laugh = t > 5.0 && t < 6.2
      const club = blow(t, 6.1, 0.3, 0.5)
      const dazed = t > 6.1
      const fight = t < 3.2 ? 1 : t < 6.1 ? 0.6 : 0.2
      f.fig('tusker', T, {
        x: tx, y: ty, view: 'side', face: -1, lean: dazed ? 0.45 : -0.2 + butt * 0.7 + wobble(lw, 1, 2.4) * 0.1 * fight,
        head: dazed ? 0.4 : laugh ? -0.4 : butt * 0.3 + wobble(lw, 3, 2.6) * 0.15, legs: dazed ? [{ a: -0.3, b: 0.1 }, { a: -0.5, b: 0.2 }] : struggleLegs(lw, 2, fight),
        arms: t > 3.2 && t < 4.8 ? [{ a: 1.3 + snap * 0.6, b: 0.2 }, { a: 0.4, b: 0.6 }] : struggleArms(lw, 4, fight), mouth: laugh ? 'laugh' : dazed ? null : 'roar',
        marks: t > 3.5 ? ['brow', 'mouth'] : [], eyes: dazed ? 'shut' : null,
      }, ty)
      const st = standLimbs(f.T, RM)
      // r5 in front, the one he butts; r6 the one whose arm he breaks; r7 and r8 behind with the clubs
      const knocked = blow(t, 3.42, 0.05, 0.9)
      f.fig('r5', 'rider', { x: tx - 44 - knocked * 22, y: ty - 10, view: 'side', face: 1, lean: -0.05 - knocked * 0.4, legs: struggleLegs(lw, 5, 0.4), reach: knocked > 0.3 ? [null, null] : [{ x: tx - 14, y: -44 }, null], marks: t > 3.5 ? ['bleed'] : [] }, ty - 10)
      if (t < 4.6) f.fig('r6', 'rider', { x: tx - 34, y: ty - 18, view: 'side', face: 1, lean: 0.1, ...st, reach: [{ x: tx - 10 + snap * 4, y: -48 + snap * 10 }, null] }, ty - 18)
      else f.fig('r6', 'rider', { x: 900, y: -4, view: 'side', face: 1, kneel: true, sink: 2.8 * win(t, 4.6, 5.0), lean: 0.4, head: 0.3, legs: [{ a: 0, b: 0 }, { a: 0, b: 0 }], arms: [{ a: 0.9, b: 1.4 }, { a: 0.6, b: 1.6 }], marks: ['arm'], reach: [null, { x: 912, y: -36 }] }, -4)
      f.fig('r7', 'rider', { x: tx + 42, y: ty - 8, view: 'side', face: -1, lean: 0.2 + club * 0.2, legs: st.legs, arms: [swingArm(club), { a: 0.2, b: 0.3 }], hold: ['club', null], grip: -0.4, reach: t > 6.2 ? [{ x: tx + 14, y: -46 }, null] : [null, null] }, ty - 8)
      f.fig('r8', 'rider', { x: tx + 40, y: ty - 20, view: 'side', face: -1, lean: 0.25, legs: st.legs, reach: [{ x: tx + 10, y: -40 }, { x: tx + 12, y: -42 }] }, ty - 20)
    },
    sprays: [
      { set: 'barn', t0: 3.42, x: 818, y: -66, a: Math.PI + 0.4, spread: 0.8, v: 110, n: 18, seed: 21, floor: 16 },
      { set: 'barn', t0: 4.62, x: 836, y: -40, a: -0.4, spread: 0.9, v: 120, n: 22, seed: 22, floor: 14 },
      { set: 'barn', t0: 6.12, x: 856, y: -70, a: -0.7, spread: 0.7, v: 80, n: 14, seed: 23, floor: 12 },
    ],
    pools: [{ set: 'barn', t: 4.8, x: 900, y: 0, r: 14, grow: 2 }],
    shakes: [[3.4, 4, 0.3], [4.6, 5, 0.35], [6.1, 3, 0.25]],
  },

  'tusker.block': {
    shots: [S('barn', 3.6, 540, 1.1, 530, 1.1, 204), TWO(2.9)],
    owns: ['extras'],
    world: (f) => {
      const t = f.t, lw = loopT(f)
      f.fig('r10', 'rider', { x: B.rack + 26, y: -6, view: 'side', face: -1, ...standLimbs(f.T, RM), hold: ['knife', null] }, -6)
      // clubbed behind the knees onto them at the block, held there by the bristles, the knife brought round
      const club = blow(t, 1.1, 0.3, 0.4)
      const down = win(t, 1.15, 1.6)
      if (t < 1.15) {
        f.fig('tusker', T, { x: kf(t, [[0, 600], [1.1, TK.x]], (k) => k), y: 6, view: 'side', face: -1, lean: 0.4, head: 0.4, legs: [{ a: -0.3, b: 0.1 }, { a: -0.5, b: 0.2 }], arms: struggleArms(lw, 6, 0.3), marks: ['brow', 'mouth'] }, 6)
        walker(f, 'r7', 'rider', [[0, 640, -2], [1.0, 560, -2]], { arms: [swingArm(club), { a: 0.2, b: 0.3 }], hold: ['club', null], grip: -0.4 }, -1)
        walker(f, 'r5', 'rider', [[0, 630, -6], [1.1, 562, -6]], { reach: [{ x: kf(t, [[0, 600], [1.1, TK.x]]) + 6, y: -50 }, null] }, -1)
        walker(f, 'r8', 'rider', [[0, 620, 12], [1.1, 556, 10]], { lean: 0.25, reach: [{ x: kf(t, [[0, 600], [1.1, TK.x]]) + 12, y: -40 }, null] }, -1)
      } else {
        tuskerKneels(f, { sink: 2.8 * down, y: 6 - down * 6, head: -0.2 + wobble(lw, 2, 1.4) * 0.05, lean: 0.08 + wobble(lw, 5, 1.2) * 0.04 })
        // the knife man round to the block's far side
        const round = win(t, 1.3, 2.6)
        blockRiders(f, { knife: { x: 560 - 84 * round, y: -10, face: round > 0.5 ? 1 : -1, arms: round < 1 ? walkArms(round) : [{ a: 0.4, b: 0.6 }, { a: 0.1, b: 0.3 }] } })
      }
    },
    loin: (f) => (f.t > 3.6 ? { lean: 0.05 + wobble(loopT(f), 7, 2.6) * 0.08, head: -0.1, mouth: 'open', eyes: 'wide' } : null),
  },

  'loin.looks': {
    shots: [POST_FRONT(2.0, 1.05), TWO(1.4)],
    owns: [],
    world: (f) => {
      // his father, held at the block, looking only at him; talking to him through the line that comes
      const talk = f.t > 3.4 && f.t < 14 && !RM ? (Math.sin(f.t * 9) > 0 ? 'open' : null) : null
      tuskerKneels(f, { mouth: talk, head: -0.25 })
      blockRiders(f)
    },
    loin: (f) => {
      const up = win(f.t, 1.0, 1.8)
      return { head: 0.25 - up * 0.35, eyes: up < 0.3 ? 'shut' : null, mouth: null }
    },
  },

  'tusker.cut': {
    shots: [S('barn', 2.4, 520, 1.25, 520, 1.25, 206), LOIN_MED(1.4, 1.2), S('barn', 3.4, 500, 1.15, 496, 1.15, 204)],
    owns: [],
    world: (f) => {
      const t = f.t, lw = loopT(f)
      // the head yanked back, the knife across his throat; it pumps, he fights it, he goes over off the block
      const back = win(t, 0.4, 0.7)
      const slash = win(t, 0.95, 1.35)
      const cut = t > 1.15
      const fit = t > 1.2 && t < 4.6 ? 1 - win(t, 3.4, 4.6) : 0
      const fall = win(t, 5.0, 5.5)
      if (fall < 1) {
        tuskerKneels(f, {
          head: -0.2 - back * 0.45 + fall * 0.9, lean: 0.08 + fit * wobble(lw, 3, 3.2) * 0.15 + fall * 1.2, rot: fall * 1.3,
          arms: fit > 0 ? struggleArms(lw, 4, fit) : [{ a: -0.7, b: -0.4 }, { a: -0.8, b: -0.4 }],
          marks: cut ? ['brow', 'mouth', 'throat', 'gore'] : ['brow', 'mouth'], eyes: cut ? 'wide' : null, mouth: cut && fit > 0.2 ? 'open' : null,
        })
      } else {
        byHeels(f, 'tusker', T, TK.x + 40, 0, -1, { marks: DEAD_T })
      }
      blockRiders(f, {
        pull: back * (1 - win(t, 4.8, 5.1)),
        knife: { reach: slash > 0 && slash < 1 ? [{ x: TK.x - 30 + slash * 22, y: -50 + slash * 2 }, null] : [null, null], hold: [cut ? 'knife.wet' : 'knife', null], arms: [{ a: 0.4, b: 0.6 }, { a: 0.1, b: 0.3 }] },
        arms: { reach: fall > 0 ? [null, null] : [{ x: TK.x + 18, y: -32 }, { x: TK.x + 16, y: -34 }] },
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
    shots: [S('barn', 3.4, 548, 1.0, 588, 1.0, 204), S('barn', 4.6, 616, 1.05, 616, 1.05, 214)],
    owns: ['tusker'],
    world: (f) => {
      const t = f.t
      // dragged by the heels under the first hook, a rope round them thrown over the beam, and hauled up hand over hand
      // at his full length till his feet are at the hook; then tied off at the wall and left
      const hx = B.hooks[0]
      const st = standLimbs(f.T, RM)
      if (t < 3.3) {
        const fx = kf(t, [[0, TK.x + 44], [3.0, hx + 4]], (k) => k)
        byHeels(f, 'tusker', T, fx, -30 * win(t, 0, 0.4), -1, { marks: DEAD_T, z: 1 })
        walker(f, 'r5', 'rider', [[0, TK.x + 66, 6], [3.0, hx + 26, 6]], { reach: [{ x: fx + 2, y: -36 }, null], lean: -0.15 }, 1)
        walker(f, 'r8', 'rider', [[0, TK.x + 60, -6], [3.0, hx + 20, -6]], { reach: [{ x: fx - 2, y: -38 }, null], lean: -0.15 }, 1)
      } else {
        const up = RM ? 1 : win(t, 3.5, 6.6)
        const tied = t > 7.0
        const end = { x: hx + 40 + 40, y: -40 }
        hauled(f, () => bodyPic(f, 'tusker'), hx, up, end, tied, RM ? 0 : Math.sin(t * 2.1) * 0.04 * (1 - win(t, 6.6, 8.0)))
        if (!tied) haulers(f, ['r5', 'r8'], hx, end, up < 1)
        else for (const [i, id] of ['r5', 'r8'].entries()) {
          const off = win(t, 7.0, 7.8)
          f.fig(id, 'rider', { x: hx + 50 + i * 20 + off * (30 + i * 20), y: -4 + i * 10, view: 'side', face: -1, lean: 0.05, ...st }, -4 + i * 10)
        }
      }
      // the knife man by the block, the others about
      f.fig('r7', 'rider', { x: 476, y: -10, view: 'side', face: 1, ...st, hold: ['knife.wet', null] }, -10)
    },
    pools: smear('barn', 0.2, 3.0, TK.x + 30, B.hooks[0] - 10, 6),
  },

  'tusker.open': {
    shots: [S('barn', 3.6, 600, 1.15, 600, 1.15, 214), LOIN_MED(2.4, 1.2)],
    owns: ['tusker'],
    world: (f) => {
      const t = f.t
      // opened from the crotch to the breastbone, and what's in him out into the basin
      const hx = B.hooks[0]
      const k = win(t, 0.8, 2.6)
      const v = f.v
      f.draw(-6, () => {
        const shut = bodyPic(f, 'tusker')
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
      f.fig('r7', 'rider', {
        x: hx - 30, y: 6, view: 'side', face: 1, lean: 0.05, legs: standLimbs(f.T, RM).legs,
        reach: [cut ? { x: hx - 2, y: B.hookY + 28 + k * 44 } : { x: hx - 18, y: -52 }, cut ? { x: hx - 4, y: B.hookY + 20 } : null], hold: [k > 0 ? 'knife.wet' : 'knife.wet', null], grip: 2.8,
        marks: k > 0.3 ? ['gore'] : [],
      }, 6)
      f.fig('r5', 'rider', { x: hx + 50, y: -4, view: 'side', face: -1, ...standLimbs(f.T + 1, RM) }, -4)
    },
    loin: (f) => (f.set === 'barn' && f.t > 3.6 ? { eyes: 'shut', head: 0.1 + wobble(loopT(f), 9, 1.4) * 0.06, mouth: 'open', lean: 0.12 } : null),
    sprays: [{ set: 'barn', t0: 1.0, x: B.hooks[0], y: -80, a: Math.PI / 2, spread: 0.6, v: 30, n: 40, seed: 41, floor: -18, dur: 2 }],
    pools: [{ set: 'barn', t: 2.4, x: B.hooks[0] + 4, y: 4, r: 30, grow: 3 }],
  },
}

/** Arms swinging as someone walks round, by how far round they are. */
function walkArms(k: number): [{ a: number; b: number }, { a: number; b: number }] {
  const s = Math.sin(k * Math.PI * 4)
  return [{ a: s * 0.4, b: 0.3 }, { a: -s * 0.4, b: 0.3 }]
}
