// How each of the Hogbucks shop's bikes is ridden, for everything that draws
// one (the Pixel Road, 3D and the avatar): whether the rider can stand on the
// pedals, where a pet rides, and which pets are small enough to. What they
// look like is each renderer's; this is only what they agree on.
import type { BikeLook, Look, PetKind, ShopFrame } from './look'

type Frame = BikeLook['frame']

export const SHOP_FRAMES: readonly ShopFrame[] = ['penny', 'tandem', 'bmx', 'cruiser', 'recumbent', 'unicycle', 'cart', 'bigwheel', 'gold']

export const isShopFrame = (f: Frame): f is ShopFrame => (SHOP_FRAMES as readonly string[]).includes(f)

/**
 * Whether the rider can get out of the saddle on it: not lying back, sitting in a trolley or on a trike, perched over a
 * penny-farthing's hub or a unicycle's, or on a beach cruiser, which nobody stands up on.
 */
const SEATED_ONLY: ReadonlySet<Frame> = new Set(['penny', 'recumbent', 'unicycle', 'cart', 'bigwheel', 'cruiser'])
export const canStand = (f: Frame): boolean => !SEATED_ONLY.has(f)

/** Bikes with somewhere for a pet to ride: the tandem's back seat, the cruiser's basket. */
export const carriesPet = (f: Frame): boolean => f === 'tandem' || f === 'cruiser'

/**
 * Pets that ride along when there's a seat for them: the walkers and the ghost. The flyers keep flying, and the
 * hatchling keeps hopping behind in its shell. The ducks' and the geese's first rides; the ducklings and the other two
 * geese walk on behind.
 */
export const RIDING_PETS: ReadonlySet<PetKind> = new Set<PetKind>(['pigeon', 'dog', 'crab', 'goose', 'ducks', 'geese', 'ghost', 'shark'])

/** Whether the look's pet rides on its bike rather than walking or flying behind. */
export const petRides = (look: Pick<Look, 'bike' | 'pet'>): boolean => carriesPet(look.bike.frame) && RIDING_PETS.has(look.pet.kind)

/** The cruiser's basket carries a baguette when no pet rides in it. */
export const carriesBaguette = (look: Pick<Look, 'bike' | 'pet'>): boolean => look.bike.frame === 'cruiser' && !petRides(look)

/** Bikes whose front wheel the cranks turn directly: once round for every pedal stroke. */
export const directDrive = (f: Frame): boolean => f === 'penny' || f === 'unicycle' || f === 'bigwheel'

/** The Big Wheel's front wheel blurs over this cadence, rpm. */
export const BLUR_RPM = 100

/**
 * The BMX's bunny hop at the top of a climb: how far before the crest it leaves the road and after it lands, m, and
 * how steep the climb up to it has to be, %. On the Wardrobe (and the avatar) it hops every `PREVIEW_HOP_S` instead.
 */
export const HOP = { m: 3.2, climbPct: 2, previewS: 3.5, airS: 0.5 } as const

/**
 * How high the BMX is off the road, as a share of the hop's height, at distance `m` along a road whose grade (%) at a
 * distance is `grade`: a smooth arc over each crest that a climb leads up to, 0 everywhere else.
 */
export function hopAt(m: number, grade: (m: number) => number): number {
  const half = HOP.m / 2
  // over the top somewhere in the window: still climbing into it, level or falling out of it
  if (!(grade(m - half) > 0 && grade(m + half) <= 0)) return 0
  // and a real climb up to it in the 40 m before, not a ripple
  let climbed = false
  for (let d = 4; d <= 40 && !climbed; d += 4) climbed = grade(m - half - d) >= HOP.climbPct
  if (!climbed) return 0
  // the crest: where the grade comes down through zero, found by halving the window
  let lo = m - half
  let hi = m + half
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) / 2
    if (grade(mid) > 0) lo = mid
    else hi = mid
  }
  const crest = (lo + hi) / 2
  const u = (m - crest) / HOP.m + 0.5
  return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u)
}

/** The hop on a loop off the bike, at `s` seconds: up for `HOP.airS` every `HOP.previewS`. */
export function previewHop(s: number): number {
  const u = (s % HOP.previewS) / HOP.airS
  return u >= 1 ? 0 : Math.sin(Math.PI * u)
}
