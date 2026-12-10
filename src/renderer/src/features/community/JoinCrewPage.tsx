// Where a crew's link lands in the web app (/community/join/<code>, from the
// site's join page): signed in, it joins the crew and opens it; signed out, it
// keeps the code for the Crews tab's "Join with a code" and says to sign in.
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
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
  return (
    <TermsGate back={<Back />}>
      <JoinCrew />
    </TermsGate>
  )
}

function JoinCrew() {
  const { code: typed } = useParams({ from: '/community/join/$code' })
  const code = crewCodeFrom(typed)
  const signedIn = useCloud((s) => s.status.signedIn)
  const navigate = useNavigate()
  const [msg, setMsg] = useState<string | null>(null)

  useEffect(() => {
    if (!code) return
    if (!signedIn) {
      keepJoinCode(code)
      return
    }
    let live = true
    community.joinCrewByCode(code).then(
      (id) => {
        if (!live) return
        forgetJoinCode()
        void refreshCommunity()
        void navigate({ to: '/community/crew/$crewId', params: { crewId: id }, replace: true })
      },
      (e: unknown) => live && setMsg(errorText(e)),
    )
    return () => {
      live = false
    }
  }, [code, signedIn, navigate])

  const body = !code ? (
    <Empty title="That isn’t a crew’s link">Check it with whoever sent it, or ask them for the crew’s code.</Empty>
  ) : !signedIn ? (
    <Empty title={`Join crew ${formatCrewCode(code)}`}>
      Sign in to CrankHog first, in Settings → Account; the code waits for you under Crews → Join with a code.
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
    <div className="py-16 text-center text-sm text-ink-dim" data-testid="crew-joining">
      Joining the crew…
    </div>
  )
  return (
    // below the window's drag strip (AppShell)
    <div className="mx-auto max-w-5xl px-4 pb-12 pt-12 md:px-8 md:pt-14">
      <Back />
      <div className="mt-4">{body}</div>
    </div>
  )
}
