// Where a crew's link lands in the web app (/community/join/<code>, from the
// site's join page). The code is kept first (before the terms, before signing
// in), then the rider says whether to join: a link opened by accident, or
// posted somewhere, never puts anyone in a crew by itself.
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from '@tanstack/react-router'
import { ArrowLeft, LogIn } from 'lucide-react'
import { crewCodeFrom, formatCrewCode } from '@core/community/crew-code'
import { useCloud } from '../../cloud/runtime'
import { community } from '../../community/client'
import { forgetJoinCode, keepJoinCode } from '../../community/crew-join'
import { refreshCommunity } from '../../community/runtime'
import { Button } from '../../ui/Button'
import { Empty } from './shared'
import { TermsGate } from './TermsGate'

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e))

function Back() {
  return (
    <Button asChild size="sm" variant="ghost" className="-ml-2">
      <Link to="/community" search={{ tab: 'crews' }}>
        <ArrowLeft className="size-3.5" /> Crews
      </Link>
    </Button>
  )
}

export function JoinCrewPage() {
  const { code: typed } = useParams({ from: '/community/join/$code' })
  const code = crewCodeFrom(typed)
  // kept before anything else: a new rider meets the terms and the sign-in first, and comes back to it under Crews
  useEffect(() => {
    if (code) keepJoinCode(code)
  }, [code])
  return (
    <TermsGate back={<Back />}>
      <JoinCrew code={code} />
    </TermsGate>
  )
}

function JoinCrew({ code }: { code: string | null }) {
  const status = useCloud((s) => s.status)
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  // the cloud's first answer takes a moment; one that never comes says so
  const [waited, setWaited] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setWaited(true), 8000)
    return () => clearTimeout(t)
  }, [])

  const join = async () => {
    if (!code) return
    setBusy(true)
    setMsg(null)
    try {
      const id = await community.joinCrewByCode(code)
      forgetJoinCode()
      void refreshCommunity()
      void navigate({ to: '/community/crew/$crewId', params: { crewId: id }, replace: true })
    } catch (e) {
      // a code that didn't work isn't kept for the Crews tab either
      forgetJoinCode()
      setMsg(errorText(e))
    } finally {
      setBusy(false)
    }
  }

  const body = !code ? (
    <Empty title="That isn’t a crew’s link">Check it with whoever sent it, or ask them for the crew’s code.</Empty>
  ) : !status.available ? (
    waited ? (
      <Empty title="Couldn’t reach CrankHog’s cloud">Check the connection and open the link again. The code waits for you under Crews → Join with a code.</Empty>
    ) : (
      <div className="py-16 text-center text-sm text-ink-dim">Loading…</div>
    )
  ) : !status.signedIn ? (
    <Empty title={`Join crew ${formatCrewCode(code)}`}>
      Sign in to CrankHog first, in Settings → Account. The code waits for you under Crews → Join with a code.
      <div className="mt-3">
        <Button asChild size="md" variant="primary">
          <Link to="/settings" search={{ tab: 'account' }}>
            Sign in
          </Link>
        </Button>
      </div>
    </Empty>
  ) : msg ? (
    <Empty title="Couldn’t join the crew">{msg}</Empty>
  ) : (
    <Empty title={`Join crew ${formatCrewCode(code)}?`}>
      Someone sent you this crew’s link. Crew-mates see your name, photo, avatar, weekly totals and hours, and what you post there; friends of yours see your rides as they always do.
      <div className="mt-3">
        <Button size="md" variant="primary" className="pointer-coarse:min-h-11" disabled={busy} onClick={() => void join()} data-testid="crew-join-confirm">
          <LogIn className="size-4" /> Join the crew
        </Button>
      </div>
    </Empty>
  )
  return (
    // below the window's drag strip (AppShell)
    <div className="mx-auto max-w-5xl px-4 pb-12 pt-12 md:px-8 md:pt-14">
      <Back />
      <div className="mt-4">{body}</div>
    </div>
  )
}
