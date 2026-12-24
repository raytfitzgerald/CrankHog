// The three pets the rider brings to a fight, kept in kv `battles.team`
// (synced, so every device of theirs brings the same three) as the pen's ids.
// The pets they can bring are the ones in their pen (core/battles/catching.ts):
// the starter and what they've caught, at the level riding has taken them to.
// A development build can also bring every kind at level 50, to try bouts
// before anything is caught.
import { useLiveQuery } from 'dexie-react-hooks'
import { isTired, pickOf, readPen } from '@core/battles/catching'
import type { TeamPick } from '@core/battles/match'
import { PET_KINDS, petKind } from '@core/battles/pets'
import { RANKED_LEVEL } from '@core/battles/stats'
import type { BattleType } from '@core/battles/types'
import { db } from '../db/db'
import { MOVES_KEY, readMovePicks } from './move-picks'

export const TEAM_KEY = 'battles.team'
const PEN_KEY = 'battles.pen'
const DEV_PREFIX = 'dev:'
/**
 * The Pen's own pets, lent to a rider who hasn't caught three yet, so their starter can fight from the first day. A
 * loaner never tires, never levels up, and gives its place up as soon as there's a pet of the rider's own for it.
 */
const LOAN_PREFIX = 'loan:'
const LOANERS = ['pet.pigeon', 'pet.dog', 'pet.crab'] as const
const LOAN_LEVEL = 5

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
  /** The moves the rider picked for it (move-picks.ts); none, its type's core moves. */
  readonly moves?: readonly string[]
}

/** Every pet the rider can bring: their pen's, and in a development build every kind at 50 too. */
export function membersOf(penValue: unknown, everything: boolean): Member[] {
  const pen = readPen(penValue)
  const mine = pen.pets.flatMap((p) => {
    const k = petKind(p.kind)
    return k ? [{ uid: p.uid, id: k.id, name: p.name, kindName: k.name, type: k.type, level: pickOf(p).level, tired: isTired(pen, p.uid) }] : []
  })
  const dev = everything ? PET_KINDS.map((k) => ({ uid: DEV_PREFIX + k.id, id: k.id, name: k.name, kindName: k.name, type: k.type, level: RANKED_LEVEL, tired: isTired(pen, DEV_PREFIX + k.id) })) : []
  return [...mine, ...dev]
}

/** The kept team's members, in order, at most three: an id no longer in the pen, or a tired pet, is left out (it comes back once rested). */
export function readTeam(value: unknown, members: readonly Member[]): Member[] {
  if (!Array.isArray(value)) return []
  const ids = [...new Set(value.filter((id): id is string => typeof id === 'string'))]
  return ids.flatMap((uid) => members.filter((m) => m.uid === uid && !m.tired)).slice(0, 3)
}

/**
 * The three that fight: the picked team, and while the rider has fewer than three rested pets of their own, all of
 * those and the Pen's loaners in the empty places. None at all without one rested pet of their own.
 */
export function withLoaners(team: readonly Member[], members: readonly Member[]): Member[] {
  const mine = members.filter((m) => !m.tired && !m.uid.startsWith(DEV_PREFIX))
  if (team.length >= 3 || mine.length === 0 || mine.length >= 3) return [...team]
  const own = [...team, ...mine.filter((m) => !team.some((t) => t.uid === m.uid))].slice(0, 3)
  const loans = LOANERS.filter((id) => !own.some((m) => m.id === id)).flatMap((id): Member[] => {
    const k = petKind(id)
    return k ? [{ uid: LOAN_PREFIX + id, id, name: k.name, kindName: k.name, type: k.type, level: LOAN_LEVEL, tired: false, loan: true }] : []
  })
  return [...own, ...loans].slice(0, 3)
}

export async function setTeam(uids: readonly string[]): Promise<void> {
  const own = [...new Set(uids)].filter((u) => !u.startsWith(LOAN_PREFIX))
  await db().kv.put({ key: TEAM_KEY, value: own.slice(0, 3) })
}

async function readBoth(): Promise<{ members: Member[]; team: Member[] }> {
  const [pen, team, picks] = await Promise.all([db().kv.get(PEN_KEY), db().kv.get(TEAM_KEY), db().kv.get(MOVES_KEY)])
  const moves = readMovePicks(picks?.value)
  const members = membersOf(pen?.value, import.meta.env.DEV).map((m) => (moves[m.uid] ? { ...m, moves: moves[m.uid] } : m))
  return { members, team: withLoaners(readTeam(team?.value, members), members) }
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

export const picksOf = (team: readonly Member[]): TeamPick[] =>
  team.map((m) => (m.moves?.length ? { id: m.id, level: m.level, moves: m.moves } : { id: m.id, level: m.level }))

/** The uids on the team now (tired ones are already left out). Never throws. */
export async function readTeamUids(): Promise<string[]> {
  try {
    return (await readBoth()).team.filter((m) => !m.loan).map((m) => m.uid)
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
