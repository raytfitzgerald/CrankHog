import 'fake-indexeddb/auto'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { normalizeRide } from '@core/ride/normalize'
import type { RideSummary } from '@core/ride/types'
import type { Look } from '@core/wardrobe'
import { rideWithFriendsStore } from '../../../community/ride-with-friends'
import { db } from '../../../db/db'
import { wardrobeStore } from '../../../wardrobe/store'
import type { CouchPlan } from './couch-scene'
import { PostCrankClarity } from './PostCrankClarity'

const show = vi.fn(async (_plan: CouchPlan) => {})
const make = vi.fn(() => ({ show, setPaused: () => {}, dispose: () => {} }))
vi.mock('./couch-scene', () => ({ createCouchScene: () => make() }))

const at = (day: number, hour: number) => new Date(2026, 11, day, hour).getTime()
const ride = (id: string, startedAt: number, o: Partial<RideSummary> = {}) =>
  normalizeRide({ id, name: 'Tempo', startedAt, endedAt: startedAt + 3_600_000, movingS: 3600, kj: 700, simulated: false, ...o } as RideSummary)

beforeEach(async () => {
  show.mockClear()
  make.mockClear()
  await db().rides.clear()
  rideWithFriendsStore.setState({ rideId: null, looks: {} })
})
afterEach(cleanup)

describe('PostCrankClarity', () => {
  it('sits the rider down in what they wear', async () => {
    render(<PostCrankClarity ride={ride('r-1', at(3, 18))} />)
    await screen.findByText(/Wears off in about/)
    await waitFor(() => expect(show).toHaveBeenCalled())
    const plan = show.mock.lastCall![0]
    expect(plan.sitters).toHaveLength(1)
    expect(plan.sitters[0]!.look).toBe(wardrobeStore.getState().look)
  })

  it('knows a second ride of the day, by the rides kept here', async () => {
    await db().rides.bulkPut([ride('old', at(1, 8)), ride('morning', at(3, 8))])
    render(<PostCrankClarity ride={ride('r-2', at(3, 18))} />)
    await screen.findByText('Wears off by breakfast')
  })

  it('has the friends from this ride on the couch, never the last one’s', async () => {
    const looks = { a: { ...wardrobeStore.getState().look } as Look }
    rideWithFriendsStore.setState({ rideId: 'other', looks })
    const { unmount } = render(<PostCrankClarity ride={ride('r-3', at(3, 18))} />)
    await waitFor(() => expect(show.mock.lastCall![0].sitters).toHaveLength(1))
    unmount()
    rideWithFriendsStore.setState({ rideId: 'r-3', looks })
    render(<PostCrankClarity ride={ride('r-3', at(3, 18))} />)
    await waitFor(() => expect(show.mock.lastCall![0].sitters.map((s) => s.look)).toEqual([wardrobeStore.getState().look, looks.a]))
    await screen.findByText('Wears off in the group chat')
  })

  it('keeps the words where the picture can’t be drawn', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    make.mockImplementationOnce(() => {
      throw new Error('no WebGL')
    })
    render(<PostCrankClarity ride={ride('r-4', at(3, 18))} />)
    await waitFor(() => expect(screen.queryByRole('img')).toBeNull())
    expect(screen.getByText('Post crank clarity')).toBeTruthy()
    vi.restoreAllMocks()
  })
})
