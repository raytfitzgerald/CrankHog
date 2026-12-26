import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BATTLE_RULES, readBoutRows, type Turn } from '@core/battles/match'

// A live bout on the bike from getting on to the turn going, with the trainer, the ride and the cloud stood in for.
const start = Date.parse('2026-12-22T12:00:00Z')
const raw = {
  id: 'live', status: 'on', a: 'me', b: 'sam', ranked: false, turn_s: 210, rules: BATTLE_RULES, round: 1, due_at: new Date(start + 510_000).toISOString(), winner: null, ended: null, rounds: [] as unknown[], mine: null as unknown, theirs_in: false,
  a_team: [{ id: 'pet.dog', level: 30 }, { id: 'pet.crab', level: 30 }, { id: 'pet.pigeon', level: 30 }],
  b_team: [{ id: 'pet.crab', level: 30 }, { id: 'pet.dog', level: 30 }, { id: 'pet.pigeon', level: 30 }],
}
const row = (over: Partial<typeof raw> = {}) => readBoutRows([{ ...raw, ...over }])[0]!
let live = { power: 400 as number | null, cadence: 95, hr: 150, speedKmh: 30 as number | null, simulated: false, trainer: { mode: 'sim', connected: true } }
let ride = { active: true }
let desired: { mode: string; watts?: number; pct?: number; gradePct?: number } = { mode: 'idle' }
let kind = 'free'
let safety: (() => void) | null = null
const turn = vi.fn(async (_id: string, _round: number, _t: Turn) => undefined)
const effort = vi.fn(async (_id: string, _round: number, _pct: number) => undefined)
const efforts = vi.fn(async (_id: string) => ({ a: 120 as number | null, b: 90 as number | null }))

vi.mock('../db/athlete-repo', () => ({ athleteSnapshot: async () => ({ ftpW: 250, weightKg: 75, maxHr: 190 }) }))
vi.mock('../community/runtime', () => ({ communityStore: { getState: () => ({ profile: { userId: 'me' } }) } }))
vi.mock('./bouts', () => ({ petBouts: { turn: (id: string, round: number, t: Turn) => turn(id, round, t), effort: (id: string, round: number, pct: number) => effort(id, round, pct), efforts: (id: string) => efforts(id) }, refreshBouts: async () => undefined }))
vi.mock('../stores/live', () => ({ liveStore: { getState: () => live } }))
vi.mock('../stores/ride', () => ({ rideStore: { getState: () => ride } }))
vi.mock('../journeys/road', () => ({ dropRoadThisRide: vi.fn() }))
vi.mock('../runtime/composition', () => ({
  getRuntime: () => ({
    rides: { session: { kind } },
    coach: { onSafety: (l: () => void) => ((safety = l), () => (safety = null)) },
    controller: {
      takesSim: true,
      currentSettings: { sim: { massKg: 83, windMps: 0, cwKgPerM: 0.3, crr: 0.004 }, slope: { uphillPct: 100, downhillPct: 50, limitPct: 15 } },
      get snapshot() {
        return { desired }
      },
      setDesired: (d: typeof desired) => (desired = d),
    },
  }),
}))

const { getOff, getOn, notReady, pick, phaseNow, riddenTurn } = await import('./live-bout')
const { boutsStore } = await import('./bouts-store')
const { liveBoutStore, onTheBike } = await import('./live-bout-store')
const see = (r: ReturnType<typeof row>) => boutsStore.setState({ rows: [r] })
const go = async (ms: number) => vi.advanceTimersByTimeAsync(ms)

describe('a live bout on the bike', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: start })
    live = { ...live, power: 400, simulated: false }
    ride = { active: true }
    desired = { mode: 'idle' }
    kind = 'free'
    turn.mockClear()
    turn.mockImplementation(async () => undefined)
    see(row())
  })
  afterEach(() => {
    getOff()
    vi.useRealTimers()
  })

  it('picks, rides on a slope for a sprint, and sends the move with its Clean once', async () => {
    await getOn(row(), 'trainer')
    expect(onTheBike()).toBe(true)
    expect(desired).toEqual({ mode: 'erg', watts: 138 })
    pick({ kind: 'move', moveId: 'snap' })
    expect(phaseNow(liveBoutStore.getState())?.k).toBe('ready')
    expect(desired.mode).toBe('sim')
    expect(desired.gradePct).toBeGreaterThan(2)
    await go(20_000)
    expect(turn).toHaveBeenCalledTimes(1)
    expect(turn.mock.calls[0]![2]).toMatchObject({ kind: 'move', moveId: 'snap' })
    expect((turn.mock.calls[0]![2] as { clean: number }).clean).toBe(1)
    expect(liveBoutStore.getState().round?.sent).toBe('in')
    expect(desired).toEqual({ mode: 'erg', watts: 138 })
  })

  it('sends the rider’s effort once a second while a move is ridden, reads the other side’s, and clears both after', async () => {
    efforts.mockImplementation(async () => ({ a: 120, b: 90 }))
    await getOn(row(), 'trainer')
    pick({ kind: 'move', moveId: 'snap' })
    expect(effort).not.toHaveBeenCalled()
    while (phaseNow(liveBoutStore.getState())?.k !== 'ride') await go(250)
    await go(3_000)
    expect(effort.mock.calls.length).toBeGreaterThanOrEqual(3)
    expect(effort.mock.calls.length).toBeLessThanOrEqual(5)
    expect(effort.mock.calls[0]!.slice(0, 2)).toEqual(['live', 1])
    expect(effort.mock.calls[0]![2]).toBeGreaterThan(0)
    expect(liveBoutStore.getState().efforts.them).toBe(90)
    expect(liveBoutStore.getState().efforts.me).toBe(effort.mock.calls.at(-1)![2])
    await go(20_000)
    expect(liveBoutStore.getState().efforts).toEqual({ me: null, them: null })
  })

  it('says no effort without a power reading', async () => {
    await getOn(row(), 'trainer')
    pick({ kind: 'move', moveId: 'snap' })
    live = { ...live, power: null }
    while (phaseNow(liveBoutStore.getState())?.k !== 'ride') await go(250)
    await go(2_000)
    expect(effort).not.toHaveBeenCalled()
    expect(liveBoutStore.getState().efforts.me).toBeNull()
  })

  it('sends again until it’s in, and starts the next round with an easy spell', async () => {
    turn.mockRejectedValueOnce(new Error('offline'))
    await getOn(row(), 'me')
    expect(desired).toEqual({ mode: 'resistance', pct: 20 })
    pick({ kind: 'rest' })
    await go(5_000)
    expect(turn).toHaveBeenCalledTimes(2)
    see(row({ round: 2, rounds: [[{ kind: 'rest' }, { kind: 'rest' }]], due_at: new Date(Date.now() + 210_000).toISOString() }))
    await go(500)
    expect(phaseNow(liveBoutStore.getState())?.k).toBe('easy')
    await go(30_000)
    expect(phaseNow(liveBoutStore.getState())?.k).toBe('pick')
    // nothing picked: a rest
    await go(16_000)
    expect(turn.mock.calls.at(-1)).toEqual(['live', 2, { kind: 'rest' }])
  })

  it('makes the round a rest and eases the trainer when the coach sees something wrong', async () => {
    await getOn(row(), 'me')
    pick({ kind: 'move', moveId: 'snap' })
    await go(4_000)
    safety!()
    await go(500)
    expect(desired).toEqual({ mode: 'resistance', pct: 10 })
    expect(turn).toHaveBeenCalledTimes(1)
    expect(turn.mock.calls[0]![2]).toEqual({ kind: 'rest' })
    expect(liveBoutStore.getState().round?.eased).toBe(true)
  })

  it('gets off when the ride ends or the bout does, and lets the trainer go', async () => {
    await getOn(row(), 'trainer')
    ride = { active: false }
    await go(500)
    expect(onTheBike()).toBe(false)
    expect(liveBoutStore.getState().left).toMatch(/Your ride ended/)
    expect(desired).toEqual({ mode: 'idle' })
    ride = { active: true }
    await getOn(row(), 'trainer')
    see(row({ status: 'over', winner: 'a', ended: 'resigned' } as never))
    await go(500)
    expect(onTheBike()).toBe(false)
  })

  it('leaves the trainer to a workout already being ridden, and still judges the move', async () => {
    kind = 'workout'
    desired = { mode: 'erg', watts: 200 }
    await getOn(row(), 'trainer')
    expect(liveBoutStore.getState().holds).toBe('ride')
    pick({ kind: 'move', moveId: 'snap' })
    await go(20_000)
    safety!()
    getOff()
    expect(desired).toEqual({ mode: 'erg', watts: 200 })
    expect(turn.mock.calls[0]![2]).toMatchObject({ kind: 'move', moveId: 'snap' })
  })

  it('needs a real FTP, real devices, a ride and a power reading', async () => {
    const ok = { rider: { ftp: 250, maxHr: 190, real: true }, power: 0, simulated: false, dev: false, riding: true }
    expect(notReady(ok)).toBeNull()
    expect(notReady({ ...ok, rider: { ...ok.rider, real: false } })).toMatch(/FTP/)
    expect(notReady({ ...ok, simulated: true })).toMatch(/real trainer/)
    expect(notReady({ ...ok, simulated: true, dev: true })).toBeNull()
    expect(notReady({ ...ok, riding: false })).toMatch(/Start riding/)
    expect(notReady({ ...ok, power: null })).toMatch(/No power/)
    live = { ...live, power: null }
    await expect(getOn(row(), 'me')).rejects.toThrow(/No power/)
  })

  it('plays a move with too few readings at the lowest Clean', () => {
    expect(riddenTurn({ kind: 'move', moveId: 'snap' }, [], { ftp: 250, maxHr: null, real: true })).toMatchObject({ clean: 0.5 })
    expect(riddenTurn(null, [], null)).toEqual({ kind: 'rest' })
  })
})
