// pokeHog's game loop on the page: the world from @core/campaign, drawn with the approved cast on a 480 x 270 grid
// (art/grid.ts), the dialogue and portraits placed on the same grid with twice its pixels for words and faces (the
// hybrid Ray picked, option B). The page owns the canvas and keys;
// this owns everything that happens in the world.

import {
  FILM_RUNS_ON, withPlace, actOneSummary, advance, apart, breakAhead, clearOf, crowds, touches, gristleFaced, lineAhead, sayerSoon, namedFirst, makeWay, pickSeat, settleWay, settleFacing, eyesOn, SETTLE_BACKS, SETTLE_LONG_WAIT, type Seat, Nudges, STEP_SIDE, resumeWith, backTile, covers, LOW_DECOR, fadedAfter, isCheckpoint, opensScene, startsDark, ahead, aheadFlag, answer, call, isTimesFlag, timesFlags, isDragFlag, dragFlags, dragNow, furyOf, autoRide, DRAG_SPRINT, overFlag, rodeOver, rodeUnder, underFlag, wentOver, surgedEarly, keptUp, pedalled, crawled, NO_POWER, companionNow, COUNTDOWN_UNDER, free, holds, isWalking, MAPS, next, npcsShown, objective, pick, warpAhead,
  position, riseWords, speedFor, wheelDrift, passTarget, stepPass, passPlace, HILL_TOP_M, RIDE_X, RIDES, riddenSeconds, rideShare, routeTo, sitRoute, SCRIPTS, standing, start, TILE, tileAt, timeOfDay, tryStep, linesBetween, mapSize, withRidden,
  withRoadOut, pipOffLoin, type Beat, type CastSpot, type Companion, type Decor, type Dir, type GameMap, type Npc, type Place, type RideLine, type Run,
  type SaveGame, type Spot, type StoryRide, type Walker,
} from '@core/campaign'
import { animal, animalPortrait, ANIMALS, bike as drawBike, C, portrait, sprite, trike as drawTrike, withGrid, type CastDef, type SpriteDir } from '../world-art/cast'
import { grid, H, S, UI, W } from '../world-art/grid'
import { hills, oval, sky, tri } from './art/paint'
import { prop, PROPS } from './art/props'
import { ACT_ORDER, BAR as FILM_BAR, breakGoesOn, cueOf, lineGoesOn, NightFilm, palPastHandoff, palSettles, pastHandoff, readSeconds, SUB_SIZE, SUB_STEP, SUB_W } from './art/night-film'
import { drawStill } from './art/stills'
import { drawMap, mapPainter, tileOnly } from '../world-art/tiles'
import { objectiveInCanvas, rideCopy, type RideCopyLine } from './phone-room'
import { FightScreen } from './fight'
import { ART_K, PICTURE_H, RIDER_ART_X, RideView } from './ride-view'
import { faceLook } from './face-look'
import { chip, cockpit, eyebrow, glass, gradeTok, gradeWords, roadAhead, tok, type PowerPod, type Progress, type Readout } from './ride-hud'
import { PX_PER_M } from '@core/pixel-road'

export { H, UI, W }

/** A tile, in pixels on the game's grid. */
const TP = TILE * S
/**
 * Gristle walking with Loin: closer than this many tiles (Loin turned back to him) he stands off, this many pixels a
 * tile closer, sideways beside him and down below him.
 */
const WITH_GAP = 1.6
const WITH_OFF_X = 15
const WITH_OFF_Y = 10
/** Gristle stood a corner above Loin: this far out to the side and back up, clear of Loin's head. */
const DIAG_OFF_X = 9
const DIAG_OFF_Y = 5
/** The closeup's portrait: four and a half grid pixels to a portrait unit, 180 across. */
const CLOSE_GRID = 2.25
/** The boxes' words, in grid pixels (drawn at the screen's, twice that), and the gap between lines. */
const TEXT = 14.25
const LEADING = 5.25
/** The objective line's widest, in grid pixels: it wraps rather than run under the app's devices chip, top right. */
const HINT_MAX_W = 290

/** A canvas font: Atkinson for words, Saira (`display`) for names, numbers and headings. */
/**
 * A chain from a hand to a collar (Brannock's to Gristle's), sagging between them: light links with dark gaps, a pixel
 * of Night under each, so it reads over a dark pig or a dark coat.
 */
function chain(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, sag: number): void {
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0)))
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const x = Math.round(x0 + (x1 - x0) * t), y = Math.round(y0 + (y1 - y0) * t + Math.sin(Math.PI * t) * sag)
    g.fillStyle = '#111d36'
    g.fillRect(x, y + 1, 1, 1)
    g.fillStyle = i % 3 === 2 ? '#3a3d44' : i % 3 === 1 ? '#c0c6d0' : '#8a909c'
    g.fillRect(x, y, 1, 1)
  }
}

/** (Chapter 8 round 4) A rope, hanging slack between two hands: two pixels of hemp with a dark underside. */
function rope(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, sag: number): void {
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0)))
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const x = Math.round(x0 + (x1 - x0) * t), y = Math.round(y0 + (y1 - y0) * t + Math.sin(Math.PI * t) * sag)
    g.fillStyle = '#3a2a18'
    g.fillRect(x, y + 1, 1, 1)
    g.fillStyle = i % 4 < 2 ? '#c8a874' : '#a88a58'
    g.fillRect(x, y, 1, 1)
  }
}

/** (Chapter 8 round 7) Props that clear their tile back to bare ground, and which ground: drawn under them with the map. */
const GROUND_UNDER: Readonly<Record<string, string>> = { 'trestle.bare': 'salt', 'trestle.bare.l': 'salt', 'trestle.bare.r': 'salt' }

export function font(size: number, weight = 400, display = false, italic = false): string {
  return `${italic ? 'italic ' : ''}${weight === 400 ? '' : `${weight} `}${size}px ${display ? '"Saira Condensed"' : '"Atkinson Hyperlegible"'}, system-ui, sans-serif`
}

export interface Input {
  dir: Dir | null
  /** The direction key was pressed this frame (a tap turns on the spot). */
  fresh: boolean
  act: boolean
  up: boolean
  down: boolean
  /** X, Escape or Backspace: says no to a choice whose last option is a no. */
  cancel?: boolean
}

interface Actor {
  npc: Npc
  w: Walker
  idleFor: number
  /** Looking different for the rest of the scene (the collector with his hat off). */
  as?: string
  /** Steps left of a walk the scene didn't wait for (the family out of the door at once), and what to do at the end. */
  route?: Dir[]
  off?: boolean
  toward?: string
  /** (Chapter 8 round 3) the way they end a walk facing, when they came to nobody (Isolde to the twins on the Pan). */
  facing?: Dir
  /** Seconds left of coming into sight (out of a door mid-scene). */
  appear?: number
  /** The way they were facing (or going) before the step they're on, on a walk the scene didn't wait for. */
  was?: Dir
}

interface RideState {
  /** Seconds ridden over the Fury line. */
  fury: number
  ride: StoryRide
  /** Ride seconds done. */
  done: number
  samples: number[]
  /** (Chapter 8 round 3) Where each drag's chalk line was left on the road (the camera at its go), by drag. */
  chalkCam?: number[]
  /** (Chapter 8 round 5) ...and how far ahead of his front wheel it was on the go, grid px, by drag. */
  chalkGap?: number[]
  /** (Chapter 8 round 5) The camera where it was a frame ago, and how fast it goes by the ride's clock (px a second). */
  camWas?: { cam: number; done: number }
  camRate?: number
  line: RideLine | null
  lineFor: number
  /** Lines due while another was still up, shown one after another. */
  queue: RideLine[]
  /** The road it's ridden on, as the Pixel Road draws it. */
  view: RideView
  /** Real seconds since it started (the brief shows for the first few). */
  shownFor: number
  /** The wheel riders' pass: 0 on Loin's wheel to 1 up the road, and where it's headed (ride-road.ts passTarget). */
  pass: number
  passTo: 0 | 1
}

/** A choice takes an answer only this long after it opens and after the Z before, so a mashed key never picks. */
export const CHOICE_GUARD = 0.4
/** Where Loin rides on the ride screen, from the left. */
const LOIN_RIDER_X = RIDE_X.loin
/** The wheel riders: on Loin's wheel, and up the road when he rides too easy (Barnaby; Hester further back). */
const { wheel: WHEEL_X, up: UP_X, alsoWheel: ALSO_WHEEL_X, alsoUp: ALSO_UP_X } = RIDE_X
/** How much further up the road than RIDE_X.up Barnaby is at the top of the hill, grid px. */
const HILL_UP_MORE = 60
/** On the haul, the share of the ride from which Barnaby waits on Loin's wheel for the bridge (it comes into view at 0.82). */
const BRIDGE_WAIT = 0.8
/** The road out reaches the bridge, with Coyle on it, this many seconds from home (its line from Loin is at 0.04 of the hour). */
const BRIDGE_AT = 144
/** (Chapter 8 round 1) Squall at Gristle's side: how far behind his rump side on, and off his flank face on, grid px. */
const SQUALL_BACK = 11
const SQUALL_SIDE = 9
/** (Chapter 8 round 9) And this much further back, stopped facing right, where his back legs sit further back, grid px. */
const SQUALL_BACK_RIGHT = 7
/** (Chapter 8 round 2) How much further off him she keeps while they walk, grid px. */
const SQUALL_GAP = 5
/** (Chapter 8 round 1) In the line: how far past Loin's sprite a rider a wheel ahead comes back to when he rides too hard (his front wheel at her back one), and the line's spacing, grid px. */
const HALF_WHEEL = 40
const LINE_GAP = 72
/** (Chapter 8 round 2) How long the line takes to drop back behind Loin for his pull, and to come by again, as a share of the ride. */
const PULL_EASE = 0.015
/** (Chapter 8 round 2) How far Loin's pull has the line dropped back behind him (0 on the wheel, 1 at the front), eased in and out. */
function linePull(ride: StoryRide, at: number): number {
  let k = 0
  for (const [from, to] of ride.pulls ?? []) {
    const v = Math.min((at - from) / PULL_EASE, (to - at) / PULL_EASE, 1)
    if (v > k) k = v
  }
  return k <= 0 ? 0 : k * k * (3 - 2 * k)
}
/** (Chapter 8 round 2) The ghost riding now: the last of `ghosts` whose share has come, else the ride's own. */
const ghostAt = (ride: StoryRide, at: number): string => [...(ride.ghosts ?? [])].reverse().find(([from]) => at >= from)?.[1] ?? ride.ghost ?? ''
/** (Chapter 8 round 1) The Pan's lamps along the strip, grid px apart. */
const LAMP_GAP = 210
/** (Chapter 8 round 4) A drag's chalk is on the road from this share of the ride before its go (it comes in from the right edge only when the road brings it there). */
const DRAG_CALL = 0.05
/**
 * (Chapter 8 round 5) ...a fixed mark on the road, so far ahead of Loin's front wheel on "Go." that the starter's lamp,
 * dropping over DRAG_DROP_S of the ride, is down while the line is still this far in front of him (grid px): the road
 * comes at him at a few hundred px a second, so the gap on the go is this and the road the drop takes.
 */
const DRAG_GO_GAP = 48
const DRAG_DROP_S = 0.15
/** (Chapter 8 round 4) The Pan's moon keeps the top right corner: the lines in the sky stop this far from the right edge. */
const PAN_MOON_ROOM = 62

/** Low enough that nobody steps aside for them: graves, and anyone lying down. */
const isLow = (who: string): boolean => who.startsWith('grave') || who.endsWith('.asleep') || who.endsWith('.lying') || who.endsWith('.sat') || who === 'bracken.lying'
/** Dressing that lies flat on the ground (the chalked start line): drawn under everyone, whatever row it's on. */
/**
 * Things on the ground that keep their own dark at dusk (the door guard's near-black hat would take the evening's gold
 * as a brown): drawn after the light, under a faint cool light of their own; at night, the people's blue as anyone.
 */
const OWN_LIGHT = new Set(['hat.dropped'])
/** A lit lantern's pane in the cast art (cast.js `lantern`): its glass and the flame's highlight. */
const LANTERN_PANE: readonly (readonly [number, number, number])[] = [[0xf4, 0xc2, 0x5a], [0xff, 0xe6, 0xa0]]
const OWN_LIGHT_TINT = (night: boolean, people: string) => (night ? people : 'rgba(40,30,48,.2)')
const FLAT = new Set(['bowl', 'startline', 'ledgers.floor', 'ledgers.floor.2', 'ledgers.floor.3', 'ledgers.floor.pile', 'shelf.gaps.1', 'shelf.gaps.2', 'shelf.gaps.3', 'pears.gutter', 'cloth.trodden', 'hat.dropped'])
/** The title's options in words. */
const TITLE_LABELS: Record<'continue' | 'new' | 'keep' | 'again', string> = { continue: 'Continue', new: 'New game', keep: 'Keep my save', again: 'Start again' }

/** What's under a tap on the picture while a list is up: an option's place, off the rows, a scroll arrow, or no list at all. */
export type OptionHit = number | 'off' | 'up' | 'down' | null

/** How fast someone walks in a scene, in tiles a second. */
const SCENE_WALK = 3.5
/**
 * Where Brannock's hand is in his sprite facing left, and Gristle's collar in his, in units: the chain's two ends.
 * Brannock always faces left; Gristle turns to look at Loin, so his collar has a point for each way he faces.
 */
const CHAIN_HAND: readonly [number, number] = [12, 22]
const CHAIN_COLLAR: Readonly<Record<Dir, readonly [number, number]>> = { left: [5, 22], right: [19, 22], down: [10, 20.5], up: [9, 18.5] }
/** Lying in a ditch: how much lower than his tile's foot someone lies, in grid pixels, so he lies in it, not on its bank. */
// (Chapter 6 round 3) and the kidlet stands up on its slab, hooves on the rock's lit top, not on the scree in front of it
/** (Chapter 6 round 7) Agathe's bike wheeled the free way, behind her on the road: this far ahead of her middle and up its far side, in units. */
const WHEEL_LEAD = 9
const WHEEL_RISE = 6
/** (Chapter 7 round 3) A head kept this far below the top of the picture under a box, and Pip perched on a shoulder this far over the top of the sprite she sits on. */
const HEAD_CLEAR = 4
const PERCH_HEAD = 9
const LIES_LOW: Readonly<Record<string, number>> = { 'brannock.ditch': 9, kidlet: -15 }
/**
 * (Chapter 8 round 12) Someone sat on the ground drawn this much higher in their tile (px), so Loin talking to them from
 * the tile below never stands over their face: Ivo sat on the salt at his book, in his sat look in the raid and held.
 */
const SITS_UP: Readonly<Record<string, number>> = { ivo: 12, 'ivo.held': 12 }
/** (Chapter 8 round 17) A sat person's head, down to the chin, in art pixels from the top of their sprite: drawn again over the party on the row below. */
const SAT_HEAD = grid(14.5)
/**
 * (Chapter 8 round 19) Those sat down with their hands out to be tied, in their `.sat` look: drawn with the wrists
 * together in front of them and nothing in their hands, so all of them stays inside their own tile (Ivo held on the salt,
 * and on the cart after).
 */
const TIED_SAT: ReadonlySet<string> = new Set(['ivo'])
const sitsUp = (a: { npc: { id: string; who: string }; as?: string; w: Walker }): number =>
  (a.as ?? a.npc.who).endsWith('.sat') && !isWalking(a.w) ? -(SITS_UP[a.npc.id] ?? 0) : 0
/** (Chapter 7 round 3) Someone lying in the road drawn this far along it from their tile (px), so all of them is on the road: the night rider, on his back, from his tile into his bike's (gone over on its side out of his way). */
const LIES_ALONG: Readonly<Record<string, number>> = { nightrider: TP }
/** (Chapter 7 round 4) A sooted bike wheeled up or down the map stays side on, as it's pushed beside its rider, never turned face on into a black T. */
const wheeledDir = (a: { npc: { who: string }; as?: string; w: Walker }, d: Dir): Dir =>
  (a.as ?? a.npc.who) === 'bike.dark' && (d === 'up' || d === 'down') && (a.w.dir === 'left' || a.w.dir === 'right') ? a.w.dir : d
/** (Chapter 7 round 4) ...and a bike gone over in the road drawn this far along it (px), so both its wheels are on the road, not the verge. */
const DOWN_ALONG: Readonly<Record<string, number>> = { 'nightrider.bike': -Math.round(TP * 0.6) }
const along = (a: { npc: { id: string }; as?: string; w: Walker }): number => isWalking(a.w) ? 0
  : (a.as ?? '').endsWith('.lying') ? LIES_ALONG[a.npc.id] ?? 0 : (a.as ?? '').endsWith('.down') ? DOWN_ALONG[a.npc.id] ?? 0 : 0
/**
 * Pip perched on Loin's shoulder in Act II: drawn a size down (units to the art pixel), her feet this far below the top
 * of his sprite (the line of his shoulders), and her middle this far out from his (face on and from behind; side on).
 * PERCH_PIP_FEET is where her feet are in her own sprite at that size.
 */
const PERCH_U = 1
const PERCH_FEET = 24
const PERCH_PIP_FEET = 28
const PERCH_OUT = 15
const PERCH_SIDE = 13
/** Side on, her feet go this much lower than face on: on the shoulder behind his head, not up on his cheek. */
const PERCH_SIDE_DROP = 5
/** Side on, on the shoulder by his snout (away from Gristle): further out and lower, so his face is clear over her. */
const PERCH_SNOUT = 15
const PERCH_SNOUT_DROP = 11
/** Up behind his head, face on: how much of her (a share of her height) shows over the top of his head. */
const PERCH_PEEK = 0.8
/** Pip's picture may touch someone else's by this many grid pixels (square) at most where she sits: a corner, not her on them. */
const PERCH_TOUCH = 12
/** With no room over his head (a wall straight behind it), how far down from the top of his head her head goes, in
 * grid pixels: under his jaw and tusks, on his chest. */
const PERCH_CHEST = 15
/** ...and side on, how far toward his rump from the middle of his head, in grid pixels, so she's behind his ear. */
const PERCH_BACK_SIDE = 6
/** (Chapter 7 round 4) Pip riding on Gristle's back after the knife: how far toward his rump side on, and how far her
 * feet sink below the top of his ink (more side on, where his head stands higher than his back), in grid pixels. */
const ON_GRISTLE_BACK = 3
const ON_GRISTLE_SINK = 4
const ON_GRISTLE_SIDE_DOWN = 3
/** ...and face on, sat on his back behind his head, this much lower, so only her head shows over it (round 6: none, at
 * her smaller size, so her beak and bib clear his crest). */
const ON_GRISTLE_BEHIND_DOWN = 0
/** (round 5) ...and from behind, this much lower, so she sits down on his spine with his head and ears clear above her. */
const ON_GRISTLE_BEHIND_UP = 7
/** (round 5) ...drawn this many units to the art pixel, a size smaller than on Loin's shoulder: a bird riding a boar. */
const ON_GRISTLE_U = 0.8
/** (Chapter 7 round 5) Gristle pressed up against Loin in the clearing after the night rider: how far his feet stand
 * from Loin's, in grid pixels, beside him, above him (his feet at the top of Loin's head) and below him. */
const PRESSED_SIDE = 20
const PRESSED_UP = 36
/** (round 6) below him, only as far in as Loin's heels, so his back and legs show over Gristle's back */
const PRESSED_DOWN = 27
/** (round 6) above him, this far off to the side with room (px), against Loin's shoulder rather than stood on his head */
const PRESSED_ASIDE = 13
/** (round 5) Her hop from Gristle's back up onto Loin's shoulder at Sable's gate: how long, in seconds, and how high it arcs, in grid pixels. */
const PIP_HOP_S = 0.45
const PIP_HOP_UP = 14
/** (Chapter 8 c8x1) A hop from seat to seat on Loin is drawn at its own seats' depth only this share at each end; behind his head between. */
const HOP_ENDS = 0.08
/** On his back, from behind: how much lower than on a shoulder, in grid pixels, so the back of his head is clear. */
const PERCH_BACK_DOWN = 8
/**
 * Act II's bridge: how far right of their own tiles Brannock, Gristle and the toll-riders stand, in grid pixels, so Loin
 * asking for the toll has a clear gap to Brannock's snout, Gristle isn't in Brannock's coat, and the riders aren't over
 * Gristle (only on their home tiles: a rider who has walked in to Loin stands where he stopped).
 */
const BRIDGE_STAND_OFF: readonly (readonly [string, number, number, number])[] = [
  ['brannock', 11, 5, 15], ['gristle', 12, 5, 20], ['tollrider.1', 13, 6, 32], ['tollrider.2', 14, 5, 52],
  // the rider come at Loin, a length to his left on the lower lane: back off his shoulder, so Loin stays in full view
  ['tollrider.1', 9, 6, -10],
  // ...or stopped a corner below him (Loin asking from the planks left of Brannock): back out from under Brannock's bike
  ['tollrider.1', 11, 6, -12],
]
/** Loin asking Brannock for the toll steps this far back off him, in grid pixels. */
const TOLL_STEP_BACK = 7
/** Loin on the planks below Gristle, a tile right of Brannock and one down, stands this far right: clear of the front wheel. */
const WHEEL_STEP_ASIDE = 12
/** ...with Gristle on the tile over him the gap split: Loin a little down the planks (his boots still on them, never
 * over the rail and the water), Gristle a little up his own, so there's plank between Gristle's hooves and Loin's ears. */
const WHEEL_STEP_DOWN = 6
const WHEEL_GRISTLE_UP = 10
/** Sat at a desk (Fell): how much of his legs the desk and chair hide, in grid pixels; other chairs hide 5. */
const DESK_SIT: Readonly<Record<string, number>> = { fell: 12 }
/** What someone sits on: a chair (Tusker's) or a stool (Fell's at his desk). */
const SEATS = new Set(['chair', 'stool'])
/** Loin standing at the shelf straight behind someone sat at a desk goes up against the shelf, clear of their head. */
const BEHIND_DESK_LIFT = 12
/**
 * Gristle steps off when Loin comes back up to him and stays: after this many seconds stood a tile apart with Loin not
 * facing him (facing him, Loin may mean to talk, and he stays put for as long as he does). Talked to, he takes his
 * length back at once.
 */
const WITH_STEP_OFF = 2
/** Stood still near Loin this long, Gristle turns to look at him (not before, so walking about near him he doesn't fidget). */
const WITH_LOOK = 0.6
/** The longest walk Gristle takes to a place clear of people when two steps won't reach one. */
const SETTLE_FAR = 4
/** Hemmed in with no clear place within SETTLE_FAR (Loin above Corin, Gristle by Hollis): the longest way round he takes. */
const SETTLE_FURTHER = 8
/** Seconds someone takes to come into sight mid-scene (out of a door), as long as leaving takes. */
const APPEAR = 0.5
/** Loin sat in the grass at Tusker's chair at midsummer: pixels over and down, and how much of his legs the grass hides. */
/** Up on his back between two neighbours: how far in from his sides she stays, and how much higher, in grid pixels. */
const BACK_INSET = 1
const BACK_LIFT = 4
const SAT_DX = 0
const SAT_DY = 14
const SAT_CROP = 10
/** Someone sat down where they stood (a look ending `.sat`, the door guard in the gutter): this much of his legs goes into the ground. */
const GROUND_SIT = 11
/** Whether the rider asked for less motion (the masked rider's breathing holds still). */
const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
/** The road out's bridge: the deck's length, and the verge before its near end where Coyle stands. */
const BRIDGE_LEN = 170
const BRIDGE_BANK = 40
/** The road's depth on the grid (the Pixel Road's band of 12 art pixels), and where on it each rider's wheels run. */
const ROAD_H = 18
const LANE_NEAR = 15
const LANE_AHEAD = 12
const LANE_FAR = 5
/** Where the far bridge's deck lies, across the fields on the haul's last stretch; where the Fair's crowd stands. */
const FAR_BRIDGE_Y = 166
const FAIR_CROWD_Y = 118
/** Tusker comes by every so many metres: at the end of the bean rows, and at the lane's bend. */
const TUSKER_ROWS_M = 500
const TUSKER_BEND_M = 900
/** The lane's hedge, as high as Loin's shoulder on his bike, give or take its bumps. */
const HEDGE_H = 30
/** Coyle's size on the far verge, in grid pixels a unit: smaller than on the road, a step further back than Loin. */
const COYLE_BANK_U = 1
const BRIDGE_COYLE_DX = -20
/** Where Coyle stands on the screen as the line comes (at BRIDGE_AT): a bike length on from Loin's front wheel, clear of him. */
const BRIDGE_COYLE_X = 300
/** The road out's bridge is laid on the road this many ride seconds before Loin reaches Coyle, well out of sight ahead. */
const BRIDGE_LAY_S = 30
/** A press of a direction shorter than this turns Loin on the spot, without a step. */
const TAP = 0.14
/** Seconds of 3, 2, 1 before a short ride or ask starts. */
export const COUNTDOWN = 3
/** Real seconds the ride's brief stays up in the sky once it starts. */
const BRIEF_FOR = 12
/** Seconds a line from the road stays up. */
const LINE_FOR = 2.6

export const ANIMAL_IDS = new Set(['pip', 'mouse', 'gristle', 'bracken', ...Object.keys(ANIMALS)])
const DIR_INDEX: Record<Dir, SpriteDir> = { down: 0, left: 1, up: 2, right: 1 }
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)

export class Game {
  map: GameMap = MAPS['lowfield.house'] as GameMap
  chapter = 1
  flags = new Set<string>()
  player: Walker = standing(3, 2, 'left')
  actors: Actor[] = []
  run: Run | null = null
  beat: Beat | null = null
  shown = 0
  choice = 0
  fade = 1
  fadeTo = 1
  shakeFor = 0
  card: { chapter: number; title: string; for: number } | null = null
  ride: RideState | null = null
  fight: FightScreen | null = null
  /** How far a room that fits the screen sits from the top (lifted while a box is up), and for which map. */
  private fitY: number | null = null
  private fitMap = ''
  /** The face the camera is held on, through the night in Chapter 4. */
  closeup: { who: string; mood: number } | null = null
  /** A picture over the whole screen (the night's, in the full version), by its id in art/stills.ts. */
  still: string | null = null
  private stillAt = 0
  /** The night in the barn played as a film (Chapter 4's full version), while it's up: art/night-film.ts. */
  stage: NightFilm | null = null
  /** The act the script is on has started playing (it waits first for the one before to finish). */
  private actOn = false
  /** The subtitle up ends a section of the night: it waits for Z rather than going on by itself. */
  private subBreak = false
  /** The line up has been passed (Z or a tap): gone from the screen, what follows waiting for its moment in the act under it. */
  private breakGone = false
  /** The end of the act: its card stays up until Z goes back to the title. */
  ended: { act: number; minutes: number; lines: string[]; fury: number } | null = null
  /**
   * The title screen: Continue (the save) and New game, which asks first when there's a save to lose. While it's up
   * the game behind it is nothing, so `save()` hands back the save it was opened with.
   */
  title: { save: SaveGame | null; sel: number; confirm: boolean; at: number } | null = null
  /** The line said just before a choice, kept up behind it so the question is still there. */
  private asked: Extract<Beat, { kind: 'say' | 'narrate' }> | null = null
  /** The actor a scene holds the camera on (the collector going, the leader in the yard). */
  private camOn: string | null = null
  /** (Chapter 8 c8x1) Where each actor the camera is on was last seen, so one who walks off the map holds the shot there. */
  private camSeen = new Map<string, { x: number; y: number }>()
  private camSeenFor: string | null = null
  /** The tile Loin last stepped from, for a script that sends him back. */
  private cameFrom: { x: number; y: number } | null = null
  /** When Z was last pressed, so a choice can tell a mash from a press. */
  private lastAct = -9
  /** Whether Z has been let be since the picture last changed hands (Pip's pause rule is only for the mash after it). */
  private palSettled = true
  /** Seconds between the last Z and the one before it: a mash is presses close together (film round 9). */
  private zGap = Infinity
  /** When a direction key was last pressed, and when a press last only turned Loin round. */
  private pressedAt = -9
  private turnedAt = -9
  /** Seconds left of a ride's 3, 2, 1. */
  countdown = 0
  /** A ride or fight just finished: the page saves at once, with the scene after it to play on loading. */
  wantSave = false
  private resumeId: string | null = null
  /** A scene a trigger started, as the save stood when it began: closing the page mid-scene plays it again, whole. */
  private sceneStart: SaveGame | null = null
  /** The quiet line saying where to go next, shown for a few seconds after a scene or on a new map. */
  private hint: { text: string; for: number; of?: number } | null = null
  /**
   * A story ride the page closed on before it finished (the page keeps its id): the next load says, once, that it
   * starts over when asked again, since a ride is never saved halfway.
   */
  rideCut: string | null = null
  /** Called once the cut ride has been said (or a new game drops it): the page forgets it then. */
  onRideCutSaid: () => void = () => {}
  private savedFor = 0
  /** When the beat on screen started, and when its words finished typing. */
  private beatAt = 0
  private typedAt = -1
  private warpedAt = -1
  /** Whoever walks at Loin's heel (Pip). */
  pal: { c: Companion; w: Walker } | null = null
  /** People leaving the map, fading out where they stood. */
  private leaving: { who: string; w: Walker; for: number }[] = []
  /** When the last scene ended, so the key that closed it doesn't open the next. */
  private sceneEndedAt = -1
  /** When the picture last changed hands (a fade finished, the film gone): Z waits `HANDOFF_GUARD` after it. */
  private handAt = -9
  private cam: { x: number; y: number } | null = null
  /** Everyone's standing nudge as drawn, sliding toward where it should be; cleared with a new map. */
  private nudges = new Nudges<string>()
  /** (Chapter 8 round 2) Where the Squall npc stood off Gristle when she was handed over, px, for the follower to ease from. */
  private squallFrom: { x: number; y: number } | null = null
  /** (Chapter 8 round 10) the beat `aheadSayer` was worked out for, and who speaks the line after it */
  private aheadFor: unknown = null
  private aheadSayer: string | null = null
  /** (Chapter 8 round 2) How far the objective box is faded over someone it can't help covering (1 not at all), and the frame's dt for easing it. */
  private hintDim = 1
  /** (Chapter 8 round 2) Scratch for the Pan's night overlay, cut where its own light is. */
  private panCut: HTMLCanvasElement | null = null
  private hintDt = 0
  private nudgeMap = ''
  /** The side of Loin Pip was last on (-1 left, 1 right, 0 not yet), kept while she follows him up or down a column. */
  private pipSide: -1 | 0 | 1 = 0
  /**
   * Act II: where on Loin Pip rides: a shoulder (away from Gristle first), up behind his head or on his back, or low on
   * his chest; picked again only once both have stopped, the first seat that keeps her off everyone else's picture.
   */
  private perchSeat: Seat | null = null
  /** (Chapter 7 round 5) Where Pip last sat on Gristle's back, and when, and her hop from there up to Loin's shoulder. */
  private pipRode: { x: number; y: number; t: number } | null = null
  /** (Chapter 8 extras) Where she was drawn on him last frame, and on which seat: a new seat starts a hop from there. */
  private pipDrawn: { seat: Seat; dir: Dir; x: number; y: number; t: number; order: number } | null = null
  private pipHop: { x: number; y: number; t: number; from?: number } | null = null
  /** (Chapter 7 round 5) Which way Pip faces on his shoulder when a scene turns her, not the way he does (null: his way). */
  private pipFaces: Dir | null = null
  /** Dev and demo controls for a story ride: power as a share of FTP, auto-ride, and how fast ride time runs. */
  power = 0.65
  auto = true
  speed = 60
  /** The rider's units, for the ride's numbers (the page sets it from Settings). */
  imperial = false
  /** The rider's heart rate from a strap, bpm, or null with none (the page passes the app's live reading in). */
  heartRate: number | null = null
  private time = 0
  private lastDt = 0
  private art = new Map<string, HTMLCanvasElement>()
  /** (Chapter 8 round 7) Single tiles of ground painted under props that clear their tile (`GROUND_UNDER`). */
  private groundTiles = new Map<string, HTMLCanvasElement>()
  /** The map the film hands over to, painted a few rows a frame while the film's last act plays (film round 11). */
  private painting: { id: string; p: ReturnType<typeof mapPainter> } | null = null
  private sprites = new Map<string, HTMLCanvasElement>()
  private light: HTMLCanvasElement | null = null
  private lightKey = ''
  /** (Chapter 7 round 1) the dark under Gloamwood's trees on a ride, kept between frames */
  private woodDark: HTMLCanvasElement | null = null
  onChange: () => void = () => {}

  /** The dev panel's story-ride controls. */
  setRideControls(c: { auto?: boolean; power?: number; speed?: number }): void {
    if (c.auto !== undefined) this.auto = c.auto
    if (c.power !== undefined) this.power = c.power
    if (c.speed !== undefined) this.speed = c.speed
    this.onChange()
  }

  /** Drops whatever was under way: a script, a ride, a chapter card. */
  private reset(): void {
    this.palTalked.clear()
    this.lastBox = false
    this.run = null
    this.beat = null
    this.ride = null
    this.fight = null
    this.closeup = null
    this.still = null
    this.stage = null
    this.resume = []
    this.card = null
    this.shakeFor = 0
    this.ended = null
    this.resumeId = null
    this.sceneStart = null
    this.wantSave = false
    this.hint = null
    this.title = null
    this.asked = null
    this.camOn = null
    this.cameFrom = null
    this.countdown = 0
    this.more = []
    this.snapDark = false
  }

  /** The title screen, over a save if there is one. */
  showTitle(save: SaveGame | null): void {
    this.reset()
    this.flags = new Set()
    this.title = { save: save && save.flags.length ? save : null, sel: 0, confirm: false, at: this.time }
    this.onChange()
  }

  /** New game from outside the game (the dev panel): asks first when there's a story to lose. */
  askNewGame(): void {
    const save = this.title ? this.title.save : this.flags.size ? this.save() : null
    if (!save) { this.newGame(); this.wantSave = true; return }
    this.reset()
    this.flags = new Set()
    this.title = { save, sel: 0, confirm: true, at: this.time }
    this.onChange()
  }

  newGame(): void {
    if (this.rideCut) { this.rideCut = null; this.onRideCutSaid() }
    this.reset()
    this.flags = new Set()
    this.chapter = 1
    this.enter({ map: 'lowfield.house', x: 3, y: 2, dir: 'left' })
    this.fade = 0
    this.fadeTo = 0
  }

  load(s: SaveGame): void {
    // a save from before the first scene is a new game
    if (s.flags.length === 0) return this.newGame()
    this.reset()
    this.flags = new Set(s.flags)
    this.chapter = s.chapter
    this.loading = true
    this.enter({ map: s.map, x: s.x, y: s.y, dir: s.dir }, false)
    this.loading = false
    this.clearSpot()
    this.fade = 1
    this.fadeTo = 1
    const cut = this.rideCut ? RIDES[this.rideCut] : undefined
    if (this.rideCut) { this.rideCut = null; this.onRideCutSaid() }
    if (cut) this.hint = { text: `${cut.title} never finished: the page closed mid-ride. It starts over when you go again.`, for: 7, of: 7 }
    if (this.flags.has('act1.done') && !this.flags.has('c5')) { this.ended = { act: 1, ...actOneSummary(this.flags) }; this.beatAt = this.time; return }
    if (s.resume && SCRIPTS[s.resume]) {
      // the scene after a ride plays with the people who were there for it, not those its flags bring on afterwards
      if (s.cast) this.actors = s.cast.flatMap((c) => {
        const npc = (this.map.npcs ?? []).find((n) => n.id === c.id)
        return npc ? [{ npc, w: standing(c.x, c.y, c.dir), idleFor: 4 }] : []
      })
      this.resumeId = s.resume
      // the tile he stepped onto the scene's tile from, so a scene that sends him back still can (enter cleared it)
      if (s.from) this.cameFrom = { x: s.from.x, y: s.from.y }
      // a scene that opens on black (the race's next stretch, the morning after) comes back on black, never the map first
      if (startsDark(SCRIPTS[s.resume]!, this.flags)) { this.fade = 0; this.fadeTo = 0 }
      this.runScript(resumeWith(s.resume, SCRIPTS))
    }
  }

  /**
   * A save from before something was put where Loin stood (the tricycle on the green, a map repainted under him, as
   * the Sawtooth's cliffs were) loads him inside it: he steps to the nearest open tile instead, never onto a door or a
   * scene's tile.
   */
  private clearSpot(): void {
    const taken = (x: number, y: number) => this.decorShown().some((d) => d.block && covers(d, x, y)) || this.actors.some((a) => a.w.x === x && a.w.y === y)
    const { x, y, dir } = this.player
    if (!taken(x, y) && tileAt(this.map, x, y)?.walk) return
    const free = (fx: number, fy: number) => !!tileAt(this.map, fx, fy)?.walk && !taken(fx, fy) &&
      !this.map.warps.some((w) => w.x === fx && w.y === fy) && !(this.map.triggers ?? []).some((t) => t.x === fx && t.y === fy)
    // the nearest tile with nobody and nothing round it at all, else the nearest open one with the fewest round it
    const around = (fx: number, fy: number) => { let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if ((i || j) && taken(fx + i, fy + j)) n++; return n }
    let best: { x: number; y: number; score: number } | null = null
    // within four tiles as before; a wall of cliff can mean looking a little further
    for (let r = 1; r <= 8 && !(best && r > 4); r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.abs(dx) + Math.abs(dy) !== r || !free(x + dx, y + dy)) continue
      const n = around(x + dx, y + dy)
      const score = (n ? 100 : 0) + r * 10 + n
      if (!best || score < best.score) best = { x: x + dx, y: y + dy, score }
    }
    if (!best) return
    this.player = standing(best.x, best.y, dir)
    this.placePal()
  }

  save(): SaveGame {
    if (this.title?.save) return this.title.save
    const s: SaveGame = { v: 1, chapter: this.chapter, map: this.map.id, x: this.player.x, y: this.player.y, dir: this.player.dir, flags: [...this.flags], at: Date.now() }
    if (!this.resumeId) return this.run && this.sceneStart ? this.sceneStart : s
    const cast: CastSpot[] = this.actors.map((a) => ({ id: a.npc.id, x: a.w.x, y: a.w.y, dir: a.w.dir }))
    return { ...s, resume: this.resumeId, cast }
  }

  /** The page wrote a save: a small "Saved" shows for a moment. */
  markSaved(): void {
    this.wantSave = false
    this.savedFor = 1.6
  }

  /** Where to go next, for the dev panel. */
  get today(): string | null {
    return objective(this.flags, this.map.id)
  }

  /** Puts Loin somewhere. Triggers under him run unless `triggers` is false (a load). */
  enter(to: Place, triggers = true): void {
    const map = MAPS[to.map]
    if (!map) throw new Error(`No map ${to.map}`)
    this.map = map
    const moved = map !== this.map || !this.cam
    this.map = map
    this.player = standing(to.x, to.y, to.dir ?? this.player.dir)
    this.actors = npcsShown(map, this.flags).map((npc) => ({ npc, w: standing(npc.x, npc.y, npc.dir ?? 'down'), idleFor: 1 + Math.random() * 3 }))
    this.leaving = []
    this.talked.clear()
    this.sceneEndedAt = -1
    this.placePal()
    this.light = null
    this.cam = null
    this.cameFrom = null
    this.warpedAt = this.time
    if (moved && !this.run) this.showHint()
    if (triggers) this.checkTriggers()
    this.onChange()
  }

  /** Pip (or whoever walks with Loin now) starts a step behind him, or on his tile until he moves. */
  private placePal(): void {
    const c = companionNow(this.flags)
    this.palTrail = []
    this.palRoute = []; this.palRouteLong = false
    this.palHeld = false
    this.palAside = false
    this.palPressed = false
    if (!c) { this.pal = null; return }
    const back: Record<Dir, Dir> = { down: 'up', up: 'down', left: 'right', right: 'left' }
    const side: Record<Dir, Dir[]> = { down: ['left', 'right'], up: ['left', 'right'], left: ['up', 'down'], right: ['up', 'down'] }
    // behind him first, then either side: never on a door, never on someone, never on his own tile
    const tries = [back[this.player.dir], ...side[this.player.dir], this.player.dir]
    const free = (x: number, y: number) => !!tileAt(this.map, x, y)?.walk && !this.actors.some((a) => a.w.x === x && a.w.y === y) &&
      !this.map.warps.some((w) => w.x === x && w.y === y) && !(this.map.triggers ?? []).some((t) => t.x === x && t.y === y) &&
      !this.decorShown().some((d) => d.block && covers(d, x, y))
    if (c.who === 'gristle') {
      // the moment he joins, he's where the scene walked him to: the same Gristle, never a second one
      const there = this.actors.find((a) => a.npc.id === 'gristle.ditch')
      if (there && this.pal?.c.who !== 'gristle') { this.pal = { c, w: standing(there.w.x, there.w.y, there.w.dir) }; this.actors = this.actors.filter((a) => a !== there); return }
      // Gristle keeps a length off: two tiles away the way he'd have come, where both are free, before one. Through a
      // door he comes in behind Loin, in the doorway (or its twin) where he'd have stepped through, never through a wall
      // (a save loads with no door behind him: a scene's tile is never one then, so a save made where an edge sent
      // Loin back never puts Gristle out on the edge)
      // (loading a save, there's no door behind him at all: never put down on a warp or a scene's tile then)
      const doorway = (x: number, y: number) => !this.loading && !!tileAt(this.map, x, y)?.walk && !this.actors.some((a) => a.w.x === x && a.w.y === y) &&
        [...this.map.warps, ...(this.map.triggers ?? [])].some((w) => w.x === x && w.y === y)
      const behind = back[this.player.dir]
      // (Chapter 6 round 3) never put down on a scene's tile (the farm gate's gap), nor on the mat inside a door
      const onTrigger = (x: number, y: number) => (this.map.triggers ?? []).some((t) => t.x === x && t.y === y)
      const byWarp = (x: number, y: number) => this.map.warps.some((w) => Math.abs(w.x - x) + Math.abs(w.y - y) <= 1)
      // (Chapter 6 round 4) a tile to his side, where the length off to that side isn't free: better there than put
      // down ahead of him, in the way he's going
      let near: [number, number] | null = null
      for (const d of tries) {
        const [ax, ay] = ahead(this.player.x, this.player.y, d)
        const [bx, by] = ahead(ax, ay, d)
        if (d === this.player.dir && near) { this.pal = { c, w: standing(near[0], near[1], this.player.dir) }; return }
        // (Chapter 6 round 4) indoors, a length behind him would be just inside the door (the counting house, where Loin
        // comes in two tiles from it): beside him instead, clear of the door
        if (d === behind && this.map.indoors && byWarp(bx, by)) {
          const beside = side[this.player.dir].map((k) => ahead(this.player.x, this.player.y, k)).find(([cx, cy]) => free(cx, cy) && !byWarp(cx, cy))
          if (beside) { this.pal = { c, w: standing(beside[0], beside[1], this.player.dir) }; this.palHeld = true; return }
        }
        if (d !== behind && d !== this.player.dir && !near && free(ax, ay) && !byWarp(ax, ay)) near = [ax, ay]
        // indoors, the door straight behind him a tile back: he's come in on Loin's heels and stands just inside it,
        // straight behind him and clear of the door, until Loin moves off (he never stands in a door in the wall)
        // a corner behind him, inside the door's twin, where there's one: straight behind, his head and mane would be
        // over Loin's legs
        if (d === behind && this.map.indoors && free(ax, ay) && doorway(bx, by)) {
          // (Chapter 6 round 3) beside Loin, clear of the doormat, where there's room: not stood on the threshold
          const beside = side[this.player.dir].map((k) => ahead(this.player.x, this.player.y, k)).find(([cx, cy]) => free(cx, cy) && !byWarp(cx, cy))
          if (beside) { this.pal = { c, w: standing(beside[0], beside[1], this.player.dir) }; this.palHeld = true; return }
          const corner = side[this.player.dir].map((k) => ahead(ax, ay, k)).find(([cx, cy]) => free(cx, cy) && doorway(...ahead(cx, cy, d)))
          const [hx, hy] = corner ?? [ax, ay]
          this.pal = { c, w: standing(hx, hy, this.player.dir) }; this.palHeld = true; return
        }
        // (the tile between them his trail, as if Loin had just come that way; out of a door in a wall, never on its
        // step, parked in the doorway: a length off to Loin's side instead)
        // (Chapter 6 round 2: or the door itself, a length behind him, as out of Agathe's kitchen onto the path)
        const onStep = d === behind && !this.map.indoors && this.map.warps.some((w) => !this.onEdge(w.x, w.y) && Math.abs(w.x - bx) + Math.abs(w.y - by) <= 1)
        // (never parked on a way off the map's edge: Loin turning straight round would walk into him there, with nowhere
        // for him to make way to; a tile behind instead)
        if (!onStep && d === behind && free(ax, ay) && doorway(bx, by) && this.onEdge(bx, by)) { this.pal = { c, w: standing(ax, ay, this.player.dir) }; return }
        if (!onStep && free(ax, ay) && (free(bx, by) || (d === behind && doorway(bx, by) && !onTrigger(bx, by)))) { this.pal = { c, w: standing(bx, by, this.player.dir) }; this.palTrail = [{ x: ax, y: ay }]; return }
        if (d !== behind) continue
        // the door straight behind him: in its twin, or on the road beside it before the grass, a corner off him
        const art = tileAt(this.map, ax, ay)?.art
        const twin = side[this.player.dir].map((k) => ahead(ax, ay, k)).filter(([dx, dy]) => doorway(dx, dy))
          .sort((p, q) => Number(tileAt(this.map, q[0], q[1])?.art === art) - Number(tileAt(this.map, p[0], p[1])?.art === art))[0]
        if (doorway(ax, ay) && twin && !this.onEdge(twin[0], twin[1]) && !onTrigger(twin[0], twin[1])) { this.pal = { c, w: standing(twin[0], twin[1], this.player.dir) }; return }
      }
    }
    for (const d of tries) {
      const [bx, by] = ahead(this.player.x, this.player.y, d)
      if (free(bx, by)) { this.pal = { c, w: standing(bx, by, this.player.dir) }; return }
    }
    // (hemmed in all round: on Loin's own tile, until he moves)
    this.pal = { c, w: standing(this.player.x, this.player.y, this.player.dir) }
  }

  /** Whether x, y is on the map's edge (a way off it, not a door in a wall). */
  private onEdge(x: number, y: number): boolean {
    return x === 0 || y === 0 || x === this.map.rows[0]!.length - 1 || y === this.map.rows.length - 1
  }

  private showHint(): void {
    const text = objective(this.flags, this.map.id)
    this.hint = text ? { text, for: 4.5 } : null
  }

  private decorShown(): Decor[] {
    return (this.map.decor ?? []).filter((d) => holds(this.flags, d.when))
  }

  /** People shown or hidden as flags change, without moving those who stay. */
  private refreshActors(): void {
    const shown = npcsShown(this.map, this.flags)
    const keep = this.actors.filter((a) => shown.includes(a.npc))
    const gone = this.actors.filter((a) => !keep.includes(a))
    // (Chapter 7 round 3) the same person in another look on the same tile (Sable once she's lit her lantern) is a
    // swap, not a coming and going: no fade either way
    const root = (who: string) => who.split('.')[0]
    const swapFor = (npc: Npc) => gone.find((a) => !isWalking(a.w) && a.w.x === npc.x && a.w.y === npc.y && root(a.npc.who) === root(npc.who) && root(a.npc.id) === root(npc.id))
    const swapped = new Set<Actor>()
    // whoever the story brings on fades in where they stand, as those it takes off fade out
    for (const npc of shown) if (!keep.some((a) => a.npc === npc)) {
      const was = swapFor(npc)
      if (was) swapped.add(was)
      keep.push({ npc, w: standing(npc.x, npc.y, npc.dir ?? 'down'), idleFor: 2, appear: was ? 0 : APPEAR })
    }
    for (const a of gone) if (!swapped.has(a)) this.leaving.push({ who: a.as ?? a.npc.who, w: a.w, for: 0.5 })
    this.actors = keep
    const c = companionNow(this.flags)
    if (c?.id !== this.pal?.c.id) this.placePal()
  }

  private taken = (x: number, y: number, except?: Actor): boolean =>
    (this.player.x === x && this.player.y === y) ||
    this.actors.some((a) => a !== except && ((a.w.x === x && a.w.y === y) || (a.w.fromX === x && a.w.fromY === y))) ||
    this.decorShown().some((d) => d.block && covers(d, x, y)) ||
    (!!except && !!this.pal && this.pal.w.x === x && this.pal.w.y === y)

  runScript(id: string): void {
    const script = SCRIPTS[id]
    if (!script) return
    this.talkRun = false
    this.run = start(script, this.flags)
    this.step()
  }

  /** Moves the script on to its next beat, doing the beats that need no answer on the way. */
  private step(): void {
    if (!this.run) {
      const back = this.resume.pop()
      if (!back) return
      this.run = { ...back, flags: this.flags }
    }
    for (;;) {
      const out = next(this.run)
      this.run = out.run
      this.flags = new Set(out.run.flags)
      // whoever walks with Loin changes the moment the story says so (Pip onto the bike's bars on the tenth day)
      if (companionNow(this.flags)?.id !== this.pal?.c.id) this.placePal()
      const b = out.beat
      if (b.kind === 'warp') { this.enter(b.to, false); continue }
      if (b.kind === 'run') {
        const sc = SCRIPTS[b.script]
        // a scene of its own is saved as it starts; a checkpoint (the morning after the night) even inside another
        if (sc && isCheckpoint(sc)) { this.resumeId = null; this.keepSceneStart(b.script) }
        else if (sc && !this.sceneStart && !this.resumeId && opensScene(sc)) this.keepSceneStart(b.script)
        if (sc) this.run = call(this.run, sc)
        continue
      }
      // (Chapter 7 round 5) `face: 'pip'` turns her on Loin's shoulder for a line or two, until the scene ends
      if (b.kind === 'face' && b.who === 'pip') { this.pipFaces = b.dir; continue }
      if (b.kind === 'face') { const a = this.actors.find((x) => x.npc.id === b.who); if (a) a.w = { ...a.w, dir: b.dir }; continue }
      if (b.kind === 'shake') { this.shakeFor = b.seconds; continue }
      if (b.kind === 'leave') {
        const a = this.actors.find((x) => x.npc.id === b.who)
        // (Chapter 8 round 2) `now`: gone in the same frame with no fade, someone drawn in their place already
        // (Squall handed over at Gristle's side, the follower taking her place)
        if (a && b.now) {
          this.actors = this.actors.filter((x) => x !== a)
          if (b.who === 'squall' && this.pal) this.squallFrom = { x: (a.w.x - this.pal.w.x) * TP, y: (a.w.y - this.pal.w.y) * TP }
        }
        else if (a) this.leaveNow(a)
        continue
      }
      // a closeup puts the face back over any picture; a picture goes over the face, which stays held under it
      if (b.kind === 'closeup') { this.closeup = b.who ? { who: b.who, mood: b.mood } : null; this.still = null; continue }
      if (b.kind === 'still') { if (b.id !== this.still) this.stillAt = this.time; this.still = b.id; continue }
      if (b.kind === 'stage') {
        if (!b.id) { if (this.stage) { this.handAt = this.time; this.palSettled = false } this.stage = null }
        else {
          if (!this.stage || this.stage.id !== b.id) this.stage = new NightFilm(b.id, (who) => this.lookOf(who))
          if (b.at) this.stage.set(b.at)
        }
        continue
      }
      if (b.kind === 'act' && !this.stage) continue
      if (b.kind === 'camera') { this.camOn = b.who; continue }
      if (b.kind === 'look') { const a = this.actors.find((x) => x.npc.id === b.who); if (a) a.as = b.as; continue }
      if (b.kind === 'come') {
        const npc = this.map.npcs.find((n) => n.id === b.who)
        if (npc && !this.actors.some((a) => a.npc === npc)) {
          const [x, y] = b.at ?? [npc.x, npc.y]
          this.actors.push({ npc, w: standing(x, y, b.dir ?? npc.dir ?? 'down'), idleFor: 2, appear: APPEAR })
        }
        continue
      }
      if (b.kind === 'walk' && b.together) {
        const a = this.actors.find((x) => x.npc.id === b.who)
        if (a) { a.route = this.routeFor(a, b); a.off = b.off; a.toward = b.toward; a.facing = b.facing; if (!a.route.length) this.arrive(a) }
        continue
      }
      if (b.kind === 'back') { this.stepBack(); continue }
      if (b.kind === 'done') {
        const back = this.resume.pop()
        if (back) { this.run = { ...back, flags: this.flags }; continue }
        this.pipFaces = null
        this.run = null; this.beat = null; this.lastBox = false; this.holdBox = false; this.resumeId = null; this.sceneStart = null; this.camOn = null; this.asked = null; this.sceneEndedAt = this.time; this.talkRun = false; this.refreshActors(); this.showHint(); this.onChange(); return
      }
      if (b.kind === 'end') {
        this.run = null; this.beat = null; this.resume = []; this.resumeId = null; this.sceneStart = null; this.talkRun = false
        this.ended = { act: b.act, ...actOneSummary(this.flags) }
        this.beatAt = this.time
        this.fade = 1; this.fadeTo = 1
        this.onChange()
        return
      }
      // a line said just before a choice stays up behind it
      // a line too long for the box at full size goes in two (or more) boxes, split at a sentence
      let shown: Beat = b
      this.more = []
      if (b.kind === 'say' || b.kind === 'narrate') {
        const parts = this.splitLong(b)
        shown = parts[0] ?? b
        this.more = parts.slice(1)
        this.asked = parts[parts.length - 1] ?? b
      } else if (b.kind !== 'choice') this.asked = null
      if (b.kind === 'fade') {
        this.fadeBox = b.to === 'out' ? this.lastBox : !!this.run && lineAhead(this.run, SCRIPTS)
        // (in from black: the camera is already where it's going, lift and all)
        if (b.to === 'in' && this.fade < 0.05) { this.cam = null; this.fitY = null }
      } else {
        // (Chapter 8 round 9) a walk or a wait between two lines of a scene keeps the box's lift, so the camera doesn't
        // drop and rise a quarter of the screen for every walking beat (Ivo's entry fee, Wren walking past)
        const between = b.kind === 'walk' || b.kind === 'wait'
        this.holdBox = between && (this.lastBox || this.holdBox) && !!this.run && lineAhead(this.run, SCRIPTS, true)
        this.lastBox = b.kind === 'say' || b.kind === 'narrate' || b.kind === 'choice' || this.holdBox
      }
      this.beat = shown
      this.breakGone = false
      this.shown = 0
      this.choice = b.kind === 'choice' ? Math.min(b.start, b.options.length - 1) : 0
      this.beatAt = this.time
      this.typedAt = -1
      // a ride or a fight lifts a fade held out for the narration before it (script.ts fadedAfter)
      this.fadeTo = fadedAfter(b, this.fadeTo < 1) ? 0 : 1
      // a ride or a fight that ends into a fade goes straight to black: the map never shows between two stretches of road
      if (this.snapDark && b.kind === 'fade' && b.to === 'out') this.fade = 0
      this.snapDark = false
      if (b.kind === 'chapter') { this.chapter = b.chapter; this.card = { chapter: b.chapter, title: b.title, for: 3 }; this.fade = 0; this.fadeTo = 0 }
      if (b.kind === 'ride') this.startRide(b.ride)
      // an act plays once the one before has finished (update), its line coming up over it at its cue
      if (b.kind === 'act') this.actOn = false
      // the night's film: a line is a subtitle, all there at once, going on by itself unless it ends a section
      if (this.stage && (b.kind === 'say' || b.kind === 'narrate')) {
        this.shown = shown.kind === 'say' || shown.kind === 'narrate' ? shown.text.length : 0
        this.typedAt = this.time
        this.subBreak = !!this.run && breakAhead(this.run, SCRIPTS, FILM_RUNS_ON)
      }
      if (b.kind === 'fight') this.startFight(b.fight, b.phase)
      // the people on the map stay put until the scene is over, so nobody leaves before the scene about them is done
      this.onChange()
      return
    }
  }

  /** Whether the last beat shown (not a fade) had a box up, and whether the camera keeps its lift through this fade. */
  private lastBox = false
  private fadeBox = false
  /** (Chapter 8 round 9) A walking beat inside a scene, between two lines: the camera keeps the box's lift through it. */
  private holdBox = false

  /** The rest of a long line, still to show in its own boxes. */
  private more: Extract<Beat, { kind: 'say' | 'narrate' }>[] = []

  /** On from a line: the next part of it when it was split, else the script's next beat. */
  private nextLine(): void {
    const part = this.more.shift()
    if (!part) { this.step(); return }
    this.beat = part
    this.breakGone = false
    this.shown = this.stage && (part.kind === 'say' || part.kind === 'narrate') ? part.text.length : 0
    this.beatAt = this.time
    this.typedAt = this.stage ? this.time : -1
  }

  private measureCtx: CanvasRenderingContext2D | null = null

  /**
   * A line that would need smaller type to fit the box's three lines, split at its sentences into boxes that each fit
   * at full size (as fight lines are). A single sentence too long for a box keeps the smaller type.
   */
  private splitLong(b: Extract<Beat, { kind: 'say' | 'narrate' }>): Extract<Beat, { kind: 'say' | 'narrate' }>[] {
    if (!this.measureCtx) this.measureCtx = document.createElement('canvas').getContext('2d')
    const g = this.measureCtx
    if (!g) return [b]
    const italic = b.kind === 'narrate'
    const width = italic ? W - 36 - 30 : W - 36 - 87
    // the night's film: a subtitle is two lines at most, the speaker's name on the first
    const fits = this.stage
      ? (t: string) => this.lines(g, this.subText(b, t), SUB_W, SUB_SIZE, italic).length <= 2
      : (t: string) => this.fitSize(g, t, width, italic) >= TEXT
    if (fits(b.text)) return [b]
    const sentences = b.text.match(/[^.?!\u2026]+[.?!\u2026]+[\u2019\u201d)]*\s*/g)
    if (!sentences || sentences.join('') !== b.text) return [b]
    // a sentence too long for a box on its own breaks at its last comma that leaves a first part that fits
    const pieces = sentences.flatMap((p) => {
      if (fits(p.trim())) return [p]
      const out: string[] = []
      let rest = p
      while (!fits(rest.trim())) {
        let at = -1
        for (let i = rest.indexOf(', '); i > 0; i = rest.indexOf(', ', i + 1)) if (fits(rest.slice(0, i + 1))) at = i
        if (at < 0) break
        out.push(rest.slice(0, at + 2))
        rest = rest.slice(at + 2)
      }
      return [...out, rest]
    })
    const out: string[] = []
    let cur = ''
    for (const p of pieces) {
      if (cur && !fits((cur + p).trim())) { out.push(cur.trim()); cur = '' }
      cur += p
    }
    if (cur.trim()) out.push(cur.trim())
    return out.length < 2 ? [b] : out.map((text) => ({ ...b, text }))
  }

  /** Loin goes back the way he came, turned round (a way out that isn't one yet). */
  private stepBack(): void {
    const p = this.player
    // the tile he came from, or (a scene saved before it was kept) the one behind him: he walked on facing that way
    const from = backTile(p, this.cameFrom)
    const dir: Dir = from.x > p.x ? 'right' : from.x < p.x ? 'left' : from.y > p.y ? 'down' : 'up'
    this.cameFrom = null
    if (!tileAt(this.map, from.x, from.y)?.walk || this.actors.some((a) => a.w.x === from.x && a.w.y === from.y)) return
    this.player = { x: from.x, y: from.y, fromX: p.x, fromY: p.y, t: 0, dir, steps: p.steps + 1 }
    const pal = this.pal
    // Gristle on the tile he's sent back to (or stepping onto it): he makes way as when Loin walks back into him, a
    // step aside or back the way Loin goes, walked, never onto a scene's tile; mid-step, back the way he came. Nowhere
    // to go: Loin stays where he is, and Gristle too
    if (pal?.c.who === 'gristle' && pal.w.x === from.x && pal.w.y === from.y) {
      const back = isWalking(pal.w) && pal.w.fromX !== undefined && pal.w.fromY !== undefined && this.passable(pal.w.fromX, pal.w.fromY) &&
        !(pal.w.fromX === p.x && pal.w.fromY === p.y) ? [pal.w.fromX, pal.w.fromY] as const : null
      if (back) {
        pal.w = { x: back[0], y: back[1], fromX: pal.w.x, fromY: pal.w.y, t: 1 - pal.w.t, dir: pal.w.dir, steps: pal.w.steps + 1 }
        this.palTrail = []; this.palRoute = []; this.palRouteLong = false
      } else {
        const way = isWalking(pal.w) ? null : this.gristleWay(dir)
        if (!way) { this.player = { ...standing(p.x, p.y, p.dir), steps: p.steps }; return }
        this.gristleGo(way.to, dir)
      }
      this.skipTrigger = true
      return
    }
    this.skipTrigger = true
    // Pip, at his heel on the tile he's sent back to, hops aside to a free tile beside it (never the scene's tile)
    if (pal && pal.w.x === from.x && pal.w.y === from.y) {
      const was = pal.w
      this.placePal()
      const now = this.pal?.w
      if (now && (now.x !== from.x || now.y !== from.y) && Math.abs(now.x - was.x) + Math.abs(now.y - was.y) === 1) {
        this.pal = { c: pal.c, w: { ...now, fromX: was.x, fromY: was.y, t: 0, dir, steps: was.steps + 1 } }
      }
    }
  }

  /** A save is loading: whoever walks with Loin is placed with no door behind him that's a scene's tile. */
  private loading = false

  /** A ride or a fight just ended: a fade out straight after it is black at once (see step). */
  private snapDark = false

  /** Set when Loin is sent back: the tile he lands on runs no trigger. */
  private skipTrigger = false

  private startRide(id: string): void {
    const ride = RIDES[id]
    if (!ride) { this.step(); return }
    this.ride = { ride, done: 0, samples: [], line: null, lineFor: 0, queue: [], fury: 0, view: new RideView(ride), shownFor: 0, pass: 0, passTo: 0 }
    this.countdown = !ride.open && ride.minutes * 60 < COUNTDOWN_UNDER ? COUNTDOWN : 0
  }

  /** Closing the page on the road out past its stop: it counts as stopping there, so the minutes ridden are kept. */
  stopOpenRide(): boolean {
    const r = this.ride
    if (!r?.ride.open || r.done < r.ride.open.stopAfter * 60) return false
    this.finishRide()
    return true
  }

  /** Ends the story ride now: `well` true counts it as ridden well (the dev panel's skip). */
  finishRide(well?: boolean): void {
    const r = this.ride
    if (!r) return
    // (Chapter 8 round 13) a ride with no end that asks to be ridden a while (the chase) is over where he stopped
    // pedalling for good (pedalled, untilStopped): every judgement of it, and how long it was ridden for its good flag, from those
    // seconds only (Act I's road out and Chapter 7's shadow, which ask for no time, judged as they were)
    // (round 14) only the last stretch is the stop, and judged on the seconds he pedalled: no freewheel counts against him
    const cut = well === undefined && r.ride.open && r.ride.goodAfter ? pedalled(r.samples) : null
    const samples = cut ? cut.judged : r.samples
    const share = well === undefined ? rideShare(samples, r.ride) : well ? 1 : 0
    // what was really ridden, for the end card: the time on the clock (a skip counts the ride as written)
    const secs = well === undefined ? r.done : r.ride.open ? Math.max(r.done, r.ride.open.stopAfter * 60) : r.ride.minutes * 60
    const ridden = cut ? cut.seconds : secs
    this.flags = withRidden(this.flags, secs, r.ride.fury ? r.fury : 0)
    if (r.ride.open) this.flags = withRoadOut(this.flags, secs)
    this.flags.add(r.ride.flag)
    // (Chapter 8 round 1) an open ride counts as ridden well only once ridden as long as it asks (`goodAfter`)
    if (share >= r.ride.goodShare && (!r.ride.goodAfter || ridden >= r.ride.goodAfter * 60)) this.flags.add(r.ride.goodFlag)
    else this.flags.delete(r.ride.goodFlag)
    if (well === undefined && rodeOver(samples, r.ride)) this.flags.add(overFlag(r.ride))
    else this.flags.delete(overFlag(r.ride))
    // the dev panel's Finish badly counts as riding it too easy
    if (well === undefined ? rodeUnder(samples, r.ride) : !well) this.flags.add(underFlag(r.ride))
    else this.flags.delete(underFlag(r.ride))
    if (well === undefined && wentOver(samples, r.ride)) this.flags.add(aheadFlag(r.ride))
    else this.flags.delete(aheadFlag(r.ride))
    // (Chapter 8 round 4) paced, never out over the top early (the dev panel's skip counts as ridden as written)
    if (r.ride.evenFlag) {
      // (round 15) and only when he pedalled at all: a chase never ridden wasn't ridden with sense
      // (out over the top told from the seconds he pedalled, so a few seconds hard a minute is still out over the top)
      const early = cut ? cut.pushed : samples
      if (well === undefined && early.some((s) => s >= NO_POWER) && !surgedEarly(early)) this.flags.add(r.ride.evenFlag)
      else this.flags.delete(r.ride.evenFlag)
    }
    // (Chapter 8 round 16) never pedalled at all, sat to the clock or stopped (a skip counts as ridden as written: not still)
    if (r.ride.stillFlag) {
      if (well === undefined && !(cut ? cut.pushed : samples).some((s) => s >= NO_POWER)) this.flags.add(r.ride.stillFlag)
      else this.flags.delete(r.ride.stillFlag)
    }
    // (Chapter 8 extras) pedalled, but at a crawl the whole way (a skip counts as ridden as written: not a crawl)
    if (r.ride.crawlFlag) {
      if (well === undefined && crawled(cut ? cut.pushed : samples.filter((s) => s >= NO_POWER), r.ride)) this.flags.add(r.ride.crawlFlag)
      else this.flags.delete(r.ride.crawlFlag)
    }
    // (Chapter 8 round 9) stayed up to the end, not out hard and faded (a skip counts as ridden as written: neither)
    if (r.ride.keptFlag) {
      if (well === undefined && keptUp(samples, r.ride)) this.flags.add(r.ride.keptFlag)
      else this.flags.delete(r.ride.keptFlag)
    }
    // how often it went off the band each way, so a line can count it
    for (const f of [...this.flags]) if (isTimesFlag(r.ride, f)) this.flags.delete(f)
    if (well === undefined) for (const f of timesFlags(samples, r.ride)) this.flags.add(f)
    // (Chapter 8 round 6) the bracket's drags, judged on their own: sat up in, or sprinted
    for (const f of [...this.flags]) if (isDragFlag(r.ride, f)) this.flags.delete(f)
    if (well === undefined) for (const f of dragFlags(samples, r.ride)) this.flags.add(f)
    this.ride = null
    this.snapDark = true
    this.saveAfter(`${r.ride.id}.done`)
    this.carryOn(`${r.ride.id}.done`)
  }

  /** A ride or fight is over and its flags are set: save now, so closing the page in the scene after loses nothing. */
  private saveAfter(script: string): void {
    this.resumeId = SCRIPTS[script] ? script : null
    this.wantSave = true
  }

  /** After a ride or a fight: its own script first, then the rest of the script that started it. */
  private carryOn(after: string): void {
    const rest = this.run
    this.run = null
    this.beat = null
    if (rest) this.resume.push(rest)
    if (SCRIPTS[after]) this.runScript(after)
    else this.step()
    this.onChange()
  }

  /** Scripts waiting for the one running now to finish (a ride's or a fight's own script runs first). */
  private resume: Run[] = []

  /** An ask ridden in a fight counts toward the minutes ridden. */
  addRidden(seconds: number): void {
    this.flags = withRidden(this.flags, seconds)
  }

  private startFight(id: string, phase: 1 | 2): void {
    const screen = FightScreen.open(id, phase, this.flags, this.chapter, this)
    if (typeof screen === 'string') {
      // nobody to fight with (no pets yet): the story goes on as if it was lost
      this.flags.add(phase === 1 ? `${id}.p1.lost` : `${id}.lost`)
      this.saveAfter(FightScreen.afterScript(id, phase))
      this.carryOn(FightScreen.afterScript(id, phase))
      return
    }
    this.fight = screen
  }

  /** Ends the fight now: the dev panel's skip, or the fight's own end. */
  finishFight(win?: boolean): void {
    const f = this.fight
    if (!f) return
    const out = f.result(win)
    for (const x of out.unset) this.flags.delete(x)
    for (const x of out.set) this.flags.add(x)
    this.fight = null
    this.snapDark = true
    this.saveAfter(out.after)
    this.carryOn(out.after)
  }

  /** (Chapter 8 round 11) Which way Loin stepped onto this tile: from the tile he came from, else the way he faces. */
  private cameGoing(x: number, y: number): Dir {
    const c = this.cameFrom
    if (c && Math.abs(c.x - x) + Math.abs(c.y - y) === 1) return c.x < x ? 'right' : c.x > x ? 'left' : c.y < y ? 'down' : 'up'
    return this.player.dir
  }

  private checkTriggers(): void {
    if (this.skipTrigger) { this.skipTrigger = false; return }
    const { x, y } = this.player
    const wp = this.map.warps.find((w) => w.x === x && w.y === y)
    const trig = (this.map.triggers ?? []).find((t) => t.x === x && t.y === y && holds(this.flags, t.when) && !(t.once && this.flags.has(`seen:${this.map.id}:${x},${y}`)) && (!t.going || this.cameGoing(x, y) === t.going))
    if (trig) {
      if (trig.once) this.flags.add(`seen:${this.map.id}:${x},${y}`)
      if (!this.run && SCRIPTS[trig.script]) this.keepSceneStart(trig.script)
      this.runScript(trig.script)
      return
    }
    if (wp) {
      this.fade = 0.2
      this.enter(wp.to)
      const then = wp.arrive
      if (then && !this.run && holds(this.flags, then.when) && SCRIPTS[then.script]) this.runScript(then.script)
    }
  }

  /**
   * A scene keeps the save as it stood when it began, with the scene to play again and the people there for it: a
   * scene a trigger starts, and a new chapter or the night started from a talk (saved at once, so closing the page in
   * it brings it back from its first line).
   */
  private keepSceneStart(script: string): void {
    const cast: CastSpot[] = this.actors.map((a) => ({ id: a.npc.id, x: a.w.x, y: a.w.y, dir: a.w.dir }))
    const { x, y, dir } = this.player
    const from = this.cameFrom ? { from: { x: this.cameFrom.x, y: this.cameFrom.y } } : {}
    this.sceneStart = { v: 1, chapter: this.chapter, map: this.map.id, x, y, dir, flags: [...this.flags], at: Date.now(), resume: script, cast, ...from }
    // saved at once, whether a scene is going (a scene run inside one) or about to start (a trigger's)
    this.wantSave = true
  }

  /** Whose lines Loin has heard since he came onto this map, so a second talk can move on. */
  private talked = new Set<string>()
  /** Whether the last Z across a desk read the desk, not whoever sits behind it (they take turns). */
  private acrossDesk = true

  private interact(): void {
    const [ax, ay] = ahead(this.player.x, this.player.y, this.player.dir)
    // someone sat behind a desk (Fell) answers across it: the desk ahead, and them the far side of it
    const [bx, by] = ahead(ax, ay, this.player.dir)
    const near = this.actors.find((a) => a.w.x === ax && a.w.y === ay)
    // (or behind the next tile of the same counter along: Wenna answers from anywhere along her bar's front)
    const counter = tileAt(this.map, ax, ay)?.art
    const along = (k: number) => k === 0 || (tileAt(this.map, ax + k, ay)?.art === counter && !this.walkable(ax + k, ay))
    let actor = near ?? (!this.walkable(ax, ay) ? this.actors.find((a) => a.npc.across && a.w.y === by && Math.abs(a.w.x - bx) <= 1 && along(a.w.x - bx)) : undefined)
    // across a desk, every other Z reads the desk itself, so its own lines are never out of reach
    if (actor && !near) {
      const deskSays = (this.map.things ?? []).some((t) => t.x === ax && t.y === ay && pick(t.talk, this.flags))
      this.acrossDesk = deskSays && !this.acrossDesk
      if (this.acrossDesk) actor = undefined
    }
    if (actor) {
      const rule = pick(actor.npc.talk, this.flags)
      if (!rule) return
      const back: Record<Dir, Dir> = { down: 'up', up: 'down', left: 'right', right: 'left' }
      // (Brannock stays as he stands, his hand on the chain; Gristle turns to look, and the chain follows his collar)
      if (!actor.npc.keepsFacing) actor.w = { ...actor.w, dir: back[this.player.dir] }
      actor.idleFor = 4
      // talked to again on the same visit: their second line, where they have one (`<script>.twice`)
      const twice = `${rule.script}.twice`
      // someone who keeps facing their work (Fell at his desk), talked to from behind (Loin facing the way they face):
      // their line for that, where they have one
      const fromBehind = actor.npc.keepsFacing && !!near && actor.w.dir === this.player.dir && SCRIPTS[`${rule.script}.behind`]
      const said = fromBehind ? `${rule.script}.behind` : this.talked.has(rule.script) && SCRIPTS[twice] ? twice : rule.script
      this.talked.add(rule.script)
      this.runScript(said)
      this.talkRun = !!this.run
      return
    }
    if (this.pal && this.pal.w.x === ax && this.pal.w.y === ay && !(ax === this.player.x && ay === this.player.y)) {
      const rule = pick(this.pal.c.talk, withPlace(this.flags, this.map.id))
      if (rule) this.talkToPal(rule.script)
      return
    }
    // a wide thing (the tricycle) answers from either end too, as its middle tile
    const wide = this.decorShown().find((d) => d.block && covers(d, ax, ay))
    const thing = (this.map.things ?? []).find((t) => t.x === ax && t.y === ay && pick(t.talk, this.flags)) ??
      (wide ? (this.map.things ?? []).find((t) => t.x === wide.x && t.y === wide.y) : undefined)
    const rule = thing && pick(thing.talk, this.flags)
    if (rule) { this.runScript(rule.script); this.talkRun = !!this.run; return }
    // Gristle, a length off the way Loin faces with nothing between, or a corner off on that side: Z is for him (the
    // faced tile's own person or thing, above, wins; a wall or anything in the way, and he's not who it's for)
    const g = this.pal?.c.who === 'gristle' ? this.pal : null
    // (on his way somewhere, where he's going counts too: a Z as he comes round to where Loin faces still reaches him)
    const bound = this.palRoute[this.palRoute.length - 1]
    if (g && (this.facesGristleAt(g.w.x, g.w.y) || (!!bound && this.facesGristleAt(bound[0], bound[1])))) {
      const rule = pick(g.c.talk, withPlace(this.flags, this.map.id))
      if (rule) { this.talkToPal(rule.script); return }
    }
    // nothing ahead: what he's standing on (the marigolds), then Pip beside him, then where to go
    const under = (this.map.things ?? []).find((t) => t.x === this.player.x && t.y === this.player.y)
    const own = under && pick(under.talk, this.flags)
    if (own) { this.runScript(own.script); return }
    // (Pip beside him; Gristle only ever as above, when Loin faces him)
    const p = this.pal?.c.who === 'gristle' ? null : this.pal
    // Pip answers for nobody: with someone just by the tile he faces, a Z meant for them gets the hint, not her
    const meant = this.actors.some((a) => Math.abs(a.w.x - ax) + Math.abs(a.w.y - ay) <= 1)
    const off = p ? Math.abs(p.w.x - this.player.x) + Math.abs(p.w.y - this.player.y) : 9
    // (and not straight after the picture changes hands, nor one of a mash: a Z still pressed from the film, or kept on
    // after her box closed, is for nobody; film round 9)
    if (p && !meant && off <= 1 && palPastHandoff(this.time, this.handAt, this.zGap, this.palSettled)) {
      const said = pick(p.c.talk, withPlace(this.flags, this.map.id))
      if (said) { this.talkToPal(said.script); return }
    }
    this.showHint()
  }

  /** Whoever walks with Loin, talked to: their second line on any later talk at the same stage (`<script>.twice`). */
  private talkToPal(script: string): void {
    this.talkedOff = this.pal?.c.who === 'gristle'
    const twice = `${script}.twice`
    const said = this.palTalked.has(script) && SCRIPTS[twice] ? twice : script
    this.palTalked.add(script)
    this.runScript(said)
    this.talkRun = !!this.run
  }

  /**
   * What Loin has said to whoever walks with him, by script: kept from map to map (they come with him), so a stage's
   * first line is said once, and every talk after it is the second.
   */
  private palTalked = new Set<string>()

  update(dt: number, input: Input): void {
    this.time += dt
    this.lastDt = dt
    // how long since the Z before this one: a mash is many presses close together, and never picks a choice
    const sinceLast = input.act ? this.time - this.lastAct : Infinity
    // the hand-off's mash is over once Z is let be for a moment: every press after that talks to Pip (film round 10)
    if (!this.palSettled && palSettles(this.time, this.handAt, this.time - this.lastAct)) this.palSettled = true
    if (input.act) { this.lastAct = this.time; this.zGap = sinceLast }
    if (this.title) return this.updateTitle(input)
    this.fade += Math.sign(this.fadeTo - this.fade) * Math.min(Math.abs(this.fadeTo - this.fade), dt * 2.5)
    this.shakeFor = Math.max(0, this.shakeFor - dt)
    this.savedFor = Math.max(0, this.savedFor - dt)
    this.hintDt = dt
    if (this.hint) { this.hint.for -= dt; if (this.hint.for <= 0 || this.beat) this.hint = null }
    this.paintAhead()
    for (const l of this.leaving) l.for -= dt
    for (const a of this.actors) if (a.appear) a.appear = Math.max(0, a.appear - dt)
    this.leaving = this.leaving.filter((l) => l.for > 0)
    if (this.ended) {
      if (input.act && this.time - this.beatAt > 1.5) {
        // on into Act II where it's built, otherwise back to the title
        if (SCRIPTS['c5.open'] && !this.flags.has('c5')) { this.ended = null; this.runScript('c5.open') } else this.showTitle(this.save())
      }
      return
    }
    if (this.card) {
      this.card.for -= dt
      if (this.card.for <= 0 || (input.act && this.card.for < 2.5)) { this.card = null; this.step() }
      return
    }
    if (this.ride) return this.updateRide(dt, input)
    if (this.fight) {
      this.fight.update(dt, input)
      if (this.fight.done) this.finishFight()
      return
    }
    this.walkRoutes(dt)
    this.stage?.update(dt)
    if (this.beat) {
      const b = this.beat
      // (something come down where Gristle stands, a shelf's heap as Loin reads it: he walks off it at once, scene or not)
      if (this.gristleOffBlocked()) this.palOffBlocked = true
      if (this.palOffBlocked && this.pal && !(this.talkRun && this.pal.c.who === 'gristle')) {
        this.pal.w = advance(this.pal.w, dt)
        if (!isWalking(this.pal.w)) this.palOffBlocked = false
      }
      // a talk Loin started: Gristle, come to rest pressed against someone, goes on to a clear place while it's up
      // (only that: he keeps his place by Loin otherwise until the talk's over)
      if (this.talkRun && this.pal?.c.who === 'gristle' && (b.kind === 'say' || b.kind === 'narrate' || b.kind === 'choice')) {
        this.pal.w = advance(this.pal.w, dt)
        this.gristleKeepsOff(dt, true)
      }
      if (b.kind === 'fade') { if (Math.abs(this.fade - this.fadeTo) < 0.01) { this.handAt = this.time; this.palSettled = false; this.step() } return }
      // a held moment with no box: Z can't pass it early, so a key mashed through the line before doesn't skip it
      if (b.kind === 'wait') { if (this.time - this.beatAt >= b.seconds && !(b.walks && this.actors.some((a) => a.route))) this.step(); return }
      // someone walking in a scene, a tile at a time, through whatever's there (nobody else moves meanwhile)
      if (b.kind === 'walk') { this.walkOn(b, dt); return }
      // an act in the barn: the script goes on once it's played out
      if (b.kind === 'act') {
        const st = this.stage
        if (!st) { this.step(); return }
        if (!this.actOn) { if (st.busy) return; st.play(b.id); this.actOn = true }
        // the script goes on to the act's line once the act reaches the moment the line names
        if (st.busy && st.where.t < cueOf(b.id)) return
        this.step()
        return
      }
      if ((b.kind === 'say' || b.kind === 'narrate') && this.stage) {
        // a subtitle over the film: on by itself once it's been read (Z hurries it), but a section's last waits for Z
        const up = this.time - this.beatAt
        // (film round 4: Z takes the line off, but the cut to the next section waits for the act under it to finish)
        if (this.subBreak && !this.more.length) {
          if (input.act && up >= 0.6 && pastHandoff(this.time, this.handAt)) this.breakGone = true
          if (breakGoesOn(this.stage, this.breakGone)) { this.breakGone = false; this.nextLine() }
          return
        }
        // (film round 5: Z takes an ordinary line off, and what follows still waits for its moment in the act)
        if (input.act && up >= 0.5 && pastHandoff(this.time, this.handAt)) this.breakGone = true
        if (lineGoesOn(this.stage, up, readSeconds(b.text), this.breakGone)) this.nextLine()
        return
      }
      if (b.kind === 'say' || b.kind === 'narrate') {
        // (film round 6: a Z mashed through the hand-off, a fade or the film going, never passes the line after it)
        const z = input.act && pastHandoff(this.time, this.handAt)
        this.shown += dt * 45
        if (this.shown >= b.text.length && this.typedAt < 0) this.typedAt = this.time
        // the night is held: every line types out and stays a moment before it can be passed
        if (this.closeup || this.still || this.stage) { if (z && this.typedAt >= 0 && this.time - this.typedAt >= 0.4) this.nextLine(); return }
        if (z) { if (this.shown < b.text.length) this.shown = b.text.length; else this.nextLine() }
        return
      }
      if (b.kind === 'choice') {
        if (input.up) this.choice = (this.choice + b.options.length - 1) % b.options.length
        if (input.down) this.choice = (this.choice + 1) % b.options.length
        // a press still held from the line before, or a key mashed through it, never picks an option
        const ready = this.time - this.beatAt >= CHOICE_GUARD
        if (ready && input.cancel && this.run && b.cancel !== null) { this.run = answer(this.run, b.cancel); this.step(); return }
        if (ready && input.act && sinceLast >= CHOICE_GUARD && this.run) { this.run = answer(this.run, this.choice); this.step() }
        return
      }
      return
    }
    // walking
    const was = isWalking(this.player)
    this.player = advance(this.player, dt)
    if (this.pal) this.pal.w = advance(this.pal.w, dt)
    this.palOffBlocked = false
    this.gristleOffBlocked()
    this.gristleKeepsOff(dt)
    // walked off from someone and back is a new visit: their first line again (`newVisitAfter`)
    for (const a of this.actors) {
      const n = a.npc.newVisitAfter
      if (n !== undefined && Math.abs(a.w.x - this.player.x) + Math.abs(a.w.y - this.player.y) > n) for (const r of a.npc.talk) this.talked.delete(r.script)
    }
    if (was && !isWalking(this.player)) { this.checkTriggers(); if (this.beat || this.run) return }
    if (!isWalking(this.player)) {
      // a Z mashed through the last line doesn't start the same talk again
      if (input.act && this.time - this.sceneEndedAt > 0.3 && pastHandoff(this.time, this.handAt)) return this.interact()
      // a direction held through a door waits a moment, so holding Left into a map doesn't walk straight back out
      const held = !!input.dir && !input.fresh && this.time - this.warpedAt < 0.22
      // X with nothing to say no to: where to go next, again
      if (input.cancel) this.showHint()
      if (input.fresh) this.pressedAt = this.time
      // a tap turns on the spot: after turning, the key has to be held a moment before Loin walks
      const tapping = !input.fresh && this.time - this.turnedAt < TAP
      if (input.dir && !held && !tapping) {
        const before = this.player
        // a tap toward Pip turns to her, so she can be talked to; holding the key walks on and she hops round
        const pal = this.pal
        const palAt = (x: number, y: number) => !!pal && this.time - this.pressedAt < TAP && pal.w.x === x && pal.w.y === y && !(x === before.x && y === before.y)
        // (Gristle mid-step keeps both the tile he's leaving and the one he's going to until he's there: Loin never
        // walks into him)
        const leaving = (x: number, y: number) => !!pal && pal.c.who === 'gristle' && isWalking(pal.w) &&
          ((pal.w.fromX === x && pal.w.fromY === y) || (pal.w.x === x && pal.w.y === y))
        // walking back into Gristle: he makes way, a step aside while Loin waits for him, or backing off ahead as Loin
        // comes on; nowhere to go, Loin stays (never through each other)
        const [ix, iy] = ahead(before.x, before.y, input.dir)
        let gWay = pal && pal.c.who === 'gristle' && !isWalking(pal.w) && pal.w.x === ix && pal.w.y === iy && !palAt(ix, iy) &&
          !(input.fresh && before.dir !== input.dir) && free(this.map, ix, iy, (x, y) => this.taken(x, y)) ? this.gristleWay(input.dir) : undefined
        if (gWay?.aside) this.gristleGo(gWay.to, input.dir)
        // (on a way off the map or a scene's tile with nowhere to make way to, he and Loin swap: Loin steps through and
        // Gristle takes the tile Loin left, so turning straight round at an edge never meets an invisible wall)
        const swap = gWay === null && !!pal && [...this.map.warps, ...(this.map.triggers ?? [])].some((t) => t.x === ix && t.y === iy)
        if (swap && pal) { this.gristleGo([before.x, before.y], input.dir); gWay = undefined }
        const blocked = (x: number, y: number) => (!swap && leaving(x, y)) || (gWay !== undefined && (gWay === null || gWay.aside) && x === ix && y === iy)
        this.player = tryStep(this.player, input.dir, this.map, (x, y) => this.taken(x, y) || palAt(x, y) || blocked(x, y), input.fresh)
        if (input.fresh && !isWalking(this.player) && this.player.dir !== before.dir) this.turnedAt = this.time
        if (isWalking(this.player)) {
          this.cameFrom = { x: before.x, y: before.y }
          // (walking on toward Gristle with a tile between them, he starts making way now, aside, so he's off the tile
          // ahead by the time Loin is next to it: never stood in Loin's face, his head on Loin's crown, for a moment)
          const [gx, gy] = ahead(ix, iy, input.dir)
          if (pal && pal.c.who === 'gristle' && !isWalking(pal.w) && pal.w.x === gx && pal.w.y === gy) {
            const early = this.gristleWay(input.dir)
            if (early?.aside) this.gristleGo(early.to, input.dir)
          }
          this.palFollow(before.x, before.y)
        }
      }
    }
    // the people on the map wander about at home
    for (const a of this.actors) {
      if (a.route) continue
      a.w = advance(a.w, dt, 2.5)
      if (isWalking(a.w) || !a.npc.wander) continue
      a.idleFor -= dt
      if (a.idleFor > 0) continue
      a.idleFor = 1.5 + Math.random() * 3
      // nobody steps off as Loin comes up to talk: within two tiles of him, a wanderer holds still
      if (Math.abs(a.w.x - this.player.x) + Math.abs(a.w.y - this.player.y) <= 2) continue
      const dirs: Dir[] = ['down', 'left', 'up', 'right']
      const d = dirs[Math.floor(Math.random() * 4)] ?? 'down'
      const [nx, ny] = ahead(a.w.x, a.w.y, d)
      // (never wandering up against Gristle where he's come to rest: he'd only have to move off them again)
      const kept = (a.npc.keepOff ?? []).some(([kx, ky]) => kx === nx && ky === ny) ||
        (this.pal?.c.who === 'gristle' && crowds({ x: nx, y: ny }, this.pal.w.x, this.pal.w.y))
      if (Math.abs(nx - a.npc.x) > a.npc.wander || Math.abs(ny - a.npc.y) > a.npc.wander || this.nearDoor(nx, ny) || kept) { a.w = { ...a.w, dir: d }; continue }
      a.w = tryStep(a.w, d, this.map, (x, y) => this.taken(x, y, a), false)
    }
  }

  /** Steps left of a scene's walk, as it goes. */
  private walkLeft: Dir[] | null = null

  /** Loin stepping out of a scene walker's way, before they set off. */
  private makingWay = false

  /**
   * Loin steps a tile out of someone's way, still facing as he was: back the way he came first, else any free tile
   * beside him but theirs, Pip's last (she hops up onto his shoulder, never onto the tile he left: that's where
   * they're going). Nowhere free: he stays, and they go from where they are. Whether he moved.
   */
  private makeWay(a: Actor): boolean {
    const p = this.player, pal = this.pal
    const isPal = (x: number, y: number) => !!pal && pal.w.x === x && pal.w.y === y
    const free = (x: number, y: number) => !!tileAt(this.map, x, y)?.walk && !(a.w.x === x && a.w.y === y) &&
      !this.actors.some((o) => o.w.x === x && o.w.y === y) && !this.map.warps.some((w) => w.x === x && w.y === y) &&
      !this.decorShown().some((d) => d.block && covers(d, x, y))
    const tries: (readonly [number, number])[] = [...(this.cameFrom ? [[this.cameFrom.x, this.cameFrom.y] as const] : []),
      ...(['down', 'left', 'right', 'up'] as const).map((d) => ahead(p.x, p.y, d))]
      .filter(([x, y]) => Math.abs(x - p.x) + Math.abs(y - p.y) === 1 && free(x, y))
    const to = tries.find(([x, y]) => !isPal(x, y)) ?? tries[0]
    if (!to) return false
    this.player = { x: to[0], y: to[1], fromX: p.x, fromY: p.y, t: 0, dir: p.dir, steps: p.steps + 1 }
    this.cameFrom = null
    if (pal && isPal(to[0], to[1])) pal.w = standing(to[0], to[1], p.dir)
    return true
  }

  private walkOn(b: Extract<Beat, { kind: 'walk' }>, dt: number): void {
    if (b.who === 'loin') { this.walkLoin(b, dt); return }
    if (b.who === 'pal') { this.walkPal(b, dt); return }
    const a = this.actors.find((x) => x.npc.id === b.who)
    if (!a) { this.walkLeft = null; this.step(); return }
    if (!this.walkLeft) {
      // Loin standing where they're going out (Dot's doorstep): he steps out of the way first, then they go
      if (!this.makingWay && b.off && b.to?.some(([x, y]) => x === this.player.x && y === this.player.y)) this.makingWay = this.makeWay(a)
      if (this.makingWay) {
        this.player = advance(this.player, dt)
        if (isWalking(this.player)) return
        this.makingWay = false
      }
      this.walkLeft = this.routeFor(a, b)
    }
    a.w = advance(a.w, dt, SCENE_WALK)
    if (isWalking(a.w)) return
    const d = this.walkLeft.shift()
    if (!d) {
      this.walkLeft = null
      // (where they got to, when it's one of the places and the scene keeps it: the door guard's seat, for his hat)
      if (b.marks && b.to?.some(([x, y]) => x === a.w.x && y === a.w.y)) {
        const mark = `${b.marks}.${a.w.x}`
        this.flags = new Set([...this.flags, mark])
        if (this.run) this.run = { ...this.run, flags: new Set([...this.run.flags, mark]) }
      }
      a.off = b.off
      a.toward = b.toward
      a.facing = b.facing
      this.arrive(a)
      this.step()
      return
    }
    const [nx, ny] = ahead(a.w.x, a.w.y, d)
    a.w = { x: nx, y: ny, fromX: a.w.x, fromY: a.w.y, t: 0, dir: wheeledDir(a, d), steps: a.w.steps + 1 }
  }

  /**
   * (Chapter 6 round 4) whoever walks with Loin, walked by the scene along its path (Gristle making way at the crosses),
   * at a walk, turning as it says at the end; nobody walks with him: nothing.
   */
  private walkPal(b: Extract<Beat, { kind: 'walk' }>, dt: number): void {
    const p = this.pal
    if (!p) { this.walkLeft = null; this.step(); return }
    // (Chapter 7 round 2) or the shortest way to the first of its places that's clear of Loin and everyone, when it has
    // some (Gristle stood back from the Gloamwood gate, wherever he'd come to rest)
    if (!this.walkLeft) {
      const me = this.player
      const taken = (x: number, y: number) => (me.x === x && me.y === y) || this.actors.some((o) => o.w.x === x && o.w.y === y) || this.decorShown().some((d) => d.block && covers(d, x, y))
      this.walkLeft = b.to ? [...(routeTo(this.map, p.w.x, p.w.y, b.to, taken) ?? []), ...b.path] : [...b.path]
    }
    p.w = advance(p.w, dt, SCENE_WALK)
    if (isWalking(p.w)) return
    const d = this.walkLeft.shift()
    if (!d) {
      this.walkLeft = null
      if (b.facing) p.w = { ...p.w, dir: b.facing }
      this.palTrail = []; this.palRoute = []; this.palHeld = false
      this.step()
      return
    }
    const [nx, ny] = ahead(p.w.x, p.w.y, d)
    p.w = { x: nx, y: ny, fromX: p.w.x, fromY: p.w.y, t: 0, dir: d, steps: p.w.steps + 1 }
  }

  /**
   * Loin walked by the scene (across the counting house to Fell's desk, then to the shelves): the shortest way to the
   * first of its places he can reach, round whoever's standing and whatever's in the way, at his own pace, with whoever
   * walks with him following as they do when he walks. Then he turns to whoever he came to, or the way it says.
   */
  private walkLoin(b: Extract<Beat, { kind: 'walk' }>, dt: number): void {
    if (!this.walkLeft) {
      const taken = (x: number, y: number) => this.actors.some((o) => o.w.x === x && o.w.y === y) || this.decorShown().some((d) => d.block && covers(d, x, y))
      this.walkLeft = b.to ? [...(routeTo(this.map, this.player.x, this.player.y, b.to, taken) ?? []), ...b.path] : [...b.path]
    }
    this.player = advance(this.player, dt)
    if (this.pal) this.pal.w = advance(this.pal.w, dt)
    if (isWalking(this.player)) return
    const d = this.walkLeft.shift()
    if (!d) {
      this.walkLeft = null
      const t = b.toward ? this.actors.find((x) => x.npc.id === b.toward) : undefined
      const dx = t ? t.w.x - this.player.x : 0, dy = t ? t.w.y - this.player.y : 0
      const dir: Dir = t ? (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up') : b.facing ?? this.player.dir
      this.player = { ...this.player, dir }
      this.step()
      return
    }
    const before = this.player
    const [nx, ny] = ahead(before.x, before.y, d)
    this.player = { x: nx, y: ny, fromX: before.x, fromY: before.y, t: 0, dir: d, steps: before.steps + 1 }
    this.cameFrom = { x: before.x, y: before.y }
    this.palFollow(before.x, before.y)
  }

  /**
   * The way a scene's walk goes: its own path, or the shortest way to the first of its places that's free, round Loin,
   * Pip, whoever's standing and whatever's in the way. Nowhere to go: no steps.
   */
  private routeFor(a: Actor, b: Extract<Beat, { kind: 'walk' }>): Dir[] {
    if (b.near) return this.routeNear(a, b.near)
    if (!b.to) return [...b.path]
    const pal = this.pal
    // coming at Loin, never along the row under or over him (his head over Loin's belly): he stops short of it instead
    // (Act II; Act I's walks are signed off)
    const me = this.player
    const across = b.toward === 'loin' && this.flags.has('c5') ? (x: number, y: number) => x === me.x && Math.abs(y - me.y) === 1 : () => false
    const taken = (x: number, y: number) => (me.x === x && me.y === y) || across(x, y) || (!!pal && pal.w.x === x && pal.w.y === y) ||
      this.actors.some((o) => o !== a && o.w.x === x && o.w.y === y) || this.decorShown().some((d) => d.block && covers(d, x, y))
    // (sitting down out of the way: only where nobody's a tile off, Loin, whoever walks with him, or anyone else)
    const others = [me, ...(pal ? [pal.w] : []), ...this.actors.filter((o) => o !== a).map((o) => o.w)]
    // (sitting down: the nearest place by walking, never across a tile right next to Loin or whoever walks with him, a
    // place a corner off someone only over a long way round; none of those, the first clear one as before)
    const nextTo = (x: number, y: number) => [me, ...(pal ? [pal.w] : [])].some((o) => Math.abs(x - o.x) + Math.abs(y - o.y) === 1)
    const way = (b.apart ? sitRoute(this.map, a.w.x, a.w.y, b.to, others, taken, nextTo) : null) ??
      routeTo(this.map, a.w.x, a.w.y, b.apart ? clearOf(b.to, others) : b.to, taken)
    if (!way) return []
    // a way out that crosses another of the places first ends there: out of the first door tile reached, never along
    // the doorway to the other one (only for a way out: someone going to a free side goes to the one asked for)
    if (!b.off) return [...way, ...b.path]
    let x = a.w.x, y = a.w.y
    for (let i = 0; i < way.length; i++) {
      const [nx, ny] = ahead(x, y, way[i]!)
      x = nx; y = ny
      if (b.to.some(([tx, ty]) => tx === x && ty === y)) return [...way.slice(0, i + 1), ...b.path]
    }
    return [...way, ...b.path]
  }

  /**
   * (Chapter 8 round 2) `near`: to a free tile beside Loin or whoever walks with him, wherever they've ended up, the one
   * behind them first, then their sides, then in front; round everyone else. Nobody can stand in the way of it: with no
   * clear way round, the way straight through Loin and Gristle, as a whippet goes through legs.
   */
  private routeNear(a: Actor, near: 'loin' | 'pal'): Dir[] {
    const pal = this.pal
    const at = near === 'pal' && pal ? pal.w : this.player
    const me = this.player
    const behind: Record<Dir, [number, number]> = { left: [1, 0], right: [-1, 0], up: [0, 1], down: [0, -1] }
    const [bx, by] = behind[at.dir]
    const sides: [number, number][] = bx ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]]
    const spots = ([[bx, by], ...sides, [-bx, -by]] as [number, number][]).map(([dx, dy]) => [at.x + dx, at.y + dy] as const)
    const block = (x: number, y: number) => this.actors.some((o) => o !== a && o.w.x === x && o.w.y === y) || this.decorShown().some((d) => d.block && covers(d, x, y))
    const strict = (x: number, y: number) => block(x, y) || (me.x === x && me.y === y) || (!!pal && pal.w.x === x && pal.w.y === y)
    return routeTo(this.map, a.w.x, a.w.y, spots, strict) ?? routeTo(this.map, a.w.x, a.w.y, spots.filter(([x, y]) => !strict(x, y)), block) ?? []
  }

  /** At the end of a scene's walk: they turn to whoever they came to, or leave (`off`). */
  private arrive(a: Actor): void {
    const off = a.off, toward = a.toward, facing = a.facing
    delete a.route; delete a.off; delete a.toward; delete a.facing
    if (off) { this.leaveNow(a); return }
    // (Chapter 8 round 3) the way the walk says to end facing, from Chapter 8 on (earlier staging is signed off)
    if (facing && !toward && this.flags.has('c8')) { a.w = { ...a.w, dir: facing }; return }
    // toward Loin by name (and he turns to them: Marjoram round the bike for the kiss), or anyone on the map by id
    const t = toward === 'loin' ? { w: this.player } : toward ? this.actors.find((x) => x.npc.id === toward) : undefined
    if (t) {
      const dx = t.w.x - a.w.x, dy = t.w.y - a.w.y
      // (a corner off them in Act II, they turn side on to them, never up past them at whoever's beyond: the rider
      // stopped a corner below Loin looks at Loin, not up at Brannock)
      const sideways = Math.abs(dx) > Math.abs(dy) || (dx !== 0 && Math.abs(dx) === Math.abs(dy) && this.flags.has('c5'))
      const dir: Dir = sideways ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : dy < 0 ? 'up' : a.w.dir
      a.w = { ...a.w, dir }
      const back: Record<Dir, Dir> = { down: 'up', up: 'down', left: 'right', right: 'left' }
      if (toward === 'loin') this.player = { ...this.player, dir: back[dir] }
    }
  }

  /** Someone goes: they fade out where they stand. */
  private leaveNow(a: Actor): void {
    this.actors = this.actors.filter((x) => x !== a)
    // (gone already, in under Gloamwood's oaks: nothing left to fade)
    if (this.map.deep && tileAt(this.map, a.w.x, a.w.y)?.walk === false) return
    this.leaving.push({ who: a.as ?? a.npc.who, w: a.w, for: 0.5 })
  }

  /** Walks the scene didn't wait for, a step at a time, at a scene's pace. */
  private walkRoutes(dt: number): void {
    for (const a of [...this.actors]) {
      if (!a.route) continue
      a.w = advance(a.w, dt, SCENE_WALK)
      if (isWalking(a.w)) continue
      const d = a.route.shift()
      if (!d) { this.arrive(a); continue }
      const [nx, ny] = ahead(a.w.x, a.w.y, d)
      a.was = a.w.dir
      // (Chapter 7 round 4) a sooted bike wheeled up or down the map stays side on, as it's pushed beside its rider,
      // never turned face on into a black T
      a.w = { x: nx, y: ny, fromX: a.w.x, fromY: a.w.y, t: 0, dir: wheeledDir(a, d), steps: a.w.steps + 1 }
    }
  }

  /**
   * Gristle keeps a length off. Loin coming back up to him and staying, he waits a moment (longer while Loin faces him,
   * to be talked to), then steps off a tile, straight away from him or else to one side, still looking at him, so
   * there's a clear tile between them and he stands in full view. Talked to, he takes the length back at once. Stood
   * still near Loin a moment, he turns to look at him, and keeps looking whichever way still points at him.
   */
  private gristleKeepsOff(dt: number, talking = false): void {
    const p = this.pal, me = this.player
    if (!p || p.c.who !== 'gristle' || isWalking(me) || isWalking(p.w) || this.palHeld) { this.closeFor = 0; this.stillFor = 0; return }
    const dx = p.w.x - me.x, dy = p.w.y - me.y
    const off = Math.abs(dx) + Math.abs(dy)
    if (off === 0) { this.closeFor = 0; this.stillFor = 0; this.talkedOff = false; return }
    if (off > 2) { this.closeFor = 0; this.talkedOff = false }
    this.stillFor += dt
    // settled straight under someone standing (Hollis on his step), his mane would be over their boots; straight over
    // them, he'd be behind them, only his mane over their head (Ned at his stall); beside them, his tusk in their snout
    // (Bryn at her door): after a moment he moves a tile to where nobody stands over, under or beside him, a length or
    // so off Loin, wherever he came to rest
    // (Chapter 8 round 5) and never at rest in the row over anyone standing, a corner over them included: a tall head
    // comes up into that row, and he (and Squall at his side) would sit over it, or between two of them (the held cart)
    const overHeads = (x: number, y: number) => this.actors.some((a) => !isWalking(a.w) && !isLow(a.as ?? a.npc.who) && Math.abs(a.w.x - x) <= 1 && a.w.y === y + 1)
    const near = (x: number, y: number) => this.crowded(x, y) || overHeads(x, y)
    const okTo = (x: number, y: number) => !!tileAt(this.map, x, y)?.walk && !this.taken(x, y) && !near(x, y) &&
      ![...this.map.warps, ...(this.map.triggers ?? [])].some((t) => t.x === x && t.y === y)
    const gap = (x: number, y: number) => Math.abs(x - me.x) + Math.abs(y - me.y)
    // (eyes on Loin as he goes, as when he backs off; on a longer way round, the way he walks: settleFacing)
    const goTo = (to: readonly [number, number]) => {
      this.palPressed = false
      const to1 = { x: to[0], y: to[1] }
      const dir = settleFacing(this.palRouteLong ? SETTLE_BACKS + 1 : 1, p.w, to1, me)
      p.w = { x: to[0], y: to[1], fromX: p.w.x, fromY: p.w.y, t: 0, dir, steps: p.w.steps + 1 }
      this.palTrail = []
      this.stillFor = 0
    }
    const round = (['up', 'down', 'left', 'right'] as const).map((d) => ahead(p.w.x, p.w.y, d))
    // on his way to a clear place: the next step at once, no pause between
    const onWay = this.palRoute.shift()
    if (onWay) {
      if (okTo(onWay[0], onWay[1]) || (this.palRoute.length && this.passable(onWay[0], onWay[1]))) { goTo(onWay); return }
      this.palRoute = []
    }
    // (there at the end of a longer way round: he turns to Loin, at once where he's a length off or nearer, as he'd
    // look at him anyway; further off, straight at him)
    if (this.palRouteLong) {
      this.palRouteLong = false
      if (off > 2) p.w = { ...p.w, dir: eyesOn(p.w, me) }
      else this.stillFor = Math.max(this.stillFor, WITH_LOOK)
    }
    // (he goes straight to a place a length off Loin and clear of everyone, two steps in one go where that's what it
    // takes, never out a tile and then back in; in a talk Loin started, at once, so he's never stood in someone through it)
    // (a tile off Loin as well: pressed against someone always wins over being faced, so he never stands in Corin's
    // arm for as long as Loin faces him; not in a talk, though, where he keeps his place by Loin until it's over)
    // (with only a long way off them, beyond SETTLE_FAR, he sets off sooner: SETTLE_LONG_WAIT, not WITH_STEP_OFF)
    // (made way onto a tile against someone, the only one there was: on to a clear place at once, palPressed)
    // (Chapter 8 round 4) come to rest straight over someone standing, their head is drawn over his body and he wears
    // them as a hat (the carter on the heath): on at once, as if pressed, with none of the usual wait
    const overHead = overHeads(p.w.x, p.w.y)
    const pressed = (this.palPressed && near(p.w.x, p.w.y)) || overHead
    if ((off >= 2 || !talking) && (talking || pressed || this.stillFor >= SETTLE_LONG_WAIT) && near(p.w.x, p.w.y)) {
      // (two steps where that's enough; hemmed in, as by Corin under the Wardens' wall, a longer way round)
      const pass = (x: number, y: number) => this.passable(x, y)
      // (Loin facing him, about to talk to him, likely: somewhere he still faces him first, so a Z still reaches him)
      const faced = (x: number, y: number) => okTo(x, y) && this.facesGristleAt(x, y)
      // (never by the tile in front of Loin where a way as short goes round it: that's where Loin walks next)
      const [ax, ay] = ahead(me.x, me.y, me.dir)
      const path = { x: ax, y: ay }
      const short = (this.facesGristleAt(p.w.x, p.w.y) ? settleWay(p.w, me, pass, faced, Math.max(3, off), 2, 2, path) : null) ??
        settleWay(p.w, me, pass, okTo, Math.max(3, off), 2, 2, path) ?? settleWay(p.w, me, pass, okTo, Math.max(3, off), SETTLE_FAR, 2, path)
      const way = short ? (talking || pressed || this.stillFor >= WITH_STEP_OFF ? short : null) : this.settleFurther(pass, okTo, Math.max(4, off), path)
      if (way) { this.palRouteLong = way.length > SETTLE_BACKS; goTo(way[0]!); this.palRoute = way.slice(1); return }
    }
    if (talking) return
    // further off than his length (left behind by a step-off, or stopped short of someone): Loin stopped, he closes up a
    // tile at a time to his usual length, never onto a tile by someone; with no such tile next to him (Pim by Loin),
    // after a moment he walks round to a clear place a length off where one is near (SETTLE_FAR steps)
    if (off > 2) {
      if (this.stillFor < WITH_LOOK) return
      const to = round.find(([x, y]) => okTo(x, y) && gap(x, y) === off - 1)
      if (to) { goTo(to); return }
      if (this.stillFor < SETTLE_LONG_WAIT) return
      const [ax, ay] = ahead(me.x, me.y, me.dir)
      const way = settleWay(p.w, me, (x, y) => this.passable(x, y), okTo, 2, SETTLE_FAR, 2, { x: ax, y: ay })
      if (way) { this.palRouteLong = way.length > SETTLE_BACKS; goTo(way[0]!); this.palRoute = way.slice(1) }
      return
    }
    // looking at Loin: the way he faces already, while it points at him at all; else along the longer way to him
    const toward = (d: Dir) => (d === 'left' && dx > 0) || (d === 'right' && dx < 0) || (d === 'up' && dy > 0) || (d === 'down' && dy < 0)
    // (a corner above him, he looks down at him face on: side on, his snout would be in Loin's ear)
    const look0: Dir = Math.abs(dx) === 1 && dy === -1 ? 'down' : toward(p.w.dir) ? p.w.dir : Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'left' : 'right') : dy > 0 ? 'up' : 'down'
    // (side on with a hedge or a wall at his back, his rump and tail would be over it: in a lane he looks up or down it
    // at Loin instead, so all of him stays on the road)
    const rumpOut = (look0 === 'left' || look0 === 'right') && dy !== 0 && !this.walkable(p.w.x + (look0 === 'left' ? 1 : -1), p.w.y)
    const look: Dir = rumpOut ? (dy > 0 ? 'up' : 'down') : look0
    if (off === 1) {
      const [fx, fy] = ahead(me.x, me.y, me.dir)
      const faced = fx === p.w.x && fy === p.w.y
      if (!this.talkedOff) {
        // (faced, Loin may mean to talk: he stays put for as long as Loin faces him; otherwise he stands off after a
        // moment, up against him on any side never for good)
        this.closeFor = faced ? 0 : this.closeFor + dt
        if (this.closeFor < WITH_STEP_OFF) { if (this.stillFor >= WITH_LOOK && p.w.dir !== look) p.w = { ...p.w, dir: look }; return }
      }
      this.closeFor = 0
      this.talkedOff = false
      const ok = (x: number, y: number) => !!tileAt(this.map, x, y)?.walk && !this.taken(x, y) &&
        ![...this.map.warps, ...(this.map.triggers ?? [])].some((t) => t.x === x && t.y === y)
      const tries: [number, number][] = [[p.w.x + dx, p.w.y + dy], [p.w.x + dy, p.w.y + dx], [p.w.x - dy, p.w.y - dx]]
      // (onto a tile clear of people where one of them is, so he doesn't have to move on again a moment later)
      // (every step-off tile pressed against someone: a walk round to a clear place a length off where there's one,
      // else he stays where he is, never stepping off into someone, hidden behind them)
      const to = tries.find(([x, y]) => ok(x, y) && !near(x, y))
      if (!to) {
        const [ax, ay] = ahead(me.x, me.y, me.dir)
        const pass = (x: number, y: number) => this.passable(x, y)
        const way = settleWay(p.w, me, pass, okTo, 3, SETTLE_FAR, 2, { x: ax, y: ay }) ?? this.settleFurther(pass, okTo, 4, { x: ax, y: ay })
        if (way) { this.palRouteLong = way.length > SETTLE_BACKS; goTo(way[0]!); this.palRoute = way.slice(1); return }
      }
      if (to) {
        // (backing off, he keeps his eyes on Loin: no turn away and back; backing onto a corner above him, he comes
        // round face on as he goes, so his snout is never at Loin's ear while he settles)
        const corner = Math.abs(to[0] - me.x) === 1 && to[1] - me.y === -1
        p.w = { x: to[0], y: to[1], fromX: p.w.x, fromY: p.w.y, t: 0, dir: corner ? 'down' : look, steps: p.w.steps + 1 }
        this.palTrail = []
        this.stillFor = WITH_LOOK
        return
      }
    }
    // a corner above him with no room out to his side for the stand-off (the ditch road's hedge), he turns face on at
    // once, not after the usual moment
    const noRoom = Math.abs(dx) === 1 && dy === -1 && !this.walkable(p.w.x + dx, p.w.y)
    if ((noRoom || this.stillFor >= WITH_LOOK) && p.w.dir !== look) p.w = { ...p.w, dir: look }
  }

  /**
   * No clear place within SETTLE_FAR: the shortest way round to one further on, up to SETTLE_FURTHER steps, so he never
   * stays pressed against someone (a step at a time, so of two ways the shorter wins over the one nearer Loin).
   */
  private settleFurther(pass: (x: number, y: number) => boolean, rest: (x: number, y: number) => boolean, maxGap: number, avoid: { x: number; y: number }): (readonly [number, number])[] | null {
    const p = this.pal
    if (!p) return null
    for (let n = SETTLE_FAR + 1; n <= SETTLE_FURTHER; n++) {
      const way = settleWay(p.w, this.player, pass, rest, maxGap, n, 2, avoid)
      if (way) return way
    }
    return null
  }

  /**
   * Whether Loin faces Gristle stood at x, y, so a Z is for him (world/companion.ts gristleFaced): a tile or two
   * straight ahead, or a corner off on the side he faces, with the tile he faces open ground and nobody on it.
   */
  private facesGristleAt(x: number, y: number): boolean {
    const me = this.player
    const [ax, ay] = ahead(me.x, me.y, me.dir)
    const onIt = ax === x && ay === y
    return gristleFaced(me, me.dir, { x, y }) && (onIt || (this.walkable(ax, ay) && !this.taken(ax, ay)))
  }

  /**
   * Something that blocks come down where Gristle stands (a shelf's ledgers dropped on the floor as Loin reads it), or
   * his tile no longer ground: he walks off it at once, a step onto a free tile (clear of people first, a length off
   * Loin where he can), else a short way round to one; with nowhere to go, he stays. Whether he went.
   */
  private gristleOffBlocked(): boolean {
    const p = this.pal, me = this.player
    if (!p || p.c.who !== 'gristle' || isWalking(p.w)) return false
    const under = !tileAt(this.map, p.w.x, p.w.y)?.walk || this.decorShown().some((d) => d.block && covers(d, p.w.x, p.w.y))
    if (!under) return false
    const ok = (x: number, y: number) => this.passable(x, y) && !(x === me.x && y === me.y) && !(x === me.fromX && y === me.fromY)
    const gap = (x: number, y: number) => Math.abs(x - me.x) + Math.abs(y - me.y)
    const rank = ([x, y]: readonly [number, number]) => (this.crowded(x, y) ? 10 : 0) + (gap(x, y) < 2 ? 5 : 0) + Math.abs(gap(x, y) - 2)
    const steps = (['up', 'down', 'left', 'right'] as const).map((d) => ahead(p.w.x, p.w.y, d)).filter(([x, y]) => ok(x, y)).sort((a, b) => rank(a) - rank(b))
    const way = steps.length ? [steps[0]!] : settleWay(p.w, me, ok, ok, 9, SETTLE_FAR, 1)
    const to = way?.[0]
    if (!to) return false
    const d: Dir = to[0] > p.w.x ? 'right' : to[0] < p.w.x ? 'left' : to[1] > p.w.y ? 'down' : 'up'
    p.w = { x: to[0], y: to[1], fromX: p.w.x, fromY: p.w.y, t: 0, dir: d, steps: p.w.steps + 1 }
    this.palTrail = []
    this.palRoute = way!.slice(1); this.palRouteLong = false
    this.palAside = false
    this.stillFor = 0
    return true
  }

  /** Gristle walking off something come down where he stood, in a scene as well: his step goes on through it. */
  private palOffBlocked = false

  /**
   * Where Gristle goes when Loin walks back into him, going `dir` (makeWay): aside onto a tile clear of people first,
   * else ahead. Loin's own tile, the one he's leaving, is never one.
   */
  private gristleWay(dir: Dir): { to: readonly [number, number]; aside: boolean } | null {
    const p = this.pal
    if (!p) return null
    const me = this.player
    const ok = (x: number, y: number) => this.passable(x, y) && !(x === me.x && y === me.y) && !(x === me.fromX && y === me.fromY)
    // (a tile against nobody at all first, a corner above them included, where his snout would be behind their head;
    // then one clear of crowds; then any; a tile against someone he moves on from as soon as Loin is by: palPressed)
    const apartFrom = (x: number, y: number) => !this.actors.some((a) => !isWalking(a.w) && !isLow(a.as ?? a.npc.who) && touches(a.w, x, y))
    return makeWay(p.w, dir, (x, y) => ok(x, y) && apartFrom(x, y), apartFrom) ?? makeWay(p.w, dir, ok, (x, y) => !this.crowded(x, y))
  }

  /**
   * Gristle stood on x, y would be pressed against someone standing (beside, over or under them, or a corner below
   * them, his head on their boots: world/companion.ts crowds).
   */
  private crowded(x: number, y: number): boolean {
    return this.actors.some((a) => !isWalking(a.w) && !isLow(a.as ?? a.npc.who) && crowds(a.w, x, y))
  }

  /** Gristle steps to a tile next to him, facing the way he goes (making way for Loin). */
  private gristleGo(to: readonly [number, number], dir: Dir): void {
    const p = this.pal
    if (!p) return
    const d: Dir = to[0] > p.w.x ? 'right' : to[0] < p.w.x ? 'left' : to[1] > p.w.y ? 'down' : to[1] < p.w.y ? 'up' : dir
    p.w = { x: to[0], y: to[1], fromX: p.w.x, fromY: p.w.y, t: 0, dir: d, steps: p.w.steps + 1 }
    this.palTrail = []
    this.palRoute = []; this.palRouteLong = false
    this.palPressed = this.crowded(to[0], to[1])
    // (a step aside, across Loin's way: he waits there until Loin is past, see palFollow)
    this.palAside = (d === 'up' || d === 'down') !== (dir === 'up' || dir === 'down')
  }

  /** Gristle stepped aside for Loin: he drops back in only once Loin is a length past him, never under his feet. */
  private palAside = false
  /**
   * Gristle made way onto a tile pressed against someone (the only one there was, behind Fell's desk): once Loin has
   * stopped he goes on at once to a clear place, with none of the usual wait.
   */
  private palPressed = false

  /** A tile Gristle can walk over: ground, nobody on it, not Loin's, never a door or a scene's tile. */
  private passable(x: number, y: number): boolean {
    return !!tileAt(this.map, x, y)?.walk && !this.taken(x, y) && ![...this.map.warps, ...(this.map.triggers ?? [])].some((t) => t.x === x && t.y === y)
  }

  /** Gristle has just come in through a door on Loin's heels: he stays where he is until Loin moves. */
  private palHeld = false
  /** A talk Loin started (someone, something, Gristle himself), not a scene: Gristle may finish settling while it's up. */
  private talkRun = false
  /** The rest of Gristle's way to a place clear of people, walked in one go (settleWay). */
  private palRoute: (readonly [number, number])[] = []
  /** Gristle's way to a clear place is a long one (more than SETTLE_BACKS steps): he faces the way he walks, then turns to Loin. */
  private palRouteLong = false
  /** How long Loin and Gristle have stood a tile apart (Loin came back up to him): he steps off after a moment. */
  private closeFor = 0
  /** How long Gristle has stood still near Loin: he turns to look at him only after a moment. */
  private stillFor = 0
  /** Gristle was just talked to, close: he takes his length back as soon as the scene's over. */
  private talkedOff = false

  /** The tiles Loin has left on this map, newest last: Gristle walks two of them behind him. */
  private palTrail: { x: number; y: number }[] = []

  /**
   * Pip takes the tile Loin just left, or catches up at once when she's fallen behind. Gristle keeps a length off: he
   * takes the tile Loin left the step before, so there's always a tile between them; Loin walking back into him
   * makes him make way (gristleWay), and walking back toward him he waits where he is.
   */
  private palFollow(x: number, y: number): void {
    const p = this.pal
    if (!p) return
    this.palHeld = false
    if (p.c.who === 'gristle') {
      this.palRoute = []; this.palRouteLong = false
      this.palTrail.push({ x, y })
      if (this.palTrail.length > 4) this.palTrail.shift()
      const me = this.player
      const onMe = p.w.x === me.x && p.w.y === me.y
      // (Loin stepped onto him: he backs off ahead of Loin, or steps aside, as he'd make way; only with nowhere to go
      // does he take the tile Loin left)
      if (onMe) {
        const way = this.gristleWay(me.dir)
        if (way) { this.gristleGo(way.to, me.dir); this.palTrail = []; return }
      }
      // (stood aside for Loin: he stays there until Loin is a length past, so he never drops back in beside Loin's
      // head or under Pip on his shoulder)
      if (this.palAside) {
        const [sx, sy] = ahead(0, 0, me.dir)
        const past = (me.x - p.w.x) * sx + (me.y - p.w.y) * sy
        if (past < 1 || Math.abs(p.w.x - me.x) + Math.abs(p.w.y - me.y) < 2) return
        this.palAside = false
      }
      // (doubled back on: the tile Loin left, when the one before it isn't next to him, so he never jumps)
      const off = (t: { x: number; y: number }) => Math.abs(t.x - p.w.x) + Math.abs(t.y - p.w.y)
      const prev = this.palTrail[this.palTrail.length - 2]
      // (no trail yet, he stepped off a moment ago: further off than his length now, he comes on toward the tile Loin
      // left, so he's back to his length at once and never straggles a tile further behind all the way)
      const far = Math.abs(p.w.x - me.x) + Math.abs(p.w.y - me.y) > 2
      const to = onMe ? { x, y } : prev && off(prev) > 1 && off({ x, y }) === 1 ? { x, y } : prev ?? (far ? { x, y } : undefined)
      if (!to || (to.x === p.w.x && to.y === p.w.y) || (to.x === me.x && to.y === me.y)) return
      // (Loin turned back past him: at his length or closer, a trail tile no nearer Loin is the way Loin came round a
      // corner, never his way now; he waits where he is and drops in behind on the straight way as Loin goes on)
      const gapTo = (t: { x: number; y: number }) => Math.abs(t.x - me.x) + Math.abs(t.y - me.y)
      if (!onMe && to === prev && gapTo(p.w) <= 2 && gapTo(prev) >= gapTo(p.w)) return
      let step = to
      // further off than a step (he stepped off Loin a moment ago): a step toward it, never a jump
      if (Math.abs(p.w.x - to.x) + Math.abs(p.w.y - to.y) > 1) {
        const opts = (['up', 'down', 'left', 'right'] as const).map((d) => ahead(p.w.x, p.w.y, d)).filter(([nx, ny]) =>
          !!tileAt(this.map, nx, ny)?.walk && !(nx === me.x && ny === me.y) && !this.taken(nx, ny, undefined))
        const best = opts.sort((a, b) => (Math.abs(a[0] - to.x) + Math.abs(a[1] - to.y)) - (Math.abs(b[0] - to.x) + Math.abs(b[1] - to.y)))[0]
        if (!best) { p.w = standing(to.x, to.y, me.dir); return }
        step = { x: best[0], y: best[1] }
      }
      // (never onto the tile Loin is still stepping off, his feet still on it: he drops in behind once Loin is off it,
      // on Loin's next step, or stays a corner off if Loin stops there; never onto a heap or anything else in the way)
      if (!onMe && isWalking(me) && step.x === me.fromX && step.y === me.fromY) return
      if (!onMe && this.decorShown().some((d) => d.block && covers(d, step.x, step.y))) return
      const dir: Dir = step.x > p.w.x ? 'right' : step.x < p.w.x ? 'left' : step.y > p.w.y ? 'down' : 'up'
      // (caught mid-step, stepping off: back the way he came from where he is, never a jump to the end of that step;
      // anywhere else, he finishes it and follows on the next)
      if (isWalking(p.w)) {
        if (step.x === p.w.fromX && step.y === p.w.fromY) p.w = { x: step.x, y: step.y, fromX: p.w.x, fromY: p.w.y, t: 1 - p.w.t, dir: p.w.dir, steps: p.w.steps + 1 }
        return
      }
      p.w = { x: step.x, y: step.y, fromX: p.w.x, fromY: p.w.y, t: 0, dir, steps: p.w.steps + 1 }
      this.palPressed = false
      return
    }
    const near = Math.abs(p.w.x - x) + Math.abs(p.w.y - y) <= 1
    if (p.w.x === x && p.w.y === y) return
    const dir: Dir = x > p.w.x ? 'right' : x < p.w.x ? 'left' : y > p.w.y ? 'down' : 'up'
    p.w = near ? { x, y, fromX: p.w.x, fromY: p.w.y, t: 0, dir, steps: p.w.steps + 1 } : standing(x, y, this.player.dir)
  }

  private updateTitle(input: Input): void {
    const t = this.title!
    const options = this.titleOptions()
    if (input.up) t.sel = (t.sel + options.length - 1) % options.length
    if (input.down) t.sel = (t.sel + 1) % options.length
    if (this.time - t.at < CHOICE_GUARD) return
    if (input.cancel && t.confirm) { t.confirm = false; t.sel = 0; return }
    if (!input.act) return
    const pick = options[t.sel]
    if (pick === 'continue' && t.save) { const s = t.save; this.title = null; this.load(s); this.wantSave = false; return }
    if (pick === 'new' && t.save && !t.confirm) { t.confirm = true; t.sel = 0; t.at = this.time; return }
    if (pick === 'keep') { t.confirm = false; t.sel = 0; return }
    // a new game: it saves at once, over the old one
    this.newGame()
    this.wantSave = true
  }

  /** (Chapter 6 round 5) Where the options now up were drawn, on the grid: a choice's, the title's (a fight keeps its own). */
  private optionRows: { x: number; y: number; w: number; h: number }[] = []

  /**
   * The option drawn at a point on the grid (a choice's, the title's or a fight's move). (Chapter 6 round 6) While a
   * list is up, anywhere that isn't one of its rows is 'off', so a tap there does nothing and a near miss never takes the
   * picked one; a fight's list also has its scroll arrows ('up', 'down'). Null with no list up.
   */
  optionAt(x: number, y: number): OptionHit {
    if (this.fight) return this.fight.optionAt(x, y)
    if (!this.title && this.beat?.kind !== 'choice') return null
    const i = this.optionRows.findIndex((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)
    return i < 0 ? 'off' : i
  }

  /** (Chapter 6 round 6) A fight's move list scrolled a row (the mouse wheel over it, a click on an arrow). */
  scrollMenu(by: -1 | 1): boolean {
    return !!this.fight?.scrollMenu(by)
  }

  /** (Chapter 6 round 6) Whether a point on the grid is over a fight's move list while it's up (the wheel scrolls it there). */
  overMenu(x: number, y: number): boolean {
    return !!this.fight?.overMenu(x, y)
  }

  /**
   * (Chapter 6 round 5) A tap or click on an option: one that isn't picked is picked (and nothing is taken), the one
   * that's picked already is taken as Z takes it, with Z's own guards. Says which, or null when no list is up.
   */
  tapOption(i: number): 'pick' | 'take' | null {
    if (this.fight) return this.fight.tapOption(i)
    if (this.title) {
      const n = this.titleOptions().length
      if (i < 0 || i >= n) return null
      if (i === this.title.sel) return 'take'
      this.title.sel = i
      return 'pick'
    }
    const b = this.beat
    if (b?.kind !== 'choice' || i < 0 || i >= b.options.length) return null
    if (i === this.choice) return 'take'
    this.choice = i
    return 'pick'
  }

  /** What the title offers: Continue and New game, or, asked first, Keep my save and Start again. */
  titleOptions(): ('continue' | 'new' | 'keep' | 'again')[] {
    const t = this.title
    if (!t) return []
    if (t.confirm) return ['keep', 'again']
    return t.save ? ['continue', 'new'] : ['new']
  }

  /** The share of FTP the stand-in rides at its `n`th second: auto-ride's wander about the band, or the power set. */
  private autoShare(r: RideState, n: number): number {
    return this.auto ? autoRide(r.ride, n) : this.power
  }

  /** What's being ridden now, as a share of FTP: the last second's, or what the next will be before the first. */
  private shareNow(r: RideState): number {
    return r.samples[r.samples.length - 1] ?? this.autoShare(r, 0)
  }

  private updateRide(dt: number, input: Input): void {
    const r = this.ride!
    if (input.up) this.power = Math.min(1.5, this.power + 0.05)
    if (input.down) this.power = Math.max(0.2, this.power - 0.05)
    r.shownFor += dt
    // 3, 2, 1: the clock waits, and so do the lines; the road waits too, the rider clipped in at the line
    if (this.countdown > 0) { this.countdown = Math.max(0, this.countdown - dt); r.view.tick(dt, 0, this.shareNow(r), this.speed, false); return }
    const total = r.ride.minutes * 60
    const before = r.done
    r.done = Math.min(total, r.done + dt * this.speed)
    const secs = Math.floor(r.done) - Math.floor(before)
    for (let i = 0; i < secs; i++) {
      const v = this.autoShare(r, r.samples.length + i)
      r.samples.push(v)
    }
    // (Chapter 8 round 8) a drag's asked-for seconds are never Fury
    if (secs > 0 && r.ride.fury) r.fury = furyOf(r.samples, r.ride)
    // riders on the wheel go by, or come back to it, as a move of a few seconds, never stopping halfway (ride-road.ts);
    // on the haul they come back to Loin's wheel as the bridge comes into view, clear of the people on it
    if (r.ride.ghost && (r.ride.ghostAt ?? 'behind') === 'behind') {
      const last = r.samples.slice(-30)
      const mean = last.length ? last.reduce((a, b) => a + b, 0) / last.length : (r.ride.low + r.ride.high) / 2
      r.passTo = r.ride.arrive === 'bridge' && r.done / total > BRIDGE_WAIT ? 0 : passTarget(r.passTo, mean, r.ride.low)
      r.pass = stepPass(r.pass, r.passTo, dt, r.view.reduced)
    }
    // the road rolls on at the speed that power makes, the camera eased after it as the Pixel Road's is
    r.view.tick(dt, r.done - before, this.shareNow(r), this.speed, r.done < total)
    // the road out's bridge is laid on the road ahead, out of sight, so it reaches Loin as Coyle says goodbye: laid
    // again at the pace of the moment until it comes into view, so a change of pace never makes it early or late
    const unseen = (v: RideView) => v.bridgeM === null || v.gridOf(v.bridgeM) - BRIDGE_BANK > W + 8
    if (r.ride.open && r.view.reduced) {
      // under Reduce Motion nothing scrolls: the bridge, and Coyle on it, simply stand there while he says goodbye
      const lead = ((BRIDGE_COYLE_X - BRIDGE_COYLE_DX) / ART_K - RIDER_ART_X) / PX_PER_M
      r.view.bridgeM = Math.abs(r.done - BRIDGE_AT) < 30 ? r.view.cameraM + lead : null
    } else if (r.ride.open && r.done >= BRIDGE_AT - BRIDGE_LAY_S && r.done < BRIDGE_AT && unseen(r.view)) {
      const v = r.view
      // the deck's near end is this far ahead of the rider when Coyle is over him; laid from where the camera is, which
      // rolls on at the ride's pace a little behind its distance
      const lead = ((BRIDGE_COYLE_X - BRIDGE_COYLE_DX) / ART_K - RIDER_ART_X) / PX_PER_M
      v.bridgeM = v.cameraM + v.speedMps * Math.max(0, BRIDGE_AT - r.done) + lead
    }
    // lines that judge the riding are picked by how the last half minute went
    r.queue.push(...linesBetween(r.ride, before / total, r.done / total, r.samples, this.flags))
    // each line stays up long enough to read, however fast ride time runs; the next waits its turn (with ride time sped
    // up on the dev panel and lines waiting, a shorter turn each, so they keep up with the ride they're about)
    r.lineFor -= dt
    // a goodbye that's over comes down when the road has moved on, after a moment to read it at least: at its `until`,
    // or on the road out as soon as Coyle and his bridge are off the back of the picture
    const coyleGone = !!r.ride.open && r.done > BRIDGE_AT && (r.view.bridgeM === null || r.view.gridOf(r.view.bridgeM) + BRIDGE_LEN + 8 < 0)
    const over = r.line?.until !== undefined && (r.done / total >= r.line.until || coyleGone)
    if (r.line?.until !== undefined && over && r.lineFor < LINE_FOR - 1.2) r.lineFor = 0
    // and stays up until then, while what it's about is in view, unless another line is waiting (the pig on the bridge)
    else if (r.line?.until !== undefined && !over && !r.queue.length) r.lineFor = Math.max(r.lineFor, 0.01)
    if (r.lineFor <= 0) {
      const nextLine = r.queue.shift()
      r.line = nextLine ?? null
      r.lineFor = !nextLine ? 0 : r.queue.length && this.speed > 1 ? Math.max(0.65, LINE_FOR / Math.sqrt(this.speed)) : LINE_FOR
    }
    // an open ride is stopped when the rider says so (once it's long enough), or at its end
    if (r.ride.open && input.act && r.done >= r.ride.open.stopAfter * 60) return this.finishRide()
    if (r.done >= total && !r.line && !r.queue.length) this.finishRide()
  }

  /* ---------------- drawing ---------------- */

  /** A sprite by cast id, drawn on a grid of `u` pixels to the unit (the game's 1.5; the fight screen's are bigger). */
  private spriteFor(who: string, dir: Dir, frame: number, u = S): HTMLCanvasElement {
    // (sat down where they stood: their own sprite, its legs put into the ground where it's drawn)
    // (Chapter 8 round 19) someone sat down to be tied (Ivo held) has his hands tied in front of him, nothing in them
    const sat = who.endsWith('.sat')
    if (sat) who = who.slice(0, -'.sat'.length)
    // (Chapter 8 round 22) `.tied`: stood up and led off with his hands tied in front of him, the same rope as sat, no
    // book (Ivo and Fenn taken west in the Held branch)
    const standingTied = who.endsWith('.tied')
    if (standingTied) who = who.slice(0, -'.tied'.length)
    const tied = (sat && TIED_SAT.has(who)) || standingTied
    // (Chapter 6 round 2) on a bike: both hands on the bars, so nothing in them (Agathe's spoon)
    const onBike = who.endsWith('.onbike')
    if (onBike) who = who.slice(0, -'.onbike'.length)
    const key = `${who}.${dir}.${frame}.${u}${onBike ? '.onbike' : ''}${tied ? '.tied' : ''}`
    let s = this.sprites.get(key)
    if (!s) {
      const d = DIR_INDEX[dir]
      // (Chapter 7 round 2) `.lying`: on his back in the road, as asleep but with his eyes open (the night rider)
      const base = who.endsWith('.asleep') ? this.asleep(who.slice(0, -'.asleep'.length), u)
        : who.endsWith('.lying') && !PROPS.has(who) ? this.asleep(who.slice(0, -'.lying'.length), u, true)
        : PROPS.has(who) ? prop(who, d, frame, u) : withGrid(u, () => (ANIMAL_IDS.has(who) ? animal(who, d, frame) : sprite(onBike ? { ...((C[who] ?? C.loin) as CastDef), item: undefined } : tied ? { ...((C[who] ?? C.loin) as CastDef), item: undefined, tied: true } : (C[who] ?? C.loin) as CastDef, d, frame)))
      if (dir === 'right') {
        s = document.createElement('canvas')
        s.width = base.width
        s.height = base.height
        const g = s.getContext('2d')!
        g.translate(base.width, 0)
        g.scale(-1, 1)
        g.drawImage(base, 0, 0)
      } else s = base
      this.sprites.set(key, s)
    }
    return s
  }

  /**
   * Someone lying asleep on their side on the grass (Hester at midsummer, against Barnaby): their whole front-on sprite,
   * shoes and all, with the eyes shut, turned onto its side with the head to the left, lying along the foot of its tile.
   */
  private asleep(who: string, u: number, open = false): HTMLCanvasElement {
    const up = withGrid(u, () => sprite((C[who] ?? C.loin) as CastDef, 0, 0))
    const ug = up.getContext('2d')!
    const img = ug.getImageData(0, 0, up.width, up.height)
    const d = img.data
    const W = up.width
    const H = up.height
    const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && (d[(y * W + x) * 4 + 3] ?? 0) > 0
    const rgbAt = (x: number, y: number) => { const i = (y * W + x) * 4; return [d[i]!, d[i + 1]!, d[i + 2]!] as const }
    const same = (x: number, y: number, c: readonly number[]) => { const i = (y * W + x) * 4; return d[i] === c[0] && d[i + 1] === c[1] && d[i + 2] === c[2] }
    const put = (x: number, y: number, c: readonly number[] | null) => { const i = (y * W + x) * 4; if (!c) { d[i + 3] = 0; return } d[i] = c[0]!; d[i + 1] = c[1]!; d[i + 2] = c[2]!; d[i + 3] = 255 }
    let top = H
    for (let y = 0; y < H && top === H; y++) for (let x = 0; x < W; x++) if (solid(x, y)) { top = y; break }
    const tall = H - top
    // the ink is the sprite's topmost pixel (outline), the skin the first colour inside it (an ear)
    const firstX = (y: number) => { for (let x = 0; x < W; x++) if (solid(x, y)) return x; return -1 }
    const ink = rgbAt(firstX(top), top)
    let skin: readonly number[] = ink
    for (let y = top; y < H && skin === ink; y++) for (let x = 0; x < W; x++) if (solid(x, y) && !same(x, y, ink)) { skin = rgbAt(x, y); break }
    const isInk = (x: number, y: number) => solid(x, y) && same(x, y, ink)
    const widthOf = (y: number) => { let n = 0; for (let x = 0; x < W; x++) if (solid(x, y)) n++; return n }
    // the neck: the narrowest row under the head
    let neck = -1
    for (let y = top + Math.round(tall / 3); y < H - Math.round(tall / 6); y++) if (neck < 0 || widthOf(y) < widthOf(neck)) neck = y
    // eyes shut: each eye (a white glint and the ink round it, in the head) becomes skin with a line of ink across its
    // foot, a little wider than the eye, as the blink frame draws them
    const done = new Set<number>()
    for (let y = top; y < (open ? top : neck); y++) for (let x = 0; x < W; x++) {
      if (!solid(x, y) || done.has(y * W + x) || !(d[(y * W + x) * 4] === 255 && d[(y * W + x) * 4 + 1] === 255 && d[(y * W + x) * 4 + 2] === 255)) continue
      const reach = Math.ceil(2 * u)
      const blob: [number, number][] = []
      const todo: [number, number][] = [[x, y]]
      while (todo.length) {
        const [px, py] = todo.pop()!
        if (done.has(py * W + px) || Math.abs(px - x) > reach || Math.abs(py - y) > reach || !solid(px, py)) continue
        const white = d[(py * W + px) * 4] === 255 && d[(py * W + px) * 4 + 1] === 255 && d[(py * W + px) * 4 + 2] === 255
        if (!white && !isInk(px, py)) continue
        done.add(py * W + px)
        blob.push([px, py])
        todo.push([px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1])
      }
      const x0 = Math.min(...blob.map((q) => q[0])), x1 = Math.max(...blob.map((q) => q[0]))
      const y1 = Math.max(...blob.map((q) => q[1]))
      for (const [px, py] of blob) put(px, py, solid(x0 - 1, py) ? rgbAt(x0 - 1, py) : skin)
      const lid = Math.max(1, Math.round(u))
      for (let py = y1 - lid + 1; py <= y1; py++) for (let px = x0 - 1; px <= x1 + 1; px++) if (solid(px, py)) put(px, py, ink)
    }
    // the arm on her top side (the sprite's right) lies along her front, as someone asleep on their side lies, rather
    // than sticking up off her as high as a head (Loin standing below her would wear her hand as a hat): below the
    // neck, skin right of her clothes goes, and the clothes' edge gets its outline back. Her other arm, shoes and all
    // stay: they're on the ground.
    for (let y = neck + 1; y < H; y++) {
      let r = -1
      for (let x = 0; x < W; x++) if (solid(x, y) && !same(x, y, ink) && !same(x, y, skin)) r = x
      if (r < 0) continue
      for (let x = r + 1; x < W; x++) put(x, y, null)
      if (r + 1 < W) put(r + 1, y, ink)
    }
    ug.putImageData(img, 0, 0)
    let wide = 0
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (solid(x, y)) { wide = x + 1; break }
    let left = W
    for (let x = W - 1; x >= 0; x--) for (let y = 0; y < H; y++) if (solid(x, y)) { left = x; break }
    const c = document.createElement('canvas')
    // wide enough either side of the tile's middle for the head to lie over the tile on the left
    c.width = Math.max(W, 2 * tall)
    c.height = H
    const g = c.getContext('2d')!
    // turned a quarter to the left about the drawn part's middle, then set down with its back (the sprite's left edge)
    // along the tile's foot and its feet at the tile's right edge, never in the tile past it (the head goes over the
    // tile on the left: Hester's on Barnaby's arm)
    const mid = (left + wide) / 2
    g.translate(Math.round(c.width / 2 + 8 * u - tall / 2), c.height - Math.round(mid - left) - Math.round(2 * u))
    g.rotate(-Math.PI / 2)
    g.drawImage(up, 0, top, W, tall, -Math.round(mid), -Math.round(tall / 2), W, tall)
    return c
  }

  private frameOf(w: Walker, seed: number): number {
    if (isWalking(w)) return w.t < 0.5 ? (w.steps % 2 ? 1 : 3) : 0
    return Math.floor(this.time * 2 + seed) % 11 === 0 ? 5 : 0
  }

  /**
   * While a film plays its last act, the map it warps to next painted a couple of rows a frame, so the first frame
   * after the hand-off doesn't paint it all at once (film round 11: 70 to 117 ms).
   */
  private paintAhead(): void {
    if (!this.stage || !this.run || this.stage.where.act !== ACT_ORDER[ACT_ORDER.length - 1]) { this.painting = null; return }
    if (!this.painting) {
      const id = warpAhead(this.run)
      const map = id ? MAPS[id] : undefined
      if (!id || !map || this.art.has(id)) return
      this.painting = { id, p: mapPainter(map) }
    }
    if (this.painting.p.step(2)) { this.art.set(this.painting.id, this.painting.p.canvas); this.painting = null }
  }

  private drawWorld(g: CanvasRenderingContext2D): void {
    let art = this.art.get(this.map.id)
    if (!art) { art = drawMap(this.map); this.art.set(this.map.id, art) }
    const { w, h } = mapSize(this.map)
    // the camera on someone, or on the middle of several (`a+b`)
    // (someone by their id, or a tile by its "x,y": the farm up the yard as it's named, with nobody stood there)
    // (Chapter 8 round 12) a tile and a fraction too ("9.84,6"), to frame a few pixels off a tile's middle
    const tileOf = (id: string) => { const m = /^(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)$/.exec(id); return m ? [{ x: Number(m[1]), y: Number(m[2]) }] : null }
    // (Chapter 8 round 10) someone the map names but not stood up yet as their own actor (ivo.held, in Ivo's place till
    // the actors are next put up): their tile, as the map stands them
    const npcAt = (id: string) => { const n = this.actors.some((a) => a.npc.id === id) ? undefined : this.map.npcs.find((m) => m.id === id); return n ? [{ x: n.x, y: n.y }] : [] }
    // (c8x1) someone the camera's on who has walked off the map since it went on them: where they went off, never back on
    // their map tile (Ivo off the Pan's east edge, so the shot doesn't whip back west)
    if (this.camSeenFor !== this.camOn) { this.camSeen.clear(); this.camSeenFor = this.camOn }
    // (and once every one of them has walked off, the shot eases back to Loin, never sitting on the empty salt)
    let gone = 0
    const onActor = (id: string) => {
      const on = this.actors.filter((a) => a.npc.id === id).map((a) => position(a.w))
      if (on[0]) { this.camSeen.set(id, on[0]); return on }
      const last = this.camSeen.get(id)
      if (last) gone++
      return last ? [last] : npcAt(id)
    }
    const ids = this.camOn ? this.camOn.split('+') : []
    const held0 = ids.flatMap((id) => tileOf(id) ?? onActor(id))
    const held = ids.length && gone === ids.length ? [] : held0
    const p = held.length ? { x: held.reduce((t, q) => t + q.x, 0) / held.length, y: held.reduce((t, q) => t + q.y, 0) / held.length } : position(this.player)
    // with a box up, Loin sits in the middle of what the box leaves, and the map may slide up under the box
    // (a fade between lines keeps the lift: out, as the line before had it; in, as the line after will, so the fade is
    // all that moves)
    const box = !!this.beat && (this.beat.kind === 'fade' ? this.fadeBox : this.beat.kind === 'say' || this.beat.kind === 'narrate' || this.beat.kind === 'choice' || ((this.beat.kind === 'walk' || this.beat.kind === 'wait') && this.holdBox))
    // (Chapter 7 round 2) under a choice, clear above the choice's own box, however tall its options make it
    let view = box ? (this.beat?.kind === 'choice' && this.choiceTop !== null ? Math.min(H - 90, this.choiceTop - 2) : H - 90) : H
    let tx = Math.max(0, Math.min(w * TP - W, p.x * TP + TP / 2 - W / 2))
    // (Chapter 7 round 3) and never so low in a short view that a head goes off the top: the topmost of whoever the
    // camera's on, and Loin with Pip on his shoulder when he's in the picture, stays HEAD_CLEAR below it; the box may
    // cover feet instead
    const me0 = position(this.player)
    const inShot = (q: { x: number; y: number }) => Math.abs(q.x - p.x) * TP < W / 2 - TP / 2
    // (Chapter 8 round 9) and whoever's speaking, stood north of whoever the camera's on (Isolde over the line's debrief,
    // Ivo at the final and the raid): their head kept in frame too, never their legs and the table alone
    // (round 10) and a narrated line just before someone's own line framed as theirs ("Ivo sits down on the salt")
    // (round 11) a narrated line opening on someone in the picture by name framed for them ("Wren doesn't look at him",
    // never Ivo's frame for it, which dropped her under the box), else for whoever speaks next in this stretch of the
    // scene, past other narrated lines ("He went at every easy minute" before Ivo's "A final!")
    if (this.beat !== this.aheadFor) {
      this.aheadFor = this.beat
      const b = this.beat
      this.aheadSayer = b?.kind === 'narrate' && this.run ? (namedFirst(b.text, this.actors.filter((a) => !a.off).map((a) => ({ id: a.as ?? a.npc.who, name: this.nameOf(a.as ?? a.npc.who) }))) ?? sayerSoon(this.run, SCRIPTS)) : null
    }
    const sayer = this.beat?.kind === 'say' ? this.beat.who : this.beat?.kind === 'choice' && this.asked?.kind === 'say' ? this.asked.who : this.aheadSayer
    // (round 11) the speaker in another look of theirs counts (Ivo sat on the salt, `ivo.sat`, for "Nobody! You heard her!")
    const rootOf = (who: string) => who.split('.')[0]
    const sayers = sayer ? this.actors.filter((a) => !a.off && (a.as ?? a.npc.who) === sayer) : []
    const sayersAny = sayer && !sayers.length ? this.actors.filter((a) => !a.off && rootOf(a.as ?? a.npc.who) === rootOf(sayer)) : sayers
    const speaking = sayersAny.map((a) => position(a.w)).filter((q) => inShot(q) && q.y < p.y && p.y - q.y < 6)
    const heads = [...held, ...(inShot(me0) && Math.abs(me0.y - p.y) < 5 ? [me0] : []), ...speaking.slice(0, 1)]
    const top0 = heads.length ? Math.min(...heads.map((q) => q.y)) : p.y
    // (anyone else standing in the shot a row over them: the toll-rider at the bridge's end)
    const topY = Math.min(top0, ...this.actors.map((a) => position(a.w)).filter((q) => inShot(q) && q.y >= top0 - 1 && q.y < top0).map((q) => q.y))
    const headTop = topY * TP + TP - this.spriteFor('loin', 'down', 0).height - PERCH_HEAD
    const tyFor = (v: number) => Math.max(0, Math.min(h * TP - v, p.y * TP + TP / 2 - v / 2, headTop - HEAD_CLEAR))
    let ty = tyFor(view)
    // (Chapter 8 round 11) a choice box over the people it's asked of (Isolde's "Well, Lowfield?", four options lifting
    // the box onto her and Loin): where the box leaves the picture's left free, the frame slides so whoever it's on, Loin
    // and the speaker stand left of it at the height a line has (the Chapter 7 rule: the box beside them, their heads in
    // the picture). Only where the box would cover one of them, so every other choice frames as it did.
    if (box && this.beat?.kind === 'choice' && this.choiceLeft !== null && this.choiceTop !== null && this.choiceLeft >= 150 && w * TP >= W) {
      // (the one asking, too, on whichever row: Isolde stands level with Loin)
      const who = [p, ...heads, ...sayersAny.map((a) => position(a.w)).filter(inShot).slice(0, 1)]
      const tall = this.spriteFor('loin', 'down', 0).height + PERCH_HEAD
      const covered = who.some((q) => (q.x + 1) * TP - tx > this.choiceLeft! && q.y * TP + TP - ty > this.choiceTop! + 6 && q.y * TP + TP - tall - ty < H - 84)
      const lo = Math.min(...who.map((q) => q.x)) * TP - 4, hi = (Math.max(...who.map((q) => q.x)) + 1) * TP + 4
      const side = Math.max(0, Math.min(w * TP - W, Math.round((lo + hi) / 2 - this.choiceLeft / 2)))
      if (covered && lo - side >= 0 && hi - side <= this.choiceLeft - 4) { tx = side; view = H - 90; ty = tyFor(view) }
    }
    if (!this.cam) this.cam = { x: tx, y: ty }
    else {
      const k = Math.min(1, this.lastDt * 7)
      this.cam = { x: this.cam.x + (tx - this.cam.x) * k, y: this.cam.y + (ty - this.cam.y) * k }
    }
    const camX = Math.round(this.cam.x), camY = Math.round(this.cam.y)
    const sx = this.shakeFor > 0 ? Math.round(Math.sin(this.time * 60) * 3) : 0
    g.fillStyle = '#111d36'
    g.fillRect(0, 0, W, H)
    const offX = w * TP < W ? Math.floor((W - w * TP) / 2) : -camX
    // a room that fits the screen doesn't scroll, so with a box up it's lifted (eased) just enough that whoever the
    // camera's on stands clear above the box, rather than behind it
    let offY = -camY
    if (h * TP < H) {
      const mid = Math.floor((H - h * TP) / 2)
      const want = box ? Math.max(Math.min(mid, Math.max(view - h * TP, Math.round(view - (p.y + 1) * TP - 4))), Math.round(HEAD_CLEAR - headTop)) : mid
      this.fitY = this.fitY === null || this.fitMap !== this.map.id ? want : this.fitY + (want - this.fitY) * Math.min(1, this.lastDt * 7)
      this.fitMap = this.map.id
      offY = Math.round(this.fitY)
    }
    g.drawImage(art, offX + sx, offY)
    // lifted above a box near the map's foot: the ground goes on under the box (its last row of art, again), never the void
    const foot = offY + h * TP
    if (foot < H && h * TP >= H) for (let y = foot; y < H; y += TP) g.drawImage(art, 0, h * TP - TP, w * TP, TP, offX + sx, y, w * TP, TP)
    // (Chapter 8 round 7) the ground a prop clears off its tile (Ivo's bare trestle: the salt, dither and crust, never a
    // flat slab), painted with the map, under the night's light, before the prop's own plank and legs go on it
    for (const d of this.decorShown()) {
      const under = GROUND_UNDER[d.who]
      if (!under) continue
      const key = `${this.map.id}:${under}:${d.x},${d.y}`
      let tile = this.groundTiles.get(key)
      if (!tile) { tile = tileOnly(this.map, under, d.x, d.y); this.groundTiles.set(key, tile) }
      g.drawImage(tile, offX + sx + d.x * TP, offY + d.y * TP)
    }
    const people: { y: number; draw: () => void }[] = []
    this.othersUp = []
    // at dusk and at night the people take the light as one flat tint, so faces never get the ground's dither
    const tint = this.flatTint()
    const pg = tint ? this.peopleLayer() : g
    // (what keeps its own dark at dusk, the door guard's hat: on the ground after the evening's light, under everyone,
    // with a light of its own, so it stays near-black rather than taking the gold)
    const ownLight: (() => void)[] = []
    // (Chapter 7 round 3) a lit lantern's pane, over the light on the people: Sable's the brightest thing by her gate
    const panes: (() => void)[] = []
    // dx and dy in pixels
    // `sit` pixels of legs go into the grass: sitting down, the top of him drawn that much lower
    const put = (who: string, wk: Walker, seed: number, alpha = 1, shadow = true, dx = 0, dy = 0, sit = 0, order?: number, u = S): { s: HTMLCanvasElement; x: number; y: number } | undefined => {
      const pos = position(wk)
      const s = this.spriteFor(who, wk.dir, this.frameOf(wk, seed), u)
      const x = Math.round(offX + sx + pos.x * TP + TP / 2 - s.width / 2) + dx
      const y = Math.round(offY + pos.y * TP + TP - s.height + 1) + dy
      if (wk === this.player) this.meTop = y + sit
      else this.othersUp.push({ x, y, w: s.width, h: s.height, person: shadow })
      if (tint && OWN_LIGHT.has(who)) {
        const lit = this.ownLit(s, OWN_LIGHT_TINT(this.flags.has('night'), tint))
        ownLight.push(() => { g.globalAlpha = alpha; g.drawImage(lit, x, y); g.globalAlpha = 1 })
        return
      }
      if (tint && who === 'sable') panes.push(() => { g.globalAlpha = alpha; g.drawImage(this.paneOf(s), x, y); g.globalAlpha = 1 })
      people.push({ y: order ?? pos.y + dy / TP, draw: () => {
        pg.globalAlpha = alpha
        if (shadow) oval(pg, x + s.width / 2, y + s.height - 2, 9, 2.7, 'rgba(10,20,10,.3)')
        if (sit) pg.drawImage(s, 0, 0, s.width, s.height - sit, x, y + sit, s.width, s.height - sit)
        else pg.drawImage(s, x, y)
        pg.globalAlpha = 1
      } })
      return { s, x, y }
    }
    // two people a tile apart up and down would stand in each other (the sprites are taller than a tile): while Loin
    // stands still next to someone, they step a little apart, sideways and only toward room (world/apart.ts). Props
    // and graves never move; the tricycle and the riders' bikes are wider than a tile, so they crowd the tiles beside
    // them too.
    const me = this.player
    const still = !isWalking(me)
    const decor = this.decorShown()
    // where everyone should stand off their tile this frame; they slide there (Nudges), never jump
    const dt = this.lastDt
    if (this.nudgeMap !== this.map.id) { this.nudges.clear(); this.nudgeMap = this.map.id; this.pipSide = 0; this.perchSeat = null; this.pipDrawn = null }
    const shiftTo = new Map<object, number>()
    const liftTo = new Map<object, number>()
    // Pip hops at Loin's heel; on his own tile she sits on his shoulder, and so she does when the tile she'd stand on
    // is over someone's head
    const pal = this.pal
    const overHead = (x: number, y: number) => this.actors.some((a) => a.w.x === x && a.w.y === y + 1 && !isLow(a.as ?? a.npc.who)) ||
      decor.some((d) => d.block && !LOW_DECOR.has(d.who) && covers(d, x, y + 1))
    const busy = (x: number, y: number) => overHead(x, y) || this.actors.some((a) => a.w.x === x && a.w.y === y) || decor.some((d) => d.block && covers(d, x, y))
    // someone standing up on a tile (not lying, not walking), or something tall and wide over it
    const tallOn = (x: number, y: number) => this.actors.some((a) => a.w.x === x && a.w.y === y && !isWalking(a.w) && !isLow(a.as ?? a.npc.who)) ||
      decor.some((d) => d.block && !LOW_DECOR.has(d.who) && covers(d, x, y))
    // a person standing on a tile (props like the lanterns are thin enough to stand under)
    const personOn = (x: number, y: number) => this.actors.some((a) => a.w.x === x && a.w.y === y && !isWalking(a.w) && !isLow(a.as ?? a.npc.who))
    // someone standing on the row below a tile, a tile over, facing into its column: their snout is in its picture, so
    // Pip hopping there would stand on their nose (Barnaby at the Fair)
    const snoutInto = (x: number, y: number) => this.actors.some((a) => a.w.y === y + 1 && !isWalking(a.w) && !isLow(a.as ?? a.npc.who) &&
      ((a.w.x === x - 1 && a.w.dir === 'right') || (a.w.x === x + 1 && a.w.dir === 'left')))
    const overHeadNow = !!pal && !(pal.w.x === me.x && pal.w.y === me.y) && !isWalking(pal.w) && overHead(pal.w.x, pal.w.y)
    // over someone's head, she first hops a tile aside, away from Loin, to a free tile with nobody's head under it,
    // nobody's snout in it or anybody over it; only with nowhere to go does she ride on his shoulder
    let overHop = 0
    if (pal && overHeadNow && still) {
      const away = pal.w.x < me.x ? -1 : 1
      for (const d of [away, -away]) {
        const x = pal.w.x + d
        if (x !== me.x && this.walkable(x, pal.w.y) && !busy(x, pal.w.y) && !snoutInto(x, pal.w.y) && !tallOn(x, pal.w.y - 1) && !(x === me.x && pal.w.y === me.y)) { overHop = d; break }
      }
    }
    const onShoulder = overHeadNow && !overHop
    let shoulder = onShoulder
    const pipOut = !!pal && !(pal.w.x === me.x && pal.w.y === me.y) && !overHeadNow
    // which side of him she's on, remembered from where she last was beside him: walking up or down his column she
    // keeps it, and only picks again once they've both stopped
    const mp = position(me)
    const pp = pal ? position(pal.w) : mp
    if (pal && Math.abs(pp.x - mp.x) > 0.5) this.pipSide = pp.x < mp.x ? -1 : 1
    const pipStill = !!pal && still && !isWalking(pal.w)
    // Above him Pip hops to one side, so she's never a hat (only straight above him, never onto his own column: a hop
    // from a tile beside his would put her on his head)
    const above = pipOut && pp.y < mp.y - 0.1 && Math.abs(pp.x - mp.x) < 0.9
    // straight under someone else standing there (Bess, Dot at the Fair), their legs would be behind her head: she
    // hops aside from them the same way, never toward Loin
    const under = !!pal && pipOut && !above && pipStill && personOn(pal.w.x, pal.w.y - 1)
    // the tile she hops to is checked as her own is: somewhere she could walk (never into a hedge, a tree or a crop
    // bed), nobody's head under it or snout in it, nobody on it, nothing wide, and she tries the other side, then his
    // shoulder. Above him, the tile under it is beside him: if that's a hedge or a bed, its leaves and plants stand up
    // into hers and she'd have her feet in them
    const sideFree = (d: 1 | -1) => !!pal && this.walkable(pal.w.x + d, pal.w.y) && !busy(pal.w.x + d, pal.w.y) && !snoutInto(pal.w.x + d, pal.w.y) &&
      Math.abs(pp.x + d - mp.x) >= 0.9 && !(under && tallOn(pal.w.x + d, pal.w.y - 1)) && !(above && !this.walkable(pal.w.x + d, pal.w.y + 1))
    const kept: 1 | -1 = this.pipSide || 1
    // over him with both stopped: the side she was on, else the other, else nowhere (his shoulder)
    const aboveWay = above && pipStill ? (sideFree(kept) ? kept : sideFree(-kept as 1 | -1) ? -kept : null) : 0
    let meDx = 0, meDy = 0, pipDx = 0
    if (still) {
      const near = (x: number, y: number) => Math.abs(x - me.x) <= 2 && Math.abs(y - me.y) <= 2
      const owners: object[] = []
      const spots: Spot[] = []
      // someone sat in a chair stays in it: Loin does the stepping aside
      const seated = (a: { w: Walker }) => decor.some((d) => SEATS.has(d.who) && d.x === a.w.x && d.y === a.w.y)
      for (const a of this.actors) {
        if (!near(a.w.x, a.w.y)) continue
        owners.push(a)
        const who = a.as ?? a.npc.who
        spots.push({ x: a.w.x, y: a.w.y, fixed: isWalking(a.w) || seated(a), low: isLow(who), feet: who.endsWith('.asleep') || who.endsWith('.lying'), dir: a.w.dir, sits: who.endsWith('.sat') })
      }
      for (const d of decor) {
        if (!d.block) continue
        for (const k of [-1, 0, 1]) if (covers(d, d.x + k, d.y) && near(d.x + k, d.y)) { owners.push(d); spots.push({ x: d.x + k, y: d.y, fixed: true, low: LOW_DECOR.has(d.who) }) }
      }
      // over him, she counts as standing on the side she hops to, so he steps the other way
      const pipAt = pal && aboveWay ? { x: me.x + aboveWay, y: pal.w.y } : pipOut && pal && !isWalking(pal.w) ? pal.w : null
      const out = apart({ x: me.x, y: me.y, dir: me.dir }, spots, pipAt)
      meDx = out.me
      meDy = out.meDy
      pipDx = out.pip
      out.spots.forEach((v, i) => { if (v) shiftTo.set(owners[i]!, v) })
      out.dys.forEach((v, i) => { if (v) liftTo.set(owners[i]!, v) })
    }
    // everyone's nudge, eased (props never move, so only people)
    const shifts = new Map<object, number>()
    const lifts = new Map<object, number>()
    for (const a of this.actors) {
      const e = this.nudges.ease('npc:' + a.npc.id, shiftTo.get(a) ?? 0, liftTo.get(a) ?? 0, dt)
      if (Math.round(e.x)) shifts.set(a, Math.round(e.x))
      if (Math.round(e.y)) lifts.set(a, Math.round(e.y))
    }
    // what's held goes over the people on its row however high it's lifted, and moves with whoever holds it as they
    // step aside; what lies flat goes under everyone
    for (const d of decor) {
      const by = d.held ? this.actors.find((a) => a.w.x === d.x && a.w.y === d.y && !isWalking(a.w)) : undefined
      // (Chapter 8 round 1) the cook fire's flames, two frames, held still under Reduce Motion
      // (Chapter 8 round 2) and Ivo's fans turning, three frames, while the racing's on (still once the Wardens are in)
      const turning = d.who === 'fan.side' && !REDUCED && !this.flags.has('c8.raid') ? ['fan.side', 'fan.side.1', 'fan.side.2'][Math.floor(this.time * 6) % 3]! : d.who
      const flick = d.who === 'cookfire' && !REDUCED && Math.floor(this.time * 4) % 2 ? 'cookfire.1' : turning
      put(flick, standing(d.x, d.y, d.dir ?? 'down'), 0, 1, false, grid(d.dx ?? 0) + (by ? shifts.get(by) ?? 0 : 0), grid(d.dy ?? 0) + (by ? lifts.get(by) ?? 0 : 0), 0,
        d.held ? d.y + 0.5 : FLAT.has(d.who) ? -1 : undefined)
    }
    // someone in a chair sits in it: a little lower, legs out of sight behind the seat
    const chairs = decor.filter((d) => SEATS.has(d.who))
    // (a lift up or down keeps their place in the drawing order: it only moves the picture)
    // a bike wheeled sideways along a row (the collector taking his from the gate) goes behind whoever it's brought to
    const wheeled = (a: Actor) => (a.as ?? a.npc.who).startsWith('bike.') && isWalking(a.w) && (a.w.dir === 'left' || a.w.dir === 'right')
    // Act II's bridge: Brannock and Gristle stand back off the planks' middle, so Loin asking for the toll isn't snout to
    // snout with Brannock, nor Gristle's head in Brannock's coat (never Act I's bridge, which is signed off)
    const standOff = (a: Actor) => {
      if (this.map.id !== 'bramblecross.bridge' || !this.flags.has('c5') || isWalking(a.w)) return 0
      return BRIDGE_STAND_OFF.find(([id, x, y]) => id === a.npc.id && x === a.w.x && y === a.w.y)?.[3] ?? 0
    }
    // (Loin on the planks a corner below Brannock with Gristle over him: Gristle steps a little up his own tile)
    const wheelBnk = still && this.map.id === 'bramblecross.bridge' && this.flags.has('c5') ? this.actors.find((a) => a.npc.id === 'brannock' && !isWalking(a.w)) : undefined
    const upOn = this.actors.find((a) => wheelBnk && a.npc.id === 'gristle' && !isWalking(a.w) && me.x === wheelBnk.w.x + 1 && me.y === wheelBnk.w.y + 1 &&
      a.w.x === me.x && a.w.y === me.y - 1)
    const upBy = Math.round(this.nudges.ease('wheel.gristle', 0, upOn ? -WHEEL_GRISTLE_UP : 0, dt).y)
    const wheelUp = (a: Actor) => a.npc.id === 'gristle' ? upBy : 0
    // (Chapter 6 round 7) Agathe's bike wheeled the free way goes a tile behind its own: lifted down off the waystone
    // into her tile, side on behind her along the road (its bars at her hand, her legs over it), and out to her right
    // hand on the first step up the path, where it goes on end on in the column beside her
    const wheelBack = (a: Actor): number => {
      if (a.as !== 'bike.agathe.wheel' || !isWalking(a.w)) return 0
      const t = a.w.t
      return a.w.dir === 'right' ? 1 : a.w.dir === 'down' ? t : a.w.dir === 'up' && a.was === 'right' ? 1 - t : 0
    }
    // (Chapter 7 round 2) under Gloamwood's trees, someone who walks off where there's no road (into the oaks) fades as
    // they step in under the crowns, and is gone once they're in: never stood up on the canopy
    const intoTrees = (w: Walker): number => {
      if (!this.map.deep || tileAt(this.map, w.x, w.y)?.walk !== false) return 1
      const fromOpen = isWalking(w) && tileAt(this.map, w.fromX ?? w.x, w.fromY ?? w.y)?.walk !== false
      return fromOpen ? Math.max(0, 1 - w.t * 1.4) : 0
    }
    // (Chapter 8 round 17) someone sat up on the ground (sitsUp, Ivo held on the salt): with Loin, Pip on him or Gristle
    // following anywhere from beside them on their row to two rows below, a tile either side or straight under (or a step
    // onto or off any of those), Loin's snout and head, Pip and Gristle's horns would cover their face: their head, down
    // to the chin, is drawn again over all of them. Where nothing covers it this draws nothing new, so it never swaps
    // (round 19) and everything else is in the plain order, by rows, from every tile round them: their hands are tied in
    // front of them inside their own tile (TIED_SAT), so below the chin nothing of them reaches Loin's face on the row
    // below, and nothing changes order as he steps or turns beside them (rounds 13 to 18 drew them in front of him
    // beside them, and each such rule swapped somewhere at the end of a step or a turn)
    // (round 21) and the same for everyone sat on the ground in a `.sat` look, lifted or not (held Ivo and the cart Ivo,
    // Wren at the camp fire at dusk and at the raid, the door guard in the gutter): one rule, no list. Pip rides on Loin,
    // so she's covered with him. The head goes just over the party near them (half a row past the lowest of Loin and the
    // follower), never further down the rows, so it never comes over a fire, a prop or anyone else as Loin walks up
    const coveredFromBelow = (a: Actor): number | null => {
      if (!(a.as ?? a.npc.who).endsWith('.sat') || isWalking(a.w)) return null
      const near = (p: { x: number; y: number }) => Math.abs(p.x - a.w.x) < 2 && p.y > a.w.y - 0.5 && p.y < a.w.y + 2.5
      const ys = [mp, ...(pal ? [position(pal.w)] : [])].filter(near).map((p) => p.y)
      return ys.length ? Math.min(a.w.y + 2.9, Math.max(...ys) + 0.5) : null
    }
    this.actors.forEach((a, i) => {
      const lift = lifts.get(a) ?? 0
      const who = a.as ?? a.npc.who, onGround = who.endsWith('.sat') && !isWalking(a.w)
      const back = wheelBack(a)
      // (on the road it's also a little ahead and up the road's far side, so it's the far side of her, its bars at her
      // hands, rather than round her legs)
      const lead = back * (TP - grid(WHEEL_LEAD)), rise0 = Math.round(back * grid(WHEEL_RISE))
      // (Chapter 7 round 1) the masked rider stopped up the road after the ride, breathing as hard as Loin is: a pixel
      // of heave, still under Reduce Motion
      const rise = rise0 + (a.npc.id === 'hogfather.road' && !isWalking(a.w) && !REDUCED ? Math.round(Math.max(0, Math.sin(this.time * 5))) : 0)
      const alpha = (a.appear ? 1 - a.appear / APPEAR : 1) * intoTrees(a.w)
      const sit = onGround ? GROUND_SIT : chairs.some((c) => c.x === a.w.x && c.y === a.w.y) && !isWalking(a.w) ? DESK_SIT[a.npc.id] ?? 5 : 0
      const at = put(who, a.w, i * 3.7, alpha, true, (shifts.get(a) ?? 0) + standOff(a) + along(a) - Math.round(lead), lift + (LIES_LOW[a.npc.id] ?? 0) + sitsUp(a) + wheelUp(a) - rise, sit,
        lift ? position(a.w).y : wheeled(a) || back > 0.5 ? position(a.w).y - 0.05 : undefined)
      const over = at ? coveredFromBelow(a) : null
      if (at && over !== null) {
        const h = Math.min(SAT_HEAD, at.s.height - sit)
        people.push({ y: over, draw: () => {
          pg.globalAlpha = alpha
          pg.drawImage(at.s, 0, 0, at.s.width, h, at.x, at.y + sit, at.s.width, h)
          pg.globalAlpha = 1
        } })
      }
    })
    // Brannock's chain, from his hand to Gristle's collar, while they stand on the bridge (one unit is S pixels here)
    const bn = this.actors.find((a) => a.npc.id === 'brannock'), gs = this.actors.find((a) => a.npc.id === 'gristle')
    if (bn && gs && bn.w.dir === 'left') {
      const at = (a: Actor, [ux, uy]: readonly [number, number]) => {
        const p = position(a.w)
        return { x: Math.round(offX + sx + p.x * TP + TP / 2 - grid(12) + grid(ux)) + (shifts.get(a) ?? 0) + standOff(a), y: Math.round(offY + p.y * TP + TP - grid(30) + 1 + grid(uy)) + (lifts.get(a) ?? 0) }
      }
      const h = at(bn, CHAIN_HAND), k = at(gs, CHAIN_COLLAR[gs.w.dir])
      people.push({ y: Math.max(position(bn.w).y, position(gs.w).y) + 0.01, draw: () => chain(pg, h.x, h.y, k.x, k.y, grid(1.5)) })
    }
    // (Chapter 8 round 4) the held twins at camp: the rope from Fenn's wrists to the Warden's, slack along the grass
    const fc = this.actors.find((a) => a.npc.id === 'fenn.cart'), wc = this.actors.find((a) => a.npc.id === 'warden.cart')
    if (fc && wc && !isWalking(fc.w) && !isWalking(wc.w)) {
      const hand = (a: Actor, ux: number) => {
        const p = position(a.w)
        return { x: Math.round(offX + sx + p.x * TP + TP / 2 + grid(ux)) + (shifts.get(a) ?? 0), y: Math.round(offY + p.y * TP + TP - grid(13)) + (lifts.get(a) ?? 0) }
      }
      const h = hand(fc, 5), k = hand(wc, -5)
      people.push({ y: position(fc.w).y + 0.01, draw: () => rope(pg, h.x, h.y, k.x, k.y, grid(5)) })
    }
    for (const l of this.leaving) put(l.who, l.w, 0, Math.max(0, l.for / 0.5))
    // where Pip should be: hopping off someone on the ground (`pipTo`), or up on his shoulder
    let pipTo: { dx: number; order?: number } | null = null
    if (pal && pipOut) {
      // under someone, the side away from Loin first
      const first: 1 | -1 = under ? (pal.w.x < me.x ? -1 : 1) : kept
      // walking, over him, she keeps her side; stopped, it's the one picked above
      const way = above ? (pipStill ? aboveWay : kept) : under ? (sideFree(first) ? first : sideFree(-first as 1 | -1) ? -first : null) : 0
      // hopping the way he stepped, she goes that much further, a whole hop off him
      const further = way !== null && way !== 0 && Math.sign(meDx) === way
      // beside something wide that stands up (the sheet on the line), or someone on the tile beside her or on its corner
      // above (their side over her head), she steps off them as Loin would, toward room; squeezed between them and Loin,
      // she goes up on his shoulder. Beside a prop she stands in front of it either way, so her head is never in the laundry
      const propAt = (x: number) => decor.some((d) => d.block && !LOW_DECOR.has(d.who) && covers(d, x, pal.w.y))
      const propSide = propAt(pal.w.x - 1) ? -1 : propAt(pal.w.x + 1) ? 1 : 0
      const sideOf = (d: number) => tallOn(pal.w.x + d, pal.w.y) || tallOn(pal.w.x + d, pal.w.y - 1)
      const near = sideOf(-1) && !sideOf(1) ? -1 : sideOf(1) && !sideOf(-1) ? 1 : 0
      const loinPast = near !== 0 && me.x === pal.w.x - near && Math.abs(me.y - pal.w.y) <= 1
      const roomAway = near !== 0 && !loinPast && !busy(pal.w.x - near, pal.w.y) && !tallOn(pal.w.x - near, pal.w.y - 1)
      const settled = way === 0 && !pipDx && pipStill
      const offNear = settled && roomAway ? -near * STEP_SIDE : 0
      const squeezed = settled && near !== 0 && loinPast && me.y === pal.w.y && tallOn(pal.w.x + near, pal.w.y)
      const hop = squeezed || way === null || (further && busy(pal.w.x + 2 * way, pal.w.y)) ? null : way === 0 ? pipDx + offNear : way * 24 + (further ? meDx : 0)
      // nowhere to hop to: she sits on his shoulder for it
      if (hop !== null) pipTo = { dx: hop, order: propSide && !isWalking(pal.w) ? pp.y + 0.01 : undefined }
      else shoulder = true
    }
    if (pal && overHop) pipTo = { dx: overHop * 24 }
    // midsummer: sat in the grass with his back against Tusker's chair, in front of it, until the night takes him
    const sat = (this.flags.has('c4.sat') && !this.flags.has('c4.dawn') && this.map.id === 'lowfield.yard' && me.x === 12 && me.y === 8 && still)
      // the morning after (round 23): sat in the grass beside them under the sheet, till Coyle's cart has been
      || (this.flags.has('c4.dawn.sheet') && this.map.id === 'lowfield.yard' && me.x === 12 && me.y === 9 && still)
      // (Chapter 7 round 1) sat in the grass at the wood's edge after the masked rider's ride, sick, and again after
      || (this.flags.has('c7.sick') && this.map.id === 'gloamwood.edge' && still)
      // (Chapter 8 round 1) sat up in the heather where he came off, till Isolde has him on his feet
      || (this.flags.has('c8.sick') && this.map.id === 'heath.road' && still)
    if (still) {
      // Act II's bridge: asking Brannock for the toll from the planks beside him, Loin stands a little back off him
      const bnk = this.map.id === 'bramblecross.bridge' && this.flags.has('c5') ? this.actors.find((a) => a.npc.id === 'brannock' && !isWalking(a.w)) : undefined
      if (bnk && me.x === bnk.w.x - 1 && me.y === bnk.w.y) meDx -= TOLL_STEP_BACK
      // (and a little down the planks, so Gristle on the tile over him stands on ground, not on Loin's head)
      if (bnk && me.x === bnk.w.x + 1 && me.y === bnk.w.y + 1) { meDx += WHEEL_STEP_ASIDE; if (this.actors.some((a) => a.npc.id === 'gristle' && a.w.x === me.x && a.w.y === me.y - 1)) meDy = WHEEL_STEP_DOWN }
      // at the shelf straight behind someone sat at a desk (the Pan's middle bay over Fell), up against the shelf, clear of his head
      if (this.actors.some((a) => a.npc.across && a.w.x === me.x && a.w.y === me.y + 1 && chairs.some((c) => c.x === a.w.x && c.y === a.w.y))) meDy -= BEHIND_DESK_LIFT
    }
    const meAt = this.nudges.ease('loin', sat ? 0 : meDx, sat ? 0 : meDy, dt)
    const lx = Math.round(meAt.x), ly = Math.round(meAt.y)
    if (sat) {
      // sat lower than the chair and a little to its side, so Tusker's face is clear over him, with his hand on Loin's head
      put(this.lookOf('loin'), this.player, 0, 1, true, SAT_DX, SAT_DY, SAT_CROP)
      const t = this.actors.find((a) => a.npc.id === 'tusker.mid' && !isWalking(a.w))
      if (t) {
        const ts = this.spriteFor(t.npc.who, t.w.dir, 0), ls = this.spriteFor(this.lookOf('loin'), me.dir, 0)
        const tx = Math.round(offX + sx + t.w.x * TP + TP / 2 - ts.width / 2), ty = Math.round(offY + t.w.y * TP + TP - ts.height + 1) + 5
        const lx = Math.round(offX + sx + me.x * TP + TP / 2 - ls.width / 2) + SAT_DX, ly = Math.round(offY + me.y * TP + TP - ls.height + 1) + SAT_DY + SAT_CROP
        const def = (C[t.npc.who] ?? C.tusker) as CastDef
        const shoulder = { x: tx + ts.width - 12, y: ty + 25 }, hand = { x: lx + Math.round(ls.width / 2) - 3, y: ly + 3 }
        people.push({ y: me.y + 1, draw: () => this.drawHand(pg, shoulder, hand, typeof def.shirt === 'string' ? def.shirt : '#4a6a3a', typeof def.hide === 'string' ? def.hide : '#c9a080') })
      }
    }
    else {
      // at a chair the scene walked him to (supper across from Agathe), he sits in it as she does
      const onChair = !isWalking(me) && chairs.some((c) => c.x === me.x && c.y === me.y)
      put(this.lookOf('loin'), this.player, 0, 1, true, lx, ly, onChair ? 5 : 0, ly ? mp.y : undefined)
    }
    const bob = grid(Math.sin(this.time * 5) * 1.5)
    // Gristle in Pip's place, his own size, as on the bridge: he walks a length behind (palFollow), never hops or bobs,
    // and he's never on anyone's shoulder. Closer than a length (Loin turned back to him), he stands off: back off
    // Loin's side beside him, off his heels below him, so his snout and ears never touch Loin. With nowhere to stand
    // he stands behind Loin, a little to the side. Pip rides Loin's shoulder, as far from him as she can get.
    if (pal && pal.c.who === 'gristle' && !sat) {
      const onMe = pal.w.x === me.x && pal.w.y === me.y
      const ddx = pp.x - mp.x, ddy = pp.y - mp.y
      const close = onMe ? 0 : Math.max(0, WITH_GAP - Math.abs(ddx) - Math.abs(ddy))
      const side = Math.abs(ddx) >= Math.abs(ddy)
      // over him, Loin's head would hide him: he stands off to one side, toward room (never into a hedge or a wall)
      const aside = !side && ddy < 0 ? (this.walkable(pal.w.x + 1, pal.w.y) ? 1 : this.walkable(pal.w.x - 1, pal.w.y) ? -1 : 0) : 0
      let toX = side ? Math.sign(ddx) * close * WITH_OFF_X : aside * close * WITH_OFF_X * 2
      let toY = !side && ddy > 0 ? close * WITH_OFF_Y : 0
      // beside him with no ground beyond (the ditch road's hedge), he stands off downward instead, never half on the hedge
      if (side && close > 0 && !this.walkable(pal.w.x + Math.sign(ddx), pal.w.y)) { toX = 0; toY = this.walkable(pal.w.x, pal.w.y + 1) ? close * WITH_OFF_Y : 0 }
      // stood a corner above him (the commonest rest after a turn), his head would be at Loin's ear: he stands off it,
      // out to his side and back up, as far as there's ground
      const gdx = pal.w.x - me.x, gdy = pal.w.y - me.y
      if (still && !isWalking(pal.w) && Math.abs(gdx) === 1 && gdy === -1) {
        toX = this.walkable(pal.w.x + gdx, pal.w.y) ? gdx * DIAG_OFF_X : 0
        toY = this.walkable(pal.w.x, pal.w.y - 1) ? -DIAG_OFF_Y : 0
      }
      // (Chapter 7 round 5) pressed up against Loin, as the line says, while they stand together in the clearing
      // (he keeps his length back as he follows, so from a tile or two off in a straight line, he's drawn in that close)
      let pressedOrder: number | undefined
      if (this.flags.has('c7.gristle.pressed') && this.map.id === 'gloamwood.clearing' && still && !isWalking(pal.w) && !isWalking(me) &&
        (gdx === 0) !== (gdy === 0) && Math.abs(gdx) + Math.abs(gdy) <= 2) {
        toX = gdx ? -Math.sign(gdx) * (Math.abs(gdx) * TP - PRESSED_SIDE) : 0
        toY = gdy ? -Math.sign(gdy) * (Math.abs(gdy) * TP - (gdy < 0 ? PRESSED_UP : PRESSED_DOWN)) : 0
        // (round 6) above him, off to a side with room, so he's against Loin's shoulder, never a head stacked on his head
        // (round 7) and only onto ground nobody stands on (the owlet, the lamp moth), on his row or the one he's pressed to
        const asideOpen = (x: number) => this.walkable(x, me.y - 1) && !tallOn(x, me.y - 1) && !tallOn(x, pal.w.y)
        if (gdy < 0) toX = (asideOpen(me.x + 1) ? 1 : asideOpen(me.x - 1) ? -1 : 0) * PRESSED_ASIDE
        // with no side to go to, he stays on his own tile, so his head is never drawn down onto Loin's
        if (gdy < 0 && toX === 0) toY = 0
        // (round 6) beside him, behind him, so his snout goes behind Loin's arm rather than over it
        if (gdx) pressedOrder = mp.y - 0.01
      }
      const e = this.nudges.ease('pip', toX, toY, dt)
      put(pal.c.who, pal.w, 2.1, 1, true, Math.round(e.x) + (onMe ? grid(9) : 0), Math.round(e.y) + (onMe ? -grid(3) : 0), 0, onMe ? mp.y - 0.02 : pressedOrder)
      // (Chapter 8 round 1) Squall, once she's Loin's, sat against Gristle on the cold side and moving when he moves:
      // half a length behind his rump side on, a little behind him face on, drawn behind him
      if (this.flags.has('squall') && (this.flags.has('c8.squall.given') || this.flags.has('c8.done'))) {
        const back = pal.w.dir === 'left' ? 1 : pal.w.dir === 'right' ? -1 : 0
        // (round 2) walking she keeps a few pixels off him, so the two never run together into one long animal; she
        // presses up against him only once they've stopped
        const gap = isWalking(pal.w) || isWalking(me) ? 1 : 0
        // (round 9) stopped facing right she sits a little further back, so her head clears his back legs as it does left
        // (round 10) unless someone's on the ground behind and below her (the salt crab): then she keeps in, off them
        const below = !!back && this.actors.some((a) => !a.off && a.w.y === pal.w.y + 1 && (a.w.x === pal.w.x + back || a.w.x === pal.w.x + 2 * back))
        const sdx = back ? back * grid(SQUALL_BACK + SQUALL_GAP * gap + (back < 0 && !gap && !below ? SQUALL_BACK_RIGHT : 0)) : grid(SQUALL_SIDE + SQUALL_GAP * gap)
        // (round 3) stopped side on she sits lower, beside him toward us and drawn in front, so her head shows clear of
        // his rump, never one piebald animal with him
        const sideStop = !!back && !gap
        const sdy = back ? grid(sideStop ? (below ? 4 : 6) : 2) : pal.w.dir === 'down' ? -grid(4 + SQUALL_GAP * gap) : grid(3 + SQUALL_GAP * gap)
        // (round 2) handed over: from the tile she walked to, eased onto his side, never a jump
        if (this.squallFrom) { this.nudges.ease('squall', this.squallFrom.x, this.squallFrom.y, 0); this.squallFrom = null }
        const se = this.nudges.ease('squall', sdx, sdy, dt)
        const gp = position(pal.w)
        put('squall', pal.w, 3.3, 1, true, Math.round(e.x + se.x) + (onMe ? grid(9) : 0), Math.round(e.y + se.y) + (onMe ? -grid(3) : 0), 0, (onMe ? mp.y - 0.02 : pressedOrder ?? gp.y + e.y / TP) + (sideStop ? 0.004 : -0.004))
      }
      // (Chapter 9) the night she goes out of the billet's window: off him until she's back on the sill
      const pipOut = this.flags.has('c9.pip.away')
      if (this.flags.has('pip') && !pipOut && pipOffLoin(this.flags)) {
        // (Chapter 7 round 4) after the knife Pip won't come down to his shoulder: she rides on Gristle's back instead,
        // small, a length behind Loin, until Sable's gate puts her back up
        const gp = position(pal.w)
        const gs = this.spriteFor(pal.c.who, pal.w.dir, this.frameOf(pal.w, 2.1)), ps = this.spriteFor('pip', pal.w.dir, 0, ON_GRISTLE_U)
        const gx = Math.round(offX + sx + gp.x * TP + TP / 2 - gs.width / 2) + Math.round(e.x) + (onMe ? grid(9) : 0)
        const gy = Math.round(offY + gp.y * TP + TP - gs.height + 1) + Math.round(e.y) + (onMe ? -grid(3) : 0)
        const gb = this.inkBox(gs)
        // on his back, toward his rump side on (clear of his head), her feet a little into his bristles
        const rump = pal.w.dir === 'left' ? 1 : pal.w.dir === 'right' ? -1 : 0
        const x = gx + Math.round((gb.l + gb.r) / 2 - ps.width / 2) + rump * grid(ON_GRISTLE_BACK)
        const y = gy + gb.t + grid(ON_GRISTLE_SINK) + (pal.w.dir === 'left' || pal.w.dir === 'right' ? grid(ON_GRISTLE_SIDE_DOWN) : 0) + (pal.w.dir === 'down' ? grid(ON_GRISTLE_BEHIND_DOWN) : 0) + (pal.w.dir === 'up' ? grid(ON_GRISTLE_BEHIND_UP) : 0) - Math.round(PERCH_PIP_FEET * ON_GRISTLE_U / PERCH_U)
        // (face on, his head is the top of him: she sits on the back behind it, drawn first, so only her head shows over his)
        const order = (onMe ? mp.y - 0.02 : pressedOrder ?? gp.y + e.y / TP) + (pal.w.dir === 'down' ? -0.005 : 0.003)
        people.push({ y: order, draw: () => pg.drawImage(ps, x, y) })
        this.pipRode = { x, y, t: this.time }
        this.pipHop = null
      }
      else if (this.flags.has('pip') && !pipOut) {
        // perched small on his shoulder (a size down, drawn at it), her feet on the line of his shoulders and her body out
        // past his cheek, so his eyes and snout are always clear: facing left or right the shoulder behind his snout,
        // face on or from behind the one away from Gristle
        const ls = this.spriteFor(this.lookOf('loin'), me.dir, 0), ps = this.spriteFor('pip', this.pipFaces ?? me.dir, 0, PERCH_U)
        // the shoulder away from him wherever he stands to a side; straight behind or ahead of Loin, the one behind
        // Loin's snout (face on, his right). She moves only once they've both stopped, never mid-step
        const gx = ddx * TP + e.x
        const sideOn = me.dir === 'left' || me.dir === 'right'
        const want: 1 | -1 = Math.abs(gx) > 8 ? (gx < 0 ? 1 : -1) : me.dir === 'right' ? -1 : 1
        // a shoulder is good with open ground beside it, nobody standing there (whoever he's talking to: she never sits
        // in the gap between them) and Gristle not right up against it: the one away from Gristle, else the other, else
        // neither, and she sits up behind his head (face on) or on his back (from behind), never over his face
        // (someone a corner above him on that side, stood or sat, has their middle at his shoulder: not that one either;
        // Gristle a corner above counts as anyone would)
        const cornerUp = (w: 1 | -1) => this.actors.some((a) => a.w.x === me.x + w && a.w.y === me.y - 1 && !isWalking(a.w)) ||
          (pal.w.x === me.x + w && pal.w.y === me.y - 1)
        // (round 21) nor someone sat on the ground beside him on his row: low as they are, their face is at his shoulder
        const satBeside = (w: 1 | -1) => this.actors.some((a) => a.w.x === me.x + w && a.w.y === me.y && !isWalking(a.w) && (a.as ?? a.npc.who).endsWith('.sat'))
        const sideOk = (w: 1 | -1) => this.walkable(me.x + w, me.y) && !tallOn(me.x + w, me.y) && !cornerUp(w) && !satBeside(w) && !(pal.w.x === me.x + w && pal.w.y === me.y)
        const rump = me.dir === 'left' ? 1 : me.dir === 'right' ? -1 : 0
        // where each seat puts her, with Loin stood `ox`, `oy` off his tile: on a shoulder; up behind his head (face on,
        // and side on toward his rump) or on his back (from behind); low on his chest under his jaw
        const seatAt = (seat: Seat, ox: number, oy: number): { x: number; y: number; order: number } | null => {
          const top = Math.round(offY + mp.y * TP + TP - ls.height + 1 + oy)
          const mid = Math.round(offX + sx + mp.x * TP + TP / 2 + ox - ps.width / 2)
          if (seat === 'left' || seat === 'right') {
            const way = seat === 'left' ? -1 : 1
            // (on the snout's side, side on, she sits further out and lower, in front of his chest, his face clear above her)
            const snoutSide = (me.dir === 'left' && way === -1) || (me.dir === 'right' && way === 1)
            const across = sideOn ? (snoutSide ? PERCH_SNOUT : PERCH_SIDE) : PERCH_OUT
            const x0 = Math.round(offX + sx + mp.x * TP + TP / 2 + ox + way * across - ps.width / 2)
            // (a hedge or a wall on her side (the ditch road): she keeps inside his tile's edge on that side, never over it)
            const edge = Math.round(offX + sx + mp.x * TP + (way > 0 ? TP : 0))
            const x = this.walkable(me.x + way, me.y) ? x0 : way > 0 ? Math.min(x0, edge - ps.width) : Math.max(x0, edge)
            return { x, y: top + PERCH_FEET - PERCH_PIP_FEET + (sideOn ? (snoutSide ? PERCH_SNOUT_DROP : PERCH_SIDE_DROP) : 0), order: mp.y + 0.02 }
          }
          if (seat === 'back') {
            if (me.dir === 'up') return { x: mid, y: top + PERCH_FEET - PERCH_PIP_FEET + grid(PERCH_BACK_DOWN), order: mp.y + 0.02 }
            // (peeking over his head, but never up past the top of the map into the dark: the inn's back wall)
            const peek = top - Math.round(ps.height * PERCH_PEEK)
            if (peek + this.blankTop(ps) < offY) return null
            // (behind his head: drawn before him, so only her head shows over his)
            return { x: mid + rump * grid(PERCH_BACK_SIDE), y: peek, order: mp.y - 0.02 }
          }
          // (in front of him, under his jaw and tusks, so his face is clear and all of her shows)
          if (me.dir === 'up') return null
          return { x: mid, y: top + grid(PERCH_CHEST) - this.blankTop(ps), order: mp.y + 0.02 }
        }
        // how much of her a seat puts over anyone else, Gristle included, as they'll stand once their nudges land (so
        // she never sits on Gristle's snout, nor on whoever was nudged aside into her shoulder)
        const inkOf = (c: HTMLCanvasElement, x: number, y: number) => { const b = this.inkBox(c); return { l: x + b.l, t: y + b.t, r: x + b.r, b: y + b.b } }
        const others: { l: number; t: number; r: number; b: number }[] = []
        const at = (c: HTMLCanvasElement, w: Walker, dx: number, dy: number, sit = 0) => {
          const q = inkOf(c, Math.round(offX + sx + w.x * TP + TP / 2 - c.width / 2) + dx, Math.round(offY + w.y * TP + TP - c.height + 1) + dy)
          others.push({ ...q, t: q.t + sit })
        }
        at(this.spriteFor(pal.c.who, pal.w.dir, 0), pal.w, Math.round(toX) + (onMe ? grid(9) : 0), Math.round(toY) + (onMe ? -grid(3) : 0))
        for (const a of this.actors) {
          const who = a.as ?? a.npc.who
          // (round 21) someone sat on the ground counts too, from their head down (`GROUND_SIT` below), so no seat covers their face
          if ((isLow(who) && !who.endsWith('.sat')) || Math.abs(a.w.x - me.x) > 2 || Math.abs(a.w.y - me.y) > 2) continue
          const seated = chairs.some((c) => c.x === a.w.x && c.y === a.w.y) && !isWalking(a.w)
          at(this.spriteFor(who, a.w.dir, 0), a.w, (shiftTo.get(a) ?? 0) + standOff(a) + along(a), (liftTo.get(a) ?? 0) + (LIES_LOW[a.npc.id] ?? 0) + sitsUp(a) + wheelUp(a),
            who.endsWith('.sat') ? GROUND_SIT : seated ? DESK_SIT[a.npc.id] ?? 5 : 0)
        }
        const hits = (seat: Seat) => {
          const s = seatAt(seat, meDx, meDy)
          if (!s) return Infinity
          const me2 = inkOf(ps, s.x, s.y)
          let n = 0
          for (const o of others) n += Math.max(0, Math.min(me2.r, o.r) - Math.max(me2.l, o.l)) * Math.max(0, Math.min(me2.b, o.b) - Math.max(me2.t, o.t))
          return n > PERCH_TOUCH ? n : 0
        }
        if (!this.perchSeat || (still && !isWalking(pal.w))) {
          const side = (w: 1 | -1): Seat => (w < 0 ? 'left' : 'right')
          const seats: Seat[] = [...([want, -want as 1 | -1]).filter((w) => sideOk(w)).map(side), 'back', 'low']
          this.perchSeat = pickSeat(seats, hits) ?? side(want)
        }
        const at0 = seatAt(this.perchSeat, lx, ly) ?? seatAt('low', lx, ly) ?? seatAt('back', lx, ly)
        // (Chapter 7 round 5) just off Gristle's back (she sat there the frame before): she hops up, in an arc, to the seat
        if (this.pipRode && this.time - this.pipRode.t < 0.25) this.pipHop = { x: this.pipRode.x, y: this.pipRode.y, t: this.time }
        this.pipRode = null
        // (Chapter 8 extras) a new seat on him (Loin settled, and her best seat moved): she hops there in the same small arc,
        // from wherever she was drawn last frame (mid-hop too); under reduced motion she's simply there, as before
        // (c8x1) and when he turns, whether or not her seat changes, so she never pops: from where her old seat sits on him
        // as he faces now (where she was drawn is on his snout once he's turned), and the hop goes round behind his head,
        // in front of him again only for its last few frames, so she never crosses his eye or snout
        const was = this.pipDrawn
        const turned = !!was && was.dir !== me.dir
        if (at0 && was && this.time - was.t < 0.25 && !REDUCED && (was.x !== at0.x || was.y !== at0.y) &&
          (was.seat !== this.perchSeat || (turned && Math.abs(was.x - at0.x) + Math.abs(was.y - at0.y) > 2))) {
          const from = turned && !this.pipHop && was.seat !== this.perchSeat ? seatAt(was.seat, lx, ly) ?? was : was
          this.pipHop = { x: from.x, y: from.y, t: this.time, from: turned ? mp.y - 0.02 : was.order }
        }
        const hop = this.pipHop, hk = hop ? (this.time - hop.t) / PIP_HOP_S : 1
        if (hk >= 1) this.pipHop = null
        if (at0 && hop && hk < 1) {
          const k = hk * hk * (3 - 2 * hk)
          const hx = Math.round(hop.x + (at0.x - hop.x) * k), hy = Math.round(hop.y + (at0.y - hop.y) * k - Math.sin(Math.PI * hk) * grid(PIP_HOP_UP))
          // (off Gristle's back, in front as before; seat to seat, behind his head but for its first and last moments)
          const order = hop.from === undefined ? mp.y + 0.03 : hk < HOP_ENDS ? hop.from : hk > 1 - HOP_ENDS ? at0.order : mp.y - 0.02
          people.push({ y: order, draw: () => pg.drawImage(ps, hx, hy) })
          this.pipDrawn = { seat: this.perchSeat, dir: me.dir, x: hx, y: hy, t: this.time, order }
        }
        else if (at0) {
          people.push({ y: at0.order, draw: () => pg.drawImage(ps, at0.x, at0.y) })
          this.pipDrawn = { seat: this.perchSeat, dir: me.dir, x: at0.x, y: at0.y, t: this.time, order: at0.order }
        }
        else this.pipDrawn = null
      }
    }
    else if (pal && pipTo && !(shoulder && !sat)) {
      // on the ground beside him: her hop slides in and out
      const e = this.nudges.ease('pip', pipTo.dx, grid(-3), dt)
      put(pal.c.who, pal.w, 2.1, 1, true, Math.round(e.x), Math.round(e.y + bob), 0, pipTo.order)
    }
    // her tile is over someone's head: she rides on his shoulder for it, so the rule shows rather than a blink
    else if (pal && shoulder && !sat) {
      // (Act II: perched small, as she rides with Gristle about, so his face is always clear)
      const perch = this.lookOf('loin') === 'loin2'
      const ls = this.spriteFor(this.lookOf('loin'), me.dir, 0), ps = perch ? this.spriteFor(pal.c.who, me.dir, 0, PERCH_U) : this.spriteFor(pal.c.who, me.dir === 'right' ? 'right' : 'left', 0)
      // on the shoulder behind his snout (facing left or right), else his right one: her feet at his shoulders; the other
      // one when someone stands close on that side and nobody on the other, so she's never behind their head. With
      // people close on both sides (the supper row) she sits further in, up on his back, inside his outline
      const crowdOn = (d: number) => tallOn(me.x + d, me.y) || tallOn(me.x + d, me.y + 1)
      const pref = me.dir === 'right' ? -1 : 1
      const both = crowdOn(pref) && crowdOn(-pref)
      const side = crowdOn(pref) && !crowdOn(-pref) ? -pref : pref
      const reach = both ? Math.max(0, Math.floor((ls.width - ps.width) / 2) - BACK_INSET) : ls.width / 2 - 6
      const tx = (mp.x - pp.x) * TP + side * (perch ? (me.dir === 'left' || me.dir === 'right' ? PERCH_SIDE : PERCH_OUT) : reach) + lx
      const ty = perch ? (mp.y - pp.y) * TP - ls.height + ly + ps.height + PERCH_FEET - PERCH_PIP_FEET + (me.dir === 'left' || me.dir === 'right' ? PERCH_SIDE_DROP : 0)
        : (mp.y - pp.y) * TP - ls.height + ly + grid(13) - (both ? grid(BACK_LIFT) : 0)
      const e = this.nudges.ease('pip', tx, ty, dt)
      const x = Math.round(offX + sx + pp.x * TP + TP / 2 - ps.width / 2 + e.x)
      const y = Math.round(offY + pp.y * TP + TP - ps.height + 1 + e.y)
      people.push({ y: mp.y + (both ? -0.01 : 0.02), draw: () => pg.drawImage(ps, x, y) })
    }
    this.nudges.sweep()
    if (!tint) {
      people.sort((a, b) => a.y - b.y).forEach((p2) => p2.draw())
      this.drawLight(g, offX + sx, offY)
      return
    }
    pg.clearRect(0, 0, W, H)
    people.sort((a, b) => a.y - b.y).forEach((p2) => p2.draw())
    this.drawLight(g, offX + sx, offY)
    if (!this.map.indoors && (timeOfDay(this.flags) === 'dusk' || (this.map.nightLamps && timeOfDay(this.flags) === 'night'))) this.drawLitWindows(g, offX + sx, offY)
    if (this.map.indoors && timeOfDay(this.flags) === 'night') this.drawDarkWindows(g, offX + sx, offY)
    if (this.flags.has('night') || this.flags.has('dusk')) this.drawGlows(g, offX + sx, offY, !this.flags.has('night'))
    ownLight.forEach((d) => d())
    pg.globalCompositeOperation = 'source-atop'
    pg.fillStyle = tint
    pg.fillRect(0, 0, W, H)
    pg.globalCompositeOperation = 'source-over'
    g.drawImage(pg.canvas, 0, 0)
    panes.forEach((d) => d())
  }

  /**
   * How someone looks now, by their cast id. Loin wears the jumper once he's put it on; through the night the closeup
   * says how he's hurt ('loin.hurt' after the glove, 'loin.branded' at the brand), and from the morning after he's 'loin.after'.
   * Everyone else is as they are, or as a scene's look beat left them on the map (the collector with his hat off).
   */
  lookOf(who: string): string {
    const states = ['loin.hurt', 'loin.branded', 'loin.after']
    // (lying in the road, the night rider's face is still his own; Chapter 8 round 13: and so is anyone's in a look that's
    // only how they're placed, sat or held, with no face of its own in the cast: Ivo sat on the salt is still Ivo)
    if (who !== 'loin' && !states.includes(who)) return faceLook(this.actors.find((a) => a.as && a.npc.who === who)?.as, who, (l) => !!C[l])
    // Act II: the hunter, whatever the closeup (the closeups are Act I's)
    if (who === 'loin' && this.flags.has('c5')) return 'loin2'
    const close = this.closeup?.who
    const state = who !== 'loin' ? who.slice(4)
      : close && states.includes(close) ? close.slice(4)
        : this.flags.has('c4.dawn') ? '.after' : ''
    return `loin${this.flags.has('c4.jumper') ? '.jumper' : ''}${state}`
  }

  /** Where Loin's sprite starts on the grid, last frame: the hint keeps off his head. */
  private meTop = H
  /** (Chapter 8 round 1) Where everybody else was drawn this frame, so the objective box never sits on the one it sends you to. */
  private othersUp: { x: number; y: number; w: number; h: number; person?: boolean }[] = []

  private peopleCtx: CanvasRenderingContext2D | null = null

  /** A layer the size of the grid for the people, reused every frame. */
  /** How many empty rows a sprite has over its art (measured once per sprite). */
  private blankTop(c: HTMLCanvasElement): number {
    let n = this.blanks.get(c)
    if (n === undefined) {
      const d = c.getContext('2d')?.getImageData(0, 0, c.width, c.height).data
      n = 0
      if (d) {
        rows: for (; n < c.height; n++) for (let i = 0; i < c.width; i++) if (d[(n * c.width + i) * 4 + 3]! > 0) break rows
      }
      this.blanks.set(c, n)
    }
    return n
  }
  private blanks = new WeakMap<HTMLCanvasElement, number>()

  /** What's drawn of a sprite: the box round its pixels that aren't clear, in its own pixels. */
  private inkBox(c: HTMLCanvasElement): { l: number; t: number; r: number; b: number } {
    let box = this.inks.get(c)
    if (!box) {
      const d = c.getContext('2d')?.getImageData(0, 0, c.width, c.height).data
      let l = c.width, t = c.height, r = 0, b = 0
      if (d) for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
        if (d[(y * c.width + x) * 4 + 3]! === 0) continue
        l = Math.min(l, x); t = Math.min(t, y); r = Math.max(r, x + 1); b = Math.max(b, y + 1)
      }
      box = r > l ? { l, t, r, b } : { l: 0, t: 0, r: 0, b: 0 }
      this.inks.set(c, box)
    }
    return box
  }
  private inks = new WeakMap<HTMLCanvasElement, { l: number; t: number; r: number; b: number }>()

  private peopleLayer(): CanvasRenderingContext2D {
    if (!this.peopleCtx) {
      const c = document.createElement('canvas')
      c.width = W
      c.height = H
      this.peopleCtx = c.getContext('2d')!
      this.peopleCtx.imageSmoothingEnabled = false
    }
    return this.peopleCtx
  }

  private paneCache = new Map<HTMLCanvasElement, HTMLCanvasElement>()
  /**
   * (Chapter 7 round 3) Only the lit pane of a lantern in a sprite (its two yellows, LANTERN_PANE), with a pixel of warm
   * fringe round it: drawn after the light on the people, so the flame isn't dimmed with the one carrying it.
   */
  private paneOf(s: HTMLCanvasElement): HTMLCanvasElement {
    const had = this.paneCache.get(s)
    if (had) return had
    const c = document.createElement('canvas')
    c.width = s.width
    c.height = s.height
    const src = s.getContext('2d')!.getImageData(0, 0, s.width, s.height).data
    const lg = c.getContext('2d')!
    const out = lg.createImageData(s.width, s.height)
    const d = out.data
    const pane = (i: number) => (src[i + 3] ?? 0) > 0 && LANTERN_PANE.some(([r, gg, b]) => src[i] === r && src[i + 1] === gg && src[i + 2] === b)
    const set = (i: number, r: number, gg: number, b: number, a: number) => { if ((d[i + 3] ?? 0) >= a) return; d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = a }
    for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) {
      const i = (y * s.width + x) * 4
      if (!pane(i)) continue
      for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
        const nx = x + ox, ny = y + oy
        if (nx >= 0 && ny >= 0 && nx < s.width && ny < s.height) set((ny * s.width + nx) * 4, 255, 176, 86, 110)
      }
    }
    for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) {
      const i = (y * s.width + x) * 4
      if (pane(i)) { d[i] = src[i]!; d[i + 1] = src[i + 1]!; d[i + 2] = src[i + 2]!; d[i + 3] = 255 }
    }
    lg.putImageData(out, 0, 0)
    this.paneCache.set(s, c)
    return c
  }

  private ownLitCache = new Map<HTMLCanvasElement, { tint: string; c: HTMLCanvasElement }>()
  /** A sprite under a light of its own (OWN_LIGHT), kept while the light holds. */
  private ownLit(s: HTMLCanvasElement, tint: string): HTMLCanvasElement {
    const had = this.ownLitCache.get(s)
    if (had && had.tint === tint) return had.c
    const c = document.createElement('canvas')
    c.width = s.width
    c.height = s.height
    const lg = c.getContext('2d')!
    lg.drawImage(s, 0, 0)
    lg.globalCompositeOperation = 'source-atop'
    lg.fillStyle = tint
    lg.fillRect(0, 0, c.width, c.height)
    this.ownLitCache.set(s, { tint, c })
    return c
  }

  /** The light on the people, flat: night's blue, the evening's gold, or none by day. */
  private flatTint(): string | null {
    // (Chapter 7 round 1) under Gloamwood's trees (a deep map) the night is darker and bluer, the dusk longer and
    // redder, and the morning after comes in grey and pink
    const deep = !!this.map.deep
    if (this.flags.has('night')) return deep ? 'rgba(10,18,46,.52)' : 'rgba(17,29,54,.42)'
    if (deep && this.flags.has('c7.dawn')) return 'rgba(150,140,160,.3)'
    if (timeOfDay(this.flags) !== 'dusk') return null
    if (deep) return 'rgba(214,92,52,.3)'
    return this.map.indoors ? 'rgba(240,160,80,.1)' : 'rgba(255,146,40,.24)'
  }

  /** The evening outdoors: the houses' windows lit, lamp-yellow panes over the dusk, a little glow round each. */
  private drawLitWindows(g: CanvasRenderingContext2D, ox: number, oy: number): void {
    const u = (v: number) => Math.round(v * S)
    // (a window the story has put out, the bakery's after the stew, stays dark, as looking at it says)
    const dark = this.decorShown().filter((d) => d.who === 'window.dark')
    this.map.rows.forEach((row, ty) => {
      for (let tx = 0; tx < row.length; tx++) {
        if (tileAt(this.map, tx, ty)?.art !== 'housewindow' || dark.some((d) => d.x === tx && d.y === ty)) continue
        const x = ox + tx * TP, y = oy + ty * TP
        if (x < -TP || x > W || y < -TP || y > H) continue
        g.fillStyle = 'rgba(255,196,96,.16)'
        g.fillRect(x + u(2), y + u(2), u(12), u(11))
        g.fillStyle = '#f4c25a'
        g.fillRect(x + u(4), y + u(4), u(8), u(7))
        g.fillStyle = '#ffe6a0'
        g.fillRect(x + u(4), y + u(4), u(8), u(2))
        g.fillStyle = '#6a4a2a'
        g.fillRect(x + u(7), y + u(4), u(1), u(7))
      }
    })
  }

  /** At night a lantern or a lamp set down makes its own ring of warm light round it, dithered like the rest. */
  private drawGlows(g: CanvasRenderingContext2D, ox: number, oy: number, dusk = false): void {
    // (Chapter 6 round 3) and a lantern carried goes with whoever carries it, the light on the hand it's in
    // (Chapter 7 round 1) Sable's lantern once lit goes with her too, and the lamp moth glows where it sits
    const lit = (a: Actor) => { const who = a.as ?? a.npc.who; return who.endsWith('.lantern') ? 'lantern' : who === 'sable' ? 'sable' : who === 'moth' ? 'moths' : null }
    const carried = this.actors.flatMap((a) => { const who = lit(a); if (!who || a.off) return []; const q = position(a.w); return [{ who, x: q.x + (who === 'lantern' || who === 'sable' ? 0.3 : 0), y: q.y }] })
    // (Chapter 8 round 1) the Pan's lamps on their poles, turned up high, each a warm pool on the salt
    const lamps = this.map.id === 'pan.flats' ? this.map.rows.flatMap((row, y) => [...row].flatMap((_, x) => (tileAt(this.map, x, y)?.art === 'lamp' ? [{ who: 'lamp.pole', x, y }] : []))) : []
    const heathNight = !dusk && this.map.id.startsWith('heath.')
    for (const d of [...this.decorShown(), ...carried, ...lamps]) {
      // (Chapter 8 round 3) the camp's banners have a lamp hung on the pole at night, a small warm ring under it
      if (heathNight && d.who === 'banner') {
        const bx = ox + d.x * TP, by = oy + d.y * TP
        g.fillStyle = 'rgba(255,206,130,.18)'
        g.beginPath(); g.ellipse(bx + TP / 2, by + TP * 0.7, TP * 1.0, TP * 0.6, 0, 0, Math.PI * 2); g.fill()
        const u = (v: number) => Math.round(v * S)
        g.fillStyle = '#2a2a34'; g.fillRect(bx + u(2), by - u(9), u(3), u(1)); g.fillRect(bx + u(4), by - u(9), u(1), u(2))
        g.fillStyle = '#f4dc8a'; g.fillRect(bx + u(3), by - u(7), u(3), u(3))
        g.fillStyle = '#fff2c0'; g.fillRect(bx + u(4), by - u(6), u(1), u(1))
        continue
      }
      // (Chapter 8 round 1) at dusk only the camp's cook fire, which is lit
      if (dusk && d.who !== 'cookfire') continue
      // (Chapter 8 round 3) the fire's own light on the grass round it, warm and fading out over two or three tiles
      if (d.who === 'cookfire' && this.map.id === 'heath.camp') {
        const cx = ox + d.x * TP + TP / 2, cy = oy + d.y * TP + TP * 0.6
        for (const [k, a] of [[2.6, 0.12], [1.9, 0.15], [1.2, 0.2]] as const) {
          g.fillStyle = `rgba(255,170,80,${a})`
          g.beginPath(); g.ellipse(cx, cy, TP * k * 1.15, TP * k * 0.8, 0, 0, Math.PI * 2); g.fill()
        }
      }
      // (Chapter 7) and Gloamwood's lamp moths, a smaller ring where they settle, and the toadstools, paler and smaller
      if (d.who !== 'lantern' && d.who !== 'sable' && d.who !== 'lamp.cup' && d.who !== 'moths' && d.who !== 'toadstools' && d.who !== 'cookfire' && d.who !== 'lamp.pole') continue
      // (round 2) Sable's, under the trees, the brightest thing there: a bigger pool than a lantern set down
      const R = TP * (d.who === 'sable' ? 3.4 : d.who === 'lantern' || d.who === 'lamp.pole' ? 2.6 : d.who === 'cookfire' ? (dusk ? 3.4 : 2.4) : d.who === 'moths' ? 1.6 : d.who === 'toadstools' ? 0.9 : 2)
      const cx = ox + d.x * TP + TP / 2, cy = oy + d.y * TP + TP / 2
      // (Chapter 8 round 2) the Pan's lamps: a clear warm ellipse on the salt, no dither in it
      if (d.who === 'lamp.pole') {
        g.fillStyle = 'rgba(255,206,130,.2)'
        g.beginPath(); g.ellipse(cx, oy + d.y * TP + TP * (d.y < 8 ? 1.2 : -0.2), TP * 1.9, TP * 1.05, 0, 0, Math.PI * 2); g.fill()
        // (round 9) "Moths round it": three pale flecks circling the lamp's head, each on its own loop (still under
        // Reduce Motion)
        const u = (v: number) => Math.round(v * S)
        const hx = ox + d.x * TP + u(8), hy = oy + d.y * TP + u(2)
        // (each a pale wing over a dark one, so it reads on the lamp's own pale pool as on the night salt)
        for (let k = 0; k < 3; k++) {
          const a = (REDUCED ? 0 : this.time * (1.6 + k * 0.5)) * (k % 2 ? -1 : 1) + k * 2.1 + d.x
          const mx = hx + u(Math.round(Math.cos(a) * (6 + k))), my = hy + u(Math.round(Math.sin(a) * (3 + k % 2) - 1))
          g.fillStyle = '#5a5448'; g.fillRect(mx, my + u(1), u(1), u(1))
          g.fillStyle = '#fff6d8'; g.fillRect(mx, my, u(1), u(1))
        }
        continue
      }
      g.fillStyle = d.who === 'toadstools' ? 'rgba(200,236,210,.2)' : 'rgba(255,196,110,.22)'
      for (let y = Math.floor(cy - R); y < cy + R; y++) for (let x = Math.floor(cx - R); x < cx + R; x++) {
        const k = Math.hypot(x - cx, y - cy) / R
        if (k < 1 && (BAYER[(y & 3) * 4 + (x & 3)] ?? 1) < (1 - k) * 0.9) g.fillRect(x, y, 1, 1)
      }
    }
  }

  /** A room's windows at night, from inside: the panes dark, a star or two in them, never the day's blue. */
  private drawDarkWindows(g: CanvasRenderingContext2D, ox: number, oy: number): void {
    const u = (v: number) => Math.round(v * S)
    this.map.rows.forEach((row, ty) => {
      for (let tx = 0; tx < row.length; tx++) {
        if (tileAt(this.map, tx, ty)?.art !== 'window') continue
        const x = ox + tx * TP, y = oy + ty * TP
        if (x < -TP || x > W || y < -TP || y > H) continue
        g.fillStyle = '#16203a'
        g.fillRect(x + u(4), y + u(3), u(8), u(6))
        g.fillStyle = '#2a3658'
        g.fillRect(x + u(4), y + u(3), u(8), u(1))
        g.fillStyle = '#7a5a3a'
        g.fillRect(x + u(7), y + u(3), u(1), u(6))
        g.fillStyle = '#c8d0e0'
        g.fillRect(x + u(5) + ((tx * 3) % 2) * u(4), y + u(5), 1, 1)
      }
    })
  }

  /** Indoors a warm room with dark corners; outdoors morning light through the trees. Dithered, never smooth. */
  private drawLight(g: CanvasRenderingContext2D, ox = 0, oy = 0): void {
    const dusk = timeOfDay(this.flags) === 'dusk'
    // (Chapter 8 round 2) the Pan at night: a flat dark over the salt with a sparse dither, never a screen door; and the
    // camp at dusk warmer and more violet, the evening rather than mud
    const pan = this.map.id === 'pan.flats' && this.flags.has('night')
    const camp = this.map.id === 'heath.camp' && dusk
    // (Chapter 8 round 3) the heath at night after the Pan, camp and road: the Pan's moonlight, blue-grey all over with
    // darker dithered edges, never the day's green under a screen of dots; warm pools cut at the fire and the lamps
    const heath = this.flags.has('night') && this.map.id.startsWith('heath.')
    const deep = !!this.map.deep, dawn = deep && this.flags.has('c7.dawn') && !this.flags.has('night')
    const key = `${this.map.id}:${this.flags.has('night') ? 'n' : dawn ? 'm' : dusk ? 'e' : 'd'}`
    if (!this.light || this.lightKey !== key) {
      this.lightKey = key
      const night = this.flags.has('night')
      const c = document.createElement('canvas')
      c.width = W
      c.height = H
      const lg = c.getContext('2d')!
      const indoors = !!this.map.indoors
      const img = lg.createImageData(W, H)
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4
        const dx = (x - W / 2) / (W / 2), dy = (y - H / 2) / (H / 2)
        const d = Math.sqrt(dx * dx + dy * dy)
        const dark = pan ? 0.16 + Math.max(0, d - 0.4) * 0.5 : night ? (deep ? 0.6 : 0.45) + Math.max(0, d - 0.3) * 0.6 : dawn ? 0.06 + Math.max(0, d - 0.55) * 0.8 : deep && dusk ? 0.12 + Math.max(0, d - 0.45) * 0.8 : indoors ? Math.max(0, d - 0.8) * 0.8 : Math.max(0, d - 0.95) * 0.5
        const b = BAYER[(y & 3) * 4 + (x & 3)] ?? 1
        if (heath) {
          const edge = 0.22 + Math.max(0, d - 0.35) * 0.65
          if (b >= edge) { img.data[i] = 17; img.data[i + 1] = 29; img.data[i + 2] = 64; img.data[i + 3] = 112 }
          else { img.data[i] = 10; img.data[i + 1] = 18; img.data[i + 2] = 44; img.data[i + 3] = 170 }
        }
        else if (pan && b >= dark) { img.data[i] = 17; img.data[i + 1] = 29; img.data[i + 2] = 64; img.data[i + 3] = 92 }
        else if (camp && b < Math.max(0, d - 0.45) * 0.9) { img.data[i] = 52; img.data[i + 1] = 30; img.data[i + 2] = 88; img.data[i + 3] = 120 }
        else if (camp) { const up = y / H; img.data[i] = Math.round(120 + 135 * up); img.data[i + 1] = Math.round(70 + 50 * up); img.data[i + 2] = Math.round(140 - 100 * up); img.data[i + 3] = 84 }
        else if (night && !deep && d < 0.25 && b < (0.25 - d) * 0.4) { img.data[i] = 255; img.data[i + 1] = 190; img.data[i + 2] = 110; img.data[i + 3] = 50 }
        else if (b < dark) { img.data[i] = deep ? 8 : 17; img.data[i + 1] = deep ? 14 : 29; img.data[i + 2] = deep ? 40 : 54; img.data[i + 3] = deep && night ? 175 : 150 }
        // (Chapter 7 round 1) the morning after under the trees: grey light with pink in it
        else if (dawn) { img.data[i] = 168; img.data[i + 1] = 156; img.data[i + 2] = 172; img.data[i + 3] = b < 0.5 ? 92 : 64 }
        else if (deep && dusk && !indoors && b < Math.max(0, d - 0.3) * 0.9) { img.data[i] = 70; img.data[i + 1] = 34; img.data[i + 2] = 80; img.data[i + 3] = 130 }
        else if (deep && dusk && !indoors) { img.data[i] = 214; img.data[i + 1] = 84; img.data[i + 2] = 44; img.data[i + 3] = 118 }
        // a lamp's warmth in the middle of a room, faint enough never to read as dirt on the floor
        else if (indoors && d < 0.35 && b < (0.35 - d) * 0.15) { img.data[i] = 255; img.data[i + 1] = 226; img.data[i + 2] = 170; img.data[i + 3] = 16 }
        // the evenings: low gold light, dithered warm over everything outdoors and darker toward the top and the edges
        else if (dusk && !indoors && b < Math.max(0, d - 0.55) * 0.9) { img.data[i] = 60; img.data[i + 1] = 36; img.data[i + 2] = 64; img.data[i + 3] = 110 }
        else if (dusk && !indoors) { img.data[i] = 255; img.data[i + 1] = 146; img.data[i + 2] = 40; img.data[i + 3] = 78 }
        else if (dusk && indoors && b < 0.5) { img.data[i] = 240; img.data[i + 1] = 160; img.data[i + 2] = 80; img.data[i + 3] = 36 }
      }
      lg.putImageData(img, 0, 0)
      this.light = c
    }
    if (pan) { g.drawImage(this.panLight(ox, oy), 0, 0); return }
    if (heath || camp) {
      // the colour half drained out under the moon, as on the Pan's salt; the evening keeps its colour
      if (heath) {
        g.save()
        g.globalCompositeOperation = 'saturation'
        g.globalAlpha = 0.5
        g.fillStyle = '#808080'
        g.fillRect(0, 0, W, H)
        g.restore()
      }
      g.drawImage(this.heathLight(ox, oy, heath), 0, 0)
      return
    }
    // (Chapter 7 round 2) the first light under the trees: the colour drained half out of everything before the grey
    // and pink go over it, so it never reads as the day
    if (dawn) {
      g.save()
      g.globalCompositeOperation = 'saturation'
      g.globalAlpha = 0.55
      g.fillStyle = '#808080'
      g.fillRect(0, 0, W, H)
      g.restore()
    }
    g.drawImage(this.light, 0, 0)
  }

  /**
   * (Chapter 8 round 2) The night's overlay for the Pan, cut where the light is its own: the chalk lines left bright as
   * if they gave light, and a clear warm ellipse under each lamp with no dither in it, so the strip reads at a glance.
   */
  private panLight(ox: number, oy: number): HTMLCanvasElement {
    const c = this.panCut ?? (this.panCut = document.createElement('canvas'))
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H }
    const pg = c.getContext('2d')!
    pg.globalCompositeOperation = 'source-over'
    pg.clearRect(0, 0, W, H)
    pg.drawImage(this.light!, 0, 0)
    pg.globalCompositeOperation = 'destination-out'
    pg.fillStyle = '#000'
    this.map.rows.forEach((row, ty) => {
      for (let tx = 0; tx < row.length; tx++) {
        const art = tileAt(this.map, tx, ty)?.art
        const x = ox + tx * TP, y = oy + ty * TP
        if (x < -TP * 3 || x > W + TP * 3 || y < -TP * 3 || y > H + TP * 3) continue
        if (art === 'startline') pg.fillRect(x + Math.round(TP * 5 / 16), y, Math.round(TP * 6 / 16), TP)
        if (art === 'lamp') {
          // the pool on the salt under it, toward the strip
          const cy = y + TP * (ty < 8 ? 1.2 : -0.2)
          pg.beginPath(); pg.ellipse(x + TP / 2, cy, TP * 1.9, TP * 1.05, 0, 0, Math.PI * 2); pg.fill()
        }
      }
    })
    pg.globalCompositeOperation = 'source-over'
    return c
  }

  /**
   * (Chapter 8 round 3) The heath's overlay, at night or (the camp) at dusk, cut where the light is its own: a warm pool
   * round the cook fire, and at night one under each banner's lamp, so the fire reads as the evening's middle.
   */
  private heathLight(ox: number, oy: number, night: boolean): HTMLCanvasElement {
    const c = this.panCut ?? (this.panCut = document.createElement('canvas'))
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H }
    const pg = c.getContext('2d')!
    pg.globalCompositeOperation = 'source-over'
    pg.clearRect(0, 0, W, H)
    pg.drawImage(this.light!, 0, 0)
    pg.globalCompositeOperation = 'destination-out'
    for (const d of this.decorShown()) {
      const cx = ox + d.x * TP + TP / 2, cy = oy + d.y * TP + TP / 2
      if (d.who === 'cookfire') {
        // soft edged: rings from the outside in, each cutting a little more
        for (const [k, a] of [[2.4, 0.25], [1.9, 0.3], [1.4, 0.4], [0.9, 0.5]] as const) {
          pg.globalAlpha = a
          pg.beginPath(); pg.ellipse(cx, cy, TP * k * 1.15, TP * k * 0.85, 0, 0, Math.PI * 2); pg.fill()
        }
      }
      if (night && d.who === 'banner') {
        pg.globalAlpha = 0.55
        pg.beginPath(); pg.ellipse(cx, cy + TP * 0.2, TP * 1.1, TP * 0.75, 0, 0, Math.PI * 2); pg.fill()
      }
    }
    pg.globalAlpha = 1
    pg.globalCompositeOperation = 'source-over'
    return c
  }

  private drawRide(g: CanvasRenderingContext2D): void {
    const r = this.ride!
    const ride = r.ride
    const v = r.view
    // the Pixel Road's frame goes on the screen first (draw()); pokeHog's own art goes over it on the grid, so the world
    // canvas starts clear
    g.clearRect(0, 0, W, H)
    const cam = v.camArtPx * ART_K
    this.drawScenery(g, ride.scene, cam)
    // (Chapter 7 round 1) Gloamwood's own: oaks over the road, no sky, the track dirt under the trees
    if (ride.world === 'gloamwood') this.drawWood(g, cam)
    // (Chapter 8 round 1) the heath and the Pan, pokeHog's own over the Pixel Road's meadow: no barns, no fences, no tarmac
    if (ride.world === 'heath') this.drawHeath(g, cam, ride.id === 'c8.chase')
    if (ride.world === 'pan') this.drawPan(g, cam)
    // (Chapter 9) Bridgewater: its streets, its rivers, and the Baron's gold bridges over them
    if (ride.world === 'city') this.drawCity(g, cam)
    this.drawBoards(g)
    const total = ride.minutes * 60
    // somewhere to arrive: the bridge at Bramblecross comes into view up the valley over the last stretch of the haul,
    // far off across the fields, the road still to go
    if (ride.arrive === 'bridge') {
      const near = Math.max(0, (r.done / total - 0.82) / 0.18)
      // (under Reduce Motion it doesn't slide in: it's simply there, where it ends up)
      if (near > 0) this.drawFarBridge(g, Math.round(W + 40 - (v.reduced ? 1 : near) * 190))
    }
    // the road out goes over the same bridge two minutes from home: Coyle on the bank at its near end, up above the road,
    // so Loin rides past under him as he says goodbye, and on over the river
    if (ride.open && v.bridgeM !== null) {
      const bx = Math.round(v.gridOf(v.bridgeM))
      if (bx - BRIDGE_BANK < W && bx + BRIDGE_LEN + 8 > 0) {
        const top = v.roadTop(bx + BRIDGE_LEN / 2)
        this.drawBridge(g, bx, top)
        const passed = r.done > BRIDGE_AT
        // on the far verge at the bridge's near end, his feet on the ground line behind the road: smaller with the
        // distance, a bike length up the road from Loin as he says goodbye
        const cs = this.spriteFor('coyle', passed ? 'right' : 'left', 0, COYLE_BANK_U)
        const cx = bx + BRIDGE_COYLE_DX - Math.round(cs.width / 2), cy = top + 1 - cs.height
        oval(g, cx + cs.width / 2, top, 8, 2, 'rgba(10,20,10,.3)')
        g.drawImage(cs, cx, cy)
        // a hand up as Loin comes by, two frames, while he's near
        if (Math.abs(r.done - BRIDGE_AT) < 24) this.drawWave(g, cx, cy, cs.width, passed, v.reduced ? 1 : Math.floor(this.time * 3) % 2, COYLE_BANK_U / S)
      }
    }
    // Loin on his bike, the ghost where the ride puts them, all pedalling at their cadence, wheels on the road and
    // leaning with it, as the app's riders do on a grade
    const onRoad = (who: string, x: number, lane: number) => v.roadTop(x + 27) + lane - 30 - this.bikeFor(who).height
    // (Chapter 8 round 4) on the Pan the riders go on a layer of their own, so the strip's chalk, the starter's lamp and
    // the lamps' glow can go over the night's tint, bright, and still under the riders
    const lay = ride.world === 'pan' ? this.riderLayer(g) : null
    const rg = lay ?? g
    const rideOn = (who: string, x: number, y: number, crank: number) => {
      const b = this.bikeFor(who)
      const px = x + 27, py = y + 30 + b.height
      const tilt = v.roadTilt(px)
      if (Math.abs(tilt) < 0.004) return this.drawRider(rg, who, x, y, crank)
      rg.save()
      rg.translate(px, py)
      rg.rotate(-tilt)
      rg.translate(-px, -py)
      this.drawRider(rg, who, x, y, crank)
      rg.restore()
    }
    const crank = v.crank, others = v.crankOthers
    if (ride.ghost) {
      const at = ride.ghostAt ?? 'behind'
      let gx = at === 'ahead' ? ride.ghostGap ?? 330 : at === 'beside' ? 236 : 117
      const lane = at === 'ahead' ? LANE_AHEAD : at === 'beside' ? LANE_FAR : LANE_NEAR
      // how you've ridden the last half minute moves them: the gap is the warning, and the praise
      const last = r.samples.slice(-30)
      const mean = last.length ? last.reduce((a, b) => a + b, 0) / last.length : (ride.low + ride.high) / 2
      const over = Math.max(0, Math.min(1, (mean - ride.high) / 0.25)), under = Math.max(0, Math.min(1, (ride.low - mean) / 0.25))
      // someone ahead comes back to you when you ride too hard, and gets away when you ride too easy
      if (at === 'ahead') gx = Math.min(420, gx - Math.round(over * (gx > 330 ? 160 : 90)) + Math.round(under * 70))
      // (Chapter 8 round 1) a wheel ahead in a line, ridden too hard Loin comes up half-wheeling her, never into her bike
      if (at === 'ahead' && (ride.ghostGap ?? 330) < 330) gx = Math.max(LOIN_RIDER_X + HALF_WHEEL, gx)
      // someone beside you drops back when you ride too hard, and goes up the road when you ride too easy
      // dropping back, he goes a whole bike length and more behind (his front wheel clear of Loin's back one), quickly,
      // never to sit in Loin's outline
      // all the way back, his bike's front is a clear gap behind Loin's back (wider bikes, the tricycle, go further)
      const back = Math.min(1, over * 8)
      const clear = Math.max(145, 236 - (LOIN_RIDER_X - 6 - 3 - this.bikeFor(ride.ghost).width))
      if (at === 'beside') gx += Math.round(under * 40) - Math.round(back * back * (3 - 2 * back) * clear)
      // riders on your wheel, and the one further back: ridden too easy they come by and go up the road (Barnaby waits
      // at the top of the hill), out in the far lane as they pass; in the band or harder they stay on it, a little
      // further back the harder it's ridden
      // (the pass itself is a move of a few seconds, out into the far lane before it reaches Loin: r.pass)
      const fall = at === 'behind' ? wheelDrift(mean, ride.low, ride.high).back * (1 - r.pass) : 0
      const passLane = (from: number, to: number, k: number) => (k < 0.5 ? from + (LANE_FAR - from) * k * 2 : LANE_FAR + (to - LANE_FAR) * (k - 0.5) * 2)
      let laneG = lane
      if (at === 'behind') {
        const p = passPlace(r.pass, WHEEL_X, UP_X)
        gx = Math.round(p.x - 22 * fall)
        // near the top of the hill, gone up the road, Barnaby is at the top: well up it, by the edge of the picture,
        // never a bike ahead as he says he's there (r.pass is how far the pass has gone)
        if (ride.grade === 'climb') gx += Math.round(HILL_UP_MORE * r.pass * Math.max(0, Math.min(1, (r.done / (ride.minutes * 60) - 0.85) / 0.1)))
        laneG = passLane(LANE_NEAR, LANE_AHEAD, p.lane)
      }
      // (Chapter 8 round 2) Loin's pull: the whole line drops back behind him, in order, and comes past again after it
      const pull = linePull(ride, r.done / (ride.minutes * 60))
      if (pull > 0 && ride.line) gx = Math.round(gx - pull * (gx - LOIN_RIDER_X + (ride.line.length + 1) * LINE_GAP))
      if (ride.also) {
        // Hester, further back, goes a moment after Barnaby and comes back a moment before him
        const p = passPlace(Math.max(0, Math.min(1, r.pass * 1.15 - 0.15)), ALSO_WHEEL_X, ALSO_UP_X)
        let ax = Math.round(p.x - 22 * fall)
        // (Chapter 8 round 3) in Loin's pull the one at the back keeps her wheel's gap behind the line as it drops back,
        // never piled up on its last rider
        if (pull > 0 && ride.line) ax = Math.round(ax + pull * (gx - LINE_GAP - ax))
        rg.globalAlpha = 0.9
        rideOn(ride.also, ax, onRoad(ride.also, ax, passLane(LANE_NEAR + 2, LANE_AHEAD - 2, p.lane)), others + 3.1)
      }
      // (Chapter 8 round 1) the rest of the line up the road ahead of the ghost, a wheel apart, furthest first
      if (ride.line) for (let i = ride.line.length - 1; i >= 0; i--) {
        const who = ride.line[i]!, lx = gx + (i + 1) * LINE_GAP
        rg.globalAlpha = 0.9
        rideOn(who, lx, onRoad(who, lx, laneG), others + 0.6 * (i + 2))
      }
      // (Chapter 8 round 2) the bracket's rider for the round Ivo has called
      const ghostNow = ghostAt(ride, r.done / (ride.minutes * 60))
      rg.globalAlpha = 0.9
      rideOn(ghostNow, gx, onRoad(ghostNow, gx, laneG), others + 1.7)
      rg.globalAlpha = 1
    }
    const loinY = onRoad('loin', LOIN_RIDER_X, LANE_NEAR)
    rideOn('loin', LOIN_RIDER_X, loinY, crank)
    // Pip flies alongside, a little ahead, as if she knows the way, over the road and clear of the cards in the sky
    // (on the road out too: she flies the whole way, clear of his head and of Coyle at the bridge)
    if (ride.pip) {
      // flying: wings out, two frames of a flap
      // (held still under Reduce Motion, wings out)
      const t = v.reduced ? 0 : this.time
      const s = this.spriteFor('pip', 'right', Math.floor(t * 8) % 2 ? 6 : 7)
      rg.drawImage(s, 252 + Math.round(Math.sin(t * 0.7) * 9), loinY - 12 + Math.round(Math.sin(t * 3) * 3))
    }
    // the light the ride is ridden in reaches pokeHog's own art too, as the Pixel Road's golden hour warms its ground
    const light = this.rideLight()
    const tint = light.night ? 'rgba(18,26,64,.38)' : light.golden ? 'rgba(232,128,48,.17)' : null
    const tintOn = (c: CanvasRenderingContext2D) => {
      if (!tint) return
      c.save()
      c.globalCompositeOperation = 'source-atop'
      c.fillStyle = tint
      c.fillRect(0, 0, W, PICTURE_H)
      c.restore()
    }
    tintOn(g)
    if (ride.world === 'gloamwood') this.drawWoodDark(g, loinY)
    if (lay) {
      // the Pan: the moon, the lamps' glow and the drag's chalk and lamp over the tint, then the riders over all of it
      this.drawPanLight(g, cam)
      tintOn(lay)
      g.save()
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.drawImage(lay.canvas, 0, 0)
      g.restore()
    }
  }

  /** (Chapter 8 round 4) A clear layer the size of the world canvas, with its transform, for the Pan's riders. */
  private riderCanvas: HTMLCanvasElement | null = null
  private riderLayer(g: CanvasRenderingContext2D): CanvasRenderingContext2D {
    const c = this.riderCanvas ?? (this.riderCanvas = document.createElement('canvas'))
    if (c.width !== g.canvas.width || c.height !== g.canvas.height) { c.width = g.canvas.width; c.height = g.canvas.height }
    const l = c.getContext('2d')!
    l.setTransform(1, 0, 0, 1, 0, 0)
    l.clearRect(0, 0, c.width, c.height)
    l.setTransform(g.getTransform())
    l.imageSmoothingEnabled = g.imageSmoothingEnabled
    return l
  }

  /**
   * (Chapter 8 round 1) The heath: a wide sky, low purple hills a long way off, rolling bracken and heather in bands
   * (brown, green, purple, the yellow of gorse), a lone grey stone now and then, and a pale dirt track with two ruts and
   * no paint on it. On the chase (`wild`) the track is barely one: a worn line through the heather, off the road.
   */
  private drawHeath(g: CanvasRenderingContext2D, cam: number, wild: boolean): void {
    const v = this.ride!.view
    const hash = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x) }
    const horizon = 74
    // the sky, the whole width, paler down to the horizon, and a few long clouds drifting slower than anything
    const sky = g.createLinearGradient(0, 0, 0, horizon)
    sky.addColorStop(0, '#7eaad2'); sky.addColorStop(1, '#cfdde6')
    g.fillStyle = sky
    g.fillRect(0, 0, W, horizon + 2)
    for (let n = Math.floor((cam * 0.03 - 120) / 160); n * 160 - cam * 0.03 < W + 120; n++) {
      const x = Math.round(n * 160 - cam * 0.03 + hash(n + 3) * 60), y = 14 + Math.round(hash(n * 7) * 26), w = 50 + Math.round(hash(n * 3) * 50)
      g.fillStyle = '#eef3f6'; g.fillRect(x, y, w, 3); g.fillRect(x + 8, y - 2, w - 22, 2)
      g.fillStyle = '#dfe7ee'; g.fillRect(x + 4, y + 3, w - 10, 1)
    }
    // the far hills, low and purple-grey, scrolling slowest
    for (let x = 0; x < W; x++) {
      const wx = x + cam * 0.06
      const h = 10 + Math.round(Math.sin(wx / 61) * 4 + Math.sin(wx / 23) * 2)
      g.fillStyle = '#8a809a'; g.fillRect(x, horizon - h, 1, h + 2)
      g.fillStyle = '#9c92aa'; g.fillRect(x, horizon - h, 1, 1)
    }
    // the heath itself: bands of colour rolling down to the road, each faster than the one behind it
    const bands: readonly [number, number, string, string, number][] = [
      [0.12, 0, '#6e6a48', '#7c5e7c', 3], [0.25, 0, '#6a6038', '#8a5a86', 6], [0.45, 0, '#5e6232', '#7a4e7a', 10], [0.7, 0, '#6a5228', '#8e5c8e', 16],
    ]
    bands.forEach(([speed, , ground, heather, size], i) => {
      for (let x = 0; x < W; x++) {
        const wx = x + cam * speed
        const foot = v.roadTop(x) - 1
        const top = Math.round(horizon + (foot - horizon) * (i / bands.length) + Math.sin(wx / (30 + i * 14)) * (2 + i) + 1)
        g.fillStyle = ground
        g.fillRect(x, top, 1, Math.max(0, foot - top))
        // heather in patches, gorse now and then, their dots bigger the nearer the band
        const cell = Math.floor(wx / size)
        if (hash(cell * 5 + i) < 0.34 && hash(Math.floor(wx) + i * 91) < 0.6) { g.fillStyle = heather; g.fillRect(x, top + 1 + Math.floor(hash(wx + i) * 3), 1, Math.max(1, i)) }
        if (hash(cell * 11 + i * 3) < 0.07) { g.fillStyle = '#d8b040'; g.fillRect(x, top + 1, 1, Math.max(1, i)) }
      }
    })
    // a lone stone in the heather here and there, and bracken along the verge, rust and green, at the road's own speed
    for (let n = Math.floor((cam * 0.7 - 30) / 140); n * 140 - cam * 0.7 < W + 30; n++) {
      if (hash(n * 17) > 0.45) continue
      const x = Math.round(n * 140 - cam * 0.7 + hash(n) * 80), foot = v.roadTop(x) - 6 - Math.round(hash(n * 2) * 10)
      g.fillStyle = '#7a7a7e'; g.fillRect(x, foot - 5, 9, 5); g.fillRect(x + 2, foot - 7, 5, 2)
      g.fillStyle = '#9a9a9e'; g.fillRect(x + 2, foot - 7, 4, 1); g.fillRect(x, foot - 5, 3, 1)
      g.fillStyle = '#5a5a5e'; g.fillRect(x + 6, foot - 4, 3, 4)
    }
    for (let n = Math.floor((cam - 20) / 18); n * 18 - cam < W + 20; n++) {
      const x = Math.round(n * 18 - cam + hash(n) * 9), top = v.roadTop(x)
      const rust = hash(n * 5) < 0.5
      g.fillStyle = rust ? '#8a5a26' : '#4a6a2a'
      for (let k = -3; k <= 3; k++) g.fillRect(x + k * 2, top - 2 - (3 - Math.abs(k)) * 2, 2, (3 - Math.abs(k)) * 2 + 2)
      g.fillStyle = rust ? '#a8742e' : '#5e8234'
      g.fillRect(x - 1, top - 8, 2, 6)
    }
    // the track: pale dirt with two ruts (the chase's barely a track at all, a worn line through the heather)
    for (let x = 0; x < W; x++) {
      const top = v.roadTop(x), wx = Math.floor(x + cam), deep = PICTURE_H - top
      const wob = Math.round(Math.sin(wx / 41) * 1.2)
      g.fillStyle = wild ? '#6a6236' : '#b49c74'
      g.fillRect(x, top, 1, deep)
      g.fillStyle = wild ? '#5a5430' : '#a08a64'
      g.fillRect(x, top, 1, 2)
      g.fillStyle = wild ? '#8a7a52' : '#9a8460'
      g.fillRect(x, top + 10 + wob, 1, 2)
      g.fillRect(x, top + 24 + wob, 1, 3)
      if (wild) {
        if (hash(wx * 7) < 0.4) { g.fillStyle = '#7a5276'; g.fillRect(x, top + 3 + Math.floor(hash(wx + 1) * 6), 1, 1) }
        if (hash(wx * 9) < 0.4) { g.fillStyle = '#4e5a2a'; g.fillRect(x, top + 30 + Math.floor(hash(wx + 2) * 8), 1, 2) }
      } else if (hash(wx * 7) < 0.3) { g.fillStyle = '#c8b28a'; g.fillRect(x, top + 15 + wob + Math.floor(hash(wx + 11) * 6), 1, 1) }
      if (hash(wx * 13) < 0.03) { g.fillStyle = '#8a8478'; g.fillRect(x, top + 4 + Math.floor(hash(wx + 5) * (deep - 6)), 2, 2) }
    }
  }

  /**
   * (Chapter 9) Bridgewater at noon: a blue sky, the city's towers far off, tall narrow houses along the street in
   * cream, brick and slate, and every so often the street goes out over a river on one of the Baron's bridges: water
   * either side, gold iron rails along the road, a rivet on every post. Cobbles under the wheels all the way.
   */
  private drawCity(g: CanvasRenderingContext2D, cam: number): void {
    const v = this.ride!.view
    const hash = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x) }
    const horizon = 70
    const sky = g.createLinearGradient(0, 0, 0, horizon)
    sky.addColorStop(0, '#78a8d8'); sky.addColorStop(1, '#d4e2ec')
    g.fillStyle = sky
    g.fillRect(0, 0, W, horizon + 2)
    /** On a bridge here: 260 of every 700 grid pixels of street, at the road's own speed. */
    const bridgeAt = (wx: number) => ((wx % 700) + 700) % 700 < 260
    // the far city: towers and spires, grey-blue, scrolling slowest
    for (let n = Math.floor((cam * 0.08 - 60) / 34); n * 34 - cam * 0.08 < W + 60; n++) {
      const x = Math.round(n * 34 - cam * 0.08), w = 20 + Math.round(hash(n) * 14), h = 10 + Math.round(hash(n * 3) * 22)
      g.fillStyle = '#8c90a8'; g.fillRect(x, horizon - h, w, h + 2)
      g.fillStyle = '#7c8098'; g.fillRect(x + w - 3, horizon - h, 3, h + 2)
      if (hash(n * 5) < 0.3) { g.fillStyle = '#8c90a8'; for (let k = 0; k < 8; k++) g.fillRect(x + w / 2 - 4 + k / 2, horizon - h - k, 8 - k, 1) }
      if (hash(n * 7) < 0.15) { g.fillStyle = '#d8b84a'; g.fillRect(Math.round(x + w / 2), horizon - h - 10, 1, 3) }
    }
    // the street's houses, tall and narrow, each its own colour, windows in rows, a roof line along the top; over a
    // bridge the houses stand back on the far bank across the water, smaller
    const FRONTS = ['#e4d8bc', '#b8604a', '#7e8494', '#d8c08a', '#a8786a', '#c8ccc4']
    for (let n = Math.floor((cam * 0.4 - 40) / 26); n * 26 - cam * 0.4 < W + 40; n++) {
      const x = Math.round(n * 26 - cam * 0.4), w = 26
      const foot = v.roadTop(x + 13) - 12
      const back = bridgeAt(n * 26 + 13 + cam * 0.6)
      const h = (back ? 22 : 40) + Math.round(hash(n * 13) * 14)
      const top = foot - h - (back ? 12 : 0), bottom = foot - (back ? 12 : 0)
      g.fillStyle = FRONTS[Math.floor(hash(n * 17) * FRONTS.length)]!
      g.fillRect(x, top, w, bottom - top)
      g.fillStyle = 'rgba(20,20,40,.14)'; g.fillRect(x + w - 2, top, 2, bottom - top)
      g.fillStyle = '#5a4a4a'; g.fillRect(x - 1, top - 3, w + 2, 3)
      g.fillStyle = '#4a3a3a'; for (let k = 0; k < 4; k++) g.fillRect(x + 2 + k * 6, top - 6, 3, 3)
      g.fillStyle = '#3a4a64'
      for (let wy = top + 4; wy < bottom - 8; wy += 9) for (let wxx = x + 4; wxx < x + w - 5; wxx += 8) { g.fillRect(wxx, wy, 4, 5); g.fillStyle = '#d8e0e8'; g.fillRect(wxx, wy, 1, 2); g.fillStyle = '#3a4a64' }
      if (!back) { g.fillStyle = '#4a3020'; g.fillRect(x + 10, bottom - 9, 6, 9) }
    }
    // the near side of the street: a pavement, or the river under the bridge, then the road
    for (let x = 0; x < W; x++) {
      const top = v.roadTop(x), wx = Math.floor(x + cam), deep = PICTURE_H - top
      const over = bridgeAt(wx)
      if (over) {
        // the water to the far bank, brown-green and quick, catching the light in streaks
        g.fillStyle = '#4a6a6a'; g.fillRect(x, top - 24, 1, 24)
        if (hash(Math.floor((wx + this.time * (this.ride!.view.reduced ? 0 : 30)) / 3) * 7 + Math.floor(x / 9)) < 0.18) { g.fillStyle = '#8aa8a4'; g.fillRect(x, top - 20 + Math.floor(hash(wx) * 16), 1, 1) }
      } else {
        g.fillStyle = '#b4ac98'; g.fillRect(x, top - 12, 1, 12)
        g.fillStyle = '#9a927e'; if (wx % 10 === 0) g.fillRect(x, top - 12, 1, 12)
      }
      // the cobbles: grey stones in rows, a darker line between each
      g.fillStyle = over ? '#6a6460' : '#8a8478'
      g.fillRect(x, top, 1, deep)
      g.fillStyle = over ? '#56504c' : '#746e64'
      for (let ry = 4; ry < deep; ry += 6) if ((wx + (Math.floor(ry / 6) % 2) * 4) % 8 === 0 || ry % 6 === 4) g.fillRect(x, top + ry, 1, 1)
      if (over) {
        // the Baron's rails: a gold top rail, a lower rail, and a post every 12 with a rivet
        g.fillStyle = '#d8b84a'; g.fillRect(x, top - 9, 1, 2); g.fillRect(x, top - 4, 1, 1)
        if (wx % 12 === 0) { g.fillStyle = '#b8983a'; g.fillRect(x, top - 9, 2, 9); g.fillStyle = '#f0d880'; g.fillRect(x, top - 8, 1, 1) }
      }
    }
  }

  /**
   * (Chapter 8 round 1) The Pan at night: a deep blue sky with stars, black hills along the far edge, and salt to them
   * from the road, pale, cracked into plates (crack lines, never a brick grid), the strip a little paler where wheels
   * have worn it, chalk at its edge, and lamps on poles along it. The moon and the lamps' light go over the night's tint
   * (drawPanLight), so the salt is the brightest thing in the picture after them.
   */
  private drawPan(g: CanvasRenderingContext2D, cam: number): void {
    const v = this.ride!.view
    const hash = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x) }
    const horizon = 82
    const sky = g.createLinearGradient(0, 0, 0, horizon)
    sky.addColorStop(0, '#0e1430'); sky.addColorStop(1, '#2c3a64')
    g.fillStyle = sky
    g.fillRect(0, 0, W, horizon + 2)
    for (let i = 0; i < 70; i++) {
      const x = Math.floor((hash(i * 3) * (W + 200) - cam * 0.01) % (W + 200) + W + 200) % (W + 200) - 100, y = Math.floor(hash(i * 7) * (horizon - 16))
      g.fillStyle = hash(i * 11) < 0.25 ? '#f4efe4' : '#9aa4c8'
      g.fillRect(x, y, 1, 1)
    }
    // the hills along the far edge, black
    for (let x = 0; x < W; x++) {
      const wx = x + cam * 0.04
      const h = 7 + Math.round(Math.sin(wx / 53) * 4 + Math.sin(wx / 17) * 2 + (Math.sin(wx / 131) > 0.6 ? 6 : 0))
      g.fillStyle = '#0a0e1c'; g.fillRect(x, horizon - h, 1, h + 2)
    }
    // the salt, from the hills to the road: pale, brighter nearer, with crack lines in rows that spread as they come near
    for (let x = 0; x < W; x++) {
      const foot = v.roadTop(x)
      g.fillStyle = '#c8d0e0'
      g.fillRect(x, horizon, 1, foot - horizon)
    }
    const rows = 9
    for (let k = 1; k <= rows; k++) {
      const f = (k / rows) ** 1.6, speed = 0.05 + f * 0.9
      const y = Math.round(horizon + 2 + f * 72)
      const cell = 16 + f * 60
      for (let x = 0; x < W; x++) {
        if (y >= v.roadTop(x) - 1) continue
        const wx = x + cam * speed
        // (round 2) a few thin cracks, wandering and broken, never a grid of slabs: a short run along the row here
        // and there, and now and then one down from it
        const n = Math.floor(wx / cell)
        if (hash(n * 13 + k) < 0.22) { g.fillStyle = '#b0b8ca'; g.fillRect(x, y + Math.round(Math.sin(wx / 7 + k) * (1 + f * 2)), 1, 1) }
        if (Math.floor(wx) % Math.floor(cell) === 0 && hash(n * 5 + k * 3) < 0.25) {
          const len = Math.round(4 + f * 14), lean = hash(n + k * 7) < 0.5 ? -1 : 1
          g.fillStyle = '#a8b0c2'
          for (let j = 0; j < len; j++) { const yy = y + j; if (yy < v.roadTop(x + Math.round(j * lean * 0.4)) - 1) g.fillRect(x + Math.round(j * lean * 0.4), yy, 1, 1) }
        }
        // brighter crust here and there
        if (hash(n * 29 + k * 5) < 0.18 && hash(Math.floor(wx / 3) + k) < 0.5) { g.fillStyle = '#e2e8f2'; g.fillRect(x, y + 2, 1, 1) }
      }
    }
    // the strip: the same salt, paler where wheels have worn it, chalk along its edge
    for (let x = 0; x < W; x++) {
      const top = v.roadTop(x), wx = Math.floor(x + cam), deep = PICTURE_H - top
      g.fillStyle = '#dce2ec'; g.fillRect(x, top, 1, deep)
      g.fillStyle = '#f4f6fa'; g.fillRect(x, top, 1, 1)
      if (Math.floor(wx / 6) % 2 === 0) { g.fillStyle = '#ffffff'; g.fillRect(x, top + 2, 1, 1) }
      if (hash(wx * 7) < 0.12) { g.fillStyle = '#c4ccda'; g.fillRect(x, top + 6 + Math.floor(hash(wx + 1) * (deep - 8)), 1, 1) }
      if (hash(Math.floor(wx / 23)) < 0.3 && wx % 23 === 0) { g.fillStyle = '#c4ccda'; for (let j = 0; j < 8; j++) g.fillRect(x + (j >> 2), top + 8 + j * 2, 1, 2) }
    }
    // the lamps on their poles along the far side of the strip, at the road's own speed
    for (let n = Math.floor((cam - 20) / LAMP_GAP); n * LAMP_GAP - cam < W + 20; n++) {
      const x = Math.round(n * LAMP_GAP - cam), foot = v.roadTop(x) - 1
      if (this.byStarter(x, cam)) continue
      g.fillStyle = '#2a2a34'; g.fillRect(x, foot - 34, 2, 34); g.fillRect(x - 3, foot - 36, 8, 2)
      g.fillStyle = '#3a3a46'; g.fillRect(x - 2, foot - 2, 6, 2)
    }
  }

  /**
   * (Chapter 8 round 3) Each drag's start, as the fight's words have it: a chalk line across the strip and a starter's
   * lamp up on a pole at its far edge. (Round 5) The line is a mark on the road, coming in from the right edge at the
   * road's own speed a few seconds before the go (never kept pace with off the edge of the picture), DRAG_GO_GAP ahead
   * of Loin's front wheel on "Go."; the lamp drops then, in full view in front of him, and the line goes under him
   * after. The starter's lamp is red glass in a hood on an arm, nothing like the amber lamps along the strip: up it
   * glows, dropped it hangs down dark. Drawn over the night's tint and under the riders (drawPanLight, before the
   * rider layer), so neither is ever over anybody.
   */
  private drawDragStarts(g: CanvasRenderingContext2D, cam: number): void {
    const r = this.ride!, v = r.view
    const total = r.ride.minutes * 60, at = r.done / total
    for (const { x, s } of this.dragMarks(cam)) {
      const top = v.roadTop(x)
      // the chalk: three pixels of white, leaning back a little across the strip as the road goes away from us
      for (let y = top; y < PICTURE_H; y++) {
        const cx = x + Math.round((y - top) * 0.25)
        g.fillStyle = '#ffffff'; g.fillRect(cx, y, 3, 1)
        g.fillStyle = '#c8d0e0'; g.fillRect(cx + 3, y, 1, 1)
      }
      // the starter's lamp: a pole at the strip's far edge on the line, an arm out over the strip, and the lamp on it
      const drop = at < s ? 0 : Math.min(1, ((at - s) * total) / DRAG_DROP_S)
      const px = x, poleTop = top - 30
      g.fillStyle = '#2a2a34'; g.fillRect(px, poleTop, 2, top - poleTop); g.fillRect(px - 2, top - 1, 6, 2)
      // the arm, out toward us from the pole's top, swung down as it drops (up: level; dropped: hanging)
      const ax = px + 2, armLen = 7
      const ang = drop * (Math.PI / 2)
      const ex = Math.round(ax + Math.cos(ang) * armLen), ey = Math.round(poleTop + Math.sin(ang) * armLen)
      g.fillStyle = '#2a2a34'
      for (let k = 0; k <= armLen; k++) g.fillRect(Math.round(ax + Math.cos(ang) * k), Math.round(poleTop + Math.sin(ang) * k), 1, 2)
      // the lamp: a hooded box of red glass hung from the arm's end, lit until it drops
      const lx = ex - 2, ly = ey + 1
      if (drop < 1) {
        g.fillStyle = `rgba(232,72,48,${0.3 * (1 - drop)})`
        g.beginPath(); g.arc(lx + 3, ly + 4, 9, 0, Math.PI * 2); g.fill()
      }
      g.fillStyle = '#1c1c24'; g.fillRect(lx - 1, ly, 8, 2)
      g.fillStyle = drop < 1 ? '#d8402c' : '#5a2420'; g.fillRect(lx, ly + 2, 6, 5)
      g.fillStyle = drop < 1 ? '#ff9a7a' : '#7a3028'; g.fillRect(lx + 1, ly + 3, 3, 2)
    }
  }

  /**
   * (Chapter 8 round 5) Where each drag's chalk line is on the road now (grid px), with its go: those in the picture.
   * Before its go it's ahead of where it'll be then by the road he'll cover before it, at his speed now, so it comes
   * in from the right edge only when the road brings it there; from the go it stays where it was on the road.
   */
  private dragMarks(cam: number): { x: number; s: number }[] {
    const r = this.ride!, v = r.view, ride = r.ride
    const total = ride.minutes * 60, at = r.done / total
    const goes = ride.lines.filter((l) => l.who === 'loin' && l.text === 'Go.').map((l) => l.at)
    const cams = r.chalkCam ?? (r.chalkCam = [])
    const gaps = r.chalkGap ?? (r.chalkGap = [])
    const front = LOIN_RIDER_X + 3 + this.bikeFor('loin').width
    // the road's own speed past the picture, as the camera really moves (px a second of the ride), eased: what the
    // line has to come in at so it never slides on the salt, before the go or after it
    const last = r.camWas
    if (last && r.done > last.done + 1e-3) {
      const now = (cam - last.cam) / (r.done - last.done)
      r.camRate = r.camRate === undefined ? now : r.camRate + (now - r.camRate) * 0.2
    }
    if (!last || r.done !== last.done) r.camWas = { cam, done: r.done }
    const pxPerS = r.camRate ?? v.speedMps * PX_PER_M * ART_K
    const out: { x: number; s: number }[] = []
    goes.forEach((s, i) => {
      if (at < s - DRAG_CALL) return
      let x: number
      if (at < s) {
        gaps[i] = DRAG_GO_GAP + Math.round(pxPerS * DRAG_DROP_S)
        x = front + gaps[i] + Math.round(pxPerS * (s - at) * total)
        cams[i] = cam
      } else {
        const left0 = cams[i]
        if (left0 === undefined) return
        x = Math.round(front + (gaps[i] ?? DRAG_GO_GAP) - (cam - left0))
      }
      if (x >= -20 && x <= W + 20) out.push({ x, s })
    })
    return out
  }

  /** (Chapter 8 round 5) A lamp along the strip that would stand where a drag's starter's lamp is: left out, so there's only the one. */
  private byStarter(x: number, cam: number): boolean {
    return this.dragMarks(cam).some((m) => Math.abs(m.x - x) < 18)
  }

  /**
   * (Chapter 8 round 1) Over the night's tint: the full moon, whole and in frame, and each lamp's warm glass and pool.
   * (Round 4) Under the riders, who go on their own layer over it, so a lamp passing behind someone is hidden by them.
   */
  private drawPanLight(g: CanvasRenderingContext2D, cam: number): void {
    const v = this.ride!.view
    // (round 2) a third in from the right; (round 3) and low over the hills; (round 4) in a corner of its own that the
    // lines in the sky never reach (PAN_MOON_ROOM), as the road ahead's card keeps its corner
    const mx = W - PAN_MOON_ROOM / 2 - 5, my = 58
    g.fillStyle = 'rgba(244,240,220,.08)'
    g.beginPath(); g.arc(mx, my, 22, 0, Math.PI * 2); g.fill()
    g.fillStyle = 'rgba(244,240,220,.12)'
    g.beginPath(); g.arc(mx, my, 16, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#f2eedc'
    g.beginPath(); g.arc(mx, my, 11, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#d8d2bc'
    g.fillRect(mx - 5, my - 3, 3, 3); g.fillRect(mx + 2, my + 2, 4, 3); g.fillRect(mx - 1, my - 7, 2, 2)
    for (let n = Math.floor((cam - 20) / LAMP_GAP); n * LAMP_GAP - cam < W + 20; n++) {
      const x = Math.round(n * LAMP_GAP - cam), foot = v.roadTop(x) - 1
      if (this.byStarter(x, cam)) continue
      g.fillStyle = 'rgba(242,192,96,.13)'
      g.beginPath(); g.ellipse(x + 1, foot + 10, 34, 9, 0, 0, Math.PI * 2); g.fill()
      g.fillStyle = 'rgba(242,192,96,.18)'
      g.beginPath(); g.arc(x + 1, foot - 32, 7, 0, Math.PI * 2); g.fill()
      g.fillStyle = '#f2c060'; g.fillRect(x - 1, foot - 34, 4, 4)
      g.fillStyle = '#ffe8a0'; g.fillRect(x, foot - 33, 2, 2)
    }
    this.drawDragStarts(g, cam)
  }

  /**
   * (Chapter 7 round 1) The ride through Gloamwood: the canopy closing over the road so no sky shows, oak trunks in two
   * layers (the far ones dim, scrolling slower), roots and bracken at the verge, and the road itself a dirt track. Drawn
   * over the Pixel Road's frame and under the riders.
   */
  private drawWood(g: CanvasRenderingContext2D, cam: number): void {
    const v = this.ride!.view
    const hash = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x) }
    // the track: a dirt road all the way down (round 2: opaque, so no lane's paint ever shows under the trees), two
    // ruts worn along it, a grass hump between them, and leaf litter and stones scattered over
    for (let x = 0; x < W; x++) {
      const top = v.roadTop(x), wx = Math.floor(x + cam), deep = PICTURE_H - top
      g.fillStyle = '#463424'
      g.fillRect(x, top, 1, deep)
      g.fillStyle = '#3a2a1c'
      g.fillRect(x, top, 1, 2)
      // the ruts, darker and a pixel or two wide, wavering a little; the hump between them a touch greener
      const wob = Math.round(Math.sin(wx / 37) * 1.2)
      g.fillStyle = '#34261a'
      g.fillRect(x, top + 9 + wob, 1, 2)
      g.fillRect(x, top + 24 + wob, 1, 3)
      if (hash(wx * 7) < 0.35) { g.fillStyle = '#3e4228'; g.fillRect(x, top + 15 + wob + Math.floor(hash(wx + 11) * 5), 1, 1) }
      if (hash(wx) < 0.18) { g.fillStyle = '#5a4430'; g.fillRect(x, top + 2 + Math.floor(hash(wx + 7) * (deep - 4)), 1, 1) }
      if (hash(wx * 3) < 0.05) { g.fillStyle = '#7a5a2a'; g.fillRect(x, top + 4 + Math.floor(hash(wx + 3) * (deep - 6)), 2, 1) }
      if (hash(wx * 13) < 0.025) { g.fillStyle = '#6a6458'; g.fillRect(x, top + 3 + Math.floor(hash(wx + 5) * (deep - 6)), 2, 2) }
    }
    // the wood's own dark behind everything, hiding the Pixel Road's sky, hills and pines: fog low down, black up high
    for (let x = 0; x < W; x++) {
      const foot = v.roadTop(x) - 1
      g.fillStyle = '#0c111a'
      g.fillRect(x, 0, 1, foot)
      g.fillStyle = '#18202a'
      g.fillRect(x, Math.max(0, foot - 40), 1, Math.min(foot, 40))
      g.fillStyle = '#1e2832'
      g.fillRect(x, Math.max(0, foot - 14), 1, Math.min(foot, 14))
    }
    // the far trunks, dim in the fog and close together, scrolling slower than the road, the near ones nearly black;
    // then the canopy over everything
    const layer = (speed: number, gap: number, wide: number, col: string, dark: string, seed: number) => {
      const off = cam * speed
      const first = Math.floor((off - 40) / gap)
      for (let n = first; n * gap - off < W + 40; n++) {
        const x = Math.round(n * gap - off + hash(n + seed) * gap * 0.5), w = Math.round(wide * (0.8 + hash(n * 2 + seed) * 0.5))
        const foot = v.roadTop(x + w / 2) - 2
        g.fillStyle = col
        g.fillRect(x, 0, w, foot)
        g.fillStyle = dark
        g.fillRect(x + w - Math.max(2, Math.round(w / 3)), 0, Math.max(2, Math.round(w / 3)), foot)
        // a root flaring out each side at the foot, and a knot or two up the trunk
        g.fillStyle = col
        g.fillRect(x - 3, foot - 3, w + 6, 3)
        g.fillRect(x - 5, foot - 1, w + 10, 1)
        g.fillStyle = dark
        g.fillRect(x + Math.round(w / 3), Math.round(30 + hash(n + seed * 3) * 50), 2, 3)
      }
    }
    layer(0.25, 22, 6, '#2a3440', '#222a36', 5)
    layer(0.45, 34, 9, '#1c2228', '#141a1e', 11)
    layer(0.8, 70, 16, '#1e1810', '#120e08', 29)
    // the canopy: a dark band of leaves down to a ragged edge, lobes hanging lower here and there
    for (let x = 0; x < W; x++) {
      const wx = x + cam * 0.85
      const edge = 46 + Math.round(Math.sin(wx / 23) * 7 + Math.sin(wx / 9.3) * 3 + (hash(Math.floor(wx / 6)) - 0.5) * 6)
      g.fillStyle = '#121a12'
      g.fillRect(x, 0, 1, edge)
      g.fillStyle = '#1c2a18'
      g.fillRect(x, edge - 5, 1, 4)
      if (hash(Math.floor(wx)) < 0.3) { g.fillStyle = '#26381e'; g.fillRect(x, edge - 3 - Math.floor(hash(wx + 1) * 10), 1, 1) }
    }
    // bracken and roots along the verge, at the road's own speed
    const first = Math.floor((cam - 20) / 26)
    for (let n = first; n * 26 - cam < W + 20; n++) {
      const x = Math.round(n * 26 - cam + hash(n) * 12), top = v.roadTop(x)
      if (hash(n * 5) < 0.55) {
        g.fillStyle = '#2a4a24'
        for (let k = -3; k <= 3; k++) g.fillRect(x + k * 2, top - 2 - (3 - Math.abs(k)) * 2, 2, (3 - Math.abs(k)) * 2 + 2)
        g.fillStyle = '#3a6230'
        g.fillRect(x - 1, top - 8, 2, 6)
      }
    }
  }

  /**
   * (Chapter 7 round 1) The dark under the trees, over the whole picture: deep blue, darkest of all on the masked
   * rider's ride, with Loin's lamp throwing a cone up the road ahead of him, and the moths' lights over the road once
   * they ride with him (never in the masked rider's ride, where he's alone).
   */
  private drawWoodDark(g: CanvasRenderingContext2D, _loinY: number): void {
    const r = this.ride!
    const shadow = !!r.ride.open
    const c = (this.woodDark ??= document.createElement('canvas'))
    if (c.width !== W) { c.width = W; c.height = PICTURE_H }
    const d = c.getContext('2d')!
    d.clearRect(0, 0, W, PICTURE_H)
    d.fillStyle = shadow ? 'rgba(4,6,14,.6)' : 'rgba(6,10,24,.46)'
    d.fillRect(0, 0, W, PICTURE_H)
    // the lamp: a cone from the bars forward along the road, cut out of the dark and warmed
    const lx = LOIN_RIDER_X + 46, ly = r.view.roadTop(lx + 50) + 4
    // a long soft oval of light on the road ahead, brightest just off the wheel, no hard edges
    const pool = (ctx: CanvasRenderingContext2D, inner: string) => {
      ctx.save()
      ctx.translate(lx + 56, ly + 4)
      ctx.scale(2.6, 1)
      const grd = ctx.createRadialGradient(-12, 0, 2, 0, 0, 34)
      grd.addColorStop(0, inner)
      grd.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = grd
      ctx.fillRect(-40, -40, 80, 80)
      ctx.restore()
    }
    d.globalCompositeOperation = 'destination-out'
    pool(d, 'rgba(0,0,0,.9)')
    d.globalCompositeOperation = 'source-over'
    g.drawImage(c, 0, 0)
    pool(g, 'rgba(255,214,140,.16)')
    if (shadow || !this.flags.has('c7-moth.won')) return
    // the moths, lighting the road for him (round 2): low along the verge, each a soft round glow with a little warm
    // pool on the track under it, drifting a little (still under Reduce Motion)
    const t = r.view.reduced ? 0 : this.time
    const soft = (x: number, y: number, rx: number, ry: number, inner: string) => {
      g.save()
      g.translate(x, y)
      g.scale(rx / ry, 1)
      const grd = g.createRadialGradient(0, 0, 0, 0, 0, ry)
      grd.addColorStop(0, inner)
      grd.addColorStop(1, 'rgba(255,200,120,0)')
      g.fillStyle = grd
      g.fillRect(-ry, -ry, ry * 2, ry * 2)
      g.restore()
    }
    for (let i = 0; i < 6; i++) {
      const x = Math.round(40 + i * 78 + Math.sin(t * 0.6 + i * 1.7) * 10)
      const road = r.view.roadTop(x)
      const y = Math.round(road - 6 - (i % 3) * 3 + Math.sin(t * 1.1 + i * 2.3) * 2)
      soft(x, road + 5, 16, 4, 'rgba(255,206,130,.34)')
      soft(x, y, 7, 7, 'rgba(255,224,150,.5)')
      g.fillStyle = '#fff0b0'
      g.fillRect(x, y, 1, 1)
      g.fillStyle = 'rgba(255,236,170,.8)'
      g.fillRect(x - 1, y, 1, 1)
      g.fillRect(x + 1, y, 1, 1)
    }
  }

  /**
   * A board at every whole kilometre or mile of the ride, low on the far verge (the Pixel Road's stand at a rider's
   * head height here, where the riders are drawn bigger): drawn before the riders, so a bike may pass in front of one,
   * but a head never cuts its numbers.
   */
  private drawBoards(g: CanvasRenderingContext2D): void {
    const v = this.ride!.view
    const unit = this.imperial ? 1609.344 : 1000, label = this.imperial ? 'mi' : 'km'
    const from = v.mAtGrid(-40), to = v.mAtGrid(W + 40)
    g.font = font(6.5, 700, true)
    g.textBaseline = 'top'
    for (let n = Math.max(1, Math.ceil(from / unit)); n * unit <= to; n++) {
      const x = Math.round(v.gridOf(n * unit)), y = v.roadTop(x)
      const words = `${n} ${label}`
      const w = Math.ceil(g.measureText(words).width) + 6
      g.fillStyle = '#5a5a62'
      g.fillRect(x - 1, y - 7, 2, 7)
      g.fillStyle = '#111d36'
      g.fillRect(x - Math.round(w / 2) - 1, y - 19, w + 2, 13)
      g.fillStyle = '#f4efe4'
      g.fillRect(x - Math.round(w / 2), y - 18, w, 11)
      g.fillStyle = '#111d36'
      g.fillText(words, x - Math.round(w / 2) + 3, y - 16)
    }
  }

  /**
   * What's at the roadside, behind the road and over the Pixel Road's fields: the bean rows and Tusker in his chair at
   * their end, the lane's hedge and Tusker at the bend, the Fair's crowd and hay bikes. `cam` is the road's left edge
   * along the world, on the grid; each layer scrolls a little slower than the road, as the Pixel Road's do.
   */
  private drawScenery(g: CanvasRenderingContext2D, scene: StoryRide['scene'], cam: number): void {
    if (!scene) return
    const v = this.ride!.view
    if (scene === 'beans' || scene === 'loop') {
      // rows of beans on poles going uphill behind the road, standing back from the verge: low enough that the tree
      // line's crowns stand clear over them, the rows plainly this side of the trees rather than painted over them
      const x0 = -Math.round((cam * 0.9) % 24)
      for (let x = x0 - 24; x < W + 24; x += 24) {
        const foot = v.roadTop(x + 6) - 9
        g.fillStyle = '#5a3a20'
        g.fillRect(x + 6, foot - 24, 2, 24)
        g.fillStyle = '#3e6a2a'
        g.fillRect(x + 2, foot - 22, 10, 20)
        g.fillStyle = '#5b8a3c'
        for (let k = 0; k < 3; k++) g.fillRect(x + 3 + (k % 2) * 4, foot - 20 + k * 6, 4, 4)
      }
      // Tusker in his chair at the end of the rows, counting, now and then as the rows come by (the beans only)
      if (scene === 'beans') this.atIntervals(TUSKER_ROWS_M, 40, (x) => {
        const foot = v.roadTop(x + 12) - 7
        const ch = this.spriteFor('chair', 'down', 0), tu = this.spriteFor('tusker', 'down', 0)
        g.drawImage(ch, x, foot - ch.height)
        g.drawImage(tu, x + Math.round((ch.width - tu.width) / 2), foot - tu.height - 4)
      })
      return
    }
    if (scene === 'lane') {
      // the lane's hedge, right behind the road and down to it whatever the road does: a dark body under a bumpy top,
      // leaves picked out in two greens and the odd hawthorn flower, scrolling a touch slower than the road
      const off = Math.round(cam * 0.95)
      for (let x = 0; x < W; x++) {
        const wx = x + off, top = v.roadTop(x)
        const bump = Math.round(3 + 3 * Math.sin(wx / 7) + 2 * Math.sin(wx / 3.3))
        const h = HEDGE_H + bump
        g.fillStyle = '#111d36'
        g.fillRect(x, top - h - 1, 1, 1)
        g.fillStyle = '#2e5a24'
        g.fillRect(x, top - h, 1, h)
        g.fillStyle = '#4a7a30'
        g.fillRect(x, top - h, 1, 2)
        for (let y = top - h + 3; y < top - 2; y++) {
          const k = (((wx * 13 + y * 7) % 17) + 17) % 17
          if (k === 0) { g.fillStyle = '#3e6a2a'; g.fillRect(x, y, 2, 2) }
          else if (k === 5 && (wx + y) % 3 === 0) { g.fillStyle = '#5b8a3c'; g.fillRect(x, y, 1, 1) }
          else if (k === 9 && ((wx * 31 + y) % 97) === 0) { g.fillStyle = '#f4efe4'; g.fillRect(x, y, 2, 2) }
        }
        g.fillStyle = '#1e3e18'
        g.fillRect(x, top - 3, 1, 3)
      }
      // Tusker at the bend, at the hedge's edge, scoring
      this.atIntervals(TUSKER_BEND_M, 120, (x) => {
        const s = this.spriteFor('tusker', 'down', 0)
        g.drawImage(s, x, v.roadTop(x + 12) - 2 - s.height)
      })
      return
    }
    // the Fair: a crowd up the bank behind the rope, smaller with the distance so their heads stand well above the
    // riders', the bunting across their legs, and hay bikes going the wrong way along the verge
    const x0 = -Math.round((cam * 0.6) % 960)
    const crowd = ['dot', 'bess', 'hob', 'ottery', 'mags', 'tam', 'tibb', 'jory']
    for (let i = 0; i < 24; i++) {
      const x = x0 + i * 40 + 8
      for (const cx of [x, x + 960]) {
        if (cx < -30 || cx > W) continue
        g.drawImage(this.spriteFor(crowd[i % crowd.length] ?? 'dot', 'down', Math.floor(this.time * 2 + i) % 7 ? 0 : 5, 1), cx, FAIR_CROWD_Y + (i % 2) * 2)
      }
    }
    g.fillStyle = '#5a3a20'
    g.fillRect(0, FAIR_CROWD_Y + 25, W, 1)
    for (let x = -Math.round((cam * 0.6) % 36); x < W + 36; x += 9) {
      g.fillStyle = ['#be222a', '#e8c95a', '#2e5a8a', '#f4efe4'][Math.abs(Math.round(x / 9)) % 4] ?? '#be222a'
      g.fillRect(x, FAIR_CROWD_Y + 26, 6, 5)
    }
    const hx = -Math.round((cam * 0.8) % 480)
    for (let i = 0; i < 6; i++) {
      const x = hx + 80 + i * 160
      if (x < -40 || x > W) continue
      const s = this.spriteFor('haybike', 'right', 0)
      g.drawImage(s, x, v.roadTop(x + 20) - 8 - s.height)
    }
  }

  /** Something on the road side every `everyM` metres (first at `firstM`), at its grid x: Tusker at the rows, at the bend. */
  private atIntervals(everyM: number, firstM: number, put: (x: number) => void): void {
    const v = this.ride!.view
    const from = v.mAtGrid(-60), to = v.mAtGrid(W + 20)
    for (let k = Math.ceil((from - firstM) / everyM); firstM + k * everyM <= to; k++) put(Math.round(v.gridOf(firstM + k * everyM)))
  }

  /**
   * The bridge at Bramblecross far up the valley, across the fields, its deck at the fields' edge and the river going
   * away under it: Brannock on it with Gristle on his chain, small with the distance (the pig Loin asks about).
   */
  private drawFarBridge(g: CanvasRenderingContext2D, x: number): void {
    const top = FAR_BRIDGE_Y, L = 110
    // the lane up to it, leaving the road and narrowing across the fields to the deck's near end, so the bridge is
    // plainly where the road goes rather than something in the field
    const v = this.ride!.view
    const foot = v.roadTop(x - 44)
    for (let y = top + 5; y <= foot; y++) {
      const t = (y - top - 5) / Math.max(1, foot - top - 5)
      const l = Math.round(x - 2 - t * 60), w = Math.round(5 + t * 24)
      g.fillStyle = '#b89a6a'
      g.fillRect(l, y, w, 1)
      g.fillStyle = '#9a7c50'
      g.fillRect(l, y, 1, 1)
      g.fillRect(l + w - 1, y, 1, 1)
    }
    // the river, coming from behind the hills (a ribbon narrowing away up the valley behind the rail), on under the
    // deck between its banks, and away round a bend through the fields this side: never a box of water in a field
    const reach = (y: number, cx: number, w: number) => {
      const l = Math.round(cx - w / 2), r = Math.round(cx + w / 2)
      g.fillStyle = '#5a7a3a'; g.fillRect(l - 1, y, 1, 1); g.fillRect(r, y, 1, 1)
      g.fillStyle = (y * 3 + l) % 7 ? '#4a7a9a' : '#3a6a8a'; g.fillRect(l, y, r - l, 1)
    }
    for (let y = top - 18; y < top + 6; y++) {
      const t = (top + 6 - y) / 24
      reach(y, x + L / 2 + Math.sin(t * 2.4) * 10 * t, (L - 20) * (1 - t) * (1 - t) + 3)
    }
    for (let y = top + 6; y < top + 16; y++) reach(y, x + L / 2, L - 20)
    for (let y = top + 16; y < top + 26; y++) {
      const t = (y - top - 16) / 10
      reach(y, x + L / 2 + t * 40, (L - 20) * Math.pow(1 - t, 2) + 3)
    }
    // the banks down to the water at either end of the deck, so the river has edges
    g.fillStyle = '#7a6a44'
    g.beginPath(); g.moveTo(x, top + 5); g.lineTo(x + 14, top + 16); g.lineTo(x, top + 16); g.closePath(); g.fill()
    g.beginPath(); g.moveTo(x + L, top + 5); g.lineTo(x + L - 14, top + 16); g.lineTo(x + L, top + 16); g.closePath(); g.fill()
    g.fillStyle = '#3a6a8a'
    for (let i = 0; i < L - 40; i += 11) g.fillRect(x + 20 + i, top + 9 + ((i / 11) % 2) * 3, 6, 1)
    // the piers and the deck, the far rail
    for (const px of [x + 2, x + Math.round(L / 3), x + Math.round((2 * L) / 3), x + L - 8]) {
      g.fillStyle = '#8a8a92'; g.fillRect(px, top + 5, 6, 11)
      g.fillStyle = '#a4a4ac'; g.fillRect(px, top + 5, 2, 11)
    }
    g.fillStyle = '#9a7048'; g.fillRect(x, top, L, 5)
    g.fillStyle = '#86603c'; for (let i = 2; i < L; i += 5) g.fillRect(x + i, top, 1, 5)
    g.fillStyle = '#5a3a20'; g.fillRect(x, top + 5, L, 1)
    for (let i = 0; i <= L - 2; i += 10) g.fillRect(x + i, top - 9, 2, 9)
    g.fillRect(x, top - 10, L, 2)
    const br = this.spriteFor('brannock', 'left', 0, 1), gr = this.spriteFor('gristle', 'left', 0, 1)
    g.drawImage(br, x + 46, top + 2 - br.height)
    g.drawImage(gr, x + 26, top + 2 - gr.height)
    // the chain from his hand to the pig's collar, over the pig's back
    chain(g, x + 46 + CHAIN_HAND[0], top + 2 - br.height + CHAIN_HAND[1], x + 26 + CHAIN_COLLAR.left[0], top + 2 - gr.height + CHAIN_COLLAR.left[1], 1.5)
  }

  /** The road behind, in a mirror: the farm, smaller every minute until it's gone (twenty minutes out). */
  private drawMirror(g: CanvasRenderingContext2D, minutes: number, x: number, y: number): void {
    const w = 84, h = 45
    g.fillStyle = '#111d36'
    g.fillRect(x - 1, y - 1, w + 2, h + 2)
    g.fillStyle = '#c9d8e0'
    g.fillRect(x, y, w, h)
    g.fillStyle = '#7aa860'
    g.fillRect(x, y + 27, w, 18)
    // the road behind him, going back to where the farm was: still there when the farm has gone, so the mirror is
    // plainly the empty road and never an empty box
    for (let i = 0; i < 18; i++) {
      const half = Math.round(2 + i * 1.6)
      g.fillStyle = '#5a5a62'
      g.fillRect(Math.round(x + w / 2 - half), y + 27 + i, half * 2, 1)
      if (i % 5 === 2) { g.fillStyle = '#e8d8a0'; g.fillRect(Math.round(x + w / 2), y + 27 + i, 1, 2) }
    }
    // the hedges either side, low and dark
    g.fillStyle = '#4a7a30'
    g.fillRect(x, y + 24, Math.round(w / 2) - 6, 3)
    g.fillRect(Math.round(x + w / 2) + 6, y + 24, Math.round(w / 2) - 6, 3)
    const k = Math.max(0, 1 - minutes / 20)
    if (k > 0) {
      // the farmhouse: its roof and its wall, a door once it's near enough to have one
      const fw = Math.max(1, Math.round(33 * k)), fh = Math.max(1, Math.round(18 * k))
      const fx = Math.round(x + w / 2 - fw / 2), fy = y + 27 - fh
      g.fillStyle = '#8a4a3a'; g.fillRect(fx, fy, fw, Math.ceil(fh / 2))
      g.fillStyle = '#e8d8b8'; g.fillRect(fx, fy + Math.ceil(fh / 2), fw, Math.floor(fh / 2))
      if (fh >= 8) { g.fillStyle = '#5a3a24'; g.fillRect(fx + Math.round(fw / 2) - 1, fy + fh - Math.floor(fh / 3), 3, Math.floor(fh / 3)) }
    }
    g.fillStyle = 'rgba(255,255,255,.25)'
    g.fillRect(x + 6, y + 3, 15, 2)
  }

  /**
   * The bridge at Bramblecross, side on, with the road over it: the deck's planks across the road where Loin rides, the
   * far rail behind him, the river going away behind the road and on under the deck in front of it, the piers standing
   * in it, and a grassy bank up at the near end (where Coyle stands on the road out). `x` is the deck's near end.
   */
  private drawBridge(g: CanvasRenderingContext2D, x: number, top: number): void {
    const L = BRIDGE_LEN, near = top + ROAD_H, low = PICTURE_H
    // the river behind the road, going away up the valley: a ribbon winding off and narrowing to a thread toward the
    // hills, its banks picked out, so it reads as the river and never a pond behind the deck
    for (let y = top - 22; y < top; y++) {
      const t = (top - y) / 22, w = (L - 28) * Math.pow(1 - t, 3) + 2
      const cx = x + L / 2 + Math.sin(t * 4) * 22 * t
      const l = Math.round(cx - w / 2), r = Math.round(cx + w / 2)
      // only over open ground: a tree standing on the far side of it keeps its foot (the Pixel Road's trees are drawn
      // before pokeHog's own art)
      const v = this.ride!.view
      for (let px = l - 1; px <= r; px++) {
        if (!v.openGround(px, y)) continue
        g.fillStyle = px === l - 1 || px === r ? '#3e6a2a' : (y + x) % 5 ? '#4a7a9a' : '#3a6a8a'
        g.fillRect(px, y, 1, 1)
      }
    }
    // and in front, under the deck, down to the grass at the foot of the picture
    g.fillStyle = '#4a7a9a'
    g.fillRect(x + 6, near, L - 12, low - near)
    g.fillStyle = '#3a6a8a'
    for (let i = 0; i < L - 24; i += 13) g.fillRect(x + 12 + i + ((i * 7) % 5), near + 10 + ((i / 13) % 3) * 6, 7, 1)
    // the stone ends and two piers, standing in the water
    for (const [px, pw] of [[x - 4, 12], [x + Math.round(L / 3) - 6, 12], [x + Math.round((2 * L) / 3) - 6, 12], [x + L - 8, 12]] as const) {
      g.fillStyle = '#8a8a92'; g.fillRect(px, near, pw, low - near)
      g.fillStyle = '#a4a4ac'; g.fillRect(px, near, 3, low - near)
      g.fillStyle = '#6a6a72'; g.fillRect(px + pw - 2, near, 2, low - near)
    }
    // the deck: planks across the road, its surface the road's own line, and the beam along its near edge
    g.fillStyle = '#9a7048'
    g.fillRect(x, top, L, ROAD_H)
    g.fillStyle = '#86603c'
    for (let i = 3; i < L; i += 7) g.fillRect(x + i, top, 1, ROAD_H)
    g.fillStyle = '#b08458'
    g.fillRect(x, top, L, 1)
    g.fillStyle = '#5a3a20'
    g.fillRect(x - 2, near, L + 4, 2)
    // the far rail, behind the road: low posts and two rails, starting at the deck's end, no higher than the rail
    g.fillStyle = '#5a3a20'
    for (let i = 0; i <= L - 3; i += 14) g.fillRect(x + i, top - 11, 2, 11)
    g.fillRect(x + L - 2, top - 11, 2, 11)
    g.fillRect(x, top - 12, L, 2)
    g.fillRect(x, top - 6, L, 1)
  }

  /** An arm in Night outline from a shoulder to a hand laid flat (Tusker's on Loin's head at midsummer). */
  private drawHand(g: CanvasRenderingContext2D, from: { x: number; y: number }, to: { x: number; y: number }, sleeve: string, skin: string): void {
    const seg = (w: number, col: string) => {
      g.fillStyle = col
      const n = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) * 2)
      for (let i = 0; i <= n; i++) g.fillRect(Math.round(from.x + ((to.x - from.x) * i) / n) - (w >> 1), Math.round(from.y + ((to.y - from.y) * i) / n) - (w >> 1), w, w)
    }
    seg(6, '#111d36')
    seg(4, sleeve)
    g.fillStyle = '#111d36'
    g.fillRect(to.x - 5, to.y - 3, 10, 6)
    g.fillStyle = skin
    g.fillRect(to.x - 4, to.y - 2, 8, 4)
  }

  /** Coyle's hand up, waving: a sleeve and a hand by his head on the side Loin is, rocked between two frames. */
  private drawWave(g: CanvasRenderingContext2D, x: number, y: number, w: number, toRight: boolean, frame: number, k = 1): void {
    const sx = toRight ? x + w - Math.round(9 * k) : x + Math.round(9 * k), dir = toRight ? 1 : -1
    const hx = sx + dir * Math.round((frame ? 7 : 4) * k), hy = y + Math.round((frame ? 5 : 3) * k)
    const seg = (ax: number, ay: number, bx: number, by: number, wd: number, col: string) => {
      g.fillStyle = col
      const n = Math.ceil(Math.hypot(bx - ax, by - ay) * 2)
      for (let i = 0; i <= n; i++) g.fillRect(Math.round(ax + ((bx - ax) * i) / n) - (wd >> 1), Math.round(ay + ((by - ay) * i) / n) - (wd >> 1), wd, wd)
    }
    const shoulder = { x: sx, y: y + Math.round(22 * k) }
    const arm = k < 1 ? 2 : 3, hand = k < 1 ? 3 : 4
    seg(shoulder.x, shoulder.y, hx, hy + 3, arm + 2, '#111d36')
    seg(shoulder.x, shoulder.y, hx, hy + 3, arm, '#8a6a4a')
    g.fillStyle = '#111d36'; g.fillRect(hx - (hand >> 1) - 1, hy - 2, hand + 2, hand + 2)
    g.fillStyle = '#cdb8a6'; g.fillRect(hx - (hand >> 1), hy - 1, hand, hand)
  }

  private bikeArt = new Map<string, HTMLCanvasElement>()

  /** Each rider's own bike: Loin's brown with the crate, the others plain, in their own colours. */
  private bikeFor(who: string, k = 1): HTMLCanvasElement {
    const key = `${who}.${k}`
    let b = this.bikeArt.get(key)
    if (!b) {
      const paint: Record<string, { frame: string; dark: string; light: string }> = {
        barnaby: { frame: '#2e5a8a', dark: '#1a3454', light: '#5a8ac0' },
        hester: { frame: '#c8508a', dark: '#7a2a54', light: '#e890b8' },
        coyle: { frame: '#2e6a3a', dark: '#1a4022', light: '#5a9a64' },
        collector: { frame: '#2a2a30', dark: '#141418', light: '#c9a86a' },
        // (Chapter 8 round 1) the road company's bikes, all the same blue, all the same make
        isolde: { frame: '#2a5080', dark: '#1e3a60', light: '#d8b84a' },
        wren: { frame: '#2a5080', dark: '#1e3a60', light: '#d8b84a' },
        company: { frame: '#2a5080', dark: '#1e3a60', light: '#d8b84a' },
        'company.2': { frame: '#2a5080', dark: '#1e3a60', light: '#d8b84a' },
        squire: { frame: '#2a5080', dark: '#1e3a60', light: '#d8b84a' },
      }
      // (Chapter 7 round 2) Gloamwood's riders' bikes sooted, rims, spokes and bars, as their bikes on the map are: never
      // the brightest thing in a fight in the dark
      const sooted = who === 'sable' || who === 'nightrider' || who === 'leader'
      b = withGrid(S * k, () => who === 'coyle' ? drawTrike() : who === 'loin' ? drawBike() : who === 'loin.packet' ? drawBike({ packet: true }) : who === 'loin.bare' ? drawBike({ crate: false })
        : sooted ? drawBike({ frame: '#1a1c22', dark: '#0c0d10', light: '#2c3038', crate: false, dim: true }) : drawBike({ ...(paint[who] ?? paint.collector), crate: false }))
      this.bikeArt.set(key, b)
    }
    return b
  }

  /**
   * Someone on a bike, side on, facing right: the bike, their top half on the saddle, an arm out to the bars, legs on the
   * pedals. Coyle rides his tricycle. In pixels; `k` draws it that many times bigger, at that grid (the fight screen's 2).
   */
  private drawRider(g: CanvasRenderingContext2D, who: string, x: number, y: number, crank: number, k = 1, bare?: boolean, as?: string): void {
    const look = as ?? this.lookOf(who)
    const def = (C[look] ?? C.loin) as CastDef
    const pants = typeof def.pants === 'string' ? def.pants : '#3a3a4a'
    const top = this.spriteFor(def.item ? `${look}.onbike` : look, 'right', 0, S * k)
    const bx = x + 3 * k, by = y + 30 * k // the bike's corner
    const cx = bx + 25.5 * k, cy = by + 26.25 * k // the crank
    const hip = { x: bx + 18 * k, y: by + 4.5 * k }
    const leg = (a: number, col: string) => {
      const fx = cx + Math.cos(a) * 5.25 * k, fy = cy + Math.sin(a) * 5.25 * k
      const dx = fx - hip.x, dy = fy - hip.y, d = Math.min(26.25 * k, Math.hypot(dx, dy)), L = 13.5 * k
      const h = Math.sqrt(Math.max(0, L * L - (d / 2) * (d / 2))), ux = dx / (Math.hypot(dx, dy) || 1), uy = dy / (Math.hypot(dx, dy) || 1)
      const kx = hip.x + ux * d / 2 + uy * h, ky = hip.y + uy * d / 2 - ux * h // the knee bends forward
      const seg = (x0: number, y0: number, x1: number, y1: number, c: string) => {
        g.fillStyle = c
        const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2)
        const w = Math.round(4 * k), h = Math.floor(w / 2)
        for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n) - h, Math.round(y0 + (y1 - y0) * i / n) - h, w, w)
      }
      seg(hip.x, hip.y, kx, ky, col)
      seg(kx, ky, fx, fy, col)
      g.fillStyle = '#2a2a3a'; g.fillRect(Math.round(fx - 3 * k), Math.round(fy - k), Math.round(7 * k), Math.round(3 * k))
    }
    leg(crank + Math.PI, '#1e1e2a')
    // the crate is the farm's, and it carries the packet out on the road out: only the Fair's rides go without it
    const noCrate = bare ?? (who === 'loin' && !!this.ride && /^c3\./.test(this.ride.ride.id))
    const packed = who === 'loin' && (this.flags.has('c3.packet.in') || this.flags.has('c3.packet'))
    g.drawImage(this.bikeFor(who === 'loin' && noCrate ? 'loin.bare' : packed ? 'loin.packet' : who, k), bx, by)
    const cut = Math.round(36 * k)
    g.drawImage(top, 0, 0, top.width, cut, Math.round(hip.x - 19.5 * k), Math.round(hip.y - 33 * k), top.width, cut)
    // (Chapter 6 round 3) an apron on the bike that reads as one, side on: its bib up the front of her body under the
    // chin, on a strap round the neck, over the near sleeve; its skirt hanging from the waist over the front
    // of the near thigh, below the top tube, its hem flapping a little with the pedals.
    const ac = def.apron ? (typeof def.apronC === 'string' ? def.apronC : '#e8e2d2') : ''
    const poly = (pts: readonly (readonly [number, number])[], fill: string) => {
      const o = Math.max(1, Math.round(k))
      const path = (dx: number, dy: number) => { g.beginPath(); pts.forEach(([px, py], i) => { const X = Math.round(hip.x + px * k) + dx, Y = Math.round(hip.y + py * k) + dy; if (i) g.lineTo(X, Y); else g.moveTo(X, Y) }); g.closePath(); g.fill() }
      g.fillStyle = '#111d36'
      for (const [dx, dy] of [[-o, 0], [o, 0], [0, -o], [0, o]] as const) path(dx, dy)
      g.fillStyle = fill; path(0, 0)
    }
    this.drawArm(g, def, who === 'coyle', bx, by, hip, k)
    if (ac) {
      // the strap, round the back of the neck to the bib's top corner, then the bib down the front of her chest
      poly([[2.5, -7.6], [8.5, -7.2], [8.5, -6.2], [2.5, -6.6]], ac)
      poly([[6.4, -7.4], [11.4, -7], [11.8, 0.2], [6, 0.4]], ac)
      g.fillStyle = 'rgba(0,0,0,0.12)'
      g.fillRect(Math.round(hip.x + 6.4 * k), Math.round(hip.y - 3.2 * k), Math.round(5 * k), Math.max(1, Math.round(k * 0.6)))
    }
    leg(crank, pants)
    if (ac) {
      const flap = Math.sin(crank * 2) * 0.8
      poly([[1, -0.6], [12.6, -0.2], [14.4 + flap, 8.6], [8 + flap * 0.5, 9.4 + flap * 0.3], [2.2, 7.6]], ac)
      // a fold down it, and the shadow along the hem
      g.fillStyle = 'rgba(0,0,0,0.14)'
      g.fillRect(Math.round(hip.x + 7 * k), Math.round(hip.y + 1 * k), Math.max(1, Math.round(k)), Math.round(7 * k))
    }
  }

  /**
   * A racer on the fight screen: on their bike, side on, wheels on (x, y) and facing `dir`; drawn on a grid of 2 pixels
   * to the unit, so the rider and bike stand about as tall as a fighter on foot.
   */
  racer(g: CanvasRenderingContext2D, who: string, x: number, y: number, dir: 'left' | 'right', crank: number): void {
    const k = 2 / S
    const bike = this.bikeFor(who === 'loin' ? 'loin.bare' : who, k)
    // the bike's corner sits 30 units under y, and Loin races the Fair and Hester without the crate
    const x0 = Math.round(-bike.width / 2 - 3 * k), y0 = Math.round(y - 30 * k - bike.height)
    g.save()
    g.translate(Math.round(x), 0)
    if (dir === 'left') g.scale(-1, 1)
    this.drawRider(g, who, x0, y0, crank, k, true)
    g.restore()
  }

  /**
   * The near arm, from the shoulder to the bars: a sleeve, the forearm, a hand on the hoods (or on the tricycle's grips,
   * high and close). Outlined in Night like the sprites. Where the shoulder is follows the sprite's own build (tall,
   * hunched, small).
   */
  private drawArm(g: CanvasRenderingContext2D, def: CastDef, upright: boolean, bx: number, by: number, hip: { x: number; y: number }, k = 1): void {
    const size = typeof def.size === 'number' ? def.size : 1
    const drop = (def.tall ? -1 : 0) + (def.hunch ? 1 : 0) + (size < 0.9 ? 3 : 0)
    const sh = { x: hip.x + k, y: hip.y - 33 * k + (18.5 + drop) * S * k }
    const hand = upright ? { x: bx + 33 * k, y: by + 1.5 * k } : { x: bx + 42 * k, y: by + 4.5 * k }
    const el = { x: (sh.x + hand.x) / 2 + (upright ? 0 : k), y: (sh.y + hand.y) / 2 + (upright ? 3.5 : 2.5) * k }
    const str = (v: unknown, or: string) => (typeof v === 'string' ? v : or)
    const hide = str(def.hide, '#e9a2ab')
    // (Chapter 7 round 2) a robe's own long sleeve to a gloved hand (Sable), never a bare forearm in the lantern light
    const sleeve = def.bare ? hide : str(def.sleeve, str(def.shirt, hide))
    // a short sleeve to the elbow and a bare forearm, or a long one (the jumper, a jersey with sleeves) to the wrist
    const long = !!def.jumper || !!def.mask || typeof def.sleeve === 'string'
    const seg = (a: { x: number; y: number }, b: { x: number; y: number }, w: number, col: string) => {
      g.fillStyle = col
      const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 2)
      const h = Math.floor(w / 2)
      for (let i = 0; i <= n; i++) g.fillRect(Math.round(a.x + ((b.x - a.x) * i) / n) - h, Math.round(a.y + ((b.y - a.y) * i) / n) - h, w, w)
    }
    const r = (v: number) => Math.round(v * k)
    seg(sh, el, r(6), '#111d36')
    seg(el, hand, r(5), '#111d36')
    g.fillStyle = '#111d36'
    g.fillRect(Math.round(hand.x) - r(3), Math.round(hand.y) - r(3), r(6), r(5))
    seg(sh, el, r(4), sleeve)
    seg(el, hand, r(3), long ? sleeve : hide)
    if (!long) seg(el, el, r(4), sleeve)
    g.fillStyle = typeof def.sleeve === 'string' ? str(def.robeC, hide) : hide
    g.fillRect(Math.round(hand.x) - r(2), Math.round(hand.y) - r(2), r(4), r(3))
    if (def.jumper) { g.fillStyle = str(def.shirt2, sleeve); g.fillRect(Math.round(hand.x) - r(3), Math.round(hand.y) - r(2), r(2), r(3)) }
  }

  /** The screen: the world on the game's grid, shown at twice its size, then the boxes and words over it on the same grid. */
  draw(g: CanvasRenderingContext2D, world: CanvasRenderingContext2D, worldCanvas: HTMLCanvasElement): void {
    world.imageSmoothingEnabled = false
    this.optionRows = []
    if (this.title) { this.drawTitle(g, world, worldCanvas); return }
    if (this.ride) this.drawRide(world)
    else if (this.fight) this.fight.drawWorld(world)
    else if (this.stage) this.stage.draw(world, !!this.beat && (this.beat.kind === 'say' || this.beat.kind === 'narrate' || this.beat.kind === 'choice'))
    else this.drawWorld(world)
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.imageSmoothingEnabled = false
    // a ride: the Pixel Road's frame first, at its own scale, with pokeHog's riders over it
    if (this.ride) this.ride.view.drawBackdrop(g, this.rideLight())
    g.drawImage(worldCanvas, 0, 0, W * UI, H * UI)
    // from here on, everything is placed on the game's grid; words and portraits get the screen's own pixels
    g.setTransform(UI, 0, 0, UI, 0, 0)
    // the closeup goes under the fade, so the night's last face fades out with it
    if (this.still && !this.ride && !this.fight) drawStill(g, this.still, this.time - this.stillAt, (who) => this.lookOf(who))
    else if (this.closeup && !this.ride && !this.fight) this.drawCloseup(g)
    if (this.fade < 1) { g.fillStyle = `rgba(5,7,12,${1 - this.fade})`; g.fillRect(0, 0, W, H) }
    if (this.ride) this.drawRideUi(g)
    else if (this.fight) this.fight.drawUi(g)
    else if (this.stage) { this.drawBars(g); if (this.beat && !this.subOutside && !this.breakGone) this.drawSubtitle(g) }
    else if (this.beat) this.drawBeat(g)
    // (a note of its own, such as a ride the page closed on, always; where to go next only where the room under the
    // picture doesn't say it already)
    else if (this.hint && (this.hint.of !== undefined || objectiveInCanvas(this.subOutside))) this.drawHint(g)
    if (this.card) this.drawCard(g)
    if (this.ended) this.drawEnd(g)
    // the Saved chip keeps off the cards, which fill the screen
    if (this.savedFor > 0 && !this.card && !this.ended && !this.closeup && !this.still && !this.stage) {
      g.globalAlpha = Math.min(1, this.savedFor * 2)
      g.font = font(10.5, 600, true)
      g.textBaseline = 'top'
      const tw = Math.ceil(g.measureText('SAVED').width)
      const top = 5
      g.fillStyle = 'rgba(17,29,54,.75)'
      g.fillRect(468 - tw - 6, top, tw + 12, 16)
      g.fillStyle = '#f4efe4'
      g.textAlign = 'right'
      g.fillText('SAVED', 468, top + 2.5)
      g.textAlign = 'left'
      g.globalAlpha = 1
    }
    g.setTransform(1, 0, 0, 1, 0, 0)
  }

  /** A portrait on the grid at (x, y): drawn at the screen's pixels, `size` grid pixels across. */
  private face(g: CanvasRenderingContext2D, face: HTMLCanvasElement, x: number, y: number): void {
    g.drawImage(face, x, y, face.width / UI, face.height / UI)
  }

  /** Where to go next, quietly, in the corner. */
  private drawHint(g: CanvasRenderingContext2D): void {
    const h = this.hint!
    g.globalAlpha = Math.max(0, Math.min(1, h.for * 2, ((h.of ?? 4.5) - h.for) * 3))
    g.font = font(12)
    // (no wider than the left part of the top: the app's devices chip sits over the canvas's top right)
    const w = Math.round(Math.min(HINT_MAX_W, g.measureText(h.text).width + 21))
    const n = this.lines(g, h.text, w - 18, 12, false).length
    const bh = Math.round(22 + (n - 1) * 17.25)
    // at the top, unless Loin is up there: then at the foot, so it never sits on his head
    // (Chapter 8 round 1) and at the foot too when it would sit on somebody up there (Ivo at his book, Isolde by her
    // tent), as long as Loin isn't down at the foot himself
    const over = this.othersUp.some((o) => o.x < 8 + w && o.x + o.w > 8 && o.y < 8 + bh && o.y + o.h > 8)
    const loinLow = this.meTop > H - 8 - bh - 46
    const top = this.meTop < 8 + bh + 6 || (over && !loinLow) ? H - 8 - bh : 8
    // (Chapter 8 round 2) and where it still sits on somebody (the Pan's only sixteen rows: there's nowhere it can go
    // that's clear of everyone), it fades to a quarter, so they show through it, coming back once nobody's under it
    const under = this.othersUp.some((o) => o.person && o.x < 8 + w && o.x + o.w > 8 && o.y < top + bh && o.y + o.h > top)
    this.hintDim += ((under ? 0.25 : 1) - this.hintDim) * Math.min(1, this.hintDt * 6)
    g.globalAlpha *= this.hintDim
    g.fillStyle = 'rgba(17,29,54,.8)'
    g.fillRect(8, top, w, bh)
    g.fillStyle = '#c9a86a'
    g.fillRect(8, top, 2, bh)
    this.text(g, h.text, 17, top + 3.5, w - 18, 12, '#f4efe4')
    g.globalAlpha = 1
  }

  /** The end of the act: what was ridden and the roads taken, in two columns. Z goes back to the title. */
  private drawEnd(g: CanvasRenderingContext2D): void {
    const e = this.ended!
    g.fillStyle = '#05070c'
    g.fillRect(0, 0, W, H)
    g.textAlign = 'center'
    g.textBaseline = 'top'
    g.fillStyle = '#c9a86a'
    g.font = font(12, 600, true)
    g.fillText('END OF ACT I', 240, 12)
    g.fillStyle = '#f4efe4'
    g.font = font(30, 700, true)
    g.fillText('Lowfield', 240, 25.5)
    g.font = font(13.5, 600, true)
    g.fillStyle = '#c9a86a'
    g.fillText(`${e.minutes} MINUTES RIDDEN`, 240, 60)
    g.textAlign = 'left'
    // the roads taken, down one column and then the next, in the largest size at which every line fits
    const colW = 210, top = 80, bottom = 226
    const layout = (size: number): { x: number; y: number }[] | null => {
      const step = size + LEADING
      const at: { x: number; y: number }[] = []
      let col = 0, y = top
      for (const l of e.lines) {
        const n = this.lines(g, l, colW, size).length
        if (y + n * step > bottom) { if (col === 1) return null; col = 1; y = top }
        at.push({ x: 24 + col * 228, y })
        y += n * step + 1.5
      }
      return at
    }
    let size = 10.5
    let at = layout(size)
    while (!at && size > 7.5) { size -= 0.75; at = layout(size) }
    e.lines.forEach((l, i) => { const p = at?.[i]; if (p) this.text(g, l, p.x, p.y, colW, size, '#d8d0c0') })
    // the foot: what comes next and the road out's Fury on one row, the way back to the title under them
    g.fillStyle = '#8a8f9a'
    g.font = font(12, 600, true)
    g.fillText(SCRIPTS['c5.open'] ? 'NEXT: ACT II, THE HUNTER' : 'ACT II: THE HUNTER. COMING SOON', 24, 234)
    // what the road out built, with no word for it yet
    if (e.fury > 0) {
      g.textAlign = 'right'
      g.fillStyle = '#be222a'
      g.font = font(13.5, 700, true)
      g.fillText(`FURY ${e.fury}`, 456, 232.5)
      g.textAlign = 'left'
    }
    if (this.time - this.beatAt > 1.5 && Math.floor(this.time * 1.5) % 2) {
      g.textAlign = 'center'
      g.fillStyle = '#6a6f7a'
      g.font = font(10.5)
      g.fillText(SCRIPTS['c5.open'] ? 'Z: on to Act II' : 'Z: back to the title', 240, 253)
      g.textAlign = 'left'
    }
  }

  /** The title: Lowfield at morning, Loin riding, and the save to go on with or start again. */
  private drawTitle(g: CanvasRenderingContext2D, world: CanvasRenderingContext2D, worldCanvas: HTMLCanvasElement): void {
    const t = this.title!
    sky(world, '#8ac8e8', '#d8ecf4', 165, W, H)
    const scroll = this.time * 12
    for (let layer = 0; layer < 2; layer++) hills(world, layer ? '#5b8a3c' : '#7aa860', W, H, (x) => S * (80 + layer * 18 + Math.sin((x / S + scroll * (layer ? 1 : 0.4)) / (40 + layer * 20)) * 10))
    world.fillStyle = '#b89a6a'
    world.fillRect(0, 192, W, 30)
    world.fillStyle = '#d8c094'
    for (let x = -Math.round((scroll * S) % 36); x < W; x += 36) world.fillRect(x, 205, 15, 2)
    // in his Act II look over an Act II save (the save isn't loaded yet, so its flags say which), on the bike he fights on
    // in Act II (the dark one, no crate), as the fights draw him
    const two = t.save?.flags.includes('c5') || this.flags.has('c5')
    this.drawRider(world, two ? 'loin2' : 'loin', 120, 150, this.time * 5, 1, two ? true : undefined)
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.imageSmoothingEnabled = false
    // a ride: the Pixel Road's frame first, at its own scale, with pokeHog's riders over it
    if (this.ride) this.ride.view.drawBackdrop(g, this.rideLight())
    g.drawImage(worldCanvas, 0, 0, W * UI, H * UI)
    g.setTransform(UI, 0, 0, UI, 0, 0)
    g.textBaseline = 'top'
    g.textAlign = 'center'
    g.fillStyle = '#111d36'
    g.font = font(42, 700, true)
    g.fillText('pokeHog', 240, 18)
    g.fillStyle = '#5d7044'
    g.font = font(13.5, 600, true)
    g.fillText(SCRIPTS['c5.open'] ? 'HOGFATHER\u2019S DEBT \u00b7 ACTS I AND II' : 'HOGFATHER\u2019S DEBT \u00b7 ACT I', 240, 66)
    g.textAlign = 'left'
    const labels = TITLE_LABELS
    const options = this.titleOptions()
    const w = 216, x = 246, rows = options.length
    const note = t.save ? this.saveWords(t.save) : null
    const h = rows * 21 + 12 + (t.confirm ? 33 : note ? 15 : 0)
    const y = 186 - h / 2
    this.panel(g, x, y, w, h)
    let oy = y + 7.5
    if (t.confirm) { this.text(g, `Start again? Your save goes: ${note ?? ''}.`, x + 12, oy, w - 24, 11.25, '#3a3f4a'); oy += 33 }
    options.forEach((o, i) => {
      if (i === t.sel) tri(g, [[x + 9, oy + 3], [x + 15, oy + 7.5], [x + 9, oy + 12]], '#111d36')
      g.font = font(13.5, i === t.sel ? 600 : 400)
      g.fillStyle = '#111d36'
      g.fillText(labels[o], x + 21, oy)
      // (round 6) the note under Continue is part of its row, and the first and last rows reach the box's edges, so a
      // tap on the frame or the note is on a row, never off the list taking the picked one
      const tall = o === 'continue' && note ? 36 : 21
      const top = i === 0 && !t.confirm ? y : oy - 3, bottom = i === rows - 1 ? y + h : oy - 3 + tall
      this.optionRows.push({ x, y: top, w, h: bottom - top })
      oy += 21
      // the save's chapter and minutes go under Continue, the line they describe
      if (o === 'continue' && note) { this.text(g, note, x + 21, oy - 4.5, w - 30, 10.5, '#6a6f7a'); oy += 15 }
    })
    g.setTransform(1, 0, 0, 1, 0, 0)
  }

  /** A save in words: its chapter and what's been ridden. */
  private saveWords(s: SaveGame): string {
    const secs = riddenSeconds(new Set(s.flags))
    const ridden = secs === null ? '' : `, ${Math.round(secs / 60)} min ridden`
    return s.flags.includes('act1.done') && !s.flags.includes('c5') ? `Act I done${ridden}` : `Chapter ${s.chapter}${ridden}`
  }

  /** The camera held on a face: the night in the barn, in the story's shorter version. */
  private drawCloseup(g: CanvasRenderingContext2D): void {
    const c = this.closeup!
    g.fillStyle = '#05070c'
    g.fillRect(0, 0, W, H)
    const talking = this.beat?.kind === 'say' && this.beat.who === c.who.split('.')[0] && this.shown < this.beat.text.length
    // drawn on the game's grid, 180 pixels across: a portrait unit is four and a half of them
    const face = withGrid(CLOSE_GRID, () => portrait(this.lookOf(c.who), c.mood, this.time, !talking))
    const size = face.width
    const fx = Math.round(W / 2 - size / 2), fy = 6
    // a slow breath, so it isn't a still
    const dy = Math.round(Math.sin(this.time * 1.3) * 1.5)
    g.drawImage(face, fx, fy + dy)
    // the lantern on one side, the dark on the other
    const grad = g.createLinearGradient(fx, 0, fx + size, 0)
    grad.addColorStop(0, 'rgba(255,190,110,.12)')
    grad.addColorStop(1, 'rgba(5,7,12,.55)')
    g.fillStyle = grad
    g.fillRect(fx, fy + dy, size, size)
  }

  /** A box with the game's frame, for the fight screen too. */
  frame(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    this.panel(g, x, y, w, h)
  }

  /** Wrapped text, for the fight screen too; returns the lines it took. */
  write(g: CanvasRenderingContext2D, s: string, x: number, y: number, width: number, size = TEXT, color = '#111d36'): number {
    return this.text(g, s, x, y, width, size, color)
  }

  /** A sprite by cast id, for the fight screen too, `u` pixels to the unit. */
  figure(who: string, dir: Dir, frame: number, u = S): HTMLCanvasElement {
    return this.spriteFor(who, dir, frame, u)
  }

  /** A portrait drawn on the screen's pixels, for the fight screen too. */
  portraitOn(g: CanvasRenderingContext2D, face: HTMLCanvasElement, x: number, y: number): void {
    this.face(g, face, x, y)
  }

  get clock(): number {
    return this.time
  }

  /** A paper box with a Night border and a gold line along the top, on whole grid pixels. */
  private panel(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h)
    g.fillStyle = '#111d36'
    g.fillRect(x - 3, y - 3, w + 6, h + 6)
    g.fillStyle = '#f4efe4'
    g.fillRect(x, y, w, h)
    g.fillStyle = '#c9a86a'
    g.fillRect(x, y, w, 1)
  }

  /** Words wrapped to a width, as lines. */
  private lines(g: CanvasRenderingContext2D, s: string, width: number, size: number, italic = false): string[] {
    g.font = font(size, 400, false, italic)
    const out: string[] = []
    let line = ''
    for (const word of s.split(' ')) {
      const tryLine = line ? `${line} ${word}` : word
      if (g.measureText(tryLine).width > width && line) { out.push(line); line = word }
      else line = tryLine
    }
    if (line) out.push(line)
    return out
  }

  /** Draws wrapped text and returns the lines it took. */
  private text(g: CanvasRenderingContext2D, s: string, x: number, y: number, width: number, size = TEXT, color = '#111d36', italic = false): number {
    const lines = this.lines(g, s, width, size, italic)
    g.fillStyle = color
    g.textBaseline = 'top'
    lines.forEach((l, i) => g.fillText(l, x, y + i * (size + LEADING)))
    return lines.length
  }

  /** The biggest type, TEXT down, that fits the whole line in the box's three lines, so it never changes as it types. */
  private fitSize(g: CanvasRenderingContext2D, s: string, width: number, italic: boolean): number {
    for (const size of [14.25, 13.5, 12.75, 12, 11.25]) {
      g.font = font(size, 400, false, italic)
      let line = '', lines = 1
      for (const word of s.split(' ')) {
        const tryLine = line ? `${line} ${word}` : word
        if (g.measureText(tryLine).width > width && line) { lines++; line = word } else line = tryLine
      }
      if (lines <= 3) return size
    }
    return 10.5
  }

  /**
   * The film's subtitles drawn by the page under the picture rather than in it (a phone held upright, where the bar's
   * type would be too small to read): the page sets this, and reads `subtitle` each frame.
   */
  subOutside = false
  /** The film's subtitle up now, for the page to show (null when there's none). */
  get subtitle(): { name: string; text: string; italic: boolean; waits: boolean } | null {
    const b = this.beat
    if (!this.stage || !b || (b.kind !== 'say' && b.kind !== 'narrate') || this.ride || this.fight || this.breakGone) return null
    const up = this.time - this.beatAt
    return { name: b.kind === 'say' ? this.subName(b.who) : '', text: b.text, italic: b.kind === 'narrate', waits: this.subBreak && !this.more.length && up >= 0.6 }
  }

  /**
   * (Chapter 6 round 2) A scene's line or question on the map, for the page to show under the picture on a phone held
   * upright, where the box's type is too small to read: the line as it stands (name, words, italic for the telling), or
   * the question with its answers and the one picked. Null in the film (its subtitle does this), a ride or a fight.
   */
  /** (Chapter 8 round 10) A story ride's power, band and time in words, while one is being ridden, else null. */
  get phoneRide(): readonly RideCopyLine[] | null {
    return this.ride ? this.rideNote : null
  }
  private rideNote: readonly RideCopyLine[] = []

  get phoneLine(): { name: string; text: string; italic: boolean; options: readonly string[] | null; picked: number } | null {
    // (Chapter 6 round 6) the title's menu too, so it gets the copy's big rows: the save it would go on with, or the
    // question before it's wiped
    const t = this.title
    if (t) {
      const note = t.save ? this.saveWords(t.save) : null
      const text = t.confirm ? `Start again? Your save goes: ${note ?? ''}.` : note ? `Your save: ${note}.` : ''
      return { name: '', text, italic: false, options: this.titleOptions().map((o) => TITLE_LABELS[o]), picked: t.sel }
    }
    const b = this.beat
    if (!b || this.stage || this.ride || this.fight) return null
    if (b.kind === 'say' || b.kind === 'narrate') return { name: b.kind === 'say' ? this.subName(b.who) : '', text: b.text, italic: b.kind === 'narrate', options: null, picked: 0 }
    if (b.kind === 'choice') {
      const q = this.asked
      return { name: q && q.kind === 'say' ? this.subName(q.who) : '', text: q?.text ?? '', italic: !!q && q.kind === 'narrate', options: b.options, picked: this.choice }
    }
    return null
  }

  /** A line as a subtitle: the speaker's name first, if anyone speaks. */
  private subText(b: Extract<Beat, { kind: 'say' | 'narrate' }>, text = b.text): string {
    if (b.kind !== 'say') return text
    return `${this.subName(b.who)}: ${text}`
  }
  /** (Chapter 8 round 11) The name someone on the map goes by, in any look of theirs ('wren.cap' is Wren). */
  private nameOf(who: string): string {
    return (ANIMAL_IDS.has(who) ? ANIMALS[who]?.name : C[who]?.name ?? C[who.split('.')[0] ?? '']?.name) ?? ''
  }
  private subName(who: string): string {
    return who === 'leader' ? (this.chapter >= 7 ? 'The masked rider' : 'The leader') : ((ANIMAL_IDS.has(who) ? ANIMALS[who]?.name : C[who]?.name) ?? who)
  }

  /** The film's black bars over a still shown in the night, so it keeps the film's frame. */
  private drawBars(g: CanvasRenderingContext2D): void {
    if (!this.still) return
    g.fillStyle = '#000'
    g.fillRect(0, 0, W, FILM_BAR)
    g.fillRect(0, H - FILM_BAR, W, FILM_BAR)
  }

  /**
   * The night's lines as subtitles in the film's bottom bar, over the picture still moving: no box and no faces.
   * Narration in italic, a spoken line with its speaker's name in gold; a section's last line shows it waits for Z.
   */
  private drawSubtitle(g: CanvasRenderingContext2D): void {
    const b = this.beat!
    if (b.kind !== 'say' && b.kind !== 'narrate') return
    const italic = b.kind === 'narrate'
    const full = this.subText(b)
    const lines = this.lines(g, full, SUB_W, SUB_SIZE, italic)
    const up = this.time - this.beatAt
    g.globalAlpha = Math.min(1, up / 0.15)
    g.font = font(SUB_SIZE, 400, false, italic)
    g.textBaseline = 'middle'
    const mid = H - FILM_BAR / 2
    const y0 = mid - ((lines.length - 1) * SUB_STEP) / 2
    const name = b.kind === 'say' ? `${this.subName(b.who)}:` : ''
    lines.forEach((l, i) => {
      const lw = g.measureText(l).width
      const x = Math.round(W / 2 - lw / 2)
      const y = y0 + i * SUB_STEP
      if (i === 0 && name && l.startsWith(name)) {
        g.fillStyle = '#c9a86a'
        g.fillText(name, x, y)
        g.fillStyle = '#f4efe4'
        g.fillText(l.slice(name.length), x + g.measureText(name).width, y)
      } else {
        g.fillStyle = italic ? '#e6e0d4' : '#f4efe4'
        g.fillText(l, x, y)
      }
    })
    if (this.subBreak && !this.more.length && up >= 0.6 && Math.floor(this.time * 3) % 2) {
      const ax = W - 14, ay = mid
      tri(g, [[ax - 4, ay - 2.5], [ax + 4, ay - 2.5], [ax, ay + 2.5]], '#c9a86a')
    }
    g.textBaseline = 'top'
    g.globalAlpha = 1
  }

  private drawBeat(g: CanvasRenderingContext2D): void {
    const b = this.beat!
    if (b.kind !== 'choice') { this.choiceTop = null; this.choiceLeft = null }
    if (b.kind === 'say' || b.kind === 'narrate') this.drawLine(g, b, this.shown, this.shown >= b.text.length)
    if (b.kind === 'choice') {
      // the question stays up under its answers
      if (this.asked) this.drawLine(g, this.asked, this.asked.text.length, false)
      this.drawChoice(g, b)
    }
  }

  /** A line in the dialogue box: a face and a name for someone speaking, italic for the telling. */
  private drawLine(g: CanvasRenderingContext2D, b: Extract<Beat, { kind: 'say' | 'narrate' }>, typed: number, arrow: boolean): void {
    const bx = 18, by = H - 84, bw = W - 36, bh = 69
    this.panel(g, bx, by, bw, bh)
    const shown = b.text.slice(0, Math.floor(typed))
    if (b.kind === 'say') {
      const isAnimal = ANIMAL_IDS.has(b.who)
      const face = isAnimal ? animalPortrait(b.who, b.mood, this.time) : portrait(this.lookOf(b.who), b.mood, this.time, typed >= b.text.length)
      g.fillStyle = '#111d36'
      g.fillRect(bx + 3, by - 30, 66, 66)
      this.face(g, face, bx + 6, by - 27)
      // (Chapter 7 round 2) in Gloamwood he's the masked rider, as every line there calls him
      const name = b.who === 'leader' && this.chapter >= 7 ? 'The masked rider' : (isAnimal ? ANIMALS[b.who]?.name : C[b.who]?.name) ?? b.who
      g.font = font(13.5, 600, true)
      const nw = Math.round(g.measureText(name).width + 15)
      g.fillStyle = '#5d7044'
      g.fillRect(bx + 75, by - 14, nw, 18)
      g.fillStyle = '#f4efe4'
      g.textBaseline = 'top'
      g.fillText(name, bx + 82.5, by - 11.5)
      this.text(g, shown, bx + 75, by + 12, bw - 87, this.fitSize(g, b.text, bw - 87, false))
    } else this.text(g, shown, bx + 15, by + 12, bw - 30, this.fitSize(g, b.text, bw - 30, true), '#3a3f4a', true)
    if (arrow && Math.floor(this.time * 3) % 2) tri(g, [[bx + bw - 17, by + bh - 14], [bx + bw - 8, by + bh - 14], [bx + bw - 12.5, by + bh - 8]], '#111d36')
  }

  /** Where the choice box's top was drawn, last frame (null while no choice is up). */
  private choiceTop: number | null = null
  /** (Chapter 8 round 11) The choice box's left edge, so the camera can stand the people left of it. */
  private choiceLeft: number | null = null

  private drawChoice(g: CanvasRenderingContext2D, b: Extract<Beat, { kind: 'choice' }>): void {
    const bx = 18, by = H - 84, bw = W - 36
    {
      // as wide as the longest option needs (up to the dialogue box), so an option never runs into the next
      g.font = font(13.5)
      const widest = Math.max(...b.options.map((o) => g.measureText(o).width))
      // (Chapter 7 round 2) its right edge on the dialogue box's, and nearly as wide as it, the same box: never a few
      // pixels off it either side
      let w = Math.min(bw, Math.max(150, Math.ceil(widest) + 36))
      if (w > bw - 40) w = bw
      // over a question someone asked, it starts right of their portrait (round 1 lifted it over the portrait, which
      // put three options over the middle of the map): then it only has to clear the name tag
      // (unless that would wrap an option it didn't wrap before: then the full width, lifted clear of the portrait)
      const spoken = this.asked?.kind === 'say'
      const rows = (width: number) => b.options.reduce((n, o) => n + this.lines(g, o, width - 30, 13.5).length, 0)
      let lift = spoken && w > bw - 72 - 150 ? 18 : 12
      if (spoken && w > bw - 72) {
        if (rows(bw - 72) > rows(w)) lift = 34
        else w = bw - 72
      }
      const tw = w - 30
      const tall = b.options.map((o) => this.lines(g, o, tw, 13.5).length * 18.75 + 5.25)
      const h = Math.round(tall.reduce((a, t) => a + t, 0) + 7.5), x = bx + bw - w
      const y = by - h - lift
      // (the camera keeps whoever it's on clear above it)
      this.choiceTop = y
      this.choiceLeft = x
      this.panel(g, x, y, w, h)
      let oy = y + 9
      b.options.forEach((o, i) => {
        if (i === this.choice) tri(g, [[x + 9, oy + 3], [x + 15, oy + 7.5], [x + 9, oy + 12]], '#111d36')
        this.text(g, o, x + 21, oy, tw, 13.5)
        // (round 6) the first and last rows reach the box's edges, so a tap on its frame is on a row
        const top = i === 0 ? y : oy - 3, bottom = i === b.options.length - 1 ? y + h : oy - 3 + (tall[i] ?? 24)
        this.optionRows.push({ x, y: top, w, h: bottom - top })
        oy += tall[i] ?? 24
      })
    }
  }

  /** The light a ride is ridden in: night or the evening's gold, as the story's flags (or the ride itself) say. */
  private rideLight(): { night: number; golden: boolean } {
    const t = timeOfDay(this.flags)
    return { night: t === 'night' ? 1 : 0, golden: t === 'dusk' || (t !== 'night' && !!this.ride?.ride.evening) }
  }

  /** Where a ride goes, in the corner as the app names a ride's world and weather. */
  private rideWhere(ride: StoryRide): string {
    const place = ride.world === 'city' ? 'Bridgewater' : ride.world === 'pan' ? 'The Pan' : ride.world === 'heath' ? 'The heath' : ride.world === 'gloamwood' ? 'Gloamwood' : ride.world ? 'The Sawtooth' : ride.scene === 'beans' ? 'The bean rows' : ride.scene === 'loop' ? 'The valley loop' : ride.scene === 'lane' ? 'The lane'
      : ride.grade === 'climb' ? 'The long hill' : ride.scene === 'fair' || ride.title.startsWith('The Fair') ? 'The Fair' : ride.arrive === 'bridge' ? 'The Bramblecross road'
        : ride.open ? 'Up the valley' : ride.ghost === 'coyle' ? 'The valley loop' : 'The valley road'
    const l = this.rideLight()
    return `${place} \u00b7 ${l.night ? 'Night' : l.golden ? 'Evening' : 'Clear'}`
  }

  /** Metres of road left from where the riders are drawn to where the ride ends, at the pace it's ridden now (or the band's). */
  private rideLeftM(r: RideState): number {
    const v = r.view
    if (r.ride.open) return Infinity
    const left = Math.max(0, r.ride.minutes * 60 - r.done)
    const pace = v.speedMps > 0 ? v.speedMps : speedFor((r.ride.low + r.ride.high) / 2, v.gradeNow())
    return left * pace + Math.max(0, v.distM - v.shownM)
  }

  private drawRideUi(g: CanvasRenderingContext2D): void {
    const r = this.ride!
    const v = r.view
    const ride = r.ride
    const total = ride.minutes * 60
    const clock = (s: number) => { const t = Math.max(0, Math.floor(s)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` }
    const imperial = this.imperial
    // the title, top left, with the clock: the ride's own time, as the app shows a recording's
    chip(g, `${ride.title} \u00b7 ${clock(r.done)}`, 7, 6, { dot: this.countdown > 0 ? tok('ink-faint') : tok('good') })
    // top right: the road ahead where the road has a grade (the mirror has the corner on the road out)
    const hasGrade = !!ride.grade
    if (hasGrade) {
      const span = imperial ? 1609.344 : 1000
      // as far as the ride goes: level past where it ends at this pace; the hill has a top of its own, and ridden too
      // easy the time runs out short of it, the card still counting what's left of the climb
      const climb = ride.grade === 'climb'
      const left = climb ? Infinity : this.rideLeftM(r)
      const toTop = HILL_TOP_M - v.shownM
      const pts = v.ahead(span * 2, span / 20, left)
      const rise = pts[pts.length - 1]!.ele
      const toEnd = climb ? (toTop > 0 && toTop < span * 2 ? 'top' : null) : left < span * 2 ? 'finish' : null
      let upM = 0
      for (let i = 1; i < pts.length; i++) upM += Math.max(0, pts[i]!.ele - pts[i - 1]!.ele)
      roadAhead(g, W - 7, 6, v.gradeNow(), pts, riseWords(rise, imperial, toEnd, { upM, leftM: left }))
    }
    // the mirror has the corner on the road out, on glass like the app's cards
    if (ride.mirror) {
      glass(g, W - 7 - 96, 6, 96, 63, 4)
      eyebrow(g, 'Behind you', W - 7 - 90, 9.5)
      this.drawMirror(g, r.done / 60, W - 7 - 90, 18)
    }
    // the cue banner in the sky: a line from the road with its face, or for the first moments the ride's brief
    const right = hasGrade ? W - 122 : ride.mirror ? W - 110 : ride.world === 'pan' ? W - PAN_MOON_ROOM : W - 7
    if (r.line) {
      const isAnimal = ANIMAL_IDS.has(r.line.who)
      const face = isAnimal ? animalPortrait(r.line.who, 0, this.time) : portrait(this.lookOf(r.line.who), 0, this.time)
      const fw = face.width / UI, fh = face.height / UI
      const x = 7, y = 24
      const name = (isAnimal ? ANIMALS[r.line.who]?.name : C[r.line.who]?.name) ?? r.line.who
      // as wide as the words need, as the app's cue banner is, up to the cards on the right
      const said = this.lines(g, r.line.text, right - x - fw - 14, 12)
      g.font = font(12)
      const w = Math.min(right - x, Math.max(150, fw + 22 + Math.max(...said.map((l) => g.measureText(l).width))))
      const n = said.length
      glass(g, x, y, w, Math.max(fh + 4, 20 + n * (12 + LEADING)), 5)
      this.face(g, face, x + 2, y + 2)
      eyebrow(g, name, x + fw + 8, y + 5, 'left', tok('accent'), 5.5)
      this.text(g, r.line.text, x + fw + 8, y + 15, w - fw - 14, 12, tok('ink'))
    } else if (this.countdown > 0 || r.shownFor < BRIEF_FOR) {
      const x = 7, y = 24, w = right - x
      const n = this.lines(g, ride.brief, w - 14, 10.5).length
      glass(g, x, y, w, 17 + n * (10.5 + LEADING), 5)
      eyebrow(g, ride.open ? 'The ride' : 'The workout', x + 7, y + 5)
      this.text(g, ride.brief, x + 7, y + 14, w - 14, 10.5, tok('ink'))
    }
    // the keys, bottom left over the road; where it is and the light, bottom right, as the app says the world and weather
    const canStop = !!ride.open && r.done >= ride.open.stopAfter * 60
    const keys = (this.auto ? 'Auto-ride' : '\u2191 \u2193 power') + (canStop ? ' \u00b7 Z to stop here' : '')
    chip(g, keys, 7, PICTURE_H - 15, { size: 5.5 })
    chip(g, this.rideWhere(ride), W - 7, PICTURE_H - 15, { right: true, size: 5.5 })
    // the cockpit
    // once the ride is over the bike stops, and so do the legs: no power to judge on the last frame
    const ended = r.done >= total && !ride.open
    const now = ended ? 0 : this.shareNow(r)
    const speedKmh = v.speedMps * 3.6
    const speed: Readout = { label: 'Speed', value: (imperial ? speedKmh / 1.609344 : speedKmh).toFixed(1), unit: imperial ? 'mph' : 'km/h', accent: tok('speed') }
    const dist: Readout = { label: 'Distance', value: (v.distM / (imperial ? 1609.344 : 1000)).toFixed(2), unit: imperial ? 'mi' : 'km', accent: tok('line') }
    const climbed: Readout = { label: 'Climbed', value: String(Math.round(imperial ? v.climbedM * 3.28084 : v.climbedM)), unit: imperial ? 'ft' : 'm', accent: tok('line') }
    // a ride that asks for a low cadence says so under it, and the number goes to a warning over it
    const under = ride.cadenceUnder
    const cadence: Readout = { label: 'Cadence', value: v.cadence ? String(v.cadence) : null, unit: 'rpm', accent: tok('cadence'),
      ...(under ? { sub: `Under ${under}`, tone: v.cadence > under ? tok('warn') : v.cadence ? tok('good') : undefined } : {}) }
    // the rider's own heart rate, where a strap is on (the app's devices chip shows the same); a dash otherwise
    const hr: Readout = { label: 'Heart rate', value: this.heartRate !== null && this.heartRate > 0 ? String(Math.round(this.heartRate)) : null, unit: 'bpm', accent: tok('hr') }
    const gNow = v.gradeNow()
    const span = imperial ? 1609.344 : 1000
    // the next kilometre or mile from where the riders are drawn, level past the ride's end
    const ahead = v.ahead(span, span, hasGrade ? this.rideLeftM(r) : Infinity)
    const next = (ahead[ahead.length - 1]!.ele / span) * 100
    const grade: Readout = {
      label: 'Grade', value: gradeWords(gNow), unit: '%', accent: gradeTok(gNow), tone: hasGrade ? gradeTok(gNow) : undefined,
      lead: gNow > 0.5 ? '\u2197' : gNow < -0.5 ? '\u2198' : '\u2192', sub: `Next ${imperial ? 'mi' : 'km'} ${gradeWords(next)} %`,
    }
    // out of the band either way is a warning: too easy counts against the ride as much as too hard
    const inBand = now >= ride.low && now <= ride.high
    // (Chapter 8 round 7) in one of the bracket's drags the tile shows the drag's ask, 120 % and up, never the easy band
    const drag = ended ? null : dragNow(ride, r.done, now)
    const pod: PowerPod = ride.open
      ? { value: String(Math.round(now * 100)), unit: '% FTP', words: 'Your pace', tone: tok('power') }
      : drag
      ? {
          value: String(Math.round(now * 100)), unit: '% FTP',
          // the lamp's first second says go, never "Too easy" for the second before it dropped
          words: drag.sprinting ? 'Sprint' : drag.fresh ? 'Go' : 'Too easy',
          tone: drag.sprinting || drag.fresh ? tok('good') : tok('warn'),
          band: `${Math.round(DRAG_SPRINT * 100)} %+`,
          // the meter from nothing to twice FTP, the drag's band from 120 % to the top
          meter: { at: Math.max(0, Math.min(1, now / 2)), from: DRAG_SPRINT / 2, to: 1 },
        }
      : {
          value: String(Math.round(now * 100)), unit: '% FTP',
          words: ended ? 'Done' : inBand ? 'In band' : now < ride.low ? 'Too easy' : 'Too hard',
          tone: ended ? tok('ink-faint') : inBand ? tok('good') : tok('warn'),
          band: `${Math.round(ride.low * 100)}\u2013${Math.round(ride.high * 100)} %`,
          meter: (() => {
            // the band's middle is the meter's, ±50 % of it at the ends
            const mid = (ride.low + ride.high) / 2, at = (x: number) => Math.max(0, Math.min(1, 0.5 + (x - mid) / mid))
            return { at: at(now), from: at(ride.low), to: at(ride.high) }
          })(),
        }
    const rightTiles: Readout[] = [cadence, hr, grade]
    if (ride.fury) {
      const over = furyOf(r.samples, ride)
      const full = Math.min(1, over / 600)
      // (Chapter 8 round 1) a bar and no number till Isolde gives it one after her drills (`fury.named`)
      const named = this.flags.has('fury.named')
      rightTiles.push({ label: 'Fury', value: named ? String(Math.round(full * 100)) : '?', unit: named ? '%' : '', accent: tok('sprinter'), tone: full > 0 ? tok('sprinter') : undefined, bar: { fill: full, colour: tok('sprinter') } })
    }
    const progress: Progress = ride.open
      ? { share: r.done / total, left: ride.title, right: canStop ? `${clock(r.done)} ridden` : `Stop any time after ${clock(ride.open.stopAfter * 60)}` }
      : { share: r.done / total, left: ride.title, right: `${clock(total - r.done)} to go` }
    cockpit(g, PICTURE_H, W, H, [speed, dist, climbed], pod, rightTiles, progress)
    // (Chapter 8 round 10) the same, in words, for the column beside the picture on a short phone held sideways
    // (round 11) with the line from the road (or the brief while it's up), and no "Fury ?" before it has a number
    const fury = rightTiles.find((t) => t.label === 'Fury')
    const sayer = r.line ? ((ANIMAL_IDS.has(r.line.who) ? ANIMALS[r.line.who]?.name : C[r.line.who]?.name) ?? r.line.who) : ''
    this.rideNote = rideCopy({
      power: `${pod.value} ${pod.unit}: ${pod.words}${pod.band ? ` (band ${pod.band})` : ''}`,
      title: progress.left,
      clock: progress.right,
      speed: `${speed.value} ${speed.unit}${v.cadence ? ` \u00b7 ${v.cadence} rpm` : ''}${hasGrade ? ` \u00b7 grade ${gradeWords(gNow)} %` : ''}`,
      fury: fury ? { named: this.flags.has('fury.named'), value: `${fury.value}${fury.unit ? ` ${fury.unit}` : ''}` } : null,
      say: r.line ? { name: sayer, text: r.line.text } : null,
      brief: this.countdown > 0 || r.shownFor < BRIEF_FOR ? { label: ride.open ? 'The ride' : 'The workout', text: ride.brief } : null,
    })
    // (Chapter 8 round 7) a drag's seconds counting down, where the 3, 2, 1 goes: the lamp's down till it ends
    if (drag && this.countdown <= 0) {
      const cx = 414, cy = 112
      glass(g, cx - 34, cy - 34, 68, 66, 5)
      eyebrow(g, `Drag ${drag.n} of ${ride.drags?.length ?? 1}`, cx, cy - 28, 'center', drag.sprinting || drag.fresh ? tok('good') : tok('warn'), 5.5)
      g.font = font(30, 700, true)
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillStyle = tok('ink')
      g.fillText(String(drag.left), cx, cy + 4)
      g.font = font(7)
      g.fillStyle = tok('ink-dim')
      g.fillText(drag.left === 1 ? 'second' : 'seconds', cx, cy + 22)
      g.textAlign = 'left'
    }
    // in the sky on the right, clear of the riders' heads and the cards
    if (this.countdown > 0) {
      const n = Math.ceil(this.countdown), k = this.countdown - Math.floor(this.countdown)
      const cx = 414, cy = 112
      glass(g, cx - 34, cy - 34, 68, 66, 5)
      eyebrow(g, 'Get ready', cx, cy - 28, 'center', tok('ink-faint'), 5.5)
      g.font = font(36 + Math.round(k * 8), 700, true)
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillStyle = tok('ink')
      g.fillText(String(n), cx, cy + 8)
      g.textAlign = 'left'
    }
  }

  /** 3, 2, 1 before a short effort starts, centred on (cx, cy). For the fight screen's asks too. */
  drawCountdown(g: CanvasRenderingContext2D, left: number, cx = 240, cy = 146): void {
    const n = Math.ceil(left)
    const k = left - Math.floor(left)
    g.fillStyle = 'rgba(17,29,54,.7)'
    g.fillRect(cx - 39, cy - 36, 78, 72)
    g.font = font(39 + Math.round(k * 9), 700, true)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = '#f4efe4'
    g.fillText(String(n), cx, cy + 10)
    g.font = font(10.5, 600, true)
    g.fillStyle = '#c9a86a'
    g.fillText('GET READY', cx, cy - 26)
    g.textAlign = 'left'
  }

  private drawCard(g: CanvasRenderingContext2D): void {
    const c = this.card!
    const a = Math.min(1, c.for)
    g.fillStyle = `rgba(5,7,12,${a})`
    g.fillRect(0, 0, W, H)
    g.globalAlpha = a
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = '#c9a86a'
    g.font = font(13.5, 600, true)
    g.fillText(`ACT ${c.chapter >= 5 ? 'II' : 'I'} · CHAPTER ${c.chapter}`, 240, 112.5)
    g.fillStyle = '#f4efe4'
    g.font = font(33, 700, true)
    g.fillText(c.title, 240, 142.5)
    g.textAlign = 'left'
    g.globalAlpha = 1
  }

  /** Doors, gates and the tiles in front of them: wanderers keep off them, so nobody stands in the way out. */
  private nearDoor(x: number, y: number): boolean {
    const spots = [...this.map.warps, ...(this.map.triggers ?? [])]
    return spots.some((s) => Math.abs(s.x - x) + Math.abs(s.y - y) <= 1)
  }

  /** A script, a ride or the chapter card is under way: not a moment to save (it would skip the rest of it). */
  get busy(): boolean {
    return !!(this.run || this.ride || this.fight || this.card || this.title)
  }

  /** Whether a tile is walkable (for the dev panel's teleport). */
  walkable(x: number, y: number): boolean {
    return !!tileAt(this.map, x, y)?.walk
  }
}
