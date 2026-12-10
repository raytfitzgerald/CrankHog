import { SKIN, type BodyLook } from './look'

// The rider's own body, chosen on the Wardrobe page and never earned: sex,
// skin and hair. Settings and the avatar friends see keep the ids below, so
// they're kept forever once shipped; the colours can change.

export type Sex = BodyLook['sex']

export interface BodyChoice {
  /** Null follows the sex on the athlete profile (Settings → Profile), and male where that's unset. */
  sex: Sex | null
  skin: string
  hair: string
}

export interface Swatch {
  id: string
  name: string
  colour: string
}

/** Skin, light to deep. The third is the Pixel Road rider's own, so the default rider is drawn as always. */
export const SKIN_TONES: readonly Swatch[] = [
  { id: 'porcelain', name: 'Porcelain', colour: '#f6d7c3' },
  { id: 'fair', name: 'Fair', colour: '#f1c6a6' },
  { id: 'peach', name: 'Peach', colour: SKIN },
  { id: 'tan', name: 'Tan', colour: '#d9a066' },
  { id: 'olive', name: 'Olive', colour: '#c08a5a' },
  { id: 'brown', name: 'Brown', colour: '#a8754f' },
  { id: 'umber', name: 'Umber', colour: '#7d5032' },
  { id: 'deep', name: 'Deep', colour: '#5a3520' },
]

export const HAIR_COLOURS: readonly Swatch[] = [
  { id: 'black', name: 'Black', colour: '#1d1a18' },
  { id: 'dark-brown', name: 'Dark brown', colour: '#3b2518' },
  { id: 'brown', name: 'Brown', colour: '#6b4226' },
  { id: 'auburn', name: 'Auburn', colour: '#8a3b1e' },
  { id: 'blonde', name: 'Blonde', colour: '#d8b25a' },
  { id: 'grey', name: 'Grey', colour: '#a7a29a' },
  { id: 'white', name: 'White', colour: '#ebe7df' },
]

export const DEFAULT_BODY_CHOICE: BodyChoice = { sex: null, skin: 'peach', hair: 'dark-brown' }

/** The default rider's body: what every renderer drew before bodies could be chosen. */
export const DEFAULT_BODY: BodyLook = { sex: 'male', skin: SKIN, hair: '#3b2518' }

const pick = (list: readonly Swatch[], id: string | null | undefined, fallback: string): string => (list.find((s) => s.id === id) ?? list.find((s) => s.id === fallback)!).colour

/** The body to draw for a choice; an id this version doesn't know is its default. `profileSex` fills in a sex left to the profile. */
export function resolveBody(choice: Partial<BodyChoice> | null | undefined, profileSex: Sex | null = null): BodyLook {
  const sex = choice?.sex === 'male' || choice?.sex === 'female' ? choice.sex : (profileSex ?? 'male')
  return { sex, skin: pick(SKIN_TONES, choice?.skin, DEFAULT_BODY_CHOICE.skin), hair: pick(HAIR_COLOURS, choice?.hair, DEFAULT_BODY_CHOICE.hair) }
}
