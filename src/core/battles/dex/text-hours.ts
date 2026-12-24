// The five Hoggeymon that hours of riding bring (Ray, 24 December 2026: "the coolest ones should be the hardest to find
// or achieve"). They're never met on the map: each comes once, when a rider's hours reach it. Ids are save keys.

import type { BattleType } from '../types'

export interface HoursPet {
  readonly id: string
  readonly name: string
  readonly type: BattleType
  /** The hours of riding that bring it. */
  readonly hours: number
  /** Its four base stats added up (the Elder dragon's are 540). */
  readonly total: number
  readonly blurb: string
}

export const HOURS_PETS: readonly HoursPet[] = [
  {
    id: 'pet.firstlight',
    name: 'Firstlight',
    type: 'spin',
    hours: 5,
    total: 500,
    blurb: 'It has been following you since your first ride. It wanted to be sure you meant it.',
  },
  {
    id: 'pet.galecrest',
    name: 'Galecrest',
    type: 'sprint',
    hours: 25,
    total: 510,
    blurb: 'Every tailwind you ever thanked was this. Every headwind too. It was training you.',
  },
  {
    id: 'pet.centurion',
    name: 'Centurion',
    type: 'climb',
    hours: 100,
    total: 525,
    blurb: 'A hundred hours, a hundred teeth. It kneels to nobody and it has just knelt to you.',
  },
  {
    id: 'pet.longroad',
    name: 'The Long Road',
    type: 'diesel',
    hours: 250,
    total: 540,
    blurb: 'You thought you were riding on it. It thought it was carrying you. You were both right.',
  },
  {
    id: 'pet.perpetua',
    name: 'Perpetua',
    type: 'spin',
    hours: 500,
    total: 560,
    blurb: 'The first wheel ever turned has never stopped. It has seen every kilometre you rode, and it came to say so.',
  },
]
