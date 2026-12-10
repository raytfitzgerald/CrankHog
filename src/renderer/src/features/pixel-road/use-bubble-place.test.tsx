import { act, cleanup, render, screen } from '@testing-library/react'
import { useEffect } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BUBBLE_GIVE, BUBBLE_TIP, LANE, pixelFillLayout, pixelLayout, ROAD_BASE, type PixelLayout } from '@core/pixel-road'
import { ROAD_HEIGHT_MAX } from '@core/pixel-road/road'
import { PRIORITY } from '@core/persona'
import { BUBBLE_MS } from '../../coach/ride-along/use-bubble'
import { coachTalkStore, markLine } from '../../coach/talk'
import { PixelBubble } from './PixelBubble'
import { BubbleFloor, FRONT_Z, useBubblePlace, type Head } from './use-bubble-place'

beforeEach(() => {
  vi.useFakeTimers()
  coachTalkStore.setState({ line: null, speaking: false, words: 0, muted: false })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

/** Gives the bubble the size the browser would: jsdom lays nothing out. */
function sized(el: HTMLElement, w: number, h: number) {
  vi.spyOn(el, 'offsetWidth', 'get').mockReturnValue(w)
  vi.spyOn(el, 'offsetHeight', 'get').mockReturnValue(h)
}

const layout = pixelLayout(600, 1)
const PARKED = 'translate(-9999px, 0)'

/** The Pixel Road's bubble and its placing, with the frame loop played by the test. */
function Scene({ onFrames, at = layout }: { onFrames: (onCoachHead: (h: Head) => void) => void; at?: PixelLayout }) {
  const { bubbleRef, onCoachHead } = useBubblePlace(at)
  useEffect(() => onFrames(onCoachHead), [onFrames, onCoachHead])
  return <PixelBubble ref={bubbleRef} personaId="drill-sergeant" coachOn muted={false} />
}

const say = (text: string) => act(() => markLine(text, 'drill-sergeant', PRIORITY.banter))

describe('the speech bubble’s place', () => {
  it('puts a new line’s bubble over the coach at once, from the last frame, with no frame in between (Reduce Motion draws one a second)', () => {
    let frame: (h: Head) => void = () => undefined
    render(<Scene onFrames={(f) => (frame = f)} />)
    // the last frame drawn left the coach's head here
    act(() => frame({ x: 200, y: 150 }))

    say('Hold it.')
    const bubble = screen.getByTestId('pixel-bubble')
    expect(bubble.style.transform).toBe('translate(178px, 140px)')
    expect(bubble.dataset.placed).toBe('true')

    // and the next line, after the first has gone, too
    act(() => vi.advanceTimersByTime(BUBBLE_MS + 1000))
    expect(screen.queryByTestId('pixel-bubble')).toBeNull()
    say('Again.')
    expect(screen.getByTestId('pixel-bubble').style.transform).toBe('translate(178px, 140px)')

    // the next frame moves it along with the coach
    act(() => frame({ x: 300, y: 160 }))
    expect(screen.getByTestId('pixel-bubble').style.transform).toBe('translate(278px, 150px)')
  })

  it('keeps it under the metric boxes, and parked off the panel until a frame has said where the coach is', () => {
    let frame: (h: Head) => void = () => undefined
    render(<Scene onFrames={(f) => (frame = f)} />)
    say('Hold it.')
    const bubble = screen.getByTestId('pixel-bubble')
    expect(bubble.style.transform).toBe(PARKED)
    expect(bubble.dataset.placed).toBeUndefined()
    act(() => frame({ x: 2, y: 20 }))
    const top = layout.hud.h * layout.cssPerArt + 6
    expect(bubble.style.transform).toBe(`translate(8px, ${Math.round(top)}px)`)
  })

  it('keeps it under the full window’s controls and cue banner while there’s room over the coach, however far they reach', () => {
    // a 1100 × 700 window over its bar: the art's sky goes 56 px over the top
    const fill = pixelFillLayout(1100, 484, 2)
    expect(fill.offsetY).toBe(-56)
    const floor = { current: 97 }
    let frame: (h: Head) => void = () => undefined
    render(
      <BubbleFloor.Provider value={floor}>
        <Scene at={fill} onFrames={(f) => (frame = f)} />
      </BubbleFloor.Provider>,
    )
    say('Hit it, recruit. Thirty seconds, then you can cry about it.')
    const bubble = screen.getByTestId('pixel-bubble')
    sized(bubble, 200, 51)
    // the coach on the highest road drawn: the bubble right over their head, well under the controls
    const high = { x: 400, y: (ROAD_BASE - ROAD_HEIGHT_MAX + LANE.coach - BUBBLE_TIP) * fill.cssPerArt }
    const over = high.y - 51 - 10
    act(() => frame(high))
    expect(bubble.style.transform).toBe(`translate(378px, ${Math.round(over)}px)`)
    // a cue banner comes under the controls: the next frame puts it under that, into the sky over their head
    floor.current = 159
    act(() => frame(high))
    expect(bubble.style.transform).toBe(`translate(378px, ${Math.round(159 - fill.offsetY + 6)}px)`)
    expect(bubble.style.zIndex).toBe('')
    // the coach low on the road, well under both: right over their head
    act(() => frame({ x: 400, y: 500 }))
    expect(bubble.style.transform).toBe(`translate(378px, ${500 - 51 - 10}px)`)
  })

  it('never pushes it down onto the coach: past the sky over their head it stays, in front of the banner instead', () => {
    const fill = pixelFillLayout(1100, 484, 2)
    // a two-line banner under the interval, reaching 183 px down
    const floor = { current: 183 }
    let frame: (h: Head) => void = () => undefined
    render(
      <BubbleFloor.Provider value={floor}>
        <Scene at={fill} onFrames={(f) => (frame = f)} />
      </BubbleFloor.Provider>,
    )
    say('Hit it, recruit. Thirty seconds, then you can cry about it.')
    const bubble = screen.getByTestId('pixel-bubble')
    sized(bubble, 200, 51)
    const high = { x: 400, y: (ROAD_BASE - ROAD_HEIGHT_MAX + LANE.coach - BUBBLE_TIP) * fill.cssPerArt }
    act(() => frame(high))
    const lowest = high.y - 51 - 10 + BUBBLE_GIVE * fill.cssPerArt
    expect(bubble.style.transform).toBe(`translate(378px, ${Math.round(lowest)}px)`)
    expect(bubble.style.zIndex).toBe(String(FRONT_Z))
    // the tail ends above the tallest coach's head (42 art px over the wheels, and a pixel's bob standing)
    const coachTop = (ROAD_BASE - ROAD_HEIGHT_MAX + LANE.coach - 43) * fill.cssPerArt
    expect(lowest + 51 + 10).toBeLessThan(coachTop)
    // reaching further, as far as it did under the road ahead: still no further down
    floor.current = 255
    act(() => frame(high))
    expect(bubble.style.transform).toBe(`translate(378px, ${Math.round(lowest)}px)`)
    // the banner goes: back under it, and behind the window's controls again
    floor.current = 97
    act(() => frame(high))
    expect(bubble.style.zIndex).toBe('')
  })
})
