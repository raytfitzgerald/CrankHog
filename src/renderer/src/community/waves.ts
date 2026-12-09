// Waves, for the life of the page: asks the cloud for friends' waves (every
// 15 s while a ride records, every minute otherwise while the app is on
// screen) and pops each up once with a wave back; and sends this rider's own,
// remembering who they just waved at so the button can say so.
import { createStore, useStore } from 'zustand'
import type { Wave } from '@cloud/community'
import { oncePerFriend, startWaves as firstSeen, takeWaves, WAVE_GAP_MS, WAVE_POLL_IDLE_MS, WAVE_POLL_RIDING_MS, type WaveSeen } from '@core/community/waves'
import { cloudStore } from '../cloud/runtime'
import { pushToast, rideStore } from '../stores/ride'
import { settingsStore } from '../stores/settings'
import { community } from './client'

/** When this rider last waved at each friend, ms: the buttons say "Waved" for a little while after. */
export const wavedStore = createStore<Record<string, number>>(() => ({}))
export const useWavedAt = (userId: string): number | null => useStore(wavedStore, (s) => s[userId] ?? null)

/** Waves at a friend (or back at one). Throws with the cloud's reason when it didn't go. */
export async function sendWave(userId: string, back = false): Promise<void> {
  await community.wave(userId, back)
  wavedStore.setState({ [userId]: Date.now() })
}

/** Whether a wave to this friend went too recently for another (the database refuses one within 20 s). */
export const justWaved = (at: number | null, now: number): boolean => at !== null && now - at < WAVE_GAP_MS

/** After a database without waves says no, wait this long before asking again. */
const BACK_OFF_MS = 10 * 60_000

function show(w: Wave): void {
  const title = w.back ? `${w.name} waved back` : `${w.name} waved at you`
  pushToast({ tone: 'wave', title, wave: { from: w.from, avatar: w.avatar, back: w.back } })
  // with CrankHog behind another window (a film on while riding, say), the note in it goes unseen: say it in the
  // system's notifications too, where they're allowed (the Mac app's are; the web never asks here)
  if (typeof document !== 'undefined' && !document.hasFocus() && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    try {
      const n = new Notification(title, { body: w.back ? undefined : 'Open CrankHog to wave back.', silent: true, tag: `wave-${w.from}` })
      n.onclick = () => window.focus()
    } catch {
      // some browsers only make notifications from a service worker: the note in the app is enough
    }
  }
}

export function startWaves(): void {
  let seen: WaveSeen = firstSeen(Date.now())
  let busy = false
  let quietUntil = 0
  let last = 0
  const tick = async () => {
    const now = Date.now()
    const riding = rideStore.getState().active
    const c = settingsStore.getState().community
    if (busy || now < quietUntil) return
    if (!cloudStore.getState().status.signedIn || !c.waves || !c.termsAgreed) return
    // off screen and not riding, nobody's there to see a wave
    if (!riding && typeof document !== 'undefined' && document.visibilityState === 'hidden') return
    if (now - last < (riding ? WAVE_POLL_RIDING_MS : WAVE_POLL_IDLE_MS) - 1000) return
    busy = true
    last = now
    try {
      const taken = takeWaves(seen, await community.waves(seen.since))
      seen = taken.seen
      for (const w of oncePerFriend(taken.show)) show(w)
    } catch {
      // a database from before waves, or no network: try again later
      quietUntil = Date.now() + BACK_OFF_MS
    } finally {
      busy = false
    }
  }
  setInterval(() => void tick(), 5_000)
  // a ride starting asks straight away rather than at the next minute
  rideStore.subscribe((s, prev) => {
    if (s.active && !prev.active) {
      last = 0
      void tick()
    }
  })
  cloudStore.subscribe((s, prev) => {
    if (s.status.signedIn && !prev.status.signedIn) seen = firstSeen(Date.now())
  })
}
