// The crew's banner across the top of its page: everyone standing in their
// kit under a start arch, the crew's name on the beam and, with a race set,
// the race clock hanging from it. Day or night as it is where the rider is.
// Everyone's alive, as the avatar is on a profile. Pointing at a crew-mate
// makes them wave and puts their name over them; clicking (or tapping, on a
// phone with no hover) waves again (even under Reduce Motion: it was asked
// for, as on the avatar, where a mere hover doesn't move them).
import { useEffect, useMemo, useRef, useState } from 'react'
import { AvatarClock } from '@core/avatar/animate'
import { cardLook, type AvatarCard } from '@core/avatar/card'
import { nightAt } from '@core/avatar/figure'
import { daysOut } from '@core/crew-race/card'
import { BANNER_H, BANNER_HEAD_TOP, BANNER_W, BEAM_BOX, bannerSpots, drawCrewBanner } from '@core/crew-race/scenes'
import { dateKey } from '@core/workout/schedule'
import { useNow } from '../../../ui/useNow'
import { useReducedMotion } from '../../../ui/use-reduced-motion'
import { WARDROBE_ACCENT } from '../../../wardrobe/store'
import { onFrame, paintArt, seedOf } from './figure-loop'


const pct = (x: number, of: number) => `${(x / of) * 100}%`

/** How long a name stays up after a tap (a phone has no hover to leave), as long as the wave. */
const TAG_MS = 2000

/** Whether an element's focus came from the keyboard (a browser that can't say counts as yes, so the name still shows). */
function byKeyboard(el: Element): boolean {
  try {
    return el.matches(':focus-visible')
  } catch {
    return true
  }
}

export function CrewBanner({
  name,
  riders,
  avatars,
  race,
  me,
}: {
  name: string
  riders: readonly { userId: string; name: string }[]
  avatars: ReadonlyMap<string, AvatarCard | null>
  race: { name: string; raceOn: string; startsAt: number } | null
  me: string | null
}) {
  const canvas = useRef<HTMLCanvasElement | null>(null)
  const now = useNow(60_000)
  const reduced = useReducedMotion()
  const shown = riders.slice(0, 12)
  const ids = shown.map((r) => r.userId).join('|')
  const looks = useMemo(() => shown.map((r) => cardLook(avatars.get(r.userId) ?? null, WARDROBE_ACCENT)), [ids, avatars]) // eslint-disable-line react-hooks/exhaustive-deps
  const night = nightAt(new Date(now))
  // each crew-mate's own avatar clock (core/avatar/animate.ts), kept by id as the crew changes
  const [clocks] = useState(() => new Map<string, AvatarClock>())
  const clockFor = (id: string) => {
    let c = clocks.get(id)
    if (!c) {
      c = new AvatarClock(seedOf(id), performance.now())
      clocks.set(id, c)
    }
    return c
  }
  // whose name is up: pointed at or focused, or tapped a moment ago
  const [pointed, setPointed] = useState<string | null>(null)
  // a tap's name, stamped so a second tap on the same rider starts its two seconds again
  const [tapped, setTapped] = useState<{ id: string; at: number } | null>(null)
  useEffect(() => {
    if (!tapped) return
    const t = setTimeout(() => setTapped(null), TAG_MS)
    return () => clearTimeout(t)
  }, [tapped])
  const named = pointed ?? tapped?.id ?? null

  // alive at the Pixel Road's pace while the banner is on screen: breathing, blinking, glancing about, and a wave
  // when clicked (under Reduce Motion they stand still, but a wave asked for still plays)
  useEffect(() => {
    const el = canvas.current
    if (!el) return
    let visible = true
    const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(([e]) => (visible = !!e?.isIntersecting)) : null
    io?.observe(el)
    const ids = shown.map((r) => r.userId)
    // under Reduce Motion: drawn once, and again only while a wave plays (and once after)
    let still = false
    const draw = (t: number) => {
      if (!visible) return
      const playing = ids.some((id) => clockFor(id).playing(t) !== null)
      if (reduced && still && !playing) return
      still = reduced && !playing
      paintArt(canvas.current, drawCrewBanner(looks, night, ids.map((id) => clockFor(id).pose(t, reduced)), !!race))
    }
    draw(performance.now())
    const off = onFrame(draw)
    return () => {
      off()
      io?.disconnect()
    }
  }, [looks, night, reduced, race, ids]) // eslint-disable-line react-hooks/exhaustive-deps

  const spots = bannerSpots(shown.length, !!race)
  const days = race ? daysOut(dateKey(now), race.raceOn) : null
  // as the poster's flip clock says it: race day from the day itself (or the gun, in another time zone) to twelve hours after the start
  const clock = !race ? null : now >= race.startsAt + 12 * 3_600_000 ? 'Raced' : now >= race.startsAt || (days ?? 1) <= 0 ? 'Race day' : `${days} ${days === 1 ? 'day' : 'days'}`

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-line" style={{ aspectRatio: `${BANNER_W} / ${BANNER_H}` }} data-testid="crew-banner">
      <canvas ref={canvas} width={BANNER_W} height={BANNER_H} className="absolute inset-0 size-full" style={{ imageRendering: 'pixelated' }} aria-hidden />
      <div
        className="absolute grid place-items-center overflow-hidden px-2 text-center font-display font-bold leading-none text-board"
        style={{ left: pct(BEAM_BOX.x, BANNER_W), top: pct(BEAM_BOX.y, BANNER_H), width: pct(BEAM_BOX.w, BANNER_W), height: pct(BEAM_BOX.h, BANNER_H), fontSize: 'clamp(12px, 2.6vw, 28px)' }}
        aria-hidden
      >
        <span className="max-w-full truncate">{name}</span>
      </div>
      {clock && race && (
        <div className="absolute left-1/2 -translate-x-1/2 rounded-md border border-board/30 bg-night px-3 py-1 text-center text-board" style={{ top: pct(BEAM_BOX.y + BEAM_BOX.h + 4, BANNER_H) }} data-testid="crew-race-clock">
          <div className="font-display text-lg font-bold leading-tight tabular-nums sm:text-2xl">{clock}</div>
          <div className="max-w-48 truncate text-[10px] uppercase tracking-wider text-board/70">{race.name}</div>
        </div>
      )}
      {shown.map((r, i) => (
        <button
          key={r.userId}
          type="button"
          className="absolute bottom-0 -translate-x-1/2 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-board"
          style={{ left: pct(spots[i]!, BANNER_W), width: `max(${pct(26, BANNER_W)}, 40px)`, height: '62%' }}
          aria-label={`Wave at ${r.userId === me ? 'yourself' : r.name}`}
          onPointerEnter={(e) => {
            // a mouse or pen pointing; a finger's tap comes through as the click
            if (e.pointerType === 'touch') return
            setPointed(r.userId)
            const c = clockFor(r.userId)
            const at = performance.now()
            if (!reduced && c.playing(at) !== 'wave') c.play('wave', at)
          }}
          onPointerLeave={() => setPointed((p) => (p === r.userId ? null : p))}
          // focus from the keyboard names them; a tap focuses the button too, and that shouldn't keep the name up
          onFocus={(e) => {
            if (byKeyboard(e.currentTarget)) setPointed(r.userId)
          }}
          onBlur={() => setPointed((p) => (p === r.userId ? null : p))}
          onClick={() => {
            const at = performance.now()
            clockFor(r.userId).play('wave', at)
            setTapped({ id: r.userId, at })
          }}
          data-testid="crew-banner-rider"
        />
      ))}
      {shown.map(
        (r, i) =>
          r.userId === named && (
            // the race clock's own Night and Board, edged so it shows against the beam it sits on
            <div
              key={r.userId}
              // no wider than twice the room to the banner's nearer edge (the outermost riders stand 46 of its 320 in)
              className="pointer-events-none absolute z-10 max-w-[28%] -translate-x-1/2 -translate-y-full truncate rounded-md border border-board/30 bg-night px-2 py-0.5 text-xs font-semibold leading-tight text-board sm:text-sm"
              style={{ left: pct(spots[i]!, BANNER_W), top: pct(BANNER_HEAD_TOP, BANNER_H) }}
              data-testid="crew-banner-name"
              aria-hidden
            >
              {r.userId === me ? 'You' : r.name}
            </div>
          ),
      )}
      <h1 className="sr-only">{name}</h1>
    </div>
  )
}
