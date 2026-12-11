// Which coaches this build offers. The App Store build leaves out every
// parody of a real person, and the two characters other people own (Shrek,
// Slender Man): App Review can reject caricatures of real people and
// borrowed characters. The Mac app and the web app keep them all. One coach
// comes with a secret, and stays out of the picker until the rider finds it.
import { PACKS, type PersonaPack } from '@core/persona'
import { MOG_SECRET } from '@core/wardrobe'
import { DEFAULT_SETTINGS, type AppSettings } from '@shared/settings'
import { isNative } from '../platform/native'

/** The coaches who parody real people (the Famous faces in the coach picker). */
export const PARODIES: ReadonlySet<string> = new Set(['trump', 'bibi', 'hillary', 'barack', 'charlie-kirk', 'elizabeth-holmes', 'iron-mike', 'eric-andre', 'dj-khaled', 'clav'])

export const HIDDEN_ON_PHONE: ReadonlySet<string> = new Set([...PARODIES, 'shrek', 'slender-man'])

export const personaHidden = (id: string): boolean => isNative() && HIDDEN_ON_PHONE.has(id)

/** The coaches who come with a secret (the rider's found secrets, `settings.wardrobe.secrets`): Clav, with the brainrot set. */
export const SECRET_COACHES: Readonly<Record<string, string>> = { clav: MOG_SECRET }

/** Not offered to this rider: hidden in this build, or behind a secret they haven't found. */
const locked = (id: string, secrets: readonly string[]): boolean => personaHidden(id) || (Object.hasOwn(SECRET_COACHES, id) && !secrets.includes(SECRET_COACHES[id]!))

export const availablePacks = (secrets: readonly string[] = []): readonly PersonaPack[] => PACKS.filter((p) => !locked(p.meta.id, secrets))

/** The settings with a coach this build offers this rider: a hidden or still-secret one becomes the default coach. */
export function withAvailableCoach(s: AppSettings): AppSettings {
  return locked(s.coach.personaId, s.wardrobe.secrets) ? { ...s, coach: { ...s.coach, personaId: DEFAULT_SETTINGS.coach.personaId } } : s
}
