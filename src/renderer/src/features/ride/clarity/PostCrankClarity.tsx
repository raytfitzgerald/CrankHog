import { useEffect, useMemo, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { clarityFor, FRIEND_POSES } from '@core/ride/clarity'
import type { RideSummary } from '@core/ride/types'
import type { Look } from '@core/wardrobe'
import { quietly } from '../../../app/stale-build'
import { useRideWithFriends } from '../../../community/ride-with-friends'
import { db } from '../../../db/db'
import { cn } from '../../../ui/cn'
import { useReducedMotion } from '../../../ui/use-reduced-motion'
import { useWardrobe } from '../../../wardrobe/store'
import type { CouchPlan, CouchScene } from './couch-scene'

// The top of the finish screen (December 2026, Jackson's ask): the rider on the couch in their own outfit, and one flat
// thought about it all. The words are core/ride/clarity.ts's; the picture is couch-scene.ts's, and the words stand by
// themselves where it can't be drawn. Friends who rode along share the couch.

const NOBODY: Readonly<Record<string, Look>> = {}

/** How many rides came before this one, and when the same day's first started; null while it's looked up. Real rides go by
 *  real ones alone, so a simulated one never moves their lines on. */
function useRidesBefore(s: RideSummary): { before: number; firstTodayAt: number | null } | null {
  const found = useLiveQuery(async () => {
    const day = new Date(s.startedAt).setHours(0, 0, 0, 0)
    const alike = (r: RideSummary) => r.simulated === s.simulated
    try {
      const [before, today] = await Promise.all([
        db().rides.where('startedAt').below(s.startedAt).filter(alike).count(),
        db().rides.where('startedAt').between(day, s.startedAt, true, false).filter(alike).first(),
      ])
      return { before, firstTodayAt: today?.startedAt ?? null }
    } catch {
      return { before: 0, firstTodayAt: null }
    }
  }, [s.id, s.startedAt, s.simulated])
  return found ?? null
}

export function PostCrankClarity({ ride }: { ride: RideSummary }) {
  const look = useWardrobe((w) => w.look)
  // kept after the ride ends, until the next one starts
  const looks = useRideWithFriends((f) => (f.rideId === ride.id ? f.looks : NOBODY))
  const rides = useRidesBefore(ride)
  const friends = useMemo(() => Object.values(looks).slice(0, FRIEND_POSES.length), [looks])
  const clarity = useMemo(
    () => (rides ? clarityFor({ startedAt: ride.startedAt, endedAt: ride.endedAt, movingS: ride.movingS, ftpTest: !!ride.ftpTest, friends: friends.length, ...rides }) : null),
    [ride, rides, friends],
  )
  const plan = useMemo<CouchPlan | null>(
    () => clarity && { clarity, sitters: [{ look, pose: clarity.pose }, ...friends.map((l, i) => ({ look: l, pose: FRIEND_POSES[i]! }))] },
    [clarity, look, friends],
  )
  const [failed, setFailed] = useState(false)
  return (
    <div className="clarity @container relative overflow-hidden" data-testid="post-crank-clarity">
      <div className="clarity-words relative z-1 p-4 pb-3 @2xl:pointer-events-none @2xl:absolute @2xl:top-0 @2xl:left-0 @2xl:w-[47%] @2xl:p-6 @2xl:pl-8" data-plain={failed || undefined}>
        <h2 className="clarity-title font-display font-bold italic">Post crank clarity</h2>
        {/* the space is kept while the rides are looked up, so nothing jumps */}
        <p className="clarity-line mt-3 min-h-[1.1em] font-display font-semibold text-balance @2xl:mt-3">{clarity?.line}</p>
        <p className="clarity-off mt-1.5 min-h-[1.5em]">{clarity?.wearsOff}</p>
      </div>
      {!failed && <Couch plan={plan} onFail={() => setFailed(true)} />}
    </div>
  )
}

function Couch({ plan, onFail }: { plan: CouchPlan | null; onFail: () => void }) {
  const holder = useRef<HTMLDivElement>(null)
  const still = useReducedMotion()
  const [scene, setScene] = useState<CouchScene | null>(null)
  const [drawn, setDrawn] = useState(false)
  const told = useRef(onFail)
  useEffect(() => void (told.current = onFail))

  useEffect(() => {
    const box = holder.current
    if (!box) return
    let live = true
    let made: CouchScene | null = null
    const fail = (e: unknown) => {
      if (!live) return
      console.warn('[clarity] the couch could not be drawn', e)
      told.current()
    }
    // a canvas of its own for each scene: letting one go loses its WebGL context for good
    const el = document.createElement('canvas')
    el.className = 'block size-full'
    el.setAttribute('aria-hidden', 'true')
    box.appendChild(el)
    void quietly(() => import('./couch-scene'))
      .then((m) => {
        if (!live) return
        made = m.createCouchScene(el, { still, onLost: () => fail(new Error('the graphics were lost')) })
        setScene(made)
      })
      .catch(fail)
    return () => {
      live = false
      setScene(null)
      setDrawn(false)
      made?.dispose()
      el.remove()
    }
  }, [still])

  useEffect(() => {
    if (!scene || !plan) return
    let live = true
    scene.show(plan).then(
      () => live && setDrawn(true),
      (e: unknown) => {
        if (!live) return
        console.warn('[clarity] the couch could not be drawn', e)
        told.current()
      },
    )
    return () => {
      live = false
    }
  }, [scene, plan])

  // nothing moves while it's scrolled out of sight
  useEffect(() => {
    const box = holder.current
    if (!scene || !box || typeof IntersectionObserver === 'undefined') return
    const seen = new IntersectionObserver(([e]) => scene.setPaused(!e?.isIntersecting))
    seen.observe(box)
    return () => seen.disconnect()
  }, [scene])

  return (
    <div
      ref={holder}
      role="img"
      aria-label={plan && plan.sitters.length > 1 ? 'You and the friends you rode with, slumped on a couch' : 'You, slumped on a couch after the ride'}
      className={cn('clarity-picture aspect-[1/0.86] w-full motion-safe:transition-opacity motion-safe:duration-700 @2xl:aspect-[1060/560]', drawn ? 'opacity-100' : 'opacity-0')}
    />
  )
}
