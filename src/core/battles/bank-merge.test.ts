import { describe, expect, it } from 'vitest'
import { bankSavedRide, charges, countBanked, EMPTY_BANK_RECORD, foldBank, LOG_DAYS, mergeBankRecords, payFor, readBankRecord, rideBanked, spendFrom, type BankRecord } from './bank'
import type { Sample } from './clean'

const DAY = 86_400_000
const flat = (w: number, s: number): Sample[] => Array.from({ length: s }, () => ({ watts: w, rpm: 90 }))
/** A ride that banks one Snap at FTP 250. */
const snapRide = [...flat(150, 60), ...flat(400, 8), ...flat(150, 60)]
const easy = flat(150, 120)
/** Through the cloud and back: jsonb keeps no key order, so keys come back sorted. */
const cloud = (r: BankRecord): BankRecord =>
  readBankRecord(JSON.parse(JSON.stringify(r, (_k, v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([x], [y]) => (x < y ? -1 : 1))) : v))))
const ride = (r: BankRecord, id: string, at: number, samples = snapRide) => bankSavedRide(r, id, samples, 250, at, at).record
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
    const b = spent(spent(three, 'b1', 20), 'b2', 21)
    const a = ride(spent(three, 'a1', 25), 'r4', 30) // spent one, then a ride filled it again
    // 3, two spent on B, one on A, then the ride's one: 1
    expect(charges(both(a, b).charges, 'snap')).toBe(1)
  })
  it('pays a friend’s bout turn once, on whichever device', () => {
    const a = payFor(three, 'snap', 'bout:1', 10)
    const b = payFor(three, 'snap', 'bout:1', 11)
    expect(charges(both(a, b).charges, 'snap')).toBe(2)
  })
  it('never pays a ride again, through the cloud’s key order, and stays small', () => {
    let a = EMPTY_BANK_RECORD
    let b = EMPTY_BANK_RECORD
    for (let i = 0; i < 100; i++) {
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
    // merging again, either way round, any number of times, changes nothing
    const twice = mergeBankRecords(cloud(once), cloud(mergeBankRecords(b, cloud(once))))
    expect(twice.charges).toEqual(once.charges)
    expect(twice.log.length).toBe(once.log.length)
    // a ride keeps counts by move, never more than three, and one with no room banked nothing
    for (const e of once.log) for (const n of Object.values(e.got ?? {})) expect(n).toBeLessThanOrEqual(3)
    expect(rideBanked(once, 'a99')).toEqual({})
    expect(JSON.stringify(once).length).toBeLessThan(80_000)
  })
  it('never pays a folded ride again when the other device banks it too', () => {
    const later = 100 + (LOG_DAYS + 1) * 86_400_000
    const a = foldBank(spent(ride(EMPTY_BANK_RECORD, 'x', 100), 's', 101), later)
    const b = ride(EMPTY_BANK_RECORD, 'x', 100)
    expect(charges(both(a, b).charges, 'snap')).toBe(0)
    // and a device that has folded it won't bank it again
    expect(bankSavedRide(a, 'x', snapRide, 250, 100, later).banked).toBeNull()
  })
  it('loses nothing from a device away for weeks while the other rides on', () => {
    const day = 86_400_000
    let a = three
    let b = spent(spent(three, 'b1', 5 * day), 'b2', 5 * day + 1)
    b = ride(ride(b, 'b-r1', 6 * day), 'b-r2', 7 * day)
    // A rides and spends for 60 days meanwhile
    for (let d = 10; d < 70; d++) a = spent(ride(a, `a${d}`, d * day), `a-s${d}`, d * day + 5)
    const m = both(a, b)
    // B's two spends and two rides all still in the log
    for (const id of ['spend:b1', 'spend:b2', 'ride:b-r1', 'ride:b-r2']) expect(m.log.some((e) => e.id === id)).toBe(true)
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
  it('keeps carried-over rides banked after the first change folds the log', () => {
    const r = readBankRecord({ charges: { snap: 1 }, rides: { x: [] } })
    const later = foldBank(spent(r, 's1', 5), 5 + (LOG_DAYS + 1) * DAY)
    expect(later.log).toEqual([])
    expect(bankSavedRide(later, 'x', snapRide, 250, 6, 5 + (LOG_DAYS + 2) * DAY).banked).toBeNull()
    // and a copy kept by the build before, with them in the log at time 1
    const before = readBankRecord({ charges: { snap: 1 }, base: { snap: 1 }, baseAt: 0, log: [{ id: 'ride:x', at: 1, got: {} }] })
    expect(before.old).toEqual(['x'])
    expect(bankSavedRide(foldBank(spent(before, 's1', 5), 5 + (LOG_DAYS + 1) * DAY), 'x', snapRide, 250, 6).banked).toBeNull()
  })
})

describe('a ride saved after a spend', () => {
  const H = 3_600_000
  const efforts = (n: number): Sample[] => [...flat(150, 60), ...Array.from({ length: n }, () => [...flat(400, 8), ...flat(150, 60)]).flat()]
  const three = ride(ride(ride(EMPTY_BANK_RECORD, 'r1', 1), 'r2', 2), 'r3', 3)
  it('banks what there’s room for when it’s saved, though it started before the spending (the Mac’s app case)', () => {
    // 3, then 2 spent; a ride of 2 efforts that started an hour before the spends, saved after them
    const t = 10 * H
    const after = spent(spent(three, 's1', t), 's2', t + 1)
    const saved = bankSavedRide(after, 'r4', efforts(2), 250, t - H, t + H)
    expect(countBanked(saved.banked ?? []).snap).toBe(2)
    expect(charges(saved.record.charges, 'snap')).toBe(3)
    expect(rideBanked(saved.record, 'r4')?.snap).toBe(2)
  })
  it('banks a Monday ride synced on Wednesday after Tuesday’s spending (the Mac’s bank case)', () => {
    const mon = 100 * DAY
    let r = ride(ride(ride(EMPTY_BANK_RECORD, 'm1', mon), 'm2', mon + 1), 'm3', mon + 2)
    r = spent(spent(spent(r, 't1', mon + DAY), 't2', mon + DAY + 1), 't3', mon + DAY + 2)
    expect(charges(r.charges, 'snap')).toBe(0)
    const wed = bankSavedRide(r, 'outdoor', efforts(3), 250, mon + 9 * H, mon + 2 * DAY)
    expect(countBanked(wed.banked ?? []).snap).toBe(3)
    expect(charges(wed.record.charges, 'snap')).toBe(3)
    // and through the cloud, to a device that only saw the spending, it comes out the same
    expect(charges(both(wed.record, r).charges, 'snap')).toBe(3)
  })
  it('keeps one copy of a ride two devices banked at different times, the same on both', () => {
    const a = bankSavedRide(three, 'r9', efforts(1), 250, 5, 20).record
    const b = bankSavedRide(spent(three, 'x', 15), 'r9', efforts(1), 250, 5, 30).record
    const m = both(a, b)
    expect(m.log.filter((e) => e.id === 'ride:r9')).toHaveLength(1)
    expect(m.log.find((e) => e.id === 'ride:r9')?.at).toBe(20)
  })
})
