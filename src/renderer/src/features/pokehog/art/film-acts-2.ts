// The night's film, second part: the hours at the post, Marjoram brought in, held under in the scalding tub and hung
// beside her husband, the rider who goes down the lane after Hester and what he brings back. Hester is a child: the
// film never shows her harmed. Her run is the still before these acts; after it there is only a lamp that stops at the
// bend, and a small bundle under sacking.

import { B, L } from './film-sets'
import { BLOOD, burst, FIRE, kf, type Pose, RM, standLimbs, walkLimbs, wisps, wobble } from './film-kit'
import { type Act, type F, LEADER_ASKS, MARJORAM_AT, onHook, placePic, seated, sitting, smallPic, tubOnFire } from './film-frame'
import { blow, bodyPic, byHeels, DEF, haulers, hauled, loopT, riding, S, smear, struggleArms, walker, win } from './film-moves'

const M = DEF.marjoram!
const WATER = ['#c8d4dc', '#e8eef2', '#9aaab4'] as const
/** The tub's rim, and where she goes in. */
const RIM = -60
const TUB_X = B.tub

const LOIN_MED = (d: number, z = 1.2, x0 = 356, x1 = x0) => S('barn', d, x0, z, x1, z, 204)
const POST_FRONT = (d: number, z0 = 1.0, z1 = z0) => S('post', d, 0, z0, 0, z1, 200)
const TWO_M = (d: number, z = 1.2, x0 = 743, x1 = x0) => S('barn', d, x0, z, x1, z, 206)

/** The leader sat on his stool, facing the post. */
function leaderSat(f: F, o: Partial<Pose> = {}): void {
  f.fig('leader', 'leader', seated(B.stool, -1, f.T, o), 6)
}
/** The leader stood by the tub to ask her, facing her. */
function leaderStands(f: F, o: Partial<Pose> = {}): void {
  f.fig('leader', 'leader', { x: LEADER_ASKS, y: 8, view: 'side', face: 1, ...standLimbs(f.T + 1, RM), hold: [null, 'gloves'], ...o }, 8)
}
/** Marjoram stood straight by the tub, looking only at Loin. */
function marjoramStands(f: F, o: Partial<Pose> = {}): void {
  f.fig('marjoram', M, { x: MARJORAM_AT, y: 8, view: 'side', face: -1, head: -0.08, legs: [{ a: 0.05, b: 0 }, { a: -0.05, b: 0 }], arms: [{ a: 0.08, b: 0.15 }, { a: -0.05, b: 0.15 }], ...o }, o.y ?? 8)
}
/** Where the two who brought her in stand behind her, a body's width apart. */
const R11 = MARJORAM_AT + 70, R12 = MARJORAM_AT + 132
/** The two who brought her in, behind her. */
function guards(f: F, o: { a?: Partial<Pose>; b?: Partial<Pose> } = {}): void {
  const st = standLimbs(f.T + 4, RM)
  f.fig('r11', 'rider', { x: R11, y: 14, view: 'side', face: -1, ...st, ...o.a }, o.a?.y ?? 14)
  f.fig('r12', 'rider', { x: R12, y: -10, view: 'side', face: -1, ...standLimbs(f.T + 7, RM), ...o.b }, o.b?.y ?? -10)
}

export const ACTS_2: Record<string, Act> = {
  'hours': {
    // up off the stool to look at what's on the first hook, and back, hour on hour; then the gloves, a finger at a time,
    // and the question
    shots: [S('barn', 3.4, 430, 1.0, 500, 1.0, 202), S('barn', 3.0, 500, 1.0, 440, 1.0, 202), S('barn', 4.2, 404, 1.15, 396, 1.2, 208)],
    owns: ['leader'],
    cue: 0.8,
    world: (f) => {
      const t = f.t
      const stand = win(t, 0, 0.8)
      if (t < 0.8) leaderSat(f, { ...sitting(1 - stand), lean: 0.2 * stand })
      else if (t < 5.6) walker(f, 'leader', 'leader', [[0.8, B.stool, 6], [2.6, B.hooks[0] - 40, 10], [3.8, B.hooks[0] - 40, 10], [5.6, B.stool + 2, 6]], { head: t > 2.6 && t < 3.8 ? -0.3 : 0 }, 1, 0.45, 34)
      else {
        const sit = win(t, 5.6, 6.1)
        // five fingers, a tug each, then the glove off and the other
        const fingers = win(t, 6.2, 8.6)
        const pull = RM ? 0.5 : (fingers * 5) % 1
        const ask = win(t, 9.0, 9.5) - win(t, 10.2, 10.6)
        leaderSat(f, {
          ...sitting(sit), lean: 0.02 + ask * 0.18, head: 0.06 + ask * 0.08,
          reach: fingers > 0 && fingers < 1 ? [{ x: B.stool - 16 + pull * 4, y: -46 - pull * 3 }, { x: B.stool - 14, y: -42 }] : [null, null], hold: [t > 8.6 ? 'gloves' : null, null],
        })
      }
    },
    loin: (f) => ({ head: -0.08 + wobble(loopT(f), 4, 0.8) * 0.05, eyes: f.t > 9 ? 'wide' : null, lean: 0.02 + wobble(loopT(f), 2, 1.2) * 0.03 }),
  },

  'loin.begs': {
    // begging, at the post, the rope taking his weight; and the leader listening, his father on the hook behind
    shots: [POST_FRONT(4.4, 1.0, 1.08), S('barn', 4.2, 480, 1.0, 470, 1.02, 202)],
    owns: [],
    cue: 0.6,
    loin: (f) => {
      const lw = loopT(f)
      const k = f.t < 4.2 ? 1 : Math.max(0.3, 1 - (f.t - 4.2) / 8)
      return {
        lean: wobble(lw, 1, 3) * 0.12 * k, head: -0.1 + wobble(lw, 2, 3.4) * 0.18 * k, mouth: Math.sin(lw * 7) > -0.6 ? 'scream' : 'open',
        eyes: 'wide', legs: [{ a: 0.1 + wobble(lw, 3, 2) * 0.15 * k, b: 0.1 }, { a: -0.1 + wobble(lw, 4, 2.2) * 0.15 * k, b: 0.1 }],
      }
    },
  },

  'leader.listens': {
    // he listens to all of it, as if it's interesting, and nods; a hand over his shoulder, and the one at the door goes out
    shots: [S('barn', 4.6, 488, 0.98, 500, 1.02, 200), POST_FRONT(2.8, 1.02, 1.06), S('barn', 4.0, 900, 1.0, 880, 1.0, 202)],
    owns: ['leader', 'extras'],
    cue: 1.0,
    world: (f) => {
      const t = f.t
      const nod = Math.max(blow(t, 2.4, 0.25, 0.4), blow(t, 3.6, 0.25, 0.4))
      const point = win(t, 7.6, 8.0) - win(t, 9.2, 9.6)
      if (f.set === 'post') {
        f.fig('leader', 'leader', { x: 66, y: 60, view: 'back', face: 1, sink: 2, scale: 1.2, head: nod * 0.3, arms: [{ a: 0.6, b: 0.8 }, { a: 0.6, b: 0.8 }] }, 60)
        return
      }
      leaderSat(f, { head: -0.1 + nod * 0.3 + (RM ? 0 : Math.sin(t * 0.9) * 0.05), arms: [{ a: 0.7, b: 0.6 }, { a: 0.6 - point * 2.2, b: 0.7 - point * 0.6 }], hold: [null, 'gloves'] })
      if (t < 8.0) f.fig('r9', 'rider', { x: B.door + 50, y: -4, view: 'side', face: -1, ...standLimbs(f.T + 3, RM) }, -4)
      else if (t < 10.4) walker(f, 'r9', 'rider', [[8.0, B.door + 50, -4], [9.4, 1090, -4]], {}, 1)
      // and the knife man goes out with him
      if (t < 10.6) walker(f, 'r10', 'rider', [[8.6, B.rack + 26, -6], [10.4, 1090, -6]], { hold: ['knife', null] }, 1)
    },
    loin: (f) => (f.t < 3.4 ? { mouth: f.t < 1.4 ? 'open' : null, head: -0.1, eyes: 'wide' } : null),
  },

  'marjoram.in': {
    // she walks in ahead of the two of them; nobody has to touch her
    shots: [S('barn', 4.6, 930, 1.0, 860, 1.0, 202), S('barn', 5.4, 820, 1.05, 790, 1.12, 206)],
    owns: ['extras'],
    cue: 2.0,
    world: (f) => {
      const t = f.t
      if (t > 0.6) walker(f, 'marjoram', M, [[0.6, 1040, 8], [7.0, MARJORAM_AT, 8]], { head: -0.08 }, -1, 0.42, 26)
      if (t > 2.4) walker(f, 'r11', 'rider', [[2.4, 1060, 14], [7.8, R11, 14]], {}, -1, 0.5, 30)
      if (t > 4.0) walker(f, 'r12', 'rider', [[4.0, 1060, -10], [8.6, R12, -10]], {}, -1, 0.5, 30)
      // the one at the door back in behind them
      if (t > 8.4) walker(f, 'r9', 'rider', [[8.4, 1080, -4], [9.8, B.door + 50, -4]], {}, -1)
    },
  },

  'marjoram.looks': {
    shots: [LOIN_MED(3.0), TWO_M(5.0, 1.12, 760, 750), POST_FRONT(3.8, 1.0, 1.05)],
    owns: [],
    cue: 1.0,
    world: (f) => {
      marjoramStands(f, { head: -0.08 + (RM ? 0 : Math.sin(f.T * 1.1) * 0.02), lean: RM ? 0 : Math.sin(f.T * 0.8) * 0.012 })
      guards(f)
    },
    loin: (f) => ({ eyes: 'wide', head: -0.12 + wobble(loopT(f), 4, 0.7) * 0.04, mouth: f.t < 1.0 ? 'open' : null, lean: wobble(loopT(f), 2, 1.1) * 0.03 }),
  },

  'crate.door': {
    shots: [S('yard', 3.6, 204, 1.0, 196, 1.25, 206, 214), TWO_M(3.0, 1.15, 750, 760)],
    owns: [],
    cue: 1.0,
    world: (f) => {
      if (f.set === 'yard') {
        // the light out of the barn door across the yard, the bike against the wall with the crate on its back
        const fl = RM ? 1 : 0.9 + 0.1 * Math.sin(f.T * 7.3) * Math.sin(f.T * 2.9)
        f.draw(-30, () => { f.v.dith(90, 0, 58, 30, FIRE.orange, 0.25 * fl) })
        f.lamps.push({ x: 119, y: -40, r: 140, tint: [1.0, 0.7, 0.4], power: 0.8 * fl })
        return
      }
      marjoramStands(f)
      guards(f)
    },
  },

  'leader.asks': {
    shots: [S('barn', 3.4, 470, 1.0, 640, 1.0, 202), TWO_M(3.0, 1.12, 726, 730)],
    owns: ['leader'],
    cue: 3.0,
    world: (f) => {
      const t = f.t
      const up = win(t, 0, 0.6)
      if (t < 0.6) leaderSat(f, { ...sitting(1 - up), hold: [null, 'gloves'] })
      else walker(f, 'leader', 'leader', [[0.6, B.stool, 6], [3.4, LEADER_ASKS, 8]], { hold: [null, 'gloves'], head: t > 3.4 ? -0.06 + (RM ? 0 : Math.sin(t * 2) * 0.04) : 0 }, 1, 0.45, 34)
      marjoramStands(f)
      guards(f)
    },
  },

  'marjoram.spits': {
    shots: [TWO_M(4.8, 1.25, 726, 730)],
    owns: ['leader'],
    cue: 1.3,
    world: (f) => {
      const t = f.t
      const back = win(t, 0.3, 0.8) - win(t, 0.85, 1.0)
      const jerk = blow(t, 1.25, 0.05, 0.8)
      const wipe = win(t, 1.4, 1.8) - win(t, 2.6, 3.0)
      const turn = win(t, 3.3, 3.8)
      marjoramStands(f, { lean: -0.12 * back + 0.06 * win(t, 0.85, 1.0) * (1 - win(t, 1.1, 1.5)), head: -0.08 - back * 0.2 })
      leaderStands(f, { lean: -jerk * 0.18, head: -jerk * 0.3 + turn * 0.12, reach: wipe > 0.1 ? [{ x: LEADER_ASKS + 12, y: -98 }, null] : [null, null] })
      // he nods them on; they come up
      guards(f, { a: { x: R11 - turn * 8, lean: turn * 0.06 }, b: { x: R12 - turn * 10 } })
      if (t > 1.0 && t < 1.3) f.draw(60, () => {
        // across the gap and into the slit of his mask
        const a = f.placed.get('marjoram')?.head, b = f.placed.get('leader')?.head
        if (!a || !b) return
        const k = (t - 1.0) / 0.25
        const x = a.x - 8 + (b.x + 10 - (a.x - 8)) * k, y = a.y + 6 + (b.y - 4 - (a.y + 6)) * k - Math.sin(k * Math.PI) * 6
        f.v.g.fillStyle = '#e8eef2'
        f.v.g.fillRect(Math.round(x), Math.round(y), 3, 2)
        f.v.g.fillRect(Math.round(x + 3), Math.round(y + 1), 2, 1)
      })
      if (t > 1.25 && t < 3) f.draw(61, () => {
        const b = f.placed.get('leader')?.head
        if (b) { f.v.g.fillStyle = '#e8eef2'; f.v.g.fillRect(Math.round(b.x + 8), Math.round(b.y - 4 + (t - 1.25) * 6), 2, 2) }
      })
    },
  },

  'marjoram.tub': {
    shots: [S('barn', 3.4, 790, 1.05, 812, 1.05, 206), LOIN_MED(1.6, 1.2), S('barn', 4.4, 834, 1.15, 834, 1.15, 214)],
    owns: ['leader', 'tub'],
    cue: 2.8,
    world: (f) => {
      const t = f.t, lw = loopT(f)
      leaderStands(f, { x: LEADER_ASKS - 66 })
      // seized, lifted off her feet, turned over and put head first into the scalding water; held under by the legs
      // while she fights it, and the steam comes off her, until she stops
      const lift = win(t, 0.6, 1.4), carry = win(t, 1.2, 2.6), tip = win(t, 1.4, 2.8)
      const inTub = t > 2.8
      const sink = win(t, 2.8, 3.1)
      const kick = inTub ? 1 - win(t, 6.5, 13.5) : 0.6
      const x = MARJORAM_AT + (TUB_X - MARJORAM_AT) * carry
      const hipsStand = -15.6
      // in the tub head first to the waist, her hips and legs up out of it over the rim, kicking, sinking as she stops
      const hips = inTub ? -86 + sink * 4 + (1 - kick) * 6 : hipsStand - lift * 34 - tip * 22
      const rot = Math.PI * tip
      const scald = t > 3.0
      f.fig('marjoram', M, {
        x, y: hips + 15.6 + (inTub ? 0 : 8), view: 'side', face: -1, rot: inTub ? Math.PI + wobble(lw, 1, 1.6) * 0.12 * kick : rot,
        legs: inTub ? [{ a: 0.6 + wobble(lw, 2, 3.6) * 0.9 * kick, b: 0.3 + Math.abs(wobble(lw, 3, 3)) * 1.1 * kick }, { a: -0.4 + wobble(lw, 4, 3.3) * 0.9 * kick, b: 0.3 + Math.abs(wobble(lw, 5, 2.8)) * 1.1 * kick }]
          : [{ a: 0.4 + wobble(lw, 2, 3) * 0.4 * lift, b: 0.5 * lift }, { a: -0.2 + wobble(lw, 3, 3) * 0.4 * lift, b: 0.4 * lift }],
        arms: inTub ? struggleArms(lw, 6, kick) : struggleArms(lw, 6, lift * 0.8), marks: scald ? ['scald', 'wet'] : [], cut: inTub ? RIM - 3 : undefined,
        head: inTub ? 0 : -0.1, eyes: inTub ? null : 'wide', mouth: inTub ? null : lift > 0.3 ? 'open' : null, scale: 1 + 0.25 * sink,
      }, 9)
      // the tub: its back and its fire behind her; once she's over it, its front and rim in front of her, so she goes in
      tubOnFire(f, inTub ? 1 : 0.6, t > 2.2)
      // the two of them, carrying her the whole way over and in, then holding her legs down: the same two throughout,
      // moving from where they carried her to either side of the tub
      const hx = inTub ? TUB_X : x
      const hy = inTub ? RIM - 22 - Math.abs(wobble(lw, 7, 3.6)) * 6 * kick : hips - 4
      const set = win(t, 2.6, 3.4)
      const r11x = x + 72 + (TUB_X + 56 - (x + 72)) * set, r12x = x - 96 + (TUB_X - 56 - (x - 96)) * set
      f.fig('r11', 'rider', {
        x: r11x, y: 14 - set * 16, view: 'side', face: -1, lean: 0.2 + set * 0.15, legs: [{ a: 0.3, b: 0.1 }, { a: -0.25, b: 0 }],
        reach: [{ x: hx + 6, y: hy }, { x: hx + 10, y: hy + 2 }],
      }, 14 - set * 16 + (t > 2.2 ? 40 : 0))
      f.fig('r12', 'rider', {
        x: r12x, y: -12 + set * 10, view: 'side', face: 1, lean: 0.2 + set * 0.15, legs: [{ a: 0.3, b: 0.1 }, { a: -0.25, b: 0 }],
        reach: [{ x: hx - 6, y: hy + 1 }, { x: hx - 10, y: hy + 3 }],
      }, -12 + set * 10)
      // the water thrown up as she goes in and as she kicks, the steam off her
      f.draw(70, () => {
        const v = f.v
        burst(v, TUB_X, RIM - 2, t - 2.85, WATER, 30, 110, 61, -Math.PI / 2, 2.2, 0.8)
        for (const [k, at] of [3.6, 4.4, 5.3, 6.0, 7.4, 8.6, 10.2].entries()) if (at < 12 && kick > 0.2) burst(v, TUB_X + ((k * 13) % 30) - 15, RIM - 2, t - at, WATER, 12, 70, 62 + k, -Math.PI / 2, 2.4, 0.5)
        if (inTub) wisps(v, TUB_X - 30, RIM - 4, 60, 70, f.T, '#d8d4cc', 14, 0.5 + 0.3 * kick)
      })
    },
    loin: (f) => (f.t > 3.0 ? { mouth: 'scream', eyes: 'wide', lean: 0.05 + wobble(loopT(f), 7, 3.4) * 0.14, head: -0.12 + wobble(loopT(f), 8, 3) * 0.14 } : null),
    shakes: [[2.85, 3, 0.3]],
  },

  'marjoram.hook': {
    shots: [S('barn', 3.2, 790, 1.0, 720, 1.0, 206), S('barn', 3.4, 652, 1.1, 652, 1.1, 212), S('barn', 2.0, 652, 1.15, 652, 1.15, 214)],
    owns: ['leader', 'marjoram'],
    cue: 0.6,
    world: (f) => {
      const t = f.t
      const hx = B.hooks[1]
      // the leader steps off out of their way, back toward the block
      walker(f, 'leader', 'leader', [[0.4, LEADER_ASKS - 66, 8], [3.0, 536, 10]], { hold: [null, 'gloves'] }, 1, 0.45, 34)
      // out of the tub by the legs, scalded, dragged dripping to the next hook, hauled up and opened like him
      const fx = kf(t, [[0, TUB_X], [0.9, TUB_X - 4], [3.0, hx + 4]], (k) => k)
      const out = win(t, 0, 0.9)
      const fy = -64 - out * 44
      const open = win(t, 6.8, 8.2)
      const up = RM ? 1 : win(t, 3.2, 6.2)
      const end = { x: hx + 150, y: -40 }
      if (t >= 3.0) {
        hauled(f, () => bodyPic(f, 'marjoram', { scalded: true }), hx, up, end, t >= 6.4)
        if (open > 0) f.draw(-5.9, () => placePic(f.v, bodyPic(f, 'marjoram', { scalded: true, opened: true }), hx + 1, B.hookY, 0, 0.5, 0, 0, 0.1 + open * 0.33))
      } else byHeels(f, 'marjoram', M, fx, fy, 1, { marks: ['scald', 'wet'], cut: t < 0.9 ? RIM + 1 : undefined, z: 1 })
      const st = standLimbs(f.T, RM)
      if (t < 3.0) {
        const wl = walkLimbs(fx / 30)
        f.fig('r11', 'rider', { x: fx + 54, y: 4, view: 'side', face: -1, ...(t > 0.9 ? wl : standLimbs(f.T, RM)), reach: [{ x: fx + 3, y: fy + 2 }, { x: fx + 1, y: fy }], lean: -0.1 }, 4)
        f.fig('r12', 'rider', { x: fx - 54, y: -8, view: 'side', face: t > 0.9 ? -1 : 1, ...(t > 0.9 ? wl : standLimbs(f.T + 2, RM)), reach: [{ x: fx - 3, y: fy + 1 }, null], lean: -0.1 }, -8)
      } else if (t < 6.4) {
        haulers(f, ['r11', 'r12'], hx, end, up < 1)
      } else {
        f.fig('r11', 'rider', { x: hx + 56, y: -4, view: 'side', face: -1, ...st }, -4)
        const cut = open > 0 && open < 1
        f.fig('r12', 'rider', {
          x: hx - 30, y: 6, view: 'side', face: 1, legs: st.legs, hold: ['knife.wet', null], grip: 2.8, marks: open > 0.3 ? ['gore'] : [],
          reach: [cut ? { x: hx - 2, y: B.hookY + 28 + open * 44 } : { x: hx - 18, y: -52 }, cut ? { x: hx - 4, y: B.hookY + 20 } : null],
        }, 6)
      }
    },
    pools: [...smear('barn', 1.0, 3.0, TUB_X - 20, B.hooks[1] + 10, 8), { set: 'barn', t: 7.2, x: B.hooks[1] + 4, y: 4, r: 28, grow: 3 }],
    sprays: [{ set: 'barn', t0: 7.0, x: B.hooks[1], y: -80, a: Math.PI / 2, spread: 0.6, v: 30, n: 34, seed: 71, floor: -18, dur: 1.6 }],
  },

  'rider.after': {
    // the one at the door takes a lamp and goes out; down the lane on his bike, fast, round the bend; the light stops
    // there, and goes out. Loin hears all of it
    shots: [S('barn', 2.6, 690, 0.7, 700, 0.7, 200), S('lane', 6.6, 300, 0.9, 740, 0.9, 200), LOIN_MED(4.0, 1.2, 350, 356), POST_FRONT(3.8, 1.0, 1.06)],
    owns: ['extras'],
    cue: 2.4,
    world: (f) => {
      const t = f.t
      if (f.set === 'barn') {
        if (t < 2.6) walker(f, 'r9', 'rider', [[0.3, B.door + 50, -4], [0.8, B.door + 46, -4], [2.4, 1090, -4]], { hold: [null, t > 0.6 ? 'lamp' : null] }, 1)
        return
      }
      if (f.set !== 'lane') return
      // down the lane on his bike with a lamp, fast, round the bend; the light stops there, and goes out
      const x = kf(t, [[2.6, L.gate + 10], [8.4, L.bend + 10]], (k) => k * k * (3 - 2 * k) * 0.3 + k * 0.7)
      if (t < 8.4) {
        riding(f, 'r9', 'rider', x, 8, 1, (t - 2.6) * 2.2, { hold: [null, 'lamp'], arms: [{ a: 1.15, b: 0.2 }, { a: 0.4, b: 0.6 }] })
        f.lamps.push({ x: x + 8, y: -34, r: 130, tint: [1.1, 0.86, 0.5], power: 1 })
      } else if (t < 8.7) f.lamps.push({ x: L.bend + 20, y: -18, r: 90, tint: [1.1, 0.86, 0.5], power: 1 - (t - 8.4) * 3.3 })
    },
    loin: (f) => (f.t > 9.2 ? { eyes: 'wide', mouth: 'scream', head: -0.2 + wobble(loopT(f), 3, 2.4) * 0.12, lean: 0.12 + wobble(loopT(f), 5, 2.8) * 0.1, legs: [{ a: 0.1 + wobble(loopT(f), 6, 2) * 0.2, b: 0.1 }, { a: -0.1 + wobble(loopT(f), 7, 2.2) * 0.2, b: 0.1 }] } : null),
  },

  'lamp.back': {
    shots: [S('lane', 4.4, 700, 0.9, 560, 0.9, 200), S('barn', 2.8, 690, 0.7, 690, 0.7, 200)],
    owns: ['extras', 'small'],
    cue: 0.8,
    world: (f) => {
      const t = f.t
      if (f.set === 'lane') {
        // a long while after: the lamp coming back up the lane from the bend, slowly, the bike alone
        if (t > 0.6) {
          const x = kf(t, [[0.6, L.bend + 10], [4.4, 420]], (k) => k)
          riding(f, 'r9', 'rider', x, 8, -1, (t - 0.6) * 0.8, { hold: [null, 'lamp'], arms: [{ a: 1.15, b: 0.2 }, { a: 0.4, b: 0.6 }], lean: 0.32 })
          f.lamps.push({ x: x - 8, y: -34, r: 120, tint: [1.1, 0.86, 0.5], power: Math.min(1, (t - 0.6) * 2) })
          // across the rack behind him, something small under sacking
          f.draw(8.1, () => placePic(f.v, smallPic(f.v.cam.z * 0.8), x + 14, -24, -Math.PI / 2, 0.5, 0.5))
        }
        return
      }
      const w = walker(f, 'r9', 'rider', [[4.4, 1010, -4], [5.0, 990, 10], [7.2, 840, 12]], { hold: [null, 'lamp'], arms: [{ a: 0.1, b: 0.2 }, { a: 0.3, b: 0.2 }] }, -1, 0.42, 28)
      f.draw(12.1, () => placePic(f.v, smallPic(f.v.cam.z * 0.8), w.x - 14, -46, 0, 0.5, 0))
      f.lamps.push({ x: w.x + 10, y: -40, r: 120, tint: [1.1, 0.86, 0.5], power: 0.6 })
    },
  },

  'lamp.hook': {
    shots: [S('barn', 3.4, 740, 1.1, 720, 1.1, 210), S('barn', 3.6, 650, 0.9, 700, 0.9, 204)],
    owns: ['extras', 'small'],
    cue: 2.0,
    world: (f) => {
      const t = f.t
      const hx = B.hooks[2]
      // up onto the last hook, without a word, and away
      const up = win(t, 1.6, 2.4)
      const on = t > 2.4
      const w = walker(f, 'r9', 'rider', [[0, 840, 12], [1.6, hx + 22, 8], [2.8, hx + 22, 8], [6.4, B.door + 50, -4]], {
        hold: [null, 'lamp'], reach: !on && t > 1.6 ? [{ x: hx - 4, y: -60 - up * 46 }, null] : [null, null],
      }, -1, 0.45, 30)
      if (on) f.draw(-6, () => onHook(f.v, hx, smallPic(f.v.cam.z), B.hookY + 6, RM ? 0 : Math.sin(f.T * 1.3) * 0.04 * Math.max(0, 1 - (t - 2.4) / 4)))
      else f.draw(12.1, () => placePic(f.v, smallPic(f.v.cam.z * 0.8), w.x - 18 + up * 4, -46 - up * 46, 0, 0.5, 0))
    },
    loin: (f) => (f.t > 2.4 ? { eyes: 'shut', head: 0.1, mouth: 'open' } : null),
  },

  'untidy': {
    shots: [S('barn', 3.8, 620, 1.0, 600, 1.02, 206)],
    owns: ['leader', 'extras'],
    cue: 1.0,
    world: (f) => {
      const t = f.t
      f.fig('r9', 'rider', { x: B.door + 50, y: -4, view: 'side', face: -1, ...standLimbs(f.T, RM), hold: [null, 'lamp'] }, -4)
      // he looks the three of them over, the last a long while, and turns away back to the stool
      const turn = win(t, 2.2, 2.6)
      walker(f, 'leader', 'leader', [[0, 536, 10], [2.4, 536, 10], [3.8, 470, 8]], { face: turn > 0.5 ? -1 : 1, head: blow(t, 1.4, 0.3, 0.6) * 0.15 - (1 - turn) * 0.1, hold: [null, 'gloves'] }, 1, 0.45, 34)
    },
  },
}

export { BLOOD }
