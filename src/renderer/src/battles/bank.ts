// The charge bank while the app runs (pet battles, on the pet-battles branch):
// after each real ride, every move's ask the ride rode cleanly enough banks a
// charge, up to three a move, for bouts off the bike. Kept in kv
// `battles.bank` (synced, so every device of the rider's fights from the same
// bank), with what each of the last rides banked, so a ride banks once
// whichever device saved it and its card can say what it gave.
import { useLiveQuery } from 'dexie-react-hooks'
import { bankSavedRide, payFor, readBankRecord, rideBanked, samplesOf, spendFrom, type Bank, type BankRecord, type Banked } from '@core/battles/bank'
import { battleFtp } from '@core/battles/clean'
import type { AthleteSnapshot } from '@core/ride/types'
import type { RideRecord } from '@core/ride/recorder'
import { db } from '../db/db'

export const BANK_KEY = 'battles.bank'

/** The bank as kv has it. Never throws: nothing, or a database that can't be read, is an empty bank. */
export async function readBank(): Promise<BankRecord> {
  try {
    return readBankRecord((await db().kv.get(BANK_KEY))?.value)
  } catch {
    return readBankRecord(null)
  }
}

/**
 * Bank a ride just saved. Only a real ride with a real FTP banks (a simulated
 * ride, or the app's stand-in FTP, never does). Never throws: a ride that
 * can't be banked just isn't, and the save goes on.
 */
export async function bankFinishedRide(ride: {
  rideId: string
  /** When the ride started (ms): where its charges fall among the spending. */
  startedAt: number
  simulated: boolean
  athlete: AthleteSnapshot
  records: readonly RideRecord[]
}): Promise<readonly Banked[]> {
  try {
    if (ride.simulated || ride.athlete.ftpDefault) return []
    const ftp = battleFtp(ride.athlete.ftpW)
    if (!ftp) return []
    const samples = samplesOf(ride.records)
    return await db().transaction('rw', db().kv, async () => {
      const { record, banked } = bankSavedRide(await readBank(), ride.rideId, samples, ftp, ride.startedAt)
      if (banked === null) return []
      await db().kv.put({ key: BANK_KEY, value: record })
      return banked
    })
  } catch {
    return []
  }
}

/** What a ride banked, by move, once read: null until then, or when it wasn't banked. */
export function useRideBanked(rideId: string): Readonly<Record<string, number>> | null {
  return useLiveQuery(async () => rideBanked(await readBank(), rideId), [rideId], null)
}

/** Spend one charge of a move for a fight against the app (a wild pet, a gym). False when there's none to spend (a free move always goes). */
export async function spendCharge(moveId: string): Promise<boolean> {
  // read and written in one go, so a ride banking at the same moment never brings a spent charge back
  return db().transaction('rw', db().kv, async () => {
    const record = await readBank()
    const next = spendFrom(record, moveId, crypto.randomUUID(), Date.now())
    if (!next) return false
    if (next !== record) await db().kv.put({ key: BANK_KEY, value: next })
    return true
  })
}

/** Pay for a turn a friend's bout has taken, once however often it's called for it (core/battles/bank.ts `payFor`). */
export async function payForTurn(moveId: string, key: string): Promise<void> {
  await db().transaction('rw', db().kv, async () => {
    const record = await readBank()
    const next = payFor(record, moveId, key)
    if (next !== record) await db().kv.put({ key: BANK_KEY, value: next })
  })
}

/** The charges as kv has them, kept up to date. */
export function useCharges(): Bank {
  return useLiveQuery(async () => (await readBank()).charges, [], {})
}
