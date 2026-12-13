import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { HogbucksMe, LedgerRow } from '@cloud/hogbucks'

const DAY = 86_400_000
const NOW = Date.now()
let cloud = { signedIn: true, available: true }
const memory = vi.hoisted(() => ({ paid: new Set<string>(), twins: new Set<string>() }))
// an hour's run in Zone 2: 120 Hogbucks at 2 a minute
const run = vi.hoisted(() => ({ startedAt: 0 }))

vi.mock('../../cloud/runtime', () => ({ useCloud: <T,>(pick: (s: { status: typeof cloud }) => T) => pick({ status: cloud }) }))
vi.mock('../../hogbucks/earn-pass', () => ({
  earnedFor: async (_kind: string, key: string) => (key === 'none' ? null : { earned: { zoneS: [0, 3600, 0, 0, 0, 0, 0], basis: 'average' }, lthr: 170, activity: { id: key, startedAt: run.startedAt } }),
  knownPaid: (ref: string) => memory.paid.has(ref),
  knownTwin: (ref: string) => memory.twins.has(ref),
}))

const { hogbucksStore, EMPTY } = await import('../../hogbucks/store')
const { HogbucksBadge } = await import('./HogbucksBadge')

const me: HogbucksMe = { startedAt: NOW - 30 * DAY, balance: 0, earned: 0, earnedYear: 0, lastWorkout: null, hungryFrom: null, hungryBase: null, carryMilli: 0, owed: 0, rates: [1, 2, 3, 4, 5, 6, 7], ftpPerWatt: 10 }
const zones = { lthr: 170, maxHr: 190, source: 'set' as const, at: 0, loweredAt: null }
const row = (ref: string, amount: number): LedgerRow => ({ id: 1, at: NOW, kind: 'earn', amount, earned: true, dated: NOW, ref, detail: null })
const signIn = (ledger: LedgerRow[] = []) => hogbucksStore.setState({ ...EMPTY, me, payZones: zones, ledger, loaded: true })

afterEach(() => {
  cleanup()
  cloud = { signedIn: true, available: true }
  memory.paid.clear()
  memory.twins.clear()
  run.startedAt = 0
  hogbucksStore.setState(EMPTY)
})

describe('the Hogbucks chip in a workout’s corner', () => {
  it('shows what the database paid when the list has it', async () => {
    run.startedAt = NOW - DAY
    signIn([row('workout:db:activities:icu-1', 84)])
    render(<HogbucksBadge activityId="icu-1" />)
    const chip = await screen.findByTestId('hogbucks-badge')
    expect(chip.textContent).toContain('+84')
    expect(chip.getAttribute('title')).toBe('Hogbucks this workout earned')
  })

  it('works it out until it’s paid, and says so', async () => {
    run.startedAt = NOW - DAY
    signIn()
    render(<HogbucksBadge activityId="icu-2" />)
    const chip = await screen.findByTestId('hogbucks-badge')
    expect(chip.textContent).toContain('+120')
    expect(chip.getAttribute('title')).toBe('Hogbucks this workout earns, paid once it syncs')
  })

  it('shows nothing signed out, before the rider began earning, for a twin, or with nothing to go on', async () => {
    run.startedAt = NOW - DAY
    cloud = { signedIn: false, available: true }
    signIn()
    const { rerender } = render(<HogbucksBadge activityId="icu-3" />)
    await new Promise((r) => setTimeout(r, 0))
    expect(screen.queryByTestId('hogbucks-badge')).toBeNull()

    cloud = { signedIn: true, available: true }
    run.startedAt = NOW - 60 * DAY
    rerender(<HogbucksBadge activityId="icu-4" />)
    await new Promise((r) => setTimeout(r, 0))
    expect(screen.queryByTestId('hogbucks-badge')).toBeNull()

    run.startedAt = NOW - DAY
    memory.twins.add('workout:db:activities:icu-5')
    rerender(<HogbucksBadge activityId="icu-5" />)
    await new Promise((r) => setTimeout(r, 0))
    expect(screen.queryByTestId('hogbucks-badge')).toBeNull()

    rerender(<HogbucksBadge activityId="none" />)
    await new Promise((r) => setTimeout(r, 0))
    expect(screen.queryByTestId('hogbucks-badge')).toBeNull()
  })
})
