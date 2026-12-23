// Trainers in the town (the hub): riders out with their pets, up for a friendly bout. A practice fight is played by
// the same rules as a gym (the trainer's turns are wild pets' rules, `wildTurn`), at the rider's own team's level,
// with nothing to win or lose: no charges spent, no badges, no XP, and nobody tired after. Ids are kept: never rename.

import { newBout, petForBout, type Bout, type BoutEvent, type BoutPet } from './bout'
import { wildTurn } from './catching'
import { playTurns, turnProblem, type TeamPick, type Turn } from './match'
import { petDef } from './pets'
import { clampLevel } from './stats'

export interface Trainer {
  readonly id: string
  readonly name: string
  /** Three pets by kind. */
  readonly team: readonly [string, string, string]
  /** Levels over (or under) the rider's team's average. */
  readonly over: number
  /** Their arena. */
  readonly arena: string
  /** What they say before. */
  readonly says: string
  /** What they say after, won or lost. */
  readonly won: string
  readonly lost: string
}

export const TRAINERS: readonly Trainer[] = [
  {
    id: 'tr.kit',
    name: 'Kit',
    team: ['pet.pigeon', 'pet.dog', 'pet.pigeon'],
    over: -3,
    arena: 'pen',
    says: 'I only do short ones. Sprint, sprint, home.',
    won: 'Told you. Short.',
    lost: 'Fine. Longer next time.',
  },
  {
    id: 'tr.moss',
    name: 'Moss',
    team: ['pet.crab', 'pet.ducks', 'pet.crab'],
    over: -1,
    arena: 'reef',
    says: 'Crabs don’t go round. They go through.',
    won: 'Through.',
    lost: 'Round, then. Noted.',
  },
  {
    id: 'tr.vee',
    name: 'Vee',
    team: ['pet.drone', 'pet.pigeon', 'pet.ufo'],
    over: 0,
    arena: 'neon',
    says: 'Smile. The drone’s filming.',
    won: 'Got that from three angles.',
    lost: 'Deleting that one.',
  },
  {
    id: 'tr.gus',
    name: 'Gus',
    team: ['pet.ducks', 'pet.ghost', 'pet.ducks'],
    over: 1,
    arena: 'forest',
    says: 'Steady does it. Always has.',
    won: 'Steady.',
    lost: 'Too steady. Happens.',
  },
  {
    id: 'tr.ash',
    name: 'Ash',
    team: ['pet.goose', 'pet.geese', 'pet.dog'],
    over: 3,
    arena: 'velodrome',
    says: 'The geese have had a long day. Good luck.',
    won: 'HONK.',
    lost: 'They’ll be talking about this all week.',
  },
]

export const trainerById = (id: string): Trainer | undefined => TRAINERS.find((t) => t.id === id)

/** A practice fight under way. Not kept: walk away and it's gone. */
export interface Practice {
  readonly trainerId: string
  readonly team: readonly TeamPick[]
  readonly turns: readonly Turn[]
}

/** The trainer's level against a team: the team's average, give or take theirs. */
export function practiceLevel(trainer: Trainer, team: readonly TeamPick[]): number {
  const avg = team.reduce((a, t) => a + t.level, 0) / Math.max(1, team.length)
  return clampLevel(Math.round(avg) + trainer.over)
}

export function startPractice(p: Practice): Bout | null {
  const tr = trainerById(p.trainerId)
  if (!tr || p.team.length !== 3) return null
  const pets = (picks: readonly TeamPick[]): BoutPet[] | null => {
    const out: BoutPet[] = []
    for (const t of picks) {
      const def = petDef(t.id, clampLevel(t.level))
      if (!def) return null
      out.push(petForBout(def))
    }
    return out
  }
  const lvl = practiceLevel(tr, p.team)
  const mine = pets(p.team)
  const theirs = pets(tr.team.map((id) => ({ id, level: lvl })))
  return mine && theirs ? newBout(mine, theirs) : null
}

export function replayPractice(p: Practice): { bout: Bout; logs: BoutEvent[][] } | null {
  let bout = startPractice(p)
  if (!bout) return null
  const logs: BoutEvent[][] = []
  for (const t of p.turns) {
    if (bout.winner) break
    const r = playTurns(bout, t, wildTurn(bout))
    bout = r.bout
    logs.push(r.log)
  }
  return { bout, logs }
}

/** A turn in a practice fight: no bank, so every move a pet knows can be used while it has the Grit. */
export function takePracticeTurn(p: Practice, turn: Turn): { practice: Practice; problem: string | null } {
  const r = replayPractice(p)
  if (!r) return { practice: p, problem: 'No fight on.' }
  const problem = turnProblem(r.bout, 'a', turn)
  return problem ? { practice: p, problem } : { practice: { ...p, turns: [...p.turns, turn] }, problem: null }
}
