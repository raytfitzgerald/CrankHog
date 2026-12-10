import { hasBlockedWords } from '../community/filter'

// A pet's name (Ray's call, December 2026: any pet, pigeon to dragon). It goes
// to friends with the avatar, so it's held to Community's word filter like
// everything else riders write.

export const PET_NAME_MAX = 20

/** The name as kept: trimmed, single-spaced. */
export const tidyPetName = (name: string): string => name.trim().replace(/\s+/gu, ' ')

/** What's wrong with a name, in a line for the rider, or null when it's fine (an empty one clears the name). */
export function petNameProblem(name: string): string | null {
  const n = tidyPetName(name)
  if ([...n].length > PET_NAME_MAX) return `Keep it to ${PET_NAME_MAX} characters.`
  if (hasBlockedWords(n)) return "That name has a word Community doesn't allow."
  return null
}
