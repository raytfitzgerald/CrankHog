// How long the gyms take three kinds of rider (Ray, 25 December 2026: "make the scaling better", wild ones and all, to the
// end of what the game has now), fought round by round with the real rules: a weak rider (an hour and a half a week, one
// charge a move), a casual one (3 h a week, two) and a strong one (8 h a week, three). Each builds a team as power.sim does
// (a find a week from the furthest place they can reach, a common feat every 15 hours ridden, the hours specials, every
// Hoggeymon evolving when it can), and tries each open road guard and gym once a week, twelve times with different luck,
// winning it at four wins in twelve. It also checks Push on: alone it must not beat a leader at the team's own level.
import { writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { AREAS, reachable } from './areas'
import { activePet, canUse, costOf, newBout, petForBout, type Bout, type BoutPet } from './bout'
import type { Caught } from './catching'
import { WILD_LEGS, wildTurn } from './catching'
import { FEAT_PETS } from './dex/text-feats'
import { evolutionOf, grownAs } from './evolve'
import { GYMS, leaderPets } from './gyms'
import { playRound } from './items'
import type { Turn } from './match'
import { moveById, PUSH_ON } from './moves'
import { featJoinLevel, HOURS_IDS, HOURS_MILESTONES, hoursJoinLevel, mapJoinLevel, powerAt, rideXpFactor } from './power'
import { petDef } from './pets'
import { ROAMERS } from './roamers'
import { winXp, WINS_A_DAY } from './earn-xp'
import { GUARDS, type Trainer } from './trainers'
import { effectiveness } from './types'
import { levelForXp, xpForLevel } from './xp'
import { QUEST_REWARDS } from './hub/quest-rewards'
import { QUESTS } from './hub/quests'

interface Rider {
  readonly name: string
  readonly perWeek: number
  /** Banked charges a move has when they walk into a fight. */
  readonly charges: number
  /** Days a week they play, each with the day's paid wins (WINS_A_DAY). */
  readonly playDays: number
  /** Days a week they ride: wins pay only in the two days after a ride (earn-xp.ts). */
  readonly rideDays: number
  /** Ordinary rides fill only Diesel moves (the playtest's weak biker): the rest have no charges. */
  readonly dieselOnly?: boolean
}
export const RIDERS: readonly Rider[] = [
  { name: 'weak', perWeek: 1.5, charges: 1, playDays: 3, rideDays: 3 },
  { name: 'casual', perWeek: 3, charges: 2, playDays: 3, rideDays: 3 },
  { name: 'strong', perWeek: 8, charges: 3, playDays: 3, rideDays: 4 },
  { name: 'weak, Diesel only', perWeek: 1.5, charges: 1, playDays: 3, rideDays: 3, dieselOnly: true },
  { name: 'casual, Diesel only', perWeek: 3, charges: 2, playDays: 3, rideDays: 3, dieselOnly: true },
  { name: 'playtest’s weak biker (45 min a week, Diesel only)', perWeek: 0.75, charges: 1, playDays: 3, rideDays: 2, dieselOnly: true },
  // hardly rides, plays every day for every paid win: must never outpace the riders
  { name: 'hardly rides', perWeek: 0.33, charges: 1, playDays: 7, rideDays: 1 },
]

const TRIES = Number(process.env.SIM_TRIES ?? 12)
const TO_WIN = 4
const MAX_ROUNDS = 60

/** The rider's turn: their best hit they still have a charge for, else Push on (or a rest for Grit, as the computer does). */
function riderTurn(bout: Bout, left: Map<string, number>, pushOnly: boolean): Turn {
  const me = bout.a
  const foe = activePet(bout.b)
  let best: { id: string; score: number } | null = null
  for (const id of activePet(me).moves) {
    const move = moveById(id)
    if (!move || !canUse(me, id) || move.power <= 0) continue
    if (!move.free && (pushOnly || (left.get(id) ?? 0) <= 0)) continue
    const score = move.power * (move.effects.includes('twoHits') ? 2 : 1) * effectiveness(move.type, foe.type) * (move.effects.includes('ignoresGuard') ? 1.2 : 1)
    if (!best || score > best.score) best = { id, score }
  }
  if (best && !moveById(best.id)?.free) {
    left.set(best.id, (left.get(best.id) ?? 0) - 1)
    return { kind: 'move', moveId: best.id }
  }
  const real = activePet(me)
    .moves.map((id) => moveById(id))
    .filter((m) => !!m && m.power > 0 && !m.free && !pushOnly && (left.get(m.id) ?? 0) > 0)
  const cheapest = Math.min(...real.map((m) => costOf(me, m!)))
  if (Number.isFinite(cheapest) && me.grit < cheapest && bout.round % 3 !== 0) return { kind: 'rest' }
  return { kind: 'move', moveId: best?.id ?? PUSH_ON }
}

const petsOf = (team: readonly { id: string; level: number }[]): BoutPet[] => team.map((t) => petForBout(petDef(t.id, t.level)!))

/** Wins in TRIES fights of a team against three foes. */
export function wins(team: readonly { id: string; level: number }[], foes: BoutPet[], charges: number, pushOnly = false, dieselOnly = false): number {
  let won = 0
  for (let i = 0; i < TRIES; i++) {
    let bout = newBout(petsOf(team), foes)
    const left = new Map<string, number>()
    for (const p of bout.a.pets) for (const id of p.moves) left.set(id, dieselOnly && moveById(id)?.type !== 'diesel' ? 0 : charges)
    while (!bout.winner && bout.round <= MAX_ROUNDS) bout = playRound(bout, riderTurn(bout, left, pushOnly), false, wildTurn, `sim:${i}`).bout
    if (bout.winner === 'a') won++
  }
  return won
}

const guardPets = (g: Trainer): BoutPet[] => petsOf(g.team.map((id) => ({ id: grownAs(id, g.level!), level: g.level! })))

function grown(p: Caught): Caught {
  let kind = p.kind
  for (let next = evolutionOf(kind, levelForXp(p.xp)); next; next = evolutionOf(kind, levelForXp(p.xp))) kind = next
  return kind === p.kind ? p : { ...p, kind }
}
const strength = (p: Caught) => powerAt(p.kind, levelForXp(p.xp))

/** The weeks each gym (and guard) falls to a rider, over two years. */
export function season(r: Rider, quests = false): { gyms: Record<string, number>; guards: Record<string, number>; levels: number[]; teams: string[] } {
  let pets: Caught[] = [{ uid: 'starter', kind: 'pet.pigeon', name: 'P', look: 'plain', xp: xpForLevel(5), caughtAt: 0 }]
  const beaten: string[] = []
  const gyms: Record<string, number> = {}
  const guards: Record<string, number> = {}
  const levels: number[] = []
  const teams: string[] = []
  let hours = 0
  const given = new Set<number>()
  for (let w = 0; w <= 104; w++) {
    if (w > 0) hours += r.perWeek
    for (const m of HOURS_MILESTONES)
      if (hours >= m.hours && !given.has(m.hours)) {
        given.add(m.hours)
        const id = HOURS_IDS[HOURS_MILESTONES.indexOf(m)]!
        pets = [...pets, { uid: `hours:${m.hours}`, kind: id, name: 'H', look: 'plain', xp: xpForLevel(hoursJoinLevel(id, m, pets)), caughtAt: 0 }]
      }
    if (w > 0) {
      const team = [...pets].sort((a, b) => strength(b) - strength(a)).slice(0, 3)
      const wins = Math.min(r.playDays, r.rideDays * 3, 7) * WINS_A_DAY
      pets = pets.map((p) =>
        team.includes(p) ? { ...p, xp: p.xp + r.perWeek * 60 * rideXpFactor(p.xp, pets) + wins * winXp(levelForXp(p.xp), levelForXp(p.xp)) } : p,
      )
    }
    pets = pets.map(grown)
    const reach = AREAS.filter((a) => reachable(a, beaten))
    // side quests (quest-rewards.ts), each done the week its town is first reached: the soonest their XP could land
    if (quests)
      for (const q of QUESTS)
        if (!given.has(-QUESTS.indexOf(q) - 1) && reach.some((a) => a.map === q.map)) {
          given.add(-QUESTS.indexOf(q) - 1)
          const team3 = [...pets].sort((a, b) => strength(b) - strength(a)).slice(0, 3)
          pets = pets.map((p) => (team3.includes(p) ? { ...p, xp: p.xp + QUEST_REWARDS[q.id]!.xp } : p))
        }
    const far = reach[reach.length - 1]!
    const found = ROAMERS.filter((x) => x.levels[0] <= far.levels[1] && x.levels[1] >= far.levels[0]).sort((a, b) => powerAt(b.id, 50) - powerAt(a.id, 50))
      .slice(0, 6)[w % 6]!
    pets = [...pets, { uid: `map:${w}`, kind: found.id, name: 'M', look: 'plain', xp: xpForLevel(mapJoinLevel(found.id, far.levels[1], pets)), caughtAt: 0 }]
    if (w > 0 && Math.floor(hours / 15) > Math.floor((hours - r.perWeek) / 15)) {
      const commons = FEAT_PETS.filter((p) => p.rarity === 'c')
      const c = commons[Math.floor(hours / 15) % commons.length]!
      pets = [...pets, { uid: `feat:${w}`, kind: c.id, name: 'F', look: 'plain', xp: xpForLevel(featJoinLevel(c.id, 'c', pets)), caughtAt: 0 }]
    }
    pets = pets.map(grown)
    const team = [...pets]
      .sort((a, b) => strength(b) - strength(a))
      .slice(0, 3)
      .map((p) => ({ id: p.kind, level: levelForXp(p.xp) }))
    levels.push(Math.round(team.reduce((a, t) => a + t.level, 0) / 3))
    if (w % 13 === 0) teams.push(`w${w} ` + team.map((t) => `${t.id.slice(4)} L${t.level}`).join(', '))
    for (const g of [...GUARDS].sort((a, b) => a.level! - b.level!)) {
      if (beaten.includes(g.id)) continue
      if (wins(team, guardPets(g), r.charges, false, r.dieselOnly) >= TO_WIN) {
        beaten.push(g.id)
        guards[g.id] = w
      }
    }
    for (const g of GYMS) {
      if (g.id in gyms) continue
      if (wins(team, leaderPets(g)!, r.charges, false, r.dieselOnly) < TO_WIN) break
      gyms[g.id] = w
    }
  }
  return { gyms, guards, levels, teams }
}

// Slow (a few minutes): run with CRANKHOG_SIM=1 npx vitest run src/core/battles/scaling.sim.test.ts, it writes /tmp/scaling.out.
describe.skipIf(!process.env.CRANKHOG_SIM)('gyms over two years, fought round by round', () => {
  it('prints when each rider beats each gym', () => {
    const out: string[] = []
    for (const r of RIDERS) {
      const s = season(r)
      out.push(`${r.name} (${r.perWeek} h a week, ${r.charges} charge a move, playing ${r.playDays} days a week):`)
      out.push('  gyms: ' + GYMS.map((g) => `${g.leader} L${g.level} w${s.gyms[g.id] ?? '-'} (team L${s.gyms[g.id] !== undefined ? s.levels[s.gyms[g.id]!] : '-'})`).join(', '))
      out.push('  guards: ' + [...GUARDS].sort((a, b) => a.level! - b.level!).map((g) => `L${g.level} w${s.guards[g.id] ?? '-'}`).join(', '))
      out.push('  teams: ' + s.teams.join(' | '))
      out.push('  team level by week: ' + [0, 4, 8, 13, 26, 39, 52, 78, 104].map((w) => `w${w} L${s.levels[w]}`).join(' '))
      const q = season(r, true)
      out.push('  with every side quest done as its town opens: ' + GYMS.map((g) => `${g.leader} w${q.gyms[g.id] ?? '-'}`).join(', '))
    }
    // Push on alone, and with two charges a move, against each leader with ladder Hoggeymon of the leader's own level
    out.push('at the leader’s level (pigeon, dog, crab line-ups grown as far as the level takes them):')
    for (const g of GYMS) {
      const team = ['pet.dog', 'pet.crab', 'pet.goose'].map((id) => {
        let k = id
        for (let n = evolutionOf(k, g.level); n; n = evolutionOf(k, g.level)) k = n
        return { id: k, level: g.level }
      })
      out.push(`  ${g.leader} L${g.level}: Push on only ${wins(team, leaderPets(g)!, 0, true)}/${TRIES}, two charges ${wins(team, leaderPets(g)!, 2)}/${TRIES}`)
    }
    // Push on alone against a common wild one in the grass (a lone one with WILD_LEGS times its Legs)
    out.push('Push on only against a common wild one (bidotter grown), at the team’s level and five under:')
    for (const L of [8, 20, 35, 55, 75]) {
      const team = ['pet.dog', 'pet.crab', 'pet.goose'].map((id) => ({ id: grownAs(id, L), level: L }))
      const wild = (lv: number) => {
        const p = petForBout(petDef(grownAs('pet.bidotter', lv), lv)!)
        const legs = Math.round(p.stats.legs * WILD_LEGS)
        return [{ ...p, legs, stats: { ...p.stats, legs } }]
      }
      out.push(`  L${L}: same level ${wins(team, wild(L), 0, true)}/${TRIES}, five under ${wins(team, wild(L - 5), 0, true)}/${TRIES}, ten under ${wins(team, wild(L - 10), 0, true)}/${TRIES}`)
    }
    writeFileSync('/tmp/scaling.out', out.join('\n'))
    expect(out.length).toBeGreaterThan(0)
  }, 600_000)
})
