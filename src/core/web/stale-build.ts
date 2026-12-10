// A deploy of the web app replaces its code files, and the old ones are gone. A page opened before the deploy still
// asks for the old names when it loads a part on first use (a crew's course map, the journey map), and the browser
// refuses. Reloading once gets the new build. A mark kept in the tab across that reload stops a second failure
// soon after from reloading again, so a file that's really missing (or a rider offline) gets a Reload button, not
// a loop. The page wires this up in src/renderer/src/app/stale-build.ts.

/** How long after a reload for a missing file another one offers the Reload button instead of reloading again. */
export const STALE_BUILD_GUARD_MS = 60_000

/** What each engine says when a code file it was asked to import isn't there (or isn't code any more). */
const MISSING_CHUNK = [
  /importing a module script failed/i, // Safari, and every iPhone browser
  /failed to fetch dynamically imported module/i, // Chrome, Edge
  /error loading dynamically imported module/i, // Firefox
  /unable to preload css/i, // Vite: the stylesheet that goes with a code file
]

const messageOf = (e: unknown): string | null => {
  if (typeof e === 'string') return e
  if (typeof e === 'object' && e !== null && 'message' in e && typeof e.message === 'string') return e.message
  return null
}

/** True when `error` is a code file failing to load, by any engine's wording (or the same one as its cause). */
export function isChunkLoadError(error: unknown): boolean {
  for (let e = error, depth = 0; e != null && depth < 3; depth++) {
    const message = messageOf(e)
    if (message !== null && MISSING_CHUNK.some((re) => re.test(message))) return true
    e = typeof e === 'object' && 'cause' in e ? e.cause : null
  }
  return false
}

/**
 * What to do about a code file that didn't load:
 * - `reload`: reload the page now, for the new build.
 * - `riding`: a ride is recording or saving, so offer the Reload button for after it.
 * - `offline`: the reload would only bring back this build; offer it for when the rider is back online.
 * - `offer`: offer the Reload button. The tab reloaded for this a moment ago (so reloading again could loop), it
 *   can't keep the mark that stops a loop, or the app's files are bundled with it (the Mac and iPhone apps), where a
 *   deploy never removes one.
 */
export type StaleBuildStep = 'reload' | 'riding' | 'offline' | 'offer'

export interface StaleBuildSituation {
  /** The page's code comes from a server a deploy changes: the web app, not the Mac or iPhone app. */
  served: boolean
  /** A ride is recording (riding or paused) or saving. */
  riding: boolean
  /** The browser has a network. */
  online: boolean
  /** The tab can keep a mark across a reload (private browsing can refuse). */
  markable: boolean
  /** When this tab last reloaded for a missing file (epoch ms), if it did. */
  lastReloadAt: number | null
  now: number
}

/** True when the tab reloaded for a missing file within the guard window (either side of now: a clock can step back). */
export function reloadedLately(lastReloadAt: number | null, now: number): boolean {
  return lastReloadAt !== null && Math.abs(now - lastReloadAt) < STALE_BUILD_GUARD_MS
}

export function staleBuildStep(s: StaleBuildSituation): StaleBuildStep {
  if (s.riding) return 'riding'
  if (!s.served || !s.markable || reloadedLately(s.lastReloadAt, s.now)) return 'offer'
  if (!s.online) return 'offline'
  return 'reload'
}

/** The tab's mark, as kept in session storage. */
export const reloadMark = (now: number): string => String(Math.round(now))

/** The tab's mark read back: null when missing or not a time. */
export function parseReloadMark(raw: string | null): number | null {
  if (raw === null || raw.trim() === '') return null
  const at = Number(raw)
  return Number.isFinite(at) && at > 0 ? at : null
}
