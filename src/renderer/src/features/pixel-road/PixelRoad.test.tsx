import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useEffect } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { pixelFillLayout, pixelLayout } from '@core/pixel-road'
import { settingsStore } from '../../stores/settings'
import { PixelRoad, PixelRoadFill } from './PixelRoad'
import type { Place } from './use-pixel-loop'

// The Pixel Road's panel and its full-window scene, laid out. The frame loop, which draws, is tested on its own; here
// it only says where the road is, as it does once a frame is drawn.
const PLACE: Place = { biome: 'Canyon', weather: 'clear', sky: '#1b2346' }
vi.mock('./use-pixel-loop', () => ({
  usePixelLoop: (_c: unknown, _l: unknown, o: { onPlace: (p: Place) => void }) => useEffect(() => o.onPlace(PLACE), [o]),
  clearSmoke: vi.fn(),
  smokeHogAt: vi.fn(() => false),
}))
vi.mock('./PixelHud', () => ({ PixelHud: () => <div data-testid="pixel-hud" /> }))
vi.mock('../../coach/ride-along/GapReadout', () => ({ GapReadout: ({ name }: { name: string }) => <span>{name} 12 m ahead</span> }))
vi.mock('../../db/use-athlete', () => ({ useFtp: () => ({ ftpW: 250, known: true, loading: false }) }))

const SETTINGS = settingsStore.getState()
let box = { w: 1200, h: 700 }
let observed: (() => void)[] = []

beforeEach(() => {
  settingsStore.setState({ ...SETTINGS, coach: { ...SETTINGS.coach, rideAlong: 'open' } })
  observed = []
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private readonly told: ResizeObserverCallback) {}
      observe(el: Element) {
        const tell = () => this.told([{ target: el } as ResizeObserverEntry], this as unknown as ResizeObserver)
        observed.push(tell)
        tell()
      }
      disconnect() {}
      unobserve() {}
    },
  )
  vi.stubGlobal('devicePixelRatio', 2)
  box = { w: 1200, h: 700 }
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => box.w)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(() => box.h)
})
afterEach(() => {
  cleanup()
  settingsStore.setState(SETTINGS, true)
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const px = (n: number) => `${n}px`

describe('the Pixel Road panel', () => {
  it('has a button to open it to the whole window when the ride screen gives it one', () => {
    const onExpand = vi.fn()
    render(<PixelRoad onExpand={onExpand} />)
    fireEvent.click(screen.getByTestId('ride-expand'))
    expect(onExpand).toHaveBeenCalledOnce()
    expect(screen.getByTestId('ride-expand').getAttribute('title')).toBe('Expand to the whole window (F)')
    cleanup()
    render(<PixelRoad />)
    expect(screen.queryByTestId('ride-expand')).toBeNull()
  })

  it('still lays the art out as tall as the panel’s width calls for, its metric boxes in the sky', () => {
    render(<PixelRoad />)
    const l = pixelLayout(1200, 2)
    const art = screen.getByTestId('pixel-road').parentElement!
    expect(art.style.top).toBe('0px')
    expect(art.style.height).toBe(px(l.cssH))
    expect(art.parentElement!.style.height).toBe(px(l.cssH))
    expect(screen.getByTestId('pixel-hud')).toBeTruthy()
    expect(screen.queryByTestId('pixel-fill-place')).toBeNull()
  })
})

describe('the Pixel Road filling the whole window', () => {
  it('fills the box at a whole number of device pixels, standing on its bottom edge, with no metric boxes of its own', () => {
    render(<PixelRoadFill />)
    const l = pixelFillLayout(1200, 700, 2)
    const canvas = screen.getByTestId('pixel-road')
    expect(canvas.getAttribute('width')).toBe(String(l.artW))
    expect(canvas.style.width).toBe(px(l.canvasCssW))
    expect(canvas.style.left).toBe(px(l.offsetX))
    // the art's own box: on the bottom edge to the pixel, the sky's top over the top
    const art = canvas.parentElement!
    expect(art.style.bottom).toBe('0px')
    expect(art.style.top).toBe('')
    expect(art.style.height).toBe(px(l.cssH))
    expect(screen.getByTestId('pixel-road-fill').contains(art)).toBe(true)
    expect(screen.queryByTestId('pixel-hud')).toBeNull()
  })

  it('says the gap to the coach and where the road is, in the picture’s bottom corners', () => {
    render(<PixelRoadFill />)
    expect(screen.getByTestId('pixel-fill-gap').textContent).toContain('12 m ahead')
    expect(screen.getByTestId('pixel-fill-place').textContent).toBe('Canyon · Clear')
  })

  it('carries the sky on above art too narrow to fill the window, in the colour the frame loop read off its top row', () => {
    box = { w: 390, h: 500 }
    vi.stubGlobal('devicePixelRatio', 3)
    render(<PixelRoadFill />)
    expect(pixelFillLayout(390, 500, 3).offsetY).toBeGreaterThan(0)
    // straight away, from the first frame: no reading the canvas back
    expect(screen.getByTestId('pixel-road-fill').style.background).toBe('#1b2346')
  })

  it('lays out again when the window moves to a screen of another pixel density, which resizes nothing', () => {
    let changed: (() => void) | null = null
    vi.stubGlobal('matchMedia', (q: string) => ({
      media: q,
      addEventListener: (_: string, fn: () => void) => (changed = fn),
      removeEventListener: () => undefined,
    }))
    render(<PixelRoadFill />)
    expect(screen.getByTestId('pixel-road').getAttribute('width')).toBe(String(pixelFillLayout(1200, 700, 2).artW))
    vi.stubGlobal('devicePixelRatio', 1)
    act(() => changed!())
    expect(screen.getByTestId('pixel-road').getAttribute('width')).toBe(String(pixelFillLayout(1200, 700, 1).artW))
    expect(pixelFillLayout(1200, 700, 1).artW).not.toBe(pixelFillLayout(1200, 700, 2).artW)
  })
})
