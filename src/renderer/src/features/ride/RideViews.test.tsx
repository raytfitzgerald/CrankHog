import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CrankHogBridge } from '@shared/ipc/contract'
import { rideStore } from '../../stores/ride'
import { settingsStore } from '../../stores/settings'
import { RideViews } from './RideViews'

// The ride screen's panel and the full window it opens to, with the views themselves stood in for.
vi.mock('../pixel-road/PixelRoad', () => ({
  PixelRoad: ({ onExpand }: { onExpand?: () => void }) => (
    <div data-testid="panel-road">
      {onExpand && (
        <button data-testid="ride-expand" onClick={onExpand}>
          Expand
        </button>
      )}
    </div>
  ),
  PixelRoadFill: () => <div data-testid="road-fill" />,
}))
vi.mock('../journeys/JourneyMap', () => ({ JourneyMap: () => <div data-testid="panel-map" /> }))
vi.mock('../journeys/TileMap', () => ({ TileMap: () => <div data-testid="tiles" /> }))
vi.mock('../../coach/ride-along/GapReadout', () => ({ RideAlongClock: () => null, GapReadout: () => null }))
vi.mock('./ExpandedHud', () => ({
  glass: '',
  Cockpit: () => <div data-testid="cockpit" />,
  IntervalCard: () => <div data-testid="interval" />,
  IntervalChip: () => null,
  RoadAhead: () => <div data-testid="road-ahead" />,
}))
vi.mock('./RideButtons', () => ({ RideButtons: () => <div data-testid="ride-buttons" /> }))
vi.mock('./CueBanner', () => ({ CueBanner: () => null }))

const RIDE = rideStore.getState()
const SETTINGS = settingsStore.getState()
const observers: { tell: () => void }[] = []

/** A journey ride under way, the Pixel Road open, starting in the full window on 3D or on the ride screen. */
function riding(o: { view: 'road' | '3d'; expanded: boolean }) {
  rideStore.setState({
    ...RIDE,
    rideId: 'r1',
    active: true,
    saving: false,
    snapshot: { state: 'riding', elapsedS: 10, name: 'Ride' } as never,
    journeyCourse: { id: 'eiffel', name: 'Course' } as never,
    plan: { journey: { progressM: 0, lengthM: 1000 } } as never,
  })
  settingsStore.setState({
    ...SETTINGS,
    coach: { ...SETTINGS.coach, rideAlong: 'open' },
    journeys: { ...SETTINGS.journeys, view: o.view, realMap: 'all' },
    hud: { ...SETTINGS.hud, cockpit: { ...SETTINGS.hud.cockpit, startIn: 'last', lastExpanded: o.expanded } },
  })
}
const choose = (view: 'road' | '3d' | 'map') => act(() => settingsStore.setState({ journeys: { ...settingsStore.getState().journeys, view } }))

beforeEach(() => {
  observers.length = 0
  // main keeps the settings: a patch comes back merged, as it does
  window.crankhog = {
    platform: 'electron',
    invoke: async (channel: string, patch: object) => (channel === 'settings.patch' ? { ...settingsStore.getState(), ...patch } : undefined),
    on: () => () => undefined,
  } as unknown as CrankHogBridge
  vi.stubGlobal(
    'ResizeObserver',
    class {
      private els: Element[] = []
      constructor(cb: ResizeObserverCallback) {
        observers.push({ tell: () => this.els.forEach((el) => cb([{ target: el } as ResizeObserverEntry], this as unknown as ResizeObserver)) })
      }
      observe(el: Element) {
        this.els.push(el)
      }
      disconnect() {
        this.els = []
      }
      unobserve() {}
    },
  )
  // as a browser: an element taken off the page has no height
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
    return this.isConnected ? 48 : 0
  })
  const root = document.createElement('div')
  root.id = 'root'
  document.body.append(root)
})
afterEach(() => {
  cleanup()
  document.getElementById('root')?.remove()
  document.querySelectorAll('[role="dialog"]').forEach((d) => d.remove())
  rideStore.setState(RIDE, true)
  settingsStore.setState(SETTINGS, true)
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('the ride panel and its whole window', () => {
  it('shows the Pixel Road in the full window after switching to it there from 3D', async () => {
    riding({ view: '3d', expanded: true })
    render(<RideViews />)
    await screen.findByTestId('tiles')
    choose('road')
    act(() => observers.forEach((o) => o.tell()))
    expect(screen.getByTestId('ride-expanded').dataset.view).toBe('road')
    expect(screen.getByTestId('road-fill')).toBeTruthy()
    expect(screen.queryByTestId('panel-road')).toBeNull()
  })

  it('opens the Pixel Road to the whole window with its button or F, and comes back with Esc', () => {
    riding({ view: 'road', expanded: false })
    render(<RideViews />)
    fireEvent.click(screen.getByTestId('ride-expand'))
    expect(screen.getByTestId('ride-expanded').dataset.view).toBe('road')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByTestId('ride-expanded')).toBeNull()
    fireEvent.keyDown(window, { key: 'f' })
    expect(screen.getByTestId('ride-expanded').dataset.view).toBe('road')
  })

  it('leaves F alone while a dialog is up, or the pulled pork is coming out', () => {
    riding({ view: 'road', expanded: false })
    render(<RideViews />)
    const dialog = document.createElement('div')
    dialog.setAttribute('role', 'dialog')
    document.body.append(dialog)
    fireEvent.keyDown(window, { key: 'f' })
    expect(screen.queryByTestId('ride-expanded')).toBeNull()
    dialog.remove()
    const pork = document.createElement('div')
    pork.dataset.testid = 'pulled-pork'
    document.body.append(pork)
    fireEvent.keyDown(window, { key: 'f' })
    expect(screen.queryByTestId('ride-expanded')).toBeNull()
    pork.remove()
  })

  it('doesn’t offer the Pixel Road’s whole window folded, or before the ride starts', () => {
    riding({ view: 'road', expanded: true })
    settingsStore.setState({ coach: { ...settingsStore.getState().coach, rideAlong: 'minimized' } })
    render(<RideViews />)
    expect(screen.queryByTestId('ride-expanded')).toBeNull()
    expect(screen.queryByTestId('ride-expand')).toBeNull()
    cleanup()
    riding({ view: 'road', expanded: true })
    rideStore.setState({ active: false, snapshot: null })
    render(<RideViews />)
    expect(screen.queryByTestId('ride-expanded')).toBeNull()
    expect(screen.queryByTestId('ride-expand')).toBeNull()
  })
})
