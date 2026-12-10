import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { useContext, useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PULLED_PORK_TESTID } from '../../brand/hog/pulled-pork-on-page'
import { LANE, pixelFillLayout, ROAD_BASE } from '@core/pixel-road'
import { ROAD_HEIGHT_MAX } from '@core/pixel-road/road'
import { rideStore } from '../../stores/ride'
import { settingsStore } from '../../stores/settings'
import { BubbleFloor } from '../pixel-road/use-bubble-place'
import { ExpandedRide } from './ExpandedRide'
import type { PanelView } from './ride-views'

// The full-window view: its parts are stood in for, so this is about where they go and what it measures.
let floorSeen: { current: number } | null = null
let cueShows = false
vi.mock('../pixel-road/PixelRoad', () => ({
  PixelRoadFill: () => {
    floorSeen = useContext(BubbleFloor)
    return <div data-testid="road-fill" />
  },
}))
vi.mock('../journeys/TileMap', () => ({ TileMap: () => <div data-testid="tiles" /> }))
vi.mock('./ExpandedHud', () => ({
  glass: '',
  Cockpit: () => <div data-testid="cockpit" />,
  IntervalCard: () => <div data-testid="interval" />,
  RoadAhead: () => <div data-testid="road-ahead" />,
}))
vi.mock('./RideButtons', () => ({ RideButtons: () => <div data-testid="ride-buttons" /> }))
vi.mock('./CueBanner', () => ({ CueBanner: ({ solid }: { solid?: boolean }) => (cueShows ? <div data-testid="cue" data-solid={solid || undefined} /> : null) }))

const INITIAL = rideStore.getState()
const SETTINGS = settingsStore.getState()
/** Every ResizeObserver's callback, to tell them all something changed, as the browser would. */
let observers: { tell: () => void; els: Element[] }[] = []
const tellAll = () => act(() => observers.forEach((o) => o.tell()))

/**
 * Where things sit, as the browser lays them out. Sizes measured in the web build in a 1100×700 window (@2), on a
 * workout across a journey: inside the window's 12 px edge, the title (26 px), the interval (85) and the controls (82)
 * along the top, the road ahead under the controls (8 px down, 95 tall), and the cue banner (50) wherever the markup
 * puts it. In the grid (row 2, beside the road ahead) it comes under the title and the interval (a 12 px row gap);
 * after the grid, under all of it, road ahead and all (8 px). Empty things have no height.
 */
const EDGE = 12
const SIZE = { title: 26, interval: 85, controls: 82, roadAhead: 95, cue: 50 }
/** The bar under the picture in that window, so the picture is 1100 × 484. */
const BAR_H = 216

function boxOf(el: HTMLElement): { top: number; h: number } {
  if (!el.isConnected) return { top: 0, h: 0 }
  const on = (id: string) => document.querySelector(`[data-testid="${id}"]`) !== null
  const has = (id: string) => el.querySelector(`[data-testid="${id}"]`) !== null
  const firstRow = Math.max(SIZE.title, on('interval') ? SIZE.interval : 0)
  const roadAhead = on('road-ahead') ? SIZE.roadAhead : 0
  if (el.dataset.testid === 'road-ahead-slot') return { top: EDGE + SIZE.controls + 8, h: roadAhead }
  if (el.dataset.band === undefined) return { top: 0, h: 0 }
  if (has('expanded-title')) return { top: EDGE, h: SIZE.title }
  if (has('interval')) return { top: EDGE, h: SIZE.interval }
  if (has('ride-collapse')) return { top: EDGE, h: SIZE.controls }
  if (!has('cue')) return { top: 0, h: 0 }
  if (el.parentElement?.classList.contains('grid')) return { top: EDGE + firstRow + 12, h: SIZE.cue }
  return { top: EDGE + Math.max(firstRow, SIZE.controls + (roadAhead ? 8 + roadAhead : 0)) + 8, h: SIZE.cue }
}

beforeEach(() => {
  floorSeen = null
  cueShows = false
  observers = []
  settingsStore.setState(SETTINGS)
  rideStore.setState({
    ...INITIAL,
    journeyCourse: { id: 'c', name: 'Course' } as never,
    plan: { journey: { progressM: 0, lengthM: 1000 } } as never,
    workout: { plan: { name: 'Endurance with Surges' } } as never,
  })
  vi.stubGlobal(
    'ResizeObserver',
    class {
      private rec: { tell: () => void; els: Element[] }
      constructor(cb: ResizeObserverCallback) {
        this.rec = { tell: () => this.rec.els.forEach((el) => cb([{ target: el } as ResizeObserverEntry], this as unknown as ResizeObserver)), els: [] }
        observers.push(this.rec)
      }
      observe(el: Element) {
        this.rec.els.push(el)
        this.rec.tell()
      }
      disconnect() {
        this.rec.els = []
      }
      unobserve() {}
    },
  )
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
    return boxOf(this).h
  })
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (this: HTMLElement) {
    return boxOf(this).top
  })
  const root = document.createElement('div')
  root.id = 'root'
  document.body.append(root)
})
afterEach(() => {
  cleanup()
  document.getElementById('root')?.remove()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

const open = (onClose = vi.fn(), views: PanelView[] = ['road']) => {
  render(<ExpandedRide view="road" views={views} onView={vi.fn()} onClose={onClose} />)
  return onClose
}

/** The full window as RideViews keeps it: open, switching views as its own switcher says. */
function Switching({ from }: { from: PanelView }) {
  const [view, setView] = useState<PanelView>(from)
  return <ExpandedRide view={view} views={['3d', 'map', 'road']} onView={setView} onClose={() => undefined} />
}
const pick = (name: string) => fireEvent.click(screen.getAllByRole('radio').find((r) => r.textContent === name)!)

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

  it('keeps the coach’s bubble under the controls, and under the cue banner while it shows, but not the road ahead', () => {
    const { rerender } = render(<ExpandedRide view="road" views={['road']} onView={vi.fn()} onClose={vi.fn()} />)
    // the interval card reaches lowest
    expect(floorSeen!.current).toBe(97)
    // a cue comes: the banner grows, and the browser says so
    cueShows = true
    rerender(<ExpandedRide view="road" views={['road']} onView={vi.fn()} onClose={vi.fn()} />)
    tellAll()
    expect(screen.getAllByTestId('ride-expanded')).toHaveLength(1)
    expect(floorSeen!.current).toBe(97 + 12 + 50)
    // and goes
    cueShows = false
    rerender(<ExpandedRide view="road" views={['road']} onView={vi.fn()} onClose={vi.fn()} />)
    tellAll()
    expect(floorSeen!.current).toBe(97)
  })

  it('puts the cue banner up in the sky under the title and the interval, on a solid box, not in the bar', () => {
    cueShows = true
    open()
    expect(within(screen.getByTestId('expanded-bar')).queryByTestId('cue')).toBeNull()
    expect(screen.getByTestId('cue').dataset.solid).toBe('true')
  })

  it('keeps the banner beside the road ahead, not under it, so a cue and a coach line together leave the coach in sight', () => {
    // an interval change on a journey: a workout cue and a coach line at once
    cueShows = true
    open()
    tellAll()
    // the picture in that 1100 × 700 window, and where the tallest coach's head is on the highest road drawn (42 art
    // px over the wheels, and a pixel's bob standing)
    const fill = pixelFillLayout(1100, 700 - BAR_H, 2)
    const coachTop = fill.offsetY + (ROAD_BASE - ROAD_HEIGHT_MAX + LANE.coach - 43) * fill.cssPerArt
    // a two-line bubble (51 px) kept under the banner, its tail and all, ends above the coach's head
    const bubbleBottom = floorSeen!.current + 6 + 51 + 10
    expect(bubbleBottom).toBeLessThanOrEqual(coachTop)
  })

  it('takes a ride moment of the road below everything over it, and of the cockpit, never of the ride screen under it', () => {
    open()
    const view = screen.getByTestId('ride-expanded')
    const sections = [...view.querySelectorAll('[data-snap]')]
    expect(sections.map((s) => (s as HTMLElement).dataset.testid ?? 'cockpit')).toEqual(['expanded-snap', 'cockpit'])
    // under the road ahead too, not just the controls
    expect(screen.getByTestId('expanded-snap').style.top).toBe('197px')
    expect(within(sections[1] as HTMLElement).getByTestId('cockpit')).toBeTruthy()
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

  it('takes focus as it opens and gives it back to the expand button as it closes', () => {
    function Panel({ expanded }: { expanded: boolean }) {
      return expanded ? <ExpandedRide view="road" views={['road']} onView={vi.fn()} onClose={vi.fn()} /> : <button data-testid="ride-expand">Expand</button>
    }
    const { rerender } = render(<Panel expanded />)
    expect(document.activeElement).toBe(screen.getByTestId('ride-expanded'))
    rerender(<Panel expanded={false} />)
    expect(document.activeElement).toBe(screen.getByTestId('ride-expand'))
  })

  it('takes focus when it first shows, even after an empty first render (the map, before the journey’s first tick)', () => {
    rideStore.setState({ plan: null })
    render(<ExpandedRide view="map" views={['3d', 'map', 'road']} onView={vi.fn()} onClose={vi.fn()} />)
    expect(screen.queryByTestId('ride-expanded')).toBeNull()
    act(() => rideStore.setState({ plan: { journey: { progressM: 0, lengthM: 1000 } } as never }))
    expect(document.activeElement).toBe(screen.getByTestId('ride-expanded'))
  })

  it('measures the road ahead again when it’s turned on or off with the window up', () => {
    settingsStore.setState({ hud: { ...SETTINGS.hud, cockpit: { ...SETTINGS.hud.cockpit, roadAhead: false } } })
    open()
    expect(screen.getByTestId('expanded-snap').style.top).toBe('97px')
    // turned on (on another device, say): the picture for a moment starts under it
    act(() => settingsStore.setState({ hud: SETTINGS.hud }))
    tellAll()
    expect(screen.getByTestId('expanded-snap').style.top).toBe('197px')
  })
})

describe('switching views inside the whole window', () => {
  it('shows the Pixel Road after switching to it from 3D, with the same window and its bubble floor', async () => {
    render(<Switching from="3d" />)
    await screen.findByTestId('tiles')
    const before = screen.getByTestId('ride-expanded')
    pick('Pixel road')
    tellAll()
    expect(screen.getByTestId('ride-expanded')).toBe(before)
    expect(screen.getByTestId('road-fill')).toBeTruthy()
    expect(floorSeen!.current).toBe(97)
    expect(screen.getByTestId('expanded-snap').style.top).toBe('197px')
  })

  it('still slides the road ahead up by the controls’ height when they fade, after switching from the Pixel Road to the map', async () => {
    vi.useFakeTimers()
    render(<Switching from="road" />)
    pick('Map')
    tellAll()
    await act(async () => vi.advanceTimersByTime(3_100))
    expect(screen.getByTestId('road-ahead-slot').style.transform).toBe('translateY(-90px)')
  })
})

describe('the map in the whole window', () => {
  it('still shows nothing without a journey to show', () => {
    rideStore.setState({ journeyCourse: null, plan: null })
    render(<ExpandedRide view="3d" views={['3d', 'map', 'road']} onView={vi.fn()} onClose={vi.fn()} />)
    expect(screen.queryByTestId('ride-expanded')).toBeNull()
  })

  it('marks nothing for ride moments, so none are taken of it rather than of the ride screen under it', async () => {
    render(<ExpandedRide view="3d" views={['3d', 'map', 'road']} onView={vi.fn()} onClose={vi.fn()} />)
    await screen.findByTestId('tiles')
    expect(screen.getByTestId('ride-expanded').querySelector('[data-snap]')).toBeNull()
    expect(document.getElementById('root')!.contains(screen.getByTestId('ride-expanded'))).toBe(true)
  })
})
