// Getting people into a crew, from any tab: the crew's link (and its code, for
// the Mac and iPhone apps), which anyone in the crew passes on and gets anyone
// signed in straight in; or asking a friend, who answers in the Inbox. The
// captain can make a new link, and the old one stops working
// (supabase/migrations/*_crew_captains.sql).
import { useEffect, useRef, useState } from 'react'
import { Check, Copy, RefreshCw, Share2, UserPlus } from 'lucide-react'
import type { Crew } from '@cloud/community'
import { crewJoinLink, formatCrewCode } from '@core/community/crew-code'
import { community } from '../../../community/client'
import { isNative } from '../../../platform/native'
import { useReducedMotion } from '../../../ui/use-reduced-motion'
import { Button } from '../../../ui/Button'
import { Input, Select } from '../../../ui/form'

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e))

/** `focusKey` changes each time someone asks for the panel (it's brought into view and focused again, open or not). */
export function AddPeople({
  crew,
  captain,
  friends,
  onAsked,
  focusKey = 0,
}: {
  crew: Crew
  captain: boolean
  friends: readonly { userId: string; name: string }[]
  onAsked: () => void
  focusKey?: number
}) {
  const [code, setCode] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [friend, setFriend] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const panel = useRef<HTMLDivElement | null>(null)
  const reduced = useReducedMotion()

  // asked for from the foot of a long tab too: brought into view, with the focus on it, each time
  useEffect(() => {
    panel.current?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' })
    panel.current?.focus({ preventScroll: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey])
  // "Copied" for a moment
  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 3000)
    return () => clearTimeout(t)
  }, [copied])

  useEffect(() => {
    let live = true
    community
      .crewCode(crew.id)
      .then((c) => live && setCode(c))
      .catch((e: unknown) => live && setMsg(errorText(e)))
    return () => {
      live = false
    }
  }, [crew.id])

  const run = async (fn: () => Promise<void>) => {
    setBusy(true)
    setMsg(null)
    try {
      await fn()
    } catch (e) {
      setMsg(errorText(e))
    } finally {
      setBusy(false)
    }
  }
  const link = code ? crewJoinLink(code) : null
  const copy = async () => {
    if (!link) return
    // the iPhone: the share sheet (Messages, Mail, a copy). Closing it is the rider's choice, not a failure; the
    // clipboard is only for a device with no share sheet
    if (isNative()) {
      const { Share } = await import('@capacitor/share')
      const can = await Share.canShare().then(
        (r) => r.value,
        () => false,
      )
      if (can) {
        await Share.share({ title: crew.name, text: `Join ${crew.name} on CrankHog`, url: link }).catch(() => undefined)
        return
      }
    }
    try {
      if (!navigator.clipboard?.writeText) throw new Error('no clipboard')
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      setMsg('Couldn’t copy it: select the link and copy it yourself.')
    }
  }

  return (
    <div ref={panel} tabIndex={-1} role="region" aria-label="Add people" className="mb-4 space-y-4 rounded-2xl border border-line bg-panel p-4 outline-none" data-testid="crew-add-people">
      <div className="space-y-2">
        <div className="font-semibold">Send them the crew’s link</div>
        <p className="text-sm text-ink-dim">Anyone signed in to CrankHog can join with it, up to twenty of you. Friends or not: crew-mates who aren’t friends see what’s on the crew page (names, photos, avatars, weekly totals, posts and race predictions), never each other’s rides.</p>
        <div className="flex flex-wrap gap-2">
          <Input readOnly value={link ?? 'Loading…'} onFocus={(e) => e.currentTarget.select()} aria-label="The crew’s link" className="min-w-0 flex-1 font-mono text-xs" data-testid="crew-link" />
          <Button size="md" variant="primary" disabled={!link} onClick={() => void copy()} data-testid="crew-link-copy">
            {isNative() ? <Share2 className="size-4" /> : copied ? <Check className="size-4" /> : <Copy className="size-4" />} {isNative() ? 'Share link' : copied ? 'Copied' : 'Copy link'}
          </Button>
        </div>
        <span className="sr-only" role="status" aria-live="polite">
          {copied ? 'The link is copied' : ''}
        </span>
        {code && (
          <p className="text-sm text-ink-dim">
            Or the code <span className="font-display font-semibold tracking-wider text-ink" data-testid="crew-code">{formatCrewCode(code)}</span>, under Crews → Join with a code in the Mac or iPhone app.
          </p>
        )}
        {captain &&
          (resetting ? (
            <div className="flex flex-wrap items-center gap-2 text-sm pointer-coarse:[&_button]:min-h-11" role="alertdialog">
              <span className="flex-1">Make a new link? The old link and code stop working; everyone in the crew stays in.</span>
              <Button
                size="sm"
                variant="danger"
                autoFocus
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    setCode(await community.resetCrewCode(crew.id))
                    setCopied(false)
                    setResetting(false)
                  })
                }
              >
                Make a new link
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setResetting(false)}>
                Keep it
              </Button>
            </div>
          ) : (
            <Button size="sm" variant="ghost" className="pointer-coarse:min-h-11" onClick={() => setResetting(true)} data-testid="crew-link-reset">
              <RefreshCw className="size-3.5" /> New link
            </Button>
          ))}
      </div>

      <div className="space-y-2 border-t border-line pt-4">
        <div className="font-semibold">Or ask a friend in</div>
        {friends.length === 0 ? (
          <p className="text-sm text-ink-dim">All your friends are in already, or asked.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Select value={friend} onChange={(e) => setFriend(e.target.value)} aria-label="Friend" className="w-auto min-w-48">
              <option value="">Choose a friend</option>
              {friends.map((f) => (
                <option key={f.userId} value={f.userId}>
                  {f.name}
                </option>
              ))}
            </Select>
            <Button
              size="md"
              variant="ghost"
              disabled={busy || !friend}
              onClick={() =>
                void run(async () => {
                  const r = await community.inviteToCrew(crew.id, friend)
                  if (r === 'full') throw new Error('The crew is full: twenty is the most.')
                  setFriend('')
                  onAsked()
                })
              }
              data-testid="crew-invite-send"
            >
              <UserPlus className="size-4" /> Ask them in
            </Button>
          </div>
        )}
      </div>
      {msg && (
        <p className="text-sm text-bad" role="alert">
          {msg}
        </p>
      )}
    </div>
  )
}
