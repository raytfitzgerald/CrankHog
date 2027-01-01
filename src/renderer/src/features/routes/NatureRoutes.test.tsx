import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Journey } from '@core/journeys/progress'
import { DEFAULT_SETTINGS } from '@shared/settings'
import { db } from '../../db/db'
import { NATURE } from '../../journeys/catalogue'
import { saveJourney } from '../../journeys/repo'
import { settingsStore } from '../../stores/settings'
import { COMING, POSTERS } from './nature/posters'
import { NatureRoutes } from './NatureRoutes'

vi.mock('@tanstack/react-router', () => ({ useNavigate: () => vi.fn() }))
vi.mock('../../community/course-outline', () => ({ useCourseOutline: () => null }))

const loop = (rides: Journey['rides']): Journey => ({ id: 'j', courseId: 'tuskhorn-loop', name: 'Tuskhorn Loop', kind: 'nature', lengthM: 46_633, progressM: 1000, createdAt: 1, updatedAt: 1, finishedAt: null, rides, loop: true })

beforeEach(async () => {
  await db().journeys.clear()
  settingsStore.setState({ ...DEFAULT_SETTINGS, units: 'metric' }, true)
})
afterEach(cleanup)

describe('the nature routes on the Routes page', () => {
  it('has a picture and a lettering for every route that can be ridden, and none of the coming ones among them', () => {
    expect(Object.keys(POSTERS).sort()).toEqual(NATURE.map((c) => c.id).sort())
    for (const r of COMING) expect(NATURE.some((c) => c.id === r.id)).toBe(false)
    const faces = [...Object.values(POSTERS), ...COMING].map((p) => p.lettering.family)
    expect(new Set(faces).size).toBe(faces.length)
  })

  it('shows a route with its numbers, and opens it', () => {
    render(<NatureRoutes onNotice={() => {}} />)
    const cards = screen.getAllByTestId('nature-route-card')
    expect(cards).toHaveLength(NATURE.length)
    const card = cards.find((c) => within(c).queryByText('Tuskhorn Loop'))!
    const coast = cards.find((c) => within(c).queryByText('Bristlefern Coast'))!
    const canyon = cards.find((c) => within(c).queryByText('Rustback Canyon'))!
    for (const words of ['39.9 km a lap', '367 m of climbing', 'Red rock desert']) expect(within(canyon).getByText(words)).toBeTruthy()
    for (const words of ['36.7 km a lap', '505 m of climbing', 'Rainforest and sea cliffs']) expect(within(coast).getByText(words)).toBeTruthy()
    for (const words of ['Tuskhorn Loop', '46.6 km a lap', '927 m of climbing', 'Snowy mountains']) expect(within(card).getByText(words)).toBeTruthy()
    const island = cards.find((c) => within(c).queryByText('Cindermaw Island'))!
    for (const words of ['36.7 km a lap', '821 m of climbing', 'Tropical volcano']) expect(within(island).getByText(words)).toBeTruthy()
    fireEvent.click(card)
    expect(screen.getByTestId('nature-route-detail')).toBeTruthy()
  })

  it('shows any routes to come, which can’t be opened', () => {
    render(<NatureRoutes onNotice={() => {}} />)
    const soon = screen.queryAllByTestId('nature-route-soon')
    expect(soon).toHaveLength(COMING.length)
    for (const c of soon) {
      expect(within(c).getByText('Coming soon')).toBeTruthy()
      expect(c.closest('button') ?? c.querySelector('button')).toBeNull()
    }
  })

  it('says which was ridden last only once one has been', async () => {
    await saveJourney(loop([]))
    render(<NatureRoutes onNotice={() => {}} />)
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByText('Last ridden')).toBeNull()
    await saveJourney(loop([{ rideId: 'r', at: 5, fromM: 0, toM: 1000 }]))
    expect(await screen.findByText('Last ridden')).toBeTruthy()
  })
})
