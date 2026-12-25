// The Hoggeymon on the training screen, moving as it trains (Ray, 25 December 2026): its fight drawing played on its
// own clock, quicker and bobbing while a rep is on course to bank, drooping (the drawing's tired look) while it isn't,
// and a hop each time a rep is held. Still under Reduce Motion. A Hoggeymon with no fight drawing shows its picture.
import { useEffect, useRef } from 'react'
import { frameOf, PET_DRAWINGS } from '../arena/pets'
import { Ink } from '../arena/pets/ink'
import { useReducedMotion } from '../../../ui/use-reduced-motion'
import { PetIcon } from './PetIcon'

/** The canvas's pixels across, and how many make one of the art's (the large picture's 128 across). */
const PX = 256
const PIXEL = PX / 128
/** Frames a second: the arena's pixel art doesn't need more, and the ride runs beside it. */
const FPS = 15
/** How long a hop lasts, s. */
const HOP_S = 0.6

export type TrainingMood = 'waiting' | 'banking' | 'short'

export function TrainingPet({ id, mood, held, size = '8em' }: { id: string; mood: TrainingMood; held: number; size?: string }) {
  const canvas = useRef<HTMLCanvasElement | null>(null)
  const reduced = useReducedMotion()
  const now = useRef({ mood, held, hopAt: -Infinity })
  const drawing = PET_DRAWINGS[id]
  // under Reduce Motion it's drawn once, and again only when its mood changes
  const stillMood = reduced ? mood : null

  useEffect(() => {
    const s = now.current
    if (held > s.held) s.hopAt = performance.now() / 1000
    s.held = held
    s.mood = mood
  }, [mood, held])

  useEffect(() => {
    const c = canvas.current
    const g = c?.getContext('2d')
    if (!c || !g || !drawing) return
    const [x0, y0, x1, y1] = frameOf(drawing)
    // room over its head for a hop
    const k = PX / (Math.max(x1 - x0, (y1 - y0) * 1.15) + 2)
    let clock = 0
    let last = performance.now() / 1000
    let raf = 0
    let drawnAt = 0
    const paint = (sec: number) => {
      const s = now.current
      const dt = Math.min(0.2, sec - last)
      last = sec
      // its own time runs quicker while it works for the charge
      clock += dt * (s.mood === 'banking' ? 1.8 : s.mood === 'short' ? 0.7 : 1)
      const t = reduced ? 0 : clock
      const bob = !reduced && s.mood === 'banking' ? Math.sin(clock * 9) * 2.5 : 0
      const since = sec - s.hopAt
      const hop = !reduced && since < HOP_S ? Math.sin((since / HOP_S) * Math.PI) * 14 : 0
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.clearRect(0, 0, PX, PX)
      g.translate(PX / 2 - ((x0 + x1) / 2) * k, PX - 4 - y1 * k - (hop + bob) * PIXEL)
      g.scale(k, k)
      const ink = new Ink()
      drawing.draw(ink, { t, hurt: false, tired: s.mood === 'short' })
      ink.draw(g, PIXEL)
    }
    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop)
      if (document.hidden || ms - drawnAt < 1000 / FPS) return
      drawnAt = ms
      paint(ms / 1000)
    }
    paint(performance.now() / 1000)
    if (!reduced) raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [drawing, reduced, stillMood])

  if (!drawing) return <PetIcon id={id} size={size} className="relative" />
  return <canvas ref={canvas} width={PX} height={PX} aria-hidden="true" className="relative" style={{ width: size, height: size }} />
}
