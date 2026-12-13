import { useEffect, useRef, useState } from 'react'
import { Send } from 'lucide-react'
import { COMPLIMENT_GAP_MS, COMPLIMENT_WAIT, readTrayPrices, sendCost, sendProblem, TIP_MAX, TIP_MIN, TRAY, trayShows, type TrayId, type TrayItem } from '@core/hogbucks/tray'
import { TRAY_ICONS } from '@core/hogbucks/tray-icons'
import type { PixelBlock } from '@core/pixel-road/raster'
import { sendFromTray, useWatchView } from '../../community/watch-view'
import { hogbucksCloud } from '../../hogbucks/client'
import { tapKey } from '../../hogbucks/shop'
import { hogbucksStore, useHogbucks } from '../../hogbucks/store'
import { Button } from '../../ui/Button'
import { cn } from '../../ui/cn'
import { HogAmount } from '../hogbucks/HogCoin'
import { DareTray } from './DareTray'

// The watch tray (core/hogbucks/tray.ts): gifts and pranks for a friend riding
// now, paid from this rider's piggy bank. The database charges and checks
// everything again (hogbucks_send); the tray says why first, when it can. Each
// tap carries its own key, so a double tap or a retry sends once. What's sent
// lands on the rider's road above, for everyone watching.

/** The clock, for the pace and the "Sent" note (read in handlers and timers, never while drawing). */
const nowMs = (): number => Date.now()

/** What the button says in place of its price while it waits: the compliment's gap, a ride's last coach swap. */
function waitLabel(problem: string | null): string | null {
  if (problem === COMPLIMENT_WAIT) return COMPLIMENT_WAIT
  if (problem?.startsWith('They’ve had all the coach swaps')) return 'None left this ride'
  return null
}

/** Quick tips, Hogbucks. */
const TIPS = [10, 50, 100] as const

export function WatchTray({ name }: { name: string }) {
  const status = useWatchView((s) => s.status)
  const gifts = useWatchView((s) => (s.hello ? (s.hello.gifts ?? null) : undefined))
  const me = useHogbucks((s) => s.me)
  // what the room has heard: the last compliment anyone sent and this ride's coach swaps (the database holds to both)
  const complimentAt = useWatchView((s) => s.complimentAt)
  const swaps = useWatchView((s) => s.swaps)
  const [prices, setPrices] = useState(() => readTrayPrices(null))
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState<{ id: TrayId; at: number } | null>(null)
  const [busy, setBusy] = useState<TrayId | null>(null)
  const [tip, setTip] = useState('10')
  const lastSent = useRef(0)
  const [now, setNow] = useState(nowMs)

  // the piggy bank and the database's prices, read as the tray opens
  useEffect(() => {
    let live = true
    void hogbucksCloud
      .me()
      .then((m) => live && m && hogbucksStore.setState({ me: m }))
      .catch(() => undefined)
    void hogbucksCloud
      .prices()
      .then((rows) => live && setPrices(readTrayPrices(rows)))
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [])
  // the "Sent" note and the pace, worked out again as the seconds go by
  useEffect(() => {
    if (!sent) return
    const t = setTimeout(() => setNow(nowMs()), 2_100)
    return () => clearTimeout(t)
  }, [sent])
  // and the compliment open again once the rider's coach has passed the last one on
  useEffect(() => {
    if (complimentAt === null) return
    const left = complimentAt + COMPLIMENT_GAP_MS - nowMs()
    if (left <= 0) return
    const t = setTimeout(() => setNow(nowMs()), left + 50)
    return () => clearTimeout(t)
  }, [complimentAt])

  if (status !== 'watching' || gifts === undefined) return null
  if (gifts === null) return <Note>{name}’s CrankHog is too old for gifts and pranks. They can still hear your cheers.</Note>
  if (!gifts) return <Note>{name} has gifts and pranks turned off for this ride. Cheer them on instead.</Note>

  const owed = me?.owed ?? 0
  const balance = me?.balance ?? null
  const shown = TRAY.filter(trayShows)
  const tipAmount = Number(tip)
  const problemOf = (item: TrayItem) =>
    sendProblem(item, prices.get(item.id) ?? null, item.kind === 'tip' ? tipAmount : 0, { watching: true, takes: true, balance, owed, earned: me?.earned ?? null, complimentAt, swaps, lastSentAt: 0, now })

  const go = async (item: TrayItem) => {
    const price = prices.get(item.id) ?? null
    const amount = item.kind === 'tip' ? tipAmount : price
    const problem = sendProblem(item, price, item.kind === 'tip' ? tipAmount : 0, { watching: true, takes: true, balance, owed, earned: me?.earned ?? null, complimentAt, swaps, lastSentAt: lastSent.current, now: nowMs() })
    if (problem) {
      setError(problem)
      return
    }
    setError(null)
    setBusy(item.id)
    lastSent.current = nowMs()
    try {
      // a fresh key for this tap: the database sends once for it, however many times it hears it
      await sendFromTray(item.id, amount, tapKey())
      const at = nowMs()
      setSent({ id: item.id, at })
      setNow(at)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      // a price tuned since the tray read it: read them again, so the next tap shows the new one
      void hogbucksCloud
        .prices()
        .then((rows) => setPrices(readTrayPrices(rows)))
        .catch(() => undefined)
    } finally {
      setBusy(null)
    }
  }

  const tipItem = shown.find((i) => i.kind === 'tip')
  const others = shown.filter((i) => i.kind !== 'tip')
  const tipCost = tipItem ? sendCost(tipItem, null, tipAmount) : null
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-line bg-panel px-4 py-3" aria-label={`Send ${name} something`} data-testid="watch-tray">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold">Send {name} something</h2>
          <p className="text-xs text-ink-dim">Paid from your piggy bank. Everyone watching sees it land.</p>
        </div>
        <span className="flex items-center gap-1.5 text-sm text-ink-dim" data-testid="watch-tray-balance">
          You have {balance === null ? '…' : <HogAmount n={balance} className="text-base font-semibold text-ink" />}
        </span>
      </header>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5" role="group" aria-label="Gifts and pranks">
        {others.map((item) => {
          const price = prices.get(item.id) ?? null
          const problem = problemOf(item)
          const wasSent = sent?.id === item.id && now - sent.at < 2_000
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => void go(item)}
              disabled={busy !== null || (problem !== null && problem !== 'Slow down a little.')}
              title={problem ? `${item.blurb} ${problem}` : item.blurb}
              className={cn(
                'flex min-h-16 items-center gap-2.5 rounded-xl border bg-panel-2 px-2.5 py-2 text-left transition-colors hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-line',
                wasSent ? 'border-good' : 'border-line',
              )}
              data-testid={`watch-tray-${item.id}`}
            >
              <PixelIcon block={TRAY_ICONS[item.id]} />
              <span className="flex min-w-0 flex-col">
                <span className="line-clamp-2 text-sm font-semibold leading-tight [overflow-wrap:anywhere]">{wasSent ? 'Sent' : item.name}</span>
                <span className="text-xs text-ink-dim">{waitLabel(problem) ?? (price === null ? '–' : <HogAmount n={price} />)}</span>
              </span>
            </button>
          )
        })}
      </div>
      {tipItem && (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={`Tip ${name}`} data-testid="watch-tray-tip">
          <PixelIcon block={TRAY_ICONS['gift-tip']} />
          <span className="text-sm font-semibold">Tip {name}</span>
          {TIPS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTip(String(t))}
              className={cn('h-8 rounded-lg border px-2.5 font-display text-sm tabular-nums', Number(tip) === t ? 'border-accent bg-accent/10 text-ink' : 'border-line bg-panel-2 text-ink-dim hover:text-ink')}
              aria-pressed={Number(tip) === t}
            >
              {t}
            </button>
          ))}
          <input
            type="number"
            inputMode="numeric"
            min={TIP_MIN}
            max={TIP_MAX}
            step={1}
            value={tip}
            onChange={(e) => setTip(e.target.value)}
            aria-label="Tip amount, Hogbucks"
            className="h-8 w-24 rounded-lg border border-line bg-panel-2 px-2 font-display text-sm tabular-nums text-ink"
            data-testid="watch-tray-tip-amount"
          />
          <Button size="sm" variant="primary" disabled={busy !== null || tipCost === null} onClick={() => void go(tipItem)} data-testid="watch-tray-send-tip">
            <Send className="size-3.5" aria-hidden />
            {sent?.id === 'gift-tip' && now - sent.at < 2_000 ? 'Sent' : tipCost === null ? `Tip ${TIP_MIN}–${TIP_MAX.toLocaleString('en-US')}` : `Send ${tipCost.toLocaleString('en-US')}`}
          </Button>
        </div>
      )}
      <DareTray name={name} />
      {error && (
        <p className="text-sm text-bad" role="alert" data-testid="watch-tray-error">
          {error}
        </p>
      )}
    </section>
  )
}

function Note({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-2xl border border-line bg-panel px-4 py-3 text-sm text-ink-dim" data-testid="watch-tray-note">
      {children}
    </p>
  )
}

/** A tray item's picture, in whole pixels (core/hogbucks/tray-icons.ts). */
function PixelIcon({ block }: { block: PixelBlock }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx) return
    const img = new ImageData(block.w, block.h)
    new Uint32Array(img.data.buffer).set(block.px)
    ctx.putImageData(img, 0, 0)
  }, [block])
  const scale = Math.max(2, Math.floor(30 / Math.max(block.w, block.h)))
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-panel-3">
      <canvas ref={canvas} width={block.w} height={block.h} aria-hidden className="[image-rendering:pixelated]" style={{ width: block.w * scale, height: block.h * scale }} />
    </span>
  )
}
