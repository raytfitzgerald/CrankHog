// Catching (step 4, Ray's design of 16 December 2026). Minutes on the ladder
// only make a pet possible; a possible pet turns up out of the hedge on a
// real ride, somewhere past 10 km, and follows the rider home. Nothing is
// fought on the bike. From the ride's end there are 24 hours to beat it, off
// the bike and turn by turn against the computer, as often as it takes; win,
// and a Hog ball from the Trough keeps it. The same pet can be caught again:
// each one gets a name of the rider's and a look of its own.
//
// Everything here is worked out from the ride's id, so every device of the
// rider's comes to the same encounter, the same wild pet and the same fight.

import { activePet, canUse, costOf, newBout, petForBout, type Bout, type BoutEvent, type BoutPet } from './bout'
import { charges, type Bank } from './bank'
import { BATTLE_RULES, readPick as readMatchPick, readTurn, turnProblem, type TeamPick, type Turn } from './match'
import { moveById } from './moves'
import { AREAS, reachable } from './areas'
import { BAITED_WEIGHT, findIn, grassStandsIn, HABITATS, type Habitat } from './habitats'
import { GEL_TURN, gelProblem, mergeBaits, playFight, playRound, readBaits, readGels, type Baits } from './items'
import { FEAT_PETS } from './dex/text-feats'
import { featJoinLevel, HOURS_MILESTONES, hoursJoinLevel, mapJoinLevel } from './power'
import { ROAMERS } from './roamers'
import { lineOf } from './evolve'
import { sightingChance } from './feats'
import { ALL_KINDS, kindWords, petDef, petKind, type PetKind } from './pets'
import { clampLevel, MAX_LEVEL, type Stats } from './stats'
import { effectiveness } from './types'
import { levelForXp, xpForLevel } from './xp'
import { mergeNews, mergeSpans, readNews, readSpans, type RideNews, type Span } from './synced-rides'

/** No pet turns up before this far into a ride (Ray: "past about 10 km"). */
export const ENCOUNTER_FROM_KM = 10
/** Hours from the ride's end to beat it before it wanders off. */
export const ENCOUNTER_HOURS = 24
/** At most this many waiting at once; a ride past that brings none. */
export const MAX_OPEN = 3
/** The chance a ride brings one: higher the more possible pets aren't caught yet. */
export const CHANCE_BASE = 0.25
export const CHANCE_PER_NEW = 0.15
export const CHANCE_MAX = 0.9
/** A kind already in the pen turns up at half the rate of a new one. */
export const OWNED_WEIGHT = 0.5
/** A wild pet shows a level a few over the rider's best (its strength comes from the team it meets). */
export const WILD_LEVEL_OVER = 4
/** It fights alone, so it has this many times the team's average Legs, */
export const WILD_LEGS = 2.5
/** and this share of their Punch, Guard and Snap. */
export const WILD_POWER = 1
/** The starters, one free to every rider, at level 5 (a proposal for Ray). */
export const STARTERS: readonly string[] = ['pet.pigeon', 'pet.dog', 'pet.crab']
export const STARTER_LEVEL = 5
/** Most turns kept for one fight: past it the wild pet has worn the team out. */
export const MAX_FIGHT_ROUNDS = 60

/** What tells two of the same kind apart. Ids are kept: never rename one. */
export const LOOKS = ['plain', 'collar', 'bandana', 'bell', 'bow', 'cap', 'scarf'] as const
export type Look = (typeof LOOKS)[number]

export interface Encounter {
  /** The ride it came on: one per ride at most. */
  readonly rideId: string
  readonly kind: string
  readonly level: number
  /** Where on the ride it came out, for the road to draw it. */
  readonly atKm: number
  readonly endsAt: number
  /** The rider's turns of the fight going on, round by round (the wild pet's come from the rules). */
  readonly turns: readonly Turn[]
  /** The team it's being fought with. */
  readonly team: readonly TeamPick[]
  readonly state: 'open' | 'won' | 'caught' | 'gone'
  /** Found in the long grass of this map, not brought by a ride: its strength is its own level's (grassEncounter). */
  readonly grass?: string
  /** Where on that map it was hiding, when not the long grass. */
  readonly habitat?: Habitat
  /** The rounds of this fight a gel was taken in (items.ts). */
  readonly gels?: readonly number[]
  /** The rounds of this fight a Hog ball was thrown in and missed (throw.ts): the rider's turn went on it. */
  readonly throws?: readonly number[]
  /**
   * A throw under way: its ball key, put here before the ball is spent, so a throw the app was closed in the middle
   * of is finished with that same ball (spending a key twice spends one ball) rather than the ball being lost.
   */
  readonly ballHeld?: string
  /** Its fight's luck seed (luck.ts), from the fight's start: one started before luck plays out without it. */
  readonly luck?: string
  /** How many times it's been knocked out (December 2026: a knocked-out one can't be caught, but can be fought again). */
  readonly knocked?: number
  /**
   * How many fights with it have ended or been left (a loss, a knockout, running and starting again), so a throw in
   * the next one is a throw of its own: its own ball key and its own roll, never one already spent.
   */
  readonly fights?: number
  /**
   * The battle rules its fight was started under (match.ts BATTLE_RULES). A fight half done under other rules can't be
   * replayed as it was fought, so it's ended cleanly when read: no loss, nobody tired, nothing spent, and the find
   * waits to be fought again (Mac test, 25 December 2026).
   */
  readonly rules?: number
}

export interface Caught {
  /** Unique on the rider's account: the ride it came on, or `starter`. */
  readonly uid: string
  readonly kind: string
  readonly name: string
  readonly look: Look
  readonly xp: number
  readonly caughtAt: number
  /** When it last evolved (evolution.ts): two devices' copies keep the later stage. */
  readonly evolvedAt?: number
  /** The level the rider said not now at: it asks to evolve again once past it. */
  readonly notNowAt?: number
  /** Caught and not yet named (the app was closed before the rider was asked): the name is asked at the next open. */
  readonly unnamed?: true
}

/** What's kept in the rider's synced kv `battles.pen`. */
export interface Pen {
  readonly pets: readonly Caught[]
  readonly encounters: readonly Encounter[]
  /** Rides already looked at, newest last, so a ride brings one at most however many devices read it. */
  readonly rides: readonly string[]
  /** Pets worn out by a lost fight, by uid, with when: they sit out until a ride of TIRED_RIDE_MIN. */
  readonly tired?: Readonly<Record<string, number>>
  /** Friend bouts already looked at for a loss, newest last (absent until the first look). */
  readonly bouts?: readonly string[]
  /** What has earned XP already (earn-xp.ts): rides by id and wins as `day|key`, newest last; absent until the first. */
  readonly earned?: { readonly rides: readonly string[]; readonly wins: readonly string[] }
  /** Kinds the rider has met (found, caught, evolved into, fought): the index opens these, and a stage not met is a silhouette. */
  readonly seen?: readonly string[]
  /** When a shake or a feed bag last woke each pet (items.ts), so a merge with an older copy can't tire it again. */
  readonly woke?: Readonly<Record<string, number>>
  /** Scent baits going (items.ts): finds left on each, by the purchase. */
  readonly baits?: Baits
  /** Rides that earned XP, as when each started and its moving seconds (synced-rides.ts), so a copy from elsewhere counts once. */
  readonly spans?: readonly Span[]
  /** What rides synced from elsewhere gave the team, newest last, for the town to say. */
  readonly news?: readonly RideNews[]
}

export const EMPTY_PEN: Pen = { pets: [], encounters: [], rides: [] }
export const PEN_KEPT_RIDES = 120
/** Rides and wins kept as having earned XP. */
export const KEPT_EARNED = 200

// --- randomness from the ride's id ----------------------------------------

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/** A steady stream of numbers in [0, 1) from a string. */
export function streamOf(seed: string): () => number {
  let a = hash(seed)
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// --- who turns up ------------------------------------------------------------

/** Every kind the rider's minutes make possible. */
export const possibleKinds = (minutes: number): PetKind[] => ALL_KINDS.filter((k) => k.unlockMin <= minutes)

/** The chance a ride brings a pet, from how many possible kinds aren't in the pen yet. */
export function encounterChance(possible: readonly PetKind[], owned: ReadonlySet<string>): number {
  if (!possible.length) return 0
  const fresh = possible.filter((k) => !owned.has(k.id)).length
  return Math.min(CHANCE_MAX, CHANCE_BASE + CHANCE_PER_NEW * fresh)
}

export interface RideForCatching {
  readonly id: string
  readonly km: number
  readonly endedAt: number
  /** Simulated or time-warped rides never bring one. */
  readonly real: boolean
  /** Moving minutes, for resting a tired team (left out: the ride rests nobody). */
  readonly movingMin?: number
}

/** The best level on the rider's team, or the starter's level with no team. */
const topLevel = (team: readonly TeamPick[]): number => team.reduce((a, p) => Math.max(a, clampLevel(p.level)), STARTER_LEVEL)

/**
 * What a ride brings, or null. Pure in the ride's id: every device of the
 * rider's comes to the same answer. `minutes` is the rider's minutes trained.
 */
export function encounterFor(
  ride: RideForCatching,
  minutes: number,
  owned: ReadonlySet<string>,
  team: readonly TeamPick[],
  beaten?: readonly string[],
  feats: readonly string[] = [],
  /** How many of each kind are in the pen, when known: each one halves that kind's chance again. */
  copies?: ReadonlyMap<string, number>,
): Encounter | null {
  if (!ride.real || !(ride.km >= ENCOUNTER_FROM_KM)) return null
  // an unlocked feat pet shows itself about once in its rarity's minutes (feats.ts), owned ones at half that for each
  // one in the pen. Every unlocked one gets a fair go: whether any shows comes from them all together, and which one
  // from their chances, never the order they were unlocked in (players' test: the first unlocked turned up on 117 of
  // 145 rides, because it was always asked first).
  const f = streamOf(`feat:${ride.id}`)
  const odds = feats
    .filter((id) => petKind(id))
    .map((id) => ({ id, c: sightingChance(id, ride.movingMin ?? 0) * OWNED_WEIGHT ** (copies?.get(id) ?? (owned.has(id) ? 1 : 0)) }))
    .filter((o) => o.c > 0)
  const any = 1 - odds.reduce((a, o) => a * (1 - o.c), 1)
  if (odds.length && f() < any) {
    const total = odds.reduce((a, o) => a + o.c, 0)
    let at = f() * total
    for (const o of odds) {
      at -= o.c
      if (at < 0) return metOn(ride, o.id, team, f)
    }
    return metOn(ride, odds[odds.length - 1]!.id, team, f)
  }
  // the ladder's pets are found in the long grass now (grassEncounter); a ride brings only the feat pets
  void minutes
  void beaten
  return null
}

function metOn(ride: RideForCatching, kind: string, team: readonly TeamPick[], r: () => number): Encounter {
  const atKm = Math.round((ENCOUNTER_FROM_KM + r() * (ride.km - ENCOUNTER_FROM_KM)) * 10) / 10
  return {
    rideId: ride.id,
    kind,
    level: Math.min(MAX_LEVEL, topLevel(team) + WILD_LEVEL_OVER),
    atKm,
    endsAt: ride.endedAt + ENCOUNTER_HOURS * 3600_000,
    turns: [],
    team: [],
    state: 'open',
  }
}

/** The chance a step in the long grass turns up a pet, where the rider can find them (Ray: "they can find them"). */
export const GRASS_STEP_CHANCE = 0.08
/** Hours a pet found in the grass waits for its fight, if the rider walks off without running. */
export const GRASS_HOURS = 1

/**
 * A pet found in the long grass of `map` (Ray, 24 December 2026): any pet that lives there, once the road guards on
 * the way have been beaten, at the area's levels (areas.ts). No minutes and no ride needed to find one; the fight
 * still runs on charges banked by riding. Null where the rider can't be yet, or nothing lives. `seed` makes it
 * different each time (the step's time).
 */
export function grassEncounter(
  map: string,
  beaten: readonly string[],
  owned: ReadonlySet<string>,
  now: number,
  seed: number,
  habitat: Habitat = 'grass',
  /** A scent bait is going (items.ts): the rarer ones come out more. */
  baited = false,
): Encounter | null {
  const area = AREAS.find((a) => a.map === map)
  if (!area || !reachable(area, beaten)) return null
  const id = habitat === 'grass' ? `grass:${map}:${seed}` : `${habitat}:${map}:${seed}`
  const lives = habitat === 'grass' ? grassStandsIn(map) : habitat
  const found = findIn(ROAMERS, area, lives, owned, OWNED_WEIGHT, streamOf(id), baited ? BAITED_WEIGHT : undefined)
  if (!found) return null
  return {
    rideId: id,
    kind: found.id,
    level: found.level,
    atKm: 0,
    endsAt: now + GRASS_HOURS * 3600_000,
    turns: [],
    team: [],
    state: 'open',
    grass: map,
    ...(habitat === 'grass' ? {} : { habitat }),
  }
}

/** The pen with a pet just found in the grass: one waits at a time, so it takes the place of any other still there. */
export function penWithFound(pen: Pen, e: Encounter, now: number): Pen {
  const others = pen.encounters.filter((x) => !x.grass || (isOpen(x, now) && !(x.state === 'open' && x.turns.length === 0)))
  return { ...pen, encounters: [...others, e] }
}

/** Waiting to be fought or kept, and not wandered off. */
export const isOpen = (e: Encounter, now: number): boolean => (e.state === 'open' || e.state === 'won') && now < e.endsAt

/**
 * A fight with one met out walking, under way (Ray, 26 December 2026: one met in the world is fought "then and there"):
 * never put off in a menu, and a page left or an app closed mid-fight opens straight back into it. A side quest's find
 * waits to be walked to, so it isn't one.
 */
export const meetsNow = (e: Encounter, now: number): boolean =>
  !!e.grass && !e.rideId.startsWith('quest:') && e.state === 'open' && e.team.length > 0 && isOpen(e, now)

/** The pen with a saved ride looked at: a ride is looked at once, and brings one at most. */
export function penAfterRide(
  pen: Pen,
  ride: RideForCatching,
  minutes: number,
  team: readonly TeamPick[],
  now: number,
  beaten?: readonly string[],
  feats: readonly string[] = [],
): { pen: Pen; met: Encounter | null } {
  if (pen.rides.includes(ride.id)) return { pen, met: null }
  const rides = [...pen.rides, ride.id].slice(-PEN_KEPT_RIDES)
  const waiting = pen.encounters.filter((e) => isOpen(e, now)).length
  const owned = new Set(pen.pets.map((p) => p.kind))
  const copies = new Map<string, number>()
  for (const p of pen.pets) copies.set(p.kind, (copies.get(p.kind) ?? 0) + 1)
  const met = waiting < MAX_OPEN ? encounterFor(ride, minutes, owned, team, beaten, feats, copies) : null
  const rested = ride.real ? restAfterRide(pen, ride.endedAt, ride.movingMin ?? 0) : pen
  return { pen: { ...rested, rides, encounters: met ? [...pen.encounters, met] : pen.encounters }, met }
}

// --- what losing costs --------------------------------------------------------

/**
 * Losing a fight costs something (Ray, 19 December 2026): beyond the charges
 * spent, every pet on the losing team is worn out and sits out every fight
 * until the rider rides for real for this many minutes, or has a recovery
 * shake or a feed bag (items.ts; Ray, 25 December 2026: health bought with
 * Hogbucks, without riding). Never by waiting.
 */
export const TIRED_RIDE_MIN = 20

/** The pen with these pets worn out from now. */
export function tireTeam(pen: Pen, uids: readonly string[], now: number): Pen {
  if (!uids.length) return pen
  return { ...pen, tired: { ...(pen.tired ?? {}), ...Object.fromEntries(uids.map((u) => [u, now])) } }
}

/** A real ride of TIRED_RIDE_MIN or more, ended after they tired, rests them. */
export function restAfterRide(pen: Pen, endedAt: number, movingMin: number): Pen {
  if (!pen.tired || movingMin < TIRED_RIDE_MIN) return pen
  return wakePets(
    pen,
    Object.entries(pen.tired).flatMap(([u, at]) => (at < endedAt ? [u] : [])),
    endedAt,
  )
}

/** These pets awake again (a ride, a shake, a feed bag): out of the tired list, and marked woken so a merge keeps it. */
export function wakePets(pen: Pen, uids: readonly string[], now: number): Pen {
  const up = uids.filter((u) => u in (pen.tired ?? {}))
  if (!up.length) return pen
  const left = Object.entries(pen.tired ?? {}).filter(([u]) => !up.includes(u))
  const { tired: _gone, ...rest } = pen
  const woke = { ...(pen.woke ?? {}), ...Object.fromEntries(up.map((u) => [u, Math.max(now, pen.tired?.[u] ?? 0)])) }
  return { ...rest, ...(left.length ? { tired: Object.fromEntries(left) } : {}), woke }
}

export const isTired = (pen: Pen, uid: string): boolean => uid in (pen.tired ?? {})

export const KEPT_BOUTS = 200

/**
 * A bout with a friend lost by being beaten (not on time: those pets never
 * fought it out) wears out the pets that fought, as any lost fight does: the
 * rider's pets now of the kinds that bout's team had, the team brought first.
 * Each bout counts once; the first look only notes the bouts already over, so
 * an update never tires a team for bouts lost before it.
 */
export function tireForLostBouts(
  pen: Pen,
  rows: readonly {
    readonly id: string
    readonly a: string
    readonly status: string
    readonly winner: 'a' | 'b' | null
    readonly ended: string | null
    readonly aTeam: readonly TeamPick[]
    readonly bTeam: readonly TeamPick[] | null
  }[],
  me: string,
  team: readonly { readonly uid: string; readonly id: string }[],
  now: number,
): Pen {
  const over = rows.filter((r) => r.status === 'over')
  const seen = new Set(pen.bouts ?? [])
  const fresh = over.filter((r) => !seen.has(r.id))
  if (!fresh.length) return pen
  const bouts = [...(pen.bouts ?? []), ...fresh.map((r) => r.id)].slice(-KEPT_BOUTS)
  if (!pen.bouts) return { ...pen, bouts }
  const uids = new Set<string>()
  for (const r of fresh) {
    const side = r.a === me ? 'a' : 'b'
    if ((r.ended !== 'won' && r.ended !== 'resigned') || !r.winner || r.winner === side) continue
    const kinds = (side === 'a' ? r.aTeam : (r.bTeam ?? [])).map((p) => p.id)
    for (const kind of kinds) {
      const pet = team.find((m) => m.id === kind && !uids.has(m.uid)) ?? pen.pets.find((p) => p.kind === kind && !uids.has(p.uid))
      const uid = pet && ('uid' in pet ? pet.uid : undefined)
      if (uid) uids.add(uid)
    }
  }
  return tireTeam({ ...pen, bouts }, [...uids], now)
}

// --- the fight ---------------------------------------------------------------

/**
 * The wild pet ready for the ring. Its kind sets its type, moves and the
 * shape of its stats; how strong it is comes from the team it meets (the
 * team's average stats, times WILD_POWER, and WILD_LEGS times their Legs), so
 * an Elder dragon is a fair fight for a rider whose minutes make one
 * possible, whatever level their team is at.
 */
export function wildPet(e: Encounter, team: readonly BoutPet[]): BoutPet | null {
  const def = petDef(e.kind, e.level)
  if (!def || !team.length) return null
  const p = petForBout(def)
  // one found in the grass is as strong as its own level, with a lone pet's Legs against three
  if (e.grass) return { ...p, legs: Math.round(p.stats.legs * WILD_LEGS), stats: { ...p.stats, legs: Math.round(p.stats.legs * WILD_LEGS) } }
  const mean = (s: Stats) => (s.punch + s.guard + s.snap) / 3
  const shape = mean(def.base)
  const target = team.reduce((a, t) => a + mean(t.stats), 0) / team.length
  const scale = (n: number) => Math.max(1, Math.round((n / shape) * target * WILD_POWER))
  const legs = Math.round((team.reduce((a, t) => a + t.stats.legs, 0) / team.length) * WILD_LEGS)
  return { ...p, legs, stats: { legs, punch: scale(def.base.punch), guard: scale(def.base.guard), snap: scale(def.base.snap) } }
}

/** The fight before the rider's first turn. Null for a pet or team this build doesn't know. */
export function startWildFight(e: Encounter, team: readonly TeamPick[]): Bout | null {
  if (team.length !== 3) return null
  const mine: BoutPet[] = []
  for (const t of team) {
    const def = petDef(t.id, clampLevel(t.level), t.moves)
    if (!def) return null
    mine.push(petForBout(def))
  }
  const wild = wildPet(e, mine)
  return wild ? newBout(mine, [wild]) : null
}

/**
 * The wild pet's turn: the hardest hit it can afford against what's in the
 * ring, or a rest to get Grit back for one when only Push on is left and its
 * Grit is low. Nothing random, so a fight replays the same everywhere.
 */
export function wildTurn(bout: Bout): Turn {
  const me = bout.b
  const foe = activePet(bout.a)
  let best: { id: string; score: number } | null = null
  for (const id of activePet(me).moves) {
    const move = moveById(id)
    if (!move || !canUse(me, id) || move.power <= 0) continue
    const score =
      move.power * (move.effects.includes('twoHits') ? 2 : 1) * effectiveness(move.type, foe.type) * (move.effects.includes('ignoresGuard') ? 1.2 : 1)
    if (!best || score > best.score) best = { id, score }
  }
  if (best && !moveById(best.id)?.free) return { kind: 'move', moveId: best.id }
  // Only Push on left: rest for Grit when a real hit is a round or two away.
  const real = activePet(me)
    .moves.map((id) => moveById(id))
    .filter((m) => !!m && m.power > 0 && !m.free)
  const cheapest = Math.min(...real.map((m) => costOf(me, m!)))
  if (Number.isFinite(cheapest) && me.grit < cheapest && bout.round % 3 !== 0) return { kind: 'rest' }
  return best ? { kind: 'move', moveId: best.id } : { kind: 'rest' }
}

/** The fight as it stands from the rider's turns: each round's log, and the bout now. */
export function replayWild(e: Encounter): { bout: Bout; logs: BoutEvent[][] } | null {
  const bout = startWildFight(e, e.team)
  return bout ? playFight(bout, e.turns, e.gels, wildTurn, e.luck) : null
}

/** Why the rider can't take this turn in the fight now, or null. */
export function wildTurnProblem(e: Encounter, bout: Bout, turn: Turn, bank: Bank, now: number): string | null {
  if (!isOpen(e, now)) return 'It has wandered off.'
  if (e.state === 'won') return 'Already beaten: keep it with a Hog ball.'
  if (bout.round > MAX_FIGHT_ROUNDS) return 'Your team is worn out. Try again.'
  return turnProblem(bout, 'a', turn, bank)
}

/** Start (or start again) the fight with a team: an earlier fight's turns are dropped. */
export function fightWith(e: Encounter, team: readonly TeamPick[], luck?: string): Encounter {
  const { gels: _g, luck: _l, ...rest } = e
  return {
    ...rest,
    team: team.slice(0, 3),
    turns: [],
    rules: BATTLE_RULES,
    ...(e.turns.length ? { fights: (e.fights ?? 0) + 1 } : {}),
    ...(luck ? { luck } : {}),
  }
}

/**
 * The encounter after one of the rider's turns. The turn's move costs a
 * banked charge like a bout's (the caller spends it). A win waits for a Hog
 * ball; knocked out, a loss, or a fight that runs too long, and it is gone (one fight a find).
 */
export function takeWildTurn(
  e: Encounter,
  turn: Turn,
  bank: Bank,
  now: number,
  /** A gel taken this round instead of the turn (items.ts): the caller spends it. */
  gel = false,
): { encounter: Encounter; log: BoutEvent[]; problem: string | null; lost: boolean; knocked: boolean } {
  const replay = replayWild(e)
  if (!replay) return { encounter: e, log: [], problem: 'This Hoggeymon is from a newer version of CrankHog.', lost: false, knocked: false }
  const t = gel ? GEL_TURN : turn
  const problem = wildTurnProblem(e, replay.bout, t, bank, now) ?? (gel ? gelProblem(replay.bout, e.gels) : null)
  if (problem) return { encounter: e, log: [], problem, lost: false, knocked: false }
  if (e.ballHeld) return { encounter: e, log: [], problem: 'Your Hog ball is still in the air.', lost: false, knocked: false }
  const r = playRound(replay.bout, t, gel, wildTurn, e.luck)
  const turns = [...e.turns, t]
  const gels = gel ? [...(e.gels ?? []), e.turns.length] : e.gels
  const next: Encounter = { ...e, turns, ...(gels ? { gels } : {}) }
  const { gels: _g, throws: _t, ...fresh } = e
  // knocked out, it can't be caught (Ray, 25 December 2026, as the games have it), but it's still about to fight again
  // one fight is the one chance (Ray, 25 December 2026): knocked out or beating the team, it's gone, though others of
  // its kind still turn up. Knocked out, it can't be caught, as the games have it.
  const fights = (e.fights ?? 0) + 1
  const gone: Encounter = { ...fresh, turns: [], fights, state: 'gone' }
  if (r.bout.winner === 'a') return { encounter: { ...gone, knocked: (e.knocked ?? 0) + 1 }, log: r.log, problem: null, lost: false, knocked: true }
  const lost = r.bout.winner === 'b' || r.bout.round > MAX_FIGHT_ROUNDS
  return { encounter: lost ? gone : next, log: r.log, problem: null, lost, knocked: false }
}

/** The look a new catch of this kind wears: the first unused by the rider's others of it. */
export function nextLook(pets: readonly Caught[], kind: string): Look {
  const used = new Set(pets.filter((p) => p.kind === kind).map((p) => p.look))
  return LOOKS.find((l) => !used.has(l)) ?? (LOOKS[pets.filter((p) => p.kind === kind).length % LOOKS.length] as Look)
}

/** A name for a catch until the rider gives it one: the kind's, numbered from the second. */
export function defaultName(pets: readonly Caught[], kind: string): string {
  const name = kindWords(kind, 'Pet')
  const n = pets.filter((p) => p.kind === kind).length
  return n ? `${name} ${n + 1}` : name
}

/**
 * The level a beaten Hoggeymon joins at (power.ts): a feat's by its rarity, anything else found on the map at half
 * its level, never over the team's average (an easy win adds nothing).
 */
export function joinLevel(pen: Pen, e: Encounter): number {
  const feat = FEAT_PETS.find((p) => p.id === e.kind)
  if (feat) return featJoinLevel(e.kind, feat.rarity, pen.pets)
  return mapJoinLevel(e.kind, e.level, pen.pets)
}

/**
 * Keep a beaten pet with a Hog ball (the caller spends the ball, and only
 * after this says yes). It joins at joinLevel.
 */
export function keepCaught(pen: Pen, rideId: string, now: number, name?: string): { pen: Pen; caught: Caught | null; problem: string | null } {
  const e = pen.encounters.find((x) => x.rideId === rideId)
  if (!e) return { pen, caught: null, problem: 'Nothing to catch.' }
  if (e.state === 'caught') return { pen, caught: null, problem: 'Already in your pen.' }
  if (!isOpen(e, now)) return { pen, caught: null, problem: 'It has wandered off.' }
  if (e.state !== 'won') return { pen, caught: null, problem: 'Beat it first.' }
  const replay = replayWild(e)
  if (!replay || replay.bout.winner !== 'a') return { pen, caught: null, problem: 'Beat it first.' }
  return penWithCaught(pen, e, now, name)
}

/** The encounter's Hoggeymon put in the pen, at joinLevel: caught (throw.ts), or kept from before throws (keepCaught). */
export function penWithCaught(pen: Pen, e: Encounter, now: number, name?: string): { pen: Pen; caught: Caught; problem: null } {
  const rideId = e.rideId
  const level = joinLevel(pen, e)
  const given = name?.trim()
  const caught: Caught = {
    uid: rideId,
    kind: e.kind,
    name: given || defaultName(pen.pets, e.kind),
    look: nextLook(pen.pets, e.kind),
    xp: xpForLevel(level),
    caughtAt: now,
    ...(given ? {} : { unnamed: true as const }),
  }
  return {
    pen: { ...pen, pets: [...pen.pets, caught], encounters: pen.encounters.map((x) => (x.rideId === rideId ? { ...x, state: 'caught' as const } : x)) },
    caught,
    problem: null,
  }
}

/**
 * The hours-ridden specials due (power.ts HOURS_MILESTONES): one for each milestone reached and not yet in the pen,
 * kept as `hours:<hours>`, joining at the rider's best level or the milestone's floor. `ids` are the specials in
 * milestone order (dex/text-hours.ts).
 */
export function penWithHours(pen: Pen, hours: number, ids: readonly string[], now: number): { pen: Pen; added: Caught[] } {
  const added: Caught[] = []
  let pets = pen.pets
  HOURS_MILESTONES.forEach((m, i) => {
    const kind = ids[i]
    const uid = `hours:${m.hours}`
    if (!kind || hours < m.hours || pets.some((p) => p.uid === uid)) return
    const c: Caught = { uid, kind, name: defaultName(pets, kind), look: nextLook(pets, kind), xp: xpForLevel(hoursJoinLevel(kind, m, pets)), caughtAt: now }
    pets = [...pets, c]
    added.push(c)
  })
  return { pen: added.length ? { ...pen, pets } : pen, added }
}

/** Let one go without keeping it. */
export function letGo(pen: Pen, rideId: string): Pen {
  return { ...pen, encounters: pen.encounters.map((x) => (x.rideId === rideId && x.state !== 'caught' ? { ...x, state: 'gone' as const } : x)) }
}

/** The free starter, once per rider. */
export function pickStarter(pen: Pen, kind: string, now: number, name?: string): { pen: Pen; problem: string | null } {
  if (!STARTERS.includes(kind)) return { pen, problem: 'Pick one of the three.' }
  if (pen.pets.some((p) => p.uid === 'starter')) return { pen, problem: 'You have your starter.' }
  const caught: Caught = {
    uid: 'starter',
    kind,
    name: name?.trim() || defaultName(pen.pets, kind),
    look: nextLook(pen.pets, kind),
    xp: xpForLevel(STARTER_LEVEL),
    caughtAt: now,
  }
  return { pen: { ...pen, pets: [...pen.pets, caught] }, problem: null }
}

/** Rename a pet in the pen (the caller puts the name through the word filter). */
export function renamePet(pen: Pen, uid: string, name: string): Pen {
  const n = name.trim().slice(0, 24)
  if (!n) return pen
  return { ...pen, pets: pen.pets.map((p) => (p.uid === uid ? { ...(({ unnamed: _u, ...rest }) => rest)(p), name: n } : p)) }
}

/** The rider has answered the name box: their name, or none to keep the one it came with. */
export function settleName(pen: Pen, uid: string, name: string): Pen {
  if (name.trim()) return renamePet(pen, uid, name)
  return { ...pen, pets: pen.pets.map((p) => (p.uid === uid && p.unnamed ? (({ unnamed: _u, ...rest }) => rest)(p) : p)) }
}

/** A pet in the pen as a team pick. */
export const pickOf = (p: Caught): TeamPick & { readonly uid: string } => ({ id: p.kind, level: levelForXp(p.xp), uid: p.uid })

// --- kept and read back ------------------------------------------------------

const isLook = (v: unknown): v is Look => typeof v === 'string' && (LOOKS as readonly string[]).includes(v)
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

function readCaught(v: unknown): Caught | null {
  if (typeof v !== 'object' || v === null) return null
  const c = v as Record<string, unknown>
  if (typeof c.uid !== 'string' || typeof c.kind !== 'string' || typeof c.name !== 'string' || !num(c.xp) || !num(c.caughtAt)) return null
  return {
    uid: c.uid,
    kind: c.kind,
    name: c.name,
    look: isLook(c.look) ? c.look : 'plain',
    xp: Math.max(0, c.xp),
    caughtAt: c.caughtAt,
    ...(num(c.evolvedAt) ? { evolvedAt: c.evolvedAt } : {}),
    ...(num(c.notNowAt) ? { notNowAt: c.notNowAt } : {}),
    ...(c.unnamed === true ? { unnamed: true as const } : {}),
  }
}

function readPick(v: unknown): TeamPick | null {
  const p = readMatchPick(v)
  return p ? { ...p, level: clampLevel(p.level) } : null
}

function readEncounter(v: unknown): Encounter | null {
  if (typeof v !== 'object' || v === null) return null
  const e = v as Record<string, unknown>
  const states = ['open', 'won', 'caught', 'gone']
  if (typeof e.rideId !== 'string' || typeof e.kind !== 'string' || !num(e.level) || !num(e.atKm) || !num(e.endsAt) || !states.includes(e.state as string))
    return null
  const turns = Array.isArray(e.turns) ? e.turns.map(readTurn) : []
  const team = Array.isArray(e.team) ? e.team.map(readPick) : []
  // a fight started under other rules (or before rules were kept) with turns in it can't be replayed: start it afresh
  const stale = (turns.length > 0 || e.state === 'won') && e.rules !== BATTLE_RULES
  if (turns.some((t) => !t) || team.some((t) => !t) || stale)
    return {
      rideId: e.rideId,
      kind: e.kind,
      level: clampLevel(e.level),
      atKm: e.atKm,
      endsAt: e.endsAt,
      turns: [],
      team: [],
      state: e.state === 'won' ? 'open' : (e.state as Encounter['state']),
      ...(typeof e.grass === 'string' ? { grass: e.grass } : {}),
      ...(HABITATS.includes(e.habitat as Habitat) ? { habitat: e.habitat as Habitat } : {}),
      ...(num(e.knocked) && e.knocked >= 1 ? { knocked: Math.floor(e.knocked) } : {}),
      ...(num(e.fights) && e.fights >= 1 ? { fights: Math.floor(e.fights) } : {}),
    }
  return {
    rideId: e.rideId,
    kind: e.kind,
    level: clampLevel(e.level),
    atKm: e.atKm,
    endsAt: e.endsAt,
    turns: turns as Turn[],
    team: team as TeamPick[],
    state: e.state as Encounter['state'],
    ...(typeof e.grass === 'string' ? { grass: e.grass } : {}),
    ...(HABITATS.includes(e.habitat as Habitat) ? { habitat: e.habitat as Habitat } : {}),
    ...(readGels(e.gels) ? { gels: readGels(e.gels) } : {}),
    ...(readRounds(e.throws) ? { throws: readRounds(e.throws) } : {}),
    ...(num(e.knocked) && e.knocked >= 1 ? { knocked: Math.floor(e.knocked) } : {}),
    ...(num(e.fights) && e.fights >= 1 ? { fights: Math.floor(e.fights) } : {}),
    ...(typeof e.ballHeld === 'string' && e.ballHeld.length <= 80 ? { ballHeld: e.ballHeld } : {}),
    ...(typeof e.luck === 'string' && e.luck.length <= 80 ? { luck: e.luck } : {}),
    ...(num(e.rules) ? { rules: e.rules } : {}),
  }
}

/** Round numbers kept with a fight (a ball's misses), read back. */
function readRounds(v: unknown): number[] | undefined {
  if (!Array.isArray(v)) return undefined
  const out = v.filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0).slice(0, MAX_FIGHT_ROUNDS)
  return out.length ? out : undefined
}

/** The kept pen read back: anything it can't read is left out, never thrown. */
export function readPen(value: unknown): Pen {
  if (typeof value !== 'object' || value === null) return EMPTY_PEN
  const v = value as Record<string, unknown>
  const pets = Array.isArray(v.pets) ? v.pets.map(readCaught).filter((p): p is Caught => !!p) : []
  const encounters = Array.isArray(v.encounters) ? v.encounters.map(readEncounter).filter((e): e is Encounter => !!e) : []
  const rides = Array.isArray(v.rides) ? v.rides.filter((r): r is string => typeof r === 'string').slice(-PEN_KEPT_RIDES) : []
  const tired = typeof v.tired === 'object' && v.tired !== null ? Object.entries(v.tired).filter(([, at]) => num(at)) : []
  const bouts = Array.isArray(v.bouts) ? v.bouts.filter((b): b is string => typeof b === 'string').slice(-KEPT_BOUTS) : null
  const e = typeof v.earned === 'object' && v.earned !== null ? (v.earned as Record<string, unknown>) : null
  const strs = (x: unknown, n: number) => (Array.isArray(x) ? x.filter((r): r is string => typeof r === 'string').slice(-n) : [])
  const earned = e ? { rides: strs(e.rides, KEPT_EARNED), wins: strs(e.wins, KEPT_EARNED) } : null
  const seen = Array.isArray(v.seen) ? v.seen.filter((k): k is string => typeof k === 'string') : null
  const woke = typeof v.woke === 'object' && v.woke !== null ? Object.entries(v.woke).filter(([, at]) => num(at)) : []
  const baits = readBaits(v.baits)
  const spans = readSpans(v.spans)
  const news = readNews(v.news)
  return {
    pets,
    encounters,
    rides,
    ...(tired.length ? { tired: Object.fromEntries(tired) } : {}),
    ...(bouts ? { bouts } : {}),
    ...(earned ? { earned } : {}),
    ...(seen?.length ? { seen } : {}),
    ...(woke.length ? { woke: Object.fromEntries(woke) } : {}),
    ...(baits ? { baits } : {}),
    ...(spans?.length ? { spans } : {}),
    ...(news?.length ? { news } : {}),
  }
}

/**
 * Two devices' pens put together (sync is last writer wins, so the app merges
 * before it writes): every pet either has, every ride either looked at, and
 * each encounter at its furthest state (caught, then let go, won, open),
 * the longer fight when both are mid-fight.
 */
export function mergePens(a: Pen, b: Pen): Pen {
  const pets = new Map<string, Caught>()
  // taken in the same order whichever device merges, so both come out the same
  for (const p of [...a.pets, ...b.pets].sort(petOrder)) {
    const was = pets.get(p.uid)
    if (!was) {
      pets.set(p.uid, p)
      continue
    }
    // two different Hoggeymon under one id (a second device, not synced yet, picked its own starter): the one caught
    // first stands whole, kind, name, XP and all, and the other goes (26 December 2026)
    if (lineOf(p.kind)[0] !== lineOf(was.kind)[0]) continue
    // the same Hoggeymon on both: `had` is whichever sorts first, so equal XP or stage settles the same way everywhere
    const had = was
    // the most XP either has, at the later stage either reached (an evolution on one device isn't lost to XP on the other)
    const more = p.xp > had.xp ? p : had
    const later = (p.evolvedAt ?? 0) > (had.evolvedAt ?? 0) ? p : had
    // a not now said to the stage it is now, the latest either said
    const said = [p, had].flatMap((x) => (x.kind === later.kind && x.notNowAt !== undefined ? [x.notNowAt] : []))
    const { notNowAt: _n, evolvedAt: _e, unnamed: _u, ...base } = more
    // a name given on either device stands; it's still to ask only where neither has answered
    const namedOne = p.unnamed && had.unnamed ? null : p.unnamed ? had : had.unnamed ? p : more
    pets.set(p.uid, {
      ...base,
      ...(namedOne ? { name: namedOne.name } : { unnamed: true as const }),
      kind: later.kind,
      ...(later.evolvedAt ? { evolvedAt: later.evolvedAt } : {}),
      ...(said.length ? { notNowAt: Math.max(...said) } : {}),
    })
  }
  const rank = { caught: 4, gone: 3, won: 2, open: 1 } as const
  const encounters = new Map<string, Encounter>()
  for (const e of [...a.encounters, ...b.encounters]) {
    const had = encounters.get(e.rideId)
    // a fight further on wins: the later state, then more knock-outs (each starts the fight again), then more rounds
    const further = (x: Encounter, y: Encounter) => rank[x.state] - rank[y.state] || (x.fights ?? 0) - (y.fights ?? 0) || (x.knocked ?? 0) - (y.knocked ?? 0) || x.turns.length - y.turns.length
    if (!had || further(e, had) > 0) encounters.set(e.rideId, e)
  }
  const rides = [...new Set([...a.rides, ...b.rides])].slice(-PEN_KEPT_RIDES)
  const woke: Record<string, number> = { ...(a.woke ?? {}) }
  for (const [u, at] of Object.entries(b.woke ?? {})) woke[u] = Math.max(at, woke[u] ?? 0)
  const tired: Record<string, number> = { ...(a.tired ?? {}) }
  for (const [u, at] of Object.entries(b.tired ?? {})) tired[u] = Math.max(at, tired[u] ?? 0)
  // a pet woken by a shake or a feed bag stays awake unless it tired again after
  for (const [u, at] of Object.entries(tired)) if ((woke[u] ?? -1) >= at) delete tired[u]
  const baits = mergeBaits(a.baits, b.baits)
  const spans = mergeSpans(a.spans, b.spans)
  const news = mergeNews(a.news, b.news)
  const out = { pets: [...pets.values()], encounters: [...encounters.values()], rides }
  const bouts = a.bouts || b.bouts ? [...new Set([...(a.bouts ?? []), ...(b.bouts ?? [])])].slice(-KEPT_BOUTS) : null
  const earned =
    a.earned || b.earned
      ? {
          rides: [...new Set([...(a.earned?.rides ?? []), ...(b.earned?.rides ?? [])])].slice(-KEPT_EARNED),
          wins: [...new Set([...(a.earned?.wins ?? []), ...(b.earned?.wins ?? [])])].slice(-KEPT_EARNED),
        }
      : null
  const seen = a.seen || b.seen ? [...new Set([...(a.seen ?? []), ...(b.seen ?? [])])] : null
  return {
    ...out,
    ...(Object.keys(tired).length ? { tired } : {}),
    ...(bouts ? { bouts } : {}),
    ...(earned ? { earned } : {}),
    ...(seen ? { seen } : {}),
    ...(Object.keys(woke).length ? { woke } : {}),
    ...(baits ? { baits } : {}),
    ...(spans ? { spans } : {}),
    ...(news ? { news } : {}),
  }
}

/** The order pens are merged in: by id, then caught first, then anything else that tells two apart. */
function petOrder(x: Caught, y: Caught): number {
  const key = (p: Caught) => JSON.stringify([p.kind, p.name, p.xp, p.evolvedAt ?? 0, p.notNowAt ?? 0, p.unnamed ? 1 : 0, p.look])
  return x.uid < y.uid ? -1 : x.uid > y.uid ? 1 : x.caughtAt - y.caughtAt || (key(x) < key(y) ? -1 : key(x) > key(y) ? 1 : 0)
}

/** Charges the rider has for a move in a fight, for the move grid. */
export const chargesFor = (bank: Bank, moveId: string): number => (moveById(moveId)?.free ? Infinity : charges(bank, moveId))
