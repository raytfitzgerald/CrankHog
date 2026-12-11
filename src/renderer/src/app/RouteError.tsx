import { useState } from 'react'
import { useRouter, type ErrorComponentProps } from '@tanstack/react-router'
import { isChunkLoadError, rideHold, type RideHold, type StaleBuildStep } from '@core/web/stale-build'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { useRide } from '../stores/ride'
import { missingChunkStep, reloadByHand, reloadForNewBuild, reloadingForNewBuild, staleBuildHost } from './stale-build'

/** What the screen is about: a step for a code file that didn't load, or `broke` for anything else. */
type Shown = Exclude<StaleBuildStep, 'reload'> | 'broke'

/** Why to wait before reloading, and when to: `reload` is the words for it where the screen shows. */
const HELD: Record<RideHold, (reload: string) => string> = {
  riding: (reload) => `Your ride is still recording: ${reload} once it’s saved.`,
  'ftp-choice': (reload) => `Your FTP test’s result is waiting on the Ride page: choose which FTP to keep, then ${reload}.`,
}

/**
 * The screen's words. The web app's files come from a server a deploy changes, so a missing one there is most likely
 * a new version; the Mac and iPhone apps carry theirs, so there it's a fault, and the reload is CrankHog's, not a
 * page's. While a reload would lose something (`RideHold`), the words say so instead of offering it.
 */
function routeErrorWords({ served, shown, hold }: { served: boolean; shown: Shown; hold: RideHold | null }): { heading: string; body: string } {
  const held = hold ? HELD[hold](served ? 'reload' : 'reload CrankHog') : null
  if (shown === 'broke') return { heading: 'This page stopped working', body: held ?? (served ? 'Reload the page to start it again.' : 'Reload CrankHog to start it again.') }
  if (!served) return { heading: 'Part of CrankHog didn’t load', body: held ?? 'Reload CrankHog to try again. If it keeps happening, close CrankHog and open it again.' }
  if ((shown === 'riding' || shown === 'ftp-choice') && held) {
    return { heading: 'CrankHog has a new version', body: `Part of this page needs it, and getting it means reloading the page. ${held}` }
  }
  if (shown === 'offline') return { heading: 'Part of this page didn’t load', body: `You’re offline, and this part isn’t kept on this device yet. ${held ?? 'Reload once you’re back online.'}` }
  return { heading: 'Part of this page didn’t load', body: `CrankHog may have a new version since this page opened. ${held ?? 'Reload the page to get it.'}` }
}

/**
 * The router's error screen, for every page. A code file a deploy removed reloads the web app once for the new
 * build (`stale-build.ts`); otherwise, and for anything else that breaks a page, it says what happened and offers
 * a reload, except while a ride records or an FTP choice waits (`rideHold`): then it takes the rider back to the
 * Ride page instead. Without it, TanStack Router's own "Something went wrong!" took over.
 */
export function RouteError({ error, reset }: ErrorComponentProps) {
  // decided once, as the screen comes up, and the reload started there and then (rendered twice, it's already
  // reloading): a mark that couldn't be written after all means no reload, so the offer from the start
  const [step] = useState<StaleBuildStep | null>(() => {
    if (!isChunkLoadError(error)) return null
    const s = missingChunkStep()
    return s === 'reload' && !reloadForNewBuild() ? 'offer' : s
  })
  const hold = useRide(rideHold)
  const router = useRouter({ warn: false })

  // on the way out: what broke as the page left (a part that came back empty) needn't show
  if (step === 'reload' || reloadingForNewBuild()) {
    return <div className="p-8 text-sm text-ink-dim" role="status" data-testid="route-error-reloading">Loading the new version…</div>
  }

  const served = staleBuildHost.served()
  // once the ride or the choice that held it is done, the reload is just the ordinary offer
  const shown: Shown = step === null ? 'broke' : (step === 'riding' || step === 'ftp-choice') && !hold ? 'offer' : step
  const words = routeErrorWords({ served, shown, hold })
  const detail = step === null && error instanceof Error ? error.message : null
  // the Ride page holds what a reload would lose; if it's the page that broke, it gets another go
  const toRide = () => void Promise.resolve(router?.navigate({ to: '/ride' }))
    .catch(() => undefined)
    .finally(reset)
  return (
    <div className="mx-auto w-full max-w-lg px-4 py-12" data-testid="route-error" data-step={shown}>
      <Card className="p-6">
        <h1 className="font-display text-xl font-semibold">{words.heading}</h1>
        <p className="mt-2 text-sm text-ink-dim">{words.body}</p>
        {detail && <p className="mt-3 break-words font-mono text-xs text-ink-faint">{detail}</p>}
        {hold ? (
          <Button variant="primary" className="mt-5" onClick={toRide}>
            {hold === 'riding' ? 'Back to your ride' : 'See your FTP result'}
          </Button>
        ) : (
          <Button variant="primary" className="mt-5" onClick={() => reloadByHand()}>
            {served ? 'Reload page' : 'Reload CrankHog'}
          </Button>
        )}
      </Card>
    </div>
  )
}
