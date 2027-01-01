// Who may climb Everest (Jackson, January 2027): it opens once the mountaineer's outfit has been earned on the Tuskhorn
// Loop, and the whole of it has to be worn there. The summit suit, which opens at the top, is warm enough too, so any
// of its parts stands in for the same part of the outfit.
import type { Look, Slot } from './look'
import { resolveLook, type Outfit } from './outfit'

export const EVEREST_ID = 'everest'
/** How far along its course the summit is, and Base Camp again, m (journeys/data/everest.json; a test keeps them the same). */
export const EVEREST_TOP_M = 12_700
export const EVEREST_BACK_M = 25_400

/** What has to be on, head to toe, with its name on the route's list: the mountaineer's own first. */
export const EVEREST_KIT = [
  { slot: 'helmet', name: 'Helmet', ids: ['helmet.mountaineer', 'helmet.summit'] },
  { slot: 'eyewear', name: 'Glacier goggles', ids: ['eyewear.mountaineer', 'eyewear.summit'] },
  { slot: 'jersey', name: 'Jacket', ids: ['jersey.mountaineer', 'jersey.summit'] },
  { slot: 'back', name: 'Pack, rope and axes', ids: ['back.mountaineer', 'back.summit'] },
  { slot: 'pants', name: 'Trousers and boots', ids: ['pants.mountaineer', 'pants.summit'] },
] as const satisfies readonly { slot: Slot; name: string; ids: readonly [string, string] }[]

export interface EverestStanding {
  /** The mountaineer's outfit has been earned, so the route is open. */
  open: boolean
  kit: { slot: (typeof EVEREST_KIT)[number]['slot']; name: string; on: boolean }[]
  /** Open, and every part is on. */
  ready: boolean
}

export function everestStanding(worn: Outfit, unlocked: ReadonlySet<string>): EverestStanding {
  const open = EVEREST_KIT.every((k) => unlocked.has(k.ids[0]))
  const kit = EVEREST_KIT.map(({ slot, name, ids }) => ({ slot, name, on: (ids as readonly string[]).includes(worn[slot]) }))
  return { open, kit, ready: open && kit.every((k) => k.on) }
}

/** The parts to put on for the climb: only what's missing, so a summit jacket already on stays on. */
export const everestChanges = (s: EverestStanding): Partial<Outfit> =>
  Object.fromEntries(EVEREST_KIT.filter((_, i) => !s.kit[i]!.on).map((k) => [k.slot, k.ids[0]]))

const dressed = new WeakMap<Look, Look>()

/**
 * A look as it's drawn on the mountain: nobody is up there without the whole outfit, so whatever's been changed since
 * Base Camp, or a friend on the same rope never had, is the mountaineer's. The same look in gives the same one back.
 */
export function climbingLook(look: Look): Look {
  const known = dressed.get(look)
  if (known) return known
  const own = resolveLook(Object.fromEntries(EVEREST_KIT.map((k) => [k.slot, k.ids[0]])), look.jersey.base)
  const whole: Look = {
    ...look,
    helmet: look.helmet.shape === 'alpine' ? look.helmet : own.helmet,
    eyewear: look.eyewear.shape === 'alpine' || look.eyewear.shape === 'oxygen' ? look.eyewear : own.eyewear,
    jersey: look.jersey.pattern === 'alpine' || look.jersey.pattern === 'down' ? look.jersey : own.jersey,
    pants: look.pants.pattern === 'alpine' || look.pants.pattern === 'down' ? look.pants : own.pants,
    // the bike stays at home, and so does how one sits on a chariot or a snowmobile
    bike: own.bike,
    back: look.back.kind === 'mountaineer' || look.back.kind === 'summit' ? look.back : own.back,
  }
  dressed.set(look, whole)
  return whole
}
