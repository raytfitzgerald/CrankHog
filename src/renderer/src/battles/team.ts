// The three pets the rider brings to a fight, kept in kv `battles.team`
// (synced, so every device of theirs brings the same three) as the pen's ids.
// The pets they can bring are the ones in their pen (core/battles/catching.ts):
// the starter and what they've caught, at the level riding has taken them to.
// A development build can also bring every kind at level 50, to try bouts
// before anything is caught.
import { useLiveQuery } from 'dexie-react-hooks'
import { isTired, pickOf, readPen } from '@core/battles/catching'
import { freshMemory, type MoveMemory } from '@core/battles/learnset'
import type { TeamPick } from '@core/battles/match'
import { EVERY_KIND, petKind, plainName } from '@core/battles/pets'
import { RANKED_LEVEL } from '@core/battles/stats'
import type { BattleType } from '@core/battles/types'
import { db } from '../db/db'
import { MOVES_KEY, readMoveMemories } from './move-picks'

export const TEAM_KEY = 'battles.team'
const PEN_KEY = 'battles.pen'
const DEV_PREFIX = 'dev:'
/**
 * The Pen's own pets, lent to a rider who hasn't caught three yet, so their starter can fight from the first day. A
 * loaner never tires, never levels up, and gives its place up as soon as there's a pet of the rider's own for it.
 */
const LOAN_PREFIX = 'loan:'
const LOANERS = ['pet.pigeon', 'pet.dog', 'pet.crab'] as const
export const LOAN_LEVEL = 5
/**
 * A pet the rider took out of their three by hand is kept after the team's places as `out:<uid>`, so it stays out: it
 * never fills an empty place by itself (Mac test, 25 December 2026: taken out, it came straight back). Putting it back
 * in by hand clears the mark.
 */
const OUT_PREFIX = 'out:'
const KEPT_OUT = 30

/**
 * The places as the rider put them, with the loaners' ids in any left over while they have fewer than three of their
 * own, so a new catch still takes a loaner's place (Mac test: all three taken out and one put back lost them).
 */
export function withLoanerPlaces(uids: readonly string[], ownPets: number): string[] {
  if (ownPets >= 3 || uids.length >= 3) return uids.slice(0, 3)
  const loans = LOANERS.map((id) => LOAN_PREFIX + id).filter((u) => !uids.includes(u))
  return [...uids, ...loans].slice(0, 3)
}

/** The team's places as kept, in order, at most three: the members' uids and the loaners'. */
export function placesOf(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter((id): id is string => typeof id === 'string' && !id.startsWith(OUT_PREFIX)))].slice(0, 3)
}

/** The pets taken out by hand. */
export function takenOut(value: unknown): Set<string> {
  if (!Array.isArray(value)) return new Set()
  return new Set(value.flatMap((id) => (typeof id === 'string' && id.startsWith(OUT_PREFIX) ? [id.slice(OUT_PREFIX.length)] : [])))
}

export interface Member {
  readonly uid: string
  readonly id: string
  readonly name: string
  readonly kindName: string
  readonly type: BattleType
  readonly level: number
  /** Worn out by a lost fight: sits out until a 20-minute ride. */
  readonly tired: boolean
  /** Lent by the Pen until the rider has three of their own. */
  readonly loan?: boolean
  /** Standing in for a tired or gone member of the three until it's back (withLoaners): said to the rider. */
  readonly standIn?: boolean
  /** A development build's stand-in at level 50, never caught: not in the Pen, and it keeps no XP. */
  readonly test?: boolean
  /** What it holds in its head (move-picks.ts): its five moves, and how far it's been asked to learn. */
  readonly memory?: MoveMemory
}

/** Every pet the rider can bring: their pen's, and in a development build every kind at 50 too: the Locker's, the ladder's and the feat pets. */
export function membersOf(penValue: unknown, everything: boolean): Member[] {
  const pen = readPen(penValue)
  const mine = pen.pets.flatMap((p) => {
    const k = petKind(p.kind)
    return k ? [{ uid: p.uid, id: k.id, name: p.name, kindName: k.name, type: k.type, level: pickOf(p).level, tired: isTired(pen, p.uid) }] : []
  })
  const dev = everything
    ? EVERY_KIND.map((k) => ({
        uid: DEV_PREFIX + k.id,
        id: k.id,
        name: plainName(k.name),
        kindName: k.name,
        type: k.type,
        level: RANKED_LEVEL,
        tired: isTired(pen, DEV_PREFIX + k.id),
        test: true,
      }))
    : []
  return [...mine, ...dev]
}

/** The kept team's members, in order, at most three: an id no longer in the pen, or a tired pet, is left out (it comes back once rested). */
export function readTeam(value: unknown, members: readonly Member[]): Member[] {
  return placesOf(value).flatMap((uid) => members.filter((m) => m.uid === uid && !m.tired))
}

/**
 * The team that rides, tired ones too when `tiredToo`: a ride long enough to rest them pays them its XP like the rest
 * (a tired team's resting ride paid nothing before).
 */
export function teamOf(value: unknown, members: readonly Member[], tiredToo = false): Member[] {
  const ms = tiredToo ? members.map((m) => (m.tired ? { ...m, tired: false } : m)) : members
  const team = readTeam(value, ms)
  const out = takenOut(value)
  const three = withLoaners(
    team,
    ms.filter((m) => !out.has(m.uid)),
    emptyToFill(value, team),
  )
  // the rider's own filling a saved team's empty places are said to be standing in; with no team ever saved, the first
  // three are simply the team
  if (!Array.isArray(value)) return three
  return three.map((m) => (m.loan || team.some((t) => t.uid === m.uid) ? m : { ...m, standIn: true }))
}

/**
 * How many empty places the app may fill: all three when no team was ever saved, otherwise only those of saved
 * members now gone or tired. A place the rider emptied by hand stays empty (Mac test, 25 December 2026: taking one off
 * put it straight back).
 */
export function emptyToFill(value: unknown, team: readonly Member[]): number {
  if (!Array.isArray(value)) return 3
  return Math.max(0, placesOf(value).length - team.length)
}

/**
 * The three that fight: the picked team, with up to `fill` empty places (emptyToFill) given to the rider's own rested
 * pets, highest level first, and while they have fewer than three rested pets of their own, the Pen's loaners in the
 * places left. None at all without one rested pet of their own.
 */
export function withLoaners(team: readonly Member[], members: readonly Member[], fill = 3): Member[] {
  const mine = members.filter((m) => !m.tired && !m.uid.startsWith(DEV_PREFIX))
  if (team.length >= 3 || mine.length === 0) return [...team]
  // the best rested ones stand in, highest level first, never the pen's first in line (the players' test: a level 2
  // took a place while a level 15 sat rested)
  const standIns = mine
    .filter((m) => !team.some((t) => t.uid === m.uid))
    .sort((x, y) => y.level - x.level)
    .slice(0, fill)
  const own = [...team, ...standIns].slice(0, 3)
  // a rider with three of their own picks their three; the loaners are only for one who hasn't caught three yet
  if (own.length >= 3 || mine.length >= 3) return own
  const loans = LOANERS.filter((id) => !own.some((m) => m.id === id)).flatMap((id): Member[] => {
    const k = petKind(id)
    return k ? [{ uid: LOAN_PREFIX + id, id, name: plainName(k.name), kindName: k.name, type: k.type, level: LOAN_LEVEL, tired: false, loan: true }] : []
  })
  return [...own, ...loans].slice(0, 3)
}

/**
 * Keeps the team. A loaner's place is kept as its id: it's never a member, so it counts as a place to fill
 * (emptyToFill), and the rider's next catch takes it rather than the team staying at two.
 */
export async function setTeam(uids: readonly string[], takeOut?: string): Promise<void> {
  const d = db()
  await d.transaction('rw', d.kv, async () => {
    const places = [...new Set(uids)].slice(0, 3)
    const out = [...takenOut((await d.kv.get(TEAM_KEY))?.value), ...(takeOut ? [takeOut] : [])].filter((u) => !places.includes(u))
    await d.kv.put({ key: TEAM_KEY, value: [...places, ...[...new Set(out)].slice(-KEPT_OUT).map((u) => OUT_PREFIX + u)] })
  })
}

async function readBoth(tiredToo = false): Promise<{ members: Member[]; team: Member[] }> {
  const [pen, team, picks] = await Promise.all([db().kv.get(PEN_KEY), db().kv.get(TEAM_KEY), db().kv.get(MOVES_KEY)])
  const memories = readMoveMemories(picks?.value)
  const members = membersOf(pen?.value, import.meta.env.DEV).map((m) => (memories[m.uid] ? { ...m, memory: memories[m.uid] } : m))
  return { members, team: teamOf(team?.value, members, tiredToo) }
}

/** Who can be brought, and who's on the team now. */
export function useTeam(): { members: Member[]; team: Member[] } {
  return useLiveQuery(readBoth, [], { members: [], team: [] })
}

/** The team as picks for a fight. Never throws. */
export async function readTeamPicks(): Promise<TeamPick[]> {
  try {
    return picksOf((await readBoth()).team)
  } catch {
    return []
  }
}

/** Its five moves, the core five when it's never been asked. */
export const movesOf = (m: Member): readonly string[] => (m.memory ?? freshMemory(m.type)).moves

/** The team as picks for a fight; a pet still on its core five goes without its moves, as before the picker. */
export const picksOf = (team: readonly Member[]): TeamPick[] =>
  team.map((m) => {
    const moves = movesOf(m)
    const core = freshMemory(m.type).moves
    const same = moves.length === core.length && moves.every((id) => core.includes(id))
    return same ? { id: m.id, level: m.level } : { id: m.id, level: m.level, moves }
  })

/** The uids on the team now: tired ones are left out, unless `tiredToo` (for a ride that rests them). Never throws. */
export async function readTeamUids(tiredToo = false): Promise<string[]> {
  try {
    return (await readBoth(tiredToo)).team.filter((m) => !m.loan).map((m) => m.uid)
  } catch {
    return []
  }
}

/** The rider's own pets on the team now, never a loaner. Never throws. */
export async function readTeamMembers(): Promise<Member[]> {
  try {
    return (await readBoth()).team.filter((m) => !m.loan)
  } catch {
    return []
  }
}
