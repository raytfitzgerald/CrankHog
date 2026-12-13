// Usage stats (core/usage/usage-events.ts, supabase/migrations/*_usage_stats.sql): screens opened and a few actions, sent in
// batches while the rider is signed in with "Share how you use CrankHog" on (Settings → Account). Only release builds
// with real devices count: development and simulated rides would only muddy the numbers. The switch lives in the
// database, so it holds for every device and for what the database records itself; this device asks it at sign-in.
import type { AnyRouter } from '@tanstack/react-router'
import { createStore, useStore } from 'zustand'
import { screenOf, usagePlatform, type UsageName } from '@core/usage/usage-events'
import { SLOTS, type Outfit } from '@core/wardrobe'
import type { CommunityOp } from '@shared/ipc/contract'
import { cloudStore } from '../cloud/runtime'
import { bridge } from '../platform/bridge'
import { isNative } from '../platform/native'
import { rideStore } from '../stores/ride'
import { settingsStore } from '../stores/settings'
import { wardrobeStore } from '../wardrobe/store'
import { UsageTracker } from './tracker'

const FLUSH_MS = 30_000
/** A change counts as the rider's own (not a sync from another device) when they touched this one this recently. */
const TOUCHED_MS = 5_000

interface UsageState {
  /** Whether the rider shares usage stats; null until the database has said (or signed out). */
  on: boolean | null
}

export const usageStore = createStore<UsageState>(() => ({ on: null }))
export const useUsage = <T,>(selector: (s: UsageState) => T): T => useStore(usageStore, selector)

async function call<T>(op: CommunityOp): Promise<T> {
  const r = await bridge().invoke('community', op)
  if (!r.ok) throw new Error(r.error ?? 'The cloud refused that.')
  return r.data as T
}

let live = false
const version = typeof __CRANKHOG_VERSION__ === 'string' ? __CRANKHOG_VERSION__ : '0.0.0'
const session = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
const platform = () => usagePlatform(__CRANKHOG_WEB__, __CRANKHOG_WEB__ && isNative())

const tracker = new UsageTracker({
  enabled: () => live && cloudStore.getState().status.signedIn && usageStore.getState().on !== false,
  send: (events) => call<number>({ op: 'usageTrack', platform: platform(), version, session, events }),
})

/** Keeps something the rider did, to go with the next batch (nothing outside a release build, signed out or switched off). */
export function track(name: UsageName, props: Record<string, unknown> = {}): void {
  tracker.track(name, props)
}

/** Turns usage stats on or off for the rider's account, every device. */
export async function setUsageOn(on: boolean): Promise<void> {
  const now = await call<boolean>({ op: 'usageSet', on })
  usageStore.setState({ on: now })
  if (!now) tracker.clear()
}

let lastInput = 0
const touched = () => {
  lastInput = Date.now()
}
const byRider = () => Date.now() - lastInput < TOUCHED_MS

const slotsOf = (o: Outfit): Record<string, string> => {
  const out: Record<string, string> = {}
  for (const s of SLOTS as readonly string[]) {
    const id = (o as unknown as Record<string, unknown>)[s]
    if (typeof id === 'string') out[s] = id
  }
  return out
}

/** Starts counting: screens from the router, rides, the ride view and the wardrobe from their stores. */
export function startUsage(router: AnyRouter, opts: { simulated?: boolean } = {}): void {
  // the switch is read in every build, so Settings shows it; only events wait on `live` (the tracker's `enabled`)
  live = import.meta.env.PROD && !opts.simulated
  if (typeof window !== 'undefined') {
    for (const ev of ['pointerdown', 'keydown', 'touchstart'] as const) window.addEventListener(ev, touched, { passive: true, capture: true })
  }

  // signing in (this launch, or into another account) asks the switch and counts an opening; signing out forgets
  let account: string | null = null
  const onAccount = () => {
    const { signedIn, email } = cloudStore.getState().status
    const who = signedIn ? (email ?? '') : null
    if (who === account) return
    account = who
    tracker.clear()
    usageStore.setState({ on: null })
    lastScreen = ''
    if (who === null) return
    void call<boolean>({ op: 'usageOn' })
      .then((on) => {
        if (account !== who) return
        usageStore.setState({ on })
        if (!on) return
        tracker.track('app.open')
        countScreen()
        void tracker.flush()
      })
      .catch(() => {
        // a database without usage stats, or offline: try what waits later; the database decides anyway
        if (account === who) usageStore.setState({ on: true })
      })
  }

  let lastScreen = ''
  const countScreen = () => {
    const matches = router.state.matches
    const leaf = matches[matches.length - 1]
    const s = leaf ? screenOf(leaf.routeId, router.state.location.search) : null
    if (!s) return
    const key = `${s.screen}?${s.tab ?? ''}`
    if (key === lastScreen) return
    lastScreen = key
    tracker.track('screen', s)
  }
  router.subscribe('onResolved', () => {
    if (usageStore.getState().on) countScreen()
  })

  let rideFrom = 0
  rideStore.subscribe((s, prev) => {
    if (s.active && !prev.active) {
      rideFrom = Date.now()
      const course = s.journeyCourse
      const isRoute = !!course && course.id.startsWith('route:')
      tracker.track('ride.start', {
        view: settingsStore.getState().journeys.view,
        workout: !!s.workout,
        ...(course ? { course: isRoute ? 'route' : 'journey' } : {}),
        // a shipped journey's id is public; a rider's own route's never goes
        ...(course && !isRoute ? { journey: course.id } : {}),
      })
    } else if (!s.active && prev.active && rideFrom) {
      tracker.track('ride.end', { min: Math.round((Date.now() - rideFrom) / 60_000) })
      rideFrom = 0
    }
  })

  settingsStore.subscribe((s, prev) => {
    if (s.journeys.view !== prev.journeys.view && byRider()) tracker.track('ride.view', { view: s.journeys.view })
  })

  wardrobeStore.subscribe((s, prev) => {
    if (s.worn === prev.worn || !byRider()) return
    const now = slotsOf(s.worn)
    const before = slotsOf(prev.worn)
    for (const [slot, item] of Object.entries(now)) if (before[slot] !== item) tracker.track('wardrobe.wear', { slot, item })
  })

  cloudStore.subscribe(onAccount)
  onAccount()
  setInterval(() => void tracker.flush(), FLUSH_MS)
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void tracker.flush()
    })
  }
}
