import { describe, expect, it } from 'vitest'
import { bankSavedRide, charges, EMPTY_BANK_RECORD, foldBank, KEPT_RIDES, LOG_DAYS, mergeBankRecords, payFor, readBankRecord, spendFrom, type BankRecord } from './bank'
import type { Sample } from './clean'

const flat = (w: number, s: number): Sample[] => Array.from({ length: s }, () => ({ watts: w, rpm: 90 }))
/** A ride that banks one Snap at FTP 250. */
const snapRide = [...flat(150, 60), ...flat(400, 8), ...flat(150, 60)]
const easy = flat(150, 120)
/** Through the cloud and back: jsonb keeps no key order, so keys come back sorted. */
const cloud = (r: BankRecord): BankRecord =>
  readBankRecord(JSON.parse(JSON.stringify(r, (_k, v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([x], [y]) => (x < y ? -1 : 1))) : v))))
const ride = (r: BankRecord, id: string, at: number, samples = snapRide) => bankSavedRide(r, id, samples, 250, at).record
const spent = (r: BankRecord, id: string, at: number) => spendFrom(r, 'snap', id, at) ?? r
const both = (a: BankRecord, b: BankRecord) => {
  const ab = mergeBankRecords(a, cloud(b))
  const ba = mergeBankRecords(b, cloud(a))
  expect(ab.charges).toEqual(ba.charges)
  return ab
}

describe('the bank across two devices', () => {
  const three = ride(ride(ride(EMPTY_BANK_RECORD, 'r1', 1), 'r2', 2), 'r3', 3)
  it('starts from three Snaps', () => expect(charges(three.charges, 'snap')).toBe(3))

  it('keeps spending done on the other device when this one saves a ride that banks nothing', () => {
    const b = spent(spent(spent(three, 's1', 10), 's2', 11), 's3', 12)
    const a = ride(three, 'r4', 20, easy)
    expect(charges(both(a, b).charges, 'snap')).toBe(0)
  })
  it('counts spending on both devices, offline at once', () => {
    const a = spent(three, 'a1', 10)
    const b = spent(spent(three, 'b1', 11), 'b2', 12)
    expect(charges(both(a, b).charges, 'snap')).toBe(0)
  })
  it('keeps a ride banked on one device and a charge spent on the other, the cap falling where it fell', () => {
    const a = ride(three, 'r4', 30) // full: the ride's charge has no room
    const b = spent(three, 'b1', 20)
    // spent at 20, then the ride at 30 fills it again
    expect(charges(both(a, b).charges, 'snap')).toBe(3)
    const c = spent(three, 'c1', 40)
    // the ride at 30 found it full, then one spent at 40
    expect(charges(both(a, c).charges, 'snap')).toBe(2)
  })
  it('pays a friend’s bout turn once, on whichever device', () => {
    const a = payFor(three, 'snap', 'bout:1', 10)
    const b = payFor(three, 'snap', 'bout:1', 11)
    expect(charges(both(a, b).charges, 'snap')).toBe(2)
  })
  it('never pays an old ride again past KEPT_RIDES, through the cloud’s key order', () => {
    let a = EMPTY_BANK_RECORD
    let b = EMPTY_BANK_RECORD
    for (let i = 0; i < KEPT_RIDES + 40; i++) {
      a = ride(a, `a${i}`, 1000 + i * 10)
      b = ride(b, `b${i}`, 1005 + i * 10)
      if (i % 3 === 0) a = spent(a, `sa${i}`, 1007 + i * 10)
      if (i % 4 === 0) b = spent(b, `sb${i}`, 1008 + i * 10)
      if (i % 7 === 0) {
        a = mergeBankRecords(a, cloud(b))
        b = mergeBankRecords(b, cloud(a))
      }
    }
    const once = both(a, b)
    expect(Object.keys(once.rides)).toHaveLength(KEPT_RIDES)
    // merging again, either way round, any number of times, changes nothing
    const twice = mergeBankRecords(cloud(once), cloud(mergeBankRecords(b, cloud(once))))
    expect(twice.charges).toEqual(once.charges)
    expect(twice.log.length).toBe(once.log.length)
  })
  it('folds old changes into the base without changing the count, and a folded bank merges with an unfolded one', () => {
    const a = spent(three, 's1', 10)
    const later = 10 + (LOG_DAYS + 1) * 86_400_000
    const folded = foldBank(a, later)
    expect(folded.log).toHaveLength(0)
    expect(folded.charges).toEqual(a.charges)
    expect(both(folded, a).charges).toEqual(a.charges)
    // a change made since on the other device still counts
    expect(charges(both(folded, spent(a, 's2', later - 1)).charges, 'snap')).toBe(1)
  })
  it('carries a bank from before the log over with the same charges', () => {
    const old = { charges: { snap: 2, root: 1 }, rides: { x: [{ moveId: 'snap', atS: 1, clean: 0.9 }] }, paid: ['bout:9'] }
    const r = readBankRecord(old)
    expect(r.charges).toEqual({ snap: 2, root: 1 })
    expect(bankSavedRide(r, 'x', snapRide, 250, 5).banked).toBeNull()
    expect(payFor(r, 'snap', 'bout:9', 5)).toBe(r)
    // two devices carried over from the same copy, each spending once
    expect(charges(both(spent(r, 'a', 5), spent(r, 'b', 6)).charges, 'snap')).toBe(0)
  })
})
