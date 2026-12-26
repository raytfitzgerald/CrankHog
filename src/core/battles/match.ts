// Head-to-head bouts off the bike, between friends, turn by turn (step 3).
// Both phones keep only what was chosen, round by round, and replay the bout
// from it with the same rules, so the bout is the same on both: nothing in a
// bout is random. Each side's choice for a round stays hidden until both are
// in (the database's job), and off the bike every move plays at Clean 1.00
// from a banked charge, so how hard someone presses a button never matters.

import { activePet, canUse, drainFloor, newBout, petForBout, playRound, swapIn, type Bout, type BoutEvent, type SideId } from './bout'
import { MAX_CLEAN, MIN_CLEAN } from './clean'
import { charges, type Bank } from './bank'
import { moveById } from './moves'
import { petDef } from './pets'
import { clampLevel, RANKED_LEVEL } from './stats'

/** A turn: a move, a rest (Grit back), or a swap (the pet coming in rests that round). */
/**
 * A side's turn. A move ridden on the bike, in the live hall, carries how it was ridden (live.ts): its Clean,
 * whether it was Overcooked, and the seconds spent under the floor while riding it. Off the bike none of these are
 * there and a move plays at Clean 1.00.
 */
export type Turn =
  | { readonly kind: 'move'; readonly moveId: string; readonly clean?: number; readonly overcooked?: boolean; readonly under?: number }
  /** `missed`: put in by the database for a side that missed the clock (one forgiven, *_pet_bouts_together.sql). */
  | { readonly kind: 'rest'; readonly missed?: true }
  | { readonly kind: 'swap'; readonly to: number }

export interface TeamPick {
  readonly id: string
  readonly level: number
  /** The five moves the rider picked for it; left out, its core five. */
  readonly moves?: readonly string[]
}

/** How a bout was set up: each side's three pets by id and level, and whether it's ranked (everyone at 50). */
export interface MatchSetup {
  readonly a: readonly TeamPick[]
  readonly b: readonly TeamPick[]
  readonly ranked: boolean
  /** Fought on the bike: a picked move whose ask runs too long there sends that pet in with its core moves. */
  readonly live?: boolean
  /** Hoggeymon each: 1 fights only the first of each team (a short bout, idea 7 of the multiplayer playtest). */
  readonly size?: 1 | 3
  /** Every Hoggeymon at the same level, the middle of all six (evenLevel). Never with ranked. */
  readonly even?: boolean
}

export const OFF_BIKE_CLEAN = 1
/**
 * The version of the battle rules a bout is replayed with: what a move does, a pet's stats, how a round plays. Both
 * apps must have the same, or they'd find different winners, so an ask carries it and an app with another can't take the
 * bout (*_pet_bouts_ready.sql). Bump it with any change that makes the same turns play out differently. 2: a team pick carries each pet's chosen moves. 3: heals, punch up and down, and Clean ride it or not. 4: hits land with luck (luck.ts). 5: stats grow by level (stats.ts, 25 Dec 2026).
 */
export const BATTLE_RULES = 5
/** The first rules with luck: a bout asked before plays out to its end without it. */
export const LUCK_FROM_RULES = 4
/** The rules this build can still replay to the end: since stats grew by level (5) a bout asked before can't be replayed as it was played. */
const PLAYABLE_RULES: readonly number[] = [5]
/**
 * A turn on the bike, in the live hall: 30 s easy after the round before, 15 s to pick, up to two minutes to ride the
 * move, and room to spare (live.ts). Every move in a live bout is ridden there and then, so nothing is spent.
 */
export const LIVE_TURN_S = 210
/** Seconds under the floor a turn may claim: no ask is longer. */
export const MAX_UNDER_S = 120
/**
 * The clocks a bout can be on, a turn's seconds (Ray, 17 December 2026): the
 * asker picks. Past it, whoever went wins. Relaxed is the default while
 * friends are rarely on at once; Quick is for when both are in the app.
 */
export const TURN_CLOCKS = { quick: 60, sameDay: 3600, relaxed: 86400, live: LIVE_TURN_S } as const
export type TurnClock = keyof typeof TURN_CLOCKS
export const DEFAULT_CLOCK: TurnClock = 'relaxed'
const CLOCK_SECONDS: readonly number[] = Object.values(TURN_CLOCKS)
/** Past this many rounds the bout goes to whoever has more of their Legs left. */
export const MAX_ROUNDS = 60

/** Whether a team pick is one this build can fight with: three known pets, no repeats needed. */
export function teamProblem(team: readonly TeamPick[]): string | null {
  if (team.length !== 3) return 'Pick three pets.'
  for (const p of team) if (!petDef(p.id, 1)) return 'One of these Hoggeymon is from a newer version of CrankHog.'
  return null
}

/** The bout before round 1. Throws on a setup with a pet this build doesn't know (check teamProblem first). */
export function startMatch(setup: MatchSetup): Bout {
  const level = setup.ranked ? RANKED_LEVEL : setup.even ? evenLevel(setup.a, setup.b) : null
  const pets = (team: readonly TeamPick[]) =>
    team.slice(0, setup.size === 1 ? 1 : 3).map((p) => {
      const def = petDef(p.id, clampLevel(p.level), p.moves, { live: setup.live })
      if (!def) throw new Error(`Unknown Hoggeymon ${p.id}`)
      return petForBout(def, level === null ? {} : { level })
    })
  return newBout(pets(setup.a), pets(setup.b))
}

/** The level every Hoggeymon fights at in an even bout: the middle (mean, rounded) of both teams' six levels. */
export function evenLevel(a: readonly TeamPick[], b: readonly TeamPick[]): number {
  const all = [...a.slice(0, 3), ...b.slice(0, 3)].map((p) => clampLevel(p.level))
  return all.length ? clampLevel(Math.round(all.reduce((n, l) => n + l, 0) / all.length)) : 1
}

/** Why a side can't take this turn now, or null when it can. The bank is only asked about a move. */
export function turnProblem(bout: Bout, side: SideId, turn: Turn, bank?: Bank): string | null {
  if (bout.winner) return 'The bout is over.'
  const s = bout[side]
  if (turn.kind === 'rest') return null
  if (turn.kind === 'swap') {
    const p = s.pets[turn.to]
    if (!p) return 'No Hoggeymon there.'
    if (turn.to === s.active) return 'Already in.'
    return p.legs > 0 ? null : `${p.name} is bonked.`
  }
  const move = moveById(turn.moveId)
  if (!move || !activePet(s).moves.includes(turn.moveId)) return `${activePet(s).name} doesn't know that.`
  if (!canUse(s, turn.moveId)) return 'Not enough Grit.'
  if (bank && !move.free && charges(bank, turn.moveId) <= 0) return 'No charge banked. Ride it to bank one.'
  return null
}

/** Play one round from both sides' turns. A turn that can't be taken (or none) is a rest. */
export function playTurns(
  bout: Bout,
  ta: Turn | null,
  tb: Turn | null,
  /** The fight's luck seed (luck.ts), for one played with luck; each round's comes from it, the round and both turns. */
  luck?: string,
): { bout: Bout; log: BoutEvent[] } {
  let b = bout
  const act = (side: SideId, t: Turn | null) => {
    if (!t || turnProblem(b, side, t)) return null
    if (t.kind === 'swap') {
      b = swapIn(b, side, t.to)
      return null
    }
    return t.kind === 'move'
      ? { moveId: t.moveId, clean: t.clean === undefined ? OFF_BIKE_CLEAN : clampClean(t.clean), overcooked: t.overcooked === true }
      : null
  }
  // on the bike, the seconds each side spent under the floor drain their pet first, as they did while riding
  for (const [side, t] of [
    ['a', ta],
    ['b', tb],
  ] as const) {
    const under = t?.kind === 'move' ? Math.min(MAX_UNDER_S, Math.max(0, Math.floor(t.under ?? 0))) : 0
    if (under > 0 && !b.winner) b = drainFloor(b, side, under).bout
  }
  if (b.winner) return { bout: { ...b, round: b.round + 1 }, log: [{ k: 'win', side: b.winner }] }
  const aAct = act('a', ta)
  const bAct = act('b', tb)
  const raw = playRound(b, aAct, bAct, luck === undefined ? {} : { luck: `${luck}|${b.round}|${turnSeed(ta)}|${turnSeed(tb)}` })
  // a missed turn is told (only the log: it plays as the rest it is)
  const missed: BoutEvent[] = [
    ...(ta?.kind === 'rest' && ta.missed ? [{ k: 'missed', side: 'a' } as const] : []),
    ...(tb?.kind === 'rest' && tb.missed ? [{ k: 'missed', side: 'b' } as const] : []),
  ]
  const played = missed.length ? { bout: raw.bout, log: [...missed, ...raw.log] } : raw
  if (played.bout.winner || played.bout.round <= MAX_ROUNDS) return played
  return { bout: { ...played.bout, winner: onPoints(played.bout) }, log: played.log }
}

/** A turn in a luck seed: what was chosen, so a roll can't be known before both sides have picked. */
const turnSeed = (t: Turn | null): string => (!t ? '-' : t.kind === 'move' ? `m:${t.moveId}` : t.kind === 'swap' ? `s:${t.to}` : 'r')

/** Whoever has more of their team's Legs left, as a share; a dead heat goes to the side that was challenged. */
export function onPoints(bout: Bout): SideId {
  const left = (side: SideId) => {
    const pets = bout[side].pets
    return (
      pets.reduce((a, p) => a + Math.max(0, p.legs), 0) /
      Math.max(
        1,
        pets.reduce((a, p) => a + p.stats.legs, 0),
      )
    )
  }
  return left('a') > left('b') ? 'a' : 'b'
}

/** The bout as it stands after these rounds, with each round's events. */
export function replay(
  setup: MatchSetup,
  rounds: readonly (readonly [Turn | null, Turn | null])[],
  /** The bout's luck seed, when it's fought by rules with luck (LUCK_FROM_RULES). */
  luck?: string,
): { bout: Bout; logs: BoutEvent[][] } {
  let bout = startMatch(setup)
  const logs: BoutEvent[][] = []
  for (const [ta, tb] of rounds) {
    if (bout.winner) break
    const r = playTurns(bout, ta, tb, luck)
    bout = r.bout
    logs.push(r.log)
  }
  return { bout, logs }
}

/** A turn read from the database or the other phone: anything else is null (a rest). */
export function readTurn(value: unknown): Turn | null {
  if (typeof value !== 'object' || value === null) return null
  const v = value as { kind?: unknown; moveId?: unknown; to?: unknown }
  if (v.kind === 'rest') return (value as { missed?: unknown }).missed === true ? { kind: 'rest', missed: true } : { kind: 'rest' }
  if (v.kind === 'move' && typeof v.moveId === 'string') {
    const r = value as { clean?: unknown; overcooked?: unknown; under?: unknown }
    const clean = typeof r.clean === 'number' && Number.isFinite(r.clean) ? clampClean(r.clean) : undefined
    const under = typeof r.under === 'number' && Number.isFinite(r.under) ? Math.min(MAX_UNDER_S, Math.max(0, Math.floor(r.under))) : undefined
    return {
      kind: 'move',
      moveId: v.moveId,
      ...(clean === undefined ? {} : { clean }),
      ...(r.overcooked === true ? { overcooked: true } : {}),
      ...(under ? { under } : {}),
    }
  }
  if (v.kind === 'swap' && Number.isInteger(v.to)) return { kind: 'swap', to: v.to as number }
  return null
}

/** A bout as the database lists it (my_pet_bouts). */
export interface BoutRow {
  readonly id: string
  readonly a: string
  readonly b: string
  readonly aTeam: readonly TeamPick[]
  readonly bTeam: readonly TeamPick[] | null
  readonly ranked: boolean
  /** Seconds a turn. */
  readonly turnS: number
  readonly status: 'asked' | 'on' | 'over' | 'declined' | 'disputed' | 'gone' | 'cancelled'
  readonly round: number
  readonly dueAt: number
  readonly winner: SideId | null
  readonly ended: 'won' | 'timeout' | 'resigned' | 'old_rules' | null
  readonly rounds: readonly (readonly [Turn | null, Turn | null])[]
  /** My turn for the round under way, once I've gone. */
  readonly mine: Turn | null
  readonly theirsIn: boolean
  /** The rules it's fought by (BATTLE_RULES); 1 from a database that doesn't say. */
  readonly rules: number
  /** The side whose app has said it won, waiting for the other to agree. */
  readonly claim: SideId | null
  /** Whether each side has the bout open yet: on a short clock round 1's clock waits for both (true from an older database). */
  readonly aIn: boolean
  readonly bIn: boolean
  /** Turns each side has missed in a row: the first is forgiven as a rest, the second loses. */
  readonly missed: { readonly a: number; readonly b: number }
  /** The rating a ranked bout moved, once over. */
  readonly swing: number | null
  readonly size: 1 | 3
  readonly even: boolean
  /** The fight night a ranked bout was fought in (its start, ms), or null. */
  readonly night: number | null
}

const STATUSES = ['asked', 'on', 'over', 'declined', 'disputed', 'gone', 'cancelled'] as const

/** One pet of a team as kept, its moves with it, or null if it can't be read. The level is left as kept. */
export function readPick(p: unknown): TeamPick | null {
  const x = p as { id?: unknown; level?: unknown; moves?: unknown } | null
  if (typeof x?.id !== 'string' || typeof x.level !== 'number' || !Number.isFinite(x.level)) return null
  const moves = Array.isArray(x.moves) && x.moves.every((m: unknown) => typeof m === 'string') ? (x.moves as string[]).slice(0, 5) : undefined
  return moves ? { id: x.id, level: x.level, moves } : { id: x.id, level: x.level }
}

function readTeam(v: unknown): TeamPick[] | null {
  if (!Array.isArray(v)) return null
  const team = v.flatMap((p: unknown) => {
    const q = readPick(p)
    return q ? [q] : []
  })
  return team.length === v.length ? team : null
}

/**
 * The database's rows read back: a row it can't read is left out. Clocks are the database's, put on this device's
 * (`now`), so a device with the wrong time still counts down right.
 */
export function readBoutRows(value: unknown, now = Date.now()): BoutRow[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((r: Record<string, unknown>): BoutRow[] => {
    const aTeam = readTeam(r?.a_team)
    const status = STATUSES.find((s) => s === r?.status)
    if (!r || typeof r.id !== 'string' || typeof r.a !== 'string' || typeof r.b !== 'string' || !aTeam || !status) return []
    const rounds = Array.isArray(r.rounds)
      ? r.rounds.map((x: unknown) => (Array.isArray(x) ? ([readTurn(x[0]), readTurn(x[1])] as const) : ([null, null] as const)))
      : []
    return [
      {
        id: r.id,
        a: r.a,
        b: r.b,
        aTeam,
        bTeam: readTeam(r.b_team),
        ranked: r.ranked === true,
        turnS: typeof r.turn_s === 'number' && CLOCK_SECONDS.includes(r.turn_s) ? r.turn_s : TURN_CLOCKS.relaxed,
        status,
        round: typeof r.round === 'number' ? r.round : 1,
        dueAt: typeof r.due_at === 'string' ? Date.parse(r.due_at) + (typeof r.now_at === 'string' ? now - Date.parse(r.now_at) : 0) : 0,
        winner: r.winner === 'a' || r.winner === 'b' ? r.winner : null,
        ended: r.ended === 'won' || r.ended === 'timeout' || r.ended === 'resigned' || r.ended === 'old_rules' ? r.ended : null,
        rounds,
        mine: readTurn(r.mine),
        theirsIn: r.theirs_in === true,
        rules: typeof r.rules === 'number' ? r.rules : 1,
        claim: r.claim === 'a' || r.claim === 'b' ? r.claim : null,
        aIn: r.a_in !== false,
        bIn: r.b_in !== false,
        missed: { a: typeof r.a_missed === 'number' ? r.a_missed : 0, b: typeof r.b_missed === 'number' ? r.b_missed : 0 },
        swing: typeof r.swing === 'number' ? r.swing : null,
        size: r.size === 1 ? 1 : 3,
        even: r.even === true,
        night: typeof r.night === 'string' ? Date.parse(r.night) : null,
      },
    ]
  })
}

/** Where a bout stands for me: my side, the bout replayed, and what's waiting on whom. */
export interface BoutView {
  readonly side: SideId
  readonly bout: Bout | null
  readonly logs: BoutEvent[][]
  /**
   * 'answer': a friend asked me; 'wait': on them; 'go': my turn; 'report': my replay has a winner to tell the
   * database; 'settling': I've said I won, and it stands once they agree or the clock runs out; 'update': fought by rules
   * this build doesn't have; 'done'.
   */
  readonly next: 'answer' | 'wait' | 'go' | 'report' | 'settling' | 'update' | 'done'
}

export function boutView(row: BoutRow, me: string): BoutView | null {
  const side: SideId | null = row.a === me ? 'a' : row.b === me ? 'b' : null
  if (!side) return null
  // asked under rules older than this build's playable ones: closed for both with no result (*_pet_bouts_old_rules.sql)
  if (row.rules < BATTLE_RULES && !PLAYABLE_RULES.includes(row.rules)) return { side, bout: null, logs: [], next: 'done' }
  const newer = !PLAYABLE_RULES.includes(row.rules) || teamProblem(row.aTeam) !== null || (row.bTeam !== null && teamProblem(row.bTeam) !== null)
  if (newer)
    return {
      side,
      bout: null,
      logs: [],
      next: row.status === 'on' || (row.status === 'asked' && side === 'b') ? 'update' : row.status === 'asked' ? 'wait' : 'done',
    }
  if (row.status === 'asked') return { side, bout: null, logs: [], next: side === 'b' ? 'answer' : 'wait' }
  if (!row.bTeam) return { side, bout: null, logs: [], next: row.status === 'on' ? 'wait' : 'done' }
  const luck = row.rules >= LUCK_FROM_RULES ? `bout:${row.id}` : undefined
  const { bout, logs } = replay({ a: row.aTeam, b: row.bTeam, ranked: row.ranked, live: isLiveBout(row), size: row.size, even: row.even }, row.rounds, luck)
  if (row.status !== 'on') return { side, bout, logs, next: 'done' }
  if (bout.winner) return { side, bout, logs, next: row.claim === side ? 'settling' : 'report' }
  return { side, bout, logs, next: row.mine ? 'wait' : 'go' }
}

const clampClean = (c: number): number => Math.min(MAX_CLEAN, Math.max(MIN_CLEAN, c))

/** A bout on a short clock whose round-1 clock is waiting for one side to turn up (pet_bout_here). */
export const waitingToStart = (row: BoutRow): boolean => row.status === 'on' && !(row.aIn && row.bIn)

/** A bout still open under rules too old to play out: it's closed for both riders with no result. */
export const oldRulesBout = (row: BoutRow): boolean => (row.status === 'asked' || row.status === 'on') && row.rules < BATTLE_RULES && !PLAYABLE_RULES.includes(row.rules)

/** Whether a bout is fought on the bike, in the live hall. */
export const isLiveBout = (row: { readonly turnS: number }): boolean => row.turnS === LIVE_TURN_S
