import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  BOAR_NAMES,
  boarLabel,
  BOARS,
  chaseEffortS,
  chaseGrade,
  ChaseJudge,
  chaseMomentOf,
  chaseOverlay,
  ChaseTrack,
  chaseWarnWords,
  chaseWireLine,
  COVER_SHARE,
  GAP_START_M,
  gapShare,
  legAt,
  legEndS,
  paceShare,
  readBoarTag,
  readHerd,
  RED_HOLD_MS,
  RedLatch,
  SIBLING_PACE,
  STAMPEDE,
  STAMPEDE_ID,
  trophyWords,
  type ChaseItem,
} from './boars'
import { forcedS, isLineItem, itemName, momentOfItem, offerNow, playMs, type FitContext } from './dares'
import { momentMs, PHASES, WARN_MS } from './moments'
import { EARNED_TITLES, flairSlot, readFlair, titleText } from './flair'
import { SHOP } from './shop'

const migration = readFileSync(new URL('../../../supabase/migrations/20261223080000_hogbucks_boars.sql', import.meta.url), 'utf8')
const shopSeed = readFileSync(new URL('../../../supabase/migrations/20261223010000_hogbucks_shop.sql', import.meta.url), 'utf8')
const ITEMS: readonly ChaseItem[] = [...BOARS.map((b) => b.id), STAMPEDE_ID]

describe('the boars on the tray', () => {
  it('match the database’s prices, kinds and active flags', () => {
    const rows = new Map<string, { price: number; kind: string; active: boolean }>()
    for (const m of migration.matchAll(/\('(boar-[a-z]+)', (\d+), '([a-z]+)', null, (true|false), false\)/g)) rows.set(m[1]!, { price: Number(m[2]), kind: m[3]!, active: m[4] === 'true' })
    for (const b of BOARS) expect(rows.get(b.id)).toEqual({ price: b.price, kind: 'boar', active: b.ready })
    expect(rows.get(STAMPEDE_ID)).toEqual({ price: STAMPEDE.price, kind: 'herd', active: STAMPEDE.ready })
  })

  it('are priced as the spec says, and the decoy is a ready Dares shelf item in the shop seed', () => {
    expect(BOARS.map((b) => [b.id, b.price])).toEqual([
      ['boar-piglet', 40],
      ['boar-wild', 100],
      ['boar-razor', 200],
      ['boar-father', 500],
    ])
    expect(STAMPEDE.price).toBe(300)
    const decoy = SHOP.find((x) => x.id === 'counter-decoy')!
    expect(decoy).toMatchObject({ shelf: 'dares', price: 200, kind: 'use', ready: true })
    expect(shopSeed).toContain("('counter-decoy', 200, 'use', null, true, false)")
  })

  it('last as long as the spec says, the moments and the database alike', () => {
    expect(BOARS.map((b) => chaseEffortS(b.id))).toEqual([45, 60, 75, 90])
    expect(chaseEffortS(STAMPEDE_ID)).toBe(60)
    for (const item of ITEMS) {
      const kind = chaseMomentOf(item)
      expect(PHASES[kind][0]).toEqual(['warn', WARN_MS])
      expect(momentMs(kind)).toBe(WARN_MS + chaseEffortS(item) * 1000)
      expect(playMs(item)).toBe(momentMs(kind))
      expect(forcedS(item)).toBe(chaseEffortS(item))
      expect(momentOfItem(item)).toBe(kind)
      expect(isLineItem(item)).toBe(true)
    }
    // the database's own effort for each (hogbucks_boar's case, and the stampede's 60 s)
    expect(migration).toContain("effort := case p_item when 'boar-piglet' then 45 when 'boar-wild' then 60 when 'boar-razor' then 75 else 90 end;")
    expect(migration).toContain("values (p_rider, null, 'boar-stampede', 300, 'pool', 60, 63, taken.room)")
    expect(itemName('boar-father')).toBe('The Hogfather')
  })

  it('name the same boars as the database', () => {
    for (const [size, list] of Object.entries(BOAR_NAMES)) {
      const sql = `[${list.map(([a, b, c]) => `["${a}","${b}","${c}"]`).join(',')}]`
      expect(migration, size).toContain(sql)
    }
  })

  it('are offered on any way of riding with power, never in an FTP test or without power', () => {
    const base: FitContext = { control: 'erg', power: true, cadence: true, rickshaw: false, ftpTest: false }
    for (const c of ['erg', 'slope', 'road', 'basic'] as const) expect(offerNow({ ...base, control: c })).toEqual(expect.arrayContaining([...ITEMS]))
    expect(offerNow({ ...base, ftpTest: true })).toEqual([])
    expect(offerNow({ ...base, power: false }).some((i) => i.startsWith('boar-'))).toBe(false)
  })
})

describe('the chase', () => {
  /** Rides `item` for `s` seconds at `power` (a function of t), four readings a second. */
  const ride = (j: ChaseJudge, s: number, power: (t: number) => number | null) => {
    for (let t = 0; t <= s; t += 0.25) j.push(t, power(t))
  }

  it('keeps the boar where it started when the rider holds its pace, and lets it close when they don’t', () => {
    const hold = new ChaseJudge('boar-wild', 250, 75)
    ride(hold, 60, () => 225)
    expect(hold.gapM).toBeCloseTo(GAP_START_M, 0)
    expect(hold.verdict()).toBe('pass')
    const soft = new ChaseJudge('boar-wild', 250, 75)
    ride(soft, 60, () => 150)
    expect(soft.caught).not.toBeNull()
    expect(soft.caught!).toBeLessThan(40)
    expect(soft.verdict()).toBe('fail')
    // a little under for a minute still escapes: the 30 m are the rider's give
    const close = new ChaseJudge('boar-wild', 250, 75)
    ride(close, 60, () => 215)
    expect(close.verdict()).toBe('pass')
    expect(close.state(60).gap).toBeLessThan(1)
  })

  it('pulls away when the rider goes harder, and gains the same for a heavier rider pushing the same watts', () => {
    const hard = new ChaseJudge('boar-wild', 250, 75)
    ride(hard, 30, () => 300)
    expect(hard.gapM).toBeGreaterThan(GAP_START_M + 20)
    const light = new ChaseJudge('boar-wild', 250, 60)
    const heavy = new ChaseJudge('boar-wild', 250, 100)
    ride(light, 30, () => 200)
    ride(heavy, 30, () => 200)
    expect(light.gapM).toBeLessThan(GAP_START_M)
    expect(heavy.gapM).toBeLessThan(GAP_START_M)
  })

  it('never counts a missing reading as a loss, and calls off a chase with too few readings', () => {
    const gaps = new ChaseJudge('boar-wild', 250, 75)
    ride(gaps, 60, (t) => (t % 4 < 3 ? 225 : null))
    expect(gaps.gapM).toBeCloseTo(GAP_START_M, 0)
    expect(gaps.verdict()).toBe('pass')
    const sparse = new ChaseJudge('boar-wild', 250, 75)
    ride(sparse, 60, (t) => (t < 60 * (COVER_SHARE - 0.1) ? 225 : null))
    expect(sparse.verdict()).toBeNull()
    expect(new ChaseJudge('boar-wild', 250, 75).verdict()).toBeNull()
  })

  it('runs the Hogfather’s two legs, and a sibling a little faster', () => {
    expect(paceShare('boar-father', 10)).toBe(1.2)
    expect(paceShare('boar-father', 40)).toBe(0.9)
    expect(legAt('boar-father', 29.9)).toBe(0)
    expect(legAt('boar-father', 30)).toBe(1)
    expect(legEndS('boar-father', 0)).toBe(30)
    expect(legEndS('boar-father', 1)).toBe(90)
    expect(paceShare('boar-wild', 10, true)).toBeCloseTo(0.9 * SIBLING_PACE)
    const sib = new ChaseJudge('boar-wild', 250, 75, true)
    ride(sib, 60, () => 225)
    expect(sib.gapM).toBeLessThan(GAP_START_M - 5)
  })

  it('hands only ERG to Slope, at a grade that suits the leg, for that leg alone', () => {
    expect(chaseOverlay('boar-wild', 'slope', 0)).toBeNull()
    expect(chaseOverlay('boar-wild', 'road', 0)).toBeNull()
    expect(chaseOverlay('boar-wild', 'basic', 0)).toBeNull()
    const o = chaseOverlay('boar-wild', 'erg', 0)!
    expect(o.ergAs).toEqual({ mode: 'sim', gradePct: chaseGrade(0.9) })
    expect(o).not.toHaveProperty('until')
    expect(chaseOverlay('boar-father', 'erg', 0)!.ergAs).toEqual({ mode: 'sim', gradePct: chaseGrade(1.2) })
    expect(chaseOverlay('boar-father', 'erg', 1)!.ergAs).toEqual({ mode: 'sim', gradePct: chaseGrade(0.9) })
    expect(chaseGrade(0.75)).toBe(0)
    expect(chaseGrade(2)).toBe(5)
  })
})

describe('red eyes', () => {
  it('come on close, go off a little further back, and never change within a second', () => {
    const r = new RedLatch()
    expect(r.read(0, 0.5)).toBe(false)
    expect(r.read(100, 0.25)).toBe(true)
    // twitching back over the line straight away changes nothing
    expect(r.read(200, 0.4)).toBe(true)
    expect(r.read(100 + RED_HOLD_MS - 1, 0.4)).toBe(true)
    expect(r.read(100 + RED_HOLD_MS, 0.4)).toBe(false)
    // a gap sitting just over the on line never turns them on, and just under the off line never turns them off
    const s = new RedLatch()
    expect(s.read(0, 0.31)).toBe(false)
    expect(s.read(2_000, 0.2)).toBe(true)
    expect(s.read(4_000, 0.33)).toBe(true)
  })
})

describe('the track a chase is drawn from', () => {
  it('eases between the samples a little behind the clock, and holds the last', () => {
    const t = new ChaseTrack(0)
    expect(t.gapAt(0)).toBe(GAP_START_M)
    t.push(1_000, 30)
    t.push(2_000, 20)
    expect(t.gapAt(1_500)).toBeCloseTo(25)
    expect(t.gapAt(5_000)).toBe(20)
    expect(t.shareAt(5_000)).toBeCloseTo(gapShare(20))
    // a sample out of order is ignored; the ring keeps the newest
    t.push(1_500, 0)
    expect(t.gapAt(1_500)).toBeCloseTo(25)
    for (let k = 0; k < 40; k++) t.push(3_000 + k * 100, 10)
    expect(t.gapAt(10_000)).toBe(10)
  })
})

describe('names and words', () => {
  it('read a boar off the wire, leaving out anything odd', () => {
    expect(readBoarTag({ size: 'wild', name: 'Gary' })).toEqual({ size: 'wild', name: 'Gary' })
    expect(readBoarTag({ size: 'wild', name: 'Gareth', of: 'Gary', rel: 'brother' })).toEqual({ size: 'wild', name: 'Gareth', of: 'Gary', rel: 'brother' })
    expect(readBoarTag({ size: 'pink', name: 'Gary' })).toBeNull()
    expect(readBoarTag({ size: 'wild', name: '<b>' })).toBeNull()
    expect(readBoarTag(null)).toBeNull()
    expect(readHerd([{ size: 'wild', name: 'Gary' }, { size: 'nope' }, 3])).toEqual([{ size: 'wild', name: 'Gary' }])
  })

  it('say who the boar is, and what the crew wire says about a ride’s chases', () => {
    expect(boarLabel({ size: 'razorback', name: 'Gary' })).toBe('Gary the razorback')
    expect(boarLabel({ size: 'wild', name: 'Gareth', of: 'Gary', rel: 'brother' })).toBe('Gareth, Gary’s brother')
    expect(boarLabel({ size: 'hogfather', name: 'Sir Oinksalot' })).toBe('Sir Oinksalot the Hogfather')
    expect(chaseWireLine('Jack', { escaped: [{ size: 'razorback', name: 'Gary' }], caught: [] })).toBe('Jack escaped Gary the razorback.')
    expect(chaseWireLine('Jack', { escaped: [{ size: 'piglet', name: 'Kevin' }, { size: 'razorback', name: 'Gary' }, { size: 'wild', name: 'Doug' }], caught: [] })).toBe('Jack escaped Gary the razorback and two more boars.')
    expect(chaseWireLine('Jack', { escaped: [], caught: [{ size: 'razorback', name: 'Big Tusk Tony' }] })).toBe('Big Tusk Tony the razorback caught Jack.')
    expect(chaseWireLine('Jack', { escaped: [], caught: [] })).toBeNull()
    expect(trophyWords(12, 3)).toBe('Boars escaped 12 · caught 3')
    expect(chaseWarnWords('boar-wild', { size: 'wild', name: 'Gary' }, 'Dana', false)).toBe('Gary the wild boar, from Dana, in 3… 2… 1.')
    expect(chaseWarnWords('boar-wild', { size: 'wild', name: 'Gareth', of: 'Gary', rel: 'brother' }, 'Dana', true)).toBe('Double dare: Gary’s brother Gareth, from Dana, in 3… 2… 1.')
    expect(chaseWarnWords(STAMPEDE_ID, null, 'Dana', false)).toBe('A stampede, from the crowd, in 3… 2… 1.')
  })
})

describe('the earned titles', () => {
  it('are the database’s never-for-sale rows, granted at 25 boars and 10 bolts, and read as titles friends see', () => {
    for (const t of EARNED_TITLES) {
      expect(migration).toContain(`('${t.id}', null, 'earned', null, false, true)`)
      expect(titleText(t.id)).toBe(t.text)
      expect(flairSlot(t.id)).toBe('title')
    }
    expect(migration).toContain("if t.escaped >= 25 then")
    expect(migration).toContain("if t.grounded >= 10 then")
    expect(readFlair({ title: 'title-whisperer' }).title).toBe('Boar Whisperer')
    // never in the shop's own list (nothing buys them)
    for (const t of EARNED_TITLES) expect(SHOP.some((x) => x.id === t.id)).toBe(false)
  })
})
