// Gym leaders while the app runs (step 4b, pet-battles branch): the badges and
// the fight going on, kept in kv `battles.gyms` (synced). The rules are
// core/battles/gyms.ts; a move spends a banked charge, as in every fight.
import { newLuck } from './luck'
import { useLiveQuery } from 'dexie-react-hooks'
import { enterGym, NO_GYMS, readGyms, takeGymTurn, type Gyms } from '@core/battles/gyms'
import type { TeamPick, Turn } from '@core/battles/match'
import { db } from '../db/db'
import { readBank, spendCharge } from './bank'
import { tireTheTeam } from './pen'

export const GYMS_KEY = 'battles.gyms'

export async function readGymsNow(): Promise<Gyms> {
  try {
    return readGyms((await db().kv.get(GYMS_KEY))?.value)
  } catch {
    return NO_GYMS
  }
}

export function useGyms(): Gyms {
  return useLiveQuery(readGymsNow, [], NO_GYMS)
}

const write = (gyms: Gyms) => db().kv.put({ key: GYMS_KEY, value: gyms })

/** Walk into a gym with this team. Throws why not. */
export async function walkIn(gymId: string, team: readonly TeamPick[]): Promise<void> {
  const r = enterGym(await readGymsNow(), gymId, team, newLuck())
  if (r.problem) throw new Error(r.problem)
  await write(r.gyms)
}

export const walkOut = async (): Promise<void> => {
  await write({ ...(await readGymsNow()), run: null })
}

/** One turn at the gym: a move spends a banked charge first. Throws why it can't go. */
export async function gymTurn(turn: Turn, spendGel?: () => Promise<void>): Promise<'won' | 'lost' | null> {
  const gyms = await readGymsNow()
  const bank = (await readBank()).charges
  const r = takeGymTurn(gyms, turn, bank, Date.now(), !!spendGel)
  if (r.problem) throw new Error(r.problem)
  if (spendGel) await spendGel()
  else if (turn.kind === 'move' && !(await spendCharge(turn.moveId))) throw new Error('No charge banked. Ride it to bank one.')
  await write(r.gyms)
  if (r.result === 'lost') await tireTheTeam()
  return r.result
}
