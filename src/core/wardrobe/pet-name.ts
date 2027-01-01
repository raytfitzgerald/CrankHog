import { hasBlockedWords } from '../community/filter'
import type { PetKind } from './look'

// A pet's name (Ray's call, December 2026: any pet, pigeon to dragon). It stays
// on the rider's own devices (never on the avatar card friends get), and is
// held to Community's word filter anyway, like everything else riders write.

export const PET_NAME_MAX = 20

/** The name as kept: no invisible or direction-changing characters, trimmed, single-spaced. */
export const tidyPetName = (name: string): string =>
  name
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/gu, '')
    .trim()
    .replace(/\s+/gu, ' ')

/** How each pet is called: what you name ("Name your goose"), and a named one ("Gus the goose", "Gus and the gang"). */
const WORDS: Record<Exclude<PetKind, 'none'>, { noun: string; called?: (name: string) => string }> = {
  pigeon: { noun: 'pigeon' },
  dog: { noun: 'sausage dog' },
  crab: { noun: 'crab' },
  goose: { noun: 'goose' },
  ducks: { noun: 'mother duck', called: (n) => `${n} and the ducklings` },
  drone: { noun: 'drone' },
  ghost: { noun: 'ghost' },
  hatchling: { noun: 'hatchling' },
  ufo: { noun: 'UFO' },
  drake: { noun: 'drake' },
  geese: { noun: 'lead goose', called: (n) => `${n} and the gang` },
  dragon: { noun: 'dragon' },
  elder: { noun: 'elder dragon' },
  phoenix: { noun: 'phoenix' },
  shark: { noun: 'shark' },
  croc: { noun: 'crocodile' },
  orca: { noun: 'orca' },
  sandworm: { noun: 'sandworm' },
}
const kindOf = (id: string): Exclude<PetKind, 'none'> | null => {
  const k = id.replace(/^pet\./u, '')
  return k in WORDS ? (k as Exclude<PetKind, 'none'>) : null
}

/** What the rider names, for "Name your …". */
export function petNoun(id: string): string {
  const k = kindOf(id)
  return k ? WORDS[k].noun : 'pet'
}

/** A named pet, as it's said: "Smaug the dragon", "Gus the UFO", "Gus and the ducklings". */
export function petCalled(id: string, name: string): string {
  const k = kindOf(id)
  if (!k) return name
  const w = WORDS[k]
  return w.called ? w.called(name) : `${name} the ${w.noun}`
}

/** What's wrong with a name, in a line for the rider, or null when it's fine (an empty one clears the name). */
export function petNameProblem(name: string): string | null {
  const n = tidyPetName(name)
  if ([...n].length > PET_NAME_MAX) return `Keep it to ${PET_NAME_MAX} characters.`
  if (hasBlockedWords(n)) return "That name has a word Community doesn't allow."
  return null
}
