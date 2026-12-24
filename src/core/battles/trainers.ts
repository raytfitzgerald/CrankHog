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
  }, // out on the roads between the towns (December 2026: a far bigger town), harder the further out
  {
    id: 'tr.pip',
    name: 'Pip',
    team: ['pet.pigeon', 'pet.pigeon', 'pet.pigeon'],
    over: -2,
    arena: 'pen',
    says: 'Three pigeons. Same pigeon? You’ll never know.',
    won: 'Coo.',
    lost: 'They flew off anyway.',
  },
  {
    id: 'tr.dell',
    name: 'Dell',
    team: ['pet.dog', 'pet.crab', 'pet.dog'],
    over: -1,
    arena: 'canyon',
    says: 'Just got my first clipless pedals. Fell over twice getting here.',
    won: 'Three times now. Worth it.',
    lost: 'Four times. Not worth it.',
  },
  {
    id: 'tr.juno',
    name: 'Juno',
    team: ['pet.goose', 'pet.pigeon', 'pet.goose'],
    over: 0,
    arena: 'velodrome',
    says: 'I do Spoke Lane every morning. Every single morning.',
    won: 'Every morning, that’s why.',
    lost: 'Tomorrow morning, then.',
  },
  {
    id: 'tr.hollis',
    name: 'Hollis',
    team: ['pet.ducks', 'pet.crab', 'pet.ducks'],
    over: 1,
    arena: 'reef',
    says: 'Ducks float. Crabs sink. Between them they cover it.',
    won: 'Covered.',
    lost: 'Something in the middle got me.',
  },
  {
    id: 'tr.marlo',
    name: 'Marlo',
    team: ['pet.crab', 'pet.crab', 'pet.ghost'],
    over: 1,
    arena: 'reef',
    says: 'Mind the nets. And the crabs. Mostly the crabs.',
    won: 'Told you about the crabs.',
    lost: 'The crabs forgive you. I don’t.',
  },
  {
    id: 'tr.sunny',
    name: 'Sunny',
    team: ['pet.drone', 'pet.dog', 'pet.pigeon'],
    over: 2,
    arena: 'neon',
    says: 'My power meter says I’m on fire today.',
    won: 'Meter was right.',
    lost: 'Recalibrating.',
  },
  {
    id: 'tr.bram',
    name: 'Bram',
    team: ['pet.ghost', 'pet.ducks', 'pet.ghost'],
    over: 2,
    arena: 'forest',
    says: 'The pines go on for ever up here. So do I.',
    won: 'For ever.',
    lost: 'Well. Nearly for ever.',
  },
  {
    id: 'tr.tess',
    name: 'Tess',
    team: ['pet.hatchling', 'pet.crab', 'pet.drake'],
    over: 3,
    arena: 'volcano',
    says: 'Climbed this pass eleven times this week. You?',
    won: 'Twelve.',
    lost: 'I’ll do it again to forget that.',
  },
  {
    id: 'tr.cole',
    name: 'Cole',
    team: ['pet.ufo', 'pet.drone', 'pet.ufo'],
    over: 3,
    arena: 'neon',
    says: 'They’re not lights in the sky. They’re mine.',
    won: 'Beamed up.',
    lost: 'Back to the mothership.',
  },
  {
    id: 'tr.fern',
    name: 'Fern',
    team: ['pet.geese', 'pet.goose', 'pet.dog'],
    over: 4,
    arena: 'ice',
    says: 'Out on the salt you can see a goose coming for miles. Doesn’t help.',
    won: 'Didn’t help, did it.',
    lost: 'The geese are furious with me.',
  },
  {
    id: 'tr.rowan',
    name: 'Rowan',
    team: ['pet.drake', 'pet.ghost', 'pet.drake'],
    over: 5,
    arena: 'summit',
    says: 'The Warden sent me down to see who’s coming. You, apparently.',
    won: 'Go home.',
    lost: 'Fine. Go up.',
  },
  {
    id: 'tr.quill',
    name: 'Quill',
    team: ['pet.dragon', 'pet.hatchling', 'pet.drake'],
    over: 6,
    arena: 'summit',
    says: 'Last bend before the top. Nobody gets round it fresh.',
    won: 'Nobody.',
    lost: 'Somebody, then.',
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
