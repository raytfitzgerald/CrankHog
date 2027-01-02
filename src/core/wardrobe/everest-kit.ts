// Who may climb Everest (Jackson, January 2027): it opens once the mountaineer's outfit has been earned on the Tuskhorn
// Loop, and the whole of it has to be worn there. The summit suit, which opens at the top, is warm enough too, so any
// of its parts stands in for the same part of the outfit.
import { itemById } from './catalog'
import type { Look, Slot } from './look'
import { resolveLook, type Outfit } from './outfit'

export const EVEREST_ID = 'everest'
/** How far along its course the summit is, and Base Camp again, m (journeys/data/everest.json; a test keeps them the same). */
export const EVEREST_TOP_M = 12_700
export const EVEREST_BACK_M = 25_400

/** What has to be on, head to toe: the mountaineer's own first, then the summit suit's. */
export const EVEREST_KIT = [
  { slot: 'helmet', ids: ['helmet.mountaineer', 'helmet.summit'] },
  { slot: 'eyewear', ids: ['eyewear.mountaineer', 'eyewear.summit'] },
  { slot: 'jersey', ids: ['jersey.mountaineer', 'jersey.summit'] },
  { slot: 'back', ids: ['back.mountaineer', 'back.summit'] },
  { slot: 'pants', ids: ['pants.mountaineer', 'pants.summit'] },
] as const satisfies readonly { slot: Slot; ids: readonly [string, string] }[]

export interface EverestStanding {
  /** The mountaineer's outfit has been earned, so the route is open. */
  open: boolean
  /** Each part by the name it has in the Locker: the one that's on, else the mountaineer's. */
  kit: { slot: (typeof EVEREST_KIT)[number]['slot']; name: string; on: boolean }[]
  /** Open, and every part is on. */
  ready: boolean
}

export function everestStanding(worn: Outfit, unlocked: ReadonlySet<string>): EverestStanding {
  const open = EVEREST_KIT.every((k) => unlocked.has(k.ids[0]))
  const kit = EVEREST_KIT.map(({ slot, ids }) => {
    const on = (ids as readonly string[]).includes(worn[slot])
    return { slot, name: itemById(on ? worn[slot] : ids[0])!.name, on }
  })
  return { open, kit, ready: open && kit.every((k) => k.on) }
}

/** What's keeping the rider off the mountain once it's open, in words: "Your climbing helmet is off." Null when nothing is. */
export function everestOff(s: EverestStanding): string | null {
  const off = s.kit.filter((k) => !k.on).map((k) => k.name.toLowerCase())
  if (off.length === 0) return null
  if (off.length === s.kit.length) return 'Your mountaineer’s outfit is off.'
  const list = off.length === 1 ? off[0]! : `${off.slice(0, -1).join(', ')} and ${off.at(-1)}`
  return `Your ${list} ${off.length > 1 || /s$/.test(list) ? 'are' : 'is'} off.`
}

/** The two outfits for the mountain, whole, for putting one on in one go. */
export const EVEREST_SETS = [
  { name: 'mountaineer’s outfit', ids: EVEREST_KIT.map((k) => k.ids[0]) },
  { name: 'summit suit', ids: EVEREST_KIT.map((k) => k.ids[1]) },
] as const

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
    eyewear: look.eyewear.shape === 'oxygen' ? look.eyewear : { ...(look.eyewear.shape === 'alpine' ? look.eyewear : own.eyewear), climb: true },
    jersey: look.jersey.pattern === 'alpine' || look.jersey.pattern === 'down' ? look.jersey : own.jersey,
    pants: look.pants.pattern === 'alpine' || look.pants.pattern === 'down' ? look.pants : own.pants,
    // the bike stays at home, and so does how one sits on a chariot or a snowmobile
    bike: own.bike,
    back: look.back.kind === 'mountaineer' || look.back.kind === 'summit' ? look.back : own.back,
  }
  dressed.set(look, whole)
  return whole
}
