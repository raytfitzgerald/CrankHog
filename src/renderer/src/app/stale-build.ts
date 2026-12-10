// The web app after a deploy: a page opened before it asks for code files the deploy removed, and the browser
// refuses. This reloads it once for the new build, never under a ride, and offers a Reload button rather than
// looping (the rules are src/core/web/stale-build.ts). The Mac and iPhone apps carry their files with them, so a
// file there never goes missing this way; they only ever get the button.
import { isChunkLoadError, parseReloadMark, reloadMark, staleBuildStep, type StaleBuildStep } from '@core/web/stale-build'
import { isNative } from '../platform/native'
import { rideStore } from '../stores/ride'

/** When this tab last reloaded for a missing file (session storage: kept across a reload, gone with the tab). */
const MARK = 'freegaz.web.staleBuildReloadAt'

let reloading = false
let quiet = 0

/** Whether this build's files come from a server a deploy changes, and the reload itself (tests stand in for both). */
export const staleBuildHost = {
  served: (): boolean => __CRANKHOG_WEB__ && !isNative(),
  reload: (): void => window.location.reload(),
}

/** True once the page is reloading for the new build: whatever broke on the way out needn't be shown. */
export const reloadingForNewBuild = (): boolean => reloading

function lastReloadAt(): number | null {
  try {
    return parseReloadMark(sessionStorage.getItem(MARK))
  } catch {
    return null
  }
}

/** Whether a mark written now would still be there after the reload (private browsing can refuse, or throw). */
function markable(): boolean {
  try {
    const probe = reloadMark(Date.now())
    sessionStorage.setItem(`${MARK}.probe`, probe)
    const kept = sessionStorage.getItem(`${MARK}.probe`) === probe
    sessionStorage.removeItem(`${MARK}.probe`)
    return kept
  } catch {
    return false
  }
}

/** What to do now that a code file didn't load. Reads only; `reloadForNewBuild` acts on a `reload`. */
export function missingChunkStep(): StaleBuildStep {
  if (reloading) return 'reload'
  const { active, saving } = rideStore.getState()
  return staleBuildStep({
    served: staleBuildHost.served(),
    riding: active || saving,
    online: navigator.onLine !== false,
    markable: markable(),
    lastReloadAt: lastReloadAt(),
    now: Date.now(),
  })
}

/** Marks the tab, so a second miss within the guard offers the button, then reloads for the new build. */
export function reloadForNewBuild(): void {
  if (reloading) return
  try {
    sessionStorage.setItem(MARK, reloadMark(Date.now()))
  } catch {
    return // missingChunkStep checked the mark could be kept; without it a reload could loop
  }
  reloading = true
  staleBuildHost.reload()
}

/**
 * Runs a load that handles its own failure (the two wolves, the pulled pork close at once): a missing file there
 * never reloads the page under the rider.
 */
export function quietly<T>(load: () => Promise<T>): Promise<T> {
  quiet++
  return load().finally(() => {
    quiet--
  })
}

/**
 * Vite's own signal that a lazy part's file (or its stylesheet) didn't load, which reaches the imports no error
 * screen catches too (`await import(…)`). Reloading, it swallows the error, since the page is going; otherwise the
 * error goes on to whatever asked for the file, and the router's error screen (`RouteError`) offers the button.
 */
export function startStaleBuildRecovery(): () => void {
  if (!staleBuildHost.served()) return () => undefined
  const onPreloadError = (event: VitePreloadErrorEvent) => {
    if (quiet > 0 || !isChunkLoadError(event.payload)) return
    if (missingChunkStep() !== 'reload') return
    event.preventDefault()
    reloadForNewBuild()
  }
  window.addEventListener('vite:preloadError', onPreloadError)
  return () => window.removeEventListener('vite:preloadError', onPreloadError)
}
