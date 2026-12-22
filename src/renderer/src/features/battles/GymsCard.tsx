import { useMemo, useState } from 'react'
import type { Bank } from '@core/battles/bank'
import { gymOpen, GYMS, gymById, replayGym } from '@core/battles/gyms'
import type { BattleType } from '@core/battles/types'
import { gymTurn, useGyms, walkIn, walkOut } from '../../battles/gyms'
import { picksOf, type Member } from '../../battles/team'
import { Button } from '../../ui/Button'
import { Card, CardBody, CardHeader } from '../../ui/Card'
import { Arena, Log, Moves } from './BoutsPage'

const TYPE: Record<BattleType, string> = { sprint: 'Sprint', climb: 'Climb', diesel: 'Diesel', spin: 'Spin' }

/** The gyms: eight leaders to beat in order, off the bike, for badges. */
export function GymsCard({ team, bank }: { team: readonly Member[]; bank: Bank }) {
  const gyms = useGyms()
  const [said, setSaid] = useState<string | null>(null)
  const [cheer, setCheer] = useState<string | null>(null)
  const run = async (f: () => Promise<unknown>) => {
    setSaid(null)
    setCheer(null)
    try {
      await f()
    } catch (e) {
      setSaid(e instanceof Error ? e.message : String(e))
    }
  }
  const on = gyms.run ? gymById(gyms.run.gymId) : null
  const replay = useMemo(() => (gyms.run ? replayGym(gyms.run) : null), [gyms.run])
  const badges = Object.keys(gyms.badges).length
  return (
    <Card data-testid="pet-gyms">
      <CardHeader title="Gyms" subtitle={`Eight leaders to beat in order, for a badge each. ${badges} of ${GYMS.length} badges.`} />
      <CardBody className="space-y-3 py-4">
        {said && <p className="text-sm text-bad">{said}</p>}
        {cheer && <p className="text-sm font-semibold text-good">{cheer}</p>}
        {on && replay ? (
          <div className="space-y-3" data-testid="gym-fight">
            <div className="flex items-center justify-between">
              <p className="font-semibold">
                {on.leader}, {on.place}. Round {replay.bout.round}
              </p>
              <Button size="sm" variant="ghost" onClick={() => void run(walkOut)}>
                Walk out
              </Button>
            </div>
            {replay.logs.length === 0 && <p className="text-ink-dim">“{on.says}”</p>}
            <Arena bout={replay.bout} logs={replay.logs} side="a" theirs={`${on.leader}’s`} theme={on.arena} ribbon={`${on.leader.toUpperCase()}  ·  GYM LEADER  ·  `} />
            <Moves
              bout={replay.bout}
              side="a"
              bank={bank}
              onTurn={(t) =>
                void run(async () => {
                  const r = await gymTurn(t)
                  if (r === 'won') setCheer(`You beat ${on.leader}. Badge won: ${on.place}.`)
                  if (r === 'lost') throw new Error(`${on.leader} beat your team. They’re worn out until a 20-minute ride; come back rested.`)
                })
              }
            />
            {replay.logs.length > 0 && <Log logs={replay.logs} side="a" them={on.leader} />}
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {GYMS.map((g) => {
              const won = g.id in gyms.badges
              const open = gymOpen(gyms, g.id)
              return (
                <li key={g.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span>
                    <span className="font-semibold">{g.place}</span>{' '}
                    <span className="text-sm text-ink-dim">
                      · {g.leader} · {TYPE[g.type]} · level {g.level}
                      {won ? ' · badge won' : ''}
                    </span>
                  </span>
                  <Button
                    size="sm"
                    variant={open && !won ? 'primary' : 'secondary'}
                    disabled={!open || team.length !== 3}
                    title={!open ? 'Beat the gym before it first' : team.length !== 3 ? 'Pick your three first' : undefined}
                    onClick={() => void run(() => walkIn(g.id, picksOf(team)))}
                  >
                    {won ? 'Fight again' : 'Fight'}
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
      </CardBody>
    </Card>
  )
}
