// The crew's banner across the top of its page: everyone standing in their
// kit under a start arch, the crew's name on the beam and, with a race set,
// the race clock hanging from it. Day or night as it is where the rider is.
// Clicking a crew-mate makes them wave (even under Reduce Motion: it was
// asked for, as on the avatar).
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Art } from '@core/avatar/art'
import { cardLook, type AvatarCard } from '@core/avatar/card'
import { nightAt } from '@core/avatar/figure'
import { daysOut } from '@core/crew-race/card'
import { BANNER_H, BANNER_W, BEAM_BOX, bannerSpots, drawCrewBanner } from '@core/crew-race/scenes'
import { dateKey } from '@core/workout/schedule'
import { useNow } from '../../../ui/useNow'
import { useReducedMotion } from '../../../ui/use-reduced-motion'
import { WARDROBE_ACCENT } from '../../../wardrobe/store'

/** Paints a piece of pixel art into a canvas of its own size (the page scales it up, pixelated). */
export function paintArt(canvas: HTMLCanvasElement | null, art: Art): void {
  const ctx = canvas?.getContext('2d')
  if (!canvas || !ctx) return
  if (canvas.width !== art.w) canvas.width = art.w
  if (canvas.height !== art.h) canvas.height = art.h
  const img = new ImageData(art.w, art.h)
  new Uint32Array(img.data.buffer).set(art.px)
  ctx.putImageData(img, 0, 0)
}

const pct = (x: number, of: number) => `${(x / of) * 100}%`
const WAVE_MS = 1600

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
  const [wave, setWave] = useState<{ index: number; at: number } | null>(null)
  const [tick, setTick] = useState(0)
  const shown = riders.slice(0, 12)
  const looks = useMemo(() => shown.map((r) => cardLook(avatars.get(r.userId) ?? null, WARDROBE_ACCENT)), [shown, avatars])
  const night = nightAt(new Date(now))

  // the wave's two halves, every 220 ms (one still frame under Reduce Motion), until it's done
  useEffect(() => {
    if (!wave) return
    const t = setInterval(() => {
      if (Date.now() - wave.at > WAVE_MS) {
        setWave(null)
        clearInterval(t)
      } else setTick((n) => n + 1)
    }, 220)
    return () => clearInterval(t)
  }, [wave])

  useEffect(() => {
    const frame: 0 | 1 = reduced ? 0 : ((tick % 2) as 0 | 1)
    paintArt(canvas.current, drawCrewBanner(looks, night, wave ? { index: wave.index, frame } : null, !!race))
  }, [looks, night, wave, tick, reduced, race])

  const spots = bannerSpots(shown.length, !!race)
  const days = race ? daysOut(dateKey(now), race.raceOn) : null
  const clock = !race ? null : now >= race.startsAt ? 'Raced' : days === 0 ? 'Race day' : `${days} ${days === 1 ? 'day' : 'days'}`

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
        <div className="absolute left-1/2 -translate-x-1/2 rounded-md border border-board/30 bg-night/90 px-3 py-1 text-center text-board shadow-sm" style={{ top: pct(BEAM_BOX.y + BEAM_BOX.h + 4, BANNER_H) }} data-testid="crew-race-clock">
          <div className="font-display text-lg font-bold leading-tight tabular-nums sm:text-2xl">{clock}</div>
          <div className="max-w-48 truncate text-[10px] uppercase tracking-wider text-board/70">{race.name}</div>
        </div>
      )}
      {shown.map((r, i) => (
        <button
          key={r.userId}
          type="button"
          className="absolute bottom-0 -translate-x-1/2 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-board"
          style={{ left: pct(spots[i]!, BANNER_W), width: pct(26, BANNER_W), height: '62%' }}
          title={r.userId === me ? 'You' : r.name}
          aria-label={`Wave at ${r.userId === me ? 'yourself' : r.name}`}
          onClick={() => setWave({ index: i, at: Date.now() })}
        />
      ))}
      <h1 className="sr-only">{name}</h1>
    </div>
  )
}
