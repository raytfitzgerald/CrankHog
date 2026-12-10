import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { pixelFillLayout, pixelLayout } from '@core/pixel-road'
import { settingsStore } from '../../stores/settings'
import { PixelRoad, PixelRoadFill } from './PixelRoad'
import { SKY_LOOK_MS } from './use-sky-above'

// The Pixel Road's panel and its full-window scene, laid out; the frame loop, which draws, is tested on its own.
vi.mock('./use-pixel-loop', () => ({ usePixelLoop: vi.fn(), clearSmoke: vi.fn(), smokeHogAt: vi.fn(() => false) }))
vi.mock('./PixelHud', () => ({ PixelHud: () => <div data-testid="pixel-hud" /> }))
vi.mock('../../coach/ride-along/GapReadout', () => ({ GapReadout: () => null }))
vi.mock('../../db/use-athlete', () => ({ useFtp: () => ({ ftpW: 250, known: true, loading: false }) }))

const SETTINGS = settingsStore.getState()
let box = { w: 1200, h: 700 }

beforeEach(() => {
  settingsStore.setState({ ...SETTINGS, coach: { ...SETTINGS.coach, rideAlong: 'open' } })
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
  vi.useRealTimers()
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
    const canvas = screen.getByTestId('pixel-road')
    expect(canvas.parentElement!.style.top).toBe('0px')
    expect(canvas.parentElement!.style.height).toBe(px(l.cssH))
    expect(canvas.parentElement!.parentElement!.style.height).toBe(px(l.cssH))
    expect(screen.getByTestId('pixel-hud')).toBeTruthy()
  })
})

describe('the Pixel Road filling the whole window', () => {
  it('fills the box at a whole number of device pixels, standing on its bottom edge, with no metric boxes of its own', () => {
    render(<PixelRoadFill topCss={60} />)
    const l = pixelFillLayout(1200, 700, 2, 60)
    const canvas = screen.getByTestId('pixel-road')
    expect(canvas.getAttribute('width')).toBe(String(l.artW))
    expect(canvas.style.width).toBe(px(l.canvasCssW))
    expect(canvas.style.left).toBe(px(l.offsetX))
    // the art's own box: the sky's top over the top edge, the road on the bottom one
    const art = canvas.parentElement!
    expect(art.style.top).toBe(px(l.offsetY))
    expect(art.style.height).toBe(px(l.cssH))
    expect(l.offsetY + l.cssH).toBeCloseTo(700)
    expect(screen.getByTestId('pixel-road-fill').contains(art)).toBe(true)
    expect(screen.queryByTestId('pixel-hud')).toBeNull()
  })

  it('fills the room above art too narrow to be bigger with the sky’s own colour', () => {
    vi.useFakeTimers()
    box = { w: 390, h: 500 }
    vi.stubGlobal('devicePixelRatio', 3)
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      getImageData: () => ({ data: new Uint8ClampedArray([12, 34, 56, 255]) }),
    } as unknown as CanvasRenderingContext2D)
    render(<PixelRoadFill topCss={60} />)
    expect(pixelFillLayout(390, 500, 3, 60).offsetY).toBeGreaterThan(0)
    const fill = screen.getByTestId('pixel-road-fill')
    expect(fill.style.background).toBe('')
    act(() => vi.advanceTimersByTime(SKY_LOOK_MS))
    expect(fill.style.background).toBe('rgb(12 34 56)')
  })

  it('leaves the window’s own background when the art fills it', () => {
    vi.useFakeTimers()
    const look = vi.fn(() => ({ data: new Uint8ClampedArray([12, 34, 56, 255]) }))
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ getImageData: look } as unknown as CanvasRenderingContext2D)
    render(<PixelRoadFill topCss={60} />)
    act(() => vi.advanceTimersByTime(SKY_LOOK_MS * 3))
    expect(look).not.toHaveBeenCalled()
    expect(screen.getByTestId('pixel-road-fill').style.background).toBe('')
  })
})
