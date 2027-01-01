// The extras on the rider and the bike: hats over the helmet, things on the
// face and the back, bits on the bike and the wheels. Drawn on the seated
// skeleton the mockups were approved on (compose.ts moves them for a rider
// standing on the pedals), each reacting to the ride where its card says so.
import { DESERT, HOARFROST_KIT, LAVAWALKER as L, lavaHeat, lavaRocketBurn, MOUNTAINEER as M, SUMMIT } from '../../wardrobe'
import type { BackKind, BikeLook, BitsKind, FaceKind, HatKind, WheelsKind } from '../../wardrobe'
import { bez, fade, lerp, mhash, rad, type Pen, type Vec } from './pen'
import { ART, BACK_N, BACK_U, BEANIE, BEANIE_ROWS, C, CUP, DUCK, FRONT, overFtp, REAR, SWORD_DIR, SWORD_G, backAt, strap, sword, tinyText, wing, type Moment } from './shared'

type Draw = (g: Pen, m: Moment, grow: number) => void

const descending = (m: Moment): boolean => !m.preview && m.gradePct <= -2

export const HATS: Readonly<Record<Exclude<HatKind, 'none'>, Draw>> = {
  // the Hogbucks shop's googly eyes, stuck on the helmet's front: the pupils roll with every bump and settle when still
  googly(g, m) {
    const roll = m.still ? 0 : Math.sin(m.t * 1.7) * (m.moving || m.preview ? 0.7 : 0.2)
    g.use('front')
    g.disc(10.4, -38.6, 1.5, C.white)
    g.disc(13.2, -37.2, 1.7, C.white)
    g.use('fx')
    g.dot(Math.round(10.6 + roll), -38, C.ink)
    g.dot(Math.round(13.6 + roll), Math.round(-36.8 + Math.abs(roll) * 0.6), C.ink)
  },
  // the shop's rubber duck, sitting on the helmet's crown facing down the road: it rocks on every bump, settling when still
  duck(g, m) {
    const wob = m.still ? 0 : Math.round(Math.sin(m.t * (m.moving || m.preview ? 0.9 : 0.3)) * (m.moving || m.preview ? 1.2 : 0.6))
    const hop = !m.still && (m.moving || m.preview) && m.t % 18 < 3 ? -1 : 0
    g.use('front')
    // row by row, the head leaning further than the body, so it rocks rather than slides
    ART.duckHat.forEach((row, j) => g.art([row], DUCK, 9 + (j < 4 ? wob : Math.round(wob / 2)), -46 + j + hop, 4, 0))
  },
  // the shop's propeller beanie, pulled over the helmet: stripes all the way up, a button, and a big propeller that spins
  // faster the faster the rider goes (idling round when they stop)
  beanie(g, m) {
    g.use('front')
    BEANIE_ROWS.forEach(([y, w], i) => g.rect(9 - w, y, 2 * w + 1, 1, i === BEANIE_ROWS.length - 1 ? BEANIE.band : BEANIE.stripes[i % BEANIE.stripes.length]!))
    g.dot(9, -43, BEANIE.button)
    g.rect(9, -45, 1, 2, C.dark)
    const rate = m.preview ? 0.6 : m.moving ? Math.max(0.15, Math.min(1.2, m.speedKmh / 30)) * 0.7 : 0.08
    const pose = m.still ? 0 : Math.floor(m.t * rate) % 4
    const hub: Vec = [9, -46]
    // two blades, red and blue, seen a little from above: flat across, turning, end on, turning back
    const reach = [6, 4, 1, 4][pose]!
    const tip = [0, 1, 0, -1][pose]!
    g.line(hub[0] - reach, hub[1] - tip, hub[0] - 1, hub[1], BEANIE.blades[0], 1)
    g.line(hub[0] + 1, hub[1], hub[0] + reach, hub[1] + tip, BEANIE.blades[1], 1)
    if (reach > 3) {
      g.dot(hub[0] - reach + 1, hub[1] - tip + (tip ? 0 : 1), BEANIE.blades[0])
      g.dot(hub[0] + reach - 1, hub[1] + tip - (tip ? 0 : 1), BEANIE.blades[1])
    }
    g.dot(hub[0], hub[1], BEANIE.button)
  },
  cappuccino(g, m) {
    g.use('front')
    g.art(ART.cup, CUP, 9, -37, 5, 8)
    // steam, curling up off the foam
    g.use('fx')
    for (let k = 0; k < 3; k++) {
      const age = (m.t * 0.45 + k * 4) % 12
      g.soft(8 + k + Math.sin(age * 0.8 + k) * 1.2, -47 - age, C.white, 0.55 - age / 24)
    }
  },
  party(g) {
    g.use('front')
    g.poly(
      [
        [5.5, -38.5],
        [12.5, -38.5],
        [8.5, -50],
      ],
      (x, y) => (Math.floor((y + x * 0.6) / 2) % 2 ? C.gold : C.red),
    )
    g.disc(8.5, -51, 1.3, C.white)
  },
  cone(g) {
    g.use('front')
    g.art(ART.cone, { o: '#ff7a1a', w: C.white, d: '#c45a10' }, 9, -37, 5, 9)
  },
  foil(g) {
    g.use('front')
    g.art(ART.foil, { s: '#c9ccd1', w: '#f4f4f0', g: '#8a94a8' }, 9, -38, 4, 6)
  },
  viking(g) {
    g.use('front')
    g.taper(bez([12, -37], [17, -38], [16, -46], 8), '#efe6cf', 2.4, 1)
    g.taper(bez([6, -37], [1, -38], [2, -46], 8), '#d9ccaa', 2.4, 1)
    g.use('fx')
    g.dot(16, -46, '#c9b37a')
    g.dot(2, -46, '#b8a888')
  },
  mullet(g, m) {
    const w = Math.sin(m.t * 0.8) * 1
    g.use('front')
    g.poly(
      [
        [6, -37],
        [4, -36],
        [2, -33],
        [0, -30],
        [-3, -27 + w],
        [0, -27],
        [2, -28 + w * 0.5],
        [4, -30],
        [6, -32],
      ],
      '#3b2518',
    )
    g.use('fx')
    g.line(4, -34, 1, -30, '#5a3a28', 1)
    g.line(5, -33, 2, -29, '#5a3a28', 1)
  },
  chef(g) {
    g.use('front')
    g.art(ART.chef, { w: C.white, s: C.shade }, 9, -38, 5, 8)
  },
  devil(g) {
    g.use('front')
    g.art(ART.devil, { r: '#d7263d', d: '#8f0b20' }, 9, -38, 4, 3)
  },
  top(g) {
    g.use('front')
    g.art(ART.top, { k: C.ink, g: '#3a3d44', r: C.red }, 9, -38, 5, 9)
  },
  unicorn(g) {
    g.use('front')
    g.taper(
      [
        [12, -38],
        [15, -42.5],
        [18, -47],
      ],
      '#f4f1e6',
      2.6,
      1,
    )
    g.use('fx')
    for (let i = 0; i < 4; i++) {
      const p = lerp([12.5, -39], [17, -45.5], i / 4)
      g.dot(p[0], p[1], C.gold)
    }
  },
  wizard(g, m) {
    const f = Math.sin(m.t * 0.6) * 0.8
    g.use('front')
    g.rect(2, -39, 15, 1, '#3b2a7a')
    g.poly(
      [
        [5, -39],
        [13, -39],
        [11, -46],
        [8, -51],
        [4, -54 + f],
        [1, -53 + f],
        [5, -49],
        [6, -44],
      ],
      '#3b2a7a',
    )
    g.use('fx')
    g.rect(5, -40, 8, 1, C.gold)
    g.dot(9, -44, C.gold)
    g.dot(7, -48, C.gold)
    g.dot(11, -42, '#fff3b0')
    g.dot(3, -53 + f, C.gold)
  },
  crown(g) {
    g.use('front')
    g.art(ART.crown, { y: C.gold, o: C.goldD, r: C.red, b: '#2997fe' }, 9, -38, 4, 4)
  },
  halo(g, m) {
    const b = Math.round(Math.sin(m.t * 0.4))
    g.use('fx')
    g.ring(9, -45 + b, 5, 1.4, C.yellow, 0.05)
    g.ring(9, -45 + b, 5.6, 1.9, fade(C.goldD, 0.7), 0.05)
    g.glow(9, -45 + b, 8, C.yellow, 0.32)
  },
}

/**
 * A friend's prank (core/hogbucks/tray.ts): a handlebar mustache in marker pen, bolder and blacker than the wardrobe's
 * own, over whatever's worn on the face; in the order the pen draws it, so `drawn` (0 to 1) shows that much of it.
 */
export const MARKER_MUSTACHE: readonly Vec[] = [
  [10, -34],
  [10, -33],
  [11, -32],
  [12, -32],
  [12, -31],
  [13, -31],
  [13, -32],
  [14, -32],
  [15, -32],
  [15, -33],
  [16, -33],
  [16, -34],
]
export const MARKER = '#1b1410'

export function markerMustache(g: Pen, drawn = 1): void {
  g.use('fx')
  const n = Math.round(MARKER_MUSTACHE.length * Math.max(0, Math.min(1, drawn)))
  for (let i = 0; i < n; i++) g.dot(MARKER_MUSTACHE[i]![0], MARKER_MUSTACHE[i]![1], MARKER)
}

export const FACES: Readonly<Record<Exclude<FaceKind, 'none'>, Draw>> = {
  tape(g) {
    // a strip over the mouth, a little crooked
    g.use('fx')
    g.rect(11, -32, 4, 3, '#eee7d6')
    g.line(11, -32, 14, -30, '#cfc4ab', 1)
  },
  handlebar(g) {
    g.use('fx')
    const h = '#3b2518'
    g.rect(11, -32, 4, 1, h)
    g.dot(15, -33, h)
    g.dot(16, -34, h)
    g.dot(10, -33, h)
    g.dot(12, -31, h)
    g.dot(13, -31, h)
  },
  '3d'(g) {
    g.use('fx')
    g.rect(6, -35, 2, 1, C.white)
    g.rect(8, -35, 6, 1, C.white)
    g.rect(10, -34, 2, 1, C.red)
    g.rect(12, -34, 2, 1, '#2fc4e8')
    g.dot(9, -34, C.white)
  },
  monocle(g) {
    g.use('fx')
    g.ring(12, -34, 1.6, 1.6, C.gold)
    g.soft(12, -34, '#cfe8ff', 0.6)
    const chain = bez([12, -32], [11, -27], [6, -28], 7)
    for (let i = 0; i < 7; i += 2) g.dot(chain[i]![0], chain[i]![1], C.goldD)
  },
  beard(g, m, grow) {
    // a pixel longer, back over the shoulder, for every 1,000 minutes since it came
    const w = Math.sin(m.t * 0.8) * 1.2
    const L = grow * 0.8
    g.use('front')
    g.poly(
      [
        [14, -33],
        [13, -30],
        [10, -27],
        [6 - L * 0.6, -24 + w + L * 0.25],
        [1 - L, -23 + w + L * 0.3],
        [4 - L * 0.6, -26 + w * 0.5 + L * 0.2],
        [7, -29],
        [10, -32],
      ],
      '#eef1f5',
    )
    g.use('fx')
    g.line(11, -30, 6 - L * 0.5, -26 + w + L * 0.2, C.shade, 1)
  },
  lasers(g, m) {
    // red beams down the road above threshold; under it, just a glint in the eyes
    g.use('fx')
    if (!overFtp(m)) {
      g.dot(13, -34, '#e8231f')
      return
    }
    const wide = Math.floor(m.t / 9) % 2 === 0
    for (let x = 13; x < 84; x++) {
      g.soft(x, -34, '#fff6e8', 0.95)
      g.soft(x, -35, '#e8231f', 0.75)
      g.soft(x, -33, '#e8231f', 0.75)
      if (wide) {
        g.soft(x, -36, '#e8231f', 0.3)
        g.soft(x, -32, '#e8231f', 0.3)
      }
    }
    g.glow(13, -34, 4, '#e0383b', 0.6)
  },
}

/** The egg's crack, a step longer for every 1,000 minutes, from a hairline to the edge of hatching. */
const CRACK: readonly Vec[] = [
  [1, -4],
  [2, -3],
  [1, -2],
  [3, -1],
  [2, 1],
  [3, 2],
]

/** The round shield's colours, here and on the avatar: aged bronze, its shade and its shine, and the worn red lambda. */
export const SHIELD = { bronze: '#a8752f', dark: '#5e3f1a', lit: '#e3b765', red: '#a01c1c', inside: '#4a2f1c' } as const

/** The shop's superhero cape: purple, its folds deeper, the gold of its collar and emblem, the emblem's bolt. */
export const HERO_CAPE = { cloth: '#5b2fa8', fold: '#3d1d78', gold: '#f2c230', bolt: '#c8102e' } as const

/**
 * The shop's superhero cape, from a stand-up gold collar: longer than the minutes ladder's and cut in three points,
 * with a gold emblem and its bolt half way down. Slow, it hangs toward the back wheel and barely stirs; the faster the
 * rider goes the further it streams out level behind them and the harder it billows (on the Wardrobe, at full tilt).
 */
function heroCape(g: Pen, m: Moment): void {
  const k = m.preview ? 1 : Math.max(0.15, Math.min(1.5, m.speedKmh / 32))
  const len = 17 + 13 * Math.min(1.2, k)
  const droop = (1 - Math.min(1, k)) * 10
  const phase = m.t * (0.45 + 0.45 * Math.min(1.5, k))
  const at = (u: number, across: number): Vec => {
    const w = Math.sin(phase - u * 3.6) * 1.9 * k * u
    return [3 - len * u, -33 + droop * u ** 1.5 + w + across * (7 + 5 * u)]
  }
  const top: Vec[] = [0, 0.25, 0.5, 0.75, 1].map((u) => at(u, 0))
  // the trailing edge in three points, then the hem back to the small of the back
  const tail: Vec[] = [0, 0.18, 0.34, 0.5, 0.66, 0.82, 1].map((q, i) => {
    const p = at(1, q)
    return [p[0] - (i % 2 ? 0 : 4), p[1]]
  })
  const hem: Vec[] = [0.75, 0.5, 0.25].map((u) => at(u, 1))
  g.use('back')
  g.poly([...top, ...tail, ...hem, [-1, -23], [2, -26]], (x, y) => {
    // the far half of the cloth in its folds' shade, along the length
    const u = Math.max(0, Math.min(1, (3 - x) / len))
    const mid = at(u, 0.55)[1]
    return y > mid ? HERO_CAPE.fold : HERO_CAPE.cloth
  })
  // two folds running back
  for (const q of [0.3, 0.75]) g.path([0.15, 0.45, 0.8].map((u) => at(u, q)), HERO_CAPE.fold, 1)
  // the emblem: a gold diamond with the bolt across it
  const e = at(0.5, 0.42)
  g.poly(
    [
      [e[0], e[1] - 3],
      [e[0] + 3, e[1]],
      [e[0], e[1] + 3],
      [e[0] - 3, e[1]],
    ],
    HERO_CAPE.gold,
  )
  g.path(
    [
      [e[0] + 1, e[1] - 2],
      [e[0] - 1, e[1]],
      [e[0] + 1, e[1]],
      [e[0] - 1, e[1] + 2],
    ],
    HERO_CAPE.bolt,
    1,
  )
  // the stand-up collar behind the neck
  g.poly(
    [
      [1, -33],
      [5, -33],
      [4, -36],
      [1, -37],
    ],
    HERO_CAPE.gold,
  )
  g.use('fx')
  g.dot(5, -31, HERO_CAPE.gold)
}

/** The summit pack side on, in the colour of its cloth over a black bottom: a coiled rope over the top, an ice axe up the outside. */
function climbingPack(g: Pen, cloth: string): void {
  const at = (i: number, h: number): Vec => {
    const b = backAt(-0.05 + (i / 12) * 1.15, 1.6)
    return [b[0] + BACK_N[0] * h, b[1] + BACK_N[1] * h]
  }
  g.use('front')
  g.poly([at(0, 0), at(12.5, 0), at(12.5, 4), at(11, 6.5), at(1, 7), at(0, 5.5)], cloth)
  g.poly([at(0, 0), at(3, 0), at(3, 7), at(1, 7), at(0, 5.5)], M.web)
  // the rope, over the roll and down the side
  const loops: Vec[] = [at(12.5, 0.5), at(14.4, 2), at(14, 4.6), at(12, 5.4)]
  for (let i = 0; i < 3; i++) g.line(...loops[i]!, ...loops[i + 1]!, M.rope, 3)
  g.line(...at(12, 2.6), ...at(7.5, 2.4), M.rope, 3)
  g.use('fx')
  for (const [i, h] of [[13.6, 1.4], [14.2, 3.6], [11, 2.2], [9, 3]] as const) g.dot(...at(i, h), M.ropeFleck)
  g.line(...at(6, 0.4), ...at(6, 6.4), M.web, 1)
  // the axe: an orange shaft, a black grip low down, and its steel pick over the top
  g.line(...at(4, 7), ...at(12, 7.6), M.tool, 1)
  g.line(...at(1.5, 6.6), ...at(4, 7), M.web, 1)
  g.line(...at(12.4, 5.4), ...at(12.6, 8.4), M.steel, 1)
  g.line(...at(12.6, 8.4), ...at(11.6, 10.4), M.steel, 1)
}

export const BACKS: Readonly<Record<Exclude<BackKind, 'none'>, Draw>> = {
  'hero-cape': heroCape,
  bat(g) {
    // a wooden bat, the knob under the hip and the fat end over the shoulder
    const K = backAt(-0.45, 3)
    const B = backAt(1.3, 3)
    g.use('front')
    g.taper([K, lerp(K, B, 0.45), B], C.wood, 1.4, 3.6)
    g.use('fx')
    g.dot(K[0], K[1], C.woodD)
    for (const s of [0.66, 0.78, 0.9]) {
      const p = lerp(K, B, s)
      g.dot(p[0] - 1, p[1] - 1, '#d9a46a')
    }
    strap(g, 0.4)
    strap(g, 0.8)
  },
  baguette(g) {
    const G = backAt(1.02, 3.2)
    const T = backAt(-0.6, 3.2)
    g.use('front')
    g.line(G[0], G[1], T[0], T[1], '#d9a050', 3)
    g.use('fx')
    for (let s = 0.1; s < 0.95; s += 0.2) {
      const p = lerp(G, T, s)
      g.dot(p[0] - 1, p[1] - 1, '#f2d29b')
      g.dot(p[0], p[1] - 1, '#f2d29b')
    }
    strap(g, 0.35)
    strap(g, 0.78)
  },
  shell(g) {
    const pts: Vec[] = []
    for (let i = 0; i <= 12; i++) {
      const s = -0.1 + (i / 12) * 1.1
      const b = backAt(s, 1.2)
      const h = Math.sin((i / 12) * Math.PI) * 6.5
      pts.push([b[0] + BACK_N[0] * h, b[1] + BACK_N[1] * h])
    }
    g.use('front')
    g.poly(pts, '#4f7a3a')
    g.use('fx')
    for (let i = 1; i < 12; i += 3) {
      const s = -0.1 + (i / 12) * 1.1
      const a = backAt(s, 2)
      const b = backAt(s, 1.2 + Math.sin((i / 12) * Math.PI) * 5.5)
      g.line(a[0], a[1], b[0], b[1], '#2f4f24', 1)
    }
    for (let i = 0; i <= 12; i++) {
      const b = backAt(-0.1 + (i / 12) * 1.1, 1.2)
      g.dot(b[0], b[1], '#c9b37a')
    }
  },
  hoarfrost(g) {
    // the long rifle slung across the back: white tape, a dark scope on top, the muzzle over the shoulder
    const B = backAt(-0.4, 3)
    const M = backAt(1.5, 4.4)
    g.use('front')
    g.line(B[0], B[1], M[0], M[1], HOARFROST_KIT.snow, 2)
    g.line(...lerp(B, M, 0.74), ...M, HOARFROST_KIT.slate, 2)
    g.use('fx')
    for (const s of [0.1, 0.24, 0.38, 0.52, 0.66]) {
      // the tape's edges, right across it
      const p = lerp(B, M, s)
      for (const h of [-0.6, 0.6]) g.dot(p[0] + BACK_N[0] * h, p[1] + BACK_N[1] * h, HOARFROST_KIT.shade)
    }
    g.line(...backAt(0.25, 5.8), ...backAt(0.68, 6.1), HOARFROST_KIT.twig, 2)
    strap(g, 0.4)
  },
  'mountaineer'(g) {
    climbingPack(g, M.pack)
  },
  'summit'(g) {
    // the same pack in black, a bottle of oxygen down its side
    climbingPack(g, SUMMIT.shell)
    const at = (i: number, h: number): Vec => {
      const b = backAt(-0.05 + (i / 12) * 1.15, 1.6)
      return [b[0] + BACK_N[0] * h, b[1] + BACK_N[1] * h]
    }
    g.use('front')
    g.line(...at(0.5, 2.6), ...at(7.5, 2.6), SUMMIT.bottle, 3)
    g.use('fx')
    g.line(...at(8.4, 2.6), ...at(9.2, 2.6), M.steel, 1)
  },
  lavawalker(g, m) {
    // the canister of live lava side on, brass at both ends and a hose to the hood: brighter with the effort
    const at = (i: number, h: number): Vec => {
      const b = backAt(-0.02 + (i / 12) * 1.05, 1.6)
      return [b[0] + BACK_N[0] * h, b[1] + BACK_N[1] * h]
    }
    const hot = m.preview || m.effort === null ? 1 : lavaHeat(m.effort)
    g.use('front')
    g.poly([at(0, 0), at(12, 0), at(12, 2), at(0, 2)], L.crust)
    g.poly([at(1, 2), at(11, 2), at(11, 6.4), at(1, 6.4)], hot > 1.1 ? L.core : L.glow)
    g.poly([at(-0.4, 1.4), at(1.6, 1.4), at(1.6, 7), at(-0.4, 7)], L.strap)
    g.poly([at(10.4, 1.4), at(12.4, 1.4), at(12.4, 7), at(10.4, 7)], L.strap)
    g.line(...at(12.6, 4), ...at(15, 1.4), L.strap, 2)
    g.use('fx')
    // its crust, in slow plates that roll over, and the brass
    const t = m.still ? 0 : Math.floor(m.t / 14)
    for (let i = 2; i < 11; i++) for (let h = 2; h < 6; h++) if (mhash(i * 3 + t, h * 7) < (hot > 1.1 ? 0.18 : 0.34)) g.dot(...at(i, h + 0.5), hot > 1.1 ? L.glow : '#7c1f08')
    for (const i of [1.8, 10.2]) g.line(...at(i, 2), ...at(i, 6.6), L.brass, 1)
    g.line(...at(2, 4.2), ...at(10, 4.2), L.strap, 1)
  },
  shield(g) {
    // the Spartan's round shield edge on: a shallow bronze bowl, its rim against the back, the red lambda just in sight
    const at = (i: number, h: number): Vec => {
      const b = backAt(-0.2 + (i / 12) * 1.4, 2)
      return [b[0] + BACK_N[0] * h, b[1] + BACK_N[1] * h]
    }
    const bowl = (i: number) => Math.sin((i / 12) * Math.PI) ** 0.6 * 4.5
    const along = (h: (i: number) => number) => Array.from({ length: 13 }, (_, i) => at(i, h(i)))
    g.use('front')
    g.poly([...along(bowl), at(12, -0.5), at(0, -0.5)], SHIELD.bronze)
    g.use('fx')
    for (let i = 0; i < 12; i++) {
      const [a, b] = [at(i, 0), at(i + 1, 0)]
      g.line(a[0], a[1], b[0], b[1], SHIELD.dark, 1)
    }
    for (const i of [4, 5, 7, 8]) {
      const p = at(i, 2.4)
      g.dot(p[0], p[1], SHIELD.red)
    }
    for (const i of [8, 9, 10]) {
      const p = at(i, bowl(i) - 0.8)
      g.dot(p[0], p[1], SHIELD.lit)
    }
  },
  'sword-wood'(g) {
    sword(g, { G: SWORD_G, dir: SWORD_DIR, len: 15, w: 2, blade: C.wood, edge: '#d9a46a', grip: 3, gripC: '#e8ecf0', pommel: C.woodD, guard: 2.2, guardC: C.woodD, gth: 2 })
    strap(g, 0.4)
  },
  sword(g) {
    sword(g, { G: SWORD_G, dir: SWORD_DIR, len: 22, w: 2, blade: C.steel, edge: C.white, grip: 4, gripC: C.leather, pommel: C.gold, guard: 3, guardC: C.goldD, gth: 1 })
    strap(g, 0.3)
    strap(g, 0.75)
  },
  cape(g, m) {
    const w = (k: number) => Math.sin(m.t * 0.7 - k * 0.9) * 1.6
    g.use('back')
    g.poly(
      [
        [4, -32],
        [-6, -31 + w(1)],
        [-16, -29 + w(2)],
        [-27, -27 + w(3)],
        [-25, -17 + w(3)],
        [-14, -18 + w(2)],
        [-4, -21 + w(1)],
        [-1, -24],
      ],
      (x, y) => (y > -24 + w(Math.round(-x / 9)) ? '#8f0b20' : '#c8102e'),
    )
    g.use('fx')
    g.disc(4, -31, 0.8, C.gold)
  },
  desert(g, m) {
    // the desert cloak: longer than the cape and slower, a dark band woven in near the torn hem
    const w = (k: number) => Math.sin(m.t * 0.6 - k * 0.8) * 1.5
    g.use('back')
    g.poly(
      [
        [4, -32],
        [-6, -31 + w(1)],
        [-17, -29 + w(2)],
        [-28, -27 + w(3)],
        [-32, -26 + w(4)],
        [-29, -23 + w(4)],
        [-33, -21 + w(4)],
        [-28, -18 + w(3)],
        [-29, -15 + w(3)],
        [-15, -17 + w(2)],
        [-4, -21 + w(1)],
        [-1, -24],
      ],
      (x, y) => (x < -23 && x > -26 ? DESERT.pouch : y > -24 + w(Math.round(-x / 9)) ? DESERT.sandDark : DESERT.sand),
    )
    g.use('fx')
    g.disc(4, -31, 0.8, DESERT.brass)
  },
  jetpack(g, m) {
    const c = backAt(0.42, 4.4)
    const a = BACK_U
    const n = BACK_N
    const P = (u: number, v: number): Vec => [c[0] + a[0] * u + n[0] * v, c[1] + a[1] * u + n[1] * v]
    g.use('front')
    g.poly([P(-6, -3), P(6, -3), P(6, 3), P(-6, 3)], '#c9ccd1')
    g.poly([P(-6, -0.5), P(6, -0.5), P(6, 0.8), P(-6, 0.8)], C.red)
    g.poly([P(-8, -2), P(-6, -2), P(-6, 2), P(-8, 2)], C.dark)
    g.use('fx')
    g.dot(...P(4, 2), m.t % 18 < 9 ? C.green : '#1d6b3f')
    // the exhaust (out where nothing may burn)
    for (let k = 0; k < (m.noFire ? 0 : 14); k++) {
      const age = (m.t * 1.5 + k * 2.3) % 12
      const base = P(-8.5, k % 2 ? 1 : -1)
      const x = base[0] - a[0] * age * 0.9 + (mhash(k, m.t) - 0.5) * 1.5
      const y = base[1] - a[1] * age * 0.9 + age * 0.35
      g.soft(x, y, age < 3 ? C.yellow : age < 7 ? '#ff9a3a' : C.red, 1 - age / 13)
    }
  },
  twin(g) {
    sword(g, { G: [-8, -35], dir: [0.62, 0.78], len: 20, w: 2, blade: C.steel, grip: 4, gripC: C.leather, pommel: C.gold, guard: 2.5, guardC: C.goldD, layer: 'back' })
    sword(g, { G: SWORD_G, dir: SWORD_DIR, len: 22, w: 2, blade: C.steel, edge: C.white, grip: 4, gripC: C.leather, pommel: C.gold, guard: 3, guardC: C.goldD })
    strap(g, 0.3)
    strap(g, 0.75)
  },
  egg(g, m, grow) {
    // it wobbles through an interval (on the Wardrobe, every so often)
    const wobbling = m.preview ? m.t % 32 < 16 : (m.effort ?? 0) >= 0.9
    const wob = [0, 0, 1, 0, 0, 0, -1, 0][m.t % 8]! * (wobbling ? 1 : 0)
    const c = backAt(0.5, 6.3)
    const x = c[0] + wob * 0.6
    g.use('front')
    g.ell(x, c[1], 3.7, 5, '#efe6cf')
    g.use('fx')
    for (const [dx, dy] of [
      [-1, -3],
      [1, -1],
      [-2, 1],
      [2, 2],
      [0, 3],
      [1, -4],
    ] as const)
      g.dot(x + dx, c[1] + dy, '#5f8f4a')
    // a crack that grows with every 1,000 minutes: two steps when it comes, all six just before it hatches
    const crack = CRACK.slice(0, 2 + Math.min(4, grow)).map(([dx, dy]): Vec => [x + dx, c[1] + dy])
    g.path(crack, '#6b5a3a', 1)
    if (m.t % 40 < 6) g.glow(c[0], c[1], 8, '#9ff2a8', 0.35)
    strap(g, 0.32)
    strap(g, 0.7)
  },
  greatsword(g, m) {
    const s = sword(g, { G: [3.5, -34.5], dir: SWORD_DIR, len: 27, w: 3, blade: '#4a4f5c', edge: '#ff8a3a', grip: 5, gripC: C.ink, pommel: C.red, pr: 1.3, guard: 4, guardC: '#7a1520', gth: 2 })
    // burns brighter the harder you push
    const heat = m.preview ? 1 : Math.max(0.35, Math.min(1.6, m.effort ?? 0.35))
    g.use('fx')
    for (let k = 0; k < (m.noFire ? 0 : 14); k++) {
      const p = lerp(s.G, s.T, 0.1 + k / 15)
      const h = Math.round((2 + Math.floor(mhash(k, m.t) * 5)) * heat)
      for (let y = 0; y < h; y++) g.soft(p[0] + (mhash(k, y + m.t) - 0.5), p[1] - 2 - y, y < 2 ? C.yellow : y < 4 ? '#ff9a3a' : C.red, 1 - y / (h + 1))
    }
    strap(g, 0.3)
    strap(g, 0.75)
  },
  wings(g, m) {
    // a slow beat, faster down a hill
    const f = Math.sin(m.t * (descending(m) ? 0.7 : 0.35))
    const lift = f * 0.22 + 0.4
    g.use('back')
    wing(g, [1.5, -33], backAt(0.05, 1), 24, lift, '#c9d1dc', null, 1, { dth: -0.14, scallops: 5, feather: true })
    wing(g, [2.5, -32], backAt(0.1, 1.5), 25, lift, '#f4f4f0', null, 1, { scallops: 5, feather: true })
    g.use('backfx')
    const t0 = rad(-160 + 52 * lift)
    const tip: Vec = [2.5 + 25 * Math.cos(t0), -32 + 25 * Math.sin(t0)]
    for (let i = 1; i <= 4; i++) {
      const q = lerp(tip, backAt(0.1, 1.5), i / 5)
      g.line(2.5, -32, q[0], q[1], fade(C.shade, 0.9), 1)
    }
  },
  legend(g, m) {
    const s = sword(g, { G: [3.5, -34.5], dir: SWORD_DIR, len: 29, w: 3, blade: '#e8fbff', grip: 5, gripC: '#2a2f3c', pommel: '#5ff2ff', pr: 1.4, guard: 4, guardC: C.gold, gth: 2 })
    const n = s.n
    g.use('front')
    g.poly(
      [
        [s.G[0] + n[0] * 4, s.G[1] + n[1] * 4],
        [s.G[0] + n[0] * 7 - s.d[0] * 3, s.G[1] + n[1] * 7 - s.d[1] * 3],
        [s.G[0] + n[0] * 3 - s.d[0] * 1, s.G[1] + n[1] * 3 - s.d[1] * 1],
      ],
      C.gold,
    )
    g.use('fx')
    for (let k = 0; k < 8; k++) {
      const p = lerp(s.G, s.T, 0.12 + k / 10)
      // the runes' light walks up the blade a step a second
      g.dot(p[0], p[1], (k + Math.floor(m.t / 9)) % 4 === 0 ? C.white : '#5ff2ff')
    }
    for (let k = 0; k < 10; k++) {
      const p = lerp(s.G, s.T, k / 9)
      g.glow(p[0], p[1], 4.5, '#7fe8ff', 0.22)
    }
    for (let k = 0; k < 4; k++) {
      const a = m.t * 0.15 + k * 1.57
      const p = lerp(s.G, s.T, 0.5)
      const x = p[0] + Math.cos(a) * 12
      const y = p[1] + Math.sin(a) * 9
      if ((m.t + k * 3) % 8 < 5) {
        g.soft(x, y, C.white, 0.95)
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const)
          g.soft(x + dx, y + dy, '#bff4ff', 0.6)
      }
    }
    strap(g, 0.3)
    strap(g, 0.75)
  },
}

/** The shop's giant foam finger: the foam, its shadow side, and the "1" on it. */
export const FOAM = { foam: '#ffd23f', shade: '#e0a81e', print: '#1b2a4a' } as const
/** Where the arm holding it up bends, seated (compose.ts draws the sleeve up to here from the shoulder). */
export const FOAM_ELBOW: Vec = [15, -29]
/** The forearm, from the elbow to the wrist, held up. */
const FOAM_FOREARM: Vec = [2.5, -7]

/**
 * How far the foam finger is waved over, radians, now: held up and still, waved side to side for a couple of seconds
 * now and then while riding (every 6 s or so), and on a loop on the Wardrobe; never under Reduce Motion.
 */
export function foamWave(m: Moment): number {
  if (m.still) return 0
  const cycle = m.preview ? 24 : 60
  const on = m.preview ? 16 : 14
  const c = m.t % cycle
  return c < on ? Math.sin((c / on) * Math.PI * 4) * 0.5 : 0
}

/** The foam finger up off the bars: the foam sleeve over the forearm, the mitt, and the finger pointing at the sky. */
function foamFinger(g: Pen, m: Moment): void {
  const a = foamWave(m)
  const [fx, fy] = FOAM_FOREARM
  const len = Math.hypot(fx, fy)
  const d: Vec = [(fx * Math.cos(a) - fy * Math.sin(a)) / len, (fx * Math.sin(a) + fy * Math.cos(a)) / len]
  const n: Vec = [-d[1], d[0]]
  const E = FOAM_ELBOW
  const P = (u: number, v: number): Vec => [E[0] + d[0] * u + n[0] * v, E[1] + d[1] * u + n[1] * v]
  g.use('front')
  // the sleeve, the mitt round the fist, the finger, the thumb tucked in
  g.taper([P(1, 0), P(len, 0)], FOAM.foam, 2.6, 3.4)
  g.poly([P(len - 1, -2.6), P(len + 4.5, -2.6), P(len + 5.5, -1), P(len + 5.5, 2.6), P(len - 1, 2.6)], (x, y) => {
    const v = (x - E[0]) * n[0] + (y - E[1]) * n[1]
    return v < -1.2 ? FOAM.shade : FOAM.foam
  })
  g.taper([P(len + 4, 1), P(len + 11, 1.2)], FOAM.foam, 2.2, 2)
  g.use('fx')
  // a "1" printed up the mitt
  g.line(...P(len + 0.5, 0), ...P(len + 3.5, 0), FOAM.print, 1)
  g.dot(...P(len + 3, -1), FOAM.print)
}

type Frame = BikeLook['frame']
/** Where the lava rocket's middle is: over the back wheel, and on the shop's stranger bikes behind whatever's there. */
const LAVA_ROCKET: Vec = [-18, -20]
const LAVA_ROCKET_ON: Readonly<Partial<Record<Frame, Vec>>> = {
  penny: [-17, -16],
  tandem: [-31, -20],
  bmx: [-15, -17],
  recumbent: [-19, -14],
  unicycle: [-13, -22],
  cart: [-20, -12],
  chair: [-20, -15],
  bigwheel: [-20, -12],
  mower: [-24, -16],
  horse: [-20, -25],
  hover: [-15, -14],
  rocket: [-19, -25],
  tub: [-24, -16],
  rickshaw: [-30, -20],
  warhog: [-21, -24],
  chariot: [-34, -11],
  snowmobile: [-20, -22],
}
/** Back wheels its struts reach down to. */
const LAVA_STRUTS: Readonly<Partial<Record<Frame, Vec | null>>> = { penny: [-14, -4], tandem: [-25, -7], bmx: [-9, -5], recumbent: null, unicycle: null, cart: null, chair: null, bigwheel: null, mower: null, horse: null, hover: null, rocket: null, tub: null, rickshaw: null, warhog: null, chariot: null, snowmobile: null }
const lavaInk = (q: number): string => (q < 0.18 ? '#ffd27a' : q < 0.45 ? '#ff9a2e' : q < 0.75 ? '#f4661a' : '#c23a12')

/** The lava rocket on its struts over the back wheel: its exhaust follows the watts, and over FTP it throws lava. */
export function lavaRocket(g: Pen, m: Moment, frame: Frame = 'road'): void {
  const over = overFtp(m)
  const burn = lavaRocketBurn(m.effort, over)
  const [x, y] = LAVA_ROCKET_ON[frame] ?? LAVA_ROCKET
  const hub = LAVA_STRUTS[frame] === undefined ? REAR : LAVA_STRUTS[frame]
  g.use('front')
  if (hub) g.line(hub[0], hub[1], x + 2, y + 3, '#77747a', 1)
  // the lava turning over behind the glass, slowly; out near Sir Loin, who is never cooked
  const turn = m.still ? 0 : Math.floor(m.t / 9) % 2
  const [hot, warm] = m.noFire ? [L.crustLit, L.crust] : [L.core, L.glow]
  g.art(
    ART.lavaRocket,
    { k: L.crust, f: L.crustDark, m: '#5d5a5c', b: L.gold, c: m.noFire ? L.crustDark : L.glow, y: turn ? warm : hot, o: turn ? hot : warm, h: m.noFire ? L.crustDark : L.core },
    x, y, 8, 4,
  )
  if (m.noFire) return
  const [nx, ny] = [x - 8, y]
  const len = Math.round(2 + 17 * burn) + (m.still ? 0 : [0, 1, 0, -1][m.t % 4]!)
  g.use('backfx')
  for (let i = 0; i <= len; i++) {
    const q = i / Math.max(1, len)
    // widest a little way out, then drawn to a point
    const half = (0.9 + 1.7 * burn) * Math.min(1, 0.6 + q * 2) * (1 - q) ** 0.7 + 0.2
    for (let dy = -Math.ceil(half); dy <= Math.ceil(half); dy++) if (Math.abs(dy) <= half + 0.2) g.soft(nx - i, ny + dy, lavaInk(q), (1 - q * 0.4) * (1 - Math.abs(dy) / (half + 2.2)))
  }
  g.glow(nx - 1, ny, 2.5 + 2.5 * burn, L.core, 0.4)
  if (!over || m.still || !(m.moving || m.preview)) return
  // lava thrown back, cooling as it falls to the road
  g.world()
  for (let i = 0; i < 7; i++) {
    const age = ((m.t + i * 3.4) % 22) / 22
    const X = Math.round(nx - 6 - age * (14 + 10 * mhash(i, 3)))
    const Y = Math.min(-g.ground(X) - 1, Math.round(ny - 5 * age * mhash(i, 8) + 30 * age * age))
    g.soft(X, Y, lavaInk(0.3 + age * 0.7), 1 - age * 0.4)
  }
  g.attach()
}

export const BITS: Readonly<Record<Exclude<BitsKind, 'none'>, Draw>> = {
  'foam-finger': foamFinger,
  plate67(g) {
    // a race plate zip-tied to the front of the bars
    g.use('front')
    g.rect(13, -27, 9, 7, C.white)
    g.rect(13, -21, 9, 1, C.shade)
    tinyText(g, '67', 14, -26, C.ink)
    g.line(12, -21, 13, -21, C.dark, 1)
  },
  streamers(g, m) {
    // they flap harder the faster you go
    const k = m.preview ? 1 : Math.max(0.3, Math.min(1.6, m.speedKmh / 30))
    g.use('fx')
    const cols = [C.red, C.gold, C.blue, C.white]
    cols.forEach((c, i) => {
      const w = Math.sin(m.t * 0.9 * Math.max(0.6, k) + i * 1.3) * k
      g.path(
        [
          [12, -20],
          [10, -19 + i * 0.6],
          [8 + w * 0.6, -18.5 + i * 0.8 + w * 0.5],
          [6, -18 + i + w],
        ],
        c,
        1,
      )
    })
  },
  'prayer-flags'(g, m) {
    // two strings off the back of the saddle, streaming once you're rolling and hanging when you stop
    const k = m.preview ? 1 : Math.max(0, Math.min(1, m.speedKmh / 20))
    for (const s of [1, 0]) {
      const at = (i: number): Vec => [-8 - i * (0.55 + 0.45 * k), -20 + s * 5 + i * (0.75 - 0.6 * k) + Math.sin(m.t * 0.8 - i * 0.45 + s * 2) * (0.3 + 0.7 * k) * Math.min(1, i / 6)]
      g.use('front')
      for (let f = 0; f < 5; f++) {
        const [a, b] = [at(2 + f * 5), at(6 + f * 5)]
        g.poly([a, b, [b[0] - 0.6, b[1] + 4.4], [a[0] - 0.6, a[1] + 4.4]], SUMMIT.flags[(f + s * 2) % 5]!)
      }
      g.use('fx')
      for (let i = 0; i < 26; i += 2) g.line(...at(i), ...at(i + 2), SUMMIT.string, 1)
    }
  },
  card(g, m) {
    g.use('front')
    g.rect(-9, -12, 3, 4, C.white)
    g.use('fx')
    g.dot(-8, -10, C.red)
    g.dot(-8, -11, C.red)
    if (!m.moving) return
    g.use('backfx')
    const k = m.t % 3
    for (let i = 0; i < 3; i++) {
      const x = -21 - i * 3 - k
      g.soft(x, -12 + i, C.white, 0.7 - i * 0.2)
      g.soft(x - 1, -8 + i, C.white, 0.6 - i * 0.2)
    }
  },
  flag(g, m) {
    g.use('fx')
    g.line(-11, -7, -15, -62, '#e8ecf0', 1)
    g.use('front')
    const pts: Vec[] = []
    const wave = (i: number) => Math.sin(m.t * 0.8 - i * 0.6) * 1.1
    for (let i = 0; i <= 12; i++) pts.push([-15 - i, -62 + i * 0.32 + wave(i)])
    for (let i = 12; i >= 0; i--) pts.push([-15 - i, -54 - i * 0.32 + wave(i)])
    g.poly(pts, '#ff7a1a')
  },
  balloon(g, m) {
    // bobs with each pedal stroke
    const b = Math.sin((m.stroke / 8) * Math.PI * 2) * 1.2
    g.use('fx')
    g.path(bez([-6, -19], [-8, -34], [-18, -45 + b], 8), '#e8ecf0', 1)
    g.use('front')
    g.ell(-19, -51 + b, 4, 5, C.red)
    g.dot(-19, -45 + b, C.redD)
    g.use('fx')
    g.dot(-20, -54 + b, C.white)
    g.dot(-21, -53 + b, '#f6d7c0')
  },
  chicken(g, m) {
    // swings with each pedal stroke
    const sw = [0, 1, 1, 0, 0, -1, -1, 0][m.stroke % 8]!
    g.use('front')
    g.art(ART.chicken, { o: C.orange, y: '#f5d33a', r: C.red }, -8 + sw * 0.6, -19, 2, 0)
  },
  cat(g, m) {
    const tail = m.t % 6 < 3
    const rows = (descending(m) ? ART.catFlat : ART.cat).map((r, i) => ((i === 4 || i === 5) && !tail ? r.slice(0, 8) + '.' : r))
    g.use('front')
    g.art(rows, { o: '#e8923a', k: C.ink, n: '#c0604a', t: '#e8923a', b: '#8a6a3a', w: '#c9a46a' }, 16, -15, 4, 9)
  },
  stabilisers(g) {
    g.use('back')
    g.line(-11, -7, -15, -3, '#9aa3ad', 1)
    g.disc(-15, -3, 2.6, '#3a3d44')
    g.use('front')
    g.line(-11, -7, -17, -3, C.steelD, 1)
    g.disc(-17, -3, 2.6, '#171b26')
    g.use('fx')
    g.dot(-17, -3, '#c8cfdb')
  },
  boombox(g, m) {
    g.use('front')
    g.line(-17, -17, -6, -17, C.steelD, 1)
    g.line(-14, -17, -11, -7, C.steelD, 1)
    g.art(ART.boombox, { k: C.dark, g: '#8a94a8', r: m.t % 18 < 9 ? C.red : '#5b1520' }, -12, -18, 5, 6)
    const cols = [C.gold, C.azure, C.white]
    for (let k = 0; k < 3; k++) {
      const age = (m.t + k * 8) % 24
      g.art(ART.note, { c: cols[k]! }, -20 - age * 1.4, -24 - age * 0.9 + Math.round(Math.sin(age * 0.6)), 1, 4)
    }
  },
  'lava-rocket': (g, m) => lavaRocket(g, m),
  pirate(g, m) {
    g.use('fx')
    g.line(-7, -19, -12, -60, '#c9ccd1', 1)
    const W = (i: number) => Math.round(Math.sin(m.t * 0.8 - i * 0.55) * 1.2 * (i / 14))
    g.use('front')
    for (let i = 0; i < 15; i++) for (let j = 0; j < 10; j++) g.dot(-13 - i, -60 + j + W(i), C.ink)
    g.use('fx')
    const skull = ['.www.', 'wwwww', 'wkwkw', '.www.', '.w.w.']
    skull.forEach((r, j) => {
      for (let i = 0; i < r.length; i++) {
        const ch = r[i]
        if (ch !== '.') g.dot(-24 + i, -59 + j + W(11 - i), ch === 'w' ? C.white : C.ink)
      }
    })
    for (let k = 0; k < 5; k++) {
      g.dot(-25 + k, -53 + k + W(12 - k), '#c9ccd1')
      g.dot(-21 - k, -53 + k + W(8 + k), '#c9ccd1')
    }
  },
}

/** Where a wheel is, rider space, and its radius, px: what the wheels extras ring (the road bike's are 7 across). */
export interface WheelSpot {
  at: Vec
  r: number
}
/** The road bike's wheels. */
export const ROAD_WHEELS: readonly WheelSpot[] = [
  { at: REAR, r: 7 },
  { at: FRONT, r: 7 },
]
type WheelDraw = (g: Pen, m: Moment, wheels: readonly WheelSpot[]) => void

/** The wheels extras, on whichever wheels a bike has (sprites-shop.ts `wheelSpots`), sized to each: the road bike's at 7 px. */
export const WHEELS: Readonly<Record<Exclude<WheelsKind, 'none'>, WheelDraw>> = {
  neon(g, m, wheels) {
    // brighter by night
    const p = (0.75 + 0.25 * Math.sin(m.t * 0.6)) * (1 + 0.35 * m.night)
    for (const { at: w, r } of wheels) {
      g.use('fx')
      g.ring(w[0], w[1], r - 1, r - 1, '#5ff2ff')
      for (let q = r + 0.5; q <= r + 3; q += 1) g.ring(w[0], w[1], q, q, fade('#5ff2ff', p * (0.5 - (q - r - 0.5) * 0.17)), 0.06)
      g.use('backfx')
      const ground = w[1] + r + 1
      for (let x = -(r + 2); x <= r + 2; x++) g.soft(w[0] + x, ground, '#5ff2ff', p * 0.6 * (1 - Math.abs(x) / (r + 3)))
    }
  },
  flames(g, m, wheels) {
    if (m.noFire) return
    g.use('fx')
    for (const { at: w, r } of wheels)
      for (let k = 0; k < 18; k++) {
        const ang = rad(-90 - 10 + k * 13)
        const len = (2 + mhash(k + w[0], m.t) * 5 * (Math.sin(ang) < 0 ? 1.4 : 0.6)) * Math.min(1, r / 7)
        for (let s = 0; s < len; s++) {
          const x = w[0] + Math.cos(ang) * (r + 0.5 + s * 0.4) - s * 0.9
          const y = w[1] + Math.sin(ang) * (r + 0.5 + s * 0.4) - s * 0.3
          g.soft(x, y, s < 1.5 ? C.yellow : s < 3.5 ? '#ff9a3a' : C.red, 1 - s / (len + 1))
        }
      }
  },
  hover(g, m, wheels) {
    const p = 0.7 + 0.3 * Math.sin(m.t * 0.8)
    for (const { at: w, r } of wheels) {
      g.use('front')
      g.disc(w[0], w[1], r + 1, '#222833')
      g.use('fx')
      g.ring(w[0], w[1], r - 1, r - 1, '#5ff2ff')
      g.ring(w[0], w[1], Math.max(1, Math.round((r * 3) / 7)), Math.max(1, Math.round((r * 3) / 7)), fade('#5ff2ff', 0.7))
      g.dot(w[0], w[1], C.white)
      g.use('backfx')
      const ground = w[1] + r
      for (let x = -(r + 2); x <= r + 2; x++) for (let y = 0; y < 3; y++) g.soft(w[0] + x, ground + y, '#5ff2ff', p * 0.55 * (1 - Math.abs(x) / (r + 3)) * (1 - y / 3))
    }
  },
}
