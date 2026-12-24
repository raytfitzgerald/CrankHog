// Marks a ride for the feats (core/battles/ride-marks.ts) as it goes: friends along in Ride with friends, counted every
// few seconds while the rider pedals, and a separate power meter if one was paired at any point. The rest (the flat
// course, the coach, the device, the Locker look) is read once the ride is saved. Nothing here leaves the rider's own
// account: the marks go in their synced kv with the feats.

import { AlongCounter, type RideMarks } from '@core/battles/ride-marks'
import { friendsOutWith } from '../community/ride-with-friends'
import { devicesStore } from '../stores/devices'
import { rideStore } from '../stores/ride'
import { settingsStore } from '../stores/settings'
import { wardrobeStore } from '../wardrobe/store'

const EVERY_MS = 3000
/** A gap longer than this (the page asleep) counts as no one along. */
const MAX_GAP_S = 15

let counter: AlongCounter | null = null
let timer: ReturnType<typeof setInterval> | null = null
let lastAt = 0
let power = false

const powerPaired = () => devicesStore.getState().devices.some((d) => d.role === 'power' && d.state === 'connected')

function tick(): void {
  const now = Date.now()
  const dt = (now - lastAt) / 1000
  lastAt = now
  if (powerPaired()) power = true
  const r = rideStore.getState()
  if (!counter || !r.active || r.snapshot?.state !== 'riding' || dt > MAX_GAP_S) return
  const along = friendsOutWith(r.rideId, now).filter((f) => !f.paused)
  if (along.length)
    counter.add(
      along.map((f) => f.userId),
      dt,
    )
}

/** A ride started: start counting. */
export function startRideMarks(): void {
  stopRideMarks()
  counter = new AlongCounter()
  lastAt = Date.now()
  power = powerPaired()
  timer = setInterval(tick, EVERY_MS)
}

export function stopRideMarks(): void {
  if (timer) clearInterval(timer)
  timer = null
  counter = null
}

/** The ride was saved: its marks, and counting stops. `flat` is the flat course it went round, if any. */
export function finishRideMarks(flat: string | null): RideMarks {
  tick()
  const s = settingsStore.getState()
  const worn = wardrobeStore.getState().worn
  const device = s.cloud.deviceId
  const marks: RideMarks = {
    ...(flat ? { flat } : {}),
    ...(power ? { power: true } : {}),
    ...(s.coach.enabled ? { coach: true } : {}),
    ...(device ? { device } : {}),
    look: { helmet: worn.helmet, jersey: worn.jersey, pants: worn.pants, bike: worn.bike },
    ...(counter?.marks() ?? {}),
  }
  stopRideMarks()
  return marks
}
