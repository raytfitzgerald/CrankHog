// Waves: a friend saying hello while you ride. The app asks the cloud for
// new ones every so often (more often while riding) and shows each once.
// The cloud dates waves by its own clock, so the next ask goes from the
// newest one seen, and ids already shown are skipped whatever the clocks say.

/** How often to ask for waves: while a ride records, and otherwise (only while the app is on screen). */
export const WAVE_POLL_RIDING_MS = 15_000
export const WAVE_POLL_IDLE_MS = 60_000
/** On the first ask, waves from this long ago still show (a friend waved as the app opened). */
export const WAVE_LOOKBACK_MS = 2 * 60_000
/** How soon the same friend can be waved at again (the database holds the same). */
export const WAVE_GAP_MS = 20_000

/** A wave committed a moment after a later one can come back dated before it: each ask reaches this far back. */
export const WAVE_SLACK_MS = 5_000

export interface WaveSeen {
  /** The newest wave seen, by the cloud's clock (0 before one has come), ms. */
  since: number
  /** Ids already taken, newest last. */
  ids: readonly string[]
  /** The first answer is in. */
  primed: boolean
}

export function startWaves(): WaveSeen {
  return { since: 0, ids: [], primed: false }
}

/**
 * Where to ask from: a little before the newest wave seen (ids weed out the repeats). Until one has come, from the
 * start of whatever the cloud still has (its last half hour, by its own clock), so a device clock running fast or
 * slow never skips one.
 */
export const askFrom = (seen: WaveSeen): number => Math.max(0, seen.since - WAVE_SLACK_MS)

/**
 * The waves to show from what the cloud sent, and where to ask from next. The first answer has the half hour before
 * the app asked: only those from the last couple of minutes (by this device's clock, `now`) show; after that, every
 * one not shown before.
 */
export function takeWaves<W extends { id: string; at: number }>(seen: WaveSeen, came: readonly W[], now: number): { show: W[]; seen: WaveSeen } {
  const known = new Set(seen.ids)
  const fresh = came.filter((w) => !known.has(w.id))
  const show = seen.primed ? fresh : fresh.filter((w) => w.at >= now - WAVE_LOOKBACK_MS)
  const since = Math.max(seen.since, ...came.map((w) => w.at).filter(Number.isFinite))
  return { show, seen: { since, ids: [...seen.ids, ...fresh.map((w) => w.id)].slice(-100), primed: true } }
}

/** Only the newest wave from each friend in a batch: a friend who waved three times while the app wasn't asking shows once. */
export function oncePerFriend<W extends { from: string; at: number }>(waves: readonly W[]): W[] {
  const last = new Map<string, W>()
  for (const w of waves) if ((last.get(w.from)?.at ?? -Infinity) <= w.at) last.set(w.from, w)
  return [...last.values()].sort((a, b) => a.at - b.at)
}
