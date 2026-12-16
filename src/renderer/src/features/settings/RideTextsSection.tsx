// Settings → Community → Texts when friends ride (core/community/ride-texts.ts):
// a mobile number, proven with a code texted to it, gets a text when a friend
// starts riding. Shown only while signed in and once CrankHog's server sends
// texts (the texts function says so). The number goes up once and only its last
// four digits ever come back.
import { useEffect, useState } from 'react'
import { NO_RIDE_TEXTS, numberWords, phoneE164, type RideTexts } from '@core/community/ride-texts'
import { community } from '../../community/client'
import { useCloud } from '../../cloud/runtime'
import { useSettings } from '../../stores/settings'
import { Button } from '../../ui/Button'
import { Field, Input, Section, Switch } from '../../ui/form'

const zone = (): string | null => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null
  } catch {
    return null
  }
}

const sayError = (e: unknown) => (e instanceof Error && e.message ? e.message : 'That didn’t work. Try again in a minute.')

export function RideTextsSection() {
  const signedIn = useCloud((s) => s.status.signedIn)
  const shareRides = useSettings((s) => s.community.shareRides)
  const [available, setAvailable] = useState(false)
  const [texts, setTexts] = useState<RideTexts>(NO_RIDE_TEXTS)
  const [typed, setTyped] = useState('')
  const [code, setCode] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!signedIn) return
    let live = true
    void community
      .rideTextsAvailable()
      .then(async (ok) => {
        if (!live || !ok) return
        const mine = await community.rideTexts()
        if (!live) return
        setAvailable(true)
        setTexts(mine)
        setCodeSent(mine.codeWaiting && !mine.verified)
      })
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [signedIn])

  if (!signedIn || !available) return null

  const run = async (work: () => Promise<RideTexts | void>) => {
    setBusy(true)
    setError(null)
    try {
      const next = await work()
      if (next) setTexts(next)
    } catch (e) {
      setError(sayError(e))
    } finally {
      setBusy(false)
    }
  }

  const phone = phoneE164(typed)
  const sendCode = () =>
    run(async () => {
      if (!phone) throw new Error('Type your mobile number with its area code.')
      await community.rideTextsCode(phone)
      setCodeSent(true)
      setCode('')
    })
  const checkCode = () =>
    run(async () => {
      const next = await community.rideTextsVerify(code.trim(), zone())
      setCodeSent(false)
      setTyped('')
      return next
    })

  return (
    <Section
      title="Texts when friends ride"
      description="Get a text when a friend starts riding, so you can jump on and ride with them or watch. Never between 9 PM and 7 AM your time, at most one about the same friend every 6 hours, and 10 a day. Your number goes only to Twilio, which sends the texts, and friends never see it. Reply STOP to any text to stop them."
    >
      {texts.verified ? (
        <>
          <Field
            label="Text me when friends ride"
            hint={texts.stopped ? 'You replied STOP. Text START to CrankHog’s number, then turn this on.' : `To ${numberWords(texts.phoneEnd ?? '')}.`}
          >
            <Switch checked={texts.on} disabled={busy} onChange={(v) => void run(() => community.rideTextsSet(v, null, zone()))} label={texts.on ? 'On' : 'Off'} />
          </Field>
          <Field label="Your number" hint="Forgetting it turns these texts off. You can add a number again any time.">
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => void run(() => community.rideTextsForget())}>
              Forget my number
            </Button>
          </Field>
        </>
      ) : (
        <Field label="Your mobile number" hint="We’ll text you a code to check it’s yours. US and Canadian numbers for now.">
          <div className="flex gap-2">
            <Input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={typed}
              onChange={(e) => setTyped(e.target.value.slice(0, 24))}
              onKeyDown={(e) => e.key === 'Enter' && void sendCode()}
              placeholder="(555) 234-5678"
              aria-label="Mobile number"
            />
            <Button size="md" variant={codeSent ? 'secondary' : 'primary'} disabled={busy || !phone} onClick={() => void sendCode()}>
              {codeSent ? 'Send again' : 'Text me a code'}
            </Button>
          </div>
          {codeSent && (
            <div className="mt-2 flex gap-2">
              <Input
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                onKeyDown={(e) => e.key === 'Enter' && code.length === 6 && void checkCode()}
                placeholder="6-digit code"
                aria-label="Code"
              />
              <Button size="md" variant="primary" disabled={busy || code.length !== 6} onClick={() => void checkCode()}>
                Check
              </Button>
            </div>
          )}
        </Field>
      )}
      <Field label="Text my friends when I start" hint={shareRides ? 'Friends who asked for texts get one when you start riding. Off: they never get one about you.' : 'Needs Share my rides with friends on.'}>
        <Switch
          checked={texts.tellFriends && shareRides}
          disabled={busy || !shareRides}
          onChange={(v) => void run(() => community.rideTextsSet(null, v, zone()))}
          label={texts.tellFriends && shareRides ? 'On' : 'Off'}
        />
      </Field>
      {error && (
        <p className="py-2 text-sm text-bad" role="alert">
          {error}
        </p>
      )}
    </Section>
  )
}
