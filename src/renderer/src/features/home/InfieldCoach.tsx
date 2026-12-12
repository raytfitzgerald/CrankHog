// The coach standing on the Home velodrome's infield, and their speech
// bubble over the track. The figure roams the infield, breathing, fidgeting
// and watching Sir Loin go round, and shouts each line with a hand signal;
// the bubble writes the line out as it's said, its tail on the coach.
// Under Reduce Motion they stand still with the whole line up.
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import { BobbleSpring, COACH_SCENE } from '@core/avatar/coach-talk'
import { currentPace, frameDue } from '../journeys/frame-pace'
import { useReducedMotion } from '../../ui/use-reduced-motion'
import { CX1, CX2, coachFeetAt, VIEW } from './track'
import { HEADROOM, paintCoach, standsPx, type CoachBody, type CoachTalk } from './infield-coach'

/** SVG units per art px: the coach stands a little shorter than the infield is deep. */
const SCALE = 1.8
const MID = (CX1 + CX2) / 2

/** The coach on the infield: a canvas over the velodrome's SVG, placed in its viewBox's terms. */
export function InfieldCoach({ talk, body, hogX, onClick }: { talk: CoachTalk; body: CoachBody; hogX: () => number | null; onClick?: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  const text = useSyncExternalStore(talk.subscribeText, talk.getText, talk.getText)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const spring = new BobbleSpring()
    const stands = standsPx(body) * SCALE
    const font = getComputedStyle(canvas).getPropertyValue('--font-display').trim() || 'system-ui, sans-serif'
    let feet = { x: MID, y: 0 }
    let raf = 0
    let last = -Infinity
    let painted = false
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw)
      if (!frameDue(currentPace(), now, last)) return
      last = now
      // under Reduce Motion they stand still: drawn once, and again when the line changes (the effect starts afresh)
      if (reduced && painted) return
      const hog = hogX()
      const dx = hog === null ? 0 : hog - feet.x
      const m = talk.clock.at(now, {
        still: reduced,
        lookAt: Math.abs(dx) < 70 ? 0 : dx < 0 ? -1 : 1,
        textLength: talk.text?.length ?? 0,
      })
      paintCoach(canvas, body, m, now, spring, { still: reduced, font })
      painted = true
      // they walk in whole art px, so the picture stays crisp
      const at = coachFeetAt(m, stands)
      feet = {
        x: Math.round(at.x / SCALE) * SCALE,
        y: Math.round(at.y / SCALE) * SCALE,
      }
      canvas.style.left = `${((feet.x - (COACH_SCENE.w * SCALE) / 2 - VIEW.x) / VIEW.w) * 100}%`
      canvas.style.top = `${((feet.y - (COACH_SCENE.feet + HEADROOM) * SCALE - VIEW.y) / VIEW.h) * 100}%`
      talk.frame({ shown: m.shown, across: (feet.x - MID) / VIEW.w })
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [talk, body, hogX, reduced, text])

  return (
    <canvas
      ref={ref}
      data-testid="velodrome-coach"
      aria-hidden
      onClick={onClick}
      className={onClick ? 'absolute cursor-pointer' : 'absolute'}
      style={{
        width: `${((COACH_SCENE.w * SCALE) / VIEW.w) * 100}%`,
        aspectRatio: `${COACH_SCENE.w} / ${COACH_SCENE.h + HEADROOM}`,
        left: `${((MID - (COACH_SCENE.w * SCALE) / 2 - VIEW.x) / VIEW.w) * 100}%`,
        top: '30%',
      }}
    />
  )
}

/** The coach's speech bubble over the track: the line written out as it's said, the tail pointing down at the coach. */
export function CoachBubble({ talk, name }: { talk: CoachTalk; name: string }) {
  const text = useSyncExternalStore(talk.subscribeText, talk.getText, talk.getText)
  const box = useRef<HTMLElement>(null)
  const said = useRef<HTMLSpanElement>(null)
  const unsaid = useRef<HTMLSpanElement>(null)
  const tail = useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()

  useLayoutEffect(() => {
    // a new line starts unsaid (it keeps its room, so the bubble doesn't grow word by word), or whole under Reduce Motion
    if (said.current) said.current.textContent = reduced ? (text ?? '') : ''
    if (unsaid.current) unsaid.current.textContent = reduced ? '' : (text ?? '')
  }, [text, reduced])

  useEffect(
    () =>
      talk.onFrame((f) => {
        const t = talk.text ?? ''
        const n = Math.min(t.length, f.shown)
        if (said.current && said.current.textContent?.length !== n) {
          said.current.textContent = t.slice(0, n)
          if (unsaid.current) unsaid.current.textContent = t.slice(n)
        }
        const el = box.current
        const parent = el?.parentElement
        if (el && parent && tail.current) {
          const half = el.getBoundingClientRect().width / 2 - 18
          const px = Math.max(-half, Math.min(half, f.across * parent.getBoundingClientRect().width))
          tail.current.style.left = `calc(50% + ${px.toFixed(1)}px)`
        }
      }),
    [talk],
  )

  if (!text) return null
  return (
    <figure ref={box} className="relative mb-2 w-max max-w-full" data-testid="hero-coach">
      <blockquote className="rounded-2xl border border-line-strong bg-panel-2 px-3.5 py-2 text-sm font-semibold leading-snug shadow-lg">
        <span className="sr-only">{text}</span>
        <span ref={said} aria-hidden />
        <span ref={unsaid} aria-hidden className="invisible" />
        <figcaption className="mt-1 text-xs font-normal text-ink-faint">{name}</figcaption>
      </blockquote>
      {/* the tail, pointing down at the coach */}
      <span
        ref={tail}
        className="absolute -bottom-[7px] left-1/2 size-3.5 -translate-x-1/2 rotate-45 border-b border-r border-line-strong bg-panel-2"
        aria-hidden
      />
    </figure>
  )
}
