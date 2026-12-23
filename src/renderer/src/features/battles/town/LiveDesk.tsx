import { useState } from 'react'
import { boutView, isLiveBout, type BoutRow } from '@core/battles/match'
import { liveRow, type HallFriend } from '@core/battles/hub/hall'
import { useCharges } from '../../../battles/bank'
import { petBouts } from '../../../battles/bouts'
import { picksOf, useTeam } from '../../../battles/team'
import { Button } from '../../../ui/Button'
import { Card, CardBody, CardHeader } from '../../../ui/Card'
import { BoutCard, rowWords } from '../BoutsPage'
import { LiveBout } from './LiveBout'

/**
 * The live hall's front desk: challenges waiting on you, quick bouts under way, and the friends standing in the
 * hall to challenge on the quick clock. A bout opens right here in the arena.
 */
export function LiveDesk({
  me,
  rows,
  here,
  nameOf,
  refresh,
  openId,
  onOpen,
}: {
  me: string
  rows: readonly BoutRow[] | null
  here: readonly HallFriend[]
  nameOf: (userId: string) => string
  refresh: () => Promise<void>
  openId: string | null
  onOpen: (id: string | null) => void
}) {
  const { team } = useTeam()
  const bank = useCharges()
  const [said, setSaid] = useState<string | null>(null)
  const run = async (f: () => Promise<unknown>) => {
    setSaid(null)
    try {
      await f()
      await refresh()
    } catch (e) {
      setSaid(e instanceof Error ? e.message : String(e))
    }
  }
  const live = (rows ?? []).filter(liveRow)
  const them = (r: BoutRow) => nameOf(r.a === me ? r.b : r.a)
  const open = (rows ?? []).find((r) => r.id === openId) ?? null
  const busyWith = new Set(live.map((r) => (r.a === me ? r.b : r.a)))
  const ready = team.length === 3
  if (open && isLiveBout(open) && open.status !== 'asked') return <LiveBout row={open} me={me} them={them(open)} onClose={() => onOpen(null)} run={run} />
  if (open) return <BoutCard row={open} me={me} them={them(open)} bank={bank} team={team} onClose={() => onOpen(null)} run={run} />
  return (
    <Card data-testid="live-desk">
      <CardHeader title="The live hall" subtitle="Fight there and then: tap bouts a minute a turn, or on the bike, where each of you rides your moves live." />
      <CardBody className="space-y-4 py-4">
        {said && <p className="text-sm text-bad">{said}</p>}
        <section>
          <h3 className="eyebrow mb-1 text-ink-faint">At the desk</h3>
          {rows === null ? (
            <p className="text-sm text-ink-dim">Reading the desk…</p>
          ) : live.length === 0 ? (
            <p className="text-sm text-ink-dim">Nothing waiting. Challenge someone in the hall, or wait for them to challenge you.</p>
          ) : (
            <ul className="divide-y divide-line">
              {live.map((r) => {
                const next = boutView(r, me)?.next ?? 'done'
                return (
                  <li key={r.id} className="flex items-center justify-between gap-3 py-2">
                    <span>
                      {them(r)}{' '}
                      <span className="text-sm text-ink-dim">
                        · {isLiveBout(r) ? 'on the bike, ' : ''}
                        {rowWords(r, me)}
                      </span>
                    </span>
                    <Button size="sm" variant={next === 'answer' || next === 'go' ? 'primary' : 'secondary'} onClick={() => onOpen(r.id)}>
                      {next === 'answer' ? 'Answer' : 'Open'}
                    </Button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
        <section>
          <h3 className="eyebrow mb-1 text-ink-faint">In the hall now</h3>
          {here.length === 0 ? (
            <p className="text-sm text-ink-dim">None of your friends are in the hall. They show up here, and on the floor, the moment they walk in.</p>
          ) : (
            <ul className="divide-y divide-line">
              {here.map((f) => (
                <li key={f.userId} className="flex items-center justify-between gap-3 py-2">
                  <span>{nameOf(f.userId)}</span>
                  <span className="flex gap-2">
                    <Button
                      size="sm"
                      disabled={!ready || busyWith.has(f.userId)}
                      title={!ready ? 'Pick your three at the Pen first' : busyWith.has(f.userId) ? 'You already have a bout with them' : undefined}
                      onClick={() => void run(() => petBouts.ask(f.userId, picksOf(team), 'quick'))}
                    >
                      Challenge
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={!ready || busyWith.has(f.userId)}
                      title="Each of you rides your moves there and then"
                      onClick={() => void run(() => petBouts.ask(f.userId, picksOf(team), 'live'))}
                    >
                      On the bike
                    </Button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </CardBody>
    </Card>
  )
}
