// The story's own fighters: the pets it gives Loin, the moves it teaches him, and how a story fight is set up and
// played, round by round, on the battle engine (src/core/battles). Pure.
//
// Loin's moves are the story's (r065, "Loin's moves by act"), each played as an engine move of its type until the
// engine has moves of his own: a story name and ask over an engine move's numbers. Pets fight beasts off the bike on
// banked charges (Clean 1.00); Loin fights men live, and Clean comes from how the ask was ridden.

import { activePet, canUse, moveById, newBout, playRound, PUSH_ON, type Action, type Bout, type BoutEvent, type BoutPet, type PetDef, type SideId } from '../battles'
import { petKind } from '../battles/pets'
import { beastPet, beastStrikes, loinPet, manPet, teamFor } from './boss'
import { fightById, type Fight } from './fights'

/* ---------- the pets the story gives ---------- */

/** By story id. Flags: `pip` once Hester lends her, `mouse` once the field mouse moves into the crate; `dead:<id>` ends one. */
export const STORY_PETS: Readonly<Record<string, PetDef>> = {
  pip: { id: 'pip', name: 'Pip', type: 'spin', base: petKind('pet.pigeon')?.base ?? { legs: 85, punch: 85, guard: 80, snap: 110 }, unlockMin: 500, level: 7, moves: ['whirl', 'cyclone', 'spin-up', 'smooth-operator'] },
  mouse: { id: 'mouse', name: 'The field mouse', type: 'spin', base: { legs: 75, punch: 80, guard: 75, snap: 120 }, unlockMin: 500, level: 6, moves: ['whirl', 'spin-up', 'smooth-operator'] },
  // Brannock's razorback, who chose to come (Chapter 5)
  gristle: { id: 'gristle', name: 'Gristle', type: 'climb', base: { legs: 110, punch: 105, guard: 115, snap: 70 }, unlockMin: 2000, level: 13, moves: ['root', 'grind-down', 'dig-in', 'switchback'] },
  // the lamp moth in Gloamwood, who came for Pip's sake (Chapter 7): light, quick, and nothing hits it twice
  moth: { id: 'moth', name: 'The lamp moth', type: 'spin', base: { legs: 80, punch: 95, guard: 75, snap: 125 }, unlockMin: 1500, level: 12, moves: ['cyclone', 'whirl', 'spin-up', 'smooth-operator'] },
  // Fenn Dacre's whippet, given into Loin's keeping on the Pan (Chapter 8): all speed, and no use in a cell
  squall: { id: 'squall', name: 'Squall', type: 'sprint', base: { legs: 80, punch: 115, guard: 70, snap: 120 }, unlockMin: 1500, level: 14, moves: ['snap', 'jump', 'double-kick', 'rattle'] },
}

/**
 * Levels a story pet gains from the fights it wins: Pip learns what a badger's for; both learn Brannock's dogs; all
 * three learn the kidlet on the Sawtooth's switchbacks, if they stop for it (a hard one: two levels each, listed twice).
 */
const KIDLET = ['c6-kidlet.won', 'c6-kidlet.won']
/** Gloamwood's owlet, a level each for whoever's with Loin then (the moth too, if it had come by then: round 1). */
const HOOTLET = 'c7-hootlet.won'
/** The Pan's salt crab (Chapter 8): a level each for whoever fights it, Squall too if it's after the final. */
const CRAB = 'c8-crab.won'
/** (Chapter 9) Bridgewater's gull, off the painter's rail: a level each for everyone in the crate by then. */
const GULL = 'c9-gulls.won'
const LEVEL_UPS: Readonly<Record<string, readonly string[]>> = {
  pip: ['c2-badger.won', 'c5-toll-dogs.won', ...KIDLET, HOOTLET, CRAB, GULL], mouse: ['c5-toll-dogs.won', ...KIDLET, HOOTLET, CRAB, GULL], gristle: [...KIDLET, HOOTLET, CRAB, GULL], moth: ['c7.hootlet.moth', 'c8.crab.moth', GULL], squall: ['c8.crab.squall', GULL],
}

/** How many pets fight at once (boss.ts teamFor). */
export const TEAM_SIZE = 3

/**
 * The pets with Loin now, in the order they joined, at the levels their fights have earned. With more than three
 * (the lamp moth, in Chapter 7), the lowest levels sit out in the crate, the latest to join first when levels tie.
 */
export function storyTeam(flags: ReadonlySet<string>): PetDef[] {
  const all = Object.keys(STORY_PETS).filter((id) => inCrate(flags, id)).map((id) => {
    const p = STORY_PETS[id] as PetDef
    const ups = (LEVEL_UPS[id] ?? []).filter((f) => flags.has(f)).length
    return ups ? { ...p, level: p.level + ups } : p
  })
  if (all.length <= TEAM_SIZE) return all
  const keep = new Set([...all].map((p, i) => ({ p, i })).sort((a, b) => b.p.level - a.p.level || a.i - b.i).slice(0, TEAM_SIZE).map((x) => x.p.id))
  return all.filter((p) => keep.has(p.id))
}

/**
 * Whether a pet is Loin's to fight with: his, and alive; (Chapter 8 round 2) Squall only once she's been given over
 * at the raid, not from the final's win while she's still sat at Fenn's wheel.
 */
function inCrate(flags: ReadonlySet<string>, id: string): boolean {
  if (!flags.has(id) || flags.has(`dead:${id}`)) return false
  return id !== 'squall' || flags.has('c8.squall.given') || flags.has('c8.done')
}

/** The pets in the crate who aren't fighting: the ones storyTeam leaves out. */
export function benched(flags: ReadonlySet<string>): string[] {
  const team = new Set(storyTeam(flags).map((p) => p.id))
  return Object.keys(STORY_PETS).filter((id) => inCrate(flags, id) && !team.has(id))
}

/* ---------- Loin's moves ---------- */

export interface LoinMove {
  readonly id: string
  readonly name: string
  /** The engine move it plays as. */
  readonly moveId: string
  /** The ask, as the story writes it. */
  readonly ask: string
  /** Its band as shares of FTP; `hi` null for all out. */
  readonly lo: number
  readonly hi: number | null
  /** Seconds of riding it takes. */
  readonly seconds: number
  /** The flag that teaches it. Missing: always known. */
  readonly from?: string
}

/**
 * (Chapter 8 round 10) The Loin move a told engine move stands for. Two of his moves can play as one engine move
 * (Freewheel Click and Lane Drop are both `draft`), so the one picked is asked first, then the first by that id.
 */
export function loinMoveFor(moves: readonly LoinMove[], moveId: string, picked?: LoinMove | null): LoinMove | undefined {
  if (picked && picked.moveId === moveId) return picked
  return moves.find((m) => m.moveId === moveId)
}

export const LOIN_MOVES: readonly LoinMove[] = [
  { id: 'keep-going', name: 'Keep going', moveId: PUSH_ON, ask: '30 s at 80 %', lo: 0.75, hi: 0.9, seconds: 30 },
  { id: 'market-haul', name: 'Market Haul', moveId: 'steady-drip', ask: '5:00 at 80 %', lo: 0.76, hi: 0.84, seconds: 300, from: 'c1.haul' },
  { id: 'bean-carry', name: 'Bean Carry', moveId: 'whirl', ask: '6 \u00d7 20 s at 110 %', lo: 1.05, hi: 1.15, seconds: 120, from: 'c1.haul' },
  { id: 'last-one-in', name: 'Last One In', moveId: 'snap', ask: '15 s all out', lo: 1.5, hi: null, seconds: 15, from: 'c1.told' },
  { id: 'lane-drop', name: 'Lane Drop', moveId: 'draft', ask: '1:00 at 70 %, 110 rpm', lo: 0.65, hi: 0.75, seconds: 60, from: 'c2.lane' },
  { id: 'be-heavier', name: 'Be Heavier', moveId: 'dig-in', ask: '2:00 at 100 %', lo: 0.95, hi: 1.05, seconds: 120, from: 'c2.lane' },
  { id: 'hedge-line', name: 'Hedge Line', moveId: 'smooth-operator', ask: '1:30 at 85 %', lo: 0.8, hi: 0.9, seconds: 90, from: 'c2.lane' },
  { id: 'hesters-race', name: 'Hester\u2019s Race', moveId: 'double-kick', ask: '6 \u00d7 15 s all out', lo: 1.5, hi: null, seconds: 180, from: 'c2-hester.done' },
  { id: 'breathe-out', name: 'Breathe Out', moveId: 'second-wind', ask: '4:00 at 85 %', lo: 0.8, hi: 0.9, seconds: 240, from: 'c3.letter' },
  { id: 'low-gear-guard', name: 'Low Gear Guard', moveId: 'tempo-wall', ask: '3:00 at 55 %', lo: 0.5, hi: 0.6, seconds: 180, from: 'c3.coyle.steady' },
  { id: 'fair-day', name: 'Fair Day', moveId: 'long-pull', ask: '8:00 at 90 %', lo: 0.87, hi: 0.93, seconds: 480, from: 'c3-fair.done' },
  { id: 'barn-door', name: 'Barn Door', moveId: 'jump', ask: '20 s all out. Fury', lo: 1.5, hi: null, seconds: 20, from: 'c4.road' },
  // Brannock's own, taken off him in the ditch
  { id: 'the-ditch', name: 'The Ditch', moveId: 'breakaway', ask: '30 s at 140 %. Fury', lo: 1.35, hi: null, seconds: 30, from: 'c5-brannock.won' },
  { id: 'toll-chain', name: 'Toll Chain', moveId: 'grind-down', ask: '3 \u00d7 1:00 at 115 %', lo: 1.1, hi: 1.2, seconds: 180, from: 'c5-brannock.won' },
  // Agathe's: her supper, her mountain, her bends
  { id: 'supper-first', name: 'Supper First', moveId: 'spin-up', ask: '3:00 at 65 %', lo: 0.6, hi: 0.7, seconds: 180, from: 'c6.supper' },
  { id: 'sawtooth-grind', name: 'Sawtooth Grind', moveId: 'threshold-blast', ask: '3:00 at 95 %, under 75 rpm', lo: 0.92, hi: 0.98, seconds: 180, from: 'c6.choice' },
  { id: 'hairpin', name: 'Hairpin', moveId: 'breakthrough', ask: '40 s at 120 %', lo: 1.15, hi: 1.25, seconds: 40, from: 'c6.choice' },
  // Gloamwood's: the night rider's, taken off him in the clearing; Sable's two, from the far gate
  // (round 1) a sprinter's move, as the night rider is: Breakaway, all out and first (it was a spinner's Cyclone)
  { id: 'ambush', name: 'Ambush', moveId: 'breakaway', ask: '15 s at 160 %', lo: 1.55, hi: null, seconds: 15, from: 'c7-ambush.won' },
  // (and Sable's two are a diesel's, as she is: sitting in for as long as it takes, and the tick of a freewheel)
  { id: 'the-long-dark', name: 'The Long Dark', moveId: 'tempo-wall', ask: '10:00 at 75 %', lo: 0.72, hi: 0.78, seconds: 600, from: 'c7.choice' },
  { id: 'freewheel-click', name: 'Freewheel Click', moveId: 'draft', ask: '30 s at 70 %', lo: 0.65, hi: 0.75, seconds: 30, from: 'c7.choice' },
  // the road company's (Chapter 8): the line, Isolde's pull, Wren's bet, and the Pan's two. Engine moves no earlier
  // move of Loin's plays as, so each keeps its own name in a fight (the dex's, under the story's names)
  { id: 'pace-line', name: 'Pace Line', moveId: 'dx.draft-line', ask: '2:00 at 60 %, sat in', lo: 0.55, hi: 0.65, seconds: 120, from: 'c8.form' },
  { id: 'warden-pull', name: 'Warden Pull', moveId: 'dx.crosswind', ask: '10:00 at 95 %', lo: 0.92, hi: 0.98, seconds: 600, from: 'c8.drills' },
  { id: 'standing-start', name: 'Standing Start', moveId: 'dx.starting-block', ask: '12 s all out, from a standstill', lo: 1.5, hi: null, seconds: 12, from: 'c8-wren.won' },
  { id: 'drag-race', name: 'Drag Race', moveId: 'dx.launch-code', ask: '25 s at 150 %', lo: 1.45, hi: null, seconds: 25, from: 'c8.choice' },
  { id: 'into-the-wind', name: 'Into the Wind', moveId: 'dx.headwind', ask: '3:00 at 95 %, into it', lo: 0.92, hi: 0.98, seconds: 180, from: 'c8.choice' },
  // (Chapter 9) Bridgewater: the Baron's two, from beating him on his bridges, and the one Wren's cart taught him
  { id: 'bridge-kick', name: 'Bridge Kick', moveId: 'dx.kick-for-the-line', ask: '3:00 at 108 %, the last 30 s at 125 %', lo: 1.05, hi: 1.12, seconds: 180, from: 'c9-vey.won' },
  { id: 'eleven-bridges', name: 'Eleven Bridges', moveId: 'dx.triple-crown', ask: '11 \u00d7 40 s at 115 %', lo: 1.1, hi: 1.2, seconds: 440, from: 'c9-vey.won' },
  { id: 'pull-her-out', name: 'Pull Her Out', moveId: 'dx.torque-setting', ask: '2:00 at 60 %', lo: 0.55, hi: 0.65, seconds: 120, from: 'c9.wren.stopped' },
]

/** The far rows picked fast: Bean Carry's band is wider either side, so it rides clean more often. */
export const SHARPER_BEANS = 'c1.beans.fast'

/** The moves Loin knows now, Bean Carry sharpened when the far rows were picked fast. */
export const loinMoves = (flags: ReadonlySet<string>): LoinMove[] =>
  LOIN_MOVES.filter((m) => !m.from || flags.has(m.from)).map((m) =>
    m.id === 'bean-carry' && flags.has(SHARPER_BEANS) ? { ...m, lo: 1.0, hi: 1.2 } : m)

/** How cleanly an ask was ridden at a share of FTP: in the band is 1.00, never more; off it falls to 0.5. */
export function cleanAt(move: Pick<LoinMove, 'lo' | 'hi'>, share: number): number {
  if (share < move.lo) return Math.max(0.5, Math.round((1 - (move.lo - share) * 2.5) * 100) / 100)
  if (move.hi !== null && share > move.hi) return Math.max(0.5, Math.round((1 - (share - move.hi)) * 100) / 100)
  return 1
}

/* ---------- the people Loin fights ---------- */

/** The moves and type of each man, by the name in the fight list. */
const MEN: Readonly<Record<string, { moves: readonly string[]; type: BoutPet['type']; who: string; saved?: number }>> = {
  Hester: { moves: ['snap', 'jump', 'rattle', PUSH_ON], type: 'sprint', who: 'hester' },
  Barnaby: { moves: ['steady-drip', 'long-pull', 'tempo-wall', PUSH_ON], type: 'diesel', who: 'barnaby' },
  'Family toll-rider': { moves: ['snap', 'jump', PUSH_ON], type: 'sprint', who: 'tollrider' },
  // the bully: hard at once (Root, Grind down), then he fades and sits on your wheel
  Brannock: { moves: ['grind-down', 'root', 'dig-in', PUSH_ON], type: 'climb', who: 'brannock' },
  // big and slow, but a Long pull that hurts: ridden at nothing, Keep going loses to him
  'Door guard': { moves: ['steady-drip', 'long-pull', 'tempo-wall', PUSH_ON], type: 'diesel', who: 'doorguard' },
  // she climbs like a diesel and comes down like a sprinter: every hairpin a Root, then a long grind back to the wheel
  'Mother Agathe': { moves: ['root', 'grind-down', 'long-pull', PUSH_ON], type: 'climb', who: 'agathe' },
  // no light, out of the dark and hard at once: a sprinter, all of it in the first few seconds
  'The night rider': { moves: ['snap', 'jump', PUSH_ON], type: 'sprint', who: 'nightrider' },
  // easy beside you as long as it takes, then round you at the tick of a freewheel
  Sable: { moves: ['steady-drip', 'long-pull', 'tempo-wall', PUSH_ON], type: 'diesel', who: 'sable' },
  // the heath's hold-up: Family road riders, sprinters, as the toll-riders are, and three of them
  'Family rider': { moves: ['snap', 'jump', 'rattle', PUSH_ON], type: 'sprint', who: 'tollrider' },
  // a courier's sprint, all of it at once off the line, and nothing she'll let you have back
  // (Chapter 8 round 3) her own shape, not the hold-up's again: she comes to the line with all her Grit saved, so her
  // big hit is a Breakaway before Loin's moved (a standing start: the move she teaches), and she's lighter after it.
  // (round 4) As foeAction plays it, she sits on his wheel round one (Push on) and goes in round two: the hint says so.
  // Take that one on a guard, then go round her
  Wren: { moves: ['breakaway', 'snap', PUSH_ON], type: 'sprint', who: 'wren', saved: 8 },
  // nine years unbeaten on the Pan: the best sprinter in the valley, and in heat two his brother's fans at his back
  'Fenn Dacre': { moves: ['snap', 'jump', 'breakaway', 'rattle', PUSH_ON], type: 'sprint', who: 'fenn' },
  // (Chapter 9) forty years on his own bridges: a diesel who never stops, a Long pull on every long bridge, and he still
  // goes on a short one
  'Baron Lucan Vey': { moves: ['long-pull', 'steady-drip', 'breakaway', PUSH_ON], type: 'diesel', who: 'vey' },
}

/** The cast id that draws a man. */
export const manArt = (name: string): string => MEN[name]?.who ?? 'rider'

/* ---------- a story fight ---------- */

/** (Chapter 8 round 1) The name the second blow of a diesel move ridden into the fans is told by. */
export const INTO_THE_WIND = 'Into the wind'

/** A fight that can't be won ends after this many rounds; how far Loin got is kept. */
export const UNWINNABLE_ROUNDS = 6
/** Damage that counts as getting close to a man who can't be dropped. */
export const CLOSE_AT = 300

export interface StoryFight {
  readonly fight: Fight
  /** 1: the pets against the beasts; 2: Loin against the man. */
  readonly phase: 1 | 2
  readonly bout: Bout
  /** Loin's moves by engine id, for the story's names. */
  readonly moves: readonly LoinMove[]
  /** Damage Loin has done in a man phase. */
  readonly dealt: number
  /** Beasts joining the man phase. */
  readonly joined: readonly BoutPet[]
  /**
   * (Chapter 8 round 1) How Loin rode the fans' heats on the Pan (`fansOn`): rounds he kept going into the wind with a
   * diesel move, and rounds he sprinted or spun into it. Missing: none yet. (Round 2) a spin counted on its own, so
   * Fenn's words say which: `spun` missing on an older fight is none.
   */
  readonly fans?: { readonly kept: number; readonly sprinted: number; readonly spun?: number }
}

export type SetupProblem = 'no-fight' | 'no-team'

/**
 * A story fight ready to play. Phase 1 of a beast or boss fight is the team against the beasts; phase 2 (a man
 * fight's only phase) is Loin against the man, with every beast the flags don't mark down (`<id>.down.<i>`) at the
 * man's side.
 */
export function setUpFight(id: string, phase: 1 | 2, flags: ReadonlySet<string>, chapter: number): StoryFight | SetupProblem {
  const fight = fightById(id)
  if (!fight) return 'no-fight'
  if (phase === 1) {
    const team = teamFor(chapter, storyTeam(flags))
    if (!team.length) return 'no-team'
    const beasts = (fight.beasts ?? []).map((b, i) => beastPet(b, i))
    if (!beasts.length) return 'no-fight'
    return { fight, phase, bout: newBout(team, beasts), moves: [], dealt: 0, joined: [] }
  }
  if (!fight.man) return 'no-fight'
  const known = loinMoves(flags)
  const man = MEN[fight.man.name]
  const joined = (fight.beasts ?? []).map((b, i) => (flags.has(`${id}.down.${i}`) ? null : beastPet(b, i))).filter((p): p is BoutPet => !!p)
  const fresh = newBout([loinPet(known.map((m) => m.moveId))], [manPet(fight.man, man?.moves ?? [PUSH_ON], man?.type ?? 'diesel')])
  // (Chapter 8 round 3) a man who comes to the line with his Grit saved up
  const bout = man?.saved ? { ...fresh, b: { ...fresh.b, grit: man.saved } } : fresh
  return { fight, phase, bout, moves: known, dealt: 0, joined }
}

/** Whether the man in a fight can be dropped at all. */
export const canBeWon = (f: StoryFight): boolean => f.phase === 1 || f.fight.man?.legs !== null

/**
 * The other side's move: its strongest strike it can pay for, a guard every third round when it's below half its
 * Legs, Push on when it can pay for nothing else. The same every time, so a fight can be learned.
 */
export function foeAction(bout: Bout, side: SideId = 'b'): Action | null {
  const s = bout[side]
  const pet = activePet(s)
  const usable = pet.moves.filter((id) => canUse(s, id)).map((id) => moveById(id)).filter((m) => !!m)
  const low = pet.legs < pet.stats.legs / 2
  if (low && bout.round % 3 === 0) {
    const guard = usable.find((m) => m.kind === 'guard')
    if (guard) return { moveId: guard.id, clean: 1 }
  }
  const strikes = usable.filter((m) => m.power > 0).sort((a, b) => b.power - a.power)
  // save up for the big one every other round, so the hits come in waves
  const best = bout.round % 2 === 0 ? strikes[0] : strikes[strikes.length - 1]
  if (best) return { moveId: best.id, clean: 1 }
  return pet.moves.includes(PUSH_ON) ? { moveId: PUSH_ON, clean: 1 } : null
}

/** (Chapter 8 round 1) The fight with Ivo's fans on the strip: Fenn's final on the Pan. */
export const FANS_FIGHT = 'c8-twins'

/**
 * (Chapter 8 round 1) Whether the round about to be played is a heat into Ivo's fans: the second round of every three
 * (2, 5, 8...) in Fenn's final. Into that headwind a sprint or a spin only half lands (half, both sides,
 * so Fenn sits up too), and a diesel move ridden into it counts twice: keep going into it.
 */
export const fansOn = (f: Pick<StoryFight, 'fight' | 'phase' | 'bout'>): boolean =>
  f.fight.id === FANS_FIGHT && f.phase === 2 && f.bout.round % 3 === 2

/** What a sprint or a spin is worth into the fans. */
export const INTO_FANS = 0.5

export interface RoundOut {
  readonly fight: StoryFight
  readonly log: readonly BoutEvent[]
  /** Set when the fight is over. */
  readonly over: null | 'won' | 'lost' | 'ended'
}

/**
 * One round: the rider's action (null rests), the foe's, and in a man phase the beasts that joined, every third
 * round, less what the rider deflected. A man who can't be dropped stops the fight after UNWINNABLE_ROUNDS.
 */
export function playStoryRound(f: StoryFight, mine: Action | null, deflected = 0): RoundOut {
  const beasts = f.phase === 2 ? beastStrikes(f.bout.round, f.joined, 'b', f.joined.map(() => deflected)) : []
  let foe = foeAction(f.bout)
  let fans = f.fans
  const extra = [...beasts]
  if (fansOn(f)) {
    // heat two, into the fans: a sprint or a spin is worth half, his and Loin's; a diesel strike Loin rides into it
    // lands again, as the wind he's keeping going into takes Fenn's legs as well
    const wind = (a: Action | null): Action | null => {
      const m = a ? moveById(a.moveId) : undefined
      return a && m && m.power > 0 && (m.type === 'sprint' || m.type === 'spin') ? { ...a, clean: Math.max(0.5, a.clean * INTO_FANS) } : a
    }
    foe = wind(foe)
    const m = mine ? moveById(mine.moveId) : undefined
    const usable = !!mine && !!m && canUse(f.bout.a, mine.moveId)
    if (usable && m && mine && m.power > 0 && m.type === 'diesel') {
      // (the wind's own blow, so neither type's match-up: it lands as a climb does on a sprinter, even)
      extra.unshift({ side: 'a', name: INTO_THE_WIND, type: 'climb', power: Math.round(m.power * Math.min(1, Math.max(0.5, mine.clean))), punch: activePet(f.bout.a).stats.punch, deflected: 0 })
      fans = { kept: (fans?.kept ?? 0) + 1, sprinted: fans?.sprinted ?? 0, spun: fans?.spun ?? 0 }
    } else if (usable && m && m.power > 0 && m.type === 'sprint') fans = { kept: fans?.kept ?? 0, sprinted: (fans?.sprinted ?? 0) + 1, spun: fans?.spun ?? 0 }
    else if (usable && m && m.power > 0 && m.type === 'spin') fans = { kept: fans?.kept ?? 0, sprinted: fans?.sprinted ?? 0, spun: (fans?.spun ?? 0) + 1 }
    mine = wind(mine)
  }
  const { bout, log } = playRound(f.bout, mine, foe, { extra })
  const dealt = f.dealt + log.reduce((a, e) => a + ((e.k === 'hit' && e.side === 'a') || (e.k === 'reflect' && e.side === 'a') || (e.k === 'extra' && e.side === 'a') ? e.damage : 0), 0)
  const next = { ...f, bout, dealt, ...(fans ? { fans } : {}) }
  // (Chapter 6 round 2) both sides out in the same round: the last of theirs went down, so it's the rider's, whoever
  // struck first (the engine's own rule would hand it to the side that swung first, and tell it as a loss)
  if (bout.winner && bout.b.pets.every((p) => p.legs <= 0)) return { fight: { ...next, bout: { ...bout, winner: 'a' } }, log: log.map((e) => (e.k === 'win' ? { ...e, side: 'a' as const } : e)), over: 'won' }
  if (bout.winner) return { fight: next, log, over: bout.winner === 'a' ? 'won' : 'lost' }
  if (!canBeWon(f) && bout.round > UNWINNABLE_ROUNDS) return { fight: next, log, over: 'ended' }
  return { fight: next, log, over: null }
}

/**
 * The flags a finished fight leaves: `<id>.won` or `<id>.lost` (phase 1: `<id>.p1.won` / `.p1.lost`, and
 * `<id>.down.<i>` for each beast down; a ride lost after taking half his Legs, `<id>.close` too); for a man who can't be dropped, `<id>.done` and `<id>.close` when Loin got
 * within CLOSE_AT of him, `<id>.dropped` when he didn't last.
 */
export function fightFlags(f: StoryFight, over: 'won' | 'lost' | 'ended'): { set: string[]; unset: string[] } {
  const id = f.fight.id
  if (f.phase === 1 && (f.fight.kind === 'boss')) {
    const down = f.bout.b.pets.map((p, i) => (p.legs <= 0 ? `${id}.down.${i}` : null)).filter((x): x is string => !!x)
    // (Chapter 6 round 2) a retry's beasts are as this one left them: one down last time but standing now isn't down
    const up = f.bout.b.pets.map((p, i) => (p.legs > 0 ? `${id}.down.${i}` : null)).filter((x): x is string => !!x)
    return over === 'won' ? { set: [`${id}.p1.won`, ...down], unset: [`${id}.p1.lost`, ...up] } : { set: [`${id}.p1.lost`, ...down], unset: up }
  }
  if (!canBeWon(f)) {
    const set = [`${id}.done`]
    if (over === 'lost') set.push(`${id}.dropped`)
    else if (f.dealt >= CLOSE_AT) set.push(`${id}.close`)
    return { set, unset: over === 'lost' ? [`${id}.close`] : [`${id}.dropped`] }
  }
  // (Chapter 8 round 1) how the fans' heats were ridden, for Fenn's words after: kept going into them, or sprinted
  const fansSet = f.fans ? [...(f.fans.kept ? [`${id}.fans.kept`] : []), ...(f.fans.sprinted ? [`${id}.fans.sprinted`] : []), ...(f.fans.spun ? [`${id}.fans.spun`] : [])] : []
  const fansUnset = f.fight.id === FANS_FIGHT && f.phase === 2 ? [`${id}.fans.kept`, `${id}.fans.sprinted`, `${id}.fans.spun`].filter((x) => !fansSet.includes(x)) : []
  const out = fightFlagsOf(f, over)
  return { set: [...out.set, ...fansSet], unset: [...out.unset, ...fansUnset] }
}

function fightFlagsOf(f: StoryFight, over: 'won' | 'lost' | 'ended'): { set: string[]; unset: string[] } {
  const id = f.fight.id
  // (a win clears a close loss before it: nothing later reads a won ride as close)
  if (over === 'won') return { set: [`${id}.won`, `${id}.done`], unset: [`${id}.lost`, ...(f.phase === 2 && f.fight.man ? [`${id}.close`, `${id}.timid`] : [])] }
  // (lost on the bike after taking half his Legs or more: close, so the line after can say so, or not)
  const legs = f.phase === 2 ? f.fight.man?.legs : null
  const close = !!legs && f.dealt >= legs * CLOSE_SHARE
  if (close) return { set: [`${id}.lost`, `${id}.done`, `${id}.close`], unset: [`${id}.timid`] }
  // (Chapter 7 round 4) lost having hardly had a go at him (under a quarter of his Legs): timid, so the line after
  // doesn't call it reckless
  const timid = !!legs && f.dealt < legs * TIMID_SHARE
  return timid ? { set: [`${id}.lost`, `${id}.done`, `${id}.timid`], unset: [`${id}.close`] } : { set: [`${id}.lost`, `${id}.done`], unset: [`${id}.close`, ...(legs ? [`${id}.timid`] : [])] }
}

/** The share of a man's Legs taken in a lost ride that counts as close. */
export const CLOSE_SHARE = 0.5
/** (Chapter 7 round 4) Under this share of a man's Legs taken in a lost ride, Loin never really had a go: timid. */
export const TIMID_SHARE = 0.25

/**
 * (Chapter 8 round 8) Whether Loin went round every round and blew up each time: every ask he rode but a guard a spin strike
 * (`spins` of `strikes`), and every one of them over its band. Guards (Hedge Line) are left out, so a guard first still
 * counts; a single sprint among the strikes doesn't.
 */
export const wentRoundOver = (o: { spins: number; strikes: number; spinsOver: number }): boolean =>
  o.spins > 0 && o.spins === o.strikes && o.spinsOver === o.spins

/** Every story pet in a fight's flags, for the join line: `joins` on a won fight. */
export function joinsOn(f: StoryFight, over: 'won' | 'lost' | 'ended'): readonly string[] {
  return over === 'won' && f.phase === (f.fight.kind === 'boss' ? 2 : f.fight.kind === 'man' ? 2 : 1) ? (f.fight.joins ?? []) : []
}

/**
 * (Chapter 8 round 5) The foe's hits in a round's log that landed on a guard of the rider's: halved or blocked, or struck
 * into a raised one (Hedge Line, `guardUp`), so a loss line can say his guard was up.
 */
export const guardedHits = (log: readonly BoutEvent[], foe: SideId = 'b'): number =>
  log.filter((e) => e.k === 'hit' && e.side === foe && e.damage > 0 && (e.blocked || e.guarded === true)).length

/**
 * The hits in a round's telling (the log in the order it's told) that went through a guard: a move that ignores guards
 * (Long pull) against a side that guarded that round, so the telling can say why nothing came back. By index.
 */
export function throughGuard(log: readonly BoutEvent[]): ReadonlySet<number> {
  const guarded = new Set<SideId>()
  const out = new Set<number>()
  let last: { side: SideId; move: string } | null = null
  log.forEach((e, i) => {
    if (e.k === 'move') {
      last = { side: e.side, move: e.move }
      if (moveById(e.move)?.effects.some((x) => x === 'halfDamage' || x === 'blockHalf' || x === 'reflectQuarter')) guarded.add(e.side)
    } else if (e.k === 'hit' && !e.blocked && last && last.side === e.side && guarded.has(e.side === 'a' ? 'b' : 'a') && moveById(last.move)?.effects.includes('ignoresGuard')) out.add(i)
  })
  return out
}

/**
 * The round as it's told: a guard move blocks the whole round, so it's told first, the reason before its effect (never
 * "Half of it blocked" ahead of "Dig in"). Only the guard's own lines move with it (its effects and heals): a pet
 * coming in, or the win, stays where the engine put it, after the hit that spent the pet before it (Chapter 6 round 3:
 * a knockout off a Tempo wall was told after the next pet came in).
 */
export function guardFirst(log: readonly BoutEvent[]): readonly BoutEvent[] {
  const i = log.findIndex((e) => e.k === 'move' && moveById(e.move)?.kind === 'guard')
  if (i <= 0) return log
  let j = i + 1
  while (j < log.length && (log[j]!.k === 'effect' || log[j]!.k === 'heal')) j++
  return [...log.slice(i, j), ...log.slice(0, i), ...log.slice(j)]
}
