// The night's film, last part: Barnaby at the plough, the rider he kills, his fight down the yard to the river and his
// drowning at the bend (seen from the post too, through the door, past his father); then the grey light, the iron at
// the forge and into Loin's shoulder, the tub kicked over, the handkerchief, and the riders going in the sunrise with
// their dead across a saddle, past the bike nobody looked at.

import { B, bikePic, R, Y } from './film-sets'
import { IRON } from './stills'
import { BLOOD, burst, FIRE, kf, NIGHT, path, type Pose, RM, standLimbs, walkLimbs, wisps, wobble } from './film-kit'
import { type Act, DEAD, DOWN, type F, flood, GUARD, holder, HOLDER, LIE, LOIN, PARKED, plough, postHolder, tiedBarnaby, TIED, TUB_OUT, tubOver } from './film-frame'
import { blow, bikeAt, DEF, loopT, pumps, riding, runner, S, struggleArms, struggleLegs, swingArm, walker, win, POST_FRONT, POST_HOLDER, POST_LEADER, POST_WIDE } from './film-moves'

const BB = DEF.barnaby!
const WATER = ['#c8d4dc', '#e8eef2', '#9aaab4'] as const
const SPARK = [FIRE.yellow, FIRE.white, FIRE.orange] as const

const LOIN_MED = (d: number, z = 1.2, x0 = 356, x1 = x0) => S('barn', d, x0, z, x1, z, 204)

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

/** The riders' bikes, the ones parked in the yard this side of the gate (the fight's shots past it are the field). */
function yardBikes(f: F): void {
  f.draw(-12, () => {
    const v = f.v, bk = bikePic(v.cam.z, true)
    for (const [i, x] of PARKED.entries()) if (i !== DOWN && x < Y.gate - 40) v.g.drawImage(bk, Math.round(v.X(x) - bk.width / 2), Math.round(v.Y(-6) - bk.height))
  })
}

/** The field past the gate: long grass in tussocks, some of it nearer than the runners, and the furrows of last year's
 * plough going off toward the river. */
function fieldGrass(f: F): void {
  const v = f.v
  f.draw(-8, () => {
    for (let x = Y.gate + 30; x < Y.bank - 10; x += 7) {
      const h = 6 + ((x * 13) % 9)
      v.line(x, -2 - ((x * 3) % 6), x + ((x * 5) % 5) - 2, -2 - ((x * 3) % 6) - h, '#2e3e26', 1)
    }
    for (let y = 4; y < 30; y += 7) v.rect(Y.gate + 30, y, Y.bank - Y.gate - 40, 1, '#262c1e')
  })
  f.draw(40, () => {
    for (let x = Y.gate + 40; x < Y.bank; x += 23) {
      const h = 10 + ((x * 7) % 12), sway = RM ? 0 : Math.sin(f.T * 1.5 + x) * 1.5
      for (const dx of [-3, 0, 3]) v.line(x + dx, 34, x + dx * 2 + sway, 34 - h, '#1a2418', 1)
    }
  })
}

export const ACTS_3: Record<string, Act> = {
  'barnaby.yard': {
    // the yard, the barn's door lit at its end and Loin's screams coming out of it; Barnaby tied at the plough, working
    // the rope on the share's edge behind his back whenever the one set to watch him turns away; at a scream he
    // strains and roars, and the guard comes back and kicks him and lays the club across his shoulders; then turns to
    // the door again, and the sawing starts again (film round 4: a scene with things happening, not one kneeling pose)
    shots: [S('yard', 3.0, 620, 0.95, 660, 0.95, 202), S('yard', 4.0, 690, 1.2, 680, 1.22, 212), S('yard', 3.5, 600, 1.05, 640, 1.05, 206)],
    owns: [],
    cue: 2.4,
    contact: [[4.2, 6.6, 'guard', 'barnaby']],
    world: (f) => {
      const t = f.t, lw = loopT(f)
      f.draw(-30, () => f.v.dith(Y.door, 0, Y.doorW, 30, FIRE.orange, 0.35))
      f.lamps.push({ x: Y.door + 29, y: -40, r: 260, tint: [1.0, 0.7, 0.4], power: 1.3 })
      // (film round 5: lit so it reads) the moon over the yard, and the guard's lantern in his hand, its pool going
      // where he goes, so he, the kick, the club and the rope behind Barnaby are all in light
      f.lamps.push({ x: 700, y: -220, r: 420, tint: [0.5, 0.56, 0.8], power: 0.7 })
      // the screams from the door: he strains at each
      const strain = Math.max(blow(t, 4.2, 0.4, 1.4), blow(t, 8.0, 0.4, 1.4))
      // the guard: pacing toward the door with his back to him, turning at the scream, back, the kick, the club, away
      const kick = blow(t, 4.95, 0.3, 0.4)
      const club = win(t, 5.35, 5.6) * (1 - win(t, 5.75, 6.1))
      const hit = blow(t, 5.6, 0.05, 0.7)
      const keys = [[0, 650, 12], [2.6, 590, 12], [3.2, 590, 12], [4.5, 646, 12], [6.2, 646, 12], [7.6, 586, 12], [10.5, 586, 12]] as const
      const away = (t < 3.0) || (t > 6.4)
      const gp = path(t, keys, (k) => k)
      const gFace = away ? -1 : 1
      // the lantern out from his side in the far hand, swinging as he walks; held up to look at him when he's kicked him
      const look = win(t, 5.9, 6.2) * (1 - win(t, 6.6, 6.9))
      const swing = RM ? 0 : Math.sin(t * 5) * (gp.moving ? 3 : 0.6)
      const LX = gp.x + gFace * (10 + look * 10) + swing, LY = -24 - look * 18
      walker(f, 'guard', 'rider', keys, {
        face: gFace, hold: ['club', null], grip: -0.4, reach: [null, { x: LX, y: LY - 4 }],
        ...(t > 4.6 && t < 5.4 ? { legs: [{ a: 0.15, b: 0.2 }, { a: 1.3 * kick, b: 0.2 + kick * 0.3 }], lean: -0.15 * kick } : {}),
        ...(t > 5.2 && t < 6.2 ? { arms: [swingArm(club), { a: 0.3, b: 0.4 }], lean: -0.05 } : {}),
        head: t > 7.6 && !RM ? Math.sin(f.T * 0.6) * 0.06 : undefined,
      }, -1)
      f.draw(GUARD.y + 0.6, () => {
        const v = f.v
        v.rect(LX, LY - 6, 1, 4, IRON.dark)
        v.rect(LX - 4, LY - 2, 9, 12, '#2a2a30')
        v.rect(LX - 3, LY, 7, 8, FIRE.yellow)
        v.rect(LX - 1, LY + 1, 3, 6, FIRE.white)
      })
      f.lamps.push({ x: LX, y: LY + 4, r: 120, tint: [1.0, 0.78, 0.5], power: 1.5 })
      // Barnaby: sawing while the guard's back is turned, still and watching when it isn't, straining at the scream
      const saws = away && strain < 0.3 && kick === 0
      const sawT = saws ? (lw * (t > 8.6 ? 3.2 : 2.4)) % 1 : 0
      const jolt = Math.max(kick, hit)
      tiedBarnaby(f, sawT, {
        head: -0.25 - strain * 0.15 + kick * 0.3 + hit * 0.55 + wobble(lw, 2, 0.6) * 0.04,
        lean: -0.08 - strain * 0.12 + hit * 0.12 - kick * 0.1,
        mouth: strain > 0.4 || jolt > 0.4 ? 'roar' : null,
        marks: t > 5.0 ? ['brow', 'bleed'] : ['brow'],
      })
      // the rope from his wrists, out past his hip, down onto the share's edge, fraying a strand at a time as he saws,
      // the cut ends standing out pale (film round 5: a rope you can see going, not a fibre or two)
      const frayed = RM ? 0.6 : win(t, 0, 10.5)
      f.draw(TIED.y + 0.3, () => {
        const v = f.v, j = saws ? Math.sin(sawT * Math.PI * 2) * 1.5 : 0
        const w0 = { x: TIED.x + 15 + j, y: -21 }, e = { x: TIED.x + 30, y: -6 }
        v.line(w0.x, w0.y, e.x, e.y, NIGHT, 5)
        v.line(w0.x, w0.y, e.x, e.y, '#d8c08a', 3)
        // round his wrists
        v.rect(w0.x - 3, w0.y - 2, 6, 3, '#c8b07a'); v.rect(w0.x - 3, w0.y, 6, 1, '#8a7040')
        // where it's on the edge: the strands cut through, splayed, more of them as the night goes
        const n = 1 + Math.round(frayed * 6)
        for (let k = 0; k < n; k++) {
          const ang = -0.9 + (k / 6) * 1.8 + (saws && !RM ? Math.sin(f.T * 9 + k) * 0.15 : 0)
          const len = 3 + (k % 3)
          v.line(e.x - 3, e.y - 2, e.x - 3 + Math.cos(ang) * len, e.y - 2 + Math.sin(ang) * len, k % 2 ? '#f0dca0' : '#a89060', 1)
        }
        // the rope thinning there: a dark notch that widens
        v.rect(e.x - 5, e.y - 3, 2 + Math.round(frayed * 2), 1, NIGHT)
        // fibres dropping off as he saws
        if (saws && !RM) for (let k = 0; k < 3; k++) {
          const q = (f.T * 2.2 + k / 3) % 1
          v.rect(e.x - 3 + k * 2, e.y - 1 + q * 7, 1, 1, '#e0c890')
        }
      })
    },
    sprays: [{ set: 'yard', t0: 4.97, x: TIED.x - 6, y: -30, a: -Math.PI * 0.85, spread: 0.6, v: 60, n: 8, seed: 86, floor: 8 }],
    shakes: [[4.95, 2, 0.2], [5.6, 3, 0.25]],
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
    // the arm and puts the share into his side; then, the share gone, with his fists: one grabs him from behind and is
    // hit in the face and goes down, one clubs him across the shoulders and is knocked flat, and he runs on for the
    // water until two of them bring him down at the bank (film round 3: a fight, blows both ways, not a chase)
    // (film round 4: the shots go down the yard past the bikes, out through the gate into the open field, then the
    // bank, so it reads as crossing the field: the bikes stand only in the yard, the field has its long grass)
    shots: [S('yard', 2.4, 600, 1.0, 680, 1.0, 202), S('yard', 2.4, 780, 1.0, 900, 1.0, 202), LOIN_MED(1.6, 1.2), S('yard', 3.0, 1010, 1.1, 1046, 1.1, 204), S('yard', 1.8, 1176, 1.05, 1196, 1.05, 204)],
    owns: ['bikes'],
    cue: 2.6,
    contact: [[0.9, 1.6, 'barnaby', 'r1'], [2.9, 3.9, 'barnaby', 'r2'], [3.8, 4.1, 'r2', 'r3'], [6.4, 7.3, 'r3', 'barnaby'], [6.9, 7.5, 'r3', 'r4'], [7.2, 8.9, 'r4', 'barnaby'], [9.4, 12.6, 'r5', 'barnaby'], [9.4, 12.6, 'r6', 'barnaby'], [9.4, 10.0, 'r5', 'r6'], [8.5, 9.2, 'r4', 'r5']],
    world: (f) => {
      const t = f.t
      if (f.set !== 'yard') return
      yardBikes(f)
      fieldGrass(f)
      const sw1 = win(t, 1.05, 1.35), sw2 = win(t, 3.3, 3.6)
      // his fists: back and into r3's face at 6.95, the club across his shoulders at 7.85, into r4 at 8.5
      const p3 = win(t, 6.7, 6.95) * (1 - win(t, 7.1, 7.4)), p4 = win(t, 8.25, 8.5) * (1 - win(t, 8.65, 8.95))
      const clubbed = blow(t, 7.85, 0.1, 0.5)
      if (t < 10.0) {
        const keys = [[0, 560, 8], [0.9, 690, 10], [2.0, 690, 10], [2.9, 880, 12], [4.4, 880, 12], [6.4, 1052, 14], [8.8, 1056, 14], [9.9, 1228, 16]] as const
        const turned = (t > 0.9 && t < 2.0) || (t > 2.9 && t < 4.4) || (t > 6.6 && t < 7.4) || (t > 8.1 && t < 8.9)
        const swing = t < 2.4 ? sw1 : sw2
        const fists = t > 6.5 && t < 9.0
        runner(f, 'barnaby', BB, keys, {
          mouth: 'roar', marks: ['brow', 'hands'], hold: [t < 4.4 ? 'share.wet' : null, null], grip: 1.2,
          face: turned ? -1 : 1,
          lean: turned ? (fists ? 0.15 + (p3 + p4) * 0.2 : 0.2 + swing * 0.25) : clubbed > 0 ? 0.35 * clubbed : undefined,
          head: clubbed > 0 ? 0.3 * clubbed : undefined,
          arms: turned && !fists ? [swingArm(swing), { a: 0.5, b: 0.8 }] : undefined,
          reach: !fists ? undefined
            : p3 > 0.05 ? [{ x: 1052 - 20 - p3 * 22, y: -56 }, { x: 1040, y: -40 }]
            : p4 > 0.05 ? [{ x: 1052 - 20 - p4 * 24, y: -58 }, { x: 1040, y: -42 }]
            : turned ? [{ x: 1036, y: -50 }, { x: 1042, y: -42 }] : undefined,
        }, 1)
      } else {
        // (film round 5: brought down at the bank by the two of them, apart, and still fighting: one round in front
        // between him and the water dragging him on by the arm, one behind with his arms round his middle; he goes to
        // his knees roaring and they haul him toward the water, a pull at a time)
        const lw = loopT(f)
        const k = win(t, 10.0, 10.5)
        const tug = RM ? 0 : Math.max(0, Math.sin(lw * 3.1)) * 1
        const bx = 1228 + k * 6 + win(t, 10.5, 12.5) * 22 + tug * 3
        f.fig('barnaby', BB, {
          x: bx, y: 16, view: 'side', face: 1, lean: -0.15 * k - tug * 0.1, head: -0.2 + wobble(lw, 5, 2.2) * 0.15,
          mouth: 'roar', marks: ['brow', 'hands'], arms: struggleArms(lw * 1.4, 4, 1), legs: struggleLegs(lw * 1.3, 6, 0.9),
        }, 16)
      }
      if (t >= 10.0) {
        const lw = loopT(f)
        const tug = RM ? 0 : Math.max(0, Math.sin(lw * 3.1))
        const bx = 1228 + win(t, 10.0, 10.5) * 6 + win(t, 10.5, 12.5) * 22 + tug * 3
        // behind him, arms round his middle, braced
        f.fig('r6', 'rider', { x: bx - 72 + wobble(lw, 2, 2) * 2, y: 12, view: 'side', face: 1, lean: 0.08 + wobble(lw, 3, 2) * 0.05, legs: [{ a: -0.5, b: 0.6 }, { a: 0.45, b: 0.3 }], reach: [{ x: bx - 10, y: -22 }, { x: bx - 6, y: -16 }] }, 12)
        // in front, between him and the water, a fist in his collar, leaning back on it
        f.fig('r5', 'rider', { x: bx + 70 + tug * 4, y: 20, view: 'side', face: -1, lean: -0.18 - tug * 0.1, legs: walkLimbs(10.0 + win(t, 10.5, 12.5) * 1.2, 0.4).legs, reach: [{ x: bx + 10, y: -26 }, { x: bx + 6, y: -20 }] }, 20)
      }
      const k1 = win(t, 1.3, 1.8)
      if (t < 1.3) runner(f, 'r1', 'rider', [[0, 440, 6], [0.95, 630, 8]], { reach: t > 0.8 ? [{ x: 676, y: -60 }, null] : [null, null] }, 1)
      else f.fig('r1', 'rider', { x: 630 - k1 * 22, y: 8 + k1 * 7, view: 'side', face: 1, rot: -k1 * 1.5, legs: [{ a: 0.6 * k1, b: 0.2 }, { a: 0.3, b: 0.4 * k1 }], arms: [{ a: 2.4 * k1, b: 0.4 }, { a: 2.0 * k1, b: 0.6 }], marks: ['bleed', 'throat'] }, 8)
      const k2 = win(t, 3.55, 4.1)
      if (t < 3.55) { if (t > 1.8) runner(f, 'r2', 'rider', [[1.8, 545, 14], [3.0, 820, 14]], {
        hold: ['club', null], grip: -0.4, arms: t > 3.0 ? [swingArm(win(t, 3.0, 3.4) * 0.6), { a: 0.2, b: 0.3 }] : undefined,
      }, 1) }
      else f.fig('r2', 'rider', { x: 820 - k2 * 34, y: 14, view: 'side', face: 1, rot: -k2 * 1.45, legs: [{ a: 0.8 * k2, b: 0.2 }, { a: 0.2, b: 0.6 * k2 }], arms: [{ a: 1.8, b: 1.2 }, { a: 1.6, b: 1.4 }], marks: ['gore'] }, 14)
      // r3 catches him up and gets a hand on his shoulder; turned on, hit in the face, and down on his back
      const k3 = win(t, 6.95, 7.5)
      if (t < 6.95) runner(f, 'r3', 'rider', [[0.3, 300, 8], [6.3, 1010, 12], [6.6, 1018, 12]], { reach: t > 6.3 ? [{ x: 1046, y: -58 }, { x: 1040, y: -44 }] : undefined, head: p3 > 0.8 ? -0.3 : undefined }, 1)
      else f.fig('r3', 'rider', { x: 1018 - k3 * 30, y: 12, view: 'side', face: 1, rot: -k3 * 1.5, head: -0.3, legs: [{ a: 0.7 * k3, b: 0.2 }, { a: 0.2, b: 0.5 * k3 }], arms: [{ a: 2.6 * k3, b: 0.3 }, { a: 2.2 * k3, b: 0.6 }], marks: ['bleed'] }, 12)
      // r4 in with a club across his shoulders; he turns and knocks him flat
      const k4 = win(t, 8.5, 9.1)
      const club = win(t, 7.55, 7.85)
      if (t < 8.5) runner(f, 'r4', 'rider', [[0.3, 238, 6], [7.4, 1002, 8], [7.6, 1010, 8]], {
        hold: ['club', null], grip: -0.4, arms: t > 7.2 ? [swingArm(club), { a: 0.3, b: 0.4 }] : undefined, lean: club > 0.5 ? 0.15 : undefined, head: p4 > 0.8 ? -0.35 : undefined,
      }, 1)
      else f.fig('r4', 'rider', { x: 1010 - k4 * 34, y: 8, view: 'side', face: 1, rot: -k4 * 1.5, head: -0.35, legs: [{ a: 0.8 * k4, b: 0.2 }, { a: 0.2, b: 0.6 * k4 }], arms: [{ a: 2.4 * k4, b: 0.5 }, { a: 2.0 * k4, b: 0.6 }], marks: ['bleed'] }, 8)
      // the last two after him and into him at the bank (drawn there from 10.0, above)
      for (const [i, id] of ['r5', 'r6'].entries()) {
        const x0 = 176 - i * 62
        if (t < 10.0) runner(f, id, 'rider', (i ? [[0.3, x0, 16], [8.6, 810, 12], [9.7, 1110, 12], [10.0, 1162, 12]] : [[0.3, x0, 10], [8.6, 960, 20], [9.0, 990, 20], [9.399, 1100, 20], [9.4, 1268, 20], [10.0, 1298, 20]]) as [number, number, number][], { lean: t > 9.6 ? 0.3 : undefined }, 1)
      }
    },
    sprays: [
      { set: 'yard', t0: 1.32, x: 664, y: -60, a: Math.PI + 0.6, spread: 0.7, v: 120, n: 22, seed: 91, floor: 8 },
      { set: 'yard', t0: 3.58, x: 852, y: -40, a: Math.PI + 0.3, spread: 0.8, v: 110, n: 20, seed: 92, floor: 14 },
      { set: 'yard', t0: 6.96, x: 1022, y: -60, a: Math.PI + 0.4, spread: 0.6, v: 90, n: 12, seed: 94, floor: 12 },
      { set: 'yard', t0: 8.5, x: 1014, y: -60, a: Math.PI + 0.4, spread: 0.6, v: 90, n: 12, seed: 95, floor: 8 },
    ],
    shakes: [[1.32, 3, 0.25], [3.58, 3, 0.25], [6.96, 2, 0.2], [7.85, 2, 0.2], [8.5, 2, 0.2], [10.3, 3, 0.3]],
    loin: (f) => (f.set === 'barn' ? { head: -0.2 + wobble(loopT(f), 3, 2) * 0.06, eyes: 'wide', mouth: 'open', lean: 0.1 } : null),
  },

  'barnaby.river': {
    // four of them hold him under at the bend; he comes up, and up, and once throws one off; it takes a long time.
    // From the post: the holder turns Loin's head to the door with his fist, and there it is, past his father
    shots: [S('river', 3.6, 420, 1.0, 400, 1.05, 128), LOIN_MED(2.2, 1.2, 340, 350), S('pov', 2.6, 6, 1.25, 10, 1.3, 200), S('river', 4.6, 400, 1.05, 396, 1.08, 128)],
    owns: ['holder'],
    cue: 1.0,
    contact: [[0, 16, 'r3', 'r5'], [0, 16, 'r4', 'r6'], [0, 16, 'r5', 'barnaby'], [0, 16, 'r6', 'barnaby'], [0, 16, 'r3', 'barnaby'], [0, 16, 'r4', 'barnaby']],
    world: (f) => {
      const t = f.t, lw = loopT(f)
      // (6.8 is in the shot from the post, so the door shows him come up between them)
      const ups = [1.4, 3.6, 6.8, 8.2, 9.7, 11.4]
      let up = 0
      for (const a of ups) up = Math.max(up, blow(t, a, 0.35, 0.9) * (a > 11 ? 0.5 : 1))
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
      // the four on him (film round 3: four pairs of hands, not four riders standing round): two at his head and
      // shoulders pushing him down, one either side with a hold of his arms; the one on the right thrown off, and back
      const thrown = win(t, 9.9, 10.3) - win(t, 11.0, 11.8)
      const headY = Math.min(BD + 4, BD + under - 62)
      const flung = thrown > 0.2
      wading(f, 'barnaby', 'barnaby', BX, BD, under + (1 - fight) * 8, {
        face: -1, rot: up > 0.4 ? -0.05 : -0.25 * fight, lean: 0.05, head: up > 0.4 ? -0.05 : 0.3,
        reach: [
          { x: BX + (flung ? 66 : 58) + wobble(lw, 11, 3) * 4 * fight, y: (flung ? BD - 60 : BD - 10) + wobble(lw, 12, 3) * 4 * fight },
          { x: BX - 58 + wobble(lw, 13, 3) * 4 * fight, y: BD - 10 + wobble(lw, 14, 3) * 4 * fight },
        ],
        legs: [{ a: 0.4, b: 0.2 }, { a: -0.3, b: 0.4 }], mouth: up > 0.4 ? 'open' : null, eyes: up > 0.4 ? 'wide' : null, marks: ['brow', 'hands', 'wet'],
      })
      const spots: [string, number, number, 1 | -1][] = [['r3', BX - 118, 34, 1], ['r4', BX + 118, 32, -1], ['r5', BX - 58, 24, 1], ['r6', BX + 58, 22, -1]]
      for (const [i, [id, x, d, face]] of spots.entries()) {
        const off = id === 'r4' ? thrown : 0
        const push = Math.abs(wobble(lw, 5 + i, 2.6)) * fight
        const near = id === 'r5' || id === 'r6'
        const arm = { x: BX - face * 64, y: BD - 10 }
        wading(f, id, 'rider', x + off * 30, d, 30 + off * 18, {
          face, lean: (near ? 0.12 : 0.1) + push * 0.12 - off * 0.8, rot: -off * 0.9 * face,
          reach: off > 0.3 ? [null, null]
            : near ? [{ x: BX - face * 6, y: headY - push * 3 }, { x: BX - face * 12, y: headY + 8 - push * 2 }]
            : [{ x: arm.x + wobble(lw, 11 + i, 3) * 4 * fight, y: arm.y + wobble(lw, 12 + i, 3) * 4 * fight }, { x: arm.x - face * 6, y: arm.y + 4 }],
        })
      }
      f.draw(60, () => {
        const v = f.v
        for (const a of ups) burst(v, BX, BD - 2, t - a, WATER, 20, 90, Math.round(a * 10), -Math.PI / 2, 2.4, 0.7)
        burst(v, BX + 96, 30, t - 10.1, WATER, 26, 100, 93, -Math.PI / 2, 2.4, 0.7)
        if (fight > 0.1) for (let k = 0; k < 9; k++) burst(v, BX - 20 + ((k * 17) % 40), BD - 2, (t + k * 0.37) % 0.7, WATER, 5, 50, 100 + k, -Math.PI / 2, 2, 0.5 * fight)
        v.dith(BX - 70, BD - 4, 140, 8, '#9aaab4', 0.3 * Math.max(0.2, fight))
      })
    },
    loin: (f) => (f.set === 'barn' ? { head: -0.18 - blow(f.t, 4.2, 0.3, 2.0) * 0.2, eyes: 'wide', mouth: 'scream', lean: 0.12 + wobble(loopT(f), 7, 3) * 0.1 } : null),
    shakes: [[10.0, 2, 0.2]],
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
    // the iron out of the coals and away from the forge along the floor; Loin face on, seeing the glow come round; the
    // leader at his side with it, held up white for him to see, lowered to his shoulder and in, held there while he
    // screams (film round 3: on the floor all the way, round behind the cut, never through anyone; the tip at the
    // shoulder's height before it goes near him, never up past the jaw; the line on him lifting it)
    shots: [S('barn', 2.4, 170, 1.1, 214, 1.1, 206), POST_HOLDER(1.6), S('barn', 4.8, 372, 1.25, 378, 1.3, 210), POST_FRONT(4.4, 1.04, 1.1), S('barn', 1.6, 378, 1.28, 382, 1.28, 210)],
    owns: ['leader'],
    cue: 5.0,
    world: (f) => {
      const t = f.t
      const PRESS = 6.6
      const press = win(t, PRESS - 0.5, PRESS)
      const on = t > PRESS
      const v = f.v
      if (f.set === 'post') {
        if (t < 4.0) {
          // the glow of it coming round behind him, on his face before anyone's in sight
          f.lamps.push({ x: 120 - (t - 2.4) * 40, y: -40, r: 120, tint: [1.0, 0.5, 0.2], power: 0.6 + (t - 2.4) * 0.3 })
          return
        }
        // face on: the leader at his side, the iron's white end on his shoulder, the smoke off it
        f.fig('leader', 'leader', { x: 78, y: -4, view: 'side', face: -1, lean: 0.06 + (RM ? 0 : wobble(f.t, 3, 2) * 0.02), legs: standLimbs(f.T, RM).legs, hold: ['iron.hot', null], aim: { x: 14, y: -28 }, reach: [{ x: 50, y: -30 }, { x: 56, y: -27 }] }, -4)
        f.draw(70, () => wisps(v, 10, -32, 14, 80, f.T, '#c8c4bc', 10, 0.8))
        return
      }
      if (t < 2.4) {
        // away from the forge with it, along the floor in front of the bench and the hay
        walker(f, 'leader', 'leader', [[0, 116, 8], [0.4, 120, 10], [2.4, 232, 12]], { hold: ['iron.hot', null], grip: 2.0 }, 1, 0.45, 34)
        return
      }
      if (t < 4.0) return
      // in at Loin's side from the door end of the barn, the iron at his own side; lifted up white in front of him for
      // Loin to see; down to the height of the shoulder, then in, flat, onto it
      const show = win(t, 5.0, 5.5) * (1 - win(t, 5.7, 6.0))
      const lower = win(t, 5.7, 6.0)
      const ax = SHOULDER.x + 52 * (1 - press), ay = SHOULDER.y + 2
      const aim = show > 0.05 ? { x: IRON_AT - 6, y: -92 } : lower > 0 ? { x: ax, y: ay } : undefined
      walker(f, 'leader', 'leader', [[4.0, 480, 8], [5.0, IRON_AT, 6]], {
        face: -1, lean: on ? 0.08 + (RM ? 0 : wobble(f.t, 3, 2) * 0.03) : 0.02, hold: ['iron.hot', null], grip: show > 0.05 ? Math.PI : 1.8,
        aim,
        reach: show > 0.05 ? [{ x: IRON_AT - 12, y: -56 - show * 6 }, null] : lower > 0 ? [{ x: ax + 26, y: ay + 2 }, { x: ax + 32, y: ay + 6 }] : [null, null],
      }, -1, 0.45, 34)
      if (on) f.draw(70, () => {
        wisps(v, SHOULDER.x - 6, SHOULDER.y - 2, 14, 70, f.T, '#c8c4bc', 10, 0.8)
        burst(v, SHOULDER.x, SHOULDER.y, (t - PRESS) % 0.5, SPARK, 8, 50, 111, -Math.PI / 2, 2.6, 0.5)
      })
    },
    loin: (f) => {
      const t = f.t, lw = loopT(f)
      if (t < 2.4) return null
      if (t < 6.6) return { eyes: t > 3.0 ? 'wide' : null, head: -0.12 + (t > 5 ? wobble(lw, 1, 3) * 0.06 : 0), lean: t > 5 ? -0.06 + wobble(lw, 2, 3) * 0.04 : 0, mouth: t > 5.2 ? 'open' : null }
      return { mouth: 'scream', eyes: 'shut', head: -0.3 + wobble(lw, 1, 4) * 0.08, lean: -0.06 + wobble(lw, 2, 4.4) * 0.06, legs: [{ a: 0.3 + wobble(lw, 3, 3) * 0.3, b: 0.5 }, { a: -0.2 + wobble(lw, 4, 3) * 0.3, b: 0.4 }] }
    },
    shakes: [[6.6, 4, 0.5]],
    flashes: [[6.6, '#ffffff', 0.1]],
  },

  'iron.hold': {
    shots: [POST_LEADER(4.0, 1.0), S('barn', 3.0, 378, 1.25, 384, 1.28, 210)],
    owns: ['leader', 'holder'],
    cue: 0.5,
    world: (f) => {
      if (f.set === 'post') {
        // face on: the holder behind the post with his head in his fist, the leader at his side with the iron's white end
        // held on his shoulder at arm's length, the smoke off it
        postHolder(f)
        f.fig('leader', 'leader', { x: 78, y: -4, view: 'side', face: -1, lean: 0.06 + (RM ? 0 : wobble(f.t, 3, 2) * 0.02), legs: standLimbs(f.T, RM).legs, hold: ['iron.hot', null], aim: { x: 14, y: -28 }, reach: [{ x: 50, y: -30 }, { x: 56, y: -27 }] }, -4)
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
    // handkerchief, the blood and the spit and the rest, below the eyes, taking his time, Loin's chin in his other hand
    // when he turns away; folds it and puts it away; then talks to him, low, close: a hand out to the door and the
    // valley past it, a pat on the cheek, a finger to the slit of his own mask (film round 3: a scene, not a two-shot)
    shots: [S('barn', 4.0, 386, 1.2, 392, 1.22, 210), POST_WIDE(3.6), S('barn', 3.2, 394, 1.3, 390, 1.32, 212), S('barn', 3.6, 440, 1.0, 452, 1.0, 206), POST_FRONT(3.2, 1.06, 1.1), S('barn', 3.0, 392, 1.28, 388, 1.3, 210)],
    owns: ['leader'],
    cue: 2.6,
    world: (f) => {
      const t = f.t, T = f.T
      const down = win(t, 1.0, 1.8)
      const wipe = t > 2.6 && t < 8.4
      const w = RM ? 0 : Math.sin(t * 5)
      const chin = t > 5.0 && t < 7.4
      const pat = t > 15.0 && t < 17.0
      const lean = win(t, 14.6, 15.0) * 0.04 - win(t, 17.0, 17.4) * 0.04
      if (f.set === 'post') {
        // over his shoulder, crouched low in front of the post, the white cloth to Loin's face under his eyes, the other
        // hand on his chin; later the pat on the cheek
        const pt = RM ? 0 : Math.sin(t * 4) * 2
        f.fig('leader', 'leader', {
          x: 64, y: 62, view: 'back', face: 1, sink: 7, scale: 1.2, head: lean * 2,
          reach: [chin ? { x: -2, y: -30 } : pat ? { x: 20, y: -42 + pt } : null, wipe ? { x: 16 + w * 3, y: -36 + w * 2 } : null],
          hold: [null, wipe ? 'hanky' : null],
        }, 62)
        return
      }
      // the iron on the floor where he put it down
      if (t > 0.8) f.draw(7, () => { f.v.line(LOIN.x + 96, 6, LOIN.x + 126, 2, '#4a4e58', 2); f.v.rect(LOIN.x + 94, 4, 4, 3, '#e8a040') })
      const stand = { x: LOIN.x + 80, y: 8, view: 'side' as const, face: -1 as const }
      const arms: [{ a: number; b: number }, { a: number; b: number }] = [{ a: 0.9, b: 1.0 }, { a: 0.7, b: 1.2 }]
      // the cloth: out of his coat, to the face, looked at, folded in two and in two again, and back in the coat
      const fold = win(t, 8.4, 9.4), away = win(t, 9.4, 10.2)
      const hanky = t > 1.8 && t < 10.2
      const toDoor = win(t, 11.0, 11.6) * (1 - win(t, 13.0, 13.6))
      const finger = win(t, 18.2, 18.7) * (1 - win(t, 19.8, 20.3))
      const knee = { x: stand.x - 10, y: -10 }
      let near: { x: number; y: number } | null = knee
      if (t > 1.8 && t < 2.6) near = { x: stand.x - 4, y: -30 }
      else if (wipe) near = { x: LOIN.x + 22 + w * 3, y: -46 + w * 3 }
      else if (fold > 0 && fold < 1) near = { x: stand.x - 18, y: -26 }
      else if (away > 0 && away < 1) near = { x: stand.x - 4 + away * 2, y: -30 }
      else if (pat) near = { x: LOIN.x + 22, y: -50 + (RM ? 0 : Math.sin(t * 4) * 2) }
      else if (finger > 0.05) near = { x: stand.x - 20, y: -42 }
      const far = toDoor > 0.05 ? { x: stand.x + 20 + toDoor * 24, y: -30 - toDoor * 12 } : fold > 0 && fold < 1 ? { x: stand.x - 14, y: -24 } : chin ? { x: LOIN.x + 20, y: -34 } : { x: stand.x - 4, y: -8 }
      if (t < 1.0) walker(f, 'leader', 'leader', [[0, IRON_AT + 10, 6], [0.8, stand.x, 8]], { hold: [t < 0.6 ? 'iron' : null, null], grip: 1.5 }, -1, 0.45, 34)
      else f.fig('leader', 'leader', crouched(down, {
        ...stand, lean: 0.05 * down + lean, head: 0.02 + (toDoor > 0.3 ? -0.1 : 0) + (RM ? 0 : Math.sin(T * 0.7) * 0.03), arms,
        hold: [hanky ? 'hanky' : null, null], grip: 0.4,
        reach: [near, far],
      }), 8)
    },
    loin: (f) => {
      const t = f.t
      const wipe = t > 2.6 && t < 8.4
      // he turns his face from the cloth and has it turned back by the chin
      const away = blow(t, 4.6, 0.3, 0.6)
      return { eyes: t > 10.8 && t < 17 ? null : 'shut', head: 0.02 - away * 0.2 + (wipe && !RM ? Math.sin(t * 5) * 0.04 : 0), lean: 0.02 - away * 0.04, sink: 1.2, mouth: t > 15 && t < 17 ? 'open' : null }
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

  'dawn': {
    // the morning, kept in the film's frame (film round 5: the morning's lines had gone to the game's box over black):
    // the yard in the sun, the sheet off the line over them in the grass by the barn and Loin sat beside it with a
    // hand on it; Old Coyle in at the gate and along the yard, slowing; he stops, crouches and lifts the corner of the
    // sheet, lets it fall, backs off; bent double at the hedge; then off out of the gate, fast, for the cart, and Loin
    // hasn't moved
    shots: [S('yard', 5.2, 620, 0.78, 520, 0.8, 200), S('yard', 6.4, 360, 1.0, 372, 1.04, 204), S('yard', 3.8, 560, 0.95, 580, 0.95, 202), S('yard', 6.4, 470, 0.8, 520, 0.8, 200)],
    owns: [],
    cue: 1.6,
    world: (f) => {
      const t = f.t, lw = loopT(f)
      // the sheet over them: four shapes under it, the last a small one, the blood come through on the big ones
      f.draw(SHEET.y - 1, () => {
        const v = f.v
        // one sheet over all of them, the shapes standing up under it
        v.oval(SHEET.x + 56, SHEET.y - 3, 62, 5, '#5a5c60')
        v.oval(SHEET.x + 56, SHEET.y - 4, 60, 4, '#d8d6ce')
        for (const [dx, w, h] of [[0, 30, 9], [34, 28, 8], [66, 30, 9], [98, 12, 5]] as const) {
          v.oval(SHEET.x + dx + w / 2, SHEET.y - h / 2, w / 2 + 2, h / 2 + 1, '#5a5c60')
          v.oval(SHEET.x + dx + w / 2, SHEET.y - h / 2 - 1, w / 2, h / 2, '#d8d6ce')
          if (w > 20) v.oval(SHEET.x + dx + w / 2 - 3, SHEET.y - h / 2, 4, 2, BLOOD.mid)
        }
        v.rect(SHEET.x - 4, SHEET.y - 2, 120, 3, '#c8c6be')
      })
      // Loin sat in the grass beside it, his hand on it; he breathes, and once he looks up at Coyle, and back
      const look = win(t, 8.6, 9.2) * (1 - win(t, 10.4, 11.0))
      f.fig('loin', 'loin', {
        x: SHEET.x - 30, y: SHEET.y + 2, view: 'side', face: 1, sink: 5.4, lean: 0.18 + Math.sin(lw * 1.6) * 0.02, head: 0.3 - look * 0.35,
        legs: [{ a: 1.45, b: 0.15 }, { a: 1.35, b: 0.3 }], arms: [{ a: 0.7, b: 0.3 }, { a: 0.2, b: 0.3 }], reach: [{ x: SHEET.x + 6, y: SHEET.y - 6 }, null],
        marks: ['mouth', 'ribs', 'brand'], eyes: 'shut',
      }, SHEET.y + 2)
      // Coyle: in at the gate, slowing; the corner lifted and dropped; back off; to the hedge; out at the gate, fast
      const lift = win(t, 7.0, 7.4) * (1 - win(t, 8.2, 8.4))
      const crouch = win(t, 6.4, 6.9) * (1 - win(t, 8.4, 8.9))
      const sick = t > 11.8 && t < 15.2 ? Math.abs(Math.sin(lw * 3)) : 0
      const keys = [[0.2, Y.gate + 10, 8], [5.6, SHEET.x + 150, 8], [6.4, SHEET.x + 136, 8], [8.4, SHEET.x + 136, 8], [9.4, SHEET.x + 176, 8], [11.4, 560, -6], [15.4, 560, -6], [19.6, Y.gate + 40, 6]] as const
      if (t < 11.6 || t > 15.2) {
        walker(f, 'coyle', 'coyle', keys, {
          face: t > 8.4 && t < 9.4 ? -1 : undefined, sink: crouch * 3, lean: crouch * 0.25 - (t > 8.4 && t < 9.4 ? 0.1 : 0),
          reach: lift > 0.02 ? [{ x: SHEET.x + 112, y: SHEET.y - 4 - lift * 12 }, null] : [null, null], mouth: t > 7.6 && t < 11 ? 'open' : null,
        }, 1, t > 15.2 ? 0.7 : 0.45, t > 15.2 ? 40 : 26)
      } else {
        // bent double at the hedge, a hand on it
        f.fig('coyle', 'coyle', { x: 560, y: -6, view: 'side', face: -1, lean: 0.55 + sick * 0.12, head: 0.3 + sick * 0.1, legs: [{ a: 0.2, b: 0.15 }, { a: -0.2, b: 0.1 }], reach: [{ x: 538, y: -30 }, null], mouth: 'open' }, -6)
      }
    },
  },
}

/** Where the sheet off the line lies over them in the morning, in the grass by the barn. */
const SHEET = { x: 330, y: 12 } as const

export { BLOOD }
