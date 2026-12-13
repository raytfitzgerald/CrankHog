// Coach roasts a friend paid for (core/hogbucks/roasts.ts), played in the middle of this rider's next ride: read
// from the cloud as a real ride starts, the first said four minutes in and the rest three minutes apart (three a ride
// at most; the others wait for the next), each in the payer's coach's voice where this build has that coach, as the
// coach's line, with a note naming who paid. Only canned lines, by number, ever come: nothing anyone typed.
import { roastText } from '@core/hogbucks/roasts'
import type { WaitingRoast } from '@cloud/hogbucks'
import { cloudStore } from '../cloud/runtime'
import { sayCoachLine } from '../coach/runtime'
import { pushToast, rideStore } from '../stores/ride'
import { settingsStore } from '../stores/settings'
import { hogbucksCloud } from './client'
import { coachLabel } from './coach-label'

/** When the first roast plays, s of moving time, and how far apart the rest are. */
export const FIRST_ROAST_S = 240
export const ROAST_GAP_S = 180
/** No more than this many on one ride. */
export const ROASTS_A_RIDE = 3

/** Whether a roast is due: `moving` seconds into the ride, `played` so far, the last at `lastAt` seconds (or null). */
export function roastDue(moving: number, played: number, lastAt: number | null): boolean {
  if (played >= ROASTS_A_RIDE) return false
  return lastAt === null ? moving >= FIRST_ROAST_S : moving - lastAt >= ROAST_GAP_S
}

/** Plays one roast now; false when the coach couldn't say it (off, or between rides). */
function play(r: WaitingRoast): boolean {
  const text = roastText(r.line, r.name)
  if (!text) return true
  const coach = coachLabel(r.coach)
  if (!sayCoachLine(text, coach.known ? r.coach : null)) return false
  pushToast({ tone: 'hogbucks', title: `${r.name} paid for that roast`, body: coach.known ? `${coach.name} did the honours.` : 'Their coach did the honours.' })
  return true
}

export function startRoasts(opts: { simulated?: boolean } = {}): void {
  let waiting: WaitingRoast[] = []
  let played = 0
  let lastAt: number | null = null
  let ride: string | null = null
  setInterval(() => {
    const s = rideStore.getState()
    if (!s.active || s.rideId !== ride || waiting.length === 0) return
    const moving = s.snapshot?.movingS ?? 0
    if (!roastDue(moving, played, lastAt)) return
    const r = waiting.shift()!
    if (!play(r)) {
      waiting.unshift(r)
      return
    }
    played += 1
    lastAt = moving
    void hogbucksCloud.roastPlayed(r.id).catch(() => undefined)
  }, 5_000)
  rideStore.subscribe((s, prev) => {
    if (!s.active || s.rideId === prev.rideId) return
    ride = s.rideId
    waiting = []
    played = 0
    lastAt = null
    const c = settingsStore.getState().community
    // a simulated ride hears none (but in a development build, to try them)
    if ((opts.simulated && !import.meta.env.DEV) || !cloudStore.getState().status.signedIn || !(c.termsAgreed || c.termsAccepted)) return
    const asked = ride
    void hogbucksCloud
      .roastsWaiting()
      .then((rows) => {
        if (ride === asked) waiting = rows
      })
      .catch(() => undefined)
  })
}
