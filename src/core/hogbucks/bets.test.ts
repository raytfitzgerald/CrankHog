import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { betState, betTitle, bountyWeek, callLands, H2H_METRICS, houseCut, readMyBets, stakeProblem, waitingOnMe, weekEnd, weekStart, type HogBet } from './bets'
import { CREW_ITEMS, crewBuyProblem, readCrewHogbucks, wearsCrown } from './crew-pot'
import { HYPE_ITEM, HYPE_READY, hypeLengthS, hypeProblem, readMyHype } from './hype'
import { raceFinishCredit, raceFinishPush, readRaceFinish, shareSources } from './race-finish'

const migration = readFileSync(new URL('../../../supabase/migrations/20261223050000_hogbucks_bets.sql', import.meta.url), 'utf8')
const A = '00000000-0000-0000-0000-00000000000a'
const B = '00000000-0000-0000-0000-00000000000b'
const BET = '10000000-0000-0000-0000-000000000001'

describe('stakes', () => {
  const w = { wagerable: 500, balance: 800, owed: 0 }
  it('are 1 to 1,000 a bet, as the database caps them', () => {
    expect(stakeProblem(0, w)).toBe('A bet is 1 to 1,000 Hogbucks.')
    expect(stakeProblem(1001, w)).toBe('A bet is 1 to 1,000 Hogbucks.')
    expect(stakeProblem(2.5, w)).toBe('A bet is 1 to 1,000 Hogbucks.')
    expect(stakeProblem(500, w)).toBeNull()
  })
  it('never come from tips, and say what can be staked', () => {
    // 800 in the piggy bank, 300 of it tips
    expect(stakeProblem(600, w)).toBe('Tips can’t go on a bet. You’ve got 500 you can stake.')
    expect(stakeProblem(900, w)).toBe('100 to go.')
  })
  it('are refused while owed or below zero, as buying is', () => {
    expect(stakeProblem(10, { ...w, owed: 40 })).toBe('You owe 40 from a deleted workout. Your next workouts pay it off first.')
    expect(stakeProblem(10, { ...w, balance: -5 })).toBe('You lost a dare. Earn it back before you bet anything.')
  })
  it('match the database’s words and caps', () => {
    expect(migration).toContain("raise exception 'A bet is 1 to 1,000 Hogbucks.'")
    expect(migration).toContain("Tips can''t go on a bet. You''ve got %s you can stake.")
    expect(migration).toContain('check (stake between 1 and 1000)')
  })
})

describe('called shots, the house hog and the weeks', () => {
  it('land within 3 % of the call', () => {
    expect(callLands(300, 309)).toBe(true)
    expect(callLands(300, 291)).toBe(true)
    expect(callLands(300, 310)).toBe(false)
    expect(callLands(0, 0)).toBe(false)
  })
  it('take 5 % of winnings past the stake for the Big Hog, rounded down', () => {
    expect(houseCut(200)).toBe(10)
    expect(houseCut(199)).toBe(9)
    expect(houseCut(0)).toBe(0)
    expect(migration).toContain('floor(p_profit * 0.05)')
  })
  it('run a head to head to the end of its UTC week, or the next with under three days left', () => {
    const thu = Date.UTC(2026, 11, 10, 12) // a Thursday
    expect(weekStart(thu)).toBe(Date.UTC(2026, 11, 7))
    expect(weekEnd(thu)).toBe(Date.UTC(2026, 11, 14))
    const sat = Date.UTC(2026, 11, 12, 12)
    expect(weekEnd(sat)).toBe(Date.UTC(2026, 11, 21))
    expect(bountyWeek(thu)).toEqual({ startsAt: Date.UTC(2026, 11, 14), endsAt: Date.UTC(2026, 11, 21) })
  })
  it('offer the four head to heads the database judges', () => {
    expect(H2H_METRICS).toEqual(['zone', 'days', 'longest', 'ftp20'])
    expect(migration).toContain("p_metric not in ('zone', 'days', 'longest', 'ftp20')")
  })
})

describe('reading bets', () => {
  const row = {
    id: BET,
    kind: 'h2h',
    metric: 'zone',
    owner: A,
    crew: null,
    stake: 300,
    target: null,
    starts_at: '2026-12-08T00:00:00Z',
    ends_at: '2026-12-14T00:00:00Z',
    status: 'asked',
    result: null,
    created_at: '2026-12-08T00:00:00Z',
    settled_at: null,
    riders: [
      { user_id: A, name: 'Ann', status: 'in', score: null, payout: null },
      { user_id: B, name: 'Bob', status: 'asked', score: null, payout: null },
    ],
  }
  it('reads hogbucks_my_bets, leaving out anything out of shape', () => {
    const mine = readMyBets({ wagerable: '420', held: 300, house: true, bets: [row, { id: 'nope' }], due: [BET, 'x'], races: [], hype: [] })
    expect(mine.wagerable).toBe(420)
    expect(mine.house).toBe(true)
    expect(mine.bets).toHaveLength(1)
    expect(mine.due).toEqual([BET])
    expect(readMyBets(null)).toEqual({ wagerable: 0, held: 0, house: false, bets: [], due: [], races: [], hype: [] })
  })
  it('words a bet for each side', () => {
    const b = readMyBets({ bets: [row] }).bets[0] as HogBet
    expect(betTitle(b, A)).toBe('Head to head with Bob · most zone minutes')
    expect(betState(b, A, 0)).toBe('Waiting for Bob to take it')
    expect(waitingOnMe([b], B)).toEqual([b])
    expect(waitingOnMe([b], A)).toEqual([])
    const won = { ...b, status: 'settled' as const, riders: b.riders.map((r) => (r.userId === A ? { ...r, payout: 600 } : { ...r, payout: 0 })) }
    expect(betState(won, A, 0)).toBe('You won 600')
    expect(betState(won, B, 0)).toBe('Ann won')
    expect(betState({ ...b, status: 'void', result: { why: 'a tie' } }, A, 0)).toBe('All back: a tie')
  })
})

describe('the crew pot', () => {
  it('sells what the database sells, at its prices (Ray’s plan: 5,000 half again)', () => {
    const rows = [...migration.matchAll(/\('(crew-[a-z-]+)', (\d+), 'crew', null, (true|false), false\)/g)].map((m) => ({ id: m[1], price: Number(m[2]), active: m[3] === 'true' }))
    expect(rows.map((r) => r.id).sort()).toEqual(CREW_ITEMS.map((i) => i.id).sort())
    for (const r of rows) {
      const i = CREW_ITEMS.find((x) => x.id === r.id)!
      expect([r.price, r.active]).toEqual([i.price, i.ready])
      expect(i.price).toBe(7_500)
    }
  })
  it('is spent by the captain only, once each, when it has enough', () => {
    const banner = CREW_ITEMS[0]!
    expect(crewBuyProblem(banner, 10_000, [], false)).toBe('Only the captain spends the crew pot.')
    expect(crewBuyProblem(banner, 7_000, [], true)).toBe('The pot needs 500 more.')
    expect(crewBuyProblem(banner, 9_000, ['crew-banner'], true)).toBe('The crew has it.')
    expect(crewBuyProblem(banner, 9_000, [], true)).toBeNull()
  })
  it('reads hogbucks_crew, with the crown on the week’s winner', () => {
    const c = readCrewHogbucks({ pot: '800', owned: [{ item: 'crew-banner' }, { item: 'nope' }], hog_week: { week: '2026-11-30', winners: [A] }, pot_rows: [{ at: '2026-12-01T00:00:00Z', kind: 'dues', amount: 300, user_id: B, name: 'Bob' }], bounties: [] })
    expect(c.pot).toBe(800)
    expect(c.owned).toEqual(['crew-banner'])
    expect(c.potRows[0]?.amount).toBe(300)
    expect(wearsCrown(c, A)).toBe(true)
    expect(wearsCrown(c, B)).toBe(false)
  })
})

describe('the hype train', () => {
  it('is on the tray exactly when the database has it active', () => {
    expect(migration).toContain(`('${HYPE_ITEM}', null, 'hype', null, ${HYPE_READY}, false)`)
  })
  it('takes the workout’s length from the room’s hello', () => {
    expect(hypeLengthS([[600, 0.6], [1200, 0.9], [300, 0.5]])).toBe(2100)
    expect(hypeLengthS(null)).toBeNull()
    expect(hypeLengthS([[60, 1]])).toBeNull()
  })
  it('says why a chip can’t go, as the database would', () => {
    const w = { lengthS: 3600, pot: 900, wagerable: 500, balance: 600, owed: 0 }
    expect(hypeProblem(50, w)).toBeNull()
    expect(hypeProblem(200, w)).toBe('The hype train holds 1,000 at most. 100 more fits.')
    expect(hypeProblem(50, { ...w, lengthS: null })).toBe('The hype train needs a workout they’re sharing.')
    expect(hypeProblem(80, { ...w, pot: 0, wagerable: 50 })).toBe('Tips can’t go on a hype train. You’ve got 50 you can put in.')
    expect(readMyHype({ hype: BET, length_s: 3600, pot: 120, riders: 2 })).toEqual({ id: BET, lengthS: 3600, pot: 120, riders: 2 })
  })
})

describe('the crew race finish', () => {
  const details = { race: BET, name: 'Big Race', kind: 'road', seconds: 3540, distance_m: 40000, climb_m: 300, elapsed_s: 3720, source: 'garmin', device: 'Edge 840' }
  it('reads the database’s finish, crediting a Garmin device', () => {
    const f = readRaceFinish(details)!
    expect(f).toMatchObject({ raceId: BET, seconds: 3540, distanceM: 40000, climbM: 300, elapsedS: 3720, source: 'garmin', device: 'Edge 840' })
    expect(raceFinishCredit(f)).toBe('Garmin Edge 840')
    expect(readRaceFinish({ ...details, seconds: 5 })).toBeNull()
  })
  it('puts a feed card up that never counts as training (the race’s ride does)', () => {
    const p = raceFinishPush(readRaceFinish(details)!, 1_000)
    expect(p).toMatchObject({ rideId: `race-${BET}`, kind: 'race', movingS: 0, distanceM: 0, kj: 0, tss: null, avgPower: null, avgHr: null, detail: null })
    expect(migration).toContain("and a.kind <> 'race'")
  })
  it('sends its numbers only from where the rider shares rides', () => {
    expect(shareSources({ shareRides: true, shareSyncedRides: true, shareGarminRides: false })).toEqual(['crankhog', 'intervals'])
    expect(shareSources({ shareRides: true, shareSyncedRides: true, shareGarminRides: true, sharingPaused: true })).toEqual([])
    expect(shareSources({ shareRides: false, shareSyncedRides: true, shareGarminRides: true })).toEqual([])
  })
})

describe('the migration', () => {
  it('stops without PR 3’s rule for what can be staked, and never defines it again', () => {
    expect(migration).toContain("perform 'public.hogbucks_wagerable(uuid)'::regprocedure")
    expect(migration).not.toMatch(/create (or replace )?function public\.hogbucks_wagerable/)
  })
  it('keeps every ledger kind an earlier migration added, whatever order they ran in', () => {
    for (const k of ['earn', 'clawback', 'floor', 'repay', 'ftp', 'hungry', 'fed', 'adjust', 'buy', 'burn', 'send', 'tip', 'stake', 'refund', 'win', 'bighog', 'dues', 'side']) expect(migration).toContain(`'${k}'`)
    expect(migration).toContain("c.conname = 'hogbucks_ledger_kind_check'")
  })
  it('pays winnings and side earnings outside the lifetime meter', () => {
    expect(migration).toMatch(/values \(p_user, p_kind, p_amount, false, p_ref, p_detail\)/)
    expect(migration).toMatch(/values \(u, 'side', 150, false/)
    expect(migration).toMatch(/values \(me, 'side', 500, false/)
  })
  it('locks two riders least uid first, and grants only what the app calls', () => {
    expect(migration).toMatch(/for u in select distinct x::text from unnest\(p_users\) x where x is not null order by 1 loop/)
    for (const internal of ['hogbucks_lock(uuid[])', 'hogbucks_pay(uuid, text, integer, integer, text, jsonb)', 'hogbucks_measure(uuid, text, timestamptz, timestamptz)', 'crew_grade_leg(uuid, jsonb, uuid, uuid)'])
      expect(migration).toContain(`revoke execute on function public.${internal} from public, anon, authenticated;`)
    expect(migration).not.toMatch(/grant execute on function public\.hogbucks_(lock|pay|hold|measure)\(/)
  })
})
