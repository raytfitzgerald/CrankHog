import { useMemo, useState } from 'react'
import type { Bank } from '@core/battles/bank'
import { isOpen, replayWild, TIRED_RIDE_MIN, STARTER_LEVEL, STARTERS, type Encounter } from '@core/battles/catching'
import { petKind } from '@core/battles/pets'
import type { BattleType } from '@core/battles/types'
import { levelForXp } from '@core/battles/xp'
import { HOG_BALL, chooseStarter, keepPet, letPetGo, startFight, usePen, wildTurn } from '../../battles/pen'
import { picksOf, type Member } from '../../battles/team'
import { buyItem, tapKey, useItem as spendItem } from '../../hogbucks/shop'
import { useHogbucks } from '../../hogbucks/store'
import { Button } from '../../ui/Button'
import { Card, CardBody, CardHeader } from '../../ui/Card'
import { Input } from '../../ui/form'
import { useNow } from '../../ui/useNow'
import { Arena, Log, Moves } from './BoutsPage'

const TYPE: Record<BattleType, string> = { sprint: 'Sprint', climb: 'Climb', diesel: 'Diesel', spin: 'Spin' }
const LOOK_WORDS: Record<string, string> = { plain: '', collar: 'in a collar', bandana: 'in a bandana', bell: 'with a bell', bow: 'with a bow', cap: 'in a cap', scarf: 'in a scarf' }

function hoursLeft(ms: number): string {
  const m = Math.max(0, Math.round(ms / 60_000))
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`
}

/** The pen: the starter, wild pets waiting from rides, the fight, keeping one with a Hog ball, and who's in it. */
export function PenCard({ team, bank }: { team: readonly Member[]; bank: Bank }) {
  const pen = usePen()
  const now = useNow(30_000)
  const [fighting, setFighting] = useState<string | null>(null)
  const [said, setSaid] = useState<string | null>(null)
  const waiting = pen.encounters.filter((e) => isOpen(e, now))
  const run = async (f: () => Promise<unknown>) => {
    setSaid(null)
    try {
      await f()
    } catch (e) {
      setSaid(e instanceof Error ? e.message : String(e))
    }
  }
  const hasStarter = pen.pets.some((p) => p.uid === 'starter')
  const fight = waiting.find((e) => e.rideId === fighting) ?? null

  return (
    <Card data-testid="pet-pen">
      <CardHeader title="Your pen" subtitle="Ride past 10 km and a pet you’ve ridden enough for may come out of the hedge. You have a day to beat it here, then a Hog ball keeps it." />
      <CardBody className="space-y-4 py-4">
        {said && <p className="text-sm text-bad">{said}</p>}
        {!hasStarter && <StarterPick run={run} />}

        {waiting.length > 0 && (
          <div className="space-y-2">
            <h3 className="eyebrow text-ink-faint">Followed you home</h3>
            <ul className="divide-y divide-line">
              {waiting.map((e) => (
                <WildRow key={e.rideId} e={e} now={now} team={team} fighting={fighting === e.rideId} onFight={() => setFighting(e.rideId)} run={run} />
              ))}
            </ul>
          </div>
        )}

        {fight && fight.state === 'open' && <WildFight e={fight} bank={bank} run={run} onClose={() => setFighting(null)} />}

        <div className="space-y-2">
          <h3 className="eyebrow text-ink-faint">In your pen</h3>
          {pen.pets.length === 0 ? (
            <p className="text-sm text-ink-dim">Nobody yet.</p>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {pen.pets.map((p) => {
                const k = petKind(p.kind)
                return (
                  <li key={p.uid} className="rounded-xl bg-panel-2 px-3 py-2 text-sm">
                    <div className="font-semibold">{p.name}</div>
                    <div className="text-ink-dim">
                      {k ? `${k.name}, ${TYPE[k.type]}` : 'From a newer version'} · Lv {levelForXp(p.xp)} {LOOK_WORDS[p.look] ?? ''}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </CardBody>
    </Card>
  )
}

function StarterPick({ run }: { run: (f: () => Promise<unknown>) => Promise<void> }) {
  const [kind, setKind] = useState(STARTERS[0] as string)
  const [name, setName] = useState('')
  return (
    <div className="space-y-2 rounded-xl border border-line px-3 py-3">
      <p className="font-semibold">Pick your starter. It joins at level {STARTER_LEVEL}.</p>
      <div className="flex flex-wrap gap-2">
        {STARTERS.map((id) => {
          const k = petKind(id)
          if (!k) return null
          return (
            <button key={id} type="button" aria-pressed={kind === id} onClick={() => setKind(id)} className={`rounded-xl border px-3 py-2 text-left text-sm ${kind === id ? 'border-accent bg-accent/10' : 'border-line bg-panel-2 hover:bg-panel-3'}`}>
              <div className="font-semibold">{k.name}</div>
              <div className="eyebrow text-ink-faint">{TYPE[k.type]}</div>
            </button>
          )
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Input aria-label="Name" placeholder={petKind(kind)?.name ?? 'Name'} value={name} maxLength={24} onChange={(e) => setName(e.target.value)} className="max-w-xs" />
        <Button variant="primary" size="sm" onClick={() => void run(() => chooseStarter(kind, name))}>
          Choose
        </Button>
      </div>
    </div>
  )
}

function WildRow({ e, now, team, fighting, onFight, run }: {
  e: Encounter
  now: number
  team: readonly Member[]
  fighting: boolean
  onFight: () => void
  run: (f: () => Promise<unknown>) => Promise<void>
}) {
  const k = petKind(e.kind)
  const [name, setName] = useState('')
  const balls = useHogbucks((s) => s.owned.find((o) => o.item === HOG_BALL)?.uses ?? 0)
  const ready = team.length === 3
  const keep = () =>
    run(async () => {
      await keepPet(e.rideId, name, async (key) => {
        if (balls <= 0) await buyItem(HOG_BALL, tapKey())
        return spendItem(HOG_BALL, key)
      })
    })
  return (
    <li className="space-y-2 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>
          <span className="font-semibold">{k ? `A wild ${k.name}` : 'A pet from a newer version'}</span>{' '}
          <span className="text-sm text-ink-dim">
            {k ? `· ${TYPE[k.type]} ` : ''}· came out at {e.atKm} km · {hoursLeft(e.endsAt - now)} left
          </span>
        </span>
        {e.state === 'open' && (
          <span className="flex gap-2">
            <Button
              size="sm"
              variant={fighting ? 'secondary' : 'primary'}
              disabled={!ready || !k}
              title={ready ? undefined : 'Pick your three first'}
              onClick={() =>
                void run(async () => {
                  if (fighting || !e.turns.length) await startFight(e.rideId, picksOf(team))
                  onFight()
                })
              }
            >
              {fighting ? 'Start over' : e.turns.length ? 'Carry on' : 'Fight'}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => void run(() => letPetGo(e.rideId))}>
              Let it go
            </Button>
          </span>
        )}
      </div>
      {e.state === 'won' && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-good">Beaten. Keep it?</span>
          <Input aria-label="Name" placeholder={k?.name ?? 'Name'} value={name} maxLength={24} onChange={(ev) => setName(ev.target.value)} className="max-w-xs" />
          <Button variant="primary" size="sm" onClick={() => void keep()} data-testid="keep-pet">
            {balls > 0 ? `Use a Hog ball (${balls} left)` : 'Buy a Hog ball and keep it'}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => void run(() => letPetGo(e.rideId))}>
            Let it go
          </Button>
        </div>
      )}
    </li>
  )
}

function WildFight({ e, bank, run, onClose }: { e: Encounter; bank: Bank; run: (f: () => Promise<unknown>) => Promise<void>; onClose: () => void }) {
  const replay = useMemo(() => replayWild(e), [e])
  const [lost, setLost] = useState(false)
  if (!replay || !e.team.length) return null
  return (
    <div className="space-y-3 rounded-xl border border-line px-3 py-3" data-testid="wild-fight">
      <div className="flex items-center justify-between">
        <p className="font-semibold">Round {replay.bout.round}</p>
        <Button size="sm" variant="ghost" onClick={onClose}>
          Close
        </Button>
      </div>
      {lost && <p className="text-sm text-bad">It beat your team. They’re worn out: ride {TIRED_RIDE_MIN} minutes to rest them (or bring three others), then try again before it wanders off.</p>}
      <Arena bout={replay.bout} logs={replay.logs} side="a" theirs="The wild pet’s" theme="forest" ribbon="WILD PET  ·  BEAT IT TO KEEP IT  ·  " />
      <Moves
        bout={replay.bout}
        side="a"
        bank={bank}
        onTurn={(t) =>
          void run(async () => {
            const r = await wildTurn(e.rideId, t)
            setLost(r.lost)
          })
        }
      />
      {replay.logs.length > 0 && <Log logs={replay.logs} side="a" them="The wild" />}
    </div>
  )
}
