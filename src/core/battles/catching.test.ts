import { describe, expect, it } from 'vitest'
import { activePet, canUse } from './bout'
import { BANKABLE } from './bank'
import { nextStages } from './evolve'
import {
  EMPTY_PEN,
  ENCOUNTER_FROM_KM,
  MAX_OPEN,
  TIRED_RIDE_MIN,
  isTired,
  restAfterRide,
  tireForLostBouts,
  tireTeam,
  encounterFor,
  fightWith,
  isOpen,
  keepCaught,
  letGo,
  mergePens,
  nextLook,
  penAfterRide,
  penWithFound,
  grassEncounter,
  meetsNow,
  pickStarter,
  possibleKinds,
  readPen,
  replayWild,
  takeWildTurn,
  type Caught,
  type Encounter,
  type Pen,
  type RideForCatching,
} from './catching'
import { moveById } from './moves'
import { PET_KINDS } from './pets'
import { AREAS } from './areas'
import { livingAt } from './habitats'
import { ROAMERS } from './roamers'

const millbrook = AREAS.find((a) => a.map === 'hub.millbrook')!
import { effectiveness } from './types'
import { levelForXp } from './xp'

const ride = (id: string, km = 30, real = true): RideForCatching => ({ id, km, endedAt: 1_000_000, real, movingMin: 90 })
/** Feat pets the rider has unlocked: what a ride can bring now (the ladder's are found in the grass). */
const FEATS = ['pet.moonmoth', 'pet.cadencecuckoo']
const ALL = 200_000
const team = [
  { id: 'pet.crab', level: 20 },
  { id: 'pet.ufo', level: 20 },
  { id: 'pet.dog', level: 20 },
]

/** Play the fight sensibly: the hardest hit with a charge, else rest or Push on. */
/** Fights it out; a knock-out comes back as the old rules kept it, `won` with its turns (`knocked` as the new rules do). */
function fight(e0: Encounter, charges: number, now = 0): { e: Encounter; lost: boolean; knocked?: Encounter } {
  const bank: Record<string, number> = Object.fromEntries(BANKABLE.map((id) => [id, charges]))
  let e = fightWith(e0, team)
  for (let i = 0; i < 80; i++) {
    const b = replayWild(e)!.bout
    let best: string | null = null
    let score = 0
    for (const id of activePet(b.a).moves) {
      const m = moveById(id)!
      if (!canUse(b.a, id) || m.power <= 0 || m.free || !((bank[id] ?? 0) > 0)) continue
      const s = m.power * effectiveness(m.type, activePet(b.b).type)
      if (s > score) [score, best] = [s, id]
    }
    const r = takeWildTurn(e, best ? { kind: 'move', moveId: best } : b.a.grit < 4 ? { kind: 'rest' } : { kind: 'move', moveId: 'push-on' }, bank, now)
    expect(r.problem).toBeNull()
    if (best) bank[best]!--
    if (r.knocked)
      return {
        e: {
          ...e,
          turns: [...e.turns, best ? { kind: 'move', moveId: best } : b.a.grit < 4 ? { kind: 'rest' } : { kind: 'move', moveId: 'push-on' }],
          state: 'won',
        },
        lost: false,
        knocked: r.encounter,
      }
    e = r.encounter
    if (r.lost) return { e, lost: true }
  }
  return { e, lost: true }
}

const firstMet = (from = 0): Encounter => {
  for (let i = from; i < from + 200; i++) {
    const e = encounterFor(ride(`ride-${i}`), ALL, new Set(), team, undefined, FEATS)
    if (e) return e
  }
  throw new Error('no encounter in 200 rides')
}

describe('who turns up', () => {
  it('gives every unlocked feat pet a fair go, and each one owned halves its chance again', () => {
    const two = ['pet.drizzlenewt', 'pet.gustgull']
    const seen = new Map<string, number>()
    for (let i = 0; i < 600; i++) {
      const e = encounterFor({ ...ride(`fair-${i}`), movingMin: 60 }, ALL, new Set(), team, undefined, two)
      if (e) seen.set(e.kind, (seen.get(e.kind) ?? 0) + 1)
    }
    const a = seen.get('pet.drizzlenewt') ?? 0
    const b = seen.get('pet.gustgull') ?? 0
    expect(Math.abs(a - b)).toBeLessThan((a + b) * 0.2)
    let owned3 = 0
    for (let i = 0; i < 600; i++) {
      const e = encounterFor({ ...ride(`fair-${i}`), movingMin: 60 }, ALL, new Set(['pet.drizzlenewt']), team, undefined, two, new Map([['pet.drizzlenewt', 3]]))
      if (e?.kind === 'pet.drizzlenewt') owned3++
    }
    expect(owned3).toBeLessThan(a / 4)
  })
  it('needs a real ride past 10 km and a possible pet', () => {
    expect(encounterFor(ride('a', ENCOUNTER_FROM_KM - 0.1), ALL, new Set(), team)).toBeNull()
    expect(encounterFor(ride('a', 50, false), ALL, new Set(), team)).toBeNull()
    expect(encounterFor(ride('a', 50), 0, new Set(), team)).toBeNull()
    // the ladder starts at half an hour, the Dust Bunny first
    expect(possibleKinds(29)).toEqual([])
    expect(possibleKinds(30).map((k) => k.id)).toEqual(['pet.dustbunny'])
    expect(possibleKinds(600).map((k) => k.id)).toContain('pet.pigeon')
  })

  it('is the same on every device, out past 10 km, and gone a day after the ride', () => {
    const e = firstMet()
    expect(encounterFor(ride(e.rideId), ALL, new Set(), team, undefined, FEATS)).toEqual(e)
    expect(e.atKm).toBeGreaterThanOrEqual(ENCOUNTER_FROM_KM)
    expect(e.atKm).toBeLessThanOrEqual(30)
    expect(isOpen(e, e.endsAt - 1)).toBe(true)
    expect(isOpen(e, e.endsAt)).toBe(false)
    expect(e.endsAt).toBe(1_000_000 + 24 * 3600_000)
  })

  it("brings only feat pets now; the ladder's wait in the grass, past the guards, at the area's levels", () => {
    for (let i = 0; i < 50; i++) expect(encounterFor(ride(`n${i}`), ALL, new Set(), team)).toBeNull()
    const levels: number[] = []
    for (let i = 0; i < 400; i++) {
      const e = grassEncounter('hub.millbrook', ['tr.guard.millbrook'], new Set(), 0, i)!
      expect(livingAt(ROAMERS, millbrook, 'grass').map((x) => x.r.id)).toContain(e.kind)
      expect(e.grass).toBe('hub.millbrook')
      levels.push(e.level)
    }
    expect(Math.min(...levels)).toBe(6)
    expect(Math.max(...levels)).toBe(14)
    expect(grassEncounter('hub.millbrook', [], new Set(), 0, 1)).toBeNull()
    // long grass on a map with no grass dwellers of its own still holds the map's own
    for (const map of ['hub.saltpan', 'hub.route4', 'hub.peak']) {
      const area = AREAS.find((x) => x.map === map)!
      let found = 0
      for (let i = 0; i < 40; i++) if (grassEncounter(map, area.guards, new Set(), 0, i)) found++
      expect(found, map).toBeGreaterThan(30)
    }
    expect(grassEncounter('hub.town', [], new Set(), 0, 1)?.level).toBeGreaterThanOrEqual(2)
  })

  it('keeps one found pet waiting at a time, and a found one is as strong as its level', () => {
    const a = grassEncounter('hub.town', [], new Set(), 0, 1)!
    const b = grassEncounter('hub.town', [], new Set(), 0, 2)!
    const pen = penWithFound(penWithFound(EMPTY_PEN, a, 0), b, 0)
    expect(pen.encounters.map((e) => e.rideId)).toEqual([b.rideId])
    expect(readPen(pen).encounters[0]!.grass).toBe('hub.town')
    const low = replayWild(fightWith({ ...b, level: 2 }, team))!.bout.b.pets[0]!
    const high = replayWild(fightWith({ ...b, level: 40 }, team))!.bout.b.pets[0]!
    expect(high.stats.punch).toBeGreaterThan(low.stats.punch)
  })

  it('looks at a ride once and keeps at most three waiting', () => {
    let pen: Pen = EMPTY_PEN
    let met = 0
    for (let i = 0; i < 40; i++) {
      const r = penAfterRide(pen, ride(`p${i}`), ALL, team, 0, undefined, FEATS)
      pen = r.pen
      if (r.met) met++
      expect(penAfterRide(pen, ride(`p${i}`), ALL, team, 0, undefined, FEATS).pen).toBe(pen)
    }
    expect(met).toBe(MAX_OPEN)
    expect(pen.rides).toHaveLength(40)
  })
})

describe('the fight and the catch', () => {
  it('is knocked out with banked moves: no catch, and gone (one fight a find)', () => {
    const { knocked, lost } = fight(firstMet(), 1)
    expect(lost).toBe(false)
    expect(knocked).toMatchObject({ state: 'gone', turns: [], knocked: 1, fights: 1 })
    expect(keepCaught({ ...EMPTY_PEN, encounters: [knocked!] }, knocked!.rideId, 0).problem).toBeTruthy()
  })

  it('keeps one beaten under the old rules at half its found level', () => {
    const e = firstMet()
    const { e: won, lost } = fight(e, 1)
    expect(lost).toBe(false)
    expect(won.state).toBe('won')
    expect(replayWild(won)!.bout.winner).toBe('a')
    expect(takeWildTurn(won, { kind: 'rest' }, {}, 0).problem).toMatch(/Hog ball/)
    const pen: Pen = { ...EMPTY_PEN, encounters: [won] }
    expect(keepCaught(pen, won.rideId, won.endsAt).problem).toMatch(/wandered/)
    const kept = keepCaught(pen, won.rideId, 0, '  Biscuit ')
    expect(kept.problem).toBeNull()
    expect(kept.caught).toMatchObject({ kind: e.kind, name: 'Biscuit', look: 'plain' })
    const level = levelForXp(kept.caught!.xp)
    expect(level).toBeGreaterThanOrEqual(1)
    expect(level).toBeLessThanOrEqual(6)
    expect(keepCaught(kept.pen, won.rideId, 0).problem).toBe('Already in your pen.')
  })

  it("can't be won on Push on alone; a loss and it's gone", () => {
    const { e, lost } = fight(firstMet(), 0)
    expect(lost).toBe(true)
    expect(e.state).toBe('gone')
    expect(e.turns).toEqual([])
  })

  it('is a fair fight for any kind, whatever level the team is at', () => {
    for (const kind of PET_KINDS) {
      const e: Encounter = { rideId: 'x', kind: kind.id, level: 24, atKm: 12, endsAt: 1e15, turns: [], team: [], state: 'open' }
      const won = fight(e, 1)
      const wild = replayWild(fightWith(e, team))!.bout.b.pets[0]!
      const mine = replayWild(fightWith(e, team))!.bout.a.pets
      expect(wild.legs).toBeGreaterThan(mine[0]!.legs)
      expect(won.e.turns.length || won.lost).toBeTruthy()
    }
  })
})

describe('the pen', () => {
  it('tells duplicates apart by look and gives one starter', () => {
    const one = pickStarter(EMPTY_PEN, 'pet.dog', 5)
    expect(one.problem).toBeNull()
    expect(pickStarter(one.pen, 'pet.crab', 5).problem).toMatch(/starter/)
    expect(pickStarter(EMPTY_PEN, 'pet.elder', 5).problem).toBeTruthy()
    expect(levelForXp(one.pen.pets[0]!.xp)).toBe(5)
    expect(nextLook(one.pen.pets, 'pet.dog')).toBe('collar')
    expect(nextLook(one.pen.pets, 'pet.crab')).toBe('plain')
  })

  it('reads back what it kept and drops what it cannot read', () => {
    const e = firstMet()
    const pen: Pen = { pets: pickStarter(EMPTY_PEN, 'pet.crab', 1).pen.pets, encounters: [fightWith(e, team)], rides: ['a'] }
    expect(readPen(JSON.parse(JSON.stringify(pen)))).toEqual(pen)
    expect(readPen({ pets: [{ uid: 1 }], encounters: [null], rides: [3, 'b'] })).toEqual({ pets: [], encounters: [], rides: ['b'] })
    expect(readPen('nope')).toBe(EMPTY_PEN)
  })

  it('merges two devices: every pet, the furthest state of each encounter', () => {
    const e = firstMet()
    const won = fight(e, 1).e
    const a: Pen = { pets: [], encounters: [won], rides: ['r1'] }
    const kept = keepCaught(a, won.rideId, 0).pen
    const b: Pen = { pets: pickStarter(EMPTY_PEN, 'pet.pigeon', 0).pen.pets, encounters: [e], rides: ['r2'] }
    const m = mergePens(b, kept)
    expect(m.pets.map((p) => p.uid).sort()).toEqual([won.rideId, 'starter'].sort())
    expect(m.encounters).toHaveLength(1)
    expect(m.encounters[0]!.state).toBe('caught')
    expect(m.rides).toEqual(['r2', 'r1'])
    expect(mergePens(letGo(b, e.rideId), b).encounters[0]!.state).toBe('gone')
  })
})

describe('losing', () => {
  it('wears the team out until a real ride of 20 minutes after it', () => {
    const pen = tireTeam(pickStarter(EMPTY_PEN, 'pet.dog', 0).pen, ['starter', 'r1'], 1000)
    expect(isTired(pen, 'starter')).toBe(true)
    expect(restAfterRide(pen, 2000, TIRED_RIDE_MIN - 1)).toBe(pen)
    expect(restAfterRide(pen, 500, 60)).toEqual(pen)
    const rested = restAfterRide(pen, 2000, TIRED_RIDE_MIN)
    expect(isTired(rested, 'starter')).toBe(false)
    expect(rested.tired).toBeUndefined()
    expect(readPen(JSON.parse(JSON.stringify(pen)))).toEqual(pen)
    const after = penAfterRide(pen, { ...ride('rest-ride', 5), movingMin: 25, endedAt: 3000 }, ALL, team, 3000).pen
    expect(isTired(after, 'r1')).toBe(false)
  })
})

describe('losing a bout to a friend', () => {
  const row = (id: string, winner: 'a' | 'b', ended: 'won' | 'timeout' = 'won') => ({
    id,
    a: 'me',
    status: 'over',
    winner,
    ended,
    aTeam: [
      { id: 'pet.dog', level: 5 },
      { id: 'pet.crab', level: 5 },
      { id: 'pet.ufo', level: 5 },
    ],
    bTeam: [
      { id: 'pet.goose', level: 5 },
      { id: 'pet.goose', level: 5 },
      { id: 'pet.goose', level: 5 },
    ],
  })
  const pets = { ...pickStarter(EMPTY_PEN, 'pet.dog', 0).pen }
  const team = [{ uid: 'starter', id: 'pet.dog' }]

  it('notes old bouts on the first look without tiring anyone', () => {
    const first = tireForLostBouts(pets, [row('old', 'b')], 'me', team, 5)
    expect(first.bouts).toEqual(['old'])
    expect(first.tired).toBeUndefined()
  })

  it('tires the pets that lost a bout fought out, once, and not for a win or a timeout', () => {
    const pen = { ...pets, bouts: [] as string[] }
    const lost = tireForLostBouts(pen, [row('b1', 'b'), row('b2', 'a'), row('b3', 'b', 'timeout')], 'me', team, 5)
    expect(lost.tired).toEqual({ starter: 5 })
    expect(lost.bouts).toEqual(['b1', 'b2', 'b3'])
    expect(tireForLostBouts(lost, [row('b1', 'b')], 'me', team, 9)).toBe(lost)
    expect(readPen(JSON.parse(JSON.stringify(lost)))).toEqual(lost)
  })
  it('starts afresh a fight half fought under older rules: no loss, nothing spent, the find waiting (Mac test, 25 Dec 2026)', () => {
    const e0: Encounter = { rideId: 'r', kind: 'pet.dog', level: 5, atKm: 1, endsAt: 9e15, turns: [], team: [], state: 'open' }
    const started = fightWith(e0, [
      { id: 'pet.crab', level: 20 },
      { id: 'pet.ufo', level: 20 },
      { id: 'pet.dog', level: 20 },
    ])
    const { rules: _r, ...old } = { ...started, turns: [{ kind: 'rest' as const }], gels: [0], throws: [0], ballHeld: 'k', knocked: 1 }
    const back = readPen({ pets: [], encounters: [old], rides: [] }).encounters[0]!
    expect(back).toMatchObject({ rideId: 'r', state: 'open', turns: [], team: [], knocked: 1 })
    expect(back.ballHeld).toBeUndefined()
    expect(back.gels).toBeUndefined()
    expect(readPen({ pets: [], encounters: [{ ...old, state: 'won' }], rides: [] }).encounters[0]!.state).toBe('open')
    // one fought under these rules keeps its turns
    expect(readPen({ pets: [], encounters: [{ ...started, turns: [{ kind: 'rest' }] }], rides: [] }).encounters[0]!.turns).toHaveLength(1)
  })
})

describe('two devices that each picked a starter', () => {
  const pick = (kind: string, name: string, xp: number, caughtAt: number, more: Partial<Caught> = {}): Caught => ({ uid: 'starter', kind, name, look: 'plain' as Caught['look'], xp, caughtAt, ...more })
  const pen = (...pets: Caught[]): Pen => ({ ...EMPTY_PEN, pets })
  const old = pick('pet.pigeon', 'Biscuit', 900, 1_000)
  const caught: Caught = { uid: 'ride-7', kind: 'pet.dog', name: 'Rex', look: 'plain' as Caught['look'], xp: 40, caughtAt: 2_000 }
  const fresh = pick('pet.crab', 'Crabby', 10, 5_000)

  it('keep the starter picked first, whole, and the same on both devices', () => {
    const here = mergePens(pen(fresh), pen(old, caught))
    const there = mergePens(pen(old, caught), pen(fresh))
    expect(here.pets).toEqual(there.pets)
    expect(here.pets.find((p) => p.uid === 'starter')).toEqual(old)
    expect(here.pets.find((p) => p.uid === 'ride-7')).toEqual(caught)
  })

  it('keep a starter that has evolved since, with what was caught after it', () => {
    const evolved = { ...old, kind: nextStages('pet.pigeon')[0]!.into, evolvedAt: 3_000 }
    for (const [a, b] of [[pen(fresh), pen(evolved, caught)], [pen(evolved, caught), pen(fresh)]] as const) {
      const m = mergePens(a, b)
      expect(m.pets.find((p) => p.uid === 'starter')).toEqual(evolved)
      expect(m.pets.find((p) => p.uid === 'ride-7')).toEqual(caught)
    }
  })

  it('still put one Hoggeymon’s two copies together the same way either side', () => {
    const grown = nextStages('pet.pigeon')[0]!.into
    const evolvedHere = { ...old, kind: grown, evolvedAt: 3_000 }
    const xpThere = { ...old, xp: 1_500 }
    const one = mergePens(pen(evolvedHere), pen(xpThere))
    expect(one).toEqual(mergePens(pen(xpThere), pen(evolvedHere)))
    expect(one.pets[0]).toMatchObject({ kind: grown, xp: 1_500, name: 'Biscuit' })
  })
})

describe('a fight met out walking', () => {
  it('is fought then and there once started, and a ride’s or a quest’s find isn’t', () => {
    const e = grassEncounter('hub.millbrook', ['tr.guard.millbrook'], new Set(), 0, 3)!
    expect(e).not.toBeNull()
    expect(meetsNow(e, 1)).toBe(false)
    const on = { ...e, team: [{ uid: 'a', kind: 'pet.dog', level: 5 }] } as unknown as typeof e
    expect(meetsNow(on, 1)).toBe(true)
    expect(meetsNow({ ...on, state: 'gone' }, 1)).toBe(false)
    expect(meetsNow({ ...on, grass: undefined }, 1)).toBe(false)
    expect(meetsNow({ ...on, rideId: 'quest:quest.quay.lamp:1' }, 1)).toBe(false)
    expect(meetsNow(on, on.endsAt)).toBe(false)
  })
})
