import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PULLED_PORK_TESTID } from '../../brand/hog/pulled-pork-on-page'
import { rideStore } from '../../stores/ride'
import { ExpandedRide } from './ExpandedRide'

// The full-window view around the Pixel Road: its own parts are stood in for, so this is about where they go.
vi.mock('../pixel-road/PixelRoad', () => ({ PixelRoadFill: ({ topCss }: { topCss: number }) => <div data-testid="road-fill" data-top={topCss} /> }))
vi.mock('./ExpandedHud', () => ({
  glass: '',
  Cockpit: () => <div data-testid="cockpit" />,
  IntervalCard: () => <div data-testid="interval" />,
  RoadAhead: () => <div data-testid="road-ahead" />,
}))
vi.mock('./RideButtons', () => ({ RideButtons: () => <div data-testid="ride-buttons" /> }))
vi.mock('./CueBanner', () => ({ CueBanner: () => <div data-testid="cue" /> }))

/** The controls along the top, as tall as this once laid out. */
const TOP_H = 48
const INITIAL = rideStore.getState()

beforeEach(() => {
  rideStore.setState(INITIAL, true)
  // a ResizeObserver that tells straight away, and elements that have a height
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private readonly told: ResizeObserverCallback) {}
      observe(el: Element) {
        this.told([{ target: el } as ResizeObserverEntry], this as unknown as ResizeObserver)
      }
      disconnect() {}
      unobserve() {}
    },
  )
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(TOP_H)
  const root = document.createElement('div')
  root.id = 'root'
  document.body.append(root)
})
afterEach(() => {
  cleanup()
  document.getElementById('root')?.remove()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const open = (onClose = vi.fn(), views: ('road' | '3d' | 'map')[] = ['road']) => {
  render(<ExpandedRide view="road" views={views} onView={vi.fn()} onClose={onClose} />)
  return onClose
}

describe('the Pixel Road in the whole window', () => {
  it('fills the window above a bar of its own for the cockpit, so nothing covers the riders', () => {
    open()
    const view = screen.getByTestId('ride-expanded')
    expect(view.dataset.view).toBe('road')
    const bar = screen.getByTestId('expanded-bar')
    expect(within(bar).getByTestId('cockpit')).toBeTruthy()
    // the scene and the bar are the window's two rows: the scene isn't under the bar
    expect(screen.getByTestId('road-fill').parentElement!.nextElementSibling).toBe(bar)
  })

  it('tells the scene how far down the controls reach, so the coach’s bubble starts under them', () => {
    open()
    // the controls' height and the window's padding
    expect(screen.getByTestId('road-fill').dataset.top).toBe(String(TOP_H + 12))
  })

  it('puts the cue banner up in the sky under the controls, not in the bar', () => {
    open()
    expect(within(screen.getByTestId('expanded-bar')).queryByTestId('cue')).toBeNull()
    expect(screen.getByTestId('cue')).toBeTruthy()
  })

  it('goes in the app’s root, so the pulled pork’s ripple takes it too', () => {
    open()
    expect(document.getElementById('root')!.contains(screen.getByTestId('ride-expanded'))).toBe(true)
  })

  it('switches to the other views that can open to the whole window, and has no switcher with only itself', () => {
    open(vi.fn(), ['3d', 'map', 'road'])
    expect(screen.getAllByRole('radio').map((r) => r.textContent)).toEqual(['3D', 'Map', 'Pixel road'])
    cleanup()
    open()
    expect(screen.queryByRole('radio')).toBeNull()
  })

  it('goes back to the ride screen with Esc, F or the button', () => {
    const onClose = open()
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.keyDown(window, { key: 'f' })
    fireEvent.click(screen.getByTestId('ride-collapse'))
    expect(onClose).toHaveBeenCalledTimes(3)
  })

  it('leaves Esc to the pulled pork while it’s up, so closing it doesn’t close the whole window', () => {
    const onClose = open()
    const pork = document.createElement('div')
    pork.dataset.testid = PULLED_PORK_TESTID
    act(() => document.body.append(pork))
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).not.toHaveBeenCalled()
    pork.remove()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledOnce()
  })
})

describe('the map in the whole window', () => {
  it('still shows nothing without a journey to show', () => {
    render(<ExpandedRide view="3d" views={['3d', 'map', 'road']} onView={vi.fn()} onClose={vi.fn()} />)
    expect(screen.queryByTestId('ride-expanded')).toBeNull()
  })
})
