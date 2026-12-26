import { describe, expect, it } from 'vitest'
import { EMPTY_PEN, mergePens, readPen, type Pen } from './catching'
import { earnFromRide } from './earn-xp'
import { earnFromSynced, samplesFromStreams, syncedToCount, SYNCED_BACK_MS, type SyncedRow } from './synced-rides'
import { xpForLevel } from './xp'

const H = 3_600_000
const began = Date.UTC(2026, 11, 20)
const now = Date.UTC(2026, 11, 25, 12)
const pen: Pen = {
  ...EMPTY_PEN,
  pets: [
    { uid: 'a', kind: 'pet.pigeon', name: 'Pip', look: 'plain', xp: xpForLevel(10), caughtAt: began },
    { uid: 'b', kind: 'pet.crab', name: 'Nip', look: 'plain', xp: xpForLevel(10), caughtAt: began + H },
  ],
}
const ride = (id: string, startedAt: number, mins: number, more: Partial<SyncedRow> = {}): SyncedRow => ({
  id,
  startedAt,
  movingS: mins * 60,
  sport: 'Ride',
  group: 'ride',
  source: 'intervals',
  ...more,
})

describe('rides synced from elsewhere', () => {
  it('counts outdoor and indoor rides, never runs, typed-in ones, or rides from before the Hoggeymon began', () => {
    const rows = [
      ride('out', now - 30 * H, 90),
      ride('zwift', now - 20 * H, 45, { indoor: true, sport: 'VirtualRide' }),
      ride('run', now - 10 * H, 40, { group: 'run', sport: 'Run' }),
      ride('typed', now - 8 * H, 60, { source: 'manual' }),
      ride('old', began - 24 * H, 60),
      ride('going', now - 10 * 60_000, 30),
    ]
    expect(syncedToCount(rows, [], pen, now).map((r) => r.id)).toEqual(['out', 'zwift'])
  })

  it('never lets a long history pour in: only the last two weeks', () => {
    const early = { ...pen, pets: pen.pets.map((p) => ({ ...p, caughtAt: 1 })) }
    const rows = [ride('long-ago', now - SYNCED_BACK_MS - H, 60), ride('recent', now - 2 * H, 60)]
    expect(syncedToCount(rows, [], early, now).map((r) => r.id)).toEqual(['recent'])
  })

  it('counts a ride once, from CrankHog, Garmin or intervals.icu', () => {
    const at = now - 30 * H
    const garmin = ride('garmin-1', at + 40_000, 88, { source: 'garmin' })
    const icu = ride('i1', at, 90)
    // the Garmin copy goes first, and intervals.icu's copy of it is left
    expect(syncedToCount([icu, garmin], [], pen, now).map((r) => r.id)).toEqual(['garmin-1'])
    // a CrankHog ride of the same time takes both
    expect(syncedToCount([icu, garmin], [{ startedAt: at + 60_000, movingS: 89 * 60 }], pen, now)).toEqual([])
    // once one copy earned (on another device, say), the other never does
    const paid = earnFromSynced(pen, ['a', 'b'], icu, now).pen
    expect(syncedToCount([garmin], [], paid, now)).toEqual([])
    expect(syncedToCount([garmin], [], mergePens(pen, readPen(JSON.parse(JSON.stringify(paid)))), now)).toEqual([])
    // a CrankHog ride that earned keeps its span too
    const own = earnFromRide(pen, ['a'], 'crankhog-1', 89 * 60, { at: at + 20_000, s: 89 * 60 }).pen
    expect(syncedToCount([garmin], [], own, now)).toEqual([])
  })

  it('pays the team a point a minute, rests tired ones and writes what it gave', () => {
    const tired = { ...pen, tired: { b: now - 40 * H } }
    const r = earnFromSynced(tired, ['a', 'b'], ride('out', now - 30 * H, 45), now)
    expect(r.gains.map((g) => g.gained)).toEqual([45, 45])
    expect(r.pen.tired).toBeUndefined()
    expect(r.pen.news).toEqual([expect.objectContaining({ id: 'out', minutes: 45, source: 'intervals', indoor: false })])
    expect(earnFromSynced(r.pen, ['a', 'b'], ride('out', now - 30 * H, 45), now).gains).toEqual([])
  })

  it('reads Garmin samples a moving second at a time', () => {
    // 0-4 s riding at 200 W, a smart-recorded hold to 8 s, stopped 8-20 s, then 1 s more
    const t = [0, 1, 2, 3, 4, 8, 20, 21]
    const moving = [0, 1, 2, 3, 4, 8, 8, 9]
    const power = [200, 200, 200, 200, 210, 220, Number.NaN, 230]
    const s = samplesFromStreams({ t, length: t.length, power, bikeCadence: null, moving })
    expect(s.length).toBe(10)
    expect(s.filter((x) => x.watts === null).length).toBe(1)
    expect(s.at(-1)!.watts).toBe(230)
  })
})
