import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { courseFromData, type JourneyData } from '@core/journeys/course'
import type { JourneyTick } from '@core/journeys/types'
import type { PlanTick } from '@core/ride/plan'
import { DEFAULT_SETTINGS } from '@shared/settings'
import { rideStore } from '../../stores/ride'
import { settingsStore } from '../../stores/settings'
import data from '../../journeys/data/everest.json?raw'
import { ClimbCard } from './ClimbCard'

const everest = courseFromData(JSON.parse(data) as JourneyData)
const at = (positionM: number) => rideStore.setState({ journeyCourse: everest, plan: { journey: { courseId: 'everest', positionM, rideM: positionM, startM: 0, reversed: false } as JourneyTick } as PlanTick })

beforeEach(() => settingsStore.setState({ ...DEFAULT_SETTINGS, units: 'metric' }, true))
afterEach(() => {
  cleanup()
  rideStore.setState({ journeyCourse: null, plan: null })
})

describe('ClimbCard', () => {
  it('says how high, how much air and what’s next, going up and coming down', () => {
    at(0)
    const { rerender } = render(<ClimbCard />)
    expect(screen.getByTestId('climb-altitude').textContent).toContain('5,364 m')
    expect(screen.getByTestId('climb-next').textContent).toContain('Khumbu Icefall')
    expect(screen.getByTestId('climb-next').textContent).toMatch(/ up$/)
    at(everest.summit!.atM)
    rerender(<ClimbCard />)
    expect(screen.getByTestId('climb-altitude').textContent).toContain('8,849 m')
    expect(screen.getByText(/Air has 3\d % of the oxygen/)).toBeTruthy()
    expect(screen.getByTestId('climb-next').textContent).toMatch(/Hillary Step, 69 m down/)
  })

  it('says how far there is to go: time on the way up, height on the way down', () => {
    at(6000)
    const plan = rideStore.getState().plan!
    rideStore.setState({ plan: { ...plan, journey: { ...plan.journey!, climb: { trainerGradePct: 0, summitS: null, toTopS: 7800, restS: 0, finishS: null } } } })
    const { rerender } = render(<ClimbCard />)
    expect(screen.getByTestId('climb-far').textContent).toBe('Summit in about 2 h 10 min at this effort')
    at(everest.summit!.atM + 200)
    rerender(<ClimbCard />)
    expect(screen.getByTestId('climb-far').textContent).toMatch(/^3,\d{3} m left to go down$/)
  })

  it('is nothing on a road', () => {
    at(0)
    rideStore.setState({ journeyCourse: { ...everest, summit: undefined } as never })
    expect(render(<ClimbCard />).container.innerHTML).toBe('')
  })
})
