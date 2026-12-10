import { useEffect, useState } from 'react'
import type { ErrorComponentProps } from '@tanstack/react-router'
import { isChunkLoadError, type StaleBuildStep } from '@core/web/stale-build'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { useRide } from '../stores/ride'
import { missingChunkStep, reloadForNewBuild, reloadingForNewBuild, staleBuildHost } from './stale-build'

const WORDS: Record<Exclude<StaleBuildStep, 'reload'> | 'broke', { heading: string; body: string }> = {
  riding: {
    heading: 'CrankHog has a new version',
    body: 'Part of this page belongs to it, so the page needs a reload. Your ride is still recording: reload once it’s saved.',
  },
  offline: {
    heading: 'Part of this page didn’t load',
    body: 'You’re offline, and this part isn’t kept on this device yet. Reload once you’re back online.',
  },
  offer: {
    heading: 'Part of this page didn’t load',
    body: 'CrankHog may have a new version since this page opened. Reload the page to get it.',
  },
  broke: {
    heading: 'This page stopped working',
    body: 'Reload the page to start it again.',
  },
}

/**
 * The router's error screen, for every page. A code file a deploy removed reloads the web app once for the new
 * build (`stale-build.ts`); otherwise, and for anything else that breaks a page, it says what happened and offers
 * a reload. Without it, TanStack Router's own "Something went wrong!" took over.
 */
export function RouteError({ error }: ErrorComponentProps) {
  // decided once, as the screen comes up: the reload itself waits for the effect
  const [step] = useState<StaleBuildStep | null>(() => (isChunkLoadError(error) ? missingChunkStep() : null))
  const riding = useRide((s) => s.active || s.saving)

  useEffect(() => {
    if (step === 'reload') reloadForNewBuild()
  }, [step])

  // on the way out: what broke as the page left (a part that came back empty) needn't show
  if (step === 'reload' || reloadingForNewBuild()) {
    return <div className="p-8 text-sm text-ink-dim" role="status" data-testid="route-error-reloading">Loading the new version…</div>
  }

  // once the ride that held it is saved, the reload is just the ordinary offer
  const shown = step === 'riding' && !riding ? 'offer' : (step ?? 'broke')
  const words = WORDS[shown]
  const detail = step === null && error instanceof Error ? error.message : null
  return (
    <div className="mx-auto w-full max-w-lg px-4 py-12" data-testid="route-error" data-step={shown}>
      <Card className="p-6">
        <h1 className="font-display text-xl font-semibold">{words.heading}</h1>
        <p className="mt-2 text-sm text-ink-dim">{words.body}</p>
        {step === null && riding && <p className="mt-2 text-sm text-ink-dim">Your ride is still recording: reload once it’s saved.</p>}
        {detail && <p className="mt-3 break-words font-mono text-xs text-ink-faint">{detail}</p>}
        <Button variant="primary" className="mt-5" onClick={() => staleBuildHost.reload()}>
          Reload page
        </Button>
      </Card>
    </div>
  )
}
