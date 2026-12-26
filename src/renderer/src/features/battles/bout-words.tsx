// Words and pieces a bout needs wherever it's shown: how a bout stands in a line, the arena, giving up, and the log.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { BoutEvent, SideId, Bout } from '@core/battles/bout'
import { Button } from '../../ui/Button'
import { BattleArena } from './arena/BattleArena'
import { roundLines } from './bout-lines'

/** Give up a bout, asked twice. */
export function GiveUp({
  them,
  onGiveUp,
  asking: held,
  onAsking,
}: {
  them: string
  onGiveUp: () => void
  /** Who asks can be held by the caller, which then gives the question the whole line (a live fight's header). */
  asking?: boolean
  onAsking?: (asking: boolean) => void
}) {
  const [own, setOwn] = useState(false)
  const asking = held ?? own
  const setAsking = onAsking ?? setOwn
  if (!asking)
    return (
      <Button size="sm" variant="ghost" onClick={() => setAsking(true)}>
        Give up
      </Button>
    )
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span>
        {them} wins it<span className="max-md:hidden">, and your three are worn out</span>. Give up?
      </span>
      <Button size="sm" variant="danger" onClick={onGiveUp}>
        Give up
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setAsking(false)}>
        Fight on
      </Button>
    </div>
  )
}

export function Arena({
  bout,
  logs,
  side,
  theirs,
  theme,
  ribbon,
}: {
  bout: Bout
  logs: readonly BoutEvent[][]
  side: SideId
  theirs: string
  theme?: string
  ribbon?: string
}) {
  return <BattleArena what="friend bout" bout={bout} logs={logs} side={side} theirs={theirs} theme={theme} ribbon={ribbon} />
}

/** `names`: the rider's own names by kind (fight-names.ts namesByKind), so the log says what the header does. */
export function Log({ logs, side, them, names }: { logs: BoutEvent[][]; side: SideId; them: string; names?: Readonly<Record<string, string>> }) {
  const lines = logs.flatMap((l, i) => [`Round ${i + 1}`, ...roundLines(l, side, them, names)])
  return <div className="max-h-56 overflow-auto rounded-xl bg-panel-2 px-3 py-2 text-sm whitespace-pre-wrap">{lines.slice(-40).join('\n')}</div>
}


/**
 * A move ridden under what it asked hits softer (only on the bike: off it a move is always clean), and says so with how
 * hard it landed (the players' test: "used Switchback." said nothing of the miss).
 */

/** A box of lines that keeps its newest in view: it scrolls to the bottom whenever what it holds changes. */
export function NewestInView({ className, lines, testId }: { className: string; lines: readonly string[]; testId?: string }) {
  const box = useRef<HTMLDivElement>(null)
  const key = lines.join('\n')
  useLayoutEffect(() => {
    const el = box.current
    if (el) el.scrollTop = el.scrollHeight
  }, [key])
  // and again when the box changes size (a phone turned, the window resized), never left at the old scroll
  useEffect(() => {
    const el = box.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => (el.scrollTop = el.scrollHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={box} className={className} data-testid={testId}>
      {lines.map((l, i) => (
        <span key={i} className="block">
          {l}
        </span>
      ))}
    </div>
  )
}
