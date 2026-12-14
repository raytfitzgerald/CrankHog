import { createStore, useStore } from 'zustand'
import { BRAND_COLORS } from '@shared/brand'
import { CATALOG, computeUnlocks, DEFAULT_OUTFIT, EXTRA_SLOTS, resolveLook, withPetFed, withPetHat, type BodyLook, type Look, type Outfit, type PetHatKind, type Unlocks } from '@core/wardrobe'
import type { AppSettings } from '@shared/settings'
import type { UnlockData } from './unlock-data'

// The rider's wardrobe as the app sees it right now: what's open, what they
// wear, and how many unlocks they haven't looked at yet. Kept up to date by
// <WardrobeSync /> at the root; the ride views read `look` (the Pixel Road
// every frame, so it never waits on React).

/** The accent an item that asks for one takes: Stayer Blue, the Pixel Road rider's own jersey. */
export const WARDROBE_ACCENT = BRAND_COLORS.stayer

export interface WardrobeState {
  /** Null until the database has been read. */
  data: UnlockData | null
  unlocks: Unlocks
  worn: Outfit
  look: Look
  /** Unlocked items, free ones aside, the rider hasn't seen on the Wardrobe page. */
  fresh: readonly string[]
}

const FREE = new Set(CATALOG.filter((i) => i.unlock.kind === 'free').map((i) => i.id))

export const freshUnlocks = (unlocks: Unlocks, seen: readonly string[]): string[] =>
  CATALOG.filter((i) => unlocks.unlocked.has(i.id) && !FREE.has(i.id) && !seen.includes(i.id)).map((i) => i.id)

const START_UNLOCKS = computeUnlocks({ rides: [], achievements: new Set(), journeysFinished: 0, secrets: [] })

export const wardrobeStore = createStore<WardrobeState>(() => ({
  data: null,
  unlocks: START_UNLOCKS,
  worn: DEFAULT_OUTFIT,
  look: resolveLook(DEFAULT_OUTFIT, WARDROBE_ACCENT),
  fresh: [],
}))

export function useWardrobe<T>(selector: (s: WardrobeState) => T): T {
  return useStore(wardrobeStore, selector)
}

/** What the rider chose in every slot: the outfit's first four, and the slots kept as fields of their own. */
export function chosenOutfit(w: AppSettings['wardrobe']): Partial<Outfit> {
  return { ...w.outfit, eyewear: w.eyewear, ...Object.fromEntries(EXTRA_SLOTS.map((s) => [s, w[s]])) }
}

/** What the look wears over the outfit, kept apart from it: the pet's hat from the shop, every pet's treats, a friend's mustache. */
export interface Dressing {
  petHat: PetHatKind | null
  petFed: Readonly<Record<string, number>> | undefined
  mustache: boolean
}

/**
 * The look for an outfit, as the rider is seen in it: the minutes trained (the ducklings, the beard, the egg's crack), the
 * pet in its hat and at the size its treats have made it, and a mustache while one's on. WardrobeSync's real look, and
 * the Trough's with something tried on, so a try-on never drops what the rider really has.
 */
export function dressedLook(outfit: Outfit, body: BodyLook, minutes: number, d: Dressing): Look {
  const hatted = withPetHat(resolveLook(outfit, WARDROBE_ACCENT, body, minutes), d.petHat)
  // as big as its treats have made it
  const fed = withPetFed(hatted, hatted.pet.kind === 'none' ? 0 : (d.petFed?.[hatted.pet.kind] ?? 0))
  return d.mustache ? { ...fed, mustache: true } : fed
}
