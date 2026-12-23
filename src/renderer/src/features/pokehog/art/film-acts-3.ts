// The night's film, last part: Barnaby at the plough, the rider he kills, his fight down the yard to the river and his
// drowning at the bend (seen from the post too, through the door, past his father); then the grey light, the iron at
// the forge and into Loin's shoulder, the tub kicked over, the handkerchief, and the riders going in the sunrise with
// their dead across a saddle, past the bike nobody looked at.

import { B, bikePic, R, Y } from './film-sets'
import { IRON } from './stills'
import { BLOOD, burst, FIRE, headBox, kf, NIGHT, path, type Pose, RM, standLimbs, type View, walkLimbs, wisps, wobble } from './film-kit'
import { type Act, brackenAt, DEAD, DOWN, type F, flood, GUARD, holder, HOLDER, LIE, LOIN, PARKED, plough, postHolder, tiedBarnaby, TIED, TUB_OUT, tubOver } from './film-frame'
import { blow, bikeAt, DEF, loopT, pumps, riding, runner, S, struggleArms, struggleLegs, swingArm, UP, walker, win, POST_FRONT, POST_HOLDER, POST_LEADER, POST_WIDE } from './film-moves'

const BB = DEF.barnaby!
const WATER = ['#c8d4dc', '#e8eef2', '#9aaab4'] as const
const SPARK = [FIRE.yellow, FIRE.white, FIRE.orange] as const
/** The barn shot of the morning: the hooks wide, then up the barn to Pip on the last one (seconds). */
const HOOK_SHOT = 7.2
/** The dawn act's cut from Loin sat by them to Coyle at the hedge: with "Coyle is sick in the hedge", not before it. */
export const DAWN_CUT = 19.5
/** When Coyle is done being sick at the hedge and goes (dawn act seconds): in the hedge shot, after the cut. */
const SICK1 = DAWN_CUT + 3.7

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
    // (film round 6: the kick and the club only)
    contact: [[4.85, 5.75, 'guard', 'barnaby']],
    // the guard stepping back off him after the blow, facing him
    backs: [[5.8, 6.8, 'guard']],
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
      const keys = [[0, 650, 12], [2.6, 590, 12], [3.2, 590, 12], [4.5, 626, 12], [6.2, 626, 12], [7.6, 586, 12], [10.5, 586, 12]] as const
      const away = (t < 3.0) || (t > 6.4)
      const gp = path(t, keys, (k) => k)
      const gFace = away ? -1 : 1
      // the lantern low in the far hand, out from his side, swinging as he walks; held out toward him, at the hip, to
      // look at him once he's hit him (film round 7: never up by his own snout)
      const look = win(t, 5.9, 6.2) * (1 - win(t, 6.6, 6.9))
      const swing = RM ? 0 : Math.sin(t * 5) * (gp.moving ? 3 : 0.6)
      const LX = gp.x + gFace * (16 + look * 8) + swing, LY = -24 - look * 4
      // the club in the near hand, in front of him: back past his hip, then across at Barnaby's shoulder, the club
      // itself pointed at it so the blow is seen landing; his fist stays under his own mask the whole swing
      const back = win(t, 5.2, 5.45) * (1 - win(t, 5.45, 5.6))
      const CLUBBED = { x: TIED.x + 2, y: -12 }
      const fist = back > 0 || club > 0 ? { x: gp.x + 4 - 18 * back + club * 24, y: -18 - back * 2 } : null
      walker(f, 'guard', 'rider', keys, {
        face: gFace, hold: ['club', null], grip: -0.4, reach: [fist, { x: LX, y: LY - 4 }],
        ...(club > 0.2 ? { aim: CLUBBED } : back > 0 ? { aim: { x: gp.x - 60, y: -30 } } : {}),
        ...(t > 4.6 && t < 5.4 ? { legs: [{ a: 0.15, b: 0.2 }, { a: 1.3 * kick, b: 0.2 + kick * 0.3 }], lean: -0.15 * kick } : {}),
        ...(t > 5.2 && t < 6.2 ? { lean: 0.05 + club * 0.12 } : {}),
        head: t > 7.6 && !RM ? Math.sin(f.T * 0.6) * 0.06 : undefined,
      }, -1)
      // behind him, as it's in the far hand
      f.draw(GUARD.y - 0.6, () => {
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
        head: -0.25 - strain * 0.15 + kick * 0.3 + hit * 0.35 + wobble(lw, 2, 0.6) * 0.04,
        lean: -0.08 - strain * 0.12 + hit * 0.04 - kick * 0.1,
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
      if (t > 7.6) for (const [i, id] of ['r1', 'r2', 'r3'].entries()) if (t > 7.6 + i * 0.7) runner(f, id, 'rider', [[7.6 + i * 0.7, Y.door + 30, -2 + i * 6], [10.6 + i * 0.7, 540 - i * 72, 4 + i * 6]], {}, 1)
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
    // (film round 6: only the blows themselves; between them everyone keeps a head's width apart)
    contact: [[1.25, 1.4, 'barnaby', 'r1'], [3.45, 3.6, 'barnaby', 'r2'], [6.85, 7.05, 'r3', 'barnaby'], [7.75, 7.95, 'r4', 'barnaby'], [8.4, 8.6, 'r4', 'barnaby'], [9.4, 16, 'r5', 'barnaby'], [9.4, 16, 'r6', 'barnaby'], [9.6, 10.0, 'r5', 'r6']],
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
        // (film round 8: turned only once he's stopped, and round again before he runs on)
        const turned = (t > 1.0 && t < 1.95) || (t > 3.0 && t < 4.3) || (t > 6.6 && t < 7.4) || (t > 8.1 && t < 8.7)
        const swing = t < 2.4 ? sw1 : sw2
        const fists = t > 6.5 && t < 9.0
        runner(f, 'barnaby', BB, keys, {
          mouth: 'roar', marks: ['brow', 'hands'], hold: [t < 4.4 ? 'share.wet' : null, null], grip: 1.2,
          face: turned ? -1 : 1,
          lean: turned ? (fists ? 0.15 + (p3 + p4) * 0.2 : 0.2 + swing * 0.25) : clubbed > 0 ? 0.35 * clubbed : undefined,
          head: clubbed > 0 ? 0.3 * clubbed : undefined,
          arms: turned && !fists ? [swingArm(swing), { a: 0.5, b: 0.8 }] : undefined,
          reach: !fists ? undefined
            : p3 > 0.05 ? [{ x: 1052 - 26 - p3 * 30, y: -56 }, { x: 1040, y: -40 }]
            : p4 > 0.05 ? [{ x: 1052 - 26 - p4 * 30, y: -58 }, { x: 1040, y: -42 }]
            : turned ? [{ x: 1036, y: -50 }, { x: 1042, y: -42 }] : undefined,
        }, 1)
      } else {
        // (film round 5: brought down at the bank by the two of them, apart, and still fighting: one round in front
        // between him and the water dragging him on by the arm, one behind with his arms round his middle; he goes to
        // his knees roaring and they haul him toward the water, a pull at a time)
        const lw = loopT(f)
        const k = win(t, 10.0, 10.5)
        const tug = RM ? 0 : Math.max(0, Math.sin(lw * 3.1)) * 1
        const bx = 1228 + k * 6 + win(t, 10.5, 15.0) * 30 + tug * 3
        f.fig('barnaby', BB, {
          x: bx, y: 16, view: 'side', face: 1, lean: -0.15 * k - tug * 0.1, head: -0.2 + wobble(lw, 5, 2.2) * 0.15,
          mouth: 'roar', marks: ['brow', 'hands'], arms: struggleArms(lw * 1.4, 4, 1), legs: struggleLegs(lw * 1.3, 6, 0.9),
        }, 16)
      }
      if (t >= 10.0) {
        const lw = loopT(f)
        const tug = RM ? 0 : Math.max(0, Math.sin(lw * 3.1))
        const bx = 1228 + win(t, 10.0, 10.5) * 6 + win(t, 10.5, 15.0) * 30 + tug * 3
        // behind him, arms round his middle, braced
        // (film round 8: at arm's length, both fists in the back of his belt, hauling back on it with his heels dug
        // in and dragged a step at a time: his head well clear of Barnaby's)
        const drag = RM ? 0 : Math.sin(lw * 3.1 + 1.2)
        f.fig('r6', 'rider', {
          x: bx - 80 + wobble(lw, 2, 2) * 2, y: 12, view: 'side', face: 1, lean: -0.14 - Math.max(0, drag) * 0.08 + wobble(lw, 3, 2) * 0.03,
          legs: [{ a: -0.5 + drag * 0.15, b: 0.6 }, { a: 0.5 - drag * 0.2, b: 0.3 + Math.max(0, -drag) * 0.3 }], reach: [{ x: bx - 16, y: -24 }, { x: bx - 12, y: -18 }],
        }, 12)
        // in front, between him and the water, a fist in his collar, leaning back on it
        f.fig('r5', 'rider', { x: bx + 70 + tug * 4, y: 20, view: 'side', face: -1, lean: -0.18 - tug * 0.1, legs: walkLimbs(10.0 + win(t, 10.5, 15.0) * 2.4, 0.4).legs, reach: [{ x: bx + 10, y: -26 }, { x: bx + 6, y: -20 }] }, 20)
      }
      const k1 = win(t, 1.3, 1.8)
      if (t < 1.3) runner(f, 'r1', 'rider', [[0, 440, 6], [0.95, 612, 8]], { reach: t > 0.8 ? [{ x: 660, y: -60 }, null] : [null, null] }, 1)
      else f.fig('r1', 'rider', { x: 612 - k1 * 22, y: 8 + k1 * 7, view: 'side', face: 1, rot: -k1 * 1.5, legs: [{ a: 0.6 * k1, b: 0.2 }, { a: 0.3, b: 0.4 * k1 }], arms: [{ a: 2.4 * k1, b: 0.4 }, { a: 2.0 * k1, b: 0.6 }], marks: ['bleed', 'throat'] }, 8)
      const k2 = win(t, 3.55, 4.0)
      if (t < 3.55) { if (t > 1.8) runner(f, 'r2', 'rider', [[1.8, 545, 14], [3.0, 802, 14]], {
        hold: ['club', null], grip: -0.4, arms: t > 3.0 ? [swingArm(win(t, 3.0, 3.4) * 0.6), { a: 0.2, b: 0.3 }] : undefined,
      }, 1) }
      else f.fig('r2', 'rider', { x: 802 - k2 * 34, y: 14, view: 'side', face: 1, rot: -k2 * 1.45, legs: [{ a: 0.8 * k2, b: 0.2 }, { a: 0.2, b: 0.6 * k2 }], arms: [{ a: 1.8, b: 1.2 }, { a: 1.6, b: 1.4 }], marks: ['gore'] }, 14)
      // r3 catches him up and gets a hand on his shoulder; turned on, hit in the face, and down on his back
      const k3 = win(t, 6.95, 7.3)
      if (t < 6.95) runner(f, 'r3', 'rider', [[0.3, 200, 8], [6.3, 970, 12], [6.6, 976, 12]], { reach: t > 6.3 ? [{ x: 1034, y: -58 }, { x: 1028, y: -44 }] : undefined, head: p3 > 0.8 ? -0.3 : undefined }, 1)
      else f.fig('r3', 'rider', { x: 976 - k3 * 22, y: 12, view: 'side', face: 1, rot: -k3 * 1.5, head: -0.3, legs: [{ a: 0.7 * k3, b: 0.2 }, { a: 0.2, b: 0.5 * k3 }], arms: [{ a: 2.6 * k3, b: 0.3 }, { a: 2.2 * k3, b: 0.6 }], marks: ['bleed'] }, 12)
      // r4 in with a club across his shoulders; he turns and knocks him flat
      const k4 = win(t, 8.5, 8.9)
      const club = win(t, 7.55, 7.85)
      if (t < 8.5) runner(f, 'r4', 'rider', [[0.3, 100, 6], [7.3, 880, 8], [7.6, 976, 8]], {
        hold: ['club', null], grip: -0.4, arms: t > 7.2 ? [swingArm(club), { a: 0.3, b: 0.4 }] : undefined, lean: club > 0.5 ? 0.15 : undefined, head: p4 > 0.8 ? -0.35 : undefined,
      }, 1)
      else f.fig('r4', 'rider', { x: 976 - k4 * 30, y: 8, view: 'side', face: 1, rot: -k4 * 1.5, head: -0.35, legs: [{ a: 0.8 * k4, b: 0.2 }, { a: 0.2, b: 0.6 * k4 }], arms: [{ a: 2.4 * k4, b: 0.5 }, { a: 2.0 * k4, b: 0.6 }], marks: ['bleed'] }, 8)
      // the last two after him and into him at the bank (drawn there from 10.0, above); (film round 7) the second a
      // body behind the first and further off, so the two never run as one over the fallen
      for (const [i, id] of ['r5', 'r6'].entries()) {
        const x0 = 176 - i * 62
        if (t < 10.0) runner(f, id, 'rider', (i ? [[0.3, x0, 0], [8.8, 770, 0], [9.7, 1104, 6], [10.0, 1158, 12]] : [[0.3, x0, 10], [8.8, 860, 20], [9.399, 1060, 20], [9.4, 1268, 20], [10.0, 1298, 20]]) as [number, number, number][], { lean: t > 9.6 ? 0.3 : undefined }, 1)
      }
    },
    sprays: [
      { set: 'yard', t0: 1.32, x: 652, y: -60, a: Math.PI + 0.6, spread: 0.7, v: 120, n: 22, seed: 91, floor: 8 },
      { set: 'yard', t0: 3.58, x: 852, y: -40, a: Math.PI + 0.3, spread: 0.8, v: 110, n: 20, seed: 92, floor: 14 },
      { set: 'yard', t0: 6.96, x: 994, y: -60, a: Math.PI + 0.4, spread: 0.6, v: 90, n: 12, seed: 94, floor: 12 },
      { set: 'yard', t0: 8.5, x: 994, y: -60, a: Math.PI + 0.4, spread: 0.6, v: 90, n: 12, seed: 95, floor: 8 },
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
    // (film round 8: the camera going in on the cloth held up to the lamp and folded, and in again on the finger and the
    // pats at the end, rather than the same medium twice)
    shots: [S('barn', 4.0, 386, 1.2, 392, 1.22, 210), POST_WIDE(3.6), S('barn', 3.2, 372, 1.16, 400, 1.3, 212), S('barn', 3.6, 440, 1.0, 452, 1.0, 206), POST_FRONT(3.2, 1.06, 1.1), S('barn', 3.0, 432, 1.08, 396, 1.3, 210)],
    owns: ['leader'],
    cue: 2.6,
    world: (f) => {
      const t = f.t, T = f.T
      const down = win(t, 1.0, 1.8)
      const wipe = t > 2.6 && t < 8.4
      const w = RM ? 0 : Math.sin(t * 5)
      const chin = t > 5.0 && t < 7.4
      const pat = (t > 15.0 && t < 17.0) || (t > 20.4 && t < 21.8)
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
      // held up to the lamp and looked at, then folded, in two and in two again, and put away
      const eye = win(t, 8.4, 8.7) * (1 - win(t, 8.9, 9.1))
      const fold = win(t, 9.0, 9.8), away = win(t, 9.8, 10.5)
      const hanky = t > 1.8 && t < 10.5
      const toDoor = win(t, 11.0, 11.6) * (1 - win(t, 13.0, 13.6))
      const finger = win(t, 18.2, 18.7) * (1 - win(t, 19.8, 20.3))
      const knee = { x: stand.x - 10, y: -10 }
      let near: { x: number; y: number } | null = knee
      if (t > 1.8 && t < 2.6) near = { x: stand.x - 4, y: -30 }
      else if (wipe) near = { x: LOIN.x + 22 + w * 3, y: -46 + w * 3 }
      else if (eye > 0.05) near = { x: stand.x - 12, y: -30 - eye * 24 }
      else if (fold > 0 && fold < 1) near = { x: stand.x - 18, y: -26 }
      else if (away > 0 && away < 1) near = { x: stand.x - 4 + away * 2, y: -30 }
      else if (pat) near = { x: LOIN.x + 22, y: -50 + (RM ? 0 : Math.sin(t * 4) * 2) }
      else if (finger > 0.05) near = { x: stand.x - 20, y: -42 }
      const far = toDoor > 0.05 ? { x: stand.x + 20 + toDoor * 24, y: -30 - toDoor * 12 } : fold > 0 && fold < 1 ? { x: stand.x - 14, y: -24 } : chin ? { x: LOIN.x + 20, y: -34 } : { x: stand.x - 4, y: -8 }
      if (t < 1.0) walker(f, 'leader', 'leader', [[0, IRON_AT + 10, 6], [0.8, stand.x, 8]], { hold: [t < 0.6 ? 'iron' : null, null], grip: 1.5 }, -1, 0.45, 34)
      else f.fig('leader', 'leader', crouched(down, {
        ...stand, lean: 0.05 * down + lean, head: 0.02 + (toDoor > 0.3 ? -0.1 : 0) - eye * 0.2 + (RM ? 0 : Math.sin(T * 0.7) * 0.03), arms,
        hold: [hanky ? 'hanky' : null, null], grip: 0.4,
        reach: [near, far],
      }), 8)
    },
    loin: (f) => {
      const t = f.t
      const wipe = t > 2.6 && t < 8.4
      // he turns his face from the cloth and has it turned back by the chin
      // and again as the cloth is folded, and from each pat on the cheek
      const away = Math.max(blow(t, 4.6, 0.3, 0.6), blow(t, 9.3, 0.3, 0.8) * 0.8, blow(t, 20.6, 0.1, 0.4) * 0.5, blow(t, 21.3, 0.1, 0.4) * 0.5)
      return { eyes: t > 10.8 && t < 17 ? null : 'shut', head: 0.02 - away * 0.2 + (wipe && !RM ? Math.sin(t * 5) * 0.04 : 0), lean: 0.02 - away * 0.04, sink: 1.2, mouth: (t > 15 && t < 17) || (t > 20.4 && t < 21.8) ? 'open' : null }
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
            // (film round 6: round behind the parked bikes, never through them, and in to his own from behind it)
            if (t > t0) walker(f, id, who, [[t0, Y.door + 30, 2], [t0 + 0.4, Y.door + 60, -4], [mount - 0.6, bx - 14, -4], [mount - 0.2, bx - 10, y]], i === 1 ? { hold: [null, 'gloves'] } : {}, 1, 0.45, i === 1 ? 34 : 30)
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
    // the morning, kept in the film's frame: the yard in the sun, Old Coyle in at the field gate and along the yard,
    // slowing as he sees them; Loin sat in the grass by the sheet off the line, a hand on it, the shapes of them under
    // it; Coyle crouches and lifts its corner, and lets it fall, and backs away with his hand over his mouth, and goes;
    // Loin up on his knees and along the sheet to put its corner straight over their feet, and back; Coyle bent double
    // at the hedge, sick; then out of the gate, fast, for the cart
    // (film round 6: each line over its own business, Loin whole in every shot he's in, the sheet a sheet over bodies,
    // the sick at the hedge and not red, and no still ending: it ends on Coyle going out of the gate)
    // (film round 9: Loin up, to the corner and back while the first line is read, and sat by them again for "He's
    // sitting in the yard with them", the camera going in on him there; the cut to Coyle comes with its own line)
    // (film round 10: the first shot stops short of the sheet's foot, so no corner of it pokes in at its edge)
    shots: [S('yard', 5.2, 840, 0.85, 680, 0.85, 200), S('yard', 6.4, 392, 1.0, 398, 1.02, 204), S('yard', DAWN_CUT - 11.6, 372, 1.1, 330, 1.24, 206, 210), S('yard', 6.6, 790, 0.95, 860, 0.95, 202)],
    owns: [],
    cue: 1.4,
    under: [[0.6, 5.2], [4.4, 11.6], [18.0, 25.6]],
    // Coyle backing off from what he's seen, his hand over his mouth, before he turns and goes
    backs: [[8.6, 10.0, 'coyle']],
    world: (f) => {
      const t = f.t, lw = loopT(f)
      // the corner: lifted by Coyle and dropped back turned over, till Loin pulls it straight
      const lift = win(t, 6.9, 7.3) * (1 - win(t, 8.1, 8.3))
      const back = { x: SHEET.x + 134, y: SHEET.y + 4 }
      const pull = win(t, PULL[0], PULL[1])
      sheetOver(f, lift > 0.02 ? { x: SHEET.x + 116, y: SHEET.y - 6 - lift * 14 } : t > 8.3 && pull < 1 ? { x: back.x - pull * 18, y: back.y - Math.sin(pull * Math.PI) * 10 } : null)
      // Loin: sat at the head of it, a hand on it; he looks up once at Coyle, and after him as he goes; then up off the
      // grass and along the near side of it on his feet, round its foot, down on his knees there to pull the corner
      // straight over their feet, a while there; and up, and back along it to its head, and down beside it again
      // (film round 8: never a glide in one crouch, never on top of them: on his feet beside the sheet, then sat by it)
      const look = win(t, 8.6, 9.2) * (1 - win(t, 10.4, 11.0))
      const marks = ['mouth', 'ribs', 'brand']
      // (film round 9) sat again by the sheet's head under "He's sitting...": his hand going over it, his head down
      const stroke = RM ? 0 : 0.5 - 0.5 * Math.cos(win(t, LOIN_UP[5] + 0.8, LOIN_UP[5] + 4.4) * Math.PI * 4)
      const settle = win(t, LOIN_UP[5], LOIN_UP[5] + 1.2)
      if (t < LOIN_UP[0] || t > LOIN_UP[5]) loinBySheet(f, { head: 0.3 - look * 0.35 + settle * 0.04 + Math.sin(lw * 0.8) * 0.03 * settle, hand: { x: SHEET.x + 8 + stroke * 18, y: SHEET.y - 8 - stroke } })
      else if (t < LOIN_UP[1] || t > LOIN_UP[4]) {
        // getting up off the grass, or down again: the hips rising from sat to stood (or back), a hand on his knee
        const k = t < LOIN_UP[1] ? win(t, LOIN_UP[0], LOIN_UP[1]) : 1 - win(t, LOIN_UP[4], LOIN_UP[5])
        f.fig('loin', 'loin', {
          x: SHEET.x - 32 + k * 6, y: SHEET.y + 2 + k * 4, view: 'side', face: 1, sink: 5.4 * (1 - k), lean: 0.18 + Math.sin(k * Math.PI) * 0.3,
          head: 0.3, legs: [{ a: 1.45 * (1 - k), b: 0.15 + Math.sin(k * Math.PI) * 0.5 }, { a: 1.35 * (1 - k), b: 0.3 * (1 - k) }],
          arms: [{ a: 0.7 * (1 - k) + 0.3, b: 0.3 }, { a: 0.2, b: 0.3 }], reach: [k < 0.6 ? { x: SHEET.x - 14 + k * 10, y: SHEET.y - 6 - k * 10 } : null, null], marks, eyes: 'shut',
        }, SHEET.y + 2 + k * 4)
      } else {
        // on his feet along the near side of it to past its foot, down on one knee there facing back along it, the
        // corner pulled straight; up, and back along it the way he came
        // (film round 9: a kneel that reads as one, the near knee up and its foot planted, the far knee on the grass
        // with its shin flat out behind him, the hips down between them; never a stooped stand)
        const FOOT = SHEET.x + 146
        // (round 9: a step nearer than his walk along the sheet, so his knees stay over the frame's foot bar)
        const KNEEL_Y = SHEET.y + 3
        const keys = [[LOIN_UP[1], SHEET.x - 26, SHEET.y + 6], [LOIN_UP[2], FOOT, KNEEL_Y], [LOIN_UP[3], FOOT, KNEEL_Y], [LOIN_UP[4], SHEET.x - 26, SHEET.y + 6]] as const
        const kneel = win(t, LOIN_UP[2], LOIN_UP[2] + 0.4) * (1 - win(t, LOIN_UP[3] - 0.4, LOIN_UP[3]))
        if (kneel > 0) {
          const tug = pull > 0 && pull < 1 ? 1 : 0
          f.fig('loin', 'loin', {
            x: FOOT, y: KNEEL_Y, view: 'side', face: -1, sink: 3.0 * kneel, lean: 0.08 * kneel + tug * 0.14 + Math.sin(lw * 1.2) * 0.02,
            head: 0.24 + (t > PULL[1] && t < LOIN_UP[3] - 0.5 ? 0.12 + Math.sin(lw * 0.9) * 0.04 : 0),
            legs: [{ a: 1.45 * kneel, b: 1.3 * kneel }, { a: -0.3 * kneel, b: 1.3 * kneel }],
            arms: [{ a: 0.5, b: 0.4 }, { a: 0.9 * kneel, b: 0.5 }],
            reach: [pull > 0 && pull < 1 ? { x: back.x - pull * 18, y: back.y - Math.sin(pull * Math.PI) * 10 - 2 } : kneel > 0.6 ? { x: FOOT - 24, y: SHEET.y - 4 } : null, null],
            marks, eyes: 'shut',
          }, KNEEL_Y)
        } else walker(f, 'loin', 'loin', keys, { head: 0.3, lean: 0.06, marks, eyes: 'shut' }, 1, 0.42, 24)
      }
      // Coyle: in at the gate, slowing; crouched at the foot of it and the corner lifted and dropped; backing off, his
      // hand to his mouth; away across the yard to the hedge, bent double and sick; up, a sleeve across his mouth, and
      // out of the gate
      const crouch = win(t, 6.2, 6.7) * (1 - win(t, 8.3, 8.8))
      const keys = [[0, 930, 6], [4.4, 560, 8], [5.6, 488, 8], [6.2, 478, 8], [8.8, 478, 8], [9.8, 506, 8], [10.2, 512, 8], [12.6, 806, 2], [12.8, 820, 1], [SICK1 + 0.1, 820, 1], [SICK1 + 0.9, 830, 2], [SICK1 + 2.3, 905, 6], [SICK1 + 3.9, 1010, 6]] as const
      const SICK0 = 12.8, AT = 820
      if (t < SICK0 || t > SICK1) {
        const fast = (t > 10.2 && t < 12.8) || t > SICK1 + 0.9
        const p = path(t, keys, (k) => k)
        const face: 1 | -1 = t < 10.0 ? -1 : 1
        walker(f, 'coyle', 'coyle', keys, {
          face: t < 10.0 ? -1 : undefined, sink: crouch * 3.2, lean: crouch * 0.25 + (t > 8.8 && t < 9.8 ? -0.12 : 0) + (fast ? 0.14 : 0),
          reach: lift > 0.02 ? [{ x: SHEET.x + 116, y: SHEET.y - 6 - lift * 14 }, null]
            : (t > 8.6 && t < 11.4) || (t > SICK1 && t < SICK1 + 0.9) ? [mouthOf('coyle', p.x, p.y, face), null] : [null, null],
          mouth: t > 7.2 && t < 8.6 ? 'open' : null, eyes: t > 7.2 && t < 9.8 ? 'wide' : null,
        }, 1, fast ? 0.75 : 0.45, fast ? 44 : 26)
      } else {
        // bent double at the hedge, a hand on it, heaving
        const heave = RM ? 0.6 : Math.max(0, Math.sin((t - SICK0) * 2.6))
        const pose: Pose = { x: AT, y: 1, view: 'side', face: 1, lean: 0.62 + heave * 0.14, head: 0.32 + heave * 0.12, legs: [{ a: 0.25, b: 0.2 }, { a: -0.2, b: 0.15 }], reach: [{ x: AT + 28, y: -22 }, null] }
        f.fig('coyle', 'coyle', pose, 1)
        const m = mouthOf('coyle', AT, 1, 1, pose)
        sick(f, m, heave, t - SICK0, AT + 34)
      }
      if (t > SICK1) sick(f, { x: 0, y: 0 }, 0, 9, AT + 34)
    },
  },

  'dawn.yard': {
    // Loin and the sheet, his hand going over it; Coyle back up the yard with his handcart, Bracken lifting her head at
    // the cart and putting it down again; Coyle leaves the cart by the sheet's foot and comes round behind it, and down
    // on his heels beside Loin, his hand on the sheet by Loin's. In the barn, the hooks empty and Pip on the last one,
    // where Hester was, and not coming down, the camera going up the barn to her; then down she comes, out over the yard
    // to him, onto the grass by his hand and up onto his knee, and Coyle up and back to the cart, backing it in
    // (film round 8: Coyle on the yard's ground the whole way, never behind Loin's head; the barn's last hook close)
    shots: [
      S('yard', 3.6, 340, 1.12, 356, 1.18, 206), S('yard', 2.8, 566, 0.8, 520, 0.8, 198), S('yard', 7.6, 236, 0.9, 252, 0.92, 204),
      UP('barn', HOOK_SHOT, 690, 0.8, 698, 1.95, -126, 0.3), S('yard', 28 - 14 - HOOK_SHOT, 360, 1.0, 368, 1.0, 206),
    ],
    owns: ['bracken', 'tusker', 'marjoram', 'small'],
    cue: 0.9,
    under: [[0.4, 6.4], [6.4, 14.0], [14.0, 14 + HOOK_SHOT], [14 + HOOK_SHOT, 28.0]],
    world: (f) => {
      const t = f.t, lw = loopT(f)
      if (f.set === 'barn') { lastHook(f, t); return }
      sheetOver(f, null)
      // Bracken: her head up at the cart's creak, and down again; once more as Coyle goes down by Loin; her tail, once
      const head = win(t, 4.4, 4.9) * (1 - win(t, 6.6, 7.2)) + win(t, 8.8, 9.2) * (1 - win(t, 10.6, 11.2)) * 0.6
      brackenAt(f, Y.door + 29, -2, head, RM ? 0 : win(t, 10.0, 10.4) * (1 - win(t, 10.4, 10.8)))
      // Loin: his hand going over the sheet, twice, then still; his head up at the cart's creak and down again; a
      // little further down when Coyle's hand comes by his; he lets Pip onto his knee
      const pat = win(t, CY.hand, CY.hand + 0.6) * (1 - win(t, CY.up - 0.4, CY.up))
      const stroke = RM ? 0 : 0.5 - 0.5 * Math.cos(win(t, 0.4, 3.0) * Math.PI * 4)
      const hear = win(t, 2.8, 3.3) * (1 - win(t, 5.0, 5.6))
      loinBySheet(f, { head: 0.32 + pat * 0.1 - hear * 0.22 + Math.sin(lw * 0.8) * 0.03, hand: { x: SHEET.x + 8 + (t < 3.0 ? stroke * 18 : 0), y: SHEET.y - 8 - (t < 3.0 ? stroke : 0) } })
      // Coyle pulling the cart up the yard by its shafts, low in the yard, and leaving it by the sheet's foot; round
      // behind the sheet (on the yard's ground, the sheet between them) and down on his heels beside Loin, a hand on
      // the sheet by his; then up, back to the shafts, and the cart backed in close
      const keys = [
        [0, 700, 18], [4.4, 470, 18], [5.6, CART_AT - 74, 8], [CY.go, CART_AT - 74, 8], [CY.at, CY.x, 0], [CY.up + 0.4, CY.x, 0],
        [CY.back, CART_AT - 80, 8], [CY.shafts, CART_AT - 74, 8], [28.0, CART_AT - 116, 8],
      ] as const
      const pulling = t < 6.0 || t > CY.shafts
      const cp = path(t, keys, (k) => k)
      const cartX = t < 6.0 || t > CY.shafts ? cp.x + 74 : CART_AT
      const cartY = t < 6.0 ? cp.y : 8
      const roll = cartX / 13
      f.draw(cartY - 0.5, () => cartAt(f.v, cartX, cartY, -1, roll))
      // down on his heels and up again
      const down = win(t, CY.at, CY.at + 0.5) * (1 - win(t, CY.up, CY.up + 0.4))
      const hand = { x: COYLE_HAND.x, y: COYLE_HAND.y + Math.sin(lw * 1.2) * 0.4 }
      walker(f, 'coyle', 'coyle', keys, {
        // (backing the cart in he faces the way it goes, pulling it by the shafts; turned at them, not walking)
        face: t > CY.shafts - 0.25 && t <= CY.shafts + 0.05 ? -1 : undefined,
        sink: down * 3.4, lean: down * 0.28 + (pulling ? 0.22 : 0),
        reach: pulling ? [{ x: cp.x + 8, y: cp.y - 24 }, { x: cp.x + 4, y: cp.y - 25 }] : pat > 0.05 ? [hand, null] : [null, null],
        eyes: pat > 0.5 ? 'shut' : null,
      }, -1, 0.45, 26)
      // Pip: down from the barn's roof in a glide, onto the grass by his hand, a hop nearer, and up onto his knee
      pip(f, t, 14 + HOOK_SHOT)
    },
  },

  'dawn.graves': {
    // the top field, the four graves in a row and the boards at their heads, the last with only grass under its board;
    // Brother Ebb shutting his book; one at a time they come forward and put something on a grave and go off down the
    // field to the gate; Coyle last, a hand on Loin's shoulder at the end of the row, and gone; Loin doesn't move, and
    // Pip doesn't leave him
    // (film round 8: the camera going slowly in to Loin and Pip as the village goes, ending on the closer drawing)
    shots: [S('yard', 12.4, 1096, 0.86, 1150, 1.0, 200)],
    owns: [],
    cue: 0.8,
    under: [[0.4, 12.4]],
    world: (f) => {
      const t = f.t, lw = loopT(f)
      for (const [i, gx] of GRAVES.entries()) f.draw(-1, () => graveAt(f.v, gx, 2, i === 3, t > 1.9 + i * 2.1 ? 1 : 0))
      // Loin at the foot of the row, by the empty one, his head down; Pip on the grass at his feet
      f.fig('loin', 'loin', { x: 1216, y: 12, view: 'side', face: -1, head: 0.34 + Math.sin(lw * 0.7) * 0.03, lean: 0.06, marks: ['mouth', 'ribs', 'brand'], eyes: 'shut', legs: [{ a: 0.04, b: 0 }, { a: -0.04, b: 0 }], arms: [{ a: 0.1, b: 0.1 }, { a: -0.05, b: 0.1 }] }, 12)
      f.draw(14, () => pigeon(f.v, 1192, 14, -1, null, RM ? 0 : Math.max(0, Math.sin(lw * 1.7)) * 0.5))
      // Ebb at the head of the row, shutting his book, and the first away down the field
      walker(f, 'ebb', 'ebb', [[0, 930, -2], [0.6, 930, -2], [3.4, 790, 0], [6.0, 640, 2]], { arms: t < 0.6 ? [{ a: 1.2 - win(t, 0, 0.6) * 0.6, b: 1.4 }, { a: 1.1 - win(t, 0, 0.6) * 0.6, b: 1.5 }] : undefined }, -1)
      // the three of them, one at a time: forward to a grave, down to it, up, and away down the field
      for (const [i, who] of ['jory', 'mags', 'pell'].entries()) {
        const t0 = 1.0 + i * 2.1, gx = GRAVES[i]!
        const home = 990 + i * 58
        // (film round 8: on the field's ground, not up in the hedge, and facing the way they walk)
        const keys = [[0, home, -2], [t0, home, -2], [t0 + 0.5, gx + 20, 0], [t0 + 1.5, gx + 20, 0], [t0 + 2.4, gx - 40, 0], [t0 + 2.4 + (gx - 40 - 760) / 50, 760, 2]] as const
        const down = win(t, t0 + 0.5, t0 + 0.8) * (1 - win(t, t0 + 1.2, t0 + 1.5))
        walker(f, who, who, keys, { lean: down * 0.55, reach: down > 0.1 ? [{ x: gx + 4, y: -4 }, null] : [null, null], face: t > t0 && t < t0 + 1.5 ? -1 : undefined }, -1)
      }
      // Coyle: past the far end of the row, in to Loin's back, a hand on his shoulder, then away round the end of it
      // (film round 7: from behind him, the hand on the shoulder and the two heads apart, never a hand over his face)
      const ck = [[0, 1290, -2], [7.6, 1290, -2], [8.4, 1278, 4], [10.6, 1278, 4], [12.4, 1350, 0], [15.0, 1470, 0]] as const
      const pat = win(t, 8.4, 8.8) * (1 - win(t, 10.2, 10.6))
      walker(f, 'coyle', 'coyle', ck, { reach: pat > 0.05 ? [{ x: 1240, y: -18 }, null] : [null, null], face: t > 7.6 && t < 10.6 ? -1 : undefined }, -1)
    },
  },
}

/** Where the sheet off the line lies over them in the morning, in the grass by the barn. */
export const SHEET = { x: 330, y: 12 } as const
/**
 * Loin in the dawn act: up off the grass, at the sheet's foot, down on his knees there, up, back, sat again (seconds).
 * (Film round 10: the sit takes 0.8 s, bent over with a hand down to the grass on the way, never a drop in a frame.)
 */
export const LOIN_UP = [9.0, 9.5, 10.9, 12.3, 13.55, 14.35] as const
/** The corner pulled straight over their feet. */
const PULL = [11.4, 12.1] as const
/** Where Coyle leaves his cart (its wheel) in the yard, clear of the sheet and whole in the two-shot. */
const CART_AT = 504
/** Coyle in the yard act: off the shafts, beside Loin (behind the sheet, clear of Loin's head), up, back at the cart. */
const CY = { go: 7.0, at: 8.4, hand: 9.0, x: 398, up: 24.4, back: 25.9, shafts: 26.3 } as const
/** Where his hand goes: on the sheet by Loin's, past Loin's fingers (never on his face). */
const COYLE_HAND = { x: SHEET.x + 22, y: SHEET.y - 18 } as const
/** Where the graves are in the top field, in a row, the last with nobody in it. */
const GRAVES = [960, 1010, 1060, 1110] as const

/** The sick: pale, never red. */
const SICK = ['#d8d0a0', '#b8ae78', '#ece6c4'] as const

/** Where someone's mouth is, at (x, y) facing `face`: the front of their snout, low on it. */
function mouthOf(who: string, x: number, y: number, face: 1 | -1, p?: Pose): { x: number; y: number } {
  const h = headBox(who, p ?? { x, y, view: 'side', face }, 0)
  if (!h) return { x, y: y - 40 }
  return { x: face > 0 ? h.r - 1 : h.l + 1, y: h.t + (h.b - h.t) * 0.74 }
}

/** Coyle being sick: a pale stream from his mouth to the grass on each heave, and what's on the grass already. */
function sick(f: F, m: { x: number; y: number }, heave: number, since: number, at: number): void {
  const v = f.v
  f.draw(2, () => {
    const pool = Math.min(1, since / 3)
    v.oval(at, 2, 4 + pool * 6, 1.5 + pool, SICK[1])
    v.oval(at - 1, 1.6, 2 + pool * 4, 1 + pool * 0.6, SICK[0])
    if (heave > 0.35) for (let k = 0; k < 7; k++) {
      const q = RM ? k / 7 : ((f.T * 3.2 + k / 7) % 1)
      const x = m.x + 2 + q * 3 + ((k * 3) % 2), y = m.y + 2 + q * (1 - m.y)
      v.rect(x, y, 2, 2, SICK[k % 3]!)
    }
  })
}

/** Loin sat in the grass at the head of the sheet, side on, facing along it, a hand on it. */
function loinBySheet(f: F, o: { head: number; hand: { x: number; y: number } }): void {
  const lw = loopT(f)
  f.fig('loin', 'loin', {
    x: SHEET.x - 32, y: SHEET.y + 2, view: 'side', face: 1, sink: 5.4, lean: 0.18 + Math.sin(lw * 1.6) * 0.02, head: o.head,
    legs: [{ a: 1.45, b: 0.15 }, { a: 1.35, b: 0.3 }], arms: [{ a: 0.7, b: 0.3 }, { a: 0.2, b: 0.3 }], reach: [o.hand, null],
    marks: ['mouth', 'ribs', 'brand'], eyes: 'shut',
  }, SHEET.y + 2)
}

/**
 * The sheet off the line over them, side on: three of them side by side under it and the small shape at the near edge,
 * the cloth over each one's head, shoulders, chest, hips, knees and feet, so it reads as bodies under it, as the yard
 * map's sheet does; the blood come through in a few places, dark. `corner`, the foot's corner held up off them.
 */
function sheetOver(f: F, corner: { x: number; y: number } | null): void {
  const v = f.v
  // a body's line along its length, from the head (x 0) to the toes, in heights over the ground
  const PROFILE: readonly (readonly [number, number])[] = [[0, 2], [2, 8], [6, 11], [11, 10], [14, 7], [17, 9], [24, 11], [34, 10], [42, 8], [50, 9], [58, 7], [70, 8], [78, 5], [92, 4], [100, 5], [104, 10], [107, 9], [110, 2]]
  const body = (x0: number, y0: number, k: number, lit: string, mid: string, dark: string) => {
    const pts: [number, number][] = [[x0 - 3, y0 + 1]]
    for (const [px, h] of PROFILE) pts.push([x0 + px * k, y0 - h * k])
    pts.push([x0 + 110 * k + 3, y0 + 1])
    v.tri(pts.map(([a, b]) => [a, b - 1] as const), '#4a4c50')
    v.tri(pts, mid)
    // the light along its top
    for (let i = 1; i < PROFILE.length; i++) {
      const [ax, ah] = PROFILE[i - 1]!, [bx, bh] = PROFILE[i]!
      v.line(x0 + ax * k, y0 - ah * k, x0 + bx * k, y0 - bh * k, lit, 1.4)
    }
    // the folds where it hangs between them
    for (const fx of [12, 46, 76]) v.line(x0 + fx * k, y0 - 3, x0 + fx * k + 2, y0, dark, 1)
  }
  f.draw(SHEET.y - 1.5, () => {
    body(SHEET.x + 2, SHEET.y - 5, 1, '#f0ece2', '#cfcabd', '#a8a498')
    body(SHEET.x, SHEET.y - 2, 1.02, '#f4f0e6', '#d8d4c8', '#aeaa9e')
    // the small one at the near edge: a short shape, nothing more
    const k = 0.42
    const pts: [number, number][] = [[SHEET.x + 6, SHEET.y + 2], [SHEET.x + 8, SHEET.y - 4], [SHEET.x + 14, SHEET.y - 6], [SHEET.x + 26, SHEET.y - 5], [SHEET.x + 38, SHEET.y - 4], [SHEET.x + 44 * k + 30, SHEET.y - 3], [SHEET.x + 52, SHEET.y + 2]]
    v.tri(pts.map(([a, b]) => [a, b - 1] as const), '#4a4c50')
    v.tri(pts, '#e2ded2')
    v.line(SHEET.x + 8, SHEET.y - 4, SHEET.x + 26, SHEET.y - 5, '#f6f2ea', 1)
    body(SHEET.x - 1, SHEET.y + 3, 1.04, '#f6f2ea', '#e2ded2', '#b4b0a4')
    // where it's soaked through: at the throats and the bellies, dark
    for (const [dx, dy, w] of [[14, -6, 5], [40, -8, 7], [20, -2, 4], [52, -4, 5], [16, 0, 4]] as const) v.oval(SHEET.x + dx, SHEET.y + dy, w, 1.4, '#7a2a24')
    // its edge along the grass
    v.rect(SHEET.x - 6, SHEET.y + 3, 124, 2, '#b8b4a8')
    // the corner held up: the cloth lifted off the feet, its underside in shadow
    if (corner) {
      v.tri([[SHEET.x + 98, SHEET.y + 3], [SHEET.x + 118, SHEET.y + 3], [corner.x, corner.y]], '#8a8880')
      v.tri([[SHEET.x + 104, SHEET.y + 1], [SHEET.x + 116, SHEET.y + 2], [corner.x, corner.y + 2]], '#d8d4c8')
    }
  })
}

/** Coyle's handcart side on, its wheel's foot at (x, y), the shafts out toward `face`, the wheel turned `roll`. */
function cartAt(v: View, x: number, y: number, face: 1 | -1, roll: number): void {
  const r = 13, ay = y - r
  // the bed of boards over the axle, its sides, and the sack folded in it
  v.rect(x - 34, ay - 16, 66, 4, NIGHT)
  v.rect(x - 33, ay - 15, 64, 3, '#7a5434')
  v.rect(x - 33, ay - 22, 64, 7, '#6a4a2a')
  v.rect(x - 33, ay - 22, 64, 1, '#9a7450')
  for (let k = 0; k < 64; k += 11) v.rect(x - 33 + k, ay - 22, 1, 7, '#4a3018')
  v.rect(x - 24, ay - 25, 40, 3, '#c8b48a')
  // the shafts, out from the bed to where he holds them, and the leg it rests on
  const sx = face > 0 ? x + 31 : x - 33
  v.line(sx, ay - 14, sx + face * 44, ay - 10, NIGHT, 4)
  v.line(sx, ay - 14, sx + face * 44, ay - 10, '#8a6a42', 2)
  v.line(x - face * 30, ay - 12, x - face * 30, y, '#5a3a20', 2)
  // the wheel, its spokes turning as it goes
  v.oval(x, ay, r + 1, r + 1, NIGHT)
  v.oval(x, ay, r, r, '#5a3a20')
  v.oval(x, ay, r - 2.5, r - 2.5, '#3a4a30')
  for (let k = 0; k < 6; k++) {
    const a = roll + (k * Math.PI) / 3
    v.line(x, ay, x + Math.cos(a) * (r - 2), ay + Math.sin(a) * (r - 2), '#8a6a42', 1.5)
  }
  v.oval(x, ay, 2, 2, '#9a7048')
}

/** Pip, side on: perched (`flap` null) or in the air, her wings up or down; `bob` her head going. */
function pigeon(v: View, x: number, y: number, face: 1 | -1, flap: number | null, bob = 0): void {
  const f = face
  // tail, body, the green and purple at her neck, head, beak, legs
  v.tri([[x - f * 5, y - 6], [x - f * 11, y - 5], [x - f * 10, y - 3]], '#5a6270')
  v.oval(x, y - 6, 6.5, 4, NIGHT)
  v.oval(x, y - 6, 6, 3.5, '#8a92a0')
  v.oval(x - f * 1, y - 7, 4, 1.6, '#a4acb8')
  v.oval(x + f * 4, y - 9 + bob, 2.4, 2.2, '#5aa88a')
  v.rect(x + f * 3, y - 9 + bob, 2, 1, '#9a6ab0')
  v.oval(x + f * 5.4, y - 12 + bob, 2.4, 2.2, '#7a8290')
  v.rect(x + f * 7.2 - (f < 0 ? 1 : 0), y - 12 + bob, 2, 1, '#3a3a40')
  v.rect(x + f * 5.6, y - 13 + bob, 1, 1, '#e8a040')
  if (flap === null) {
    v.rect(x - 1, y - 3, 1, 3, '#c86a5a')
    v.rect(x + 1, y - 3, 1, 3, '#c86a5a')
    v.rect(x - f * 3, y - 8, f * 6, 2, '#6a7280')
  } else {
    const up = flap > 0.5
    v.tri([[x - 3, y - 7], [x + 3, y - 7], [x - f * 4, up ? y - 18 : y + 2]], '#6a7280')
  }
}

/** Pip's way down off the barn's roof to Loin, from `at`: a glide down, the grass by his hand, a hop, his knee. */
function pip(f: F, t: number, at: number): void {
  if (t < at + 0.2) return
  const v = f.v
  const fly = win(t, at + 0.2, at + 2.2)
  if (fly < 1) {
    // (film round 8: in from the barn's roof under the letterbox, not half behind it)
    const x = 200 + fly * 116, y = -112 + Math.pow(fly, 1.6) * 128
    f.draw(30, () => pigeon(v, x, y, 1, RM ? 0 : (f.T * 6) % 1))
    return
  }
  // landed by his hand; a hop nearer; up onto his knee (he lets her)
  const hop1 = win(t, at + 2.8, at + 3.1), hop2 = win(t, at + 4.0, at + 4.5)
  const x = 316 - hop1 * 6 - hop2 * 4
  const y = 16 - Math.sin(hop1 * Math.PI) * 4 - hop2 * 14 - Math.sin(hop2 * Math.PI) * 6
  const bob = RM ? 0 : Math.max(0, Math.sin(loopT(f) * 2.3)) * 0.6
  f.draw(30, () => pigeon(v, x, y, -1, null, bob))
}

/**
 * The barn in the morning, from inside: the hooks empty (he's taken them all down), the basins under them, the door
 * grey with the day; and Pip on the last hook, where the bundle hung, small and grey, settling, fluffing up, looking to
 * the door and back, and to the door again at the end, and not coming down.
 */
function lastHook(f: F, t: number): void {
  const v = f.v
  const hx = B.hooks[2]
  const lw = loopT(f)
  // she shifts her feet on the iron, fluffs up once, turns her head to the door's light and back, and to it again
  const look = win(t, 15.6, 16.0) * (1 - win(t, 17.0, 17.4)) + win(t, 19.6, 20.0)
  const shuffle = RM ? 0 : Math.round(Math.sin(lw * 0.9) * 1.2)
  const fluff = RM ? 0 : win(t, 17.8, 18.2) * (1 - win(t, 18.6, 19.0))
  const bob = RM ? 0 : Math.max(0, Math.sin(lw * 1.9)) * 0.6
  f.draw(-4, () => {
    // on the hook's crook, her feet on the iron
    const x = hx - 1 + shuffle, y = B.hookY + 4
    if (fluff > 0) v.oval(x, y - 6, 7 + fluff * 2, 4 + fluff * 2, '#8a92a0')
    pigeon(v, x, y, look > 0.5 ? 1 : -1, null, bob)
  })
}

/** A grave in the field, side on: the turned earth and the board at its head; the empty one only the board in grass. */
function graveAt(v: View, x: number, y: number, empty: boolean, flowers: number): void {
  if (!empty) {
    v.oval(x, y - 2, 18, 4, NIGHT)
    v.oval(x, y - 2, 17, 3.4, '#6a4a30')
    v.oval(x - 2, y - 3, 12, 2, '#7e5a3a')
  } else v.rect(x - 4, y - 1, 8, 2, '#54382a')
  // the board at its head
  v.rect(x - 15, y - 26, 3, 24, '#9a8a70')
  v.rect(x - 20, y - 20, 13, 3, '#9a8a70')
  v.rect(x - 15, y - 26, 1, 24, '#b4a488')
  if (flowers > 0) for (let k = 0; k < 4; k++) v.rect(x - 6 + k * 4, y - 4 - (k % 2), 2, 2, k % 2 ? '#e8d870' : '#d8dcea')
}

export { BLOOD }
