// Words and pieces a bout needs wherever it's shown: how a bout stands in a line, the arena, giving up, and the log.
import { useState } from 'react'
import type { BoutEvent, SideId, Bout } from '@core/battles/bout'
import { moveById } from '@core/battles/moves'
import { kindWords } from '@core/battles/pets'
import { Button } from '../../ui/Button'
import { BattleArena } from './arena/BattleArena'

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
  return <BattleArena bout={bout} logs={logs} side={side} theirs={theirs} theme={theme} ribbon={ribbon} />
}

export function Log({ logs, side, them }: { logs: BoutEvent[][]; side: SideId; them: string }) {
  const lines = logs.flatMap((l, i) => [`Round ${i + 1}`, ...l.map((e) => eventWords(e, side, them)).filter((w): w is string => !!w)])
  return <div className="max-h-56 overflow-auto rounded-xl bg-panel-2 px-3 py-2 text-sm whitespace-pre-wrap">{lines.slice(-40).join('\n')}</div>
}

function eventWords(e: BoutEvent, side: SideId, them: string): string | null {
  const who = (s: SideId) => (s === side ? 'Your' : them === 'The wild' ? 'The wild' : `${them}’s`)
  const nm = (id: string) => kindWords(id, id)
  switch (e.k) {
    case 'move':
      return `${who(e.side)} ${nm(e.pet)} used ${moveById(e.move)?.name ?? e.move}.${softWords(e.clean, e.side === side)}`
    case 'rest':
      return `${who(e.side)} ${nm(e.pet)} rested.`
    case 'hit':
      return `  ${e.damage} damage${e.crit ? ', a critical hit' : ''}${e.eff > 1 ? ', very effective' : e.eff < 1 ? ', not very effective' : ''}.`
    case 'reflect':
      return `  A quarter came back: ${e.damage}.`
    case 'bonk':
      return `${who(e.side)} ${nm(e.pet)} bonked.`
    case 'in':
      return `${who(e.side)} ${nm(e.pet)} comes in.`
    case 'win':
      return e.side === side ? 'You won the bout.' : them === 'The wild' ? 'It beat your team. Try again.' : `${them} won the bout.`
    default:
      return null
  }
}

/**
 * A move ridden under what it asked hits softer (only on the bike: off it a move is always clean), and says so with how
 * hard it landed (the players' test: "used Switchback." said nothing of the miss).
 */
function softWords(clean: number, mine: boolean): string {
  if (clean >= 0.995) return ''
  return ` ${mine ? 'Ridden' : 'They rode it'} under what it asked, so it hit at ${Math.round(clean * 100)} %.`
}
