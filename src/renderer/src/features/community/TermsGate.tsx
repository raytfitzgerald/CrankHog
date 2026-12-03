import { useState, type ReactNode } from 'react'
import { ExternalLink } from 'lucide-react'
import { agreedToTerms, COMMUNITY_TERMS, COMMUNITY_TERMS_VERSION } from '@core/community/safety'
import { TERMS_URL } from '@core/support/contact'
import { community } from '../../community/client'
import { publishNow } from '../../community/runtime'
import { bridge } from '../../platform/bridge'
import { patchSettings, settingsStore, useSettings } from '../../stores/settings'
import { Button } from '../../ui/Button'

/**
 * Community until the rider agrees to its terms: the terms. Asked once, and
 * again when they change (COMMUNITY_TERMS_VERSION). Nothing of the rider's goes
 * to friends before they agree (community/runtime.ts).
 */
export function TermsGate({ children }: { children: ReactNode }) {
  const agreed = useSettings((s) => s.community.termsAgreed)
  return agreedToTerms(agreed) ? <>{children}</> : <CommunityTerms />
}

function CommunityTerms() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const agree = async () => {
    setBusy(true)
    setError(null)
    try {
      await patchSettings({ community: { ...settingsStore.getState().community, termsAgreed: COMMUNITY_TERMS_VERSION } })
      // the cloud keeps when each rider agreed; Community works on if it can't be reached just now
      await community.agreeToTerms(COMMUNITY_TERMS_VERSION).catch(() => undefined)
      await publishNow().catch(() => undefined)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="mx-auto max-w-2xl rounded-2xl border border-line bg-panel p-5 md:p-7" data-testid="community-terms">
      <div className="eyebrow">Before you start</div>
      <h2 className="mt-1 font-display text-2xl font-bold">Community terms</h2>
      <p className="mt-2 text-sm text-ink-dim">Community is for riders who know each other. Agree to these before you add friends, share your rides or comment.</p>
      <ul className="mt-5 space-y-3">
        {COMMUNITY_TERMS.map((t) => (
          <li key={t} className="flex gap-3 text-sm">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden />
            <span>{t}</span>
          </li>
        ))}
      </ul>
      <button type="button" className="mt-5 inline-flex items-center gap-1 text-sm text-accent underline underline-offset-2" onClick={() => void bridge().invoke('files.openUrl', { url: TERMS_URL })}>
        Read the full terms <ExternalLink className="size-3.5" />
      </button>
      {error && (
        <p className="mt-4 text-sm text-bad" role="alert">
          {error}
        </p>
      )}
      <div className="mt-6 flex flex-wrap gap-2">
        <Button variant="primary" disabled={busy} onClick={() => void agree()} data-testid="agree-terms">
          I agree
        </Button>
      </div>
    </section>
  )
}
