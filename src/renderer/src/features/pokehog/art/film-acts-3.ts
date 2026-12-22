// The night's film, last part: Barnaby at the plough, the rider he kills, his fight down the yard to the river and his
// drowning at the bend (seen from the post too, through the door, past his father); then the grey light, the iron at
// the forge and into Loin's shoulder, the tub kicked over, the handkerchief, and the riders going in the sunrise with
// their dead across a saddle, past the bike nobody looked at.

import { B, R, Y } from './film-sets'
import { BLOOD, burst, FIRE, kf, type Pose, RM, standLimbs, walkLimbs, wisps, wobble } from './film-kit'
import { type Act, DEAD, DOWN, type F, flood, GUARD, guard, holder, HOLDER, LIE, LOIN, PARKED, plough, postHolder, tiedBarnaby, TIED, TUB_OUT, tubOver } from './film-frame'
import { blow, bikeAt, DEF, loopT, pumps, riding, runner, S, struggleArms, swingArm, walker, win } from './film-moves'

const BB = DEF.barnaby!
const WATER = ['#c8d4dc', '#e8eef2', '#9aaab4'] as const
const SPARK = [FIRE.yellow, FIRE.white, FIRE.orange] as const

const LOIN_MED = (d: number, z = 1.2, x0 = 356, x1 = x0) => S('barn', d, x0, z, x1, z, 204)
const POST_FRONT = (d: number, z0 = 1.0, z1 = z0) => S('post', d, 0, z0, 0, z1, 200)

/** Someone in the river at depth row `d` (nearer is lower), `under` how far below the surface their feet are. */
function wading(f: F, id: string, who: string, x: number, d: number, under: number, o: Partial<Pose>): void {
  f.fig(id, who, { x, y: d + under, view: 'side', face: 1, cut: d + 1, wet: 1, ...o }, d)
  // the surface over them where they go in: a pale ripple either side and the dark of the water closing behind
  f.draw(d + 0.5, () => {
    const v = f.v, w = 16 + (f.T * 7 + x) % 3
    v.rect(x - w, d, w * 2, 1, '#b8c6d2')
    v.rect(x - w - 6, d + 1, 6, 1, '#7a8a9c')
    v.rect(x + w, d + 1, 6, 1, '#7a8a9c')
  })
}

/** The guard on his back where he fell, the share's cut across his throat. */
function deadGuard(f: F, twitch = 0, o: Partial<Pose> = {}): void {
  f.fig('dead', 'rider', {
    x: DEAD.x, y: DEAD.y + LIE, view: 'side', face: -1, rot: -Math.PI / 2 + twitch * 0.06, marks: ['throat', 'gore'],
    legs: [{ a: 0.3 + twitch * 0.35, b: 0.4 + twitch * 0.2 }, { a: 0.1 - twitch * 0.2, b: 0.2 }], arms: [{ a: 1.4 + twitch * 0.3, b: 0.3 }, { a: 0.8, b: 0.4 }], ...o,
  }, DEAD.y)
}

/** Where the iron goes: the front of Loin's near shoulder, below his jaw. */
const SHOULDER = { x: LOIN.x + 4, y: -26 } as const
/** Where the leader stands with it, at his side an arm's length off, facing him. */
const IRON_AT = LOIN.x + 72

/** The leader crouched on his heels in front of the post, facing Loin: `k` 0 stood to 1 down. */
function crouched(k: number, o: Partial<Pose> = {}): Pose {
  return { x: LOIN.x + 76, y: 8, view: 'side', face: -1, sit: k, seat: 3, legs: [{ a: 1.95 * k, b: 2.3 * k }, { a: 1.8 * k, b: 2.2 * k }], lean: 0.12 * k, ...o }
}

export const ACTS_3: Record<string, Act> = {
  'barnaby.yard': {
    // the yard, the barn's door lit at its end and Loin's screams coming out of it; Barnaby tied at the plough,
    // listening, straining at the rope at every one; the one set to watch him
    shots: [S('yard', 3.0, 300, 0.85, 560, 0.85, 200), S('yard', 4.0, 700, 1.15, 690, 1.18, 210), S('yard', 3.5, 640, 1.0, 660, 1.0, 206)],
    owns: [],
    cue: 2.4,
    world: (f) => {
      const t = f.t, lw = loopT(f)
      f.draw(-30, () => f.v.dith(Y.door, 0, Y.doorW, 30, FIRE.orange, 0.25))
      f.lamps.push({ x: Y.door + 29, y: -40, r: 150, tint: [1.0, 0.7, 0.4], power: 0.8 })
      const strain = Math.max(blow(t, 4.2, 0.4, 1.4), blow(t, 8.0, 0.4, 1.4))
      tiedBarnaby(f, 0, { head: -0.25 - strain * 0.15 + wobble(lw, 2, 0.6) * 0.04, lean: -0.08 - strain * 0.1, mouth: strain > 0.4 ? 'roar' : null, marks: ['brow'] })
      guard(f, { head: (RM ? 0 : Math.sin(f.T * 0.6) * 0.06), x: GUARD.x + (RM ? 0 : Math.sin(f.T * 0.35) * 4) })
    },
  },

  'barnaby.free': {
    shots: [S('yard', 3.6, 700, 1.2, 700, 1.2, 210), S('yard', 2.2, 660, 1.05, 660, 1.05, 206), S('yard', 2.4, 610, 1.2, 610, 1.2, 210), S('yard', 3.2, 380, 0.8, 470, 0.8, 200)],
    owns: ['plough'],
    cue: 2.0,
    contact: [[3.5, 4.6, 'barnaby', 'guard']],
    world: (f) => {
      const t = f.t
      f.lamps.push({ x: Y.door + 29, y: -40, r: 150, tint: [1.0, 0.7, 0.4], power: 0.6 })
      // the rope worked through on the share's edge; the share wrenched off its frame and across the guard's throat
      const free = t > 2.6
      const wrench = blow(t, 3.0, 0.3, 0.4)
      const up = win(t, 3.1, 3.5)
      const lunge = win(t, 3.6, 3.95)
      const hit = t > 3.95
      f.draw(-10, () => plough(f.v, Y.plough, false, 0, t > 3.0))
      if (!free) tiedBarnaby(f, (loopT(f) * 2.4) % 1, { x: TIED.x + 14, head: -0.2, marks: ['brow'] })
      else if (t < 3.1) tiedBarnaby(f, 0, { x: TIED.x + 14, arms: [{ a: 0.9, b: 0.3 }, { a: 0.8, b: 0.4 }], reach: [{ x: Y.plough + 12, y: -4 }, { x: Y.plough + 16, y: -4 }], lean: 0.3 + wrench * 0.2, marks: ['brow'] })
      else {
        const x = TIED.x + 14 - lunge * 26
        const roar = t > 5.2
        f.fig('barnaby', 'barnaby', {
          x, y: 8, view: 'side', face: -1, sink: 5.4 * (1 - up), lean: 0.25 + lunge * 0.2 - (hit ? 0.15 : 0) - (roar ? 0.1 + wobble(loopT(f), 4, 1.2) * 0.05 : 0), head: roar ? -0.35 : -0.1,
          legs: up < 1 ? [{ a: 1.4 * (1 - up), b: 0.3 * (1 - up) }, { a: 1.3 * (1 - up), b: 0.3 }] : t < 7 && t > 3.6 ? [{ a: 0.5 * lunge, b: 0.1 }, { a: -0.4 * lunge, b: 0.2 }] : standLimbs(f.T, RM).legs,
          arms: hit ? [{ a: -0.6 + (RM ? 0 : Math.sin(f.T * 2) * 0.2), b: 0.4 }, { a: 0.2 + (roar ? 0.8 : 0), b: 0.6 }] : [{ a: 2.4 - lunge * 1.8, b: 0.3 }, { a: 0.4, b: 0.5 }],
          hold: [hit ? 'share.wet' : 'share', null], grip: 1.2, mouth: roar ? 'roar' : hit ? 'open' : null, marks: hit ? ['brow', 'hands'] : ['brow'],
        }, 8)
      }
      // the guard: watching, coming at him as he gets up, opened across the throat, down on his back, kicking, still
      const fall = win(t, 4.5, 4.9)
      if (t < 4.5) {
        const st = standLimbs(f.T + 5, RM)
        const come = win(t, 3.0, 3.8)
        const clutch = hit ? win(t, 3.95, 4.15) : 0
        f.fig('guard', 'rider', {
          x: GUARD.x - 4 + come * 2 - clutch * 14, y: GUARD.y, view: 'side', face: 1, legs: st.legs, lean: -clutch * 0.3, marks: hit ? ['throat', 'gore'] : [],
          arms: hit ? [{ a: 2.0, b: 1.5 }, { a: 1.8, b: 1.6 }] : come > 0 ? [{ a: 1.2, b: 0.2 }, { a: 1.0, b: 0.3 }] : st.arms,
        }, GUARD.y)
      } else if (fall < 1) {
        f.fig('guard', 'rider', { x: GUARD.x - 4 - fall * 36, y: GUARD.y, view: 'side', face: 1, rot: -fall * 1.5, marks: ['throat', 'gore'], arms: [{ a: 2.0, b: 1.5 }, { a: 1.8, b: 1.6 }], legs: [{ a: fall * 0.8, b: 0.2 }, { a: fall * 0.5, b: 0.3 }] }, GUARD.y)
      } else {
        const tw = t < 7.4 ? (1 - win(t, 4.9, 7.4)) * wobble(loopT(f), 3, 4) : 0
        deadGuard(f, tw, { arms: t < 6 ? [{ a: 2.6, b: 1.4 }, { a: 2.4, b: 1.6 }] : undefined })
      }
      // the others coming out of the barn at a run, one after another
      if (t > 7.6) for (const [i, id] of ['r1', 'r2', 'r3'].entries()) if (t > 7.6 + i * 0.7) runner(f, id, 'rider', [[7.6 + i * 0.7, Y.door + 30, -2 + i * 6], [10.6 + i * 0.7, 540 - i * 60, 4 + i * 6]], {}, 1)
    },
    sprays: [
      ...pumps('yard', 3.97, 5, 0.55, GUARD.x - 4, -62, -0.3, 160, 12, 81),
      { set: 'yard', t0: 4.95, x: DEAD.x + 14, y: 4, a: -Math.PI / 2, spread: 1.2, v: 60, n: 30, seed: 88, floor: 14, dur: 2.4 },
    ],
    pools: [{ set: 'yard', t: 5.0, x: DEAD.x + 10, y: DEAD.y + 3, r: 36, grow: 3 }],
    shakes: [[3.0, 2, 0.2], [3.95, 5, 0.35]],
    flashes: [[3.95, '#ffffff', 0.08]],
  },

  'barnaby.fights': {
    // he runs, roaring; the first to reach him he turns on and opens with the share, the next he takes a club from on
    // the arm and puts the share into his side; the rest after him in a file to the water, and down on him at the bank
    shots: [S('yard', 2.4, 600, 1.0, 680, 1.0, 202), S('yard', 2.4, 760, 1.0, 880, 1.0, 202), LOIN_MED(1.6, 1.2), S('yard', 2.6, 1140, 1.0, 1200, 1.0, 202)],
    owns: [],
    cue: 1.0,
    contact: [[0.9, 1.6, 'barnaby', 'r1'], [2.9, 3.9, 'barnaby', 'r2'], [3.8, 4.1, 'r2', 'r3']],
    world: (f) => {
      const t = f.t
      if (f.set !== 'yard') return
      const keys = [[0, 560, 8], [0.9, 690, 10], [2.0, 690, 10], [2.9, 880, 12], [4.4, 880, 12], [7.4, 1240, 14], [8.2, 1270, 18]] as const
      const sw1 = win(t, 1.05, 1.35), sw2 = win(t, 3.3, 3.6)
      const turned = (t > 0.9 && t < 2.0) || (t > 2.9 && t < 4.4)
      const swing = t < 2.4 ? sw1 : sw2
      runner(f, 'barnaby', BB, keys, {
        mouth: 'roar', marks: ['brow', 'hands'], hold: [t < 4.4 ? 'share.wet' : null, null], grip: 1.2,
        face: turned ? -1 : 1, lean: turned ? 0.2 + swing * 0.25 : undefined,
        arms: turned ? [swingArm(swing), { a: 0.5, b: 0.8 }] : undefined,
      }, 1)
      const k1 = win(t, 1.3, 1.8)
      if (t < 1.3) runner(f, 'r1', 'rider', [[0, 440, 6], [0.95, 630, 8]], { reach: t > 0.8 ? [{ x: 676, y: -60 }, null] : [null, null] }, 1)
      else f.fig('r1', 'rider', { x: 630 - k1 * 22, y: 8 + k1 * 7, view: 'side', face: 1, rot: -k1 * 1.5, legs: [{ a: 0.6 * k1, b: 0.2 }, { a: 0.3, b: 0.4 * k1 }], arms: [{ a: 2.4 * k1, b: 0.4 }, { a: 2.0 * k1, b: 0.6 }], marks: ['bleed', 'throat'] }, 8)
      const k2 = win(t, 3.55, 4.1)
      if (t < 3.55) { if (t > 1.8) runner(f, 'r2', 'rider', [[1.8, 545, 14], [3.0, 820, 14]], {
        hold: ['club', null], grip: -0.4, arms: t > 3.0 ? [swingArm(win(t, 3.0, 3.4) * 0.6), { a: 0.2, b: 0.3 }] : undefined,
      }, 1) }
      else f.fig('r2', 'rider', { x: 820 - k2 * 34, y: 14, view: 'side', face: 1, rot: -k2 * 1.45, legs: [{ a: 0.8 * k2, b: 0.2 }, { a: 0.2, b: 0.6 * k2 }], arms: [{ a: 1.8, b: 1.2 }, { a: 1.6, b: 1.4 }], marks: ['gore'] }, 14)
      // the rest after him at a run, a body's length apart, and down on him at the water
      for (const [i, id] of ['r3', 'r4', 'r5', 'r6'].entries()) {
        const x0 = 300 - i * 62, end = 1150 - i * 62
        runner(f, id, 'rider', [[0.3, x0, 2 + i * 5], [7.6, end, 6 + i * 5], [8.4, end + 30, 10 + i * 5]], {}, 1)
      }
    },
    sprays: [
      { set: 'yard', t0: 1.32, x: 664, y: -60, a: Math.PI + 0.6, spread: 0.7, v: 120, n: 22, seed: 91, floor: 8 },
      { set: 'yard', t0: 3.58, x: 852, y: -40, a: Math.PI + 0.3, spread: 0.8, v: 110, n: 20, seed: 92, floor: 14 },
    ],
    shakes: [[1.32, 3, 0.25], [3.58, 3, 0.25]],
    loin: (f) => (f.set === 'barn' ? { head: -0.2 + wobble(loopT(f), 3, 2) * 0.06, eyes: 'wide', mouth: 'open', lean: 0.1 } : null),
  },

  'barnaby.river': {
    // four of them hold him under at the bend; he comes up, and up, and once throws one off; it takes a long time.
    // From the post: the holder turns Loin's head to the door with his fist, and there it is, past his father
    shots: [S('river', 3.6, 420, 1.0, 400, 1.05, 128), LOIN_MED(2.2, 1.2, 340, 350), S('pov', 2.6, 6, 1.25, 10, 1.3, 200), S('river', 4.6, 400, 1.05, 396, 1.08, 128)],
    owns: ['holder'],
    cue: 1.0,
    world: (f) => {
      const t = f.t, lw = loopT(f)
      // (6.8 is in the shot from the post, so the door shows him come up between them)
      const ups = [1.4, 3.6, 6.8, 8.2, 10.4]
      let up = 0
      for (const a of ups) up = Math.max(up, blow(t, a, 0.35, 0.9) * (a > 10 ? 0.5 : 1))
      const fight = 1 - win(t, 9.5, 12.6)
      if (f.set === 'barn') {
        // the fist in his bristles turns his head to the door and holds it there
        const turn = blow(t, 4.2, 0.3, 2.0)
        holder(f, turn, -0.3 * turn)
        return
      }
      if (f.set === 'post') { postHolder(f); return }
      const BX = 400, BD = 30
      if (f.set === 'pov') {
        // from the post: down the barn, through the door: the four of them in the water at the bend, and him between
        f.draw(10, () => {
          const v = f.v
          const y = -56
          for (const [i, dx] of [-26, -10, 22, 38].entries()) {
            const x = 6 + dx, push = RM ? 0 : Math.abs(Math.sin(t * 3 + i)) * 2
            v.rect(x - 3, y - 13 - (i % 2), 6, 13, '#0c0f18')
            v.rect(x - 2, y - 18 - (i % 2), 5, 5, '#3a3e48')
            v.line(x + (dx < 0 ? 3 : -3), y - 9, 6 + (dx < 0 ? -4 : 4), y - 3 + push, '#0c0f18', 2)
          }
          // his head and an arm, coming up out of it, going under again
          const rise = up * 13
          if (rise > 1) {
            // his brown head and the white of an eye, his arm up out of the water
            v.rect(1, y - rise - 1, 11, Math.min(10, rise + 1), '#1a120c')
            v.rect(2, y - rise, 9, Math.min(9, rise), '#8f6a4c')
            v.rect(2, y - rise, 9, 2, '#5a3e2a')
            v.rect(3, y - rise + 3, 2, 2, '#e8e4dc')
            if (rise > 5) v.line(11, y - 2, 16, y - rise - 7, '#8f6a4c', 2)
          }
          v.rect(-34, y - 1, 80, 2, '#a8bac8')
          burst(v, 6, y, (t * 1.7) % 0.6, WATER, 10, 36, 90, -Math.PI / 2, 2, 0.6)
        })
        return
      }
      // under, all of him, but when he comes up: his head below the surface (drawn only above it)
      const under = 104 - up * 94
      wading(f, 'barnaby', 'barnaby', BX, BD, under + (1 - fight) * 8, {
        face: -1, rot: up > 0.4 ? -0.05 : -0.25 * fight, lean: 0.05, head: up > 0.4 ? -0.05 : 0.3,
        arms: struggleArms(lw * 1.3, 2, fight), legs: [{ a: 0.4, b: 0.2 }, { a: -0.3, b: 0.4 }], mouth: up > 0.4 ? 'open' : null, eyes: up > 0.4 ? 'wide' : null, marks: ['brow', 'hands', 'wet'],
      })
      // the four round him, an arm's length off, their hands on his head and his back
      const thrown = win(t, 5.0, 5.5) - win(t, 6.4, 7.2)
      const hold = { x: BX - 4, y: BD - 34 + up * 24 }
      const spots: [string, number, number, 1 | -1][] = [['r3', BX - 166, 22, 1], ['r4', BX + 166, 20, -1], ['r5', BX - 86, 6, 1], ['r6', BX + 86, 4, -1]]
      for (const [i, [id, x, d, face]] of spots.entries()) {
        const off = id === 'r4' ? thrown : 0
        const push = Math.abs(wobble(lw, 5 + i, 2.6)) * fight
        const near = id === 'r5' || id === 'r6'
        wading(f, id, 'rider', x + off * 30, d, 30 + off * 18, {
          face, lean: 0.25 + push * 0.12 - off * 0.8, rot: -off * 0.9 * face,
          reach: off > 0.3 ? [null, null] : near ? [{ x: hold.x + face * -6, y: hold.y - push * 3 }, { x: hold.x + face * -10, y: hold.y + 4 }] : [{ x: BX - face * 30, y: BD - 6 - push * 3 }, { x: BX - face * 34, y: BD - 2 }],
        })
      }
      f.draw(60, () => {
        const v = f.v
        for (const a of ups) burst(v, BX, BD - 2, t - a, WATER, 20, 90, Math.round(a * 10), -Math.PI / 2, 2.4, 0.7)
        burst(v, BX + 124, 20, t - 5.2, WATER, 26, 100, 93, -Math.PI / 2, 2.4, 0.7)
        if (fight > 0.1) for (let k = 0; k < 9; k++) burst(v, BX - 20 + ((k * 17) % 40), BD - 2, (t + k * 0.37) % 0.7, WATER, 5, 50, 100 + k, -Math.PI / 2, 2, 0.5 * fight)
        v.dith(BX - 70, BD - 4, 140, 8, '#9aaab4', 0.3 * Math.max(0.2, fight))
      })
    },
    loin: (f) => (f.set === 'barn' ? { head: -0.18 - blow(f.t, 4.2, 0.3, 2.0) * 0.2, eyes: 'wide', mouth: 'scream', lean: 0.12 + wobble(loopT(f), 7, 3) * 0.1 } : null),
    shakes: [[5.05, 2, 0.2]],
  },

  'river.after': {
    // face down, carried off round the bend by the current; they wade out of it, slowly, and up the bank
    shots: [S('river', 5.0, 400, 0.95, 440, 0.95, 132), S('river', 3.6, 300, 0.95, 240, 0.95, 132)],
    owns: [],
    cue: 2.0,
    world: (f) => {
      const t = f.t
      const x = kf(t, [[0, 400], [16, R.w + 80]], (k) => k)
      wading(f, 'barnaby', 'barnaby', x, 28, 20, { face: 1, rot: Math.PI / 2 + (RM ? 0 : Math.sin(f.T * 0.8) * 0.04), arms: [{ a: 2.6, b: 0.2 }, { a: 2.4, b: 0.3 }], legs: [{ a: 0.1, b: 0.1 }, { a: -0.1, b: 0.2 }], marks: ['wet', 'brow'], eyes: 'shut' })
      // the four, in a line as they stood round him, the same pace, so none comes past another
      for (const [i, id] of ['r3', 'r5', 'r6', 'r4'].entries()) {
        const x0 = [234, 314, 486, 566][i]!, d0 = [22, 6, 4, 20][i]!
        const xs = x0 - 52 * Math.max(0, t - 0.6)
        const under = 30 * Math.max(0, Math.min(1, (xs - R.edge + 20) / 60))
        const moving = t > 0.6
        f.fig(id, 'rider', { x: xs, y: d0 + under, view: 'side', face: -1, cut: under > 0 ? d0 + 1 : undefined, ...(moving ? walkLimbs(t * 1.2 + i * 0.3, 0.4) : standLimbs(f.T + i, RM)), wet: 1 }, d0)
      }
      f.draw(29, () => f.v.dith(x - 30, 27, 60, 3, '#9aaab4', 0.3))
    },
  },

  'iron.walk': {
    // in through the grey door and down the barn, round behind the post, to the forge; an iron out of the coals,
    // white at the tip
    shots: [S('barn', 2.4, 700, 0.75, 660, 0.75, 200), S('barn', 2.0, 260, 1.0, 200, 1.0, 204), S('barn', 2.2, 150, 1.2, 150, 1.2, 210)],
    owns: ['leader', 'extras'],
    cue: 1.0,
    world: (f) => {
      const t = f.t
      const keys = [[0, 1010, -4], [0.6, 990, 12], [2.4, 640, 14], [2.4, 236, 8], [4.4, 116, 8]] as const
      const pull = win(t, 4.6, 5.2)
      if (t < 4.4) walker(f, 'leader', 'leader', keys, { hold: [null, 'gloves'] }, -1, 0.45, 34)
      else f.fig('leader', 'leader', { x: 116, y: 8, view: 'side', face: -1, ...standLimbs(f.T, RM), lean: 0.2 - pull * 0.1, reach: [{ x: 104 - pull * 4 + (pull > 0 ? 8 : 0), y: -52 + pull * 4 }, null], hold: [pull > 0.3 ? 'iron.hot' : null, null], grip: pull > 0.3 ? 2.4 : 0 }, 8)
      if (t > 4.9) f.draw(60, () => burst(f.v, 84, -50, (t - 4.9) % 0.8, SPARK, 16, 70, 101, -Math.PI / 2, 1.6, 0.8))
    },
  },

  'iron': {
    // the iron carried down the barn behind the post and round to Loin's side; held up for him to see; then into his
    // shoulder, at arm's length, and held there while he screams
    shots: [S('barn', 3.6, 200, 1.0, 330, 1.0, 204), S('barn', 4.2, 372, 1.25, 376, 1.3, 210), POST_FRONT(3.7, 1.04, 1.1)],
    owns: ['leader'],
    cue: 1.0,
    world: (f) => {
      const t = f.t
      const PRESS = 5.0
      const press = win(t, PRESS - 0.3, PRESS)
      const on = t > PRESS
      if (f.set === 'post') {
        // face on: the leader at his side, the iron's white end on his shoulder, the smoke off it
        f.fig('leader', 'leader', { x: 66, y: -4, view: 'side', face: -1, lean: 0.06 + (RM ? 0 : wobble(f.t, 3, 2) * 0.02), legs: standLimbs(f.T, RM).legs, hold: ['iron.hot', null], aim: { x: 14, y: -28 }, reach: [{ x: 42, y: -30 }, { x: 48, y: -27 }] }, -4)
        f.draw(70, () => wisps(f.v, 10, -32, 14, 80, f.T, '#c8c4bc', 10, 0.8))
        return
      }
      // (behind the post and the holder, at the back of the barn, then forward to Loin's side)
      const keys = [[0, 116, 8], [1.0, 200, -30], [2.6, 400, -36], [3.6, IRON_AT, 6]] as const
      const lift = win(t, 3.6, 4.2)
      walker(f, 'leader', 'leader', keys, {
        face: t > 3.4 ? -1 : undefined, lean: on ? 0.08 + (RM ? 0 : wobble(f.t, 3, 2) * 0.03) : 0.02, hold: ['iron.hot', null], grip: 1.5,
        aim: t > 3.6 ? { x: SHOULDER.x, y: SHOULDER.y - (1 - press) * 30 * (1 - lift * 0.4) } : undefined,
        reach: t > 3.6 ? [{ x: SHOULDER.x + 30 - press * 6, y: SHOULDER.y + 2 - (1 - press) * 26 * lift }, { x: SHOULDER.x + 36 - press * 4, y: SHOULDER.y + 6 - (1 - press) * 22 * lift }] : [null, null],
      }, 1, 0.45, 34)
      if (on) f.draw(70, () => {
        const v = f.v
        wisps(v, SHOULDER.x - 6, SHOULDER.y - 2, 14, 70, f.T, '#c8c4bc', 10, 0.8)
        burst(v, SHOULDER.x, SHOULDER.y, (t - PRESS) % 0.5, SPARK, 8, 50, 111, -Math.PI / 2, 2.6, 0.5)
      })
    },
    loin: (f) => {
      const t = f.t, lw = loopT(f)
      if (t < 5.0) return { eyes: t > 3.8 ? 'wide' : null, head: -0.12 + (t > 4 ? wobble(lw, 1, 3) * 0.06 : 0), lean: t > 4 ? -0.06 : 0 }
      return { mouth: 'scream', eyes: 'shut', head: -0.3 + wobble(lw, 1, 4) * 0.08, lean: -0.06 + wobble(lw, 2, 4.4) * 0.06, legs: [{ a: 0.3 + wobble(lw, 3, 3) * 0.3, b: 0.5 }, { a: -0.2 + wobble(lw, 4, 3) * 0.3, b: 0.4 }] }
    },
    shakes: [[5.0, 4, 0.5]],
    flashes: [[5.0, '#ffffff', 0.1]],
  },

  'iron.hold': {
    shots: [POST_FRONT(4.0, 1.0, 1.06), S('barn', 3.0, 378, 1.25, 384, 1.28, 210)],
    owns: ['leader', 'holder'],
    cue: 0.5,
    world: (f) => {
      if (f.set === 'post') {
        // face on: the holder behind the post with his head in his fist, the leader at his side with the iron's white end
        // held on his shoulder at arm's length, the smoke off it
        postHolder(f)
        f.fig('leader', 'leader', { x: 66, y: -4, view: 'side', face: -1, lean: 0.06 + (RM ? 0 : wobble(f.t, 3, 2) * 0.02), legs: standLimbs(f.T, RM).legs, hold: ['iron.hot', null], aim: { x: 14, y: -28 }, reach: [{ x: 42, y: -30 }, { x: 48, y: -27 }] }, -4)
        f.draw(70, () => wisps(f.v, 10, -32, 14, 80, f.T, '#c8c4bc', 10, 0.8))
        return
      }
      holder(f)
      f.fig('leader', 'leader', { x: IRON_AT, y: 6, view: 'side', face: -1, lean: 0.08 + (RM ? 0 : wobble(f.t, 3, 2) * 0.03), legs: standLimbs(f.T, RM).legs, hold: ['iron.hot', null], grip: 1.5, aim: SHOULDER, reach: [{ x: SHOULDER.x + 24, y: SHOULDER.y + 2 }, { x: SHOULDER.x + 32, y: SHOULDER.y + 6 }] }, 6)
      f.draw(70, () => wisps(f.v, SHOULDER.x - 6, SHOULDER.y - 2, 14, 70, f.T, '#c8c4bc', 10, 0.8))
    },
    loin: (f) => {
      const lw = loopT(f)
      const hoarse = win(f.t, 1.5, 6)
      return { mouth: hoarse < 0.8 ? 'scream' : 'open', eyes: 'shut', head: -0.3 + hoarse * 0.5 + wobble(lw, 1, 3) * 0.06, lean: wobble(lw, 2, 3) * 0.08 * (1 - hoarse), sink: hoarse * 1.2, legs: [{ a: 0.12, b: hoarse * 0.4 }, { a: -0.12, b: hoarse * 0.4 }] }
    },
  },

  'branded': {
    shots: [S('barn', 1.8, 370, 1.2, 370, 1.2, 208), S('barn', 2.4, 780, 0.85, 780, 0.85, 202)],
    owns: ['leader', 'tub'],
    world: (f) => {
      const t = f.t
      // the iron off, the mark smoking; and the tub kicked over across the fire, the water across the floor
      const off = win(t, 0.2, 0.6)
      f.fig('leader', 'leader', { x: IRON_AT + 6 + off * 10, y: 6, view: 'side', face: -1, ...standLimbs(f.T, RM), hold: ['iron', null], grip: 1.5, reach: off < 1 ? [{ x: SHOULDER.x + 24 + off * 20, y: SHOULDER.y + off * 10 }, null] : [null, null] }, 6)
      f.draw(70, () => wisps(f.v, SHOULDER.x - 4, SHOULDER.y - 2, 8, 50, f.T, '#c8c4bc', 6, 0.6))
      const kick = blow(t, 2.4, 0.3, 0.5)
      const over = win(t, 2.45, 2.85)
      f.fig('r11', 'rider', { x: B.tub - 66, y: 6, view: 'side', face: 1, lean: -0.2 * kick, legs: [{ a: 1.4 * kick, b: 0.2 }, { a: -0.1, b: 0 }], arms: [{ a: -0.4 * kick, b: 0.3 }, { a: 0.4, b: 0.3 }] }, 6)
      f.fig('r12', 'rider', { x: B.tub + 66, y: -6, view: 'side', face: -1, ...standLimbs(f.T + 2, RM) }, -6)
      f.draw(-3, () => {
        const v = f.v
        flood(v, win(t, 2.7, 4.2))
        const g = v.g
        // the tub going over on its far edge
        g.save()
        const px = v.X(B.tub + B.tubW / 2), py = v.Y(-14)
        g.translate(px, py)
        g.rotate(over * Math.PI / 2)
        g.translate(-px, -py)
        if (over < 1) {
          v.rect(B.tub - B.tubW / 2, -60, B.tubW, 46, '#6a4a2a')
          for (let k = 0; k < B.tubW; k += 7) v.rect(B.tub - B.tubW / 2 + k, -60, 1, 46, '#4a3018')
        }
        g.restore()
        if (over >= 1) tubOver(v, B.tub - 20, 0)
      })
      f.draw(70, () => wisps(f.v, B.tub - 50, -10, 100, 120, f.T, '#d8d4cc', 24, t > 2.6 ? 0.9 * (1 - win(t, 3.2, 10)) + 0.2 : 0))
    },
    loin: () => ({ eyes: 'shut', head: 0.35, lean: 0.12, mouth: 'open', sink: 1.2 }),
    shakes: [[2.6, 2, 0.3]],
  },

  'handkerchief': {
    // he puts the iron down on the boards, crouches on his heels in front of the post and wipes Loin's face with his own
    // handkerchief, the blood and the spit and the rest, taking his time; then talks to him, low, close, a hand on his
    // own knee, and once on Loin's cheek
    shots: [S('barn', 5.6, 376, 1.2, 382, 1.25, 210), POST_FRONT(4.6, 1.02, 1.08), S('barn', 4.8, 392, 1.3, 386, 1.32, 212), S('barn', 5.6, 380, 1.05, 372, 1.0, 206)],
    owns: ['leader'],
    cue: 2.0,
    world: (f) => {
      const t = f.t, T = f.T
      const down = win(t, 1.0, 1.8)
      const wipe = t > 2.0 && t < 8.4
      const w = RM ? 0 : Math.sin(t * 5)
      const pat = t > 15.6 && t < 17.6
      const lean = win(t, 14.2, 14.8) * 0.06 + win(t, 17.0, 17.4) * 0.04
      if (f.set === 'post') {
        // over his shoulder, crouched low in front of the post, his arm up with the white cloth to Loin's face
        f.fig('leader', 'leader', { x: 64, y: 62, view: 'back', face: 1, sink: 7, scale: 1.2, head: lean * 2, arms: [{ a: 0.6, b: 0.8 }, { a: wipe ? 1.9 + w * 0.15 : 0.6, b: wipe ? 1.2 : 0.8 }], reach: [null, wipe ? { x: 8 + w * 4, y: -52 + w * 2 } : null], hold: [null, 'hanky'] }, 62)
        return
      }
      // the iron on the floor where he put it down
      if (t > 0.8) f.draw(7, () => { f.v.line(LOIN.x + 96, 6, LOIN.x + 126, 2, '#4a4e58', 2); f.v.rect(LOIN.x + 94, 4, 4, 3, '#e8a040') })
      const stand = { x: LOIN.x + 76, y: 8, view: 'side' as const, face: -1 as const }
      const arms: [{ a: number; b: number }, { a: number; b: number }] = [{ a: 0.9, b: 1.0 }, { a: 0.7, b: 1.2 }]
      if (t < 1.0) walker(f, 'leader', 'leader', [[0, IRON_AT + 10, 6], [0.8, stand.x, 8]], { hold: [t < 0.6 ? 'iron' : null, null], grip: 1.5 }, -1, 0.45, 34)
      else f.fig('leader', 'leader', crouched(down, {
        ...stand, lean: 0.12 * down + lean, head: 0.02 + (RM ? 0 : Math.sin(T * 0.7) * 0.03), arms,
        hold: [t > 1.4 ? 'hanky' : null, null], grip: 0.4,
        reach: wipe ? [{ x: LOIN.x + 22 + w * 3, y: -52 + w * 4 }, null] : pat ? [{ x: LOIN.x + 22, y: -54 }, null] : [{ x: stand.x - 8, y: -14 }, null],
      }), 8)
    },
    loin: (f) => {
      const wipe = f.t > 2.0 && f.t < 8.4
      return { eyes: 'shut', head: 0.02 + (wipe && !RM ? Math.sin(f.t * 5) * 0.04 : 0), lean: 0.02, sink: 1.2, mouth: null }
    },
  },

  'riders.go': {
    // up off his heels, the gloves back on a finger at a time; the holder lets go. Out in the yard in the sunrise
    // the rest of them are on their bikes already, in a line down the yard, the dead one across the back of a saddle;
    // he comes out to his bike, the holder after him to his, and they ride away in file, no hurry, every one of them
    shots: [S('barn', 3.2, 390, 1.15, 386, 1.15, 208), S('yard', 4.4, 300, 0.95, 380, 0.95, 202), S('yard', 6.4, 500, 0.85, 1000, 0.85, 200)],
    owns: ['leader', 'holder', 'bikes', 'dead', 'tub'],
    cue: 1.0,
    world: (f) => {
      const t = f.t
      if (f.set === 'barn') {
        const up = win(t, 0, 0.8)
        const fingers = win(t, 0.9, 3.0)
        const pull = RM ? 0.5 : (fingers * 5) % 1
        f.fig('leader', 'leader', crouched(1 - up, { reach: fingers > 0 && fingers < 1 ? [{ x: LOIN.x + 50 + pull * 3, y: -52 - pull * 3 }, { x: LOIN.x + 52, y: -48 }] : [null, null] }), 8)
        // the holder lets go of his head and steps back
        const off = win(t, 1.2, 1.6)
        if (off < 1) holder(f, 0, off * 0.4)
        else f.fig('holder', 'rider', { x: HOLDER.x - win(t, 1.6, 2.6) * 30, y: HOLDER.y, view: 'side', face: -1, ...walkLimbs(t * 1.4) }, HOLDER.y)
        f.draw(-2, () => { flood(f.v, 1); tubOver(f.v, B.tub - 20, 0) })
        return
      }
      f.draw(-9, () => tubOver(f.v, TUB_OUT, 0))
      // everyone rides off together, the front of the line first, the gaps only opening
      const go = (i: number) => {
        const t0 = 6.8 + (PARKED.length - 1 - i) * 0.22
        const d = Math.max(0, t - t0)
        return { d: 34 * d + 9 * d * d, moving: d > 0, crank: d * 1.4 }
      }
      for (const [i, bx] of PARKED.entries()) {
        if (i === DOWN) continue
        const g = go(i)
        const x = bx + g.d
        if (x > Y.w + 120) continue
        const y = 8
        if (i === 0 || i === 1) {
          // the holder's (nearest the door) and the leader's: they walk out to them, the leader first
          const who = i === 1 ? 'leader' : 'rider', id = i === 1 ? 'leader' : 'holder'
          const t0 = i === 1 ? 3.6 : 5.0
          const mount = t0 + 1.8
          if (t < mount) {
            f.draw(y - 0.1, () => bikeAt(f.v, bx, y, 1, true))
            if (t > t0) walker(f, id, who, [[t0, Y.door + 30, 2], [mount - 0.2, bx - 10, y]], i === 1 ? { hold: [null, 'gloves'] } : {}, 1, 0.45, i === 1 ? 34 : 30)
            continue
          }
          riding(f, id, who, x, y, 1, g.crank, i === 1 ? { lean: 0.3, scale: 0.86 } : {})
          continue
        }
        riding(f, `g${i}`, 'rider', x, y, 1, g.crank, { lean: g.moving ? 0.42 : 0.3 })
        if (i === 9) {
          // the dead one over the back of this one's bike, face down, his arms and legs hanging
          f.fig('dead', 'rider', { x: x - 20, y: -30, view: 'side', face: -1, rot: -1.45, lean: 0.6, marks: ['throat', 'gore'], legs: [{ a: 0.1, b: 0.5 }, { a: 0.1, b: 0.6 }], arms: [{ a: -0.3, b: 0.2 }, { a: -0.4, b: 0.2 }], eyes: 'shut' }, y + 0.2)
        }
      }
    },
  },

  'crate': {
    shots: [S('yard', 5.4, 230, 1.0, 222, 1.3, 200, 214)],
    owns: ['bikes'],
    cue: 1.6,
    world: () => { /* the bike against the barn in the sun, the crate on its back */ },
  },
}

export { BLOOD }
