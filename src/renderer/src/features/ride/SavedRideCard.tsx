import { useState, type ReactNode } from 'react'
import { CheckCircle2, Copy, ExternalLink, FolderOpen, X } from 'lucide-react'
import { kcalShown } from '@core/metrics/energy'
import { uploadSkipText } from '@core/ride/upload-policy'
import { EVEREST_ID } from '@core/wardrobe'
import type { SavedMoment } from '../../moments/store'
import { JourneyFinishCard, SavedJourneyLine } from '../journeys/JourneyCards'
import { ClimbLogCard } from '../journeys/ClimbLogCard'
import { bridge } from '../../platform/bridge'
import { rideStore, useRide } from '../../stores/ride'
import { Button } from '../../ui/Button'
import { FailsQuietly } from '../../ui/FailsQuietly'
import { formatDuration } from '../../ui/format'
import { RideLevelsLine } from '../progression/RideLevels'
import { useUpload } from '../history/use-upload'
import { WardrobeUnlocksLine } from '../wardrobe/WardrobeUnlocksLine'
import { HogbucksLine } from '../hogbucks/HogbucksLine'
import { GameRideLine } from '@game/ui'
import { WhoWatched } from '../watch/WhoWatched'
import { SendMomentToCrew } from '../community/crew/SendMomentToCrew'
import { PostCrankClarity } from './clarity/PostCrankClarity'
import { GARMIN_IMPORT_URL } from '@core/support/garmin-import'

/** The finish screen, shown after a ride is saved: the rider on the couch, the headline numbers and what happened to the file. */
export function SavedRideCard() {
  const saved = useRide((s) => s.lastSaved)
  const error = useRide((s) => s.error)
  if (error) {
    return (
      <div className="flex items-center justify-between rounded-2xl border border-bad/40 bg-bad/10 px-5 py-3 text-sm">
        {error}
        <Button size="iconSm" variant="ghost" aria-label="Dismiss" onClick={() => rideStore.setState({ error: null })}>
          <X className="size-4" />
        </Button>
      </div>
    )
  }
  if (!saved) return null
  const s = saved.summary
  const kcal = kcalShown(s.kj, s.avgPower !== null)
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-panel" data-testid="saved-ride">
      <div className="flex items-start justify-between gap-4 px-5 py-3">
        <div className="flex min-w-0 items-center gap-2 font-semibold">
          <CheckCircle2 className="size-4 shrink-0 text-good" /> Saved “{s.name}”{s.recovered ? ' (recovered)' : ''}
        </div>
        <Button size="iconSm" variant="ghost" aria-label="Dismiss" onClick={() => rideStore.setState({ lastSaved: null })}>
          <X className="size-4" />
        </Button>
      </div>
      <FailsQuietly onFail={() => {}}>
        <PostCrankClarity key={s.id} ride={s} />
      </FailsQuietly>
      <dl className="flex flex-wrap gap-x-10 gap-y-3 border-b border-line px-5 py-4">
        <Stat label="Moving" value={formatDuration(s.movingS)} />
        {s.np !== null && <Stat label="NP" value={s.np} unit="W" />}
        {s.tss !== null && <Stat label="TSS" value={Math.round(s.tss)} />}
        <Stat label="Work" value={Math.round(s.kj).toLocaleString()} unit="kJ">
          {kcal !== null && (
            <span className="ml-2 text-sm font-normal text-ink-dim" data-testid="saved-ride-kcal" title="An estimate: about 1 kcal for each kJ of work">
              {kcal} kcal
            </span>
          )}
        </Stat>
        {s.avgHr !== null && <Stat label="Heart rate" value={s.avgHr} unit="avg" />}
      </dl>
      <div className="px-5 pb-4 pt-3">
        {s.simulated && <p className="text-sm text-accent">Simulated: not uploaded or counted in fitness or levels.</p>}
        {!s.simulated && <RideLevelsLine rideId={s.id} />}
        {!s.simulated && <WardrobeUnlocksLine rideId={s.id} />}
        {!s.simulated && <HogbucksLine rideId={s.id} />}
        {!s.simulated && <GameRideLine rideId={s.id} />}
        <WhoWatched rideId={s.id} />
        {/* a mountain's own card says where the ride went, better than a list of places */}
        {saved.journey && saved.journey.courseId !== EVEREST_ID && <SavedJourneyLine j={saved.journey} />}
        <ClimbLogCard ride={s} className="mt-3" />
        {uploadSkipText(saved.stravaSkip) && (
          <p className="mt-2 text-sm text-ink-dim" data-testid="strava-skip">
            {uploadSkipText(saved.stravaSkip)}
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          {saved.fitPath && (
            <Button size="sm" onClick={() => void bridge().invoke('files.reveal', { path: saved.fitPath! })}>
              {/* the web and iPhone apps save (or share) the file, labelled as on the ride's page; the Mac shows it in Finder */}
              <FolderOpen className="size-3.5" /> {__CRANKHOG_WEB__ ? 'FIT file' : 'Show FIT file'}
            </Button>
          )}
          {/* beside the file it's for: Garmin takes no uploads from apps, so the rider imports the FIT file on Garmin Connect's page */}
          {saved.fitPath && !s.simulated && (
            <Button size="sm" onClick={() => void bridge().invoke('files.openUrl', { url: GARMIN_IMPORT_URL })}>
              <ExternalLink className="size-3.5" /> Garmin Connect import
            </Button>
          )}
          {!saved.uploads.includes('strava') && !s.simulated && (
            <Button size="sm" variant="ghost" onClick={() => void bridge().invoke('files.openUrl', { url: 'https://www.strava.com/upload/select' })}>
              <ExternalLink className="size-3.5" /> Upload to Strava manually
            </Button>
          )}
          {saved.uploads.length > 0 && <span className="self-center text-xs text-ink-dim">Queued for {saved.uploads.join(' + ')} upload.</span>}
        </div>
        {saved.finishedJourney && <JourneyFinishCard journey={saved.finishedJourney} />}
        {saved.moments && saved.moments.length > 0 && <Moments rideId={s.id} moments={saved.moments} />}
      </div>
    </div>
  )
}

/** One of the ride's headline numbers. */
function Stat({ label, value, unit, children }: { label: string; value: string | number; unit?: string; children?: ReactNode }) {
  return (
    <div>
      <dt className="eyebrow text-ink-faint">{label}</dt>
      <dd className="mt-0.5 font-display text-3xl font-semibold leading-tight tabular">
        {value}
        {unit && <span className="ml-1 text-base text-ink-dim">{unit}</span>}
        {children}
      </dd>
    </div>
  )
}

const MOMENT_LABEL = { summit: 'At the top', step: 'The Hillary Step', ladder: 'Over a ladder', hard: 'Hardest effort', coach: 'Coach' } as const

/** The ride's pictures, ready to paste into the Strava post (Strava's API can't attach photos). */
function Moments({ rideId, moments }: { rideId: string; moments: SavedMoment[] }) {
  const activityId = useStravaActivity(rideId)
  const [copied, setCopied] = useState<string | null>(null)
  const copy = async (m: SavedMoment) => {
    const { ok } = await bridge().invoke('files.copyImage', { path: m.path })
    setCopied(ok ? m.path : null)
  }
  return (
    <div className="mt-4 border-t border-good/20 pt-3" data-testid="ride-moments">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="text-sm font-semibold">Moments for your Strava post</div>
        {activityId && (
          // Strava's brand guidelines: a link back to Strava says "View on Strava", in bold
          <Button size="sm" variant="ghost" className="font-bold" onClick={() => void bridge().invoke('files.openUrl', { url: `https://www.strava.com/activities/${activityId}` })}>
            <ExternalLink className="size-3.5" /> View on Strava
          </Button>
        )}
      </div>
      <p className="mt-0.5 text-xs text-ink-dim">Strava doesn't let apps add photos, so copy one here and paste it into the post.</p>
      <div className="mt-3 flex flex-wrap gap-4">
        {moments.map((m) => (
          <figure key={m.path} className="w-60">
            <img src={m.url} alt={`${MOMENT_LABEL[m.kind]}: ${m.caption}`} className="aspect-video w-full rounded-lg border border-line object-cover object-top" />
            <figcaption className="mt-1.5 text-xs text-ink-dim">
              {m.kind === 'coach' && <b className="text-ink">Coach · </b>}
              {m.caption}
            </figcaption>
            <div className="mt-1.5 flex gap-1.5">
              <Button size="sm" onClick={() => void copy(m)} data-testid={`copy-moment-${m.kind}`}>
                <Copy className="size-3.5" /> {copied === m.path ? 'Copied' : 'Copy'}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => void bridge().invoke('files.reveal', { path: m.path })}>
                <FolderOpen className="size-3.5" /> Show
              </Button>
            </div>
            {/* a coach moment can carry a caricature coach's photo head, which the iPhone build leaves out: not for crews */}
            {m.kind !== 'coach' && (
              <div className="mt-1">
                <SendMomentToCrew url={m.url} caption={m.caption} />
              </div>
            )}
          </figure>
        ))}
      </div>
    </div>
  )
}

/** The Strava activity this ride became, once its upload finishes. */
function useStravaActivity(rideId: string): string | null {
  const item = useUpload(rideId, 'strava')
  return item?.status === 'done' ? (item.activityId ?? null) : null
}
