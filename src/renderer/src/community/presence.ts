// "On CrankHog" (core/community/presence.ts): this device stamps the rider as on
// CrankHog every couple of minutes while they use the app (on screen and touched
// lately, or riding), by the database's clock, and clears the stamp once when
// they turn it off (Settings → Community, community.showActive). Friends read it
// through friends_now (runtime.ts, fresh-presence.ts).
import { inUse, seenBeat, type SeenTold } from '@core/community/presence'
import { cloudStore } from '../cloud/runtime'
import { rideStore } from '../stores/ride'
import { settingsStore } from '../stores/settings'
import { windowShown } from '../stores/window-shown'
import { community } from './client'

const BACK_OFF_MS = 30 * 60_000
const RETRY_MS = 60_000
/** A database from before *_on_crankhog.sql. */
const NO_SEEN = /PGRST202|could not find the function|mark_seen/i

let lastInput = Date.now()
const touched = () => {
  lastInput = Date.now()
}

export function startPresence(): void {
  // a click, tap, key or scroll anywhere says someone's there (opening the app counts, from the start)
  if (typeof window !== 'undefined') {
    for (const ev of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'] as const) window.addEventListener(ev, touched, { passive: true, capture: true })
  }
  let told: SeenTold | null = null
  let busy = false
  let quietUntil = 0
  const tick = async () => {
    const now = Date.now()
    if (busy || now < quietUntil) return
    if (!cloudStore.getState().status.signedIn) {
      // a rider signing in again (maybe as someone else) starts afresh
      told = null
      return
    }
    const c = settingsStore.getState().community
    // nobody in Community yet: nothing to show, or to clear
    if (!(c.termsAgreed || c.termsAccepted)) return
    // main says when the Mac app's window is minimized or hidden: its page can't tell (frame-pace.ts)
    const onScreen = windowShown() && !(typeof document !== 'undefined' && document.hidden)
    const next = seenBeat(told, c.showActive, inUse({ recording: rideStore.getState().active, onScreen, lastInput }, now), now)
    if (next === null) return
    busy = true
    try {
      await community.markSeen(next)
      told = { on: next, at: now }
    } catch (e) {
      quietUntil = Date.now() + (NO_SEEN.test(e instanceof Error ? e.message : String(e)) ? BACK_OFF_MS : RETRY_MS)
    } finally {
      busy = false
    }
  }
  setInterval(() => void tick(), 15_000)
  // turned off (or on) here: say so at once rather than at the next tick
  settingsStore.subscribe((s, prev) => {
    if (s.community.showActive !== prev.community.showActive) void tick()
  })
  void tick()
}
