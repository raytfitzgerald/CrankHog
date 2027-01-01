import { useEffect, useMemo, useRef, useState } from 'react'
import { DEFAULT_OUTFIT } from '@core/wardrobe'
import { dismissFind, useFinds } from '../../finds/finds'
import { quietly } from '../../app/stale-build'
import { useReducedMotion } from '../../ui/use-reduced-motion'
import { dressedLook, useWardrobe } from '../../wardrobe/store'
import type { AvatarScene, HeldStage } from '../avatar/avatar-3d'
import { FIND_SHOWS, type FindShow } from './shows'

/** How long it stays up once the rider is standing in it, ms. */
export const FIND_SHOW_MS = 10_000
/** The longest it waits for the picture before it goes up in words alone, ms. */
const PICTURE_WAIT_MS = 6_000
const FADE_MS = 500

/**
 * Something hidden was found on the ride: the rider, big, posing in what they've just unlocked. Over the full-window ride
 * too, as the fuel alarm is, and like it takes no clicks or keys and goes by itself, so the ride under it works as ever.
 */
export function FindAnnouncement() {
  const shown = useFinds((s) => s.shown)
  const show = shown ? FIND_SHOWS[shown.id] : undefined
  useEffect(() => {
    if (shown && !show) dismissFind()
  }, [shown, show])
  return shown && show ? <Announcement key={shown.id} show={show} counts={shown.counts} /> : null
}

function Announcement({ show, counts }: { show: FindShow; counts: boolean }) {
  const still = useReducedMotion()
  // null until the picture is up; false when it couldn't be drawn
  const [picture, setPicture] = useState<boolean | null>(null)
  const [leaving, setLeaving] = useState(false)
  useEffect(() => {
    if (picture !== null) return
    const id = setTimeout(() => setPicture((p) => p ?? false), PICTURE_WAIT_MS)
    return () => clearTimeout(id)
  }, [picture])
  const up = picture !== null
  useEffect(() => {
    if (!up) return
    const out = setTimeout(() => setLeaving(true), FIND_SHOW_MS)
    const gone = setTimeout(dismissFind, FIND_SHOW_MS + FADE_MS)
    return () => (clearTimeout(out), clearTimeout(gone))
  }, [up])
  const { Backdrop } = show
  return (
    <div
      className="pointer-events-none fixed inset-0 z-[64] flex items-center justify-center p-4 transition-opacity"
      style={{ opacity: up && !leaving ? 1 : 0, transitionDuration: `${still ? 0 : FADE_MS}ms` }}
      data-testid="find-announcement"
    >
      <div className="relative flex h-[min(34rem,72vh)] w-full max-w-3xl flex-col-reverse overflow-hidden rounded-3xl border border-line bg-panel shadow-2xl sm:flex-row">
        {Backdrop && (
          <div className="absolute inset-0" aria-hidden>
            <Backdrop still={still} />
          </div>
        )}
        {picture !== false && (
          <div className="relative min-h-0 flex-1 sm:h-full sm:flex-[1.1]" aria-hidden>
            <Posing show={show} still={still} onDone={(ok) => setPicture((p) => p ?? ok)} />
          </div>
        )}
        <div className="relative flex shrink-0 flex-col justify-center gap-2 p-6 sm:flex-1 sm:p-8" role="status">
          {up && (
            <div className="rounded-2xl bg-panel/85 p-5">
              <div className="eyebrow text-ink-dim">You’ve unlocked</div>
              <div className="mt-1 font-display text-4xl font-bold leading-none sm:text-6xl">{show.title}</div>
              <div className="mt-2 text-base text-ink-dim">{counts ? 'A hidden outfit. It’s in your Locker once this ride is saved.' : 'Simulated rides don’t count. Find it again on a real one to keep it.'}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/** The rider in what they found, in 3D: a canvas of its own for each scene, as AvatarStage's. */
function Posing({ show, still, onDone }: { show: FindShow; still: boolean; onDone: (ok: boolean) => void }) {
  const holder = useRef<HTMLDivElement>(null)
  const body = useWardrobe((s) => s.body)
  const look = useMemo(() => dressedLook({ ...DEFAULT_OUTFIT, ...show.items }, body, 0, { petHat: null, petFed: undefined, mustache: false }), [show, body])
  const told = useRef(onDone)
  useEffect(() => {
    told.current = onDone
  })
  const stage: HeldStage = show.stage
  useEffect(() => {
    const box = holder.current
    if (!box) return
    let live = true
    let scene: AvatarScene | null = null
    const el = document.createElement('canvas')
    el.className = 'block size-full'
    box.appendChild(el)
    void quietly(() => import('../avatar/avatar-3d'))
      .then((m) => m.createAvatar3D(el, look, { reduceMotion: still, held: stage }))
      .then((s) => {
        if (!live) return s.dispose()
        scene = s
        told.current(true)
      })
      .catch((e: unknown) => {
        console.error('[finds] the rider could not be drawn', e)
        if (live) told.current(false)
      })
    return () => {
      live = false
      scene?.dispose()
      el.remove()
    }
  }, [look, still, stage])
  return <div ref={holder} className="absolute inset-0" />
}
