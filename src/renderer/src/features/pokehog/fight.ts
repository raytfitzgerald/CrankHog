// The fight screen: a story fight from @core/campaign played round by round on the battle engine. Pets fight beasts
// off the bike on banked charges (in the demo every charge is banked), so a move plays at once at Clean 1.00. Loin
// fights men on the bike: each move is an ask ridden first (here a stand-in with auto-ride or the power slider, sped
// up like story rides), and how cleanly it was ridden is its Clean.

import { activePet, canUse, costOf, moveById, swapIn, type BoutEvent, type BoutPet } from '@core/battles'
import {
  CLOSE_AT, cleanAt, fansOn, guardFirst, guardedHits, INTO_THE_WIND, timeOfDay, throughGuard, COUNTDOWN_UNDER, fightById, fightFlags, foeAction, joinsOn, wentRoundOver, manArt, menuCursor, playStoryRound, setUpFight, loinMoveFor, type Dir, type LoinMove,
  type SetupProblem, type StoryFight,
} from '@core/campaign'
import { animalPortrait, ANIMALS, portrait, withGrid } from '../world-art/cast'
import { H, S, UI, W } from '../world-art/grid'
import { hills, oval, sky, tri } from './art/paint'
import { propPortrait, PROPS } from './art/props'
import { CHOICE_GUARD, COUNTDOWN, font, type Game, type Input, type OptionHit } from './game'

const NIGHT = '#111d36'
const PAPER = '#f4efe4'
/** The fighters' grid: twice the size they walk at, drawn at it (3 pixels to the unit), never scaled up. */
const FIGHTER = 3
/** A status box's face: 36 grid pixels, drawn at the screen's 72 (a portrait is 80 units of 0.9). */
const FACE_GRID = 0.9

interface Option {
  readonly label: string
  /** (Chapter 6 round 2) the move's type, or the pet's for a swap, tagged beside the name in the list. */
  readonly tag?: string
  readonly detail: string
  readonly cost: number | null
  readonly ok: boolean
  /** Why it can't be picked now. */
  readonly why?: string
  readonly act: () => void
}

const REDUCED_MOTION = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** A line of the fight's telling; the bars move only when the line saying why comes up. */
interface Line {
  readonly s: string
  /** Legs to show for a fighter from this line on, by side and pet id. */
  readonly legs?: readonly [string, number]
  /** Who's on the field for a side from this line on (a pet coming in), by side and pet id. */
  readonly active?: readonly ['a' | 'b', string]
  /** A fighter drawn faded from this line on (is spent), by side and pet id. */
  readonly spent?: string
  /** Grit to show for a side from this line on: it drops as a move is told and comes back at the round's end. */
  readonly grit?: readonly ['a' | 'b', number]
  /** (Chapter 8 round 2) The round the header shows while this line is up: the heat being announced, not the one told. */
  readonly round?: number
}

/** What Loin's own moves do, in the story's words, where the engine move's words are for pets. */
const LOIN_DOES: Readonly<Record<string, string>> = {
  'keep-going': 'A light hit. Always there, however spent you are.',
  'breathe-out': 'You get 40 % of your Legs back.',
  // (Chapter 6 round 3) an easy ride that sharpens him, not one that heals: said as what it does
  'supper-first': 'Snap up: you\u2019re quicker for 2 rounds.',
  // (Chapter 8 round 1) the road company's, in the story's words: the dex's are for pets and friends riding
  // (round 13) worded to fit the help's four lines beside the picture, even short of Grit
  'pace-line': 'Blocks half of this round, out of the wind.',
  'warden-pull': 'Goes through a guard. Nobody comes past.',
  'standing-start': 'Hit that always goes first: off the line before anybody.',
  'drag-race': 'Big hit, flat out from the lamp.',
  'into-the-wind': 'The foe\u2019s moves cost 2 more Grit for 2 rounds.',
}

/** (Chapter 8 round 1) Said as heat two comes round in Fenn's final, and as it ends. */
// (round 2) said before the heat's moves are picked, every third heat from the second, counting up
const HEAT_WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const heatWord = (n: number): string => HEAT_WORDS[n - 1] ?? String(n)
const FANS_ON = (n: number): string => `Heat ${heatWord(n)}. Ivo\u2019s fans come on: a headwind straight down the strip. A sprint or a spin only half lands into it. Keep going into it: a diesel move counts twice.`
const FANS_OFF = (n: number): string => `The fans die down. Heat ${heatWord(n)}.`
/** (Chapter 8 round 2) Whether a round of Fenn's final is a heat into the fans (fansOn's rule, for any round). */
const fansRound = (f: { fight: { id: string }; phase: number }, round: number): boolean => f.fight.id === 'c8-twins' && f.phase === 2 && round % 3 === 2

/** What a move's after-effect does, said when it happens. `{me}` the one who moved, `{foe}` the other. */
const EFFECT_WORDS: Readonly<Record<string, string>> = {
  gritBack1: '{me} gets 1 Grit back.',
  foeGritUp2: 'Every move costs {foe} 2 Grit more for a while.',
  foeGuardDown: '{foe}\u2019s guard drops a step: hits land harder on {foe} for a while.',
  foeSnapDown: '{foe}\u2019s Snap goes down for a while.',
}

/** Riding an ask harder than its band is a different mistake from riding it too easy, and says so. */
const OFF_BAND: Readonly<Record<'under' | 'over', string>> = { under: ' Not hard enough.', over: ' Too hard: you blew up a bit.' }

const TYPE_WORD: Readonly<Record<string, string>> = { spin: 'Spin', climb: 'Climb', sprint: 'Sprint', diesel: 'Diesel' }

/** "The field mouse" in the middle of a line: "Swap to the field mouse". */
const midLine = (name: string): string => name.replace(/^The /, 'the ')

interface Riding {
  readonly move: LoinMove
  done: number
  samples: number[]
  /** Seconds of 3, 2, 1 left before a short ask starts. */
  countdown: number
}

/** The art for a fighter, by its bout id and name. */
/** Moves shown at once in the menu; it scrolls past that, so it never covers the status boxes. */
const ROWS = 4
/** A row of the move list, on the grid. */
const MENU_ROW = 16.5
/** The move list box's frame, drawn round it, on the grid. */
const MENU_FRAME = 3
/** Where the list's scroll arrows' column starts, on the grid (they're drawn from 451.5). */
const ARROW_X = 448
/**
 * How much higher Loin's bike stands in a race than a pet stands: his wheels clear of the menu's top edge (189), his
 * head clear of the round's banner above him (which ends at 95).
 */
const RACE_LIFT = 8

function artOf(p: BoutPet, side: 'a' | 'b', f: StoryFight, loin = 'loin'): string {
  if (f.phase === 2) return side === 'a' ? loin : manArt(f.fight.man?.name ?? '')
  if (side === 'a') return p.id
  return beastArt(p.name)
}

/** A beast's drawing by its name: the yard dogs share one, anyone without their own is the badger. */
function beastArt(name: string): string {
  const n = name.toLowerCase()
  if (PROPS.has(n)) return n
  if (n.startsWith('yard dog')) return 'yarddog'
  if (n.startsWith('kidlet')) return 'kidlet'
  if (n.startsWith('barn owl')) return 'owl'
  if (n.startsWith('hootlet') || n.startsWith('owlet')) return 'hootlet'
  if (n.startsWith('lamp moth')) return 'moth'
  if (n.startsWith('salt crab')) return 'crab'
  if (n.endsWith('lurcher')) return 'lurcher'
  if (n === 'squall') return 'squall'
  // (Chapter 9) the Baron's birds and the painter's gull
  if (n === 'pride') return 'peacock'
  if (n === 'vanity') return 'peacock.white'
  if (n.endsWith('gull')) return 'gull'
  return ['bracken', 'gristle', 'pip', 'mouse', 'bell', 'moss'].includes(n) ? n : 'badger'
}

/**
 * Where a fight is fought: Chapter 6's are up the Sawtooth (the switchbacks, and the ride down), its dogs in Agathe's
 * yard; Chapter 7's in Gloamwood, at night, under the oaks.
 */
type FightPlace = 'hills' | 'mountain' | 'yard' | 'wood' | 'heath' | 'pan' | 'city'
export function fightPlace(id: string, phase: 1 | 2): FightPlace {
  if (id.startsWith('c7-')) return 'wood'
  // Chapter 8's: the hold-up and Wren's bet out on the heath, the crab and the twins on the Pan's salt
  if (id === 'c8-heath' || id === 'c8-wren') return 'heath'
  if (id === 'c8-crab' || id === 'c8-twins') return 'pan'
  // Chapter 9's in Bridgewater, on the river with the bridges behind
  if (id.startsWith('c9-')) return 'city'
  if (id === 'c6-agathe') return phase === 1 ? 'yard' : 'mountain'
  if (id === 'c6-kidlet') return 'mountain'
  return 'hills'
}

/** The Sawtooth behind a fight: grey peaks with snow on them, and scree for the ground; the yard adds the fence and the house. */
function mountainBack(g: CanvasRenderingContext2D, place: 'mountain' | 'yard', night: boolean): void {
  const far = night ? '#2a3450' : '#8a94a8', snow = night ? '#8a94b0' : '#eef2f6', near = night ? '#3a3a48' : '#7a7470'
  // the far peaks: a saw's teeth, a few of them tall enough to hold snow
  const peak = (x: number) => { const u = x / S, k = (u % 46) / 46, tooth = k < 0.5 ? k * 2 : (1 - k) * 2; return S * (78 - tooth * (22 + ((Math.floor(u / 46) * 7) % 13))) }
  hills(g, far, W, H, peak)
  g.fillStyle = snow
  for (let x = 0; x < W; x++) { const y = Math.round(peak(x)); if (y < S * 62) g.fillRect(x, y, 1, Math.round(S * 62) - y) }
  // the near slope, scree with a dither of stones; the yard's is grass, as on the map (Chapter 6 round 2)
  const ground = place === 'yard' ? (night ? '#26382a' : '#5b8a3c') : near
  hills(g, ground, W, H, (x) => S * (96 + Math.sin(x / S / 30) * 4 - x / W * 10))
  g.fillStyle = place === 'yard' ? (night ? '#1e2e22' : '#4a7530') : (night ? '#2a2a34' : '#5a5450')
  for (let y = Math.round(S * 92); y < H; y += 5) for (let x = (y * 7) % 11; x < W; x += 13) g.fillRect(x, y, 2, 1)
  if (place !== 'yard') return
  // the yard's fence across the back, and the farmhouse with its windows in the middle distance, clear of the round's
  // banner on the left (round 2: it sat behind the banner)
  const post = night ? '#3a2e24' : '#6a4a2a'
  g.fillStyle = post
  for (let x = Math.round(S * 4); x < W; x += Math.round(S * 14)) g.fillRect(x, Math.round(S * 84), Math.round(S * 1.5), Math.round(S * 12))
  g.fillRect(0, Math.round(S * 87), W, Math.round(S * 1.2))
  g.fillRect(0, Math.round(S * 92), W, Math.round(S * 1.2))
  const X0 = 140
  const wall = night ? '#4a4038' : '#c8b494', roof = night ? '#2a2228' : '#6a3a30'
  g.fillStyle = wall
  g.fillRect(Math.round(S * X0), Math.round(S * 70), Math.round(S * 46), Math.round(S * 26))
  tri(g, [[S * (X0 - 4), S * 71], [S * (X0 + 23), S * 54], [S * (X0 + 50), S * 71]], roof)
  g.fillStyle = night ? '#e8c060' : '#4a6a8a'
  g.fillRect(Math.round(S * (X0 + 8)), Math.round(S * 78), Math.round(S * 8), Math.round(S * 7))
  g.fillRect(Math.round(S * (X0 + 30)), Math.round(S * 78), Math.round(S * 8), Math.round(S * 7))
  g.fillStyle = night ? '#2a2018' : '#5a3e28'
  g.fillRect(Math.round(S * (X0 + 19)), Math.round(S * 82), Math.round(S * 7), Math.round(S * 14))
}

/** Gloamwood behind a fight: trunks going back into the dark, moth lights between them, and leaf litter underfoot. */
function woodBack(g: CanvasRenderingContext2D, t: number): void {
  const layers = [{ c: '#141c2a', w: 7, gap: 23, top: 26 }, { c: '#1c2634', w: 11, gap: 37, top: 18 }, { c: '#26303a', w: 16, gap: 59, top: 10 }]
  layers.forEach((l, k) => {
    g.fillStyle = l.c
    // the trunks, down to the ground
    for (let x = (k * 17) % l.gap; x < W / S; x += l.gap) g.fillRect(Math.round(S * x), 0, Math.round(S * l.w), Math.round(S * 96))
    // the canopy over them, hanging down in lobes
    for (let x = 0; x < W; x++) g.fillRect(x, 0, 1, Math.round(S * (l.top + Math.sin(x / S / (9 + k * 4) + k) * 4 + Math.sin(x / S / 3.7 + k) * 1.5)))
  })
  // the ground: dark leaf litter with a dither of fallen leaves
  hills(g, '#1e2418', W, H, (x) => S * (92 + Math.sin(x / S / 34) * 3))
  g.fillStyle = '#2c3020'
  for (let y = Math.round(S * 94); y < H; y += 5) for (let x = (y * 7) % 11; x < W; x += 13) g.fillRect(x, y, 2, 1)
  // lamp moths drifting between the trunks, each a little lantern light
  // (Chapter 7 round 3) soft round glows, as the wood ride's are, at heights clear of the round's title strip
  const heights = [28, 36, 44, 72, 32, 76, 40]
  for (let i = 0; i < 7; i++) {
    const x = S * ((i * 67 + Math.sin(t * 0.6 + i) * 8) % (W / S)), y = S * ((heights[i] ?? 40) + Math.cos(t * 0.8 + i * 2) * 3)
    const glow = g.createRadialGradient(x, y, 0, x, y, S * 4.5)
    glow.addColorStop(0, 'rgba(244, 214, 130, 0.34)')
    glow.addColorStop(0.4, 'rgba(240, 200, 110, 0.12)')
    glow.addColorStop(1, 'rgba(240, 200, 110, 0)')
    g.fillStyle = glow
    g.beginPath(); g.arc(x, y, S * 4.5, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#f4dc90'
    g.beginPath(); g.arc(x, y, S * 0.8, 0, Math.PI * 2); g.fill()
  }
}

/** (Chapter 8) The heath behind a fight: low rolling bracken, purple heather in it, and the road across, under a wide sky. */
function heathBack(g: CanvasRenderingContext2D, night: boolean): void {
  hills(g, night ? '#2a2a3c' : '#8a8a6a', W, H, (x) => S * (74 + Math.sin(x / S / 60) * 5))
  hills(g, night ? '#2e3424' : '#7a7a3e', W, H, (x) => S * (84 + Math.sin(x / S / 33 + 1) * 4))
  g.fillStyle = night ? '#3a2e44' : '#8a5a8a'
  for (let y = Math.round(S * 84); y < Math.round(S * 92); y += 3) for (let x = (y * 5) % 9; x < W; x += 11) g.fillRect(x, y, 3, 1)
  hills(g, night ? '#26301e' : '#6a7a34', W, H, (x) => S * (92 + Math.sin(x / S / 40) * 2))
  g.fillStyle = night ? '#1e2618' : '#5a6a2a'
  for (let y = Math.round(S * 94); y < H; y += 5) for (let x = (y * 7) % 11; x < W; x += 13) g.fillRect(x, y, 2, 1)
  // (Chapter 8 round 1) the road across: a pale dirt track, rising a little to the right, worn into two ruts
  for (let x = 0; x < W; x += 2) {
    const top = Math.round(S * (99 - x / W * 3 + Math.sin(x / S / 30) * 0.8))
    g.fillStyle = night ? '#4a4434' : '#b8a678'
    g.fillRect(x, top, 2, Math.round(S * 5))
    g.fillStyle = night ? '#3a3628' : '#9a8a5e'
    g.fillRect(x, top + Math.round(S * 1.2), 2, 1)
    g.fillRect(x, top + Math.round(S * 3.6), 2, 1)
  }
}

/** (Chapter 9) Bridgewater behind a fight: the far bank's houses, the river, and a gold bridge across it. */
function cityBack(g: CanvasRenderingContext2D, night: boolean): void {
  const R = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(Math.round(S * x), Math.round(S * y), Math.max(1, Math.round(S * w)), Math.max(1, Math.round(S * h))) }
  const FRONTS = night ? ['#4a4652', '#5a3a3a', '#3e4250', '#544c40'] : ['#e4d8bc', '#b8604a', '#7e8494', '#d8c08a', '#a8786a']
  for (let i = 0; i < 22; i++) {
    const x = i * 15, h = 22 + ((i * 7) % 5) * 4, top = 80 - h
    R(x, top, 15, h, FRONTS[(i * 3) % FRONTS.length]!)
    R(x - 1, top - 2, 17, 2, night ? '#2a2228' : '#5a4a4a')
    for (let wy = top + 3; wy < 74; wy += 7) for (let wx = x + 3; wx < x + 12; wx += 5) R(wx, wy, 2, 3, night ? (((wx + wy) % 3) ? '#e8c060' : '#2a3044') : '#3a4a64')
  }
  // the river, and the bridge over it: deck, arch and gold rails
  R(0, 80, 320, 14, night ? '#1e2a34' : '#4a6a6a')
  for (let i = 0; i < 40; i++) R((i * 37) % 320, 82 + (i * 5) % 10, 6, 0.6, night ? '#3a4a5a' : '#8aa8a4')
  R(60, 76, 200, 3, night ? '#2a2a30' : '#4a4a54')
  R(60, 72, 200, 1, '#d8b84a'); R(60, 75, 200, 1, '#b8983a')
  for (let x = 62; x < 260; x += 8) R(x, 72, 1, 4, '#d8b84a')
  g.strokeStyle = '#b8983a'; g.lineWidth = Math.max(1, Math.round(S))
  g.beginPath(); g.ellipse(S * 160, S * 92, S * 80, S * 14, 0, Math.PI, Math.PI * 2); g.stroke()
  // the quay this side, cobbles
  R(0, 94, 320, 90, night ? '#3a3a40' : '#9a9282')
  for (let y = 96; y < 180; y += 4) for (let x = (y * 3) % 7; x < 320; x += 9) R(x, y, 3, 0.6, night ? '#2a2a30' : '#7a7466')
}

/** (Chapter 8) The Pan behind a fight: white salt flat to the hills, under the full moon, the lamps either end of the strip. */
function panBack(g: CanvasRenderingContext2D, t: number, fans = false, reduced = false): void {
  // the moon, and the far hills black against the sky (round 1: up over the gap between the two sides, never a halo
  // behind the man's head)
  const MX = 168, MY = 18
  g.fillStyle = 'rgba(240, 240, 220, 0.12)'
  g.beginPath(); g.arc(S * MX, S * MY, S * 14, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#f0eedc'
  g.beginPath(); g.arc(S * MX, S * MY, S * 8, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#d8d6c4'
  g.beginPath(); g.arc(S * (MX - 3), S * (MY - 2), S * 2, 0, Math.PI * 2); g.fill()
  hills(g, '#141a2a', W, H, (x) => S * (78 + Math.sin(x / S / 25) * 3 + Math.sin(x / S / 9) * 1.2))
  // the salt, flat, cracked into plates, brighter toward the moon
  hills(g, '#b8b8b4', W, H, () => S * 84)
  g.fillStyle = '#c8c8c2'
  g.fillRect(0, Math.round(S * 90), W, H - Math.round(S * 90))
  g.fillStyle = '#a4a4a0'
  for (let y = Math.round(S * 86); y < H; y += Math.round(S * 4)) for (let x = (y * 13) % 37; x < W; x += Math.round(S * 26)) g.fillRect(x, y, Math.round(S * 9), 1)
  // (Chapter 8 round 2) Fenn's final, in a heat into the fans: Ivo's two fans up on the horizon, big round sails of
  // slats turning, and the wind's streaks blowing across the salt; (round 3) left of the moon, between the riders over
  // the dark hills, where nobody stands (at 206 and 232 they were behind Fenn and his bike)
  if (fans) {
    // (round 10) and a little further left, both clear of the 3, 2, 1 card in the middle (from 134 across)
    for (const fx of [100, 124]) {
      // (round 6) stood lower on the horizon, their rims clear of the heat label's box (y 83 to 98)
      const cx = S * fx, cy = S * 74, R = S * 6.8
      g.fillStyle = '#3a2a1a'
      g.fillRect(Math.round(cx - S * 4), Math.round(S * 79), Math.round(S * 1.4), Math.round(S * 6))
      g.fillRect(Math.round(cx + S * 2.6), Math.round(S * 79), Math.round(S * 1.4), Math.round(S * 6))
      g.fillRect(Math.round(cx - S * 5), Math.round(S * 83.4), Math.round(S * 10), Math.round(S * 1.2))
      g.strokeStyle = '#6a4a2a'
      g.lineWidth = Math.max(1, Math.round(S * 1))
      g.beginPath(); g.ellipse(cx, cy, R * 0.85, R, 0, 0, Math.PI * 2); g.stroke()
      const spin = reduced ? 0 : t * 4 + fx
      g.fillStyle = '#c8a874'
      for (let k = 0; k < 6; k++) {
        const ang = spin + (k * Math.PI) / 3
        g.beginPath()
        g.moveTo(cx, cy)
        g.lineTo(cx + Math.cos(ang - 0.22) * R * 0.85, cy + Math.sin(ang - 0.22) * R)
        g.lineTo(cx + Math.cos(ang + 0.22) * R * 0.85, cy + Math.sin(ang + 0.22) * R)
        g.closePath(); g.fill()
      }
      g.fillStyle = '#2a2a34'
      g.beginPath(); g.arc(cx, cy, S * 1.2, 0, Math.PI * 2); g.fill()
    }
    // the wind: pale streaks over the salt, blowing down the strip from the fans
    g.fillStyle = 'rgba(240, 244, 250, 0.55)'
    for (let i = 0; i < 9; i++) {
      const y = Math.round(S * (88 + ((i * 37) % 60)))
      const len = S * (14 + (i * 7) % 12)
      const x = ((reduced ? i * 61 : i * 61 + t * 120 * (1 + (i % 3) * 0.3)) * S) % (W + len) - len
      g.fillRect(Math.round(W - x), y, Math.round(len), Math.max(1, Math.round(S * 0.6)))
    }
  }
  // the lamps on their poles at the strip's two ends, flickering (the right one at the very edge, clear of the dogs)
  for (const lx of [40, 312]) {
    g.fillStyle = '#2a2a34'
    g.fillRect(Math.round(S * lx), Math.round(S * 60), Math.round(S * 1.4), Math.round(S * 26))
    const a = 0.25 + Math.sin(t * 9 + lx) * 0.04
    const glow = g.createRadialGradient(S * lx, S * 60, 0, S * lx, S * 60, S * 12)
    glow.addColorStop(0, `rgba(250, 220, 140, ${a})`)
    glow.addColorStop(1, 'rgba(250, 220, 140, 0)')
    g.fillStyle = glow
    g.beginPath(); g.arc(S * lx, S * 60, S * 12, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#f4dc8a'
    g.fillRect(Math.round(S * (lx - 1)), Math.round(S * 58), Math.round(S * 3.4), Math.round(S * 3))
  }
}

/** (Chapter 7 round 4) The left edge of the near trunk the owls' branch grows out of (woodBack's front layer: units 211 + 59). */
const OWL_TRUNK_X = Math.round(S * 211)

/**
 * (Chapter 7 round 4) The branch Sable's owls sit on: out of a trunk's left edge at `trunkX`, its top at `y`, thick
 * where it leaves the trunk (with a collar of bark) and tapering to a point at `toX`, a knot and a twig on it (the owls
 * and their talons go on it with `owlOnBranch`).
 */
function owlBranch(g: CanvasRenderingContext2D, trunkX: number, y: number, toX: number): void {
  const len = trunkX - toX
  for (let x = toX; x < trunkX; x++) {
    const k = (x - toX) / len
    // its thickness: 1 px at the tip to 5 at the trunk, its underside sagging a little toward the tip
    const th = Math.max(1, Math.round(1 + k * 4))
    const sag = Math.round((1 - k) * 1.5)
    g.fillStyle = '#2a2018'
    g.fillRect(x, y + sag, 1, th)
    // the light along its top
    g.fillStyle = '#3e3022'
    g.fillRect(x, y + sag, 1, 1)
  }
  // the collar where it leaves the trunk, flaring into the bark
  g.fillStyle = '#2a2018'
  g.fillRect(trunkX - 3, y - 1, 3, 7)
  g.fillRect(trunkX - 5, y, 2, 6)
  // a knot, and a twig off its top near the tip
  g.fillStyle = '#1c150e'
  g.fillRect(Math.round(toX + len * 0.62), y + 2, 2, 1)
  g.fillStyle = '#2a2018'
  const tw = Math.round(toX + len * 0.2)
  g.fillRect(tw, y, 1, 1); g.fillRect(tw - 1, y - 1, 1, 1); g.fillRect(tw - 2, y - 2, 1, 1); g.fillRect(tw - 3, y - 3, 1, 1)
  g.fillRect(tw - 1, y - 3, 1, 1)
}

/** (Chapter 7 round 5) How many blank rows a picture has under its lowest ink, cached per picture. */
const blankUnder = new WeakMap<HTMLCanvasElement, number>()
function blankBottom(c: HTMLCanvasElement): number {
  const had = blankUnder.get(c)
  if (had !== undefined) return had
  let n = 0
  const d = c.getContext('2d')?.getImageData(0, 0, c.width, c.height).data
  if (d) {
    for (let y = c.height - 1; y >= 0; y--) {
      let ink = false
      for (let x = 0; x < c.width && !ink; x++) ink = (d[(y * c.width + x) * 4 + 3] ?? 0) > 0
      if (ink) break
      n++
    }
  }
  blankUnder.set(c, n)
  return n
}

/**
 * (Chapter 7 round 5) An owl sat on the branch `owlBranch` drew (same `trunkX`, `y`, `toX`), its middle at `px`: its
 * lowest ink on the bark's top where it sags there (not its picture's blank bottom rows), and its talons over the bark
 * in front of it, either side of its middle.
 */
function owlOnBranch(g: CanvasRenderingContext2D, ow: HTMLCanvasElement, trunkX: number, y: number, toX: number, px: number): void {
  const sag = Math.round((1 - (px - toX) / (trunkX - toX)) * 1.5)
  const top = y + sag
  g.drawImage(ow, Math.round(px - ow.width / 2), top + 1 + blankBottom(ow) - ow.height)
  g.fillStyle = '#8a7a5a'
  g.fillRect(Math.round(px) - 3, top, 2, 1); g.fillRect(Math.round(px) + 1, top, 2, 1)
}

/** The riders Loin races who are women, for the fight's lines (Chapter 7 round 1: her owls are "with her"). */
const SHE = new Set(['Sable', 'Mother Agathe', 'Wren'])

/** The most a fight's line holds in its box's two lines, about (longer goes as two lines, sentence by sentence). */
const LINE_MAX = 104

export class FightScreen {
  private f: StoryFight
  private readonly lines: Line[] = []
  /** Legs shown while the telling catches up with the round, by side and pet id. */
  private shownLegs = new Map<string, number>()
  /** Who's on the field and who's spent while the telling catches up, so a pet coming in shows with its line. */
  private shownActive = new Map<'a' | 'b', string>()
  private shownSpent = new Set<string>()
  /** Grit shown while the telling catches up, by side. */
  private shownGrit = new Map<'a' | 'b', number>()
  private shown = 0
  /** The screen's own clock, when the move menu last opened and when Z was last pressed: a Z that ends the telling, or a mash, never picks a move. */
  private t = 0
  private menuAt = -1
  private lastAct = -9
  /** The move under the cursor when the menu last closed, so a pet swapped in keeps it by name (or starts at the top). */
  private picked: string | null = null
  private choice = 0
  private top = 0
  private riding: Riding | null = null
  private over: 'won' | 'lost' | 'ended' | null = null
  private hit: { side: 'a' | 'b'; for: number } | null = null
  /** (Chapter 7 round 2) Sable on her bike, drawn apart so her lantern's light can go on her side alone. */
  private sableCanvas: HTMLCanvasElement | null = null
  /** The round being told, so the header never runs ahead of the telling. */
  private telling = 1
  /** How the last ask was ridden off its band. */
  private offBand: 'under' | 'over' | null = null
  /** (Chapter 8 round 10) the Loin move just ridden, so a told move names it, not another on the same engine move */
  private ridden: LoinMove | null = null
  /** Asks ridden, and how many of them under the band (every one: the Fair's last km ridden too easy). */
  private asks = 0
  private easyAsks = 0
  /** (Chapter 8 round 6) Whether any ask ridden on the bike was a spin move (going round), for the loss line after. */
  /** (Chapter 8 round 7) a spin strike only: a spin guard (Hedge Line) isn't going round anybody. */
  private spun = false
  /** (Chapter 8 round 7) Spin strikes ridden, and how many of them over their band, for "then you blew up doing it". */
  private spins = 0
  private spinsOver = 0
  /** (Chapter 8 round 8) Asks ridden that weren't guards (strikes, spin or sprint, and the rest), so a guard first never spoils `spun.over`. */
  private strikes = 0
  /** (Chapter 8 round 4) Hits the man landed on Loin through a guard of his (half blocked), so the line after can say. */
  private guardedHits = 0
  /** Set once the last line of a finished fight has been read. */
  done = false

  private constructor(f: StoryFight, private readonly game: Game) {
    this.f = f
    const foe = activePet(f.bout.b)
    if (f.phase === 1) this.say(`${foe.name} wants a fight. ${activePet(f.bout.a).name} goes in.`)
    else if (f.fight.id === 'c8-twins') this.say('Fenn Dacre, on the chalk. Heat after heat, the lamp dropping for each, and every third heat, from heat two, Ivo puts his fans on.')
    else if (f.fight.id === 'c2-hester') this.say('Six heats to the bridge. She takes the early ones. Short and hard every heat, the way you carry beans, and her legs go first.')
    else this.say(f.fight.man?.legs === null ? `${foe.name}. You can\u2019t drop him. See how close you get.` : `Loin against ${f.fight.man?.called ?? foe.name}, on the bike.`)
    // (Chapter 7 round 1) with her, or him: whoever Loin rides against
    const them = f.phase === 2 && f.fight.man ? (SHE.has(f.fight.man.name) ? 'her' : 'him') : 'them'
    if (f.joined.length) this.say(`${f.joined.map((p) => p.name).join(' and ')} ${f.joined.length > 1 ? 'are' : 'is'} with ${them}, and will strike every third round.`)
  }

  static open(id: string, phase: 1 | 2, flags: ReadonlySet<string>, chapter: number, game: Game): FightScreen | SetupProblem {
    const f = setUpFight(id, phase, flags, chapter)
    return typeof f === 'string' ? f : new FightScreen(f, game)
  }

  /** The script that follows a fight: a boss's pet phase leads into its race (`<id>.p1`), the rest to `<id>.after`. */
  static afterScript(id: string, phase: 1 | 2): string {
    return phase === 1 && fightById(id)?.kind === 'boss' ? `${id}.p1` : `${id}.after`
  }

  /** The flags the fight leaves and the script after it; `win` forces the outcome (the dev panel's skip). */
  result(win?: boolean): { set: string[]; unset: string[]; after: string } {
    const unwinnable = this.f.phase === 2 && this.f.fight.man?.legs === null
    const over = win === undefined ? this.over ?? 'lost' : win ? (unwinnable ? 'ended' : 'won') : 'lost'
    let f = win && unwinnable ? { ...this.f, dealt: Math.max(this.f.dealt, CLOSE_AT) } : this.f
    // a forced win of the pet phase puts every beast down, so none joins the race after it
    if (win && this.f.phase === 1) f = { ...f, bout: { ...f.bout, b: { ...f.bout.b, pets: f.bout.b.pets.map((p) => ({ ...p, legs: 0 })) } } }
    const flags = fightFlags(f, over)
    // a man who can't be dropped, every ask ridden under its band: `<id>.easy` (never on the dev panel's skip)
    const easy = unwinnable && win === undefined && this.asks > 0 && this.easyAsks === this.asks
    const id = `${f.fight.id}.easy`
    // (Chapter 7 round 1) any ride against a man lost with most of its asks under their band: `<id>.under`, so the line
    // after can say he was too easy rather than too hard (never on the dev panel's skip)
    const under = this.f.phase === 2 && !!this.f.fight.man && over === 'lost' && win === undefined && this.asks > 0 && this.easyAsks * 2 > this.asks
    const uid = `${f.fight.id}.under`
    // (Chapter 8 round 4) lost on the bike having taken a hit of his on a guard: `<id>.guarded` (never on a skip)
    const guarded = this.f.phase === 2 && !!this.f.fight.man && over === 'lost' && win === undefined && this.guardedHits > 0
    const gid = `${f.fight.id}.guarded`
    // (Chapter 8 round 6) lost on the bike having gone round (a spin move ridden): `<id>.spun` (never on a skip)
    const spun = this.f.phase === 2 && !!this.f.fight.man && over === 'lost' && win === undefined && this.spun
    const sid = `${f.fight.id}.spun`
    // (Chapter 8 round 7) gone round every round (every ask a spin strike) and over its band every time: `<id>.spun.over`
    // (round 8) every strike ridden, that is: a guard first (Hedge Line) is no sprint
    const spunOver = spun && wentRoundOver({ spins: this.spins, strikes: this.strikes, spinsOver: this.spinsOver })
    const oid = `${f.fight.id}.spun.over`
    return {
      set: [...flags.set, ...joinsOn(f, over), ...(unwinnable && easy ? [id] : []), ...(under ? [uid] : []), ...(guarded ? [gid] : []), ...(spun ? [sid] : []), ...(spunOver ? [oid] : [])],
      unset: [...flags.unset, ...(unwinnable && !easy ? [id] : []), ...(under ? [] : [uid]), ...(guarded ? [] : [gid]), ...(spun ? [] : [sid]), ...(spunOver ? [] : [oid])],
      after: FightScreen.afterScript(f.fight.id, f.phase),
    }
  }

  /** A line too long for the box's two lines goes as two, split between sentences. */
  private say(s: string, legs?: readonly [string, number], more?: Pick<Line, 'active' | 'spent' | 'grit' | 'round'>): void {
    const extra = { ...(legs ? { legs } : {}), ...more }
    if (!legs && s.length > LINE_MAX) {
      // what the line changes on the field comes with its first part
      const parts = s.match(/[^.?!]+[.?!]+[\u2019\u201d]?\s*/g) ?? [s]
      let cur = ''
      let first = true
      const push = (t: string) => { this.lines.push(first ? { s: t, ...extra } : { s: t, ...(more?.round ? { round: more.round } : {}) }); first = false }
      for (const p of parts) {
        if (cur && (cur + p).trim().length > LINE_MAX) { push(cur.trim()); cur = '' }
        cur += p
      }
      if (cur.trim()) push(cur.trim())
      return
    }
    this.lines.push({ s, ...extra })
  }

  private nameOf(side: 'a' | 'b', id: string): string {
    return this.f.bout[side].pets.find((p) => p.id === id)?.name ?? id
  }

  private moveName(side: 'a' | 'b', moveId: string): string {
    if (side === 'a' && this.f.phase === 2) return loinMoveFor(this.f.moves, moveId, this.ridden)?.name ?? moveById(moveId)?.name ?? moveId
    return moveById(moveId)?.name ?? moveId
  }

  private tell(log: readonly BoutEvent[], before: StoryFight, ending = false): void {
    // the bars follow the telling: each hit takes its Legs off when its line comes up, not before
    const legs = new Map<string, number>()
    for (const side of ['a', 'b'] as const) for (const p of before.bout[side].pets) legs.set(`${side}:${p.id}`, p.legs)
    for (const [k, v] of legs) if (!this.shownLegs.has(k)) this.shownLegs.set(k, v)
    for (const side of ['a', 'b'] as const) {
      if (!this.shownActive.has(side)) this.shownActive.set(side, activePet(before.bout[side]).id)
      for (const p of before.bout[side].pets) if (p.legs <= 0) this.shownSpent.add(`${side}:${p.id}`)
      if (!this.shownGrit.has(side)) this.shownGrit.set(side, before.bout[side].grit)
    }
    // Grit follows the telling too: a move's cost goes when it's told, the round's 2 back at its end
    const grit = new Map<'a' | 'b', number>([['a', before.bout.a.grit], ['b', before.bout.b.grit]])
    const spend = (side: 'a' | 'b', d: number): readonly ['a' | 'b', number] => {
      const v = Math.max(0, (grit.get(side) ?? 0) + d)
      grit.set(side, v)
      return [side, v]
    }
    const told = guardFirst(log)
    // a move that goes through a guard says so, so the guard isn't seen to fail
    const through = throughGuard(told)
    const take = (side: 'a' | 'b', id: string, d: number): readonly [string, number] => {
      const k = `${side}:${id}`
      const v = Math.max(0, (legs.get(k) ?? 0) - d)
      legs.set(k, v)
      return [k, v]
    }
    let last: { side: 'a' | 'b'; pet: string; move: string } | null = null
    for (const [i, e] of told.entries()) {
      if (e.k === 'move') {
        last = { side: e.side, pet: e.pet, move: e.move }
        // a move that doesn't hit says what it did
        const m = moveById(e.move)
        // (Chapter 8 round 1) a sprint or a spin into the fans only half lands: that's the wind, not the riding
        const windy = fansOn(before) && !!m && m.power > 0 && (m.type === 'sprint' || m.type === 'spin')
        const ragged = windy ? ' Into the fans: it only half lands.' : e.clean < 0.95 ? (e.side === 'a' && this.offBand ? OFF_BAND[this.offBand] : ' Ridden ragged.') : ''
        const loin = e.side === 'a' && this.f.phase === 2 ? loinMoveFor(this.f.moves, e.move, this.ridden) : undefined
        const did = m && m.kind !== 'strike' ? ` ${(loin && LOIN_DOES[loin.id]) ?? m.does}` : ''
        const cost = m ? costOf(before.bout[e.side], m) : 0
        this.say(`${this.nameOf(e.side, e.pet)}: ${this.moveName(e.side, e.move)}.${ragged}${did}`, undefined, cost ? { grit: spend(e.side, -cost) } : undefined)
      }
      else if (e.k === 'rest') this.say(`${this.nameOf(e.side, e.pet)} ${e.why === 'grit' ? 'has no Grit left, and rests.' : 'rests.'}`)
      else if (e.k === 'hit') {
        const foe = e.side === 'a' ? 'b' : 'a'
        const who = this.nameOf(foe, e.target)
        const by = last?.side === e.side ? this.nameOf(e.side, last.pet) : 'It'
        // the number says how hard; the match-up is said on its own, so the words never argue with the number
        const type = TYPE_WORD[moveById(last?.move ?? '')?.type ?? ''] ?? ''
        const endless = this.f.phase === 2 && this.f.fight.man?.legs === null
        // in a race that can't be won, a match-up only ever gets you closer: never a weakness to beat him with
        const match = !type || e.damage === 0 ? '' : e.eff > 1 && endless ? ` ${type} gets you closer.` : e.eff > 1 ? ` ${type} is what ${midLine(who)} can\u2019t stand.` : e.eff < 0.5 ? ` ${type} glances off ${midLine(who)}.` : e.eff < 1 ? ` ${type} only half works on ${midLine(who)}.` : ''
        if (through.has(i) && last) this.say(`${this.moveName(e.side, last.move)} goes straight through the guard.`)
        const how = e.damage === 0 ? `It doesn\u2019t land on ${midLine(who)}.` : `${by} hits ${midLine(who)} for ${e.damage}.${match}`
        this.say(e.blocked && e.damage > 0 ? `${how} Half of it blocked.` : how, take(foe, e.target, e.damage))
        this.hit = { side: foe, for: 0.4 }
      } else if (e.k === 'reflect') this.say(`${e.damage} of it comes back.`, take(e.side === 'a' ? 'b' : 'a', e.target, e.damage))
      else if (e.k === 'heal') this.say(`Legs back: ${e.amount}.`)
      else if (e.k === 'effect') {
        const words = EFFECT_WORDS[e.effect]
        const foe = e.side === 'a' ? 'b' : 'a'
        const me = activePet(before.bout[e.side]), them = activePet(before.bout[foe])
        // nothing "for a while" about a pet already beaten
        const down = (side: 'a' | 'b', id: string) => (legs.get(`${side}:${id}`) ?? 1) <= 0
        const beaten = (words?.includes('{me}') && down(e.side, me.id)) || (words?.includes('{foe}') && down(foe, them.id))
        const back = e.effect === 'gritBack1' ? { grit: spend(e.side, 1) } : undefined
        if (words && !beaten) this.say(words.split('{me}').join(me.name).split('{foe}').join(them.name), undefined, back)
        else if (back) this.say('', undefined, back)
      }
      // (Chapter 8 round 1) Loin keeping going into the fans: the wind takes the man's legs too
      else if (e.k === 'extra' && e.side === 'a' && e.name === INTO_THE_WIND) this.say(`Into the wind, and ${midLine(this.nameOf('b', e.target))} sits up: ${e.damage} more.`, take('b', e.target, e.damage))
      else if (e.k === 'extra') this.say(`${e.name} goes for you: ${e.damage}.`, take(e.side === 'a' ? 'b' : 'a', e.target, e.damage))
      // Loin spent is said once, by the fight's end
      // Loin spent, or the last one standing on a side that's lost, is said once, by the fight's end
      else if (e.k === 'bonk') {
        const spent = `${e.side}:${e.pet}`
        if (!(this.f.phase === 2 && e.side === 'a') && !(ending && this.f.bout[e.side].pets.every((p) => p.legs <= 0))) this.say(`${this.nameOf(e.side, e.pet)} is spent.`, undefined, { spent })
        else this.say('', undefined, { spent })
      }
      else if (e.k === 'in') this.say(`${this.nameOf(e.side, e.pet)} comes in.`, undefined, { active: [e.side, e.pet] })
    }
    // whatever the telling didn't account for (heals, team moves) lands with its last line
    const end = this.f.bout
    for (const side of ['a', 'b'] as const) for (const p of end[side].pets) {
      const k = `${side}:${p.id}`
      if (legs.get(k) !== p.legs) this.say('', [k, p.legs])
    }
    for (const side of ['a', 'b'] as const) if (grit.get(side) !== end[side].grit) this.say('', undefined, { grit: [side, end[side].grit] })
  }

  private play(moveId: string | null, clean = 1, deflected = 0): void {
    const before = this.f
    const out = playStoryRound(this.f, moveId ? { moveId, clean } : null, deflected)
    this.f = out.fight
    if (this.f.phase === 2) this.guardedHits += guardedHits(out.log)
    this.telling = before.bout.round
    this.tell(out.log, before, !!out.over)
    this.offBand = null
    // (Chapter 8 round 1) the fans: said as heat two comes round, and as it's over
    // (round 2) counted up, and the header showing the heat the line is about
    if (!out.over && fansOn(this.f)) this.say(FANS_ON(this.f.bout.round), undefined, { round: this.f.bout.round })
    else if (!out.over && fansOn(before)) this.say(FANS_OFF(this.f.bout.round), undefined, { round: this.f.bout.round })
    if (out.over) {
      this.over = out.over
      const foe = activePet(this.f.bout.b).name
      // (Chapter 6 round 2) both down in the one round: the story's rule gives it to the rider, and says so
      const both = this.f.bout.a.pets.every((p) => p.legs <= 0)
      if (out.over === 'won' && both) this.say(this.f.phase === 1 ? `${foe} and your last pet go down together. ${foe} gives up first.` : `${foe} is done. So are you, but ${foe} went first.`)
      else if (out.over === 'won') this.say(this.f.phase === 1 ? `${foe} gives up.` : `${foe} is done.`)
      else if (out.over === 'lost') this.say(this.f.phase === 1 ? 'Your pets are spent.' : 'Loin can\u2019t go on.')
      else this.say(this.f.dealt >= CLOSE_AT ? 'The line. You were right there.' : 'The line. Not close enough.')
    }
  }

  private options(): Option[] {
    const side = this.f.bout.a
    if (this.f.phase === 1) {
      const pet = activePet(side)
      const out: Option[] = pet.moves.map((id) => {
        const m = moveById(id)
        const cost = m ? costOf(side, m) : null
        const ok = canUse(side, id)
        return { label: m?.name ?? id, tag: TYPE_WORD[m?.type ?? ''], detail: `${TYPE_WORD[m?.type ?? ''] ?? 'A'} move. ${m?.does ?? ''}`, cost, ok, why: ok ? undefined : `Needs ${cost ?? 0} Grit. ${pet.name} has ${side.grit}; Grit comes back 2 a round.`, act: () => this.play(id) }
      })
      side.pets.forEach((p, i) => {
        if (i !== side.active && p.legs > 0) out.push({ label: `Swap to ${midLine(p.name)}`, tag: TYPE_WORD[p.type], detail: `${TYPE_WORD[p.type] ?? p.type}, level ${p.level}. Swapping costs the round.`, cost: null, ok: true, act: () => { this.f = { ...this.f, bout: swapIn(this.f.bout, 'a', i) }; this.say(`${p.name} goes in.`); this.play(null) } })
      })
      return out
    }
    return this.f.moves.map((m) => {
      const mv = moveById(m.moveId)
      const cost = mv ? costOf(side, mv) : null
      const ok = canUse(side, m.moveId)
      return {
        label: m.name,
        tag: TYPE_WORD[mv?.type ?? ''],
        // the type first, as a pet's moves have it, so the fight's talk of what works on whom can be acted on
        detail: `${TYPE_WORD[mv?.type ?? ''] ? `${TYPE_WORD[mv?.type ?? '']} move. ` : ''}${m.ask}. ${LOIN_DOES[m.id] ?? mv?.does ?? ''}`,
        cost,
        ok,
        why: ok ? undefined : `Needs ${cost ?? 0} Grit. You have ${side.grit}; Grit comes back 2 a round.`,
        act: () => { this.riding = { move: m, done: 0, samples: [], countdown: m.seconds < COUNTDOWN_UNDER ? COUNTDOWN : 0 } },
      }
    })
  }

  update(dt: number, input: Input): void {
    this.t += dt
    // how long since the Z before this one, as the overworld's choices count it
    const sinceLast = input.act ? this.t - this.lastAct : Infinity
    if (input.act) this.lastAct = this.t
    if (this.hit) { this.hit.for -= dt; if (this.hit.for <= 0) this.hit = null }
    let line = this.lines[0]
    // a line with no words only moves the bars
    while (line && !line.s) { this.showLine(line); this.lines.shift(); line = this.lines[0] }
    if (line !== undefined) {
      if (this.shown === 0) this.showLine(line)
      this.shown += dt * 60
      if (input.act) {
        if (this.shown < line.s.length) this.shown = line.s.length
        else { this.lines.shift(); this.shown = 0 }
      }
      this.menuAt = -1
      return
    }
    this.shownLegs.clear()
    this.shownActive.clear()
    this.shownSpent.clear()
    this.shownGrit.clear()
    if (this.over) { this.done = true; return }
    if (this.riding) { this.menuAt = -1; return this.ride(dt, input) }
    const opts = this.options()
    if (this.menuAt < 0) {
      // the menu opens: the cursor stays on the move it was on, by name, when it can be used now (after a costly move,
      // the nearest one that can; a pet swapped in may not have it: then the top)
      this.menuAt = this.t
      this.choice = menuCursor(opts, this.picked)
      this.top = 0
    }
    if (input.up) this.choice = (this.choice + opts.length - 1) % opts.length
    if (input.down) this.choice = (this.choice + 1) % opts.length
    this.choice = Math.min(this.choice, opts.length - 1)
    if (this.choice < this.top) this.top = this.choice
    if (this.choice > this.top + ROWS - 1) this.top = this.choice - ROWS + 1
    const o = opts[this.choice]
    this.picked = o?.label ?? null
    // a Z still held from the telling, or keys mashed through it, never picks a move: on the bike a wrong pick is real riding
    const ready = this.t - this.menuAt >= CHOICE_GUARD && sinceLast >= CHOICE_GUARD
    if (ready && input.act && o?.ok) { this.menuAt = -1; o.act() }
  }

  /** What a line changes on the field as it comes up: the bars, who's in, who's spent, the Grit. */
  private showLine(line: Line): void {
    if (line.legs) this.shownLegs.set(line.legs[0], line.legs[1])
    if (line.active) this.shownActive.set(line.active[0], line.active[1])
    if (line.spent) this.shownSpent.add(line.spent)
    if (line.grit) this.shownGrit.set(line.grit[0], line.grit[1])
  }

  /** The fighter shown for a side: the one the telling has on the field, else the bout's. */
  private onField(side: 'a' | 'b'): BoutPet {
    const id = this.shownActive.get(side)
    return (id && this.f.bout[side].pets.find((p) => p.id === id)) || activePet(this.f.bout[side])
  }

  /** Whether a fighter is drawn standing: until the telling says it's spent. */
  private standing(side: 'a' | 'b', p: BoutPet): boolean {
    return this.lines.length ? !this.shownSpent.has(`${side}:${p.id}`) : p.legs > 0
  }

  /** The ask, ridden: auto-ride rides it in the band; otherwise the power slider (↑ ↓) is what you rode. */
  private ride(dt: number, input: Input): void {
    const r = this.riding!
    const g = this.game
    if (input.up) g.power = Math.min(3, g.power + 0.05)
    if (input.down) g.power = Math.max(0.2, g.power - 0.05)
    if (r.countdown > 0) { r.countdown = Math.max(0, r.countdown - dt); return }
    const before = r.done
    r.done = Math.min(r.move.seconds, r.done + dt * g.speed)
    const band = r.move.hi === null ? r.move.lo + 0.2 : (r.move.lo + r.move.hi) / 2
    for (let i = Math.floor(before); i < Math.floor(r.done); i++) r.samples.push(g.auto ? band : g.power)
    if (r.done < r.move.seconds) return
    const avg = r.samples.length ? r.samples.reduce((a, b) => a + b, 0) / r.samples.length : band
    this.riding = null
    this.offBand = avg < r.move.lo ? 'under' : r.move.hi !== null && avg > r.move.hi ? 'over' : null
    this.asks++
    if (this.offBand === 'under') this.easyAsks++
    const mv = moveById(r.move.moveId)
    if (mv?.kind !== 'guard') this.strikes++
    if (mv?.type === 'spin' && mv.kind === 'strike') {
      this.spun = true
      this.spins++
      if (this.offBand === 'over') this.spinsOver++
    }
    // the ask was ridden: it counts toward the minutes on the end card
    g.addRidden(r.move.seconds)
    this.ridden = r.move
    this.play(r.move.moveId, cleanAt(r.move, avg), g.auto ? 0.5 : 0)
  }

  /* ---------------- drawing ---------------- */

  drawWorld(g: CanvasRenderingContext2D): void {
    const t = this.game.clock
    // the light where it's fought: Act I's midsummer night is dark, Chapter 5's market day isn't
    const night = this.f.fight.chapter === 4 || timeOfDay(this.game.flags) === 'night'
    sky(g, night ? '#0c1428' : '#8ac8e8', night ? '#1e2a48' : '#d8ecf4', 150, W, H)
    const place = fightPlace(this.f.fight.id, this.f.phase)
    if (place === 'hills') for (let layer = 0; layer < 2; layer++) hills(g, layer ? '#5b8a3c' : '#7aa860', W, H, (x) => S * (70 + layer * 16 + Math.sin(x / S / (40 + layer * 20) + layer) * 8))
    else if (place === 'wood') woodBack(g, t)
    else if (place === 'heath') heathBack(g, night)
    else if (place === 'pan') panBack(g, t, fansRound(this.f, this.shownRound()), REDUCED_MOTION)
    else if (place === 'city') cityBack(g, night)
    else mountainBack(g, place, night)
    // the two patches of ground they stand on
    // in a race Loin's patch sits higher, so the move menu's box (taller than the telling's) never cuts into his wheels
    const race = this.f.phase === 2
    const ay = race ? RACE_LIFT : 0
    const patch = place === 'hills' ? '#4a7530' : place === 'yard' ? '#4a7530' : place === 'wood' ? '#2a3020' : place === 'heath' ? (night ? '#2a3420' : '#5a6a2a') : place === 'pan' ? '#a8a8a2' : place === 'city' ? (night ? '#4a4a50' : '#8a8478') : '#6a6460'
    oval(g, 348, 122, 60, 13.5, patch)
    oval(g, 132, 189 - ay, 72, 15, patch)
    const a = this.onField('a'), b = this.onField('b')
    // (Chapter 7 round 1) Sable stands back in the trees behind her owls with her lantern lit, the dark lifting round
    // her, and the owl still to come waits on a low branch behind the one fighting
    if (this.f.fight.id === 'c7-sable' && this.f.phase === 1) {
      const lx = 440, ly = 106
      for (const [rad, al] of [[46, 0.1], [30, 0.12], [16, 0.16]] as const) {
        g.fillStyle = `rgba(255,214,140,${al})`
        g.beginPath(); g.ellipse(lx - 6, ly - 30, rad, rad * 0.9, 0, 0, Math.PI * 2); g.fill()
      }
      // (Chapter 7 round 4) breathing on frame 1, not the blink frame: her eyes are all there is of her face, so they shut only
      // for a moment every few seconds
      const sab = this.game.figure('sable', 'left', t % 4 < 0.2 ? 5 : Math.floor(t * 3) % 2, 2)
      g.drawImage(sab, Math.round(lx - sab.width / 2), Math.round(ly - sab.height))
      const waiting = this.f.bout.b.pets.find((p) => p !== b && p.legs > 0)
      if (waiting) {
        // (Chapter 7 round 4) out of the trunk to its right, thick there and thin at its end
        owlBranch(g, OWL_TRUNK_X, 66, 266)
        owlOnBranch(g, this.game.figure('owl', 'down', Math.floor(t * 3) % 2 ? 0 : 1, 1.5), OWL_TRUNK_X, 66, 266, 292)
      }
    }
    // people breathe on frame 5; for the animals that's a blink, so they bob on frame 1 instead
    const beat = Math.floor(t * 3) % 2
    const shake = (side: 'a' | 'b') => (this.hit?.side === side ? Math.round(Math.sin(t * 80) * 4) : 0)
    // the fighters stand twice the size they walk at, drawn on a grid of their own (3 pixels to the unit), feet at (x, y)
    const draw = (who: string, dir: Dir, x: number, y: number, side: 'a' | 'b', alive: boolean) => {
      // (Chapter 7) a moth is only a moth with its wings open: it faces the field, whichever side it's on
      const s = this.game.figure(who, who === 'moth' ? 'down' : dir, beat ? 0 : who in ANIMALS ? 1 : 5, FIGHTER)
      g.globalAlpha = alive ? (this.hit?.side === side && Math.floor(t * 20) % 2 ? 0.4 : 1) : 0.3
      g.drawImage(s, Math.round(x - s.width / 2) + shake(side), Math.round(y - s.height))
      g.globalAlpha = 1
    }
    // in a race the riders are on their bikes, side on, pedalling; the pets fight on foot
    const rider = (who: string, dir: 'left' | 'right', x: number, y: number, side: 'a' | 'b', alive: boolean) => {
      g.globalAlpha = alive ? (this.hit?.side === side && Math.floor(t * 20) % 2 ? 0.4 : 1) : 0.3
      this.game.racer(g, who, x + shake(side), y, dir, t * 5 + (side === 'b' ? 1.7 : 0))
      g.globalAlpha = 1
    }
    if (race) {
      // (Chapter 7 round 2) Sable rides with her lantern lit on her bars: a warm pool on the ground under her, and its
      // light along her side (her hood and coat caught warm on the lantern's side, the rest left to the dark)
      if (this.f.fight.id === 'c7-sable') {
        const alive = this.standing('b', b)
        for (const [rx, al] of [[54, 0.1], [36, 0.12], [20, 0.14]] as const) {
          g.fillStyle = `rgba(255,206,130,${alive ? al : al / 3})`
          g.beginPath(); g.ellipse(318, 124, rx, rx * 0.22, 0, 0, Math.PI * 2); g.fill()
        }
        const c = (this.sableCanvas ??= document.createElement('canvas'))
        if (c.width !== W) { c.width = W; c.height = H }
        const cg = c.getContext('2d')!
        cg.clearRect(0, 0, W, H)
        cg.globalAlpha = alive ? (this.hit?.side === 'b' && Math.floor(t * 20) % 2 ? 0.4 : 1) : 0.3
        this.game.racer(cg, artOf(b, 'b', this.f), 348 + shake('b'), 125, 'left', t * 5 + 1.7)
        cg.globalAlpha = 1
        cg.globalCompositeOperation = 'source-atop'
        const lx = 314, ly = 92
        const grd = cg.createRadialGradient(lx, ly, 2, lx, ly, 46)
        grd.addColorStop(0, 'rgba(255,200,110,.36)')
        grd.addColorStop(0.45, 'rgba(255,180,90,.14)')
        grd.addColorStop(1, 'rgba(255,180,90,0)')
        cg.fillStyle = grd
        cg.fillRect(0, 0, W, H)
        cg.globalCompositeOperation = 'source-over'
        g.drawImage(c, 0, 0)
        // the lantern itself, hung off the front of her bars on its bail, swinging a little with the road
        const sw = Math.round(Math.sin(t * 3) * 1.5)
        g.fillStyle = 'rgba(255,214,140,.25)'
        g.beginPath(); g.ellipse(lx + sw, ly + 6, 10, 10, 0, 0, Math.PI * 2); g.fill()
        g.fillStyle = '#111d36'
        g.fillRect(lx - 4 + sw, ly, 9, 12)
        g.fillStyle = '#3a3028'
        g.fillRect(lx - 3 + sw, ly + 1, 7, 10)
        g.fillStyle = alive ? '#f4c25a' : '#8a7040'
        g.fillRect(lx - 2 + sw, ly + 3, 5, 6)
        g.fillStyle = alive ? '#ffe6a0' : '#a08a5a'
        g.fillRect(lx - 1 + sw, ly + 3, 3, 2)
        g.fillStyle = '#3a3028'
        g.fillRect(lx - 1 + sw, ly - 3, 3, 1); g.fillRect(lx - 1, ly - 4, 1, 1); g.fillRect(lx + 1 + sw, ly - 3, 1, 3); g.fillRect(lx - 1 + sw, ly - 3, 1, 3)
      } else rider(artOf(b, 'b', this.f), 'left', 348, 125, 'b', this.standing('b', b))
      rider(artOf(a, 'a', this.f, this.game.lookOf('loin')), 'right', 132, 192 - ay, 'a', this.standing('a', a))
    } else {
      draw(artOf(b, 'b', this.f), 'left', 348, 125, 'b', this.standing('b', b))
      draw(artOf(a, 'a', this.f, this.game.lookOf('loin')), 'right', 132, 192, 'a', this.standing('a', a))
    }
    // beasts that joined the man phase, watching from the side, beside the man, clear of both status boxes
    // (Chapter 7 round 3) Sable's owls that flew on ahead of her sit on a low branch up the road, ahead of her
    if (this.f.fight.id === 'c7-sable' && this.f.joined.length) {
      // (Chapter 7 round 4) a real branch: out of the trunk behind her, tapering toward Loin
      owlBranch(g, OWL_TRUNK_X, 70, 240)
      this.f.joined.forEach((_, i) => {
        owlOnBranch(g, this.game.figure('owl', 'down', (beat + i) % 2, 1.5), OWL_TRUNK_X, 70, 240, 256 + i * 26)
      })
    } else this.f.joined.forEach((p, i) => {
      const s = this.game.figure(beastArt(p.name), 'left', beat)
      g.drawImage(s, 390 + i * 27, 80)
    })
  }

  /** (Chapter 6 round 5) Where the move list's rows were last drawn, on the grid, by the move's place in the list. */
  private rowsAt: { i: number; x: number; y: number; w: number; h: number }[] = []

  /** Whether the move menu is up and can be picked from. */
  private get menuOpen(): boolean {
    return !this.lines.length && !this.riding && !this.over && !this.done && this.menuAt >= 0
  }

  /**
   * The move drawn at a point on the grid, if the menu's up; 'up' or 'down' on the list's scroll arrows; 'off' anywhere
   * else while the menu's up (Chapter 6 round 6: a near miss never takes the picked move); null with no menu.
   */
  optionAt(x: number, y: number): OptionHit {
    if (!this.menuOpen) return null
    const r = this.rowsAt.find((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)
    if (!r) return 'off'
    // the arrows' own column, beside the first and last rows of a list that scrolls: (round 7) theirs even once the
    // list can't go further that way, so tapping an arrow until the list stops never picks or takes the end row
    if (x >= ARROW_X) {
      const n = this.options().length, rows = Math.min(ROWS, n)
      if (n > rows && r.i === this.top) return 'up'
      if (n > rows && r.i === this.top + rows - 1) return 'down'
    }
    return r.i
  }

  /**
   * (Chapter 6 round 6) The list scrolled a row up or down (the mouse wheel, a click on an arrow), the picked move kept
   * in view: it moves with the list only when it would go out of it. Says whether anything moved.
   */
  scrollMenu(by: -1 | 1): boolean {
    if (!this.menuOpen) return false
    const opts = this.options(), rows = Math.min(ROWS, opts.length)
    const top = Math.max(0, Math.min(opts.length - rows, this.top + by))
    if (top === this.top) return false
    this.top = top
    this.choice = Math.max(top, Math.min(top + rows - 1, this.choice))
    this.picked = opts[this.choice]?.label ?? null
    return true
  }

  /**
   * (Chapter 6 round 6) Whether a point on the grid is over the move list's box, while the menu's up: (round 7) its
   * 3-unit frame too, as drawn, so the wheel there scrolls the list rather than the page.
   */
  overMenu(x: number, y: number): boolean {
    if (!this.menuOpen) return false
    const rows = Math.min(ROWS, this.options().length)
    return x >= 270 - MENU_FRAME && x < 462 + MENU_FRAME && y >= 255 - rows * MENU_ROW - MENU_FRAME && y < 258 + MENU_FRAME
  }

  /**
   * A tap or click on a move: one that isn't picked is picked (its help comes up, nothing is ridden), the picked one is
   * taken as Z takes it, with Z's guards. Null when the menu isn't up.
   */
  tapOption(i: number): 'pick' | 'take' | null {
    if (!this.menuOpen) return null
    const n = this.options().length
    if (i < 0 || i >= n) return null
    if (i === this.choice) return 'take'
    this.choice = i
    if (this.choice < this.top) this.top = this.choice
    if (this.choice > this.top + ROWS - 1) this.top = this.choice - ROWS + 1
    this.picked = this.options()[i]?.label ?? null
    return 'pick'
  }

  /** The boxes, on the game's grid (the page has it scaled to the screen). */
  /** The round the header (and the backdrop's fans) are on: the line's own if it says, else the one being told, else the next. */
  private shownRound(): number {
    const own = this.lines[0]?.round
    if (own) return own
    return this.lines.length || this.over ? this.telling : this.f.bout.round
  }

  drawUi(g: CanvasRenderingContext2D): void {
    const a = this.onField('a'), b = this.onField('b')
    this.status(g, b, 'b', 18, 15, this.shownGrit.get('b') ?? this.f.bout.b.grit, this.f.phase === 2 && this.f.fight.man?.legs === null)
    this.status(g, a, 'a', 282, 140, this.shownGrit.get('a') ?? this.f.bout.a.grit, false)
    g.textBaseline = 'top'
    g.font = '600 11.25px "Saira Condensed", system-ui, sans-serif'
    g.fillStyle = PAPER
    // under the foe's box and its tell, on the left: the top right corner is where the app's device chip sits over the canvas
    const round = this.shownRound()
    const name = this.f.phase === 1 && this.f.fight.beastsName ? this.f.fight.beastsName : this.f.fight.name
    // (Chapter 8 round 2) Fenn's final counts heats, and says which go into the fans, menu and all
    const pan = this.f.fight.id === 'c8-twins' && this.f.phase === 2
    const head = pan ? `${name.toUpperCase()}  \u00b7  HEAT ${round}${fansRound(this.f, round) ? '  \u00b7  INTO THE FANS' : ''}` : `${name.toUpperCase()}  \u00b7  ROUND ${round}`
    const hw = Math.ceil(g.measureText(head).width) + 12
    g.fillStyle = 'rgba(17,29,54,.6)'
    g.fillRect(18, 83, hw, 15)
    g.fillStyle = PAPER
    g.fillText(head, 24, 84.5)
    const line = this.lines[0]
    if (line !== undefined) {
      this.game.frame(g, 18, 198, 444, 57)
      this.game.write(g, line.s.slice(0, Math.floor(this.shown)), 30, 207, 420)
      return
    }
    this.rowsAt = []
    if (this.riding) return this.drawRiding(g)
    if (this.over) return
    const opts = this.options()
    this.game.frame(g, 18, 189, 444, 69)
    const sel = opts[this.choice]
    const used = sel ? this.game.write(g, sel.why ? `${sel.detail} ${sel.why}` : sel.detail, 30, 196.5, 225, 11.25, '#3a3f4a') : 0
    // what the other side looks ready to do next: its pattern is fixed, so it can be learned
    const next = foeAction(this.f.bout, 'b')
    const foe = activePet(this.f.bout.b)
    if (next) {
      const nm = this.moveName('b', next.moveId)
      const ty = TYPE_WORD[moveById(next.moveId)?.type ?? '']
      const tell = `${foe.name} looks ready to: ${nm}${ty ? ` (${ty.toLowerCase()})` : ''}`
      g.font = '10.5px "Atkinson Hyperlegible", system-ui, sans-serif'
      const tw = Math.ceil(g.measureText(tell).width) + 12
      g.fillStyle = 'rgba(17,29,54,.78)'
      // (round 5) as much air above it, under the foe's box, as below it, over the round's banner
      g.fillRect(18, 63, tw, 16)
      g.fillStyle = PAPER
      g.fillText(tell, 24, 65.5)
    }
    const rows = Math.min(ROWS, opts.length)
    const ROW = MENU_ROW
    this.game.frame(g, 270, 255 - rows * ROW, 192, rows * ROW + 3)
    const y0 = 256.5 - rows * ROW
    // the scroll arrows sit in a column of their own inside the box, beside the first and last rows, clear of its edge
    if (this.top > 0) tri(g, [[451.5, y0 + 9], [455.25, y0 + 4.5], [459, y0 + 9]], '#9a9a9a')
    if (this.top + rows < opts.length) { const yb = y0 + (rows - 1) * ROW; tri(g, [[451.5, yb + 6], [455.25, yb + 10.5], [459, yb + 6]], '#9a9a9a') }
    // (round 4) one type size for the whole list: the size the longest name needs to keep its tag, so no one name
    // ("Smooth operator") comes out smaller than the rest
    let px = 12.75
    const crowds = (o: Option, size: number): boolean => {
      if (!o.tag) return false
      g.font = '600 9.75px "Saira Condensed", system-ui, sans-serif'
      const tagW = g.measureText(o.tag.toUpperCase()).width
      g.font = `${size}px "Atkinson Hyperlegible", system-ui, sans-serif`
      return 286.5 + g.measureText(o.label).width + 6 >= (o.cost !== null ? 447 - 39 : 447) - tagW
    }
    while (px > 10.5 && opts.some((o) => crowds(o, px))) px -= 0.75
    opts.slice(this.top, this.top + rows).forEach((o, k) => {
      const i = k + this.top
      const y = y0 + k * ROW
      // (round 6) the first and last rows reach the box's edges, so a tap on its frame is on a row, never off the list
      const top = k === 0 ? 255 - rows * ROW : y, bottom = k === rows - 1 ? 258 : y + ROW
      this.rowsAt.push({ i, x: 270, y: top, w: 192, h: bottom - top })
      if (i === this.choice) tri(g, [[276, y + 3.75], [281.25, y + 7.5], [276, y + 11.25]], NIGHT)
      g.fillStyle = o.ok ? NIGHT : '#9a9a9a'
      // its type, small, between the name and the cost, so the hint's talk of types can be followed down the list; a long
      // name ("Smooth operator") narrows a little to make room for it rather than lose it (Chapter 6 round 3)
      const tx = o.cost !== null ? 447 - 39 : 447
      g.font = '600 9.75px "Saira Condensed", system-ui, sans-serif'
      const tagW = o.tag ? g.measureText(o.tag.toUpperCase()).width : 0
      g.font = `${px}px "Atkinson Hyperlegible", system-ui, sans-serif`
      const lw = g.measureText(o.label).width
      g.fillText(o.label, 286.5, y + 1.5 + (12.75 - px) / 2)
      g.font = '12.75px "Atkinson Hyperlegible", system-ui, sans-serif'
      if (o.cost !== null) { g.textAlign = 'right'; g.fillText(o.cost ? `${o.cost} Grit` : 'free', 447, y + 1.5); g.textAlign = 'left' }
      if (o.tag && 286.5 + lw + 6 < tx - tagW) {
        g.font = '600 9.75px "Saira Condensed", system-ui, sans-serif'
        g.textAlign = 'right'
        g.fillStyle = o.ok ? '#5a6070' : '#b0b0b0'
        g.fillText(o.tag.toUpperCase(), tx, y + 3)
        g.textAlign = 'left'
      }
    })
    // the footer only where the move's words leave room for it
    if (used <= 2) {
      if (this.f.phase === 2) this.game.write(g, this.game.auto ? 'Auto-ride rides each ask in its band.' : 'You ride each ask: \u2191 \u2193 set your power.', 30, 240, 225, 9.75, '#6a6f7a')
      // a move that can be played plays at once; a greyed one says what it needs, a swap what it costs, in their own words
      else if (sel && sel.ok && sel.cost !== null) this.game.write(g, `${activePet(this.f.bout.a).name} moves at once, no riding.`, 30, 240, 225, 9.75, '#6a6f7a')
    }
  }

  private status(g: CanvasRenderingContext2D, p: BoutPet, side: 'a' | 'b', x: number, y: number, grit: number, endless: boolean): void {
    this.game.frame(g, x, y, 180, 42)
    const t = this.game.clock
    // the face drawn at the size it's shown: 36 grid pixels, 72 of the screen's
    const face = p.id === 'loin' || p.id.startsWith('man-')
      ? withGrid(FACE_GRID, () => portrait(p.id === 'loin' ? this.game.lookOf('loin') : manArt(p.name), 0, t, true))
      : PROPS.has(p.name.toLowerCase()) ? propPortrait(p.name.toLowerCase(), 36 * UI)
      : withGrid(FACE_GRID, () => animalPortrait(p.id.startsWith('beast-') ? beastArt(p.name) : p.id, 0, t))
    this.game.portraitOn(g, face, x + 3, y + 3)
    g.font = '700 13.5px "Saira Condensed", system-ui, sans-serif'
    g.fillStyle = NIGHT
    g.textBaseline = 'top'
    // the name and level inside the box's right edge: "The" goes first ("Field mouse"), then the type shrinks
    const lv = p.id === 'loin' || p.id.startsWith('man-') ? '' : `Lv ${p.level}`
    // (Chapter 6 round 3) every fighter but Loin wears its own type, small at the box's right, so a move's tag can be
    // weighed against it mid-fight (the tell names the move's type, which isn't always its own)
    const tag = p.id === 'loin' ? '' : (TYPE_WORD[p.type] ?? '').toUpperCase()
    g.font = '700 8px "Atkinson Hyperlegible", system-ui, sans-serif'
    const tagW = tag ? g.measureText(tag).width + 6 : 0
    if (tag) { g.fillStyle = '#5a6070'; g.textAlign = 'right'; g.fillText(tag, x + 176, y + 6.5); g.textAlign = 'left' }
    g.font = '700 13.5px "Saira Condensed", system-ui, sans-serif'
    g.fillStyle = NIGHT
    const room = 180 - 45 - 6 - tagW
    const fits = (n: string) => g.measureText(lv ? `${n}  ${lv}` : n).width <= room
    let name = p.name
    if (!fits(name) && /^The /.test(name)) name = name.slice(4, 5).toUpperCase() + name.slice(5)
    for (let px = 13.5; !fits(name) && px > 9; px -= 0.75) g.font = `700 ${px - 0.75}px "Saira Condensed", system-ui, sans-serif`
    g.fillText(lv ? `${name}  ${lv}` : name, x + 45, y + 3)
    const bw = 128
    g.fillStyle = '#d8d0c0'
    g.fillRect(x + 45, y + 21, bw, 6)
    if (endless) {
      const share = Math.min(1, this.f.dealt / CLOSE_AT)
      g.fillStyle = '#c9a86a'
      g.fillRect(x + 45, y + 21, Math.round(bw * share), 6)
      g.font = '9px "Atkinson Hyperlegible", system-ui, sans-serif'
      g.fillStyle = '#3a3f4a'
      g.fillText('How close you are', x + 45, y + 30)
      return
    }
    const legs = this.shownLegs.get(`${side}:${p.id}`) ?? p.legs
    const share = legs / p.stats.legs
    g.fillStyle = share > 0.5 ? '#5b8a3c' : share > 0.2 ? '#e8c95a' : '#be222a'
    g.fillRect(x + 45, y + 21, Math.round(bw * share), 6)
    g.font = '9px "Atkinson Hyperlegible", system-ui, sans-serif'
    g.fillStyle = '#3a3f4a'
    g.fillText(`Legs ${Math.round(legs)}/${Math.round(p.stats.legs)}  \u00b7  Grit ${grit}`, x + 45, y + 30)
  }

  /**
   * (Chapter 6 round 1) what the small type in the picture says, for the room under it on a phone held upright, where
   * the boxes' 9 px lines come out at 5 px: both sides' Legs and Grit, the move under the cursor and what the foe looks
   * ready to do, or the effort being ridden. Words only; the bars and the menu stay in the picture.
   */
  phoneNote(): readonly string[] {
    const a = this.onField('a'), b = this.onField('b')
    const legsOf = (p: BoutPet, side: 'a' | 'b') => Math.round(this.shownLegs.get(`${side}:${p.id}`) ?? p.legs)
    const endless = this.f.phase === 2 && this.f.fight.man?.legs === null
    const typed = (p: BoutPet) => (p.id === 'loin' ? p.name : `${p.name} (${(TYPE_WORD[p.type] ?? p.type).toLowerCase()})`)
    const foeLine = endless ? `${typed(b)}: how close you are, ${Math.round(Math.min(1, this.f.dealt / CLOSE_AT) * 100)} %`
      : `${typed(b)}: Legs ${legsOf(b, 'b')}/${Math.round(b.stats.legs)} · Grit ${this.shownGrit.get('b') ?? this.f.bout.b.grit}`
    const out = [foeLine, `${typed(a)}: Legs ${legsOf(a, 'a')}/${Math.round(a.stats.legs)} · Grit ${this.shownGrit.get('a') ?? this.f.bout.a.grit}`]
    // (Chapter 6 round 5) the round's telling too, the line up in the picture, in the phone's own type
    const line = this.lines[0]
    if (line?.s) out.push(line.s)
    if (this.lines.length || this.over) return out
    const r = this.riding
    if (r) {
      const left = Math.max(0, r.move.seconds - r.done)
      const now = r.samples.at(-1) ?? (this.game.auto ? r.move.lo : this.game.power)
      out.push(`${r.move.name}: ${r.move.ask}. ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')} to go, ${Math.round(now * 100)} % FTP now.`)
      return out
    }
    const opts = this.options()
    // (Chapter 6 round 3) the moves listed under the copy, as the canvas list has them but readable on a phone: '> ' for
    // the one picked, '- ' for the rest, each with its type and what it costs, so they can be compared without scrolling
    // (round 4) '>' or '-', then ' ' for a move that can be played now or '~' for one it can't (greyed, as the canvas
    // greys it); a swap worded as its help and the canvas word it ("Swap to the field mouse", round 5), and "free" written as the canvas writes it
    opts.forEach((o, i) => out.push(`${i === this.choice ? '>' : '-'}${o.ok ? ' ' : '~'}${[o.label, o.tag?.toLowerCase(), o.cost === null ? null : o.cost ? `${o.cost} Grit` : 'free'].filter(Boolean).join(' \u00b7 ')}`))
    const sel = opts[this.choice]
    if (sel) out.push(`${sel.label}: ${sel.why ? `${sel.detail} ${sel.why}` : sel.detail}`)
    const next = foeAction(this.f.bout, 'b')
    // (Chapter 8 round 2) a heat into the fans said where the choice is made, phone too
    if (fansRound(this.f, this.f.bout.round)) out.push(`Heat ${this.f.bout.round}, into Ivo\u2019s fans: a sprint or a spin only half lands, a diesel move counts twice.`)
    if (next) { const ty = TYPE_WORD[moveById(next.moveId)?.type ?? '']; out.push(`${activePet(this.f.bout.b).name} looks ready to: ${this.moveName('b', next.moveId)}${ty ? ` (${ty.toLowerCase()})` : ''}`) }
    return out
  }

  private drawRiding(g: CanvasRenderingContext2D): void {
    const r = this.riding!
    this.game.frame(g, 18, 189, 444, 69)
    g.font = '700 16.5px "Saira Condensed", system-ui, sans-serif'
    g.fillStyle = NIGHT
    g.textBaseline = 'top'
    g.fillText(r.move.name, 30, 193.5)
    // (Chapter 8 round 10) the ask after the name as it measures, or under it when a long name leaves no room
    const nameEnd = 30 + g.measureText(r.move.name).width
    g.font = font(12)
    const askW = g.measureText(r.move.ask).width
    const askX = Math.max(150, Math.ceil(nameEnd + 10))
    if (askX + askW <= 410) this.game.write(g, r.move.ask, askX, 196.5, 410 - askX, 12, '#3a3f4a')
    else this.game.write(g, r.move.ask, 30, 208.5, 380, 11.25, '#3a3f4a')
    const left = r.move.seconds - r.done
    g.font = '700 16.5px "Saira Condensed", system-ui, sans-serif'
    g.textAlign = 'right'
    g.fillText(`${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`, 450, 193.5)
    g.textAlign = 'left'
    const gx = 30, gy = 222, gw = 285
    const at = (v: number) => Math.round(gx + (Math.min(2, v) / 2) * gw)
    g.fillStyle = '#d8d0c0'
    g.fillRect(gx, gy, gw, 12)
    g.fillStyle = '#5b8a3c'
    g.fillRect(at(r.move.lo), gy, (r.move.hi === null ? gx + gw : at(r.move.hi)) - at(r.move.lo), 12)
    const now = r.samples.at(-1) ?? (this.game.auto ? r.move.lo : this.game.power)
    g.fillStyle = NIGHT
    g.fillRect(at(now) - 1, gy - 2, 3, 16)
    this.game.write(g, `${Math.round(now * 100)} % FTP${this.game.auto ? ' \u00b7 auto-ride' : ''}`, gx + gw + 10.5, gy - 0.75, 135, 11.25, '#3a3f4a')
    g.fillStyle = '#e8c95a'
    g.fillRect(18, 255, Math.round(444 * (r.done / r.move.seconds)), 3)
    if (r.countdown > 0) this.game.drawCountdown(g, r.countdown)
  }
}
