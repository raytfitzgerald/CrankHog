// A year of four riders (new, 3 h a week, 10 h a week, and a longtime rider with 400 h behind them), week by week, to
// check the power plan (power.ts), with every Hoggeymon evolving as soon as it can: more riding always means a stronger team, a feat's Hoggeymon is never worse than
// the best the rider could find on the map, and the road guards still put up a fight when a rider first reaches them.
import { describe, expect, it } from 'vitest'
import { AREAS, reachable } from './areas'
import type { Caught } from './catching'
import { FEAT_PETS } from './dex/text-feats'
import { evolutionOf } from './evolve'
import { featJoinLevel, grownPowerAt, HOURS_MILESTONES, HOURS_IDS, hoursJoinLevel, mapJoinLevel, rideXpFactor } from './power'
import { FEAT_KINDS, petKind } from './pets'
import { ROAMERS } from './roamers'
import { statsAt } from './stats'
import { GUARDS } from './trainers'
import { levelForXp, xpForLevel } from './xp'

const power = (id: string, level: number) => {
  const k = petKind(id)!
  const s = statsAt(k.base, level, k.unlockMin)
  return s.legs + s.punch + s.guard + s.snap
}
const teamPower = (pets: readonly Caught[]) =>
  pets
    .map((p) => power(p.kind, levelForXp(p.xp)))
    .sort((a, b) => b - a)
    .slice(0, 3)
    .reduce((a, b) => a + b, 0)
const guards = GUARDS
const guardPower = (id: string) => {
  const g = guards.find((t) => t.id === id)!
  return g.team.reduce((a, k) => a + power(k, g.level!), 0)
}

interface Rider {
  name: string
  perWeek: number
  before: number
}
const RIDERS: Rider[] = [
  { name: 'new, 1 h a week', perWeek: 1, before: 0 },
  { name: '3 h a week', perWeek: 3, before: 0 },
  { name: '10 h a week', perWeek: 10, before: 0 },
  { name: 'longtime, 6 h a week', perWeek: 6, before: 400 },
]

/** The strongest map find a rider could catch now: the strongest roamer of every area they can reach, joined as power.ts joins it. */
function bestMapFind(pets: readonly Caught[], beaten: readonly string[], upTo: string = 'clrue'): number {
  const order = ['c', 'u', 'r', 'e', 'l']
  let best = 0
  for (const a of AREAS) {
    if (!reachable(a, beaten)) continue
    for (const r of ROAMERS) {
      if (order.indexOf(r.rarity) > order.indexOf(upTo)) continue
      const lo = Math.max(r.levels[0], a.levels[0])
      const hi = Math.min(r.levels[1], a.levels[1])
      if (lo > hi) continue
      best = Math.max(best, grownPowerAt(r.id, mapJoinLevel(r.id, hi, pets)))
    }
  }
  return best
}

/** The year is played with evolving on; set false to see the year without it. */
const EVOLVE = true
function grown(p: Caught): Caught {
  let kind = p.kind
  for (let next = evolutionOf(kind, levelForXp(p.xp)); next; next = evolutionOf(kind, levelForXp(p.xp))) kind = next
  return kind === p.kind ? p : { ...p, kind }
}

function simulate(r: Rider) {
  let pets: Caught[] = [{ uid: 'starter', kind: 'pet.pigeon', name: 'P', look: 'plain', xp: xpForLevel(5), caughtAt: 0 }]
  const beaten: string[] = []
  const weeks: { power: number; avg: number; beaten: number; featGap: number }[] = []
  const firstFights: { guard: string; ratio: number }[] = []
  let hours = r.before
  const given = new Set<number>()
  for (let w = 0; w <= 52; w++) {
    if (w > 0) hours += r.perWeek
    for (const m of HOURS_MILESTONES)
      if (hours >= m.hours && !given.has(m.hours)) {
        given.add(m.hours)
        const id = HOURS_IDS[HOURS_MILESTONES.indexOf(m)]!
        pets = [
          ...pets,
          { uid: `hours:${m.hours}`, kind: id, name: 'H', look: 'plain', xp: xpForLevel(hoursJoinLevel(id, m, pets)), caughtAt: 0 },
        ]
      }
    // riding: the three strongest ride along and earn a point a minute, double below the average
    if (w > 0) {
      const team = [...pets].sort((a, b) => power(b.kind, levelForXp(b.xp)) - power(a.kind, levelForXp(a.xp))).slice(0, 3)
      pets = pets.map((p) => (team.includes(p) ? { ...p, xp: p.xp + r.perWeek * 60 * rideXpFactor(p.xp, pets) } : p))
    }
    // every Hoggeymon that has reached its next stage evolves (the rider says yes), as far as its level takes it
    if (EVOLVE) pets = pets.map(grown)
    // a map find each week from the furthest place they can reach (they catch the strongest)
    const reach = AREAS.filter((a) => reachable(a, beaten))
    const far = reach[reach.length - 1]!
    const strongest = ROAMERS.filter((x) => x.levels[0] <= far.levels[1] && x.levels[1] >= far.levels[0]).sort((a, b) => power(b.id, 50) - power(a.id, 50))[0]!
    pets = [
      ...pets,
      { uid: `map:${w}`, kind: strongest.id, name: 'M', look: 'plain', xp: xpForLevel(mapJoinLevel(strongest.id, far.levels[1], pets)), caughtAt: 0 },
    ]
    // a common feat about every 15 hours ridden
    if (w > 0 && Math.floor(hours / 15) > Math.floor((hours - r.perWeek) / 15)) {
      const c = FEAT_PETS.find((p) => p.rarity === 'c')!
      pets = [...pets, { uid: `feat:${w}`, kind: c.id, name: 'F', look: 'plain', xp: xpForLevel(featJoinLevel(c.id, 'c', pets)), caughtAt: 0 }]
    }
    // guards: fought once the team is within reach of them, beaten when the team is the stronger
    const tp = teamPower(pets)
    for (const g of guards) {
      if (beaten.includes(g.id)) continue
      const gp = guardPower(g.id)
      const avgNow = Math.round(
        pets
          .map((p) => levelForXp(p.xp))
          .sort((a, b) => b - a)
          .slice(0, 3)
          .reduce((a, b) => a + b, 0) / 3,
      )
      if (tp >= gp && avgNow >= g.level! - 5) {
        beaten.push(g.id)
        firstFights.push({ guard: g.id, ratio: tp / gp })
      }
    }
    // the weakest feat Hoggeymon of each rarity, over the best map find of that rarity or commoner
    const featGap = Math.min(
      ...(['c', 'u', 'r', 'e', 'l'] as const).map(
        (rar) =>
          Math.min(...FEAT_KINDS.filter((k) => FEAT_PETS.find((p) => p.id === k.id)!.rarity === rar).map((k) => grownPowerAt(k.id, featJoinLevel(k.id, rar, pets)))) /
          Math.max(1, bestMapFind(pets, beaten, rar)),
      ),
    )
    weeks.push({
      power: teamPower(pets),
      avg: Math.round(
        pets
          .map((p) => levelForXp(p.xp))
          .sort((a, b) => b - a)
          .slice(0, 3)
          .reduce((a, b) => a + b, 0) / 3,
      ),
      beaten: beaten.length,
      featGap,
    })
  }
  return { weeks, firstFights }
}

describe('the power plan, over a year of four riders', () => {
  const runs = RIDERS.map((r) => ({ r, ...simulate(r) }))

  it('makes more riding a stronger team, week by week', () => {
    for (let w = 0; w <= 52; w += 4) {
      const p = runs.map((x) => x.weeks[w]!.power)
      expect(p[1]!, `week ${w}`).toBeGreaterThanOrEqual(p[0]!)
      expect(p[2]!, `week ${w}`).toBeGreaterThanOrEqual(p[1]!)
    }
  })

  it('never brings a feat Hoggeymon weaker than the best map find of its rarity or commoner', () => {
    for (const x of runs) for (const [w, wk] of x.weeks.entries()) expect(wk.featGap, `${x.r.name}, week ${w}`).toBeGreaterThanOrEqual(1)
  })

  it('has the road guards put up a fight for riders who build up to them', () => {
    for (const x of runs.slice(0, 3))
      for (const f of x.firstFights.filter((f) => guards.find((g) => g.id === f.guard)!.level! >= 20))
        expect(f.ratio, `${x.r.name} ${f.guard}`).toBeLessThan(1.75)
  })

  it('prints the year', () => {
    for (const x of runs)
      console.log(
        x.r.name,
        [0, 4, 12, 26, 52].map((w) => `w${w}: avg L${x.weeks[w]!.avg}, ${x.weeks[w]!.beaten} guards, power ${x.weeks[w]!.power}`).join(' | '),
        '\n first fights:',
        x.firstFights.map((f) => `${f.guard.slice(9)} ${f.ratio.toFixed(2)}`).join(', '),
      )
  })
})
