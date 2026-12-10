import { cleanText } from '../community/filter'
import { HAIR_COLOURS, PET_NAME_MAX, resolveBody, resolveLook, SKIN_TONES, SLOTS, tidyPetName, type BodyLook, type Look, type Outfit, type Sex } from '../wardrobe'

// The avatar as friends get it: what the rider wears and their body, as the
// ids the wardrobe keeps (never colours, and no words but the pet's name, held
// to the word filter both ways), so a friend's app draws it
// from its own catalogue. An id that app doesn't know yet (a newer item) is
// worn as that slot's default there. Put up with the profile; read back on a
// friend's profile page and with their waves.

export interface AvatarCard {
  v: 1
  outfit: Partial<Outfit>
  /** The worn pet's name, when the rider gave it one (masked by the word filter on the way in, and on the way out). */
  petName?: string
  sex: Sex
  skin: string
  hair: string
}

const ID = /^[a-z0-9.-]{1,40}$/

/** The card for what the rider wears now; `sex` is already settled (their choice, else their profile's). */
export function avatarCard(worn: Outfit, body: { sex: Sex; skin: string; hair: string }, petName?: string): AvatarCard {
  const name = petName ? cleanText(tidyPetName(petName)).slice(0, PET_NAME_MAX) : ''
  return { v: 1, outfit: { ...worn }, sex: body.sex, skin: body.skin, hair: body.hair, ...(name && worn.pet !== 'pet.none' ? { petName: name } : {}) }
}

/** A card as it comes back from the cloud: anything that isn't one is null, and odd fields are dropped one by one. */
export function readAvatar(raw: unknown): AvatarCard | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  // a later version's card still has the fields this one knows: read those, so a friend on a newer app isn't drawn
  // as the default rider
  if (typeof r.v !== 'number' || !(r.v >= 1)) return null
  const outfit: Partial<Outfit> = {}
  const o = r.outfit && typeof r.outfit === 'object' && !Array.isArray(r.outfit) ? (r.outfit as Record<string, unknown>) : {}
  for (const s of SLOTS) {
    const id = o[s]
    if (typeof id === 'string' && ID.test(id)) outfit[s] = id
  }
  const known = (list: readonly { id: string }[], v: unknown, fallback: string) => (typeof v === 'string' && list.some((x) => x.id === v) ? v : fallback)
  const petName = typeof r.petName === 'string' ? cleanText(tidyPetName(r.petName)).slice(0, PET_NAME_MAX) : ''
  return {
    v: 1,
    outfit,
    sex: r.sex === 'female' ? 'female' : 'male',
    skin: known(SKIN_TONES, r.skin, 'peach'),
    hair: known(HAIR_COLOURS, r.hair, 'dark-brown'),
    ...(petName ? { petName } : {}),
  }
}

export const cardBody = (card: AvatarCard): BodyLook => resolveBody({ sex: card.sex, skin: card.skin, hair: card.hair })

/** The look to draw for a card (the default rider when there's none). */
export function cardLook(card: AvatarCard | null, accent: string): Look {
  return card ? resolveLook(card.outfit, accent, cardBody(card)) : resolveLook({}, accent)
}
