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

export interface WaveSeen {
  /** Ask for waves after this (the cloud's clock once one has come in), ms. */
  since: number
  /** Ids already shown, newest last. */
  ids: readonly string[]
}

export function startWaves(now: number): WaveSeen {
  return { since: now - WAVE_LOOKBACK_MS, ids: [] }
}

/** The waves to show from what the cloud sent, and where to ask from next. */
export function takeWaves<W extends { id: string; at: number }>(seen: WaveSeen, came: readonly W[]): { show: W[]; seen: WaveSeen } {
  const known = new Set(seen.ids)
  const show = came.filter((w) => !known.has(w.id))
  const since = Math.max(seen.since, ...came.map((w) => w.at).filter(Number.isFinite))
  return { show, seen: { since, ids: [...seen.ids, ...show.map((w) => w.id)].slice(-100) } }
}

/** Only the newest wave from each friend in a batch: a friend who waved three times while the app wasn't asking shows once. */
export function oncePerFriend<W extends { from: string; at: number }>(waves: readonly W[]): W[] {
  const last = new Map<string, W>()
  for (const w of waves) if ((last.get(w.from)?.at ?? -Infinity) <= w.at) last.set(w.from, w)
  return [...last.values()].sort((a, b) => a.at - b.at)
}
