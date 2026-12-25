// Ray's Push on (25 December 2026): "make push on be something easy like unlimited charges but its super weak and costs
// like 10 mins in z2". A trial, not the game: Push on's power and how many uses ten minutes in zone 2 or harder bank,
// with no cap on the pile, and a last resort (a tiny hit that pays no XP) when the pile and every charge are empty, in
// place of the 48 hours after a ride that wins pay XP in now. It changes Push on's power on the move itself while it runs
// and puts it back. Slow: CRANKHOG_SIM=1 npx vitest run src/core/battles/push-on.sim.test.ts, it writes /tmp/push-on.out.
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
import { moveById, PUSH_ON, type Move } from './moves'
import { featJoinLevel, HOURS_IDS, HOURS_MILESTONES, hoursJoinLevel, mapJoinLevel, powerAt, rideXpFactor } from './power'
import { petDef } from './pets'
import { ROAMERS } from './roamers'
import { winXp, WINS_A_DAY } from './earn-xp'
import { GUARDS, type Trainer } from './trainers'
import { effectiveness } from './types'
import { levelForXp, xpForLevel } from './xp'

const TRIES = Number(process.env.SIM_TRIES ?? 8)
const TO_WIN = Math.ceil(TRIES / 3)
const MAX_ROUNDS = 60
/** The last resort's power: a nudge, so nobody is ever stuck with nothing to press. */
const LAST_RESORT = 4
/** The share of a ride's minutes in zone 2 or harder. */
const Z2_SHARE = 0.75
/** The most a pile holds (SIM_CAP; none by default, Ray's idea). */
const CAP = Number(process.env.SIM_CAP ?? Infinity)

interface Rider {
  readonly name: string
  readonly perWeek: number
  readonly charges: number
  readonly playDays: number
  readonly rideDays: number
  readonly dieselOnly?: boolean
  /** Stops riding at this week, with whatever pile is saved. */
  readonly stopsAt?: number
}
const RIDERS: readonly Rider[] = [
  { name: 'strong (8 h)', perWeek: 8, charges: 3, playDays: 3, rideDays: 4 },
  { name: 'casual (3 h)', perWeek: 3, charges: 2, playDays: 3, rideDays: 3 },
  { name: 'weak (1.5 h)', perWeek: 1.5, charges: 1, playDays: 3, rideDays: 3 },
  { name: 'casual, Diesel only', perWeek: 3, charges: 2, playDays: 3, rideDays: 3, dieselOnly: true },
  { name: 'weak, Diesel only', perWeek: 1.5, charges: 1, playDays: 3, rideDays: 3, dieselOnly: true },
  { name: '45 min a week, Diesel only', perWeek: 0.75, charges: 1, playDays: 3, rideDays: 2, dieselOnly: true },
  { name: '20 min a week, fights daily', perWeek: 0.33, charges: 0, playDays: 7, rideDays: 1 },
]

const push = moveById(PUSH_ON) as Move & { power: number }
const BASE_POWER = push.power

interface Fight {
  won: boolean
  /** Push on uses spent from the pile. */
  used: number
  /** Whether the last resort was pressed (pays no XP). */
  resort: boolean
}

/** One fight: best charged move, else Push on from the pile (`pile` uses), else the last resort. */
function fight(team: readonly { id: string; level: number }[], foes: BoutPet[], charges: number, pile: number, power: number, dieselOnly: boolean, seed: number): Fight {
  let bout: Bout = newBout(
    team.map((t) => petForBout(petDef(t.id, t.level)!)),
    foes,
  )
  const left = new Map<string, number>()
  for (const p of bout.a.pets) for (const id of p.moves) left.set(id, dieselOnly && moveById(id)?.type !== 'diesel' ? 0 : charges)
  let used = 0
  let resort = false
  while (!bout.winner && bout.round <= MAX_ROUNDS) {
    const me = bout.a
    const foe = activePet(bout.b)
    let best: { id: string; score: number } | null = null
    for (const id of activePet(me).moves) {
      const m = moveById(id)
      if (!m || !canUse(me, id) || m.power <= 0 || m.free || (left.get(id) ?? 0) <= 0) continue
      const score = m.power * (m.effects.includes('twoHits') ? 2 : 1) * effectiveness(m.type, foe.type)
      if (!best || score > best.score) best = { id, score }
    }
    let turn: Turn
    if (best && (best.score > power || used >= pile)) {
      left.set(best.id, (left.get(best.id) ?? 0) - 1)
      turn = { kind: 'move', moveId: best.id }
    } else {
      const real = activePet(me)
        .moves.map((id) => moveById(id))
        .filter((m) => !!m && m.power > 0 && !m.free && (left.get(m.id) ?? 0) > 0)
      const cheapest = Math.min(...real.map((m) => costOf(me, m!)))
      if (Number.isFinite(cheapest) && me.grit < cheapest && bout.round % 3 !== 0) turn = { kind: 'rest' }
      else {
        turn = { kind: 'move', moveId: PUSH_ON }
        if (used < pile) used++
        else resort = true
      }
    }
    const resortNow = turn.kind === 'move' && turn.moveId === PUSH_ON && resort && used >= pile
    push.power = resortNow ? LAST_RESORT : power
    bout = playRound(bout, turn, false, wildTurn, `po:${seed}`).bout
  }
  push.power = BASE_POWER
  return { won: bout.winner === 'a', used, resort }
}

/** Wins in TRIES, and the average Push on uses a fight took. */
function tries(team: readonly { id: string; level: number }[], foes: BoutPet[], charges: number, pile: number, power: number, dieselOnly = false) {
  let won = 0
  let used = 0
  let resort = 0
  for (let i = 0; i < TRIES; i++) {
    const f = fight(team, foes, charges, pile, power, dieselOnly, i)
    if (f.won) won++
    used += f.used
    if (f.resort) resort++
  }
  return { won, used: used / TRIES, resort }
}

const petsOf = (team: readonly { id: string; level: number }[]): BoutPet[] => team.map((t) => petForBout(petDef(t.id, t.level)!))
const guardPets = (g: Trainer): BoutPet[] => petsOf(g.team.map((id) => ({ id: grownAs(id, g.level!), level: g.level! })))
const wildOf = (kind: string, lv: number): BoutPet[] => {
  const p = petForBout(petDef(grownAs(kind, lv), lv)!)
  const legs = Math.round(p.stats.legs * WILD_LEGS)
  return [{ ...p, legs, stats: { ...p.stats, legs } }]
}
function grown(p: Caught): Caught {
  let kind = p.kind
  for (let next = evolutionOf(kind, levelForXp(p.xp)); next; next = evolutionOf(kind, levelForXp(p.xp))) kind = next
  return kind === p.kind ? p : { ...p, kind }
}
const strength = (p: Caught) => powerAt(p.kind, levelForXp(p.xp))

interface Rule {
  readonly name: string
  /** Push on's power; null is today's game (25, free, the 48 hours). */
  readonly power: number | null
  readonly perTen: number
  /** Uses a new rider starts with. */
  readonly start: number
}

/** Two years: gym weeks, and for a rider who stops, how many paid wins the pile buys after. */
function season(r: Rider, rule: Rule) {
  let pets: Caught[] = [{ uid: 'starter', kind: 'pet.pigeon', name: 'P', look: 'plain', xp: xpForLevel(5), caughtAt: 0 }]
  const beaten: string[] = []
  const gyms: Record<string, number> = {}
  let hours = 0
  let pile = rule.start
  let paidAfterStop = 0
  const given = new Set<number>()
  const today = rule.power === null
  const power = rule.power ?? BASE_POWER
  for (let w = 0; w <= 104; w++) {
    const riding = r.stopsAt === undefined || w < r.stopsAt
    const ridden = w > 0 && riding ? r.perWeek : 0
    hours += ridden
    if (!today) pile = Math.min(CAP, pile + Math.floor((ridden * 60 * Z2_SHARE) / 10) * rule.perTen)
    for (const m of HOURS_MILESTONES)
      if (hours >= m.hours && !given.has(m.hours)) {
        given.add(m.hours)
        const id = HOURS_IDS[HOURS_MILESTONES.indexOf(m)]!
        pets = [...pets, { uid: `hours:${m.hours}`, kind: id, name: 'H', look: 'plain', xp: xpForLevel(hoursJoinLevel(id, m, pets)), caughtAt: 0 }]
      }
    pets = pets.map(grown)
    const team3 = [...pets].sort((a, b) => strength(b) - strength(a)).slice(0, 3)
    const team = team3.map((p) => ({ id: p.kind, level: levelForXp(p.xp) }))
    const L = Math.round(team.reduce((a, t) => a + t.level, 0) / 3)
    if (w > 0) {
      // the week's paid wins against wild ones five under: today, by the 48 hours; on the trial, by what the pile pays for
      const days = today ? Math.min(r.playDays, riding ? r.rideDays * 3 : 0, 7) : r.playDays
      let paid = 0
      const wild = wildOf('pet.bidotter', Math.max(2, L - 5))
      if (today) paid = days * WINS_A_DAY
      else {
        const t = tries(team, wild, r.charges, Math.min(pile, 40), power, r.dieselOnly)
        const per = Math.max(0.5, t.used)
        const winsCan = t.won / TRIES
        const want = days * WINS_A_DAY
        // keep enough for the week's road guard and gym tries
        const afford = Math.floor(Math.max(0, pile - 30) / per)
        // a win that needed the last resort pays nothing
        paid = Math.floor(Math.min(want, afford) * winsCan * (1 - t.resort / TRIES))
        pile -= Math.round(paid * per)
      }
      if (!riding) paidAfterStop += paid
      pets = pets.map((p) => (team3.includes(p) ? { ...p, xp: p.xp + ridden * 60 * rideXpFactor(p.xp, pets) + paid * winXp(L, L - 5) } : p))
    }
    pets = pets.map(grown)
    const reach = AREAS.filter((a) => reachable(a, beaten))
    const far = reach[reach.length - 1]!
    const found = ROAMERS.filter((x) => x.levels[0] <= far.levels[1] && x.levels[1] >= far.levels[0])
      .sort((a, b) => powerAt(b.id, 50) - powerAt(a.id, 50))
      .slice(0, 6)[w % 6]!
    pets = [...pets, { uid: `map:${w}`, kind: found.id, name: 'M', look: 'plain', xp: xpForLevel(mapJoinLevel(found.id, far.levels[1], pets)), caughtAt: 0 }]
    if (ridden && Math.floor(hours / 15) > Math.floor((hours - ridden) / 15)) {
      const commons = FEAT_PETS.filter((p) => p.rarity === 'c')
      const c = commons[Math.floor(hours / 15) % commons.length]!
      pets = [...pets, { uid: `feat:${w}`, kind: c.id, name: 'F', look: 'plain', xp: xpForLevel(featJoinLevel(c.id, 'c', pets)), caughtAt: 0 }]
    }
    pets = pets.map(grown)
    const now = [...pets]
      .sort((a, b) => strength(b) - strength(a))
      .slice(0, 3)
      .map((p) => ({ id: p.kind, level: levelForXp(p.xp) }))
    // a rider tries the road guards and gyms in order, stopping at the first they can't beat (no pile spent on hopeless ones)
    for (const g of [...GUARDS].sort((a, b) => a.level! - b.level!)) {
      if (beaten.includes(g.id)) continue
      const t = tries(now, guardPets(g), r.charges, today ? 999 : Math.min(pile, 40), power, r.dieselOnly)
      if (!today) pile -= Math.round(t.used)
      if (t.won >= TO_WIN) beaten.push(g.id)
      else break
    }
    for (const g of GYMS) {
      if (g.id in gyms) continue
      const t = tries(now, leaderPets(g)!, r.charges, today ? 999 : Math.min(pile, 40), power, r.dieselOnly)
      if (!today) pile -= Math.round(t.used)
      if (t.won < TO_WIN) break
      gyms[g.id] = w
    }
    pile = Math.max(0, pile)
  }
  return { gyms, pile, paidAfterStop }
}

const RULES: Rule[] = [
  { name: 'today (25, free, 48 h)', power: null, perTen: 0, start: 0 },
  ...(process.env.SIM_RULES ?? '12x3,12x5,12x8,15x3,15x5,15x8,18x3,18x5,18x8,25x3,25x5,25x8').split(',').map((s) => {
    const [p, u] = s.split('x').map(Number)
    return { name: `power ${p}, ${u} per 10 min`, power: p!, perTen: u!, start: 3 * u! }
  }),
]

describe.skipIf(!process.env.CRANKHOG_SIM)('Push on earned by riding, a trial', () => {
  it('prints uses a fight, gym weeks and what a pile buys', () => {
    const out: string[] = []
    // uses a fight: a team at level L against a wild one five under, a road guard and a gym leader at L, two charges a move
    out.push('Push on uses a fight (two charges a move, team at L; pile unlimited):')
    for (const p of [12, 15, 18, 25]) {
      const rows: string[] = []
      for (const L of [10, 30, 55]) {
        const team = ['pet.dog', 'pet.crab', 'pet.goose'].map((id) => ({ id: grownAs(id, L), level: L }))
        const guard = [...GUARDS].sort((a, b) => Math.abs(a.level! - L) - Math.abs(b.level! - L))[0]!
        const gym = [...GYMS].sort((a, b) => Math.abs(a.level - L) - Math.abs(b.level - L))[0]!
        const wl = tries(team, wildOf('pet.bidotter', L - 5), 2, 999, p)
        const gd = tries(team, guardPets(guard), 2, 999, p)
        const gy = tries(team, leaderPets(gym)!, 2, 999, p)
        const gy0 = tries(team, leaderPets(gym)!, 0, 999, p)
        const wl0 = tries(team, wildOf('pet.bidotter', L - 5), 0, 999, p)
        const gyD = tries(team, leaderPets(gym)!, 1, 999, p, true)
        rows.push(
          `L${L}: wild ${wl.used.toFixed(1)} (won ${wl.won}/${TRIES}), no charges ${wl0.used.toFixed(1)} (${wl0.won}); guard L${guard.level} ${gd.used.toFixed(1)} (${gd.won}); gym L${gym.level} ${gy.used.toFixed(1)} (${gy.won}), Diesel only ${gyD.used.toFixed(1)} (${gyD.won}), Push on only ${gy0.won}/${TRIES}`,
        )
      }
      out.push(`  power ${p}: ${rows.join(' | ')}`)
    }
    writeFileSync('/tmp/push-on.out', out.join('\n'))
    for (const rule of RULES) {
      out.push(`\n${rule.name}:`)
      for (const r of RIDERS) {
        const s = season(r, rule)
        out.push(`  ${r.name}: ` + GYMS.map((g) => `${g.leader} w${s.gyms[g.id] ?? '-'}`).join(', ') + (rule.power === null ? '' : ` · pile at 2 years ${s.pile}`))
      }
      const stop = season({ name: 'casual who stops at week 26', perWeek: 3, charges: 2, playDays: 7, rideDays: 3, stopsAt: 26 }, rule)
      out.push(`  casual who stops at week 26 and fights daily: paid wins after stopping ${stop.paidAfterStop}`)
      writeFileSync('/tmp/push-on.out', out.join('\n'))
    }
    expect(out.length).toBeGreaterThan(0)
  }, 3_600_000)
})
