// Updates before a ride or Community (December 2026, Ray's call): once the Mac app knows a newer version is out, no
// new ride starts and the Community pages stay shut until it's installed, so every rider's app counts rides, lines and
// Hogbucks the same way. It never stands in front of something the rider can't act on: a ride already recording (an
// update only installs on a restart), a build that can't update itself (dev, web, iPhone, unsigned), a check that
// failed (offline: riding indoors never needs the internet), or a download that stopped moving.

/** The updater's status as far as the gate reads it; the IPC contract's `UpdateStatus` fits it. */
export type UpdaterState =
  | { state: 'unsupported' | 'checking' | 'error' }
  | { state: 'idle'; checkedAt: number | null }
  | { state: 'up-to-date'; checkedAt: number }
  | { state: 'available' | 'ready'; version: string }
  | { state: 'downloading'; version: string; percent: number }

/** What the rider has to do: download it (automatic updates are off), wait for it, or restart into it. */
export type UpdateStep = 'download' | 'downloading' | 'restart'

export interface RequiredUpdate {
  version: string
  step: UpdateStep
  /** 0–100; 100 once it's downloaded. */
  percent: number
}

/** A download with no progress for this long no longer holds anything up (a stalled connection fails open). */
export const DOWNLOAD_STALL_MS = 3 * 60_000

/** On the way into a ride or Community, GitHub is asked again when it hasn't been for this long. */
export const CHECK_BEFORE_MS = 15 * 60_000

/**
 * The update standing between the rider and a new ride or Community, or null when nothing does. `progressAt` is when
 * the download last moved (null when it isn't downloading).
 */
export function requiredUpdate(s: UpdaterState, opts: { riding: boolean; progressAt: number | null; now: number }): RequiredUpdate | null {
  if (opts.riding) return null
  switch (s.state) {
    case 'available':
      return { version: s.version, step: 'download', percent: 0 }
    case 'downloading':
      if (opts.progressAt !== null && opts.now - opts.progressAt > DOWNLOAD_STALL_MS) return null
      return { version: s.version, step: 'downloading', percent: s.percent }
    case 'ready':
      return { version: s.version, step: 'restart', percent: 100 }
    default:
      return null
  }
}

/**
 * Whether to check for a new version on the way into a ride or Community: with nothing under way, and neither the
 * updater's last answer nor this window's last ask (`askedAt`) within `CHECK_BEFORE_MS`. Automatic updates off or on,
 * since a required update has to be known about to be required.
 */
export function updateCheckDue(s: UpdaterState, askedAt: number | null, now: number): boolean {
  const answered = s.state === 'idle' || s.state === 'up-to-date' ? s.checkedAt : s.state === 'error' ? null : undefined
  if (answered === undefined) return false
  const last = Math.max(askedAt ?? -Infinity, answered ?? -Infinity)
  return now - last >= CHECK_BEFORE_MS
}

/** When the download last moved, given the status before and the one just in. */
export function nextProgressAt(prev: UpdaterState, next: UpdaterState, prevAt: number | null, now: number): number | null {
  if (next.state !== 'downloading') return null
  if (prev.state !== 'downloading' || prev.percent !== next.percent || prev.version !== next.version || prevAt === null) return now
  return prevAt
}
