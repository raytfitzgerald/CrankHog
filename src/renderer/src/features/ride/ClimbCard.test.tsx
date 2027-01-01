import { readFileSync } from 'node:fs'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { courseFromData, type JourneyData } from '@core/journeys/course'
import type { JourneyTick } from '@core/journeys/types'
import type { PlanTick } from '@core/ride/plan'
import { DEFAULT_SETTINGS } from '@shared/settings'
import { rideStore } from '../../stores/ride'
import { settingsStore } from '../../stores/settings'
import { ClimbCard } from './ClimbCard'

const everest = courseFromData(JSON.parse(readFileSync('src/renderer/src/journeys/data/everest.json', 'utf8')) as JourneyData)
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
    expect(screen.getByTestId('climb-next').textContent).toMatch(/South Summit, 105 m down/)
  })

  it('is nothing on a road', () => {
    at(0)
    rideStore.setState({ journeyCourse: { ...everest, summit: undefined } as never })
    expect(render(<ClimbCard />).container.innerHTML).toBe('')
  })
})
