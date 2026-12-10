// The race poster's landscape with the crew out on it: everyone who's in as a
// little racer in their own kit (core/crew-race/racers.ts), spread evenly round
// the day, the fastest line furthest on, all going round at one easy pace, so
// someone's always swimming, riding and running. On the crew page's one frame
// loop, nothing drawn off screen or with the window hidden; under Reduce
// Motion they stand where they start. Pointing at a racer (or tapping one on a
// phone) hangs their name over them, kept inside the poster at its ends.
import { useEffect, useRef, useState } from 'react'
import { Art } from '@core/avatar/art'
import { drawRacer, pasteRacer, RACER_FOOT, RACER_FRAMES, rollingShares, type RacerLeg, type RacerSpot } from '@core/crew-race/racers'
import { SKYLINE_H, SKYLINE_W } from '@core/crew-race/scenes'
import type { Look } from '@core/wardrobe'
import { useReducedMotion } from '../../../ui/use-reduced-motion'
import { onFrame, paintArt } from './figure-loop'

export interface CourseRacer {
  id: string
  /** The name over them when pointed at ("You" for the rider). */
  name: string
  look: Look
  /** Their predicted bike split, s, if the crew can see it: the faster, the further on they start. */
  lineS: number | null
}

/** How long a tapped racer's name stays up (a phone has no hover to leave), ms. */
const TAG_MS = 2000
/** How near a pointer must be to a racer to name them, CSS px (a fingertip's worth). */
const REACH_PX = 22
/** The least room between a name and the poster's edge, CSS px. */
const EDGE_PX = 2

export function CourseRacers({ art, place, racers, night = 0 }: { art: Art; place: ((share: number) => RacerSpot) | null; racers: readonly CourseRacer[]; night?: number }) {
  const canvas = useRef<HTMLCanvasElement | null>(null)
  const tag = useRef<HTMLDivElement | null>(null)
  const reduced = useReducedMotion()
  // one start for the poster's life, so a resize or a poll carries on round the day rather than starting over
  const [start] = useState(() => performance.now())
  const shown = useRef<{ id: string; name: string; spot: RacerSpot }[]>([])
  /** Where a mouse rests over the course, as shares of its box: whoever's nearest it now is named, as they come and go. */
  const pointer = useRef<{ u: number; v: number } | null>(null)
  const tapped = useRef<string | null>(null)
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const live = !!place && racers.length > 0

  /** The racer nearest a point (shares of the course's box), if one is within reach. */
  const nearest = (u: number, v: number): string | null => {
    const box = canvas.current?.getBoundingClientRect()
    if (!box || box.width <= 0) return null
    const scale = box.width / SKYLINE_W
    let best: string | null = null
    let bestD = REACH_PX
    for (const { id, spot } of shown.current) {
      // the racer's middle, about half their height over their foot
      const d = Math.hypot((u * SKYLINE_W - spot.x) * scale, (v * SKYLINE_H - (spot.y - 6)) * scale)
      if (d < bestD) {
        bestD = d
        best = id
      }
    }
    return best
  }

  /** Hangs the name of whoever's under the pointer (or was tapped) over them, inside the poster; hides it otherwise. */
  const placeTag = () => {
    const el = tag.current
    if (!el) return
    const id = (pointer.current ? nearest(pointer.current.u, pointer.current.v) : null) ?? tapped.current
    const at = id ? shown.current.find((r) => r.id === id) : undefined
    if (!at) {
      el.hidden = true
      return
    }
    el.hidden = false
    el.textContent = at.name
    // centred over them, but never past either end of the poster (racers pass within a few pixels of both)
    const width = el.parentElement?.clientWidth ?? 0
    const middle = (at.spot.x / SKYLINE_W) * width
    el.style.left = `${Math.max(EDGE_PX, Math.min(middle - el.offsetWidth / 2, width - el.offsetWidth - EDGE_PX))}px`
    el.style.top = `${((at.spot.y - RACER_FOOT.y + 1) / SKYLINE_H) * 100}%`
  }

  useEffect(() => {
    const el = canvas.current
    if (!el) return
    if (!place || racers.length === 0) {
      shown.current = []
      paintArt(el, art)
      placeTag()
      return
    }
    let visible = true
    const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(([e]) => (visible = !!e?.isIntersecting)) : null
    io?.observe(el)
    const frame = new Art(art.w, art.h)
    const lines = racers.map((r) => r.lineS)
    // each racer's frames, drawn as they're first needed (a new crew, new kit or nightfall starts afresh)
    const sprites = new Map<string, Art>()
    const sprite = (r: CourseRacer, leg: RacerLeg, f: number) => {
      const key = `${r.id}|${leg}|${f % RACER_FRAMES}`
      let s = sprites.get(key)
      if (!s) {
        s = drawRacer(r.look, leg, f, night)
        sprites.set(key, s)
      }
      return s
    }
    let drawn = false
    // one step of everyone's stroke, pedal or stride per frame drawn, so no frame is skipped
    let tick = 0
    const draw = (now: number) => {
      if (!visible || (reduced && drawn)) return
      drawn = true
      tick++
      // under Reduce Motion they stand where they start, mid-stride
      const shares = rollingShares(lines, reduced ? 0 : now - start)
      const list = racers.map((r, i) => ({ r, i, spot: place(shares[i]!) })).sort((a, b) => a.spot.x - b.spot.x)
      frame.px.set(art.px)
      // the furthest on in front; each a frame apart from the next, so nobody strokes or pedals in step
      for (const { r, i, spot } of list) pasteRacer(frame, sprite(r, spot.leg, reduced ? i : tick + i), spot)
      paintArt(el, frame)
      shown.current = list.map(({ r, spot }) => ({ id: r.id, name: r.name, spot }))
      placeTag()
    }
    draw(performance.now())
    const off = onFrame(draw)
    return () => {
      off()
      io?.disconnect()
    }
  }, [art, place, racers, reduced, start, night]) // eslint-disable-line react-hooks/exhaustive-deps

  // a tapped name's timer goes with the poster
  useEffect(
    () => () => {
      if (tapTimer.current) clearTimeout(tapTimer.current)
    },
    [],
  )

  const share = (e: React.PointerEvent | React.MouseEvent) => {
    const box = canvas.current?.getBoundingClientRect()
    return box && box.width > 0 && box.height > 0 ? { u: (e.clientX - box.left) / box.width, v: (e.clientY - box.top) / box.height } : null
  }

  return (
    <div
      // over the poster's empty foot (its words end above, the padding keeps them clear), so a pointer reaches the racers
      className={live ? 'absolute inset-x-0 bottom-0 z-10 w-full' : 'pointer-events-none absolute inset-x-0 bottom-0 w-full'}
      style={{ aspectRatio: `${SKYLINE_W} / ${SKYLINE_H}` }}
      onPointerMove={(e) => {
        if (e.pointerType === 'touch') return
        pointer.current = share(e)
        placeTag()
      }}
      onPointerLeave={() => {
        pointer.current = null
        placeTag()
      }}
      onClick={(e) => {
        const at = share(e)
        const id = at ? nearest(at.u, at.v) : null
        if (tapTimer.current) clearTimeout(tapTimer.current)
        tapped.current = id
        if (id)
          tapTimer.current = setTimeout(() => {
            tapped.current = null
            placeTag()
          }, TAG_MS)
        placeTag()
      }}
      aria-hidden
      data-testid="race-course"
    >
      <canvas ref={canvas} width={SKYLINE_W} height={SKYLINE_H} className="absolute inset-0 size-full" style={{ imageRendering: 'pixelated' }} />
      <div
        ref={tag}
        hidden
        className="pointer-events-none absolute max-w-[40%] -translate-y-full truncate rounded-md border border-board/30 bg-night px-1.5 py-0.5 text-[11px] font-semibold leading-tight text-board"
        data-testid="race-course-name"
      />
    </div>
  )
}
