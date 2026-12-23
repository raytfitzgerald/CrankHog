// The night's film, second part: the hours at the post, Marjoram brought in, held under in the scalding tub and hung
// beside her husband, the rider who goes down the lane after Hester and what he brings back. Hester is a child: the
// film never shows her harmed. Her run is the still before these acts; after it there is only a lamp that stops at the
// bend, and a small bundle under sacking.

import { B, L, spanOf } from './film-sets'
import { BLOOD, burst, ease, FIRE, kf, path, type Pose, RM, standLimbs, walkLimbs, wisps, wobble } from './film-kit'
import { type Act, cleatOf, type Shot, type F, fromPost, HEAD_AT, holder, LEADER_ASKS, LOIN, MARJORAM_AT, onHook, placePic, postHolder, seated, sitting, smallPic, tubOnFire } from './film-frame'
import { blow, bodyPic, byHeels, DEF, haulers, hauled, heels, heelsLine, loopT, riding, S, smear, struggleArms, walker, win, EYE } from './film-moves'

const M = DEF.marjoram!
const WATER = ['#c8d4dc', '#e8eef2', '#9aaab4'] as const
const clamp01 = (k: number): number => Math.max(0, Math.min(1, k))
/** The tub's rim, and where she goes in. */
const RIM = -60
const TUB_X = B.tub
/** marjoram.hook: when she's been dragged to the hook and the hoist starts (the shot cuts there). */
const OUT_DRAG = 3.6
/** marjoram.hook: where the two haul from, off the hook (x, and how near): clear of her as she swings up. */
const HAUL_AT = [[128, -14], [186, 14]] as const

const LOIN_MED = (d: number, z = 1.2, x0 = 356, x1 = x0) => S('barn', d, x0, z, x1, z, 204)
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

/** rider.after: when the rider sets off down the lane, and reaches the bend. */
export const LANE_GO = 2.6, LANE_END = 8.4
/** rider.after: where the rider is down the lane at the act's second `t`. */
export function laneX(t: number): number {
  return kf(t, [[LANE_GO, L.gate + 10], [LANE_END, L.bend + 10]], (k) => k * k * (3 - 2 * k) * 0.3 + k * 0.7)
}
/**
 * rider.after's lane, riding along with him. Under Reduce Motion the camera holds a framing and cuts to the next as he
 * nears its edge, him a little in from the left of it, so the lane is never empty and he never rides a stretch again
 * (film round 10: the halfway cut left the lane empty a second and a half, then showed him at the left again).
 */
export function laneShot(rm = RM): Shot {
  const s = S('lane', 6.2, 200, 1.24, 760, 1.24, 206, 208)
  if (!rm) return s
  const [a, b] = spanOf('lane')
  return {
    ...s,
    cam: (k, st) => {
      const c = s.cam(k, st)
      const hw = 240 / c.z
      let x = 200
      for (let t = LANE_GO; t <= LANE_GO + st + 1e-6; t += 0.05) { const r = laneX(t); if (r > x + hw * 0.7) x = r + hw * 0.7 }
      return { ...c, x: Math.max(a + hw, Math.min(b - hw, x)) }
    },
  }
}

/** rider.after: the verge nearest the camera, going by faster than the lane (a layer of its own over the set). */
function nearVerge(f: F): void {
  const v = f.v, g = v.g, z = v.cam.z
  const P = 1.7
  const W2 = 240
  const y0 = Math.round(v.Y(24))
  for (let i = -2; i < 40; i++) {
    const wx = i * 46
    const sx = Math.round((wx - v.cam.x * P) * z + W2)
    if (sx < -40 || sx > 520) continue
    const h = Math.round((7 + ((i * 7) % 5)) * z)
    g.fillStyle = '#060a06'
    for (let j = 0; j < 4; j++) g.fillRect(sx + j * Math.round(2 * z), y0 - h + ((i + j) % 3) * Math.round(z), Math.max(1, Math.round(z)), h)
    if (i % 3 === 0) {
      // a post of the near fence, dark against the lane
      g.fillRect(sx + Math.round(14 * z), y0 - Math.round(26 * z), Math.round(4 * z), Math.round(30 * z))
      g.fillStyle = '#2a2018'
      g.fillRect(sx + Math.round(15 * z), y0 - Math.round(26 * z), Math.max(1, Math.round(z)), Math.round(28 * z))
    }
  }
}

/** rider.after: the holder's blows, as the light at the bend goes out (film round 10). */
const RA_HITS = [15.3, 16.1, 16.9] as const
/** rider.after: where the holder comes round to hit him from, in front of him (film round 10). */
const RA_FROM = LOIN.x + 64
/** rider.after: when the shot of the blows starts. */
const ACT_RA_HIT_SHOT = 14.6
/**
 * rider.after, close to at the post, side on: the holder round in front of him, his fist wound right back past his ear
 * and driven into the side of Loin's head, three times, under the lantern over the post.
 */
function holderHits(f: F, t: number): void {
  let wind = 0, strike = 0
  for (const at of RA_HITS) {
    wind = Math.max(wind, win(t, at - 0.55, at - 0.2) * (1 - win(t, at - 0.16, at - 0.08)))
    strike = Math.max(strike, win(t, at - 0.14, at) * (1 - win(t, at + 0.2, at + 0.5)))
  }
  // (and a step back off him after the last, shaking the hand out)
  const x = RA_FROM - strike * 2 + wind * 3 + win(t, 17.4, 18.2) * 12
  f.fig('holder', 'rider', {
    x, y: -2, view: 'side', face: -1, lean: 0.02 - wind * 0.16,
    legs: [{ a: 0.28, b: 0.05 }, { a: -0.3, b: 0.1 }],
    arms: [{ a: -2.3 * wind + 0.3 * (1 - wind), b: 1.6 * wind + 0.3 }, { a: 0.5, b: 0.9 }],
    reach: strike > 0.05 ? [{ x: x - 20 - strike * 20, y: -46 - strike * 6 }, null] : [null, null],
  }, -2)
  f.lamps.push({ x: LOIN.x + 34, y: -120, r: 130, tint: [1.1, 0.86, 0.5], power: 0.55 })
}

/** Where Marjoram is when she's brought in at the door, and walks on in from (film round 8). */
const MARJORAM_IN = 968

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
    shots: [S('barn', 4.4, 400, 1.15, 392, 1.2, 206), EYE(4.2, 0.96, 1.02)],
    owns: [],
    // (film round 5: begging, side on; then what he begs at, from where he's tied: the leader, his father behind)
    world: (f) => { if (f.set === 'pov') fromPost(f, { head: 0.06 + (RM ? 0 : Math.sin(f.T * 0.7) * 0.04) }) },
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
    // he listens to all of it, as if it's interesting, tapping his gloves on his knee, and nods; a hand over his
    // shoulder, and the two at the door go out, the last looking back in (film round 3: the door never left empty)
    // (film round 5: the line on his eyeline, the leader's head with his father hanging behind it, then the side on)
    // (film round 8: "They bring someone else in" over someone brought: the two sent out into the moonlit yard, and a
    // lantern coming back across it, Marjoram walking in at the door in its light, a rider behind her)
    shots: [EYE(3.6), S('barn', 3.8, 488, 0.98, 500, 1.02, 200), S('barn', 4.0, 800, 0.85, 870, 0.88, 200)],
    owns: ['leader', 'extras'],
    cue: 1.0,
    world: (f) => {
      const t = f.t
      const nod = Math.max(blow(t, 1.8, 0.25, 0.4), blow(t, 3.0, 0.25, 0.4), blow(t, 5.4, 0.25, 0.4))
      const point = win(t, 7.6, 8.0) - win(t, 9.2, 9.6)
      const tap = RM ? 0 : Math.max(0, Math.sin(t * 5)) * (1 - win(t, 7.0, 7.4))
      if (f.set === 'pov') {
        fromPost(f, { head: 0.04 + nod * 0.25, arms: [{ a: 0.5 + tap * 0.4, b: 0.9 - tap * 0.3 }, { a: 0.5, b: 0.9 }] })
        return
      }
      leaderSat(f, { head: -0.1 + nod * 0.3 + (RM ? 0 : Math.sin(t * 0.9) * 0.05), arms: [{ a: 0.7 + tap * 0.35, b: 0.6 - tap * 0.2 }, { a: 0.6 - point * 2.2, b: 0.7 - point * 0.6 }], hold: [null, 'gloves'] })
      // the one at the door takes the lantern off its nail and goes out through the door with it, the knife man after
      // him, the last turning in the door to look back; and Marjoram coming in through the same door, in the moonlight
      // and a lantern's light behind her, out of the dark at its side and into the barn
      // (film round 9: through the door, never round it at the frame's edge; the lantern in a hand, and no empty door)
      const DOOR = [B.door, B.door + B.doorW] as const
      const lift = win(t, 7.0, 7.4)
      // (the lantern held up out in front of him at his chest, lit, so it reads against the moonlit door)
      const R9 = [[7.8, B.door + 50, -4], [8.4, B.door + 56, -14], [9.4, B.door + 142, -14]] as const
      const r9 = t < 7.8 ? { x: B.door + 50, y: -4, face: -1 as const } : (() => { const p = path(t, R9, (k) => k); return { x: p.x, y: p.y, face: (p.x >= B.door + 50 ? 1 : -1) as 1 | -1 } })()
      const lampAt = { x: r9.x + r9.face * 16, y: r9.y - 44 }
      const held: [{ x: number; y: number } | null, null] = [lift > 0 && lift < 1 ? { x: B.door + 40, y: -64 + lift * 20 } : t > 7.4 ? lampAt : null, null]
      if (t < 7.8) f.fig('r9', 'rider', { x: r9.x, y: -4, view: 'side', face: -1, ...standLimbs(f.T + 3, RM), hold: [t > 7.3 ? 'lamp' : null, null], reach: held }, -4)
      else walker(f, 'r9', 'rider', R9, { hold: ['lamp', null], reach: held, door: t > 8.4 ? DOOR : undefined }, 1, 0.5, 30)
      if (t > 7.3 && t < 10.2) f.lamps.push({ x: Math.min(lampAt.x, B.door + B.doorW + 30), y: lampAt.y + 4, r: 130, tint: [1.1, 0.86, 0.5], power: Math.min(1.1, (t - 7.3) * 4) * (1 - win(t, 9.3, 10.2) * 0.6) })
      walker(f, 'r10', 'rider', [[8.2, B.rack + 26, -6], [9.0, B.door + 24, -12], [9.4, B.door + 24, -12], [10.1, B.door + 112, -14]], { hold: ['knife', null], face: t > 9.0 && t < 9.38 ? -1 : undefined, door: t > 9.4 ? DOOR : undefined }, 1, 0.5, 36)
      // Marjoram: in from the dark beside the door, across it, framed in it; turned to the barn, and in
      const IN = [[9.4, B.door - 43, -14], [10.2, B.door + 28, -14], [10.4, B.door + 28, -14], [11.1, MARJORAM_IN, 8]] as const
      if (t > 9.4) {
        const m = walker(f, 'marjoram', M, IN, { head: -0.08, face: t > 10.25 ? -1 : undefined, door: t < 10.6 ? DOOR : undefined }, -1, 0.42, 26)
        // the lantern carried behind her, out in the yard: its light on her back and the door
        f.lamps.push({ x: Math.max(m.x - 30, B.door - 10), y: -40, r: 140, tint: [1.1, 0.84, 0.5], power: 1.2 * win(t, 9.4, 9.9) * (1 - win(t, 11.0, 11.8) * 0.5) })
      }
    },
    loin: (f) => (f.t < 3.4 ? { mouth: f.t < 1.4 ? 'open' : null, head: -0.1, eyes: 'wide' } : null),
  },

  'marjoram.in': {
    // she walks in ahead of the two of them; nobody has to touch her. (Film round 4) she stops by the tub and wipes her
    // hands down her apron, once, as she would in her kitchen; the one by the tub kicks a log in under it, the sparks
    // going up; then on Loin, the holder turning his head to her
    shots: [S('barn', 4.6, 930, 1.05, 860, 1.05, 204), S('barn', 5.4, 820, 1.12, 790, 1.2, 208), LOIN_MED(2.6, 1.2, 352, 358)],
    owns: ['extras', 'holder'],
    cue: 2.0,
    world: (f) => {
      const t = f.t
      const wipe = win(t, 7.4, 7.7) * (1 - win(t, 8.7, 9.0))
      const rub = RM ? 0.5 : (Math.sin((t - 7.4) * 9) + 1) / 2
      walker(f, 'marjoram', M, [[0.6, MARJORAM_IN, 8], [7.0, MARJORAM_AT, 8]], {
        head: -0.08 + wipe * 0.12, arms: wipe > 0 ? [{ a: 0.25 + rub * 0.25 * wipe, b: 0.5 + wipe * 0.4 }, { a: 0.2 + (1 - rub) * 0.25 * wipe, b: 0.5 + wipe * 0.4 }] : undefined,
      }, -1, 0.42, 26)
      // r11 to the tub: (film round 5) he kicks a log in under it, the sparks going up round the tub, the heat for her
      // (a glove into the tub put his arm across his own mask: the tub stands as tall as his head)
      const kick = win(t, 8.7, 8.95) * (1 - win(t, 9.05, 9.5))
      if (t > 2.4) walker(f, 'r11', 'rider', [[2.4, 1060, 14], [7.8, R11, 14]], {
        lean: -kick * 0.12, legs: t > 8.6 && t < 9.6 ? [{ a: 0.15 + kick * 0.9, b: 0.1 + kick * 0.3 }, { a: -0.12, b: 0.05 }] : undefined,
        arms: t > 8.6 && t < 9.6 ? [{ a: -0.3 - kick * 0.3, b: 0.4 }, { a: 0.5 + kick * 0.3, b: 0.3 }] : undefined,
      }, -1, 0.5, 30)
      if (t > 4.0) walker(f, 'r12', 'rider', [[4.0, 1060, -10], [8.6, R12, -10]], {}, -1, 0.5, 30)
      // the one at the door back in behind them
      if (t > 8.4) walker(f, 'r9', 'rider', [[8.4, 1080, -4], [9.8, B.door + 50, -4]], {}, -1)
      // the sparks off the kicked log, up past the tub's side
      if (t > 8.95 && t < 10.6 && !RM) f.draw(62, () => {
        for (let k = 0; k < 9; k++) {
          const d = t - 8.95 - k * 0.08
          if (d < 0 || d > 0.9) continue
          f.v.rect(R11 - 46 + ((k * 13) % 22) + Math.sin(t * 7 + k) * 3, -6 - d * (50 + (k % 3) * 18), 1, 1, k % 3 ? '#ffb040' : '#ffe080')
        }
      })
      if (f.set === 'barn' && t > 10.0) holder(f, win(t, 10.4, 10.8), -0.1 * win(t, 10.4, 10.8))
      else if (f.set === 'barn') holder(f)
    },
    loin: (f) => (f.t > 10.0 ? { eyes: 'wide', head: -0.12 + win(f.t, 10.4, 10.8) * -0.06, mouth: f.t > 10.8 ? 'open' : null } : null),
  },

  'marjoram.looks': {
    // she looks at Loin the whole time; (film round 4) the holder twists his head round to her and holds it there, he
    // pulls against it and gives up; she smooths her apron down and folds her hands, steady
    // (film round 6: the line comes in on her, not on Loin: her first, then him fighting the glove, then her again)
    shots: [TWO_M(3.4, 1.12, 770, 760), LOIN_MED(3.0, 1.2, 352, 360), TWO_M(3.0, 1.12, 760, 748), S('barn', 3.8, 500, 0.75, 540, 0.75, 200)],
    owns: ['holder'],
    cue: 1.0,
    world: (f) => {
      const t = f.t
      const smooth = win(t, 6.9, 7.3) * (1 - win(t, 8.6, 9.0))
      const fold = win(t, 8.8, 9.4)
      const sw = RM ? 0 : Math.sin(t * 5) * smooth
      marjoramStands(f, {
        head: -0.08 + (RM ? 0 : Math.sin(f.T * 1.1) * 0.02) + smooth * 0.08, lean: (RM ? 0 : Math.sin(f.T * 0.8) * 0.012) + smooth * 0.05,
        arms: [{ a: 0.2 + sw * 0.2 + fold * 0.4, b: 0.3 + fold * 0.9 }, { a: 0.15 - sw * 0.2 + fold * 0.45, b: 0.3 + fold * 0.9 }],
      })
      // the one by the tub leans to look her over
      guards(f, { a: { head: t > 7.8 ? 0.1 : 0, lean: t > 7.8 ? 0.06 : 0 } })
      const twist = win(t, 3.6, 4.1)
      const fight = t > 4.2 && t < 5.8 && !RM ? wobble(t, 6, 3) : 0
      if (f.set === 'barn') holder(f, twist + fight * 0.3, -0.12 * twist + fight * 0.06)
      else if (f.set === 'post') postHolder(f, -0.15 + (RM ? 0 : Math.sin(t * 1.4) * 0.05))
    },
    loin: (f) => {
      const t = f.t, lw = loopT(f)
      const fight = t > 4.2 && t < 5.8 ? 1 : 0.2
      return { eyes: 'wide', head: -0.12 + wobble(lw, 4, 2.6) * 0.08 * fight, mouth: (t > 3.4 && t < 4.2) || (t > 4.4 && t < 5.6) ? 'open' : null, lean: wobble(lw, 2, 2.4) * 0.08 * fight }
    },
  },

  'crate.door': {
    // (film round 4) out in the yard a rider with a lamp walks along the barn wall, past the bike, swings the lamp at the
    // crate, and walks on to the plough; inside she doesn't look round, and the one by the tub feeds the fire
    shots: [S('yard', 4.2, 250, 1.0, 196, 1.2, 206, 214), TWO_M(3.4, 1.15, 748, 762)],
    owns: [],
    cue: 1.0,
    world: (f) => {
      const t = f.t
      if (f.set === 'yard') {
        // the light out of the barn door across the yard, the bike against the wall with the crate on its back
        const fl = RM ? 1 : 0.9 + 0.1 * Math.sin(f.T * 7.3) * Math.sin(f.T * 2.9)
        f.draw(-30, () => { f.v.dith(90, 0, 58, 30, FIRE.orange, 0.25 * fl) })
        f.lamps.push({ x: 119, y: -40, r: 140, tint: [1.0, 0.7, 0.4], power: 0.8 * fl })
        const look = win(t, 1.8, 2.1) * (1 - win(t, 2.6, 2.9))
        const w = walker(f, 'r9', 'rider', [[0, 60, 10], [1.8, 236, 10], [2.8, 236, 10], [4.2, 420, 10]], { hold: [null, 'lamp'], head: look * 0.25, arms: [{ a: 0.15, b: 0.3 }, { a: 0.3 + look * 0.8, b: 0.3 }] }, 1, 0.5, 30)
        f.lamps.push({ x: w.x + 10 + look * 8, y: -38 - look * 8, r: 110, tint: [1.1, 0.86, 0.5], power: 0.8 })
        return
      }
      marjoramStands(f)
      // the one by the tub crouches to the fire under it and pokes it up, the sparks going
      const poke = win(t, 4.6, 5.0) * (1 - win(t, 6.8, 7.2))
      const jab = RM ? 0 : Math.max(0, Math.sin(t * 7)) * poke
      guards(f, { a: { sink: poke * 4, lean: poke * 0.4, reach: poke > 0.1 ? [{ x: R11 - 30 - jab * 6, y: -8 }, null] : [null, null] } })
      if (poke > 0.3) f.draw(41, () => { for (let k = 0; k < 5; k++) f.v.rect(R11 - 40 + ((k * 7 + Math.floor(t * 20)) % 20), -14 - ((t * 50 + k * 11) % 30), 1, 1, k % 2 ? FIRE.yellow : FIRE.orange) })
    },
  },

  'leader.asks': {
    // up off the stool and down the barn to her; (film round 4) he takes her chin in his glove and turns her face up to
    // his, and asks; she pulls it free and looks back at Loin; he steps back, and in again
    shots: [S('barn', 3.4, 470, 1.05, 640, 1.05, 206), TWO_M(3.8, 1.15, 722, 734)],
    owns: ['leader'],
    cue: 3.0,
    contact: [[3.6, 5.0, 'leader', 'marjoram']],
    world: (f) => {
      const t = f.t
      const up = win(t, 0, 0.6)
      const chin = win(t, 3.5, 3.9) * (1 - win(t, 4.8, 4.95))
      const lift = win(t, 3.9, 4.4) * (1 - win(t, 4.8, 4.95))
      const free = win(t, 4.8, 5.0) * (1 - win(t, 5.6, 6.2))
      const pace = kf(t, [[5.2, 0], [5.8, -14], [6.6, -14], [7.2, 0]])
      marjoramStands(f, { head: -0.08 - lift * 0.3 + free * 0.12, x: MARJORAM_AT + free * 3 })
      const mh = f.people.get('marjoram')?.head
      if (t < 0.6) leaderSat(f, { ...sitting(1 - up), hold: [null, 'gloves'] })
      else if (t < 3.4) walker(f, 'leader', 'leader', [[0.6, B.stool, 6], [3.4, LEADER_ASKS, 8]], { hold: [null, 'gloves'] }, 1, 0.45, 34)
      else {
        const walk = t > 5.2 && t < 7.2
        leaderStands(f, {
          x: LEADER_ASKS + pace, lean: chin * 0.12, head: -0.06 + lift * 0.1 + (RM ? 0 : Math.sin(t * 2) * 0.03),
          ...(walk ? { legs: walkLimbs(pace / 20, 0.35).legs } : {}),
          reach: chin > 0.05 && mh ? [{ x: mh.l + 4, y: mh.b - 3 - lift * 4 }, null] : [null, null],
        })
      }
      guards(f)
    },
  },

  'marjoram.spits': {
    // she gathers it and spits it into the slit of his mask; his head snaps back; he wipes it off the slit with the back
    // of his glove, slowly, and puts the same hand across her face; she looks back at him; he nods them on (film round
    // 3: the spit seen going, the hit, the wipe, the blow)
    shots: [TWO_M(3.0, 1.25, 726, 730), TWO_M(2.6, 1.2, 734, 740)],
    owns: ['leader'],
    cue: 1.3,
    contact: [[2.75, 3.35, 'leader', 'marjoram'], [2.8, 3.1, 'marjoram', 'r11']],
    world: (f) => {
      const t = f.t
      const back = win(t, 0.3, 0.8) - win(t, 0.85, 1.0)
      const jerk = blow(t, 1.25, 0.05, 0.8)
      const wipe = win(t, 1.6, 1.75) * (1 - win(t, 2.35, 2.5))
      const wx = win(t, 1.75, 2.35)
      const slap = win(t, 2.6, 2.85) * (1 - win(t, 3.1, 3.4))
      const hitM = blow(t, 2.86, 0.04, 0.9)
      const turn = win(t, 4.0, 4.5)
      marjoramStands(f, { lean: -0.12 * back + 0.06 * win(t, 0.85, 1.0) * (1 - win(t, 1.1, 1.5)) - hitM * 0.18, head: -0.08 - back * 0.2 - hitM * 0.4 + win(t, 3.6, 4.0) * 0.05 * (1 - hitM), x: MARJORAM_AT + hitM * 4 })
      const lh = f.people.get('marjoram')?.head
      leaderStands(f, {
        lean: -jerk * 0.18 + slap * 0.06, head: -jerk * 0.3 + turn * 0.12,
        arms: [{ a: 0.15 + slap * 1.2, b: 0.2 }, { a: -0.1, b: 0.2 }],
        reach: wipe > 0.05 ? [{ x: LEADER_ASKS + 34 - wx * 18, y: -72 + wx * 2 }, null] : slap > 0.05 && lh ? [{ x: lh.l + 8 - (1 - slap) * 20, y: (lh.t + lh.b) / 2 + 4 }, null] : [null, null],
      })
      // he nods them on; they come up
      guards(f, { a: { x: R11 - turn * 8, lean: turn * 0.06 }, b: { x: R12 - turn * 10 } })
      const mh = f.people.get('marjoram')?.head, ld = f.people.get('leader')?.head
      if (!mh || !ld) return
      // her mouth, and the slit of his mask (world)
      const from = { x: mh.l + 5, y: mh.t + (mh.b - mh.t) * 0.68 }
      // (film round 4: on the slit itself, back from the snout, not on the snout)
      const slit = { x: ld.r - 15, y: ld.t + (ld.b - ld.t) * 0.36 }
      const v = f.v
      if (t > 0.98 && t < 1.27) f.draw(60, () => {
        // across the gap and into the slit, a gob and the spray behind it
        const k = clamp01((t - 0.98) / 0.27)
        const x = from.x + (slit.x - from.x) * k, y = from.y + (slit.y - from.y) * k - Math.sin(k * Math.PI) * 5
        v.rect(x - 2, y - 1, 4, 3, '#e8eef2')
        v.rect(x + 2, y, 3, 1, '#c8d4dc')
        v.rect(x + 5, y + 1, 2, 1, '#9aaab4')
      })
      if (t >= 1.25 && t < 2.3) f.draw(61, () => {
        // on the slit, running down the mask till the glove takes it off
        const gone = win(t, 1.8, 2.3)
        const run = Math.min(10, (t - 1.25) * 9)
        if (gone >= 1) return
        v.rect(slit.x - 3 + gone * 4, slit.y - 1, 6 * (1 - gone) + 1, 3, '#e8eef2')
        v.rect(slit.x - 1 + gone * 4, slit.y + 2, 2, run * (1 - gone), '#c8d4dc')
      })
    },
  },

  'marjoram.tub': {
    // seized, lifted off her feet, carried and turned over above the tub and put in it head first, under the line that
    // says so; held under by the legs while she fights it, the steam coming off her; Loin screaming; she stops (film
    // round 3: one size of her all through, nothing of her outside the tub once she's in it)
    shots: [S('barn', 5.0, 790, 1.05, 820, 1.05, 206), LOIN_MED(1.6, 1.2), S('barn', 4.4, 834, 1.15, 834, 1.15, 214)],
    owns: ['leader', 'tub'],
    cue: 2.3,
    lifts: [[0.6, 11.0, 'marjoram']],
    contact: [[0.6, 2.8, 'marjoram', 'r12'], [0.6, 2.8, 'marjoram', 'r11']],
    world: (f) => {
      const t = f.t, lw = loopT(f)
      leaderStands(f, { x: LEADER_ASKS - 66 })
      const lift = win(t, 0.6, 1.4), carry = win(t, 1.2, 2.4), tip = win(t, 1.6, 2.7)
      const inTub = t > 2.7
      const sink = win(t, 2.7, 3.0)
      const kick = inTub ? 1 - win(t, 6.5, 10.5) : 0.6
      const x = MARJORAM_AT + (TUB_X - MARJORAM_AT) * carry
      const hipsStand = -15.6
      // lifted high and turned over above the rim, then down into it head first to the waist, her hips and legs up out
      // of it over the rim, kicking, sinking as she stops
      const hips = inTub ? -86 + sink * 4 + (1 - kick) * 6 : hipsStand - lift * 50 - tip * 26
      const rot = Math.PI * tip
      const going = tip > 0.55
      const scald = t > 3.0
      f.fig('marjoram', M, {
        x, y: hips + 15.6, view: 'side', face: -1, rot: inTub ? Math.PI + wobble(lw, 1, 1.6) * 0.1 * kick : rot,
        legs: inTub ? [{ a: 0.6 + wobble(lw, 2, 3.6) * 0.9 * kick, b: 0.3 + Math.abs(wobble(lw, 3, 3)) * 1.1 * kick }, { a: -0.4 + wobble(lw, 4, 3.3) * 0.9 * kick, b: 0.3 + Math.abs(wobble(lw, 5, 2.8)) * 1.1 * kick }]
          : [{ a: 0.4 + wobble(lw, 2, 3) * 0.4 * lift, b: 0.5 * lift }, { a: -0.2 + wobble(lw, 3, 3) * 0.4 * lift, b: 0.4 * lift }],
        // her arms in close as she's turned over, then down into the water (under the rim, out of sight)
        arms: inTub || going ? [{ a: 0.2, b: 0.3 }, { a: -0.1, b: 0.3 }] : struggleArms(lw, 6, lift * 0.8),
        marks: scald ? ['scald', 'wet'] : [], cut: inTub || going ? RIM - 3 : undefined,
        head: inTub ? 0 : -0.1, eyes: inTub ? null : 'wide', mouth: inTub ? null : lift > 0.3 ? 'open' : null,
      }, 9)
      tubOnFire(f, inTub ? 1 : 0.6, false)
      // the two of them, carrying her the whole way over and in, then holding her legs down: the same two throughout,
      // moving from where they carried her to either side of the tub
      const hx = inTub ? TUB_X : x
      const hy = inTub ? RIM - 22 - Math.abs(wobble(lw, 7, 3.6)) * 6 * kick : hips - 4
      const set = win(t, 2.5, 3.3)
      const r11x = x + 60 + (TUB_X + 56 - (x + 60)) * set, r12x = x - 62 + (TUB_X - 56 - (x - 62)) * set
      f.fig('r11', 'rider', {
        x: r11x, y: 14 - set * 16, view: 'side', face: -1, lean: 0.2 + set * 0.15, legs: [{ a: 0.3, b: 0.1 }, { a: -0.25, b: 0 }],
        reach: [{ x: hx + 6, y: hy }, { x: hx + 10, y: hy + 2 }],
      }, 14 - set * 16 + (inTub ? 40 : 0))
      f.fig('r12', 'rider', {
        x: r12x, y: -12 + set * 10, view: 'side', face: 1, lean: 0.2 + set * 0.15, legs: [{ a: 0.3, b: 0.1 }, { a: -0.25, b: 0 }],
        reach: [{ x: hx - 6, y: hy + 1 }, { x: hx - 10, y: hy + 3 }],
      }, -12 + set * 10)
      // the water thrown up as she goes in and as she kicks, the steam off her
      f.draw(70, () => {
        const v = f.v
        burst(v, TUB_X, RIM - 2, t - 2.75, WATER, 30, 110, 61, -Math.PI / 2, 2.2, 0.8)
        for (const [k, at] of [3.6, 4.4, 5.3, 6.0, 7.4, 8.6, 9.6].entries()) if (kick > 0.2) burst(v, TUB_X + ((k * 13) % 30) - 15, RIM - 2, t - at, WATER, 12, 70, 62 + k, -Math.PI / 2, 2.4, 0.5)
        if (inTub) wisps(v, TUB_X - 30, RIM - 4, 60, 70, f.T, '#d8d4cc', 14, 0.5 + 0.3 * kick)
      })
    },
    loin: (f) => (f.t > 2.7 ? { mouth: 'scream', eyes: 'wide', lean: 0.05 + wobble(loopT(f), 7, 3.4) * 0.14, head: -0.12 + wobble(loopT(f), 8, 3) * 0.14 } : null),
    shakes: [[2.75, 3, 0.3]],
  },

  'marjoram.hook': {
    // (film round 4) the two of them on the near side of the tub reach in and take her by the ankles, lift her straight
    // up out of the water till her head clears the rim, swing her out over the near rim and down onto the boards in
    // front of it, and drag her by the heels, dripping, to the next hook; a rope round her ankles over the beam, hauled
    // up and opened like him. She is never behind the tub once she's out, and never passes through it.
    shots: [S('barn', 3.6, 800, 1.2, 742, 1.2, 210), S('barn', 3.4, 706, 1.1, 700, 1.1, 202), S('barn', 3.6, 652, 1.25, 652, 1.25, 218)],
    owns: ['leader', 'marjoram', 'tub'],
    cue: 1.0,
    lifts: [[0, OUT_DRAG, 'marjoram']],
    contact: [[0, OUT_DRAG, 'marjoram', '*']],
    world: (f) => {
      const t = f.t
      const hx = B.hooks[1]
      const v = f.v
      // the leader steps off out of their way, back toward the block
      walker(f, 'leader', 'leader', [[0.2, LEADER_ASKS - 66, 8], [2.0, 490, 10]], { hold: [null, 'gloves'] }, 1, 0.45, 34)
      // her feet, and how far over she is (0 head down in the water, 1 level): taken by the ankles and under the
      // shoulders and lifted out level over the near rim, carried off it to the left and down onto the boards, then
      // walked back to the hook by the heels
      const fx = kf(t, [[0, TUB_X - 4], [0.4, TUB_X - 6], [1.3, TUB_X - 26], [2.3, TUB_X - 100], [OUT_DRAG, hx + 4]], (k) => k)
      const lift = kf(t, [[0, -78], [1.3, -76], [2.3, -9]])
      const level = ease(win(t, 0.4, 1.3))
      const lieAt = lift + 66 * Math.cos(0.12 + (Math.PI / 2 - 0.12) * level)
      const fy = kf(t, [[OUT_DRAG, -6], [OUT_DRAG + 3.0, B.hookY]], (k) => k)
      // (film round 6: tied off at the cleat, then the knife out of his belt, a step in, and only then the knife)
      const open = win(t, OUT_DRAG + 4.65, OUT_DRAG + 6.05)
      const up = RM ? 1 : win(t, OUT_DRAG, OUT_DRAG + 3.0)
      const tied = t >= OUT_DRAG + 3.2
      const end = { x: hx + 150, y: -40 }
      const scalded = { scalded: true }
      tubOnFire(f, t < 1.3 ? 0.7 : 0.5, false)
      if (t < OUT_DRAG) {
        // by the heels, as a body: whatever of her is still under the rim stays under it; in front of the tub's near
        // side (drawn over it) from the moment she's clear of the water
        const drip = RM ? 0 : wobble(t, 3, 2) * 0.04 * win(t, 1.3, 2.3) * (1 - win(t, 2.3, 2.8))
        byHeels(f, 'marjoram', M, fx, lift, 1, {
          lie: t < 1.3 ? lieAt : lift, z: 18, cut: t < 1.2 ? RIM - 3 : undefined, marks: ['scald', 'wet'],
          arms: [{ a: 2.7 + drip * 4, b: 0.25 }, { a: 2.5 - drip * 3, b: 0.3 }],
        })
        // the water streaming off her as she comes up, and off the boards after
        if (t > 0.4 && t < 2.6) f.draw(70, () => {
          for (let k = 0; k < 6; k++) {
            const dy = ((t * 70 + k * 13) % 40)
            v.rect(fx - 3 + ((k * 5) % 9), Math.min(lift + 20 + dy + k * 6, -8), 1, 2, k % 2 ? WATER[0] : WATER[2])
          }
        })
      } else if (tied) hauled(f, () => bodyPic(f, 'marjoram', scalded), hx, 1, end, true)
      else {
        // (for the tests: her body from the feet to the head as it swings up; her picture is 146 by 68 world pixels)
        f.hoisted.set('marjoram', heelsLine(hx + 1, RM ? B.hookY : fy, 1, 6, 146 * HEAD_AT, 68 * 0.26))
      }
      if (t >= OUT_DRAG && !tied) f.draw(-6, () => {
        const pic = bodyPic(f, 'marjoram', scalded)
        heels(v, pic, hx + 1, RM ? B.hookY : fy, 1, 6)
        // the rope from her ankles over the beam to their hands
        v.line(hx + 1, fy + 2, hx + 1, B.beam + 2, '#c8b07a', 1.2)
        v.line(hx + 1, B.beam + 2, hx + 6, B.beam - 1, '#c8b07a', 1.2)
      })
      if (open > 0) f.draw(-5.9, () => placePic(f.v, bodyPic(f, 'marjoram', { scalded: true, opened: true }), hx + 1, B.hookY, 0, 0.5, 0, 0, 0.1 + open * 0.33))
      const st = standLimbs(f.T, RM)
      // her shoulders, as she comes level (to the right of her feet)
      const sh = { x: fx + 44 * Math.sin(0.12 + (Math.PI / 2 - 0.12) * level), y: lift + 44 * Math.cos(0.12 + (Math.PI / 2 - 0.12) * level) }
      if (t < 2.3) {
        // both on the near side of the tub: one on her ankles, the other reaching in under her shoulders; up level and
        // out, then off to the left with her between them and down onto the boards
        const strain = win(t, 0.4, 1.3) * (1 - win(t, 1.6, 2.3))
        const carry = win(t, 1.3, 2.3)
        const wl = carry > 0 && carry < 1 ? walkLimbs((t - 1.3) * 2.2, 0.3) : { legs: [{ a: 0.25, b: 0.1 }, { a: -0.2, b: 0.05 }] as const, arms: undefined }
        const down = carry * 18
        f.fig('r11', 'rider', { x: fx - 34, y: 8, view: 'side', face: 1, lean: 0.25 - strain * 0.4, legs: wl.legs, sink: down * 0.12, reach: [{ x: fx - 1, y: lift - 4 }, { x: fx + 1, y: lift - 1 }] }, 8)
        f.fig('r12', 'rider', {
          x: sh.x + 38 + (1 - level) * 12 + carry * 30, y: 16, view: 'side', face: -1, lean: 0.35 - strain * 0.3, legs: wl.legs, sink: down * 0.12,
          reach: t < 2.0 ? [{ x: sh.x + 2, y: sh.y - 2 }, { x: sh.x - 3, y: sh.y + 1 }] : [null, null], hold: [null, null],
        }, 16)
      } else if (t < OUT_DRAG) {
        // walking backwards with her ankles to the hook; the other after them with the rope, behind her head
        const wl = walkLimbs(fx / 30, 0.3)
        f.fig('r11', 'rider', { x: fx - 40, y: 8, view: 'side', face: 1, ...wl, reach: [{ x: fx + 1, y: lift - 2 }, { x: fx - 1, y: lift }], lean: -0.15 }, 8)
        f.fig('r12', 'rider', { x: fx + 112, y: 4, view: 'side', face: -1, ...walkLimbs(fx / 30 + 0.5, 0.3), hold: [null, 'rope'] }, 4)
      } else if (!tied) {
        // (film round 7: she comes up off the boards head last, her body swinging up through the stretch to the right of
        // the hook, so they haul from past her head, the front one behind her and the other out in front of the tub)
        haulers(f, ['r11', 'r12'], hx, end, up < 1, HAUL_AT)
      } else {
        // (film round 5: the one off the rope nearest her does the cutting, a step in from where he hauled, rather than
        // the other appearing on her far side)
        const cut = open > 0 && open < 1
        const T0 = OUT_DRAG + 3.2
        // along the rope to the cleat, hand over hand, and tied off there; the knife out, a step in, and the knife
        const tie = t >= T0 + 0.4 && t < T0 + 0.85, knife = t >= T0 + 1.0
        const draw = win(t, T0 + 0.85, T0 + 1.1)
        const step = win(t, T0 + 1.1, T0 + 1.45)
        const to = win(t, T0, T0 + 0.5)
        const wrap = RM ? 0 : Math.sin((t - T0) * 14) * 4
        const x = hx + HAUL_AT[0][0] - to * (HAUL_AT[0][0] - 46) - step * 12
        const y0 = HAUL_AT[0][1] + to * (-4 - HAUL_AT[0][1])
        f.fig('r11', 'rider', {
          x, y: y0 + step * 10, view: 'side', face: -1, legs: (to > 0 && to < 1) || (step > 0 && step < 1) ? walkLimbs((to + step) * 1.5, 0.3).legs : st.legs,
          hold: [knife ? 'knife.wet' : null, null], grip: 2.8, marks: open > 0.3 ? ['gore'] : [],
          reach: to < 1 ? [{ x: x - 20, y: -34 }, { x: x - 16, y: -32 }] : tie ? [{ x: hx + 33 + wrap * 0.5, y: -86 + wrap }, { x: hx + 36 - wrap * 0.5, y: -80 - wrap }]
            : draw > 0 && draw < 1 ? [{ x: x + 2 - draw * 18, y: -24 - draw * 26 }, null]
            : [cut ? { x: hx + 4, y: B.hookY + 28 + open * 44 } : { x: hx + 20, y: -52 }, cut ? { x: hx + 6, y: B.hookY + 20 } : null],
        }, y0 + step * 10)
        // the rope's end in his hands up to the cleat while he makes it fast
        if (tie) f.draw(-4.6, () => { const c = cleatOf(hx); v.line(c.x, c.y, hx + 34, -82 + wrap * 0.6, '#c8b07a', 1.2) })
        else if (to < 1) f.draw(-4.6, () => { const c = cleatOf(hx); v.line(c.x, c.y, x - 18, -33, '#c8b07a', 1.2) })
        f.fig('r12', 'rider', { x: hx + HAUL_AT[1][0], y: HAUL_AT[1][1], view: 'side', face: -1, ...st }, HAUL_AT[1][1])
      }
    },
    pools: [...smear('barn', 2.3, OUT_DRAG, TUB_X - 80, B.hooks[1] + 10, 8), { set: 'barn', t: OUT_DRAG + 5.05, x: B.hooks[1] + 4, y: 4, r: 28, grow: 3 }],
    sprays: [{ set: 'barn', t0: OUT_DRAG + 4.85, x: B.hooks[1], y: -80, a: Math.PI / 2, spread: 0.6, v: 30, n: 34, seed: 71, floor: -18, dur: 1.6 }],
  },

  'rider.after': {
    // the one at the door takes a lamp and goes out; down the lane on his bike, fast, round the bend; the light stops
    // there, and goes out. Loin hears all of it: the holder turns his head to the door to make sure; the leader, by the
    // hooks, looks up at the sound and round at Loin (film round 3: cut between them, nobody still)
    shots: [
      // (film round 9: the lane closer, the camera riding along with him and the lamp, the hedge at the bend coming
      // into the frame ahead of him, and off him as the light goes; the leader's shot with Loin whole at its edge and a
      // clear gap between them, never his head over the leader's coat)
      // (film round 10: posts, trees, gaps in the hedge and the near verge going by; held framings cut on under Reduce Motion)
      S('barn', 2.6, 930, 1.0, 960, 1.05, 208), laneShot(), LOIN_MED(3.4, 1.2, 350, 356),
      // (film round 10: the holder hitting him closer to, from the hooks' side, lit by the lantern at the post)
      S('barn', 2.4, 470, 1.1, 474, 1.12, 206), S('barn', 2.8, 384, 1.22, 380, 1.26, 210),
    ],
    shakes: RA_HITS.map((at) => [at, 3, 0.25] as const),
    contact: RA_HITS.map((at) => [at - 0.2, at + 0.45, 'holder', 'loin'] as const),
    owns: ['extras', 'leader', 'holder'],
    cue: 2.4,
    world: (f) => {
      const t = f.t
      const yank = blow(t, 9.5, 0.15, 3.0)
      if (f.set === 'barn') {
        // (film round 8: the lamp lit off the one by the door as he takes it, its light on him and the doorway, and
        // going out with him across the yard)
        if (t < 2.6) {
          const w = walker(f, 'r9', 'rider', [[0.3, B.door + 50, -4], [0.8, B.door + 46, -4], [1.3, B.door + 52, -14], [2.4, 1090, -14]], { hold: [null, t > 0.6 ? 'lamp' : null], head: t < 0.8 ? -0.1 : 0, door: t > 1.3 ? [B.door, B.door + B.doorW] : undefined }, 1)
          if (t > 0.6) f.lamps.push({ x: w.x + 12, y: -34, r: 130, tint: [1.1, 0.86, 0.5], power: Math.min(1.2, (t - 0.6) * 4) })
        }
        // the holder's fist turning Loin's head to the door when the sound comes, and holding it there; then round in
        // front of him to hit him (film round 10: close to and lit, not the post's dark wide)
        if (t >= ACT_RA_HIT_SHOT) holderHits(f, t)
        else holder(f, yank, -0.3 * yank)
        // the leader by the hooks: he looks up at it, turns round to Loin, and pulls his glove down tight
        const round = win(t, 12.6, 13.0)
        const tug = win(t, 13.4, 13.7) * (1 - win(t, 14.0, 14.3))
        f.fig('leader', 'leader', {
          x: 490 - round * 6, y: 10, view: 'side', face: round > 0.5 ? -1 : 1, ...standLimbs(f.T + 1, RM), head: -0.15 * (1 - round) + round * 0.06,
          reach: tug > 0 ? [{ x: 490 - 14, y: -46 }, { x: 490 - 20, y: -44 + tug * 4 }] : [null, null], hold: [null, 'gloves'],
        }, 10)
        return
      }
      // (film round 8: on the post's wide he's still fighting it, and the holder wrenches his head round again)
      if (f.set !== 'lane') return
      // down the lane on his bike with a lamp, fast, round the bend; the light stops there, and goes out
      const x = laneX(t)
      f.draw(40, () => nearVerge(f))
      if (t < LANE_END) {
        riding(f, 'r9', 'rider', x, 8, 1, (t - 2.6) * 2.2, { hold: [null, 'lamp'], arms: [{ a: 1.15, b: 0.2 }, { a: 0.4, b: 0.6 }] })
        f.lamps.push({ x: x + 8, y: -34, r: 130, tint: [1.1, 0.86, 0.5], power: 1 })
      } else if (t < 8.7) f.lamps.push({ x: L.bend + 20, y: -18, r: 90, tint: [1.1, 0.86, 0.5], power: 1 - (t - 8.4) * 3.3 })
    },
    loin: (f) => {
      const t = f.t, lw = loopT(f)
      if (t < 9.2) return null
      // screaming at the door, pulling at the rope; then, face on, done screaming, his breath going
      const k = t < 14.6 ? 1 : 0.75
      // the head knocked back off each blow, and hanging after it
      const snap = Math.max(...RA_HITS.map((at) => blow(t, at + 0.02, 0.04, 0.5)))
      const hit = t > RA_HITS[0]
      return {
        eyes: snap > 0.3 ? 'shut' : 'wide', mouth: t < 14.6 || Math.sin(t * 5) > 0 ? 'scream' : 'open', marks: hit ? ['mouth'] : [],
        head: -0.2 - blow(t, 9.5, 0.15, 3.0) * 0.2 - snap * 0.6 + (hit ? 0.25 : 0) + wobble(lw, 3, 2.4) * 0.12 * k,
        lean: 0.12 - snap * 0.25 + wobble(lw, 5, 2.8) * 0.12 * k, legs: [{ a: 0.1 + wobble(lw, 6, 2) * 0.3 * k, b: 0.2 * k }, { a: -0.1 + wobble(lw, 7, 2.2) * 0.3 * k, b: 0.1 }],
      }
    },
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
    shots: [S('barn', 3.4, 740, 1.15, 724, 1.15, 212), S('barn', 3.6, 690, 1.1, 700, 1.12, 214)],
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
    shots: [S('barn', 3.8, 620, 1.12, 596, 1.15, 214)],
    owns: ['leader', 'extras'],
    cue: 1.0,
    world: (f) => {
      const t = f.t
      f.fig('r9', 'rider', { x: B.door + 50, y: -4, view: 'side', face: -1, ...standLimbs(f.T, RM), hold: [null, 'lamp'] }, -4)
      // he looks the three of them over, the last a long while, and turns away back to the stool
      const turn = win(t, 2.2, 2.6)
      walker(f, 'leader', 'leader', [[0, 490, 10], [2.4, 490, 10], [3.8, 470, 8]], { face: turn > 0.5 ? -1 : 1, head: blow(t, 1.4, 0.3, 0.6) * 0.15 - (1 - turn) * 0.1, hold: [null, 'gloves'] }, 1, 0.45, 34)
    },
  },
}

export { BLOOD }
