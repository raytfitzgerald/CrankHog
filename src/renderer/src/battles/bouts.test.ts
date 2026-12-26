import { EVERY_KIND } from '@core/battles/pets'
import { describe, expect, it, vi } from 'vitest'
import { BATTLE_RULES, readBoutRows } from '@core/battles/match'

vi.mock('../hogbucks/client', () => ({ call: vi.fn() }))
vi.mock('../cloud/runtime', () => ({ cloudStore: {}, afterEachSync: vi.fn() }))
vi.mock('../community/runtime', () => ({ communityStore: {} }))
const { pollMs, settleDue } = await import('./bouts')
const { waitingOnMe } = await import('./bouts-store')
const { askWords, boutNews, clockFirst, endedAway, gainWords, newAsks, newsWords, readEvery, staleNews, winsToPay } = await import('./runtime')
const { readTeam, membersOf, teamOf, withLoaners, withLoanerPlaces } = await import('./team')

const base = {
  id: 'x', a: 'me', b: 'sam', ranked: false, turn_s: 86400, rules: BATTLE_RULES, status: 'on', round: 1, due_at: '2026-12-18T12:00:00Z', winner: null, ended: null, rounds: [], mine: null, theirs_in: false,
  a_team: [{ id: 'pet.dragon', level: 50 }, { id: 'pet.ufo', level: 50 }, { id: 'pet.dog', level: 50 }],
  b_team: [{ id: 'pet.ghost', level: 50 }, { id: 'pet.crab', level: 50 }, { id: 'pet.goose', level: 50 }],
}
const row = (over: Record<string, unknown> = {}) => readBoutRows([{ ...base, ...over }])[0]!
const due = Date.parse(base.due_at)

describe('pet bouts at runtime', () => {
  it('finds a challenge crossing ours, and ours to take back once theirs is taken', async () => {
    const { crossedAsk, crossedAsks } = await import('../features/battles/bout-rows')
    const theirs = row({ id: 'theirs', status: 'asked', a: 'sam', b: 'me', b_team: null })
    const ours = row({ id: 'ours', status: 'asked', a: 'me', b: 'sam', b_team: null })
    expect(crossedAsk([theirs, ours], 'sam', 'me', due - 1000)?.id).toBe('theirs')
    expect(crossedAsk([theirs], 'sam', 'me', due + 1000)).toBeNull()
    expect(crossedAsk([ours], 'sam', 'me', due - 1000)).toBeNull()
    expect(crossedAsks([theirs, ours], 'sam', 'me').map((r) => r.id)).toEqual(['ours'])
  })
  it('reads faster while a Quick bout is on', () => {
    expect(pollMs([row()])).toBe(15_000)
    expect(pollMs([row({ turn_s: 60 })])).toBe(3_000)
    expect(pollMs([row({ turn_s: 60, status: 'over' })])).toBe(15_000)
  })
  it('settles a bout past its clock, and tells the database a winner its replay found', () => {
    expect(settleDue(row(), 'me', due - 1000)).toBeNull()
    expect(settleDue(row(), 'me', due + 1000)).toEqual({ k: 'timeout' })
    const push = { kind: 'move', moveId: 'push-on' }
    const rounds = Array.from({ length: 70 }, () => [push, { kind: 'rest' }])
    expect(settleDue(row({ rounds, round: 71 }), 'me', due - 1000)).toEqual({ k: 'result', winner: 'a' })
  })
  it('keeps three of the pen’s pets for the team, and every kind at 50 only in a development build', () => {
    const pen = { pets: [{ uid: 'starter', kind: 'pet.dog', name: 'Rex', look: 'plain', xp: 64, caughtAt: 1 }, { uid: 'r1', kind: 'pet.crab', name: 'Crab', look: 'plain', xp: 0, caughtAt: 2 }], encounters: [], rides: [] }
    const members = membersOf(pen, false)
    expect(members.map((m) => [m.uid, m.name, m.level])).toEqual([['starter', 'Rex', 5], ['r1', 'Crab', 1]])
    expect(readTeam(['r1', 'gone', 'r1', 'starter'], members).map((m) => m.uid)).toEqual(['r1', 'starter'])
    expect(readTeam('x', members)).toEqual([])
    const dev = membersOf(null, true)
    expect(dev).toHaveLength(EVERY_KIND.length)
    expect(dev[0]!.level).toBe(50)
    expect(readTeam(['dev:pet.ufo'], membersOf(null, false))).toEqual([])
  })
  it('says I won once, then waits for them or the clock', () => {
    const rounds = Array.from({ length: 70 }, () => [{ kind: 'move', moveId: 'push-on' }, { kind: 'rest' }])
    expect(settleDue(row({ rounds, round: 71, claim: 'a' }), 'me', due - 1000)).toBeNull()
    expect(settleDue(row({ rounds, round: 71, claim: 'a' }), 'me', due + 1000)).toEqual({ k: 'timeout' })
    expect(settleDue(row({ rounds, round: 71, claim: 'a' }), 'sam', due - 1000)).toEqual({ k: 'result', winner: 'a' })
  })
  it('counts what waits on me: an ask, my turn, never theirs or one that ran out', () => {
    const rows = [row({ id: 'go' }), row({ id: 'gone', mine: { kind: 'rest' } }), row({ id: 'ask', status: 'asked', a: 'sam', b: 'me', b_team: null }), row({ id: 'mine', status: 'asked', b_team: null })]
    expect(waitingOnMe(rows, 'me', due - 1000).map((r) => r.id)).toEqual(['go', 'ask'])
    expect(waitingOnMe(rows, 'me', due + 1000)).toEqual([])
  })
  it('reads often on the bike or on its page, once a minute for a rider with a pet, and says a new ask once', () => {
    const s = { onBike: false, watching: false, rows: [], around: false, failed: false }
    expect(readEvery(s)).toBeNull()
    expect(readEvery({ ...s, onBike: true })).toBe(1_500)
    expect(readEvery({ ...s, watching: true })).toBe(15_000)
    expect(readEvery({ ...s, around: true })).toBe(60_000)
    expect(readEvery({ ...s, around: true, failed: true })).toBe(300_000)
    const ask = row({ id: 'ask', status: 'asked', a: 'sam', b: 'me', b_team: null, turn_s: 210 })
    expect(newAsks(null, [ask], 'me', due - 1)).toEqual([])
    expect(newAsks([], [ask], 'me', due - 1)).toEqual([ask])
    expect(newAsks([ask], [ask], 'me', due - 1)).toEqual([])
    expect(askWords(ask, 'Sam').title).toBe('Sam wants a Hoggeymon bout')
  })
  it('reads a waiting quick or bike challenge as often as the bouts page does, away from it too', () => {
    const s = { onBike: false, watching: false, around: true, failed: false }
    expect(readEvery({ ...s, rows: [row({ status: 'asked', b_team: null, turn_s: 60 })] })).toBe(3_000)
    expect(readEvery({ ...s, rows: [row({ status: 'asked', b_team: null })] })).toBe(60_000)
  })
  it('tells the rider at once of a challenge to them, theirs taken or turned down, and a bout lost or won on time', () => {
    const mine = row({ id: 'mine', status: 'asked', b_team: null, turn_s: 60 })
    const toMe = row({ id: 'toMe', status: 'asked', a: 'sam', b: 'me', b_team: null })
    const on = row({ id: 'on' })
    expect(boutNews(null, [mine, toMe, on], 'me', due - 1)).toEqual([])
    expect(boutNews([mine, on], [mine, toMe, on], 'me', due - 1)).toEqual([{ id: 'toMe', kind: 'asked' }])
    expect(boutNews([mine], [{ ...mine, status: 'on' }], 'me', due - 1)).toEqual([{ id: 'mine', kind: 'taken' }])
    expect(boutNews([mine], [{ ...mine, status: 'declined' }], 'me', due - 1)).toEqual([{ id: 'mine', kind: 'declined' }])
    expect(boutNews([on], [{ ...on, status: 'over', ended: 'timeout', winner: 'b' }], 'me', due - 1)).toEqual([{ id: 'on', kind: 'lostOnTime' }])
    expect(boutNews([on], [{ ...on, status: 'over', ended: 'timeout', winner: 'a' }], 'me', due - 1)).toEqual([{ id: 'on', kind: 'wonOnTime' }])
    expect(boutNews([on], [{ ...on, status: 'over', ended: 'won', winner: 'b' }], 'me', due - 1)).toEqual([])
    // a rematch taken as the last bout ends on time: the clock that's starting is said first
    expect(boutNews([on, mine], [{ ...on, status: 'over', ended: 'timeout', winner: 'a' }, { ...mine, status: 'on' }], 'me', due - 1).map((n) => n.kind)).toEqual(['taken', 'wonOnTime'])
    expect(clockFirst([{ id: 'on', kind: 'wonOnTime' }, { id: 'mine', kind: 'taken' }]).map((n) => n.id)).toEqual(['mine', 'on'])
    expect(newsWords({ id: 'mine', kind: 'taken' }, mine, 'Sam')).toEqual({ title: 'Sam took your challenge', body: 'Open it: the clock starts once you’re in, then a minute a turn. You have 15 minutes.' })
  })
  it('drops news no longer true, and says what a win paid', () => {
    const live = row({ id: 'l', turn_s: 210 })
    const over = { ...live, status: 'over' as const }
    expect(staleNews([{ id: 'l', kind: 'liveOn' }], [live], null)).toEqual([])
    expect(staleNews([{ id: 'l', kind: 'liveOn' }], [over], null)).toHaveLength(1)
    expect(staleNews([{ id: 'l', kind: 'liveOn' }], [live], 'l')).toHaveLength(1)
    expect(staleNews([{ id: 'l', kind: 'away' }], [over], null)).toEqual([])
    expect(gainWords([{ uid: 'u', name: 'Pip', gained: 12, from: 3, to: 3 } as never])).toBe(' Pip +12 XP.')
    expect(gainWords([])).toBe('')
  })
  it('pays a win as it’s read: one seen ending, or at opening one over since the last look, never an older one', () => {
    const on = row({ id: 'b1' })
    const won = { ...on, status: 'over' as const, ended: 'won' as const, winner: 'a' as const }
    const lost = { ...on, id: 'b2', status: 'over' as const, ended: 'won' as const, winner: 'b' as const }
    expect(winsToPay([on], [won], 'me', null).map((r) => r.id)).toEqual(['b1'])
    expect(winsToPay([won], [won], 'me', null)).toEqual([])
    expect(winsToPay([{ ...lost, status: 'on' }], [lost], 'me', null)).toEqual([])
    expect(winsToPay(null, [won], 'me', new Set())).toEqual([won])
    expect(winsToPay(null, [won], 'me', new Set(['b1']))).toEqual([])
    expect(winsToPay(null, [won], 'me', null)).toEqual([])
  })
  it('says once at opening which bouts ended while the app was closed, counting several, never one given up here', () => {
    const lost = row({ id: 'lost', status: 'over', ended: 'timeout', winner: 'b' })
    const quit = row({ id: 'quit', status: 'over', ended: 'resigned', winner: 'b' })
    const won = row({ id: 'won', status: 'over', ended: 'won', winner: 'a' })
    expect(endedAway([lost], 'me', null)).toBeNull()
    expect(endedAway([lost], 'me', new Set(['lost']))).toBeNull()
    expect(endedAway([lost, quit], 'me', new Set())).toEqual({ id: 'lost', kind: 'away' })
    expect(newsWords({ id: 'lost', kind: 'away' }, lost, 'Sam', 'me')).toEqual({ title: 'Sam beat you while you were away', body: 'You missed two turns running.' })
    expect(endedAway([lost, won], 'me', new Set())).toEqual({ id: 'lost', kind: 'away', count: 2 })
    expect(newsWords({ id: 'lost', kind: 'away', count: 2 }, lost, 'Sam', 'me').title).toBe('2 of your bouts ended while you were away')
  })
  it('lends the Pen’s pets until there are three of the rider’s own', () => {
    const pen = (...kinds: string[]) => membersOf({ pets: kinds.map((kind, i) => ({ uid: `p${i}`, kind, name: kind, look: 'plain', xp: 500, caughtAt: i })), encounters: [], rides: [] }, false)
    expect(withLoaners([], pen())).toEqual([])
    const one = pen('pet.dog')
    expect(withLoaners([], one).map((m) => [m.id, !!m.loan])).toEqual([['pet.dog', false], ['pet.pigeon', true], ['pet.crab', true]])
    const three = pen('pet.dog', 'pet.ghost', 'pet.goose')
    // a third catch with no team picked by hand makes the first three the team (players' bug, 25 Dec 2026: it emptied)
    expect(withLoaners([], three)).toEqual(three)
    expect(withLoaners(three.slice(2), three).map((m) => m.uid)).toEqual(['p2', 'p0', 'p1'])
    expect(withLoaners(three, three)).toEqual(three)
  })
  it('leaves a place the rider emptied empty, and fills one only for a member gone or tired (Mac test, 25 Dec 2026)', () => {
    const pen = (tired: Record<string, number> = {}) =>
      membersOf({ pets: ['pet.dog', 'pet.ghost', 'pet.goose', 'pet.crab'].map((kind, i) => ({ uid: `p${i}`, kind, name: kind, look: 'plain', xp: 500, caughtAt: i })), encounters: [], rides: [], tired }, false)
    const four = pen()
    // never saved: the first three
    expect(teamOf(undefined, four).map((m) => m.uid)).toEqual(['p0', 'p1', 'p2'])
    // one taken out by hand stays out
    expect(teamOf(['p0', 'p2'], four).map((m) => m.uid)).toEqual(['p0', 'p2'])
    expect(teamOf([], four)).toEqual([])
    // one picked by hand isn't filled up to three
    expect(teamOf(['p3'], four).map((m) => m.uid)).toEqual(['p3'])
    // a saved one gone from the pen, or tired, gives its place to the next in the pen's order
    expect(teamOf(['p0', 'gone', 'p2'], four).map((m) => m.uid)).toEqual(['p0', 'p2', 'p1'])
    expect(teamOf(['p0', 'p1', 'p2'], pen({ p1: 1 })).map((m) => m.uid)).toEqual(['p0', 'p2', 'p3'])
    // a newer rider still gets the Pen's loaners in the places their own don't fill
    const one = membersOf({ pets: [{ uid: 'a', kind: 'pet.dog', name: 'd', look: 'plain', xp: 500, caughtAt: 0 }], encounters: [], rides: [] }, false)
    expect(teamOf(['a'], one).map((m) => [m.id, !!m.loan])).toEqual([['pet.dog', false], ['pet.pigeon', true], ['pet.crab', true]])
    // two of their own and a loaner kept by hand: a third catch takes the loaner's place (Mac test)
    const pets = (n: number) => membersOf({ pets: ['pet.dog', 'pet.ghost', 'pet.goose'].slice(0, n).map((kind, i) => ({ uid: `p${i}`, kind, name: kind, look: 'plain', xp: 500, caughtAt: i })), encounters: [], rides: [] }, false)
    expect(teamOf(['p0', 'p1', 'loan:pet.crab'], pets(2)).map((m) => [m.uid, !!m.loan])).toEqual([['p0', false], ['p1', false], ['loan:pet.pigeon', true]])
    expect(teamOf(['p0', 'p1', 'loan:pet.crab'], pets(3)).map((m) => m.uid)).toEqual(['p0', 'p1', 'p2'])
    // but one they emptied stays empty
    expect(teamOf(['p0', 'p1'], pets(3)).map((m) => m.uid)).toEqual(['p0', 'p1'])
    // taken out by hand beside a loaner, it stays out, and a new catch still takes the loaner's place (Mac test of 89cd1ebd)
    expect(teamOf(['p0', 'loan:pet.pigeon', 'out:p1'], pets(2)).map((m) => m.uid)).toEqual(['p0', 'loan:pet.pigeon', 'loan:pet.crab'])
    expect(teamOf(['p0', 'loan:pet.pigeon', 'out:p1'], pets(3)).map((m) => m.uid)).toEqual(['p0', 'p2', 'loan:pet.pigeon'])
    // put back in by hand, the mark goes with it
    expect(teamOf(['p0', 'p1', 'loan:pet.pigeon'], pets(2)).map((m) => m.uid)).toEqual(['p0', 'p1', 'loan:pet.pigeon'])
    // all taken out and one put back: the loaners' places come back with it, so the next catch takes one
    const back = [...withLoanerPlaces(['p0'], 2), 'out:p1']
    expect(teamOf(back, pets(2)).map((m) => m.uid)).toEqual(['p0', 'loan:pet.pigeon', 'loan:pet.crab'])
    expect(teamOf(back, pets(3)).map((m) => m.uid)).toEqual(['p0', 'p2', 'loan:pet.pigeon'])
    expect(withLoanerPlaces(['p0'], 3)).toEqual(['p0'])
  })
  it('lets a ride that rests a tired team pay them too', () => {
    const pen = {
      pets: ['pet.dog', 'pet.ghost', 'pet.goose'].map((kind, i) => ({ uid: `p${i}`, kind, name: kind, look: 'plain', xp: 500, caughtAt: i })),
      encounters: [],
      rides: [],
      tired: { p0: 1, p1: 1, p2: 1 },
    }
    const members = membersOf(pen, false)
    expect(members.every((m) => m.tired)).toBe(true)
    expect(teamOf(['p0', 'p1', 'p2'], members)).toEqual([])
    expect(teamOf(['p0', 'p1', 'p2'], members, true).map((m) => m.uid)).toEqual(['p0', 'p1', 'p2'])
  })
})
