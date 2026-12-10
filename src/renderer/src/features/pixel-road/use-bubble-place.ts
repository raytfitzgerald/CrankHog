import { createContext, useCallback, useContext, useRef } from 'react'
import type { PixelLayout } from '@core/pixel-road'

/** Where the coach's head is on screen, CSS px from the panel's top-left. */
export interface Head {
  x: number
  y: number
}

/**
 * In the full-window view: how far down the window its controls and cue banner reach right now, CSS px from its top
 * (features/ride/ExpandedRide). The bubble stays under them. A ref, kept up to date as they come and go, so nothing is
 * laid out again for it: the frame loop places the bubble every frame anyway.
 */
export const BubbleFloor = createContext<{ current: number } | null>(null)

/**
 * Keeps the coach's speech bubble over their head, under the metric boxes (or the full window's controls) and inside
 * the panel. The frame loop says
 * where the head is (`onCoachHead`), and the bubble follows; a new line's bubble goes straight to where the last frame
 * left the head as it appears (`bubbleRef`), rather than waiting off the panel for the next frame, a second away under
 * Reduce Motion. A placed bubble is marked `data-placed`, which ride moments wait for.
 */
export function useBubblePlace(layout: PixelLayout | null): { bubbleRef: (el: HTMLDivElement | null) => void; onCoachHead: (head: Head) => void } {
  const bubble = useRef<HTMLDivElement | null>(null)
  const head = useRef<Head | null>(null)
  const floor = useContext(BubbleFloor)
  const place = useCallback(() => {
    const b = bubble.current
    const h = head.current
    if (!b || !h || !layout) return
    const left = Math.min(Math.max(8, h.x - 22), layout.cssW - b.offsetWidth - 8)
    // the floor is the window's, the bubble the art's: the art's top is offsetY down it
    const under = Math.max(layout.hud.h * layout.cssPerArt, floor ? floor.current - layout.offsetY : 0)
    const top = Math.max(under + 6, h.y - b.offsetHeight - 10)
    b.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`
    b.dataset.placed = 'true'
  }, [layout, floor])
  const onCoachHead = useCallback(
    (h: Head) => {
      head.current = h
      place()
    },
    [place],
  )
  const bubbleRef = useCallback(
    (el: HTMLDivElement | null) => {
      bubble.current = el
      if (el) place()
    },
    [place],
  )
  return { bubbleRef, onCoachHead }
}
