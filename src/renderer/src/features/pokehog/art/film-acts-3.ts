// The night's film, last part: Barnaby at the plough, the rider he kills, his fight down the yard to the river and his
// drowning at the bend (seen from the post too, through the door, past his father); then the grey light, the iron at
// the forge and into Loin's shoulder, the tub kicked over, the handkerchief, and the riders going in the sunrise with
// their dead across a saddle, past the bike nobody looked at.

import { B, R, Y } from './film-sets'
import { BLOOD, burst, FIRE, kf, type Pose, RM, standLimbs, wisps, wobble } from './film-kit'
import { type Act, DEAD, type F, flood, GUARD, guard, LIE, LOIN, PARKED, plough, tiedBarnaby, TIED, TUB_OUT, tubOver } from './film-frame'
import { blow, bikeAt, DEF, loopT, pumps, riding, runner, S, struggleArms, swingArm, walker, win } from './film-moves'

const BB = DEF.barnaby!
const WATER = ['#c8d4dc', '#e8eef2', '#9aaab4'] as const
const SPARK = [FIRE.yellow, FIRE.white, FIRE.orange] as const

const LOIN_MED = (d: number, z = 1.2) => S('barn', d, 356, z, 356, z, 204)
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

/** The leader with the iron: where he holds it on Loin's shoulder. */
const SHOULDER = { x: LOIN.x + 2, y: -50 } as const

export const ACTS_3: Record<string, Act> = {
  'barnaby.yard': {
    shots: [S('yard', 3.2, 300, 0.85, 560, 0.85, 200), S('yard', 2.8, 690, 1.15, 690, 1.15, 210)],
    owns: [],
    world: (f) => {
      // the barn's door lit at the end of the yard, Loin's screams coming out of it; Barnaby tied at the plough, listening
      f.draw(-30, () => f.v.dith(Y.door, 0, Y.doorW, 30, FIRE.orange, 0.25))
      f.lamps.push({ x: Y.door + 29, y: -40, r: 150, tint: [1.0, 0.7, 0.4], power: 0.8 })
      const strain = blow(f.t, 4.2, 0.4, 1.4)
      tiedBarnaby(f, 0, { head: -0.25 - strain * 0.15, lean: -0.08 - strain * 0.1, mouth: strain > 0.4 ? 'roar' : null, marks: ['brow'] })
      guard(f, { head: (RM ? 0 : Math.sin(f.T * 0.6) * 0.06) })
    },
  },

  'barnaby.free': {
    shots: [S('yard', 3.0, 700, 1.2, 700, 1.2, 210), S('yard', 2.2, 660, 1.05, 660, 1.05, 206), S('yard', 2.0, 610, 1.2, 610, 1.2, 210), S('yard', 1.8, 380, 0.8, 440, 0.8, 200)],
    owns: ['plough'],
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
        f.fig('barnaby', 'barnaby', {
          x, y: 8, view: 'side', face: -1, sink: 5.4 * (1 - up), lean: 0.25 + lunge * 0.2 - (hit ? 0.15 : 0), head: -0.1,
          legs: up < 1 ? [{ a: 1.4 * (1 - up), b: 0.3 * (1 - up) }, { a: 1.3 * (1 - up), b: 0.3 }] : t < 7 && t > 3.6 ? [{ a: 0.5 * lunge, b: 0.1 }, { a: -0.4 * lunge, b: 0.2 }] : standLimbs(f.T, RM).legs,
          arms: hit ? [{ a: -0.6 + (RM ? 0 : Math.sin(f.T * 2) * 0.05), b: 0.4 }, { a: 0.2, b: 0.6 }] : [{ a: 2.4 - lunge * 1.8, b: 0.3 }, { a: 0.4, b: 0.5 }],
          hold: [hit ? 'share.wet' : 'share', null], grip: 1.2, mouth: t > 5.2 ? 'roar' : hit ? 'open' : null, marks: hit ? ['brow', 'hands'] : ['brow'],
        }, 8)
      }
      // the guard: watching, coming at him as he gets up, opened across the throat, down on his back, kicking, still
      const fall = win(t, 4.5, 4.9)
      if (t < 4.5) {
        const st = standLimbs(f.T + 5, RM)
        const come = win(t, 3.0, 3.8)
        const clutch = hit ? win(t, 3.95, 4.15) : 0
        f.fig('guard', 'rider', {
          x: GUARD.x - 6 + come * 4 - clutch * 14, y: GUARD.y, view: 'side', face: 1, legs: st.legs, lean: -clutch * 0.3, marks: hit ? ['throat', 'gore'] : [],
          arms: hit ? [{ a: 2.0, b: 1.5 }, { a: 1.8, b: 1.6 }] : come > 0 ? [{ a: 1.2, b: 0.2 }, { a: 1.0, b: 0.3 }] : st.arms,
        }, GUARD.y)
      } else if (fall < 1) {
        f.fig('guard', 'rider', { x: GUARD.x - 14 - fall * 30, y: GUARD.y, view: 'side', face: 1, rot: -fall * 1.5, marks: ['throat', 'gore'], arms: [{ a: 2.0, b: 1.5 }, { a: 1.8, b: 1.6 }], legs: [{ a: fall * 0.8, b: 0.2 }, { a: fall * 0.5, b: 0.3 }] }, GUARD.y)
      } else {
        const tw = t < 7.4 ? (1 - win(t, 4.9, 7.4)) * wobble(loopT(f), 3, 4) : 0
        deadGuard(f, tw, { arms: t < 6 ? [{ a: 2.6, b: 1.4 }, { a: 2.4, b: 1.6 }] : undefined })
      }
      // the others coming out of the barn at a run
      if (t > 7.0) for (const [i, id] of ['r1', 'r2', 'r3'].entries()) runner(f, id, 'rider', [[7.0 + i * 0.3, Y.door + 30, -2 + i * 6], [10 + i * 0.3, 520 - i * 30, 4 + i * 6]], {}, 1)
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
    shots: [S('yard', 2.4, 600, 1.0, 680, 1.0, 202), S('yard', 2.4, 760, 1.0, 880, 1.0, 202), LOIN_MED(1.2, 1.2), S('yard', 2.2, 1150, 1.0, 1200, 1.0, 202)],
    owns: [],
    world: (f) => {
      const t = f.t
      if (f.set !== 'yard') return
      // he runs, roaring; the first to reach him he turns on and opens with the share, the next he throws down; at
      // the bank four of them get him
      const keys = [[0, 560, 8], [0.9, 690, 10], [2.0, 690, 10], [2.9, 880, 12], [4.4, 880, 12], [7.4, 1240, 14], [8.2, 1270, 18]] as const
      const sw1 = win(t, 1.05, 1.35), sw2 = win(t, 3.3, 3.6)
      const turned = (t > 0.9 && t < 2.0) || (t > 2.9 && t < 4.4)
      const swing = t < 2.4 ? sw1 : sw2
      runner(f, 'barnaby', BB, keys, {
        mouth: 'roar', marks: ['brow', 'hands'], hold: [t < 4.4 ? 'share.wet' : null, null], grip: 1.2,
        face: turned ? -1 : 1, lean: turned ? 0.2 + swing * 0.25 : undefined,
        arms: turned ? [swingArm(swing), { a: 0.5, b: 0.8 }] : undefined,
      }, 1)
      // the first: up behind him, a hand out for his collar; the share across his face, and he goes over backwards
      const k1 = win(t, 1.3, 1.8)
      if (t < 1.3) runner(f, 'r1', 'rider', [[0, 440, 6], [0.95, 650, 8]], { reach: t > 0.8 ? [{ x: 676, y: -60 }, null] : [null, null] }, 1)
      else f.fig('r1', 'rider', { x: 650 - k1 * 22, y: 8, view: 'side', face: 1, rot: -k1 * 1.5, legs: [{ a: 0.6 * k1, b: 0.2 }, { a: 0.3, b: 0.4 * k1 }], arms: [{ a: 2.4 * k1, b: 0.4 }, { a: 2.0 * k1, b: 0.6 }], marks: ['bleed', 'throat'] }, 8)
      // the second: at him with a club, which he takes on the arm, and the share into his side; thrown down
      const k2 = win(t, 3.55, 4.1)
      if (t < 3.55) runner(f, 'r2', 'rider', [[0.4, 300, 14], [3.0, 840, 14]], {
        hold: ['club', null], grip: -0.4, arms: t > 3.0 ? [swingArm(win(t, 3.0, 3.4) * 0.6), { a: 0.2, b: 0.3 }] : undefined,
      }, 1)
      else f.fig('r2', 'rider', { x: 840 - k2 * 34, y: 14, view: 'side', face: 1, rot: -k2 * 1.45, legs: [{ a: 0.8 * k2, b: 0.2 }, { a: 0.2, b: 0.6 * k2 }], arms: [{ a: 1.8, b: 1.2 }, { a: 1.6, b: 1.4 }], marks: ['gore'] }, 14)
      // the rest after him at a run, and down on him at the water
      for (const [i, id] of ['r3', 'r4', 'r5', 'r6'].entries()) {
        const t0 = 0.3 + i * 0.25
        const end = 1180 - i * 20
        runner(f, id, 'rider', [[t0, 360 - i * 40, 2 + i * 5], [7.6 + i * 0.1, end, 6 + i * 5], [8.4, end + 40, 10 + i * 5]], {}, 1)
      }
    },
    sprays: [
      { set: 'yard', t0: 1.32, x: 664, y: -60, a: Math.PI + 0.6, spread: 0.7, v: 120, n: 22, seed: 91, floor: 8 },
      { set: 'yard', t0: 3.58, x: 852, y: -40, a: Math.PI + 0.3, spread: 0.8, v: 110, n: 20, seed: 92, floor: 14 },
    ],
    shakes: [[1.32, 3, 0.25], [3.58, 3, 0.25]],
    loin: (f) => (f.set === 'barn' ? { head: -0.2, eyes: 'wide', mouth: 'open', lean: 0.1 } : null),
  },

  'barnaby.river': {
    shots: [S('river', 3.2, 420, 1.0, 400, 1.05, 128), LOIN_MED(0.8, 1.2), S('pov', 1.6, 0, 1.0, 0, 1.0, 200), S('river', 4.0, 400, 1.05, 400, 1.05, 128)],
    owns: [],
    world: (f) => {
      const t = f.t, lw = loopT(f)
      if (f.set === 'barn') return
      // four of them hold him under at the bend; he comes up, and up, and once throws one off; it takes a long time
      const ups = [1.4, 3.6, 8.2]
      let up = 0
      for (const a of ups) up = Math.max(up, blow(t, a, 0.35, 0.9))
      const fight = 1 - win(t, 9.5, 16)
      const BX = 400, BD = 30
      if (f.set === 'pov') {
        // from the post: down the barn, through the door, past his father: small, the four of them in the water
        f.draw(10, () => {
          const v = f.v
          for (const [i, dx] of [-16, -4, 8, 20].entries()) {
            const y = -56, x = 10 + dx
            v.rect(x - 2, y - 9 - (i % 2), 4, 9, '#0c0f18')
            v.rect(x - 1, y - 12 - (i % 2), 3, 3, '#4a4e58')
          }
          const bob = up > 0.3 ? 4 : 0
          v.rect(12, -58 - bob, 3, 2 + bob, '#8f6a4c')
          burst(v, 13, -57, (t * 1.7) % 0.6, WATER, 8, 30, 90, -Math.PI / 2, 2, 0.6)
        })
        return
      }
      // under, all of him, but when he comes up
      const under = 50 - up * 44
      wading(f, 'barnaby', 'barnaby', BX, BD, under + (1 - fight) * 6, {
        face: -1, rot: up > 0.4 ? -0.1 : -0.9 * fight - 0.2, lean: 0.1, head: up > 0.4 ? -0.4 : 0.3,
        arms: struggleArms(lw * 1.3, 2, fight), legs: [{ a: 0.4, b: 0.2 }, { a: -0.3, b: 0.4 }], mouth: up > 0.4 ? 'open' : null, eyes: up > 0.4 ? 'wide' : null, marks: ['brow', 'hands', 'wet'],
      })
      // the four round him: behind him, their hands on his head and his back
      const thrown = win(t, 5.0, 5.5) - win(t, 6.4, 7.2)
      const hold = { x: BX - 4, y: BD - 30 + up * 22 }
      const spots: [string, number, number, 1 | -1][] = [['r3', BX - 96, 22, 1], ['r4', BX + 92, 20, -1], ['r5', BX - 52, 6, 1], ['r6', BX + 50, 4, -1]]
      for (const [i, [id, x, d, face]] of spots.entries()) {
        const off = id === 'r4' ? thrown : 0
        const push = Math.abs(wobble(lw, 5 + i, 2.6)) * fight
        wading(f, id, 'rider', x + off * 30, d, 30 + off * 18, {
          face, lean: 0.2 + push * 0.12 - off * 0.8, rot: -off * 0.9 * face,
          reach: off > 0.3 ? [null, null] : [{ x: hold.x + (i - 1.5) * 6, y: hold.y - push * 3 }, { x: hold.x + (i - 1.5) * 5, y: hold.y + 4 }],
        })
      }
      f.draw(60, () => {
        const v = f.v
        for (const a of ups) burst(v, BX, BD - 2, t - a, WATER, 20, 90, Math.round(a * 10), -Math.PI / 2, 2.4, 0.7)
        burst(v, BX + 52, 20, t - 5.2, WATER, 26, 100, 93, -Math.PI / 2, 2.4, 0.7)
        if (fight > 0.1) for (let k = 0; k < 9; k++) burst(v, BX - 20 + ((k * 17) % 40), BD - 2, (t + k * 0.37) % 0.7, WATER, 5, 50, 100 + k, -Math.PI / 2, 2, 0.5 * fight)
        // the water round them, stirred, pale
        v.dith(BX - 70, BD - 4, 140, 8, '#9aaab4', 0.3 * Math.max(0.2, fight))
      })
    },
    loin: (f) => (f.set === 'barn' ? { head: -0.18, eyes: 'wide', mouth: 'scream', lean: 0.12 + wobble(loopT(f), 7, 3) * 0.1 } : null),
    shakes: [[5.05, 2, 0.2]],
  },

  'river.after': {
    shots: [S('river', 6.4, 400, 0.95, 380, 0.95, 132)],
    owns: [],
    world: (f) => {
      const t = f.t
      // face down, carried off round the bend by the current; they wade out
      const x = kf(t, [[0, 400], [20, R.w + 80]], (k) => k)
      wading(f, 'barnaby', 'barnaby', x, 28, 8, { face: 1, rot: Math.PI / 2 + (RM ? 0 : Math.sin(f.T * 0.8) * 0.04), arms: [{ a: 2.6, b: 0.2 }, { a: 2.4, b: 0.3 }], legs: [{ a: 0.1, b: 0.1 }, { a: -0.1, b: 0.2 }], marks: ['wet', 'brow'], eyes: 'shut' })
      for (const [i, id] of ['r3', 'r4', 'r5', 'r6'].entries()) {
        const x0 = [354, 440, 378, 422][i]!, d0 = [24, 22, 12, 10][i]!
        const out = win(t, 0.3 + i * 0.3, 4.6 + i * 0.3)
        const xs = x0 + (R.edge - 30 - i * 22 - x0) * out
        const under = 30 * Math.max(0, Math.min(1, (xs - R.edge + 20) / 60))
        f.fig(id, 'rider', { x: xs, y: d0 + under, view: 'side', face: -1, cut: d0 + 1, legs: out > 0 && out < 1 ? undefined : standLimbs(f.T + i, RM).legs, wet: 1 }, d0)
      }
      f.draw(29, () => f.v.dith(x - 30, 27, 60, 3, '#9aaab4', 0.3))
    },
  },

  'iron.walk': {
    shots: [S('barn', 2.4, 700, 0.75, 660, 0.75, 200), S('barn', 2.0, 260, 1.0, 200, 1.0, 204), S('barn', 2.2, 150, 1.2, 150, 1.2, 210)],
    owns: ['leader', 'extras'],
    world: (f) => {
      const t = f.t
      // in through the grey door, down the barn past the hooks, to the forge; an iron out of the coals, white at the tip
      const keys = [[0, 1010, -4], [0.6, 990, 12], [2.4, 640, 14], [2.4, 330, 16], [4.4, 116, 8]] as const
      const pull = win(t, 4.6, 5.2)
      if (t < 4.4) walker(f, 'leader', 'leader', keys, { hold: [null, 'gloves'] }, -1, 0.45, 34)
      else f.fig('leader', 'leader', { x: 116, y: 8, view: 'side', face: -1, ...standLimbs(f.T, RM), lean: 0.2 - pull * 0.1, reach: [{ x: 104 - pull * 4 + (pull > 0 ? 8 : 0), y: -52 + pull * 4 }, null], hold: [pull > 0.3 ? 'iron.hot' : null, null], grip: pull > 0.3 ? 2.4 : 0 }, 8)
      if (t > 4.9 && t < 6.2) f.draw(60, () => burst(f.v, 84, -50, (t - 4.9) % 0.8, SPARK, 16, 70, 101, -Math.PI / 2, 1.6, 0.8))
    },
  },

  'iron': {
    shots: [S('barn', 3.0, 230, 1.0, 300, 1.0, 204), S('barn', 3.6, 364, 1.25, 364, 1.3, 210)],
    owns: ['leader'],
    world: (f) => {
      const t = f.t
      // round behind the post to Loin's side, and the iron into his shoulder, held there
      const keys = [[0, 116, 8], [1.6, 250, -12], [3.2, SHOULDER.x + 58, -8]] as const
      const press = win(t, 3.5, 3.8)
      const on = t > 3.75
      // the iron held out at arm's length in both hands, its white end put to the shoulder (never his mask to Loin's face)
      walker(f, 'leader', 'leader', keys, {
        face: t > 2.9 ? -1 : undefined, lean: on ? 0.08 + (RM ? 0 : wobble(f.t, 3, 2) * 0.03) : 0.02, hold: ['iron.hot', null], grip: 1.5,
        aim: t > 2.9 ? { x: SHOULDER.x, y: SHOULDER.y } : undefined,
        reach: t > 3.2 ? [{ x: SHOULDER.x + 34 - press * 8, y: SHOULDER.y + 2 }, { x: SHOULDER.x + 40 - press * 6, y: SHOULDER.y + 6 }] : [null, null],
      }, 1, 0.45, 34)
      if (on) f.draw(70, () => {
        const v = f.v
        wisps(v, SHOULDER.x - 6, SHOULDER.y - 2, 14, 70, f.T, '#c8c4bc', 10, 0.8)
        burst(v, SHOULDER.x, SHOULDER.y, (t - 3.75) % 0.5, SPARK, 8, 50, 111, -Math.PI / 2, 2.6, 0.5)
      })
    },
    loin: (f) => {
      const t = f.t, lw = loopT(f)
      if (t < 3.75) return { eyes: t > 2.8 ? 'wide' : null, head: -0.12 }
      return { mouth: 'scream', eyes: 'shut', head: -0.45 + wobble(lw, 1, 4) * 0.1, lean: -0.2 + wobble(lw, 2, 4.4) * 0.12, legs: [{ a: 0.3 + wobble(lw, 3, 3) * 0.3, b: 0.5 }, { a: -0.2 + wobble(lw, 4, 3) * 0.3, b: 0.4 }] }
    },
    shakes: [[3.75, 4, 0.5]],
    flashes: [[3.75, '#ffffff', 0.1]],
  },

  'iron.hold': {
    shots: [POST_FRONT(4.0, 1.0, 1.06)],
    owns: ['leader', 'holder'],
    world: (f) => {
      // face on: the holder behind the post with his head in his fist, the leader at his side with the iron's white end
      // held on his shoulder at arm's length, the smoke off it
      f.fig('holder', 'rider', { x: -26, y: -8, view: 'front', face: 1, arms: [{ a: 0.2, b: 0.3 }, { a: 0.3, b: 0.4 }], reach: [{ x: -6, y: -70 }, { x: -10, y: -64 }] }, -8)
      f.fig('leader', 'leader', { x: 66, y: -4, view: 'side', face: -1, lean: 0.06, legs: standLimbs(f.T, RM).legs, hold: ['iron.hot', null], aim: { x: 12, y: -52 }, reach: [{ x: 40, y: -48 }, { x: 46, y: -44 }] }, -4)
      f.draw(70, () => wisps(f.v, 8, -56, 14, 80, f.T, '#c8c4bc', 10, 0.8))
    },
    loin: (f) => {
      const lw = loopT(f)
      const hoarse = win(f.t, 1.5, 5)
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
      f.fig('leader', 'leader', { x: 392 + off * 14, y: -8, view: 'side', face: -1, ...standLimbs(f.T, RM), hold: ['iron', null], grip: 1.5, reach: off < 1 ? [{ x: SHOULDER.x + 30 + off * 16, y: SHOULDER.y + off * 10 }, null] : [null, null] }, -8)
      f.draw(70, () => wisps(f.v, SHOULDER.x - 4, SHOULDER.y - 2, 8, 50, f.T, '#c8c4bc', 6, 0.6))
      const kick = blow(t, 2.4, 0.3, 0.5)
      const over = win(t, 2.45, 2.85)
      f.fig('r11', 'rider', { x: B.tub - 66, y: 6, view: 'side', face: 1, lean: -0.2 * kick, legs: [{ a: 1.4 * kick, b: 0.2 }, { a: -0.1, b: 0 }], arms: [{ a: -0.4 * kick, b: 0.3 }, { a: 0.4, b: 0.3 }] }, 6)
      f.fig('r12', 'rider', { x: B.tub + 66, y: -6, view: 'side', face: -1, ...standLimbs(f.T + 2, RM) }, -6)
      f.draw(-3, () => {
        const v = f.v
        flood(v, win(t, 2.7, 4.2))
        if (over <= 0) { v.rect(B.tub - B.tubW / 2, -60, B.tubW, 46, '#6a4a2a') }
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
    loin: () => ({ eyes: 'shut', head: 0.5, lean: 0.3, mouth: 'open', sink: 1.2 }),
    shakes: [[2.6, 2, 0.3]],
  },

  'handkerchief': {
    shots: [S('barn', 4.8, 372, 1.2, 372, 1.25, 210)],
    owns: ['leader'],
    world: (f) => {
      const t = f.t
      // he puts the iron down, crouches in front of the post, and wipes Loin's face with his own handkerchief
      const down = win(t, 1.2, 1.8)
      const wipe = t > 2.0 && t < 4.4
      const w = RM ? 0 : Math.sin(t * 6)
      walker(f, 'leader', 'leader', [[0, 406, -8], [1.2, 398, 8]], {
        sink: 7 * down, lean: 0.3 * down, legs: down > 0 ? [{ a: 1.4 * down, b: 2.2 * down }, { a: 1.1 * down, b: 2.0 * down }] : undefined,
        hold: [t > 1.0 ? 'hanky' : null, null], reach: wipe ? [{ x: LOIN.x + 12 + w * 2, y: -64 + w * 3 }, null] : [null, null],
      }, -1, 0.45, 34)
    },
    loin: () => ({ eyes: 'shut', head: 0.2, lean: 0.2, sink: 1.2, mouth: null }),
  },

  'riders.go': {
    shots: [S('barn', 2.4, 390, 1.15, 390, 1.15, 208), S('yard', 2.6, 190, 0.95, 230, 0.95, 202), S('yard', 4.4, 420, 0.85, 860, 0.85, 200)],
    owns: ['leader', 'holder', 'bikes', 'dead', 'tub'],
    world: (f) => {
      const t = f.t
      if (f.set === 'barn') {
        // up off his heels, the gloves back on one finger at a time; the one holding Loin's head lets go
        const up = win(t, 0, 0.6)
        const pull = (t * 2.4) % 1
        f.fig('leader', 'leader', {
          x: 398, y: 8, view: 'side', face: -1, sink: 7 * (1 - up), legs: up < 1 ? [{ a: 1.4 * (1 - up), b: 2.2 * (1 - up) }, { a: 1.1 * (1 - up), b: 2 * (1 - up) }] : standLimbs(f.T, RM).legs,
          reach: t > 0.7 ? [{ x: 412 + pull * 3, y: -52 - pull * 3 }, { x: 414, y: -48 }] : [null, null],
        }, 8)
        walker(f, 'holder', 'rider', [[0.4, 310, -2], [2.4, 470, -10]], {}, 1)
        f.draw(-2, () => { flood(f.v, 1); tubOver(f.v, B.tub - 20, 0) })
        return
      }
      // the yard in the sunrise: one drags the tub out of the door on its side and leaves it by the wall; out of the
      // door, onto their bikes one by one, and away down the lane in file, no hurry; one puts the dead one across a
      // saddle and walks him out after them
      const drag = win(t, 2.5, 4.6)
      f.draw(-9, () => tubOver(f.v, Y.door - 60 + (TUB_OUT - Y.door + 60) * drag, 0))
      if (t < 5.4) walker(f, 'g9', 'rider', [[2.4, Y.door + 10, 4], [4.6, TUB_OUT + 100, 6], [5.4, TUB_OUT + 120, 8]], {
        face: -1, lean: t < 4.6 ? -0.3 : 0.05, reach: t < 4.6 ? [{ x: Y.door - 60 + (TUB_OUT - Y.door + 60) * drag + B.tubW, y: -30 }, { x: Y.door - 60 + (TUB_OUT - Y.door + 60) * drag + B.tubW + 2, y: -26 }] : [null, null],
      }, 1)
      else if (t < 9.4) riding(f, 'g9', 'rider', TUB_OUT + 120 + 90 * (t - 5.4), 10, 1, (t - 5.4) * 1.6)
      const n = PARKED.length
      for (let i = 0; i < n; i++) {
        const bx = PARKED[i]!
        if (i === 4) continue
        const t0 = 2.6 + i * 0.7, ts = t0 + 1.7
        if (t < ts) {
          if (t > t0) walker(f, `g${i}`, i === 3 ? 'leader' : 'rider', [[t0, Y.door + 29, -2], [t0 + 1.4, bx - 4, 4]], {}, 1)
          f.draw(-10 + i * 0.01, () => bikeAt(f.v, bx, -6, 1, true))
        } else {
          const x = bx + 80 * (t - ts) + 10 * (t - ts) * (t - ts)
          if (x < Y.w + 100) riding(f, `g${i}`, i === 3 ? 'leader' : 'rider', x, 6 + (i % 2) * 6, 1, (t - ts) * 1.6)
        }
      }
      // the body across the saddle of the fifth bike, walked off by its rider
      const lift = win(t, 3.6, 4.6)
      const walk = Math.max(0, t - 5.2)
      const bx = PARKED[4]! + walk * 42
      const st = walk > 0
      if (t < 3.6) {
        f.fig('dead', 'rider', { x: DEAD.x, y: DEAD.y + LIE, view: 'side', face: -1, rot: -Math.PI / 2, marks: ['throat', 'gore'], legs: [{ a: 0.3, b: 0.4 }, { a: 0.1, b: 0.2 }], arms: [{ a: 1.4, b: 0.3 }, { a: 0.8, b: 0.4 }] }, DEAD.y)
        walker(f, 'g4', 'rider', [[2.4, Y.door + 29, -2], [3.6, DEAD.x + 30, 8]], {}, 1)
        f.draw(-10, () => bikeAt(f.v, PARKED[4]!, -6, 1, true))
      } else if (t < 5.2) {
        // carried over, folded across the saddle
        const x = DEAD.x + (PARKED[4]! - DEAD.x) * lift
        f.draw(-6, () => bikeAt(f.v, PARKED[4]!, -6, 1, true))
        f.fig('dead', 'rider', { x: x + 4, y: -6 - lift * 22, view: 'side', face: -1, rot: -Math.PI / 2 + lift * (Math.PI / 2 - 1.2), lean: lift * 1.4, marks: ['throat', 'gore'], legs: [{ a: 0.2, b: 0.6 * lift }, { a: 0.1, b: 0.6 * lift }], arms: [{ a: -0.2, b: 0.2 }, { a: -0.3, b: 0.2 }] }, -5)
        f.fig('g4', 'rider', { x: x + 22, y: 6, view: 'side', face: -1, lean: 0.3, ...standLimbs(f.T, RM), reach: [{ x: x + 8, y: -30 - lift * 14 }, null] }, 6)
      } else if (bx < Y.w + 100) {
        f.draw(-6, () => bikeAt(f.v, bx, -6, 1, true))
        f.fig('dead', 'rider', { x: bx + 4, y: -28, view: 'side', face: -1, rot: -1.2, lean: 1.4, marks: ['throat', 'gore'], legs: [{ a: 0.2, b: 0.6 }, { a: 0.1, b: 0.6 }], arms: [{ a: -0.2, b: 0.2 }, { a: -0.3, b: 0.2 }] }, -5)
        walker(f, 'g4', 'rider', [[5.2, bx - 22, 8], [40, bx - 22 + 1, 8]], { x: bx - 24, reach: [{ x: bx - 30, y: -40 }, null], legs: st ? undefined : undefined }, 1)
      }
    },
  },

  'crate': {
    shots: [S('yard', 5.4, 230, 1.0, 222, 1.3, 200, 214)],
    owns: ['bikes'],
    world: () => { /* the bike against the barn in the sun, the crate on its back */ },
  },
}

export { BLOOD }
