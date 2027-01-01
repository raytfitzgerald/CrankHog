import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { courseFromData, type JourneyData } from '@core/journeys/course'
import type { ClimbTick, JourneyTick } from '@core/journeys/types'
import type { PlanTick } from '@core/ride/plan'
import { DEFAULT_SETTINGS } from '@shared/settings'
import data from '../../journeys/data/everest.json?raw'
import { liveStore } from '../../stores/live'
import { rideStore } from '../../stores/ride'
import { settingsStore } from '../../stores/settings'
import { wardrobeStore } from '../../wardrobe/store'
import { ClimbMoment } from './ClimbMoment'

const finish = vi.hoisted(() => vi.fn(async () => undefined))
vi.mock('../../runtime/composition', () => ({ getRuntime: () => ({ rides: { finish } }) }))

const everest = courseFromData(JSON.parse(data) as JourneyData)
const at = (climb: ClimbTick) => rideStore.setState({ journeyCourse: everest, plan: { journey: { courseId: 'everest', climb } as JourneyTick } as PlanTick })
const start = { unlocks: wardrobeStore.getState().unlocks, live: liveStore.getState() }

beforeEach(() => {
  settingsStore.setState({ ...DEFAULT_SETTINGS, units: 'metric' }, true)
  liveStore.setState({ simulated: false })
  finish.mockClear()
})
afterEach(() => {
  cleanup()
  rideStore.setState({ journeyCourse: null, plan: null })
  wardrobeStore.setState({ unlocks: start.unlocks })
  liveStore.setState(start.live, true)
})

describe('ClimbMoment', () => {
  it('is there only while the climber stands at the top', () => {
    at({ trainerGradePct: 0, summitS: null, toTopS: null, restS: 0, finishS: null })
    const { container, rerender } = render(<ClimbMoment />)
    expect(container.innerHTML).toBe('')
    at({ trainerGradePct: 0, summitS: 10_800, toTopS: null, restS: 20, finishS: null })
    rerender(<ClimbMoment />)
    expect(screen.getByTestId('climb-summit').textContent).toMatch(/The top of Everest.*8,849 m, 3:00:00 from Base Camp.*summit suit is yours once you save/)
    at({ trainerGradePct: 0, summitS: 10_800, toTopS: null, restS: 0, finishS: null })
    rerender(<ClimbMoment />)
    expect(container.innerHTML).toBe('')
  })

  it('back at base camp, offers to finish', () => {
    at({ trainerGradePct: 0, summitS: 10_800, toTopS: null, restS: 0, finishS: 14_400 })
    render(<ClimbMoment />)
    expect(screen.getByTestId('climb-finished').textContent).toMatch(/4:00:00, the top at 3:00:00.*Prayer flags/)
    fireEvent.click(screen.getByTestId('climb-save'))
    expect(finish).toHaveBeenCalledOnce()
  })

  it('promises nothing a simulated ride won’t open, or the rider has', () => {
    liveStore.setState({ simulated: true })
    at({ trainerGradePct: 0, summitS: 10_800, toTopS: null, restS: 9, finishS: null })
    render(<ClimbMoment />)
    expect(screen.getByTestId('climb-summit').textContent).not.toMatch(/suit/)
    cleanup()
    liveStore.setState({ simulated: false })
    wardrobeStore.setState({ unlocks: { ...start.unlocks, unlocked: new Set(['jersey.summit']) } })
    render(<ClimbMoment />)
    expect(screen.getByTestId('climb-summit').textContent).not.toMatch(/suit/)
  })
})
