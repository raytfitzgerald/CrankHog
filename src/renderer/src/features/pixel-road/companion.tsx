// Something that rides along on the road beside the rider for a while (the training track's Hoggeymon, December 2026):
// drawn over the picture where the frame loop says the rider is, a step behind them, never in the art, so a normal ride's
// Pixel Road is exactly as it was. Whoever sets it clears it.
import { useCallback, useLayoutEffect, useRef, type ReactNode } from 'react'
import { createStore, useStore } from 'zustand'

export interface RoadCompanion {
  /** What's drawn: square, its feet on its bottom edge. */
  node: ReactNode
  /** Flies: it goes up beside the rider's shoulder instead of along the road. */
  flies: boolean
}

const store = createStore<{ companion: RoadCompanion | null }>(() => ({ companion: null }))
export const setRoadCompanion = (companion: RoadCompanion | null): void => store.setState({ companion })

/** The rider's box on screen, CSS px from the art's top left; null while nothing should be over the road (a ride moment). */
export interface RiderBox {
  left: number
  top: number
  w: number
  h: number
}

/** How big it stands next to the rider: a little over their height, so a whale doesn't fill the road nor a mouse vanish. */
const SIZE = 1.15
/** How far behind the rider, in its own sizes. */
const BEHIND = 0.95
/** A flyer goes up this share of the rider's height. */
const FLY_UP = 0.55

export function useRoadCompanion(): { companion: ReactNode; onRiderBox: (b: RiderBox | null) => void } {
  const c = useStore(store, (s) => s.companion)
  const el = useRef<HTMLDivElement | null>(null)
  const flies = useRef(false)
  useLayoutEffect(() => {
    flies.current = c?.flies ?? false
  })
  const onRiderBox = useCallback((b: RiderBox | null) => {
    const d = el.current
    if (!d) return
    if (!b) {
      if (d.style.display !== 'none') d.style.display = 'none'
      return
    }
    const size = b.h * SIZE
    const left = b.left - size * BEHIND
    const top = b.top + b.h - size - (flies.current ? b.h * FLY_UP : 0)
    d.style.display = ''
    d.style.width = d.style.height = `${Math.round(size)}px`
    d.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`
  }, [])
  const companion = c ? (
    <div ref={el} className="pointer-events-none absolute left-0 top-0" style={{ display: 'none' }} data-testid="road-companion" aria-hidden>
      {c.node}
    </div>
  ) : null
  return { companion, onRiderBox }
}
