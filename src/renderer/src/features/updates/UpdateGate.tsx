import { useState, type ReactNode } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { Download } from 'lucide-react'
import type { RequiredUpdate } from '@core/updates/required'
import { downloadUpdate, installUpdate, useRequiredUpdate } from '../../stores/updates'
import { Button } from '../../ui/Button'
import { cn } from '../../ui/cn'

// What stands in for a new ride or the Community pages while an update waits (src/core/updates/required.ts): the
// version, and the one thing to do about it, download, wait or restart, right there.

type Gated = 'ride' | 'community'

const TITLE: Record<Gated, string> = {
  ride: 'Update to ride',
  community: 'Update to use Community',
}

/** The step's words and its button (or the download's progress). */
function Step({ update, compact }: { update: RequiredUpdate; compact?: boolean }) {
  const [busy, setBusy] = useState(false)
  const run = (fn: () => Promise<unknown>) => {
    setBusy(true)
    void fn().finally(() => setBusy(false))
  }
  if (update.step === 'downloading') {
    return (
      <div className={cn('flex items-center gap-3', compact ? 'w-full sm:w-64' : 'w-full max-w-sm')} data-testid="update-gate-progress">
        <div
          className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-panel-3"
          role="progressbar"
          aria-label={`Downloading CrankHog ${update.version}`}
          aria-valuenow={update.percent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${update.percent}%` }} />
        </div>
        <span className="font-display text-xs tabular-nums text-ink-dim">{update.percent} %</span>
      </div>
    )
  }
  if (update.step === 'download') {
    return (
      <Button variant="primary" size={compact ? 'sm' : undefined} disabled={busy} onClick={() => run(downloadUpdate)} data-testid="update-gate-download">
        <Download className="size-3.5" /> Download update
      </Button>
    )
  }
  return (
    <Button variant="primary" size={compact ? 'sm' : undefined} disabled={busy} onClick={() => run(installUpdate)} data-testid="update-gate-restart">
      Restart to update
    </Button>
  )
}

const NEXT: Record<RequiredUpdate['step'], string> = {
  download: 'Automatic updates are off, so it hasn’t downloaded yet.',
  downloading: 'It’s downloading. Restart when it’s done; it takes a few seconds.',
  restart: 'It’s downloaded. CrankHog quits, installs it and opens again.',
}

/** The full panel: on the Ride page in the picker's place, and over the Community pages. */
export function UpdateGate({ what, update }: { what: Gated; update: RequiredUpdate }) {
  return (
    <section className="rounded-2xl border border-accent/40 bg-accent/5 p-5" aria-labelledby="update-gate-title" data-testid="update-gate">
      <h2 id="update-gate-title" className="font-display text-xl font-bold">
        {TITLE[what]}
      </h2>
      <p className="mt-1 max-w-prose text-sm text-ink-dim">
        CrankHog {update.version} is out. New rides and Community wait for it, so everyone’s app counts rides, race lines and Hogbucks the same way.
      </p>
      <p className="mt-1 max-w-prose text-sm text-ink-dim" aria-live="polite">
        {NEXT[update.step]}
      </p>
      <div className="mt-4">
        <Step update={update} />
      </div>
    </section>
  )
}

/** In the free ride's start button's place: the trainer still shows live, but recording waits for the update. */
export function UpdateGateBar({ update }: { update: RequiredUpdate }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/40 bg-accent/5 px-4 py-3 md:px-5" data-testid="update-gate">
      <div className="text-sm">
        <span className="font-semibold">Update to ride. </span>
        <span className="text-ink-dim">
          CrankHog {update.version} is out, and recording waits for it.{update.step === 'downloading' && ' Restart when it’s downloaded.'}
        </span>
      </div>
      <Step update={update} compact />
    </div>
  )
}

/**
 * The page, or the update every Community page waits for. Checks for a new version on the way in when it's due.
 * Never while a ride records: the update can't install until it ends.
 */
export function CommunityUpdateGate({ children }: { children: ReactNode }) {
  const community = useRouterState({ select: (s) => s.location.pathname.startsWith('/community') })
  const update = useRequiredUpdate({ check: community })
  if (!community || !update) return children
  return (
    <div className="mx-auto max-w-3xl px-4 pb-12 pt-6 md:px-8 md:pt-14">
      <UpdateGate what="community" update={update} />
    </div>
  )
}
