// The upload queue in the web and iPhone apps: rides on their way to Strava
// through the rider's CrankHog account (src/cloud/strava.ts), as the Mac's
// queue sends them straight from main (src/main/integrations/outbox.ts). The
// same items and events (`uploads.list`, `uploads.changed`), so the saved-ride
// card and History never know which they have. Items are kept in
// localStorage; a ride's FIT file is read when it goes (the iPhone's own file,
// or the browser's copy in fit-stash.ts). Strava's upload id is kept as soon as
// Strava gives it, so a page closed while Strava was still processing picks
// the same upload up again rather than sending the ride twice.
import { stravaUploadOutcome } from '@core/ride/strava-upload'
import type { OutboxItemDto } from '@shared/ipc/contract'
import type { StravaFitUpload, StravaUploadState } from '@cloud/strava'

/** One ride on its way, and Strava's upload once there is one. */
export type WebUploadItem = OutboxItemDto & { uploadId?: string }

export interface WebUploadDeps {
  load(): WebUploadItem[]
  save(items: readonly WebUploadItem[]): void
  /** The ride's FIT file as base64, or null when it isn't on this device any more. */
  readFit(item: WebUploadItem): Promise<string | null>
  /** Done with a ride's file (the browser's copy can go). */
  sent?(item: WebUploadItem): void
  upload(u: StravaFitUpload): Promise<StravaUploadState>
  uploadStatus(id: string): Promise<StravaUploadState>
  /** Signed in to CrankHog: nothing goes until then, and `kick` once it is. */
  ready(): boolean
  onChange(item: OutboxItemDto): void
  now?: () => number
  sleep?: (ms: number) => Promise<void>
  /** A timer for the next try; tests leave it out. */
  later?: (run: () => void, ms: number) => () => void
}

/** What the queue reads off a refusal (src/cloud/strava.ts StravaAccountError, or anything else thrown). */
interface Refusal {
  message?: string
  retryable?: boolean
  retryAfterS?: number | null
  gone?: boolean
}

const MAX_ATTEMPTS = 8
/** How long one try watches Strava processing an upload before leaving it for later (Mac: 120 s). */
const WATCH_MS = 120_000
/** Strava counts each look as a read, which CrankHog's app shares among all its riders: 2 s, backing off to 10 s. */
const FIRST_LOOK_MS = 2_000
const MAX_LOOK_MS = 10_000

/** The Mac's backoff (main/integrations/http.ts): Strava's retry-after when it gives one, otherwise 5 s doubling to 15 min. */
export function backoffMs(attempt: number, retryAfterS: number | null = null): number {
  if (retryAfterS !== null) return Math.max(1000, retryAfterS * 1000)
  return Math.min(15 * 60_000, 5000 * 2 ** attempt)
}

const dto = ({ uploadId: _, ...item }: WebUploadItem): OutboxItemDto => ({ ...item })

export class WebUploadQueue {
  private items: WebUploadItem[]
  private current: Promise<void> | null = null
  private cancelTimer: (() => void) | null = null
  private readonly now: () => number

  constructor(private readonly deps: WebUploadDeps) {
    this.now = deps.now ?? Date.now
    // anything left "uploading" by a closed page goes back in the queue (keeping Strava's upload id)
    this.items = deps.load().map((i) => (i.status === 'uploading' ? { ...i, status: 'queued' as const } : i))
  }

  list(): OutboxItemDto[] {
    return this.items.map(dto)
  }

  enqueue(entry: Pick<OutboxItemDto, 'rideId' | 'provider' | 'fitPath' | 'fileName' | 'name' | 'description'>): OutboxItemDto {
    const existing = this.items.find((i) => i.rideId === entry.rideId && i.provider === entry.provider)
    if (existing && existing.status !== 'error') return dto(existing)
    const t = this.now()
    const item: WebUploadItem = { ...entry, id: `${entry.provider}:${entry.rideId}`, status: 'queued', attempts: 0, nextAttemptAt: t, createdAt: t, updatedAt: t }
    this.items = [...this.items.filter((i) => i.id !== item.id), item]
    this.changed(item)
    this.kick()
    return dto(item)
  }

  retry(id: string): void {
    const it = this.items.find((i) => i.id === id)
    if (!it) return
    Object.assign(it, { status: 'queued', attempts: 0, nextAttemptAt: this.now(), updatedAt: this.now() })
    this.changed(it)
    this.kick()
  }

  kick(): void {
    void this.run()
  }

  stop(): void {
    this.cancelTimer?.()
    this.cancelTimer = null
  }

  /** Sends whatever is due, one at a time; resolves once nothing more is due now (a call while it's at it waits for the same pass). */
  run(): Promise<void> {
    this.current ??= this.pass().finally(() => {
      this.current = null
      this.schedule()
    })
    return this.current
  }

  private async pass(): Promise<void> {
    while (this.deps.ready()) {
      const due = this.items.find((i) => i.status === 'queued' && i.nextAttemptAt <= this.now())
      if (!due) break
      await this.attempt(due)
    }
  }

  private async attempt(item: WebUploadItem): Promise<void> {
    item.status = 'uploading'
    item.attempts++
    item.updatedAt = this.now()
    this.changed(item)
    try {
      let state: StravaUploadState | null = null
      if (!item.uploadId) {
        const fit = await this.deps.readFit(item)
        if (fit === null) throw { message: `This ride’s FIT file isn’t on this device any more (${item.fileName}), so it can’t go to Strava from here.`, retryable: false } satisfies Refusal
        state = await this.deps.upload({ fit, fileName: item.fileName, name: item.name, ...(item.description ? { description: item.description } : {}), externalId: `freegaz-${item.rideId}` })
        if (state.id) {
          item.uploadId = state.id
          this.changed(item)
        }
      }
      const activityId = await this.watch(item, state)
      if (activityId === null) {
        // Strava's still at it: look again in a minute, from the same upload
        Object.assign(item, { status: 'queued', nextAttemptAt: this.now() + 60_000, lastError: 'Strava is still processing the upload; it will appear shortly' })
      } else {
        Object.assign(item, { status: 'done', activityId, lastError: undefined, uploadId: undefined })
        this.deps.sent?.(item)
      }
    } catch (e) {
      const r = (e ?? {}) as Refusal
      item.lastError = r.message ?? String(e)
      const retryable = r.retryable ?? !r.gone
      if (retryable && item.attempts < MAX_ATTEMPTS) {
        item.status = 'queued'
        item.nextAttemptAt = this.now() + backoffMs(item.attempts - 1, r.retryAfterS ?? null)
      } else {
        item.status = 'error'
        // a refusal for good: the next try starts afresh (a file that turned up, a new connection)
        item.uploadId = undefined
      }
    }
    item.updatedAt = this.now()
    this.changed(item)
  }

  /** Strava's activity id once it has processed the upload, or null if it's still at it after WATCH_MS. Throws a refusal. */
  private async watch(item: WebUploadItem, first: StravaUploadState | null): Promise<string | null> {
    const sleep = this.deps.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)))
    const until = this.now() + WATCH_MS
    let state = first
    let wait = FIRST_LOOK_MS
    for (;;) {
      if (state) {
        const out = stravaUploadOutcome(state)
        if (out.kind === 'done') return out.activityId
        if (out.kind === 'refused') throw { message: `Strava rejected the upload: ${out.error}`, retryable: false } satisfies Refusal
      }
      if (!item.uploadId) throw { message: 'Strava didn’t say which upload it was', retryable: true } satisfies Refusal
      if (state && this.now() >= until) return null
      if (state) {
        await sleep(wait)
        wait = Math.min(MAX_LOOK_MS, Math.round(wait * 1.5))
      }
      state = await this.deps.uploadStatus(item.uploadId)
    }
  }

  private schedule(): void {
    this.stop()
    if (!this.deps.later) return
    const next = this.items.filter((i) => i.status === 'queued').map((i) => i.nextAttemptAt)
    if (next.length === 0) return
    this.cancelTimer = this.deps.later(() => this.kick(), Math.max(1000, Math.min(...next) - this.now()))
  }

  private changed(item: WebUploadItem): void {
    // a queue that's only ever growing: done and failed rides older than 60 days go
    const old = this.now() - 60 * 86_400_000
    this.items = this.items.filter((i) => i.status === 'queued' || i.status === 'uploading' || i.updatedAt > old)
    this.deps.save(this.items)
    this.deps.onChange(dto(item))
  }
}
