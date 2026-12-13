import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { OverlayShape } from '@core/control/trainer-controller'
import type { Moment } from '@core/hogbucks/moments'

const h = vi.hoisted(() => ({
  overlays: [] as (OverlayShape | null)[],
  forMs: [] as number[],
  gates: [] as unknown[][],
  results: [] as [string, string][],
  starts: [] as string[],
  desired: 'erg' as 'erg' | 'sim' | 'resistance' | 'idle',
  kind: 'free',
}))
vi.mock('../runtime/composition', () => ({
  getRuntime: () => ({
    rides: { session: { kind: h.kind, options: { athlete: { ftpW: 250, maxHr: 190 } } } },
    controller: { snapshot: { desired: { mode: h.desired } }, setOverlay: (o: OverlayShape | null, ms = 0) => {
      h.overlays.push(o)
      h.forMs.push(ms)
    } },
  }),
}))
vi.mock('./client', () => ({
  hogbucksCloud: {
    dareGate: async (...a: unknown[]) => void h.gates.push(a),
    dareStart: async (id: string) => {
      h.starts.push(id)
      return Date.now() + 13_000
    },
    dareResult: async (id: string, r: string) => {
      h.results.push([id, r])
      return { status: r === 'pass' ? 'passed' : r === 'fail' ? 'failed' : r, won: r === 'pass' ? 50 : r === 'fail' ? -50 : 0, capped: false }
    },
    me: async () => null,
  },
}))
vi.mock('../brand/hog/useHogRace', () => ({ hogIsOut: () => true }))
vi.mock('../stores/settings', async () => {
  const { createStore } = await import('zustand')
  const { DEFAULT_SETTINGS } = await import('@shared/settings')
  return { settingsStore: createStore(() => ({ ...DEFAULT_SETTINGS, community: { ...DEFAULT_SETTINGS.community, watchers: { ...DEFAULT_SETTINGS.community.watchers, dares: 'anytime' as const } } })) }
})

const { DareHost, NO_DARES } = await import('./dare-host')
const { liveStore } = await import('../stores/live')
const { rideStore } = await import('../stores/ride')
const { settingsStore } = await import('../stores/settings')

const A = 'aaaaaaaa-0000-4000-8000-00000000000a'
let view = NO_DARES
let moments: Moment[] = []
let signals: { kind: string; phase?: string; won?: number }[] = []
let notes: string[] = []
let said: string[] = []
let ended: { outcome: string; won: number }[] = []

const host = () =>
  new DareHost({
    view: () => view,
    setView: (v) => (view = v),
    addMoment: (m) => moments.push(m),
    endMoment: (id, at) => (moments = moments.map((m) => (m.id === id ? { ...m, endAt: at } : m))),
    signal: (s) => signals.push(s as never),
    sound: () => undefined,
    speak: (t) => said.push(t),
    note: (t) => notes.push(t),
    nameOf: () => 'Dana',
    chain: (fn) => void fn(),
    ended: (d) => ended.push(d),
  })

/** Rides on for `ms`, ticking four times a second at `power` and `cadence`. */
async function ride(d: InstanceType<typeof DareHost>, ms: number, power: number | null = 260, cadence: number | null = 90) {
  for (let t = 0; t < ms; t += 250) {
    liveStore.setState({ power, power3s: power, cadence, hr: 140 } as never)
    await vi.advanceTimersByTimeAsync(250)
    d.tick(Date.now())
  }
}

const bolt = (id = 'dddddddd-0000-4000-8000-000000000001', more: Partial<{ double: boolean; counter: 'rod' | 'umbrella' | null; item: string }> = {}) => ({ id, from: A, item: 'dare-bolt', stake: 50, double: false, counter: null, capped: false, crowd: [], ...more })

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'setInterval', 'Date'] })
  view = NO_DARES
  moments = []
  signals = []
  notes = []
  said = []
  ended = []
  h.forMs.length = h.overlays.length = h.gates.length = h.results.length = h.starts.length = 0
  h.desired = 'erg'
  h.kind = 'free'
  rideStore.setState({ active: true, snapshot: { state: 'riding', movingS: 900 } as never, plan: { targetW: 200 } as never })
  liveStore.setState({ power: 200, power3s: 200, cadence: 90, hr: 140, trainer: { ...liveStore.getState().trainer, connected: true, targetW: 200 } } as never)
})

describe('running a dare', () => {
  it('warns, raises ERG for the effort, judges it and says how it went', async () => {
    const d = host()
    d.tick(Date.now())
    d.heardDare(bolt(), Date.now())
    await ride(d, 300)
    expect(moments.find((m) => m.kind === 'bolt')).toBeTruthy()
    expect(said[0]).toBe('Bolt from Dana in 3… 2… 1.')
    expect(signals.some((s) => s.kind === 'dare' && s.phase === 'start')).toBe(true)
    expect(h.starts).toHaveLength(1)
    await ride(d, 3_000)
    // FTP (250) beats the target + 25 % (250): the trainer holds 250 for ten seconds
    expect(h.overlays.at(-1)).toMatchObject({ ergScale: 1.25, ergFloorW: 250 })
    // laid with its own end: the effort's ten seconds and a little, so the controller takes it off if this never does
    expect(h.forMs.at(-1)).toBeGreaterThan(10_000)
    expect(h.forMs.at(-1)).toBeLessThanOrEqual(11_500)
    expect(view.live?.targetW).toBe(250)
    await ride(d, 10_500)
    expect(h.overlays.at(-1)).toBeNull()
    expect(moments.some((m) => m.kind === 'pass' && m.dare === 'bolt')).toBe(true)
    await vi.advanceTimersByTimeAsync(1_500)
    expect(h.results).toEqual([['dddddddd-0000-4000-8000-000000000001', 'pass']])
    expect(signals.some((s) => s.kind === 'dare' && s.phase === 'pass' && s.won === 50)).toBe(true)
  })

  it('fails a dare the rider ends early, and brings the collector', async () => {
    const d = host()
    d.heardDare(bolt(), Date.now())
    await ride(d, 4_000)
    d.endDare(Date.now())
    await vi.advanceTimersByTimeAsync(10)
    expect(h.results.at(-1)?.[1]).toBe('fail')
    expect(h.overlays.at(-1)).toBeNull()
    expect(moments.some((m) => m.kind === 'collector' && m.amount === 50)).toBe(true)
  })

  it('calls it off with stakes back for a pause, a stop or a safety call', async () => {
    for (const how of ['pause', 'stop', 'safety'] as const) {
      h.results.length = 0
      const d = host()
      d.heardDare(bolt(`dddddddd-0000-4000-8000-00000000000${how.length}`), Date.now())
      await ride(d, 4_000)
      if (how === 'pause') {
        rideStore.setState({ snapshot: { state: 'paused', movingS: 900 } as never })
        d.tick(Date.now())
        rideStore.setState({ snapshot: { state: 'riding', movingS: 900 } as never })
      } else if (how === 'stop') await ride(d, 3_500, 0, 0)
      else d.safety(Date.now())
      await vi.advanceTimersByTimeAsync(10)
      expect(h.results.at(-1)?.[1]).toBe('void')
      expect(h.overlays.at(-1)).toBeNull()
    }
  })

  it('fails a dare being ridden as the ride ends, and calls the waiting ones off', async () => {
    const d = host()
    d.heardDare(bolt('dddddddd-0000-4000-8000-000000000011'), Date.now())
    d.heardDare(bolt('dddddddd-0000-4000-8000-000000000012', { item: 'dare-mosquito' }), Date.now())
    await ride(d, 4_000)
    d.rideEnded(Date.now())
    await vi.advanceTimersByTimeAsync(10)
    expect(h.results).toEqual([
      ['dddddddd-0000-4000-8000-000000000011', 'fail'],
      ['dddddddd-0000-4000-8000-000000000012', 'void'],
    ])
  })

  it('waits ten seconds for a wave on a double dare, then gives the sender their Hogbucks back', async () => {
    const d = host()
    d.heardDare(bolt('dddddddd-0000-4000-8000-000000000021', { double: true }), Date.now())
    await ride(d, 500)
    expect(moments.some((m) => m.kind === 'double')).toBe(true)
    expect(h.starts).toHaveLength(0)
    await ride(d, 10_000)
    expect(h.results.at(-1)).toEqual(['dddddddd-0000-4000-8000-000000000021', 'declined'])
    // a wave takes the next one
    d.heardDare(bolt('dddddddd-0000-4000-8000-000000000022', { double: true }), Date.now())
    await ride(d, 4_500)
    d.onWave('button', Date.now())
    expect(h.starts).toEqual(['dddddddd-0000-4000-8000-000000000022'])
  })

  it('plays a counter the database already settled', () => {
    const d = host()
    d.heardDare(bolt('dddddddd-0000-4000-8000-000000000031', { counter: 'rod' }), Date.now())
    expect(moments.at(-1)?.kind).toBe('rod')
    expect(ended.at(-1)).toMatchObject({ outcome: 'reflected', won: 50 })
    expect(h.results).toHaveLength(0)
  })
})

describe('what the database is told', () => {
  it('opens After I wave with a wave of the rider’s own (never Auto-wave), and says shields', async () => {
    ;(settingsStore as unknown as { setState: (p: unknown) => void }).setState((s: { community: { watchers: object } }) => ({ community: { ...s.community, watchers: { ...s.community.watchers, dares: 'wave' } } }))
    const d = host()
    d.tick(Date.now())
    expect(h.gates.at(-1)?.[0]).toBe(false)
    d.onWave('auto', Date.now())
    d.tick(Date.now())
    expect(h.gates.at(-1)?.[0]).toBe(false)
    d.onWave('hands-free', Date.now())
    d.tick(Date.now())
    expect(h.gates.at(-1)?.[0]).toBe(true)
    d.toggleShield(Date.now())
    d.tick(Date.now())
    expect(h.gates.at(-1)?.[1]).toBe(true)
    expect(view.shield?.reason).toBe('manual')
    // in ERG the paparazzi isn't offered; in an FTP test nothing is
    expect(h.gates.at(-1)?.[3]).not.toContain('dare-paparazzi')
    h.kind = 'ftp-test'
    d.tick(Date.now())
    expect(h.gates.at(-1)?.[3]).toEqual([])
    ;(settingsStore as unknown as { setState: (p: unknown) => void }).setState((s: { community: { watchers: object } }) => ({ community: { ...s.community, watchers: { ...s.community.watchers, dares: 'anytime' } } }))
  })

  it('keeps a waiting dare waiting while shields are up', async () => {
    const d = host()
    d.toggleShield(Date.now())
    d.heardDare(bolt('dddddddd-0000-4000-8000-000000000041'), Date.now())
    await ride(d, 6_000)
    expect(h.starts).toHaveLength(0)
    expect(view.line).toHaveLength(1)
    d.toggleShield(Date.now())
    await ride(d, 500)
    expect(h.starts).toEqual(['dddddddd-0000-4000-8000-000000000041'])
  })
})
