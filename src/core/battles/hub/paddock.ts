// The paddock behind the Pen (Ray, 25 December 2026: "have a spot to walk around the pen with all your hoggeymon, maybe
// through fen"): a fenced field where every Hoggeymon the rider has caught is out at once, wandering a little round a
// spot of its own, its name over it as you walk up and its level and kind when you talk to it. Fen takes you in, and a
// door at the back of the Pen does too. The team stand nearest the gate; then the rest, highest level first. A rider
// with more than the field holds sees the most it can, and the sign at the gate says how many are in the barn.
import type { Caught, Pen } from '../catching'
import { kindWords, petKind, plainName } from '../pets'
import { levelForXp } from '../xp'
import type { HubPerson } from './kit'

export const PADDOCK_ID = 'hub.paddock'
/** Where the rider comes in, from Fen or the Pen's back door: just inside the gate. */
export const PADDOCK_IN = { map: PADDOCK_ID, x: 17, y: 21, dir: 'up' as const }
export const PADDOCK_W = 36
export const PADDOCK_H = 24

/**
 * Each Hoggeymon's own spot: every fourth tile of open grass across and every third down, the rows staggered, so even
 * wandering a tile toward each other two side by side stay a clear tile apart (a drawing is a tile and a quarter across).
 */
export function paddockSpots(rows: readonly string[], walk: (ch: string) => boolean): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = []
  for (let y = 2; y < rows.length - 3; y += 3)
    for (let x = ((y - 2) / 3) % 2 ? 4 : 2; x < (rows[0]?.length ?? 0) - 2; x += 4) {
      const ch = rows[y]?.[x]
      if (ch === 'g' && walk(ch)) out.push({ x, y })
    }
  // nearest the gate first, so the team (and the strongest) meet the rider coming in
  return out.sort((a, b) => Math.hypot(a.x - PADDOCK_IN.x, a.y - PADDOCK_IN.y) - Math.hypot(b.x - PADDOCK_IN.x, b.y - PADDOCK_IN.y))
}

/** The order they stand in: the team, then highest level first, then the newest. */
export function paddockOrder(pets: readonly Caught[], team: readonly string[]): Caught[] {
  const onTeam = (p: Caught) => {
    const i = team.indexOf(p.uid)
    return i < 0 ? 99 : i
  }
  return [...pets].sort((a, b) => onTeam(a) - onTeam(b) || b.xp - a.xp || b.caughtAt - a.caughtAt)
}

const LINES = [
  'It sniffs your shoes, then your bike, then your shoes again.',
  'It’s found a stick. It isn’t sharing.',
  'It rolls over for a scratch, then remembers it’s meant to be tough.',
  'It watches the gate like a ride might start any minute.',
  'It’s chewing something. You decide not to ask.',
  'It does a lap of you, then sits on your foot.',
]

/**
 * Everyone out in the paddock, as the town's guests (`pet:<uid>`). `tests` are a development build's stand-ins on the
 * team, never caught, out with the rest so the field matches the team (said so when talked to).
 */
export function paddockGuests(
  pen: Pen,
  team: readonly string[],
  rows: readonly string[],
  walk: (ch: string) => boolean,
  now: number,
  tests: readonly Caught[] = [],
): HubPerson[] {
  const spots = paddockSpots(rows, walk)
  const test = new Set(tests.map((p) => p.uid))
  return paddockOrder([...pen.pets, ...tests.filter((p) => !pen.pets.some((q) => q.uid === p.uid))], team)
    .slice(0, spots.length)
    .map((p, i) => {
      const spot = spots[i]!
      const k = petKind(p.kind)
      const lv = levelForXp(p.xp)
      const tired = !!pen.tired?.[p.uid]
      const what = `${plainName(p.name)}, a level ${lv} ${kindWords(p.kind)}${k ? `, ${k.type}` : ''}.`
      const line = test.has(p.uid)
        ? `A test one for this development build, on your team but never caught, so it isn’t in your Pen.${tired ? ' Asleep after a lost fight.' : ''}`
        : tired ? 'Fast asleep in the hay. A ride of twenty minutes or more will wake it.' : team.includes(p.uid) ? 'On your team, and it knows it.' : LINES[(i + Math.floor(now / 86_400_000)) % LINES.length]!
      return {
        id: `pet:${p.uid}`,
        // a tired one lies asleep (the renderer draws `:asleep` lying down with its eyes shut)
        who: `pet:${p.kind}${tired ? ':asleep' : ''}`,
        name: p.name,
        x: spot.x,
        y: spot.y,
        dir: (['down', 'left', 'right', 'up'] as const)[i % 4]!,
        ...(tired ? {} : { wander: 1 }),
        says: `${what} ${line}`,
        action: { k: 'pet', uid: p.uid },
      }
    })
}

/** How many are left in the barn: those the field has no spot for. */
export const inTheBarn = (pen: Pen, rows: readonly string[], walk: (ch: string) => boolean): number => Math.max(0, pen.pets.length - paddockSpots(rows, walk).length)
