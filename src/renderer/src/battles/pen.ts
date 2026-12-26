// The pen while the app runs (pet battles, step 4, pet-battles branch): the
// pets the rider has caught, the wild ones waiting to be beaten, and the rides
// already looked at. Kept in kv `battles.pen` (synced, so every device of the
// rider's has the same pen). After each real ride past 10 km a possible pet
// may turn up (core/battles/catching.ts); the rider has a day to beat it off
// the bike and a Hog ball from the Trough keeps it.
import { newLuck } from './luck'
import type { Habitat } from '@core/battles/habitats'
import { HOURS_IDS } from '@core/battles/power'
import { isSyncedRide } from '@core/community/activity'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  EMPTY_PEN,
  GRASS_STEP_CHANCE,
  grassEncounter,
  penWithFound,
  penWithHours,
  tireForLostBouts,
  tireTeam,
  TIRED_RIDE_MIN,
  letGo,
  settleName,
  penAfterRide,
  pickStarter,
  readPen,
  renamePet,
  takeWildTurn,
  fightWith,
  wakePets,
  type Caught,
  type Encounter,
  type Pen,
} from '@core/battles/catching'
import { boutView, type BoutRow, type TeamPick, type Turn } from '@core/battles/match'
import { cameOut, metFromSave } from '@core/battles/dex/index-list'
import { NO_GYMS, readGyms } from '@core/battles/gyms'
import { levelForXp } from '@core/battles/xp'
import { BAIT_FINDS, baitAfterFind, baitLeft } from '@core/battles/items'
import { earnFromRide, earnFromWin, type Gain } from '@core/battles/earn-xp'
import { throwBall, throwKey } from '@core/battles/throw'
import { hasBlockedWords } from '@core/community/filter'
import { db } from '../db/db'
import { readBank, spendCharge } from './bank'
import { readTeamMembers, readTeamPicks, readTeamUids } from './team'
import { GUARDS_KEY, readGuards } from './guards'
import { featsAfterRide } from './feats'
import type { RideMarks } from '@core/battles/ride-marks'
import { evolve, keepSeen, knownStages, markSeen, notNow, readyToEvolve, type StagesOf } from '@core/battles/evolution'
import { petKind } from '@core/battles/pets'
import { evolvedMemory } from '@core/battles/evolve'
import { freshMemory } from '@core/battles/learnset'
import { MOVES_KEY, readMoveMemories, setMoveMemory } from './move-picks'

export const PEN_KEY = 'battles.pen'
/** gyms.ts's key, written here as gyms.ts reads this file. */
const GYMS_KEY = 'battles.gyms'
export const HOG_BALL = 'hog-ball'

/** A name as given, refused when it has a listed word. */
function named(name: string): string {
  if (hasBlockedWords(name)) throw new Error('Pick another name.')
  return name.trim().slice(0, 24)
}

export async function readPenNow(): Promise<Pen> {
  try {
    return readPen((await db().kv.get(PEN_KEY))?.value)
  } catch {
    return EMPTY_PEN
  }
}

/**
 * Read, change and write the pen in one go, so two changes never cross. A change that hands back the pen it was given
 * writes nothing: the pen syncs, and every write starts another sync, so a pass after each sync that wrote the pen when
 * nothing had changed would sync for ever (25 December 2026).
 */
export async function changePen<T>(f: (pen: Pen) => { pen: Pen; out: T }): Promise<T> {
  return db().transaction('rw', db().kv, async () => {
    const was = readPen((await db().kv.get(PEN_KEY))?.value)
    const { pen, out } = f(was)
    // whoever the change brought in counts as met, for the index: a find is dropped from the pen once it's over
    if (pen !== was) await db().kv.put({ key: PEN_KEY, value: keepSeen(pen) })
    return out
  })
}

/**
 * What usePen gives before the pen is read: a pen of its own, never EMPTY_PEN, which is also what a player with nothing
 * saved reads (anything waiting for the read to land and comparing with EMPTY_PEN waited for ever; 26 December 2026).
 */
export const PEN_LOADING: Pen = { pets: [], encounters: [], rides: [] }

export function usePen(): Pen {
  return useLiveQuery(readPenNow, [], PEN_LOADING)
}

/** How long Fen waits on a signed-in rider's first sync before offering a starter anyway (a sync that hangs). */
export const FIRST_SYNC_WAIT_MS = 20_000

/**
 * Whether the pen may still be on its way from the account: signed in on a device whose first sync this launch hasn't
 * finished or failed. A second device, not synced yet, reads nothing saved, and offering a starter there gave a rider
 * with a team a second one under the same id (the Mac's find, 26 December 2026). Signed out or offline, nothing waits.
 */
export function mayStillSync(c: { signedIn: boolean; available: boolean; lastSyncAt: number | null; lastError: string | null }): boolean {
  return c.available && c.signedIn && c.lastSyncAt === null && c.lastError === null
}

/** Whether Fen should greet the player with a starter to pick: the pen has been read, holds nobody, and isn't on its way. */
export function fenGreets(pen: Pen, syncing = false): boolean {
  return pen !== PEN_LOADING && !syncing && !pen.pets.length
}

/** Minutes ridden for real, ever: what makes a pet possible. */
async function minutesRidden(): Promise<number> {
  let s = 0
  await db().rides.each((r) => {
    if (!r.simulated) s += r.movingS
  })
  return s / 60
}

/**
 * Hours ridden for real, ever, for the hours specials (power.ts): every CrankHog ride and every ride synced from
 * intervals.icu or Garmin Connect, from before Hoggeymon too, a synced one left out when a CrankHog ride started within
 * 90 seconds of it (the same ride twice).
 */
async function hoursRidden(): Promise<number> {
  const starts: number[] = []
  let s = 0
  await db().rides.each((r) => {
    if (r.simulated) return
    s += r.movingS
    starts.push(r.startedAt)
  })
  await db().activities.each((a) => {
    if (!isSyncedRide(a) || starts.some((t) => Math.abs(t - a.startedAt) < 90_000)) return
    s += a.movingS
  })
  return s / 3600
}

/** Gives the hours specials due. Never throws. */
export async function hoursSpecials(): Promise<Caught[]> {
  try {
    if (!HOURS_IDS.length) return []
    const hours = await hoursRidden()
    return await changePen((pen) => {
      const r = penWithHours(pen, hours, HOURS_IDS, Date.now())
      return { pen: r.pen, out: r.added }
    })
  } catch {
    return []
  }
}

/**
 * Look at a ride just saved for a wild pet. Never throws: a ride that can't be
 * looked at brings nothing, and the save goes on.
 */
export async function catchFromRide(ride: {
  rideId: string
  simulated: boolean
  distanceM: number
  movingS: number
  endedAt: number
  /** What the ride doesn't keep itself, for the feats. */
  marks?: RideMarks
}): Promise<Encounter | null> {
  try {
    if (ride.simulated) return null
    await hoursSpecials()
    const [minutes, team, beaten, feats] = await Promise.all([
      minutesRidden(),
      readTeamPicks(),
      db()
        .kv.get(GUARDS_KEY)
        .then((r) => readGuards(r?.value)),
      featsAfterRide(ride.rideId, ride.marks),
    ])
    return await changePen((pen) => {
      const r = penAfterRide(
        pen,
        { id: ride.rideId, km: ride.distanceM / 1000, endedAt: ride.endedAt, real: true, movingMin: ride.movingS / 60 },
        minutes,
        team,
        Date.now(),
        beaten,
        feats,
      )
      return { pen: r.pen, out: r.met }
    })
  } catch {
    return null
  }
}

/** Start (or start over) the fight with a wild pet with this team. */
export const startFight = (rideId: string, team: readonly TeamPick[]) =>
  changePen((pen) => ({ pen: { ...pen, encounters: pen.encounters.map((e) => (e.rideId === rideId ? fightWith(e, team, newLuck()) : e)) }, out: null }))

/** One of the rider's turns against a wild pet: a move spends a banked charge first. Throws the reason it can't go. */
export async function wildTurn(
  rideId: string,
  turn: Turn,
  /** Take an energy gel this round instead (items.ts): `spendGel` spends one, once the gel is sure to do something. */
  spendGel?: () => Promise<void>,
): Promise<{ lost: boolean; won: boolean }> {
  const pen = await readPenNow()
  const e = pen.encounters.find((x) => x.rideId === rideId)
  if (!e) throw new Error('It has wandered off.')
  const bank = (await readBank()).charges
  const check = takeWildTurn(e, turn, bank, Date.now(), !!spendGel)
  if (check.problem) throw new Error(check.problem)
  if (spendGel) await spendGel()
  else if (turn.kind === 'move' && !(await spendCharge(turn.moveId))) throw new Error('No charge banked. Ride it to bank one.')
  const uids = check.lost ? await readTeamUids() : []
  return changePen((p) => {
    const now = p.encounters.find((x) => x.rideId === rideId)
    if (!now || now.turns.length !== e.turns.length || now.state !== e.state) throw new Error('Something changed. Try again.')
    const next = { ...p, encounters: p.encounters.map((x) => (x.rideId === rideId ? check.encounter : x)) }
    return { pen: tireTeam(next, uids, Date.now()), out: { lost: check.lost, won: check.knocked } }
  })
}

/** A key for spending the ball once for this catch, whatever device or retry. */
export const ballKey = (rideId: string): string =>
  `ball-${[...rideId]
    .filter((c) => /[A-Za-z0-9-]/.test(c))
    .join('')
    .slice(-50)}`.padEnd(8, '0')

/** What a throw came to, for the fight screen: caught (in the pen, named later), or missed and the wild one's go. */
export interface ThrowResult {
  readonly caught: Caught | null
  readonly chance: number
  readonly lost: boolean
  /** The XP a catch earned the team. */
  readonly gains: readonly Gain[]
}

/**
 * A Hog ball thrown in a wild fight (core/battles/throw.ts): checked, the ball spent by this throw's own key (the
 * old one-a-catch key for one beaten before throws came in), then the throw played into the pen. A miss that lets the
 * wild one win tires the team, as any lost fight does.
 */
export async function throwAtWild(rideId: string, spendBall: (key: string) => Promise<boolean>): Promise<ThrowResult> {
  // checked before any ball is spent (an old win that no longer replays as a win says so and keeps the ball), then
  // the throw's key goes on the find first, so a throw cut short by the app closing finishes with that same ball
  const key = await changePen((pen) => {
    const e = pen.encounters.find((x) => x.rideId === rideId)
    const dry = throwBall(pen, rideId, Date.now())
    if (dry.problem || !e) throw new Error(dry.problem ?? 'Nothing to throw at.')
    if (e.ballHeld) return { pen, out: e.ballHeld }
    const k = e.state === 'won' ? ballKey(rideId) : throwKey(e)
    return { pen: { ...pen, encounters: pen.encounters.map((x) => (x.rideId === rideId ? { ...x, ballHeld: k } : x)) }, out: k }
  })
  if (!(await spendBall(key))) {
    await changePen((pen) => ({
      pen: { ...pen, encounters: pen.encounters.map((x) => (x.rideId === rideId && x.ballHeld ? (({ ballHeld: _b, ...rest }) => rest)(x) : x)) },
      out: null,
    }))
    throw new Error('You have no Hog balls. Buy them in a town shop or the Trough.')
  }
  const uids = await readTeamUids()
  return changePen((pen) => {
    const e = pen.encounters.find((x) => x.rideId === rideId)
    if (!e || e.ballHeld !== key) throw new Error('Something changed. Try again.')
    const now = Date.now()
    const t = throwBall(pen, rideId, now)
    if (t.problem) throw new Error(t.problem)
    let out = t.lost ? tireTeam(t.pen, uids, now) : t.pen
    let gains: Gain[] = []
    // a catch pays as a win does (Ray, 25 Dec 2026), in the same save as the catch, so closing the app can't lose it
    if (t.caught) ({ pen: out, gains } = earnFromWin(out, uids, `wild:${rideId}`, e.level, now))
    return { pen: out, out: { caught: t.caught, chance: t.chance, lost: t.lost, gains } }
  })
}

/** A step in the long grass of `map`: now and then a pet that lives there jumps out (grassEncounter). Never throws. */
export async function foundInGrass(map: string, habitat: Habitat = 'grass'): Promise<Encounter | null> {
  try {
    if (Math.random() >= GRASS_STEP_CHANCE) return null
    const beaten = readGuards((await db().kv.get(GUARDS_KEY))?.value)
    const now = Date.now()
    return await changePen((pen) => {
      const baited = baitLeft(pen.baits) > 0
      const e = grassEncounter(map, beaten, new Set(pen.pets.map((p) => p.kind)), now, now, habitat, baited)
      if (!e) return { pen, out: e }
      const found = penWithFound(pen, e, now)
      const baits = baited ? baitAfterFind(pen.baits) : pen.baits
      return { pen: { ...found, ...(baits ? { baits } : {}) }, out: e }
    })
  } catch {
    return null
  }
}

/** Hours a side quest's find waits by where the quest put it out, before it wanders off (the giver puts it out again). */
export const QUEST_FIND_HOURS = 24

/** A side quest's find put out on `map` (hub/quests.ts), as a find in the grass is; the one already out, if it is. */
export async function putOutQuestFind(
  find: { readonly kind: string; readonly level: number; readonly id: string },
  map: string,
  habitat: Habitat,
): Promise<Encounter> {
  const now = Date.now()
  return changePen((pen) => {
    const had = pen.encounters.find((x) => x.rideId === find.id)
    if (had) return { pen, out: had }
    const e: Encounter = {
      rideId: find.id,
      kind: find.kind,
      level: find.level,
      atKm: 0,
      endsAt: now + QUEST_FIND_HOURS * 3600_000,
      turns: [],
      team: [],
      state: 'open',
      grass: map,
      habitat,
    }
    return { pen: penWithFound(pen, e, now), out: e }
  })
}

export const letPetGo = (rideId: string) => changePen((pen) => ({ pen: letGo(pen, rideId), out: null }))

export async function chooseStarter(kind: string, name: string): Promise<void> {
  await changePen((pen) => {
    const r = pickStarter(pen, kind, Date.now(), named(name))
    if (r.problem) throw new Error(r.problem)
    return { pen: r.pen, out: null }
  })
}

export const renameInPen = (uid: string, name: string) => changePen((pen) => ({ pen: renamePet(pen, uid, named(name)), out: null }))

/** The name box answered for one just caught: the rider's name, or empty to keep the one it came with. */
export const nameCaught = (uid: string, name: string) => changePen((pen) => ({ pen: settleName(pen, uid, name.trim() ? named(name) : ''), out: null }))

/**
 * These tired pets ready again (a recovery shake for one, a feed bag for the team): `spend` spends the item once it's
 * sure there's someone to wake.
 */
export async function wakeInPen(uids: readonly string[], spend: () => Promise<void>): Promise<void> {
  const pen = await readPenNow()
  const up = uids.filter((u) => u in (pen.tired ?? {}))
  if (!up.length) throw new Error('Nobody here is tired.')
  await spend()
  await changePen((p) => ({ pen: wakePets(p, up, Date.now()), out: null }))
}

/** A scent bait put down: the next BAIT_FINDS finds lean rarer. `key` is the purchase's (sorts by time). */
export async function baitInPen(key: string, spend: () => Promise<void>): Promise<void> {
  await spend()
  await changePen((p) => ({ pen: { ...p, baits: { ...(p.baits ?? {}), [key]: BAIT_FINDS } }, out: null }))
}

/** A lost fight wears out the team that lost it (core/battles/catching.ts `tireTeam`). */
export async function tireTheTeam(): Promise<void> {
  const uids = await readTeamUids()
  await changePen((pen) => ({ pen: tireTeam(pen, uids, Date.now()), out: null }))
}

/** These kinds met (come up against in a fight, or lent by the Pen): the index opens their cards. Never throws. */
export async function meet(kinds: readonly string[]): Promise<void> {
  try {
    const known = kinds.filter((k) => petKind(k))
    if (known.length) await changePen((pen) => ({ pen: markSeen(pen, ...known), out: null }))
  } catch {
    // met again the next time they come out
  }
}

/**
 * Fills in whoever a save from before the index shows the rider has met: in the pen, found, and on the teams of the
 * guards, gyms and trainers they've beaten. Writes nothing once that's down. Never throws.
 */
export async function meetFromSave(): Promise<void> {
  try {
    const [guards, gyms] = await Promise.all([db().kv.get(GUARDS_KEY), db().kv.get(GYMS_KEY)])
    const badges = (gyms ? readGyms(gyms.value) : NO_GYMS).badges
    await changePen((pen) => {
      const topLevel = Math.max(1, ...pen.pets.map((p) => levelForXp(p.xp)))
      return { pen: markSeen(keepSeen(pen), ...metFromSave({ guards: readGuards(guards?.value), badges, wins: pen.earned?.wins ?? [], topLevel })), out: null }
    })
  } catch {
    // tried again the next time the town opens
  }
}

/** Finished bouts already looked at for who came out, this launch. */
const lookedAt = new Set<string>()

/** Whoever a friend sent out in a finished bout counts as met, even if its last rounds were never watched. */
async function meetInBouts(rows: readonly BoutRow[], me: string): Promise<void> {
  const fresh = rows.filter((r) => r.status === 'over' && !lookedAt.has(`${me} ${r.id}`))
  if (!fresh.length) return
  await meet(
    fresh.flatMap((r) => {
      const v = boutView(r, me)
      return v?.bout ? cameOut(v.bout, v.side === 'a' ? 'b' : 'a') : []
    }),
  )
  for (const r of fresh) lookedAt.add(`${me} ${r.id}`)
}

/** After the bouts are read: a bout lost to a friend wears out the pets that lost it (once each). Never throws. */
export async function tireAfterBouts(rows: readonly BoutRow[], me: string): Promise<void> {
  try {
    if (!rows.some((r) => r.status === 'over')) return
    await meetInBouts(rows, me)
    const team = await readTeamMembers()
    const pen = await readPenNow()
    if (tireForLostBouts(pen, rows, me, team, Date.now()) === pen) return
    await changePen((p) => ({ pen: tireForLostBouts(p, rows, me, team, Date.now()), out: null }))
  } catch {
    // a bout that can't be looked at now is looked at on the next read
  }
}

/** A real ride's XP for the pets on the team (core/battles/earn-xp.ts). Never throws: the save goes on. */
export async function xpFromRide(ride: { rideId: string; simulated: boolean; movingS: number; startedAt?: number }): Promise<Gain[]> {
  if (ride.simulated) return []
  try {
    // a ride long enough to rest a tired team pays them too (core/battles/catching.ts TIRED_RIDE_MIN)
    const uids = await readTeamUids(ride.movingS >= TIRED_RIDE_MIN * 60)
    return await changePen((pen) => {
      // when it started too, so its copies from Garmin or intervals.icu never earn again (synced-rides.ts)
      const span = ride.startedAt !== undefined ? { at: ride.startedAt, s: Math.round(ride.movingS) } : undefined
      const r = earnFromRide(pen, uids, ride.rideId, ride.movingS, span)
      return { pen: r.pen, out: r.gains }
    })
  } catch {
    return []
  }
}

/** A win's XP for the team, if it still counts today: `key` is trainer:<id>, gym:<id>, wild:<rideId> or bout:<id>. */
export async function xpFromWin(key: string, foeLevel: number): Promise<Gain[]> {
  try {
    const uids = await readTeamUids()
    return await changePen((pen) => {
      const r = earnFromWin(pen, uids, key, foeLevel, Date.now())
      return { pen: r.pen, out: r.gains }
    })
  } catch {
    return []
  }
}

/** The evolution lines the app goes by (evolution.ts: a stand-in until the lines land). */
export const STAGES: StagesOf = knownStages

/** Yes to evolving: it becomes its next stage, keeping its name, look, level, XP and the moves in its head. */
export async function evolveInPen(uid: string): Promise<void> {
  const into = await changePen((pen) => {
    const p = pen.pets.find((x) => x.uid === uid)
    // asked from the scene, a not now said earlier doesn't hold it back
    const to = p ? readyToEvolve({ ...p, notNowAt: undefined }, STAGES) : null
    return {
      pen: p && to ? evolve({ ...pen, pets: pen.pets.map((x) => (x.uid === uid ? { ...x, notNowAt: undefined } : x)) }, uid, STAGES, Date.now()) : pen,
      out: to ? { to, kind: p!.kind } : null,
    }
  })
  if (!into) return
  const mems = readMoveMemories((await db().kv.get(MOVES_KEY))?.value)
  const type = petKind(into.kind)?.type
  const had = mems[uid] ?? (type ? freshMemory(type) : null)
  if (had) await setMoveMemory(uid, evolvedMemory(into.to, had))
}

/** Not now: it asks again after its next level. */
export const notNowInPen = (uid: string) => changePen((pen) => ({ pen: notNow(pen, uid), out: null }))
