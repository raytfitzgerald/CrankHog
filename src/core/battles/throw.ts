// Throwing a Hog ball (Ray, 25 December 2026, "yes please" to the games' way): a ball can be thrown at any time in a
// wild fight, and whether it holds is a chance. The more of its Legs the wild one has lost the better, about three
// times better nearly beaten than fresh; its rarity sets how good, from about 90 % for a nearly beaten common one to
// 40 % for a legendary (never the games' 1 or 2 %, as a ball costs Hogbucks earned riding). Slowed or weakened by the
// rider's moves, it's a little easier, the nearest the fights have to the games' sleep. A miss spends the ball and the
// rider's turn: the wild one has its go as if the rider rested. Knocked out, it can't be caught, and one fight is the
// one chance at a find (catching.ts). Nothing random: the roll comes from the encounter, so every device and
// every retry of the same throw comes out alike.
import { activePet, type Bout, type BoutEvent } from './bout'
import { isOpen, keepCaught, penWithCaught, streamOf, takeWildTurn, replayWild, type Caught, type Encounter, type Pen } from './catching'
import { FEAT_PETS } from './dex/text-feats'
import type { Rarity } from './habitats'
import { ROAMERS } from './roamers'

/** The chance a ball holds on a nearly beaten one, by rarity. */
export const CATCH_TOP: Readonly<Record<Rarity, number>> = { c: 0.9, u: 0.8, r: 0.66, e: 0.52, l: 0.4 }
/** How much easier slowed or weakened makes it, and the most any throw can be. */
export const CATCH_DEBUFF = 1.15
export const CATCH_MAX = 0.95

const RARITY = new Map<string, Rarity>([...ROAMERS.map((r) => [r.id, r.rarity] as const), ...FEAT_PETS.map((p) => [p.id, p.rarity] as const)])

/** A kind's rarity for catching: its roaming or feat rarity, else uncommon. */
export const rarityOf = (kind: string): Rarity => RARITY.get(kind) ?? 'u'

/** The share of its Legs the wild one has lost, 0 fresh to 1 all but beaten. */
export function legsLost(bout: Bout): number {
  const w = activePet(bout.b)
  if (!w || w.stats.legs <= 0) return 0
  return Math.min(1, Math.max(0, 1 - w.legs / w.stats.legs))
}

/** Whether the rider's moves have it slowed or weakened. */
export const weakened = (bout: Bout): boolean => bout.b.mods.snapDown > 0 || bout.b.mods.punchDown > 0

/** The chance a ball thrown now holds. */
export function catchChance(bout: Bout, kind: string): number {
  const base = CATCH_TOP[rarityOf(kind)] * ((1 + 2 * legsLost(bout)) / 3)
  return Math.min(CATCH_MAX, base * (weakened(bout) ? CATCH_DEBUFF : 1))
}

/** The chance in words for the box: "About 1 in 2". */
export function chanceWords(p: number): string {
  if (p >= 0.9) return 'Almost certain'
  if (p >= 0.7) return 'Good'
  if (p >= 0.45) return 'About even'
  if (p >= 0.25) return 'Not great'
  return 'Long shot'
}

/** The ball key for this throw: once per throw, whatever device or retry spends it. */
export const throwKey = (e: Encounter): string =>
  `ball-${[...e.rideId]
    .filter((c) => /[A-Za-z0-9-]/.test(c))
    .join('')
    .slice(-40)}-${e.knocked ?? 0}-${e.turns.length}${fightTag(e)}`.padEnd(8, '0')

/** Which fight with it this is, past the first: keys and rolls from before fights were counted stay as they were. */
const fightTag = (e: Encounter): string => (e.fights ? `-f${e.fights}` : '')

/** Why a ball can't be thrown now, or null. */
export function throwProblem(e: Encounter | undefined, now: number): string | null {
  if (!e) return 'Nothing to throw at.'
  if (e.state === 'caught') return 'Already in your pen.'
  if (!isOpen(e, now)) return 'It has wandered off.'
  if (e.state === 'won') return null
  if (!e.team.length || !replayWild(e)) return 'Start the fight first.'
  return null
}

export interface Throw {
  readonly pen: Pen
  /** In the pen now, or null for a miss. */
  readonly caught: Caught | null
  readonly chance: number
  /** The wild one's go after a miss, for the arena. */
  readonly log: BoutEvent[]
  /** The miss let it beat the team (tire them as any lost fight). */
  readonly lost: boolean
  readonly problem: string | null
}

/** A Hog ball thrown at the wild one in `rideId`'s encounter (the caller spends the ball, by throwKey, first). */
export function throwBall(held: Pen, rideId: string, now: number): Throw {
  // the ball in the air (catching.ts ballHeld) lands now, whichever way it goes
  const pen: Pen = { ...held, encounters: held.encounters.map((x) => (x.rideId === rideId && x.ballHeld ? (({ ballHeld: _b, ...rest }) => rest)(x) : x)) }
  const e = pen.encounters.find((x) => x.rideId === rideId)
  const problem = throwProblem(e, now)
  if (problem || !e) return { pen, caught: null, chance: 0, log: [], lost: false, problem: problem ?? 'Nothing to throw at.' }
  // beaten before throws came in, a ball keeps it as it did then
  if (e.state === 'won') {
    const k = keepCaught(pen, rideId, now)
    return { pen: k.pen, caught: k.caught, chance: 1, log: [], lost: false, problem: k.problem }
  }
  const replay = replayWild(e)!
  const chance = catchChance(replay.bout, e.kind)
  const roll = streamOf(`${rideId}|ball|${e.knocked ?? 0}|${e.turns.length}${fightTag(e)}`)()
  if (roll < chance) {
    const k = penWithCaught(pen, e, now)
    return { pen: k.pen, caught: k.caught, chance, log: [], lost: false, problem: null }
  }
  // a miss: the rider's turn is gone, and the wild one has its go
  const r = takeWildTurn(e, { kind: 'rest' }, {}, now)
  if (r.problem) return { pen, caught: null, chance, log: [], lost: false, problem: r.problem }
  const encounter = r.lost ? r.encounter : { ...r.encounter, throws: [...(e.throws ?? []), e.turns.length] }
  return {
    pen: { ...pen, encounters: pen.encounters.map((x) => (x.rideId === rideId ? encounter : x)) },
    caught: null,
    chance,
    log: r.log,
    lost: r.lost,
    problem: null,
  }
}
