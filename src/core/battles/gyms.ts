// Gym leaders (step 4b, Ray said yes on 18 December 2026): computer-run teams
// to train against, off the bike and turn by turn, one gym after another. A
// leader's team is fixed and plays by the same rules as a wild pet's
// (`wildTurn`), so a fight replays the same everywhere. Beating a leader earns
// its badge and opens the next gym. Levels only ever come from riding (Ray),
// so a gym gives badges, never XP. Ids are kept: never rename one.

import { newBout, petForBout, type Bout, type BoutEvent, type BoutPet } from './bout'
import type { Bank } from './bank'
import { wildTurn } from './catching'
import { BATTLE_RULES, readPick, readTurn, turnProblem, type TeamPick, type Turn } from './match'
import { GEL_TURN, gelProblem, playFight, playRound, readGels } from './items'
import { grownAs } from './evolve'
import { petDef } from './pets'
import { clampLevel } from './stats'
import type { BattleType } from './types'

export interface Gym {
  readonly id: string
  /** The leader's name. */
  readonly leader: string
  readonly place: string
  readonly type: BattleType
  readonly level: number
  /** Three pets by kind. */
  readonly team: readonly [string, string, string]
  /** What the leader says before the fight. */
  readonly says: string
  /** The arena it's fought in (the bout arena's themes). */
  readonly arena: string
}

export const GYMS: readonly Gym[] = [
  { id: 'gym.yard', leader: 'Nell', place: 'The farm yard', type: 'spin', level: 5, team: ['pet.pigeon', 'pet.pigeon', 'pet.dog'], says: 'Everyone starts here. Most leave in a hurry.', arena: 'canyon' },
  { id: 'gym.quay', leader: 'Rook', place: 'The harbour wall', type: 'climb', level: 10, team: ['pet.crab', 'pet.crab', 'pet.pigeon'], says: 'My crabs don’t move. You’ll have to move them.', arena: 'reef' },
  { id: 'gym.green', leader: 'Mags', place: 'The village green', type: 'sprint', level: 16, team: ['pet.goose', 'pet.dog', 'pet.goose'], says: 'The geese are not mine. They just follow me.', arena: 'velodrome' },
  { id: 'gym.mill', leader: 'Otto', place: 'The old mill', type: 'diesel', level: 22, team: ['pet.ducks', 'pet.ghost', 'pet.ducks'], says: 'Slow and steady. Then slower. Then you lose.', arena: 'scrap' },
  { id: 'gym.mast', leader: 'Iris', place: 'The radio mast', type: 'spin', level: 30, team: ['pet.drone', 'pet.ufo', 'pet.drone'], says: 'I’ve been filming you since you turned in.', arena: 'neon' },
  { id: 'gym.quarry', leader: 'Brannock', place: 'The quarry', type: 'climb', level: 40, team: ['pet.hatchling', 'pet.drake', 'pet.crab'], says: 'Everything here is uphill. Including me.', arena: 'volcano' },
  { id: 'gym.flats', leader: 'Wren', place: 'The salt flats', type: 'sprint', level: 52, team: ['pet.geese', 'pet.dog', 'pet.goose'], says: 'Blink and it’s over. I never blink.', arena: 'ice' },
  { id: 'gym.peak', leader: 'The Warden', place: 'The summit hut', type: 'climb', level: 65, team: ['pet.drake', 'pet.ghost', 'pet.dragon'], says: 'Nobody rides up here by accident.', arena: 'summit' },
]

export const gymById = (id: string): Gym | undefined => GYMS.find((g) => g.id === id)

/** The leader's three, ready for the ring, each grown as far as the gym's level takes it. */
export function leaderPets(gym: Gym): BoutPet[] | null {
  const pets: BoutPet[] = []
  for (const id of gym.team) {
    const def = petDef(grownAs(id, gym.level), gym.level)
    if (!def) return null
    pets.push(petForBout(def))
  }
  return pets
}

/** A gym fight under way: the team brought and the rider's turns (the leader's come from the rules). */
export interface GymRun {
  readonly gymId: string
  readonly team: readonly TeamPick[]
  readonly turns: readonly Turn[]
  /** The rounds a gel was taken in (items.ts). */
  readonly gels?: readonly number[]
  /** Its luck seed (luck.ts): a run started before luck has none and plays out without. */
  readonly luck?: string
  /**
   * The battle rules it was started under (match.ts BATTLE_RULES): a run half fought under others can't be replayed as
   * it was, so it's ended when read, with no loss, and the rider walks in again (Mac test, 25 December 2026).
   */
  readonly rules?: number
}

/** What's kept in the rider's synced kv `battles.gyms`: the badges, and the fight going on. */
export interface Gyms {
  /** Badge ids (the gym's), with when each was won. */
  readonly badges: Readonly<Record<string, number>>
  readonly run: GymRun | null
}

export const NO_GYMS: Gyms = { badges: {}, run: null }

/**
 * The fight left open, as a leader sees it: `here` at their own gym (back for more), `elsewhere` a first try under way
 * at another, or null. A rematch left open at a gym already beaten holds nothing back, so it's null to every other
 * leader, and walking in there replaces it (the players' test: one started by accident blocked the next leader).
 */
export function openRunAt(gyms: Gyms, gymId: string): 'here' | 'elsewhere' | null {
  const run = gyms.run
  if (!run) return null
  if (run.gymId === gymId) return 'here'
  return run.gymId in gyms.badges ? null : 'elsewhere'
}

/** A gym is open once the one before it is beaten. */
export function gymOpen(gyms: Gyms, id: string): boolean {
  const i = GYMS.findIndex((g) => g.id === id)
  return i === 0 || (i > 0 && (GYMS[i - 1] as Gym).id in gyms.badges)
}

export function startGym(run: GymRun): Bout | null {
  const gym = gymById(run.gymId)
  if (!gym || run.team.length !== 3) return null
  const mine: BoutPet[] = []
  for (const t of run.team) {
    const def = petDef(t.id, clampLevel(t.level), t.moves)
    if (!def) return null
    mine.push(petForBout(def))
  }
  const theirs = leaderPets(gym)
  return theirs ? newBout(mine, theirs) : null
}

export function replayGym(run: GymRun): { bout: Bout; logs: BoutEvent[][] } | null {
  const bout = startGym(run)
  return bout ? playFight(bout, run.turns, run.gels, wildTurn, run.luck) : null
}

/** Past this many rounds the leader wins: no stalling a gym. */
export const GYM_MAX_ROUNDS = 60

/** Start a fight at a gym that's open. */
export function enterGym(gyms: Gyms, gymId: string, team: readonly TeamPick[], luck?: string): { gyms: Gyms; problem: string | null } {
  if (!gymById(gymId)) return { gyms, problem: 'No such gym.' }
  if (!gymOpen(gyms, gymId)) return { gyms, problem: 'Beat the gym before it first.' }
  if (team.length !== 3) return { gyms, problem: 'Pick your three first.' }
  return { gyms: { ...gyms, run: { gymId, team: team.slice(0, 3), turns: [], rules: BATTLE_RULES, ...(luck ? { luck } : {}) } }, problem: null }
}

/**
 * One of the rider's turns at the gym. A move spends a banked charge (the
 * caller spends it). A win earns the badge; a win or a loss ends the run.
 */
export function takeGymTurn(
  gyms: Gyms,
  turn: Turn,
  bank: Bank,
  now: number,
  /** A gel taken this round instead of the turn (items.ts): the caller spends it. */
  gel = false,
): { gyms: Gyms; log: BoutEvent[]; problem: string | null; result: 'won' | 'lost' | null } {
  const run = gyms.run
  const replay = run ? replayGym(run) : null
  if (!run || !replay) return { gyms, log: [], problem: 'No fight on.', result: null }
  const t = gel ? GEL_TURN : turn
  const problem = turnProblem(replay.bout, 'a', t, bank) ?? (gel ? gelProblem(replay.bout, run.gels) : null)
  if (problem) return { gyms, log: [], problem, result: null }
  const r = playRound(replay.bout, t, gel, wildTurn, run.luck)
  if (r.bout.winner === 'a') {
    return { gyms: { badges: { ...gyms.badges, [run.gymId]: gyms.badges[run.gymId] ?? now }, run: null }, log: r.log, problem: null, result: 'won' }
  }
  if (r.bout.winner === 'b' || r.bout.round > GYM_MAX_ROUNDS) return { gyms: { ...gyms, run: null }, log: r.log, problem: null, result: 'lost' }
  const gels = gel ? [...(run.gels ?? []), run.turns.length] : run.gels
  return { gyms: { ...gyms, run: { ...run, turns: [...run.turns, t], ...(gels ? { gels } : {}) } }, log: r.log, problem: null, result: null }
}

/** The kept gyms read back: anything it can't read is left out, never thrown. */
/** Two devices' gyms together: every badge either won (at the earlier time), and the run further on (same gym: more rounds), else this device's. */
export function mergeGyms(a: Gyms, b: Gyms): Gyms {
  const badges: Record<string, number> = { ...a.badges }
  for (const [id, at] of Object.entries(b.badges)) badges[id] = Math.min(at, badges[id] ?? at)
  const run = a.run && b.run && a.run.gymId === b.run.gymId && b.run.turns.length > a.run.turns.length ? b.run : a.run
  return { badges, run }
}

export function readGyms(value: unknown): Gyms {
  if (typeof value !== 'object' || value === null) return NO_GYMS
  const v = value as { badges?: unknown; run?: unknown }
  const badges: Record<string, number> = {}
  if (typeof v.badges === 'object' && v.badges !== null) {
    for (const [id, at] of Object.entries(v.badges)) if (gymById(id) && typeof at === 'number' && Number.isFinite(at)) badges[id] = at
  }
  let run: GymRun | null = null
  const r = v.run as { gymId?: unknown; team?: unknown; turns?: unknown; gels?: unknown; luck?: unknown; rules?: unknown } | null | undefined
  if (r && typeof r.gymId === 'string' && gymById(r.gymId) && Array.isArray(r.team) && Array.isArray(r.turns)) {
    const team = r.team.flatMap((p: unknown) => {
      const q = readPick(p)
      return q ? [{ ...q, level: clampLevel(q.level) }] : []
    })
    const turns = r.turns.map(readTurn)
    const gels = readGels(r.gels)
    const luck = typeof r.luck === 'string' && r.luck.length <= 80 ? r.luck : undefined
    // fought under other rules with turns in it: ended, as if walked out of before it began
    const stale = turns.length > 0 && r.rules !== BATTLE_RULES
    if (team.length === 3 && turns.every((t) => t) && !stale)
      run = { gymId: r.gymId, team, turns: turns as Turn[], rules: BATTLE_RULES, ...(gels ? { gels } : {}), ...(luck ? { luck } : {}) }
  }
  return { badges, run }
}
