import { act, cleanup, render, screen } from '@testing-library/react'
import { useEffect } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { pixelFillLayout, pixelLayout, type PixelLayout } from '@core/pixel-road'
import { PRIORITY } from '@core/persona'
import { BUBBLE_MS } from '../../coach/ride-along/use-bubble'
import { coachTalkStore, markLine } from '../../coach/talk'
import { PixelBubble } from './PixelBubble'
import { BubbleFloor, useBubblePlace, type Head } from './use-bubble-place'

beforeEach(() => {
  vi.useFakeTimers()
  coachTalkStore.setState({ line: null, speaking: false, words: 0, muted: false })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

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

  it('keeps it under the full window’s controls and cue banner, however far they reach as they come and go', () => {
    // a window whose art's sky goes 20 px over the top
    const fill = pixelFillLayout(1280, 643, 1)
    expect(fill.offsetY).toBeLessThan(0)
    const floor = { current: 60 }
    let frame: (h: Head) => void = () => undefined
    render(
      <BubbleFloor.Provider value={floor}>
        <Scene at={fill} onFrames={(f) => (frame = f)} />
      </BubbleFloor.Provider>,
    )
    say('Hold it.')
    const bubble = screen.getByTestId('pixel-bubble')
    // the coach high on a hill: the bubble would go up under the controls, so it stops under them, in the art's own px
    act(() => frame({ x: 400, y: 40 }))
    expect(bubble.style.transform).toBe(`translate(378px, ${Math.round(60 - fill.offsetY + 6)}px)`)
    // a cue banner comes under the controls: the next frame puts it under that
    floor.current = 114
    act(() => frame({ x: 400, y: 40 }))
    expect(bubble.style.transform).toBe(`translate(378px, ${Math.round(114 - fill.offsetY + 6)}px)`)
    // the coach low on the road, well under both: right over their head
    act(() => frame({ x: 400, y: 500 }))
    expect(bubble.style.transform).toMatch(/^translate\(378px, 4\d\dpx\)$/)
  })
})
