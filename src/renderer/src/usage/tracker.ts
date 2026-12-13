// The send loop for usage stats (core/usage/usage-events.ts): events wait in memory and go in batches while the rider is
// signed in with usage stats on. Kept apart from the stores (track.ts wires it) so it can be tested.
import { BATCH_MAX, cleanProps, UsageQueue, type UsageName } from '@core/usage/usage-events'

/** A database from before *_usage_stats.sql (a project of the rider's own, say): stop asking for a while. */
const NO_USAGE = /PGRST202|could not find the function|usage_track/i
const SIGNED_OUT = /signed out|not signed in|JWT/i
export const BACK_OFF_MS = 30 * 60_000

export interface TrackerDeps {
  /** Whether events may be kept now: a production build, signed in, the switch on. */
  enabled: () => boolean
  /** Sends one batch; resolves to how many the database kept. */
  send: (events: ReturnType<UsageQueue['peek']>) => Promise<number>
  now?: () => number
}

export class UsageTracker {
  private readonly queue = new UsageQueue()
  private busy = false
  private quietUntil = 0

  constructor(private readonly deps: TrackerDeps) {}

  private now(): number {
    return this.deps.now?.() ?? Date.now()
  }

  get waiting(): number {
    return this.queue.size
  }

  /** Keeps an event to send, unless events can't be kept now. */
  track(name: UsageName, props: Record<string, unknown> = {}): void {
    if (!this.deps.enabled()) return
    this.queue.add({ name, at: this.now(), props: cleanProps(name, props) })
  }

  /** Forgets everything waiting (signed out, another account, the switch turned off). */
  clear(): void {
    this.queue.clear()
  }

  /** Sends what's waiting, a batch at a time; anything that fails waits for the next flush. */
  async flush(): Promise<void> {
    if (this.busy || this.now() < this.quietUntil) return
    if (!this.deps.enabled()) {
      this.queue.clear()
      return
    }
    this.busy = true
    try {
      while (this.queue.size > 0) {
        const batch = this.queue.peek(BATCH_MAX)
        await this.deps.send(batch)
        // kept or skipped by the database, it went: an event it skipped would be skipped again
        this.queue.done(batch.length)
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      if (NO_USAGE.test(msg)) {
        this.queue.clear()
        this.quietUntil = this.now() + BACK_OFF_MS
      } else if (SIGNED_OUT.test(msg)) {
        this.queue.clear()
      }
      // offline or the server's hiccup: they wait (the queue holds the newest 200)
    } finally {
      this.busy = false
    }
  }
}
