import { useEffect, useState, type RefObject } from 'react'

/** How often the sky's colour is looked at: it changes slowly (dusk, the weather). */
export const SKY_LOOK_MS = 1_000

/**
 * The full-window Pixel Road in a box too tall for its art (a phone held upright) leaves room above the art: it is
 * sky, the colour of the art's top-left pixel, looked at every second while `on`. Undefined when off, or before
 * anything is drawn.
 */
export function useSkyAbove(canvas: RefObject<HTMLCanvasElement | null>, on: boolean): string | undefined {
  const [sky, setSky] = useState<string | undefined>(undefined)
  useEffect(() => {
    if (!on) return
    const id = setInterval(() => {
      const art = canvas.current
      const ctx = art && art.width > 0 && art.height > 0 ? art.getContext('2d') : null
      if (!ctx) return
      const [r = 0, g = 0, b = 0, a = 0] = ctx.getImageData(0, 0, 1, 1).data
      if (a > 0) setSky(`rgb(${r} ${g} ${b})`)
    }, SKY_LOOK_MS)
    return () => clearInterval(id)
  }, [canvas, on])
  return on ? sky : undefined
}
