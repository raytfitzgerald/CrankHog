import { useMemo, useState } from 'react'
import { activePet, costOf, MAX_GRIT, type Bout, type BoutEvent, type BoutPet, type SideId } from '@core/battles/bout'
import { charges, type Bank } from '@core/battles/bank'
import { boutView, DEFAULT_CLOCK, turnProblem, TURN_CLOCKS, type BoutRow, type TeamPick, type Turn, type TurnClock } from '@core/battles/match'
import { TIRED_RIDE_MIN } from '@core/battles/catching'
import { moveById } from '@core/battles/moves'
import { petKind } from '@core/battles/pets'
import type { BattleType } from '@core/battles/types'
import { useCloud } from '../../cloud/runtime'
import { useCommunity } from '../../community/runtime'
import { spendCharge, useCharges } from '../../battles/bank'
import { petBouts, useBouts } from '../../battles/bouts'
import { picksOf, setTeam, useTeam, type Member } from '../../battles/team'
import { BoardCard } from './BoardCard'
import { GymsCard } from './GymsCard'
import { PenCard } from './PenCard'
import { Button } from '../../ui/Button'
import { Card, CardBody, CardHeader } from '../../ui/Card'
import { PageHeader } from '../../ui/PageHeader'
import { Segmented } from '../../ui/Segmented'
import { useNow } from '../../ui/useNow'

const TYPE_NAME: Record<BattleType, string> = { sprint: 'Sprint', climb: 'Climb', diesel: 'Diesel', spin: 'Spin' }
const CLOCK_OPTIONS = [
  { value: 'quick' as const, label: '1 min a turn', hint: 'For when you’re both on' },
  { value: 'sameDay' as const, label: '1 hour' },
  { value: 'relaxed' as const, label: '24 hours' },
]
const teamPicks = (team: readonly Member[]): TeamPick[] => picksOf(team)

/** Pet bouts with friends, turn by turn, off the bike (pet-battles branch). */
export function BoutsPage() {
  const signedIn = useCloud((s) => s.status.signedIn)
  const me = useCommunity((s) => s.profile?.userId ?? null)
  const friends = useCommunity((s) => s.friends.filter((f) => f.direction === 'friend'))
  const { members, team } = useTeam()
  const bank = useCharges()
  const { rows, error, refresh } = useBouts(signedIn ? me : null)
  const [open, setOpen] = useState<string | null>(null)
  const [clock, setClock] = useState<TurnClock>(DEFAULT_CLOCK)
  const [ranked, setRanked] = useState(false)
  const [said, setSaid] = useState<string | null>(null)
  const nameOf = (id: string) => friends.find((f) => f.userId === id)?.name ?? 'A friend'
  const banked = Object.values(bank).reduce((a, n) => a + n, 0)
  const ready = team.length === 3

  const run = async (f: () => Promise<unknown>) => {
    setSaid(null)
    try {
      await f()
      await refresh()
    } catch (e) {
      setSaid(e instanceof Error ? e.message : String(e))
    }
  }

  if (!signedIn || !me) {
    return (
      <div className="mx-auto max-w-4xl px-4 md:px-8">
        <PageHeader title="Pet bouts" subtitle="Fight your friends’ pets, a turn each, off the bike." />
        <Card>
          <CardBody className="py-6 text-ink-dim">Sign in to CrankHog in Settings → Account to fight your friends.</CardBody>
        </Card>
      </div>
    )
  }
  const openRow = rows?.find((r) => r.id === open) ?? null
  return (
    <div className="mx-auto max-w-5xl space-y-4 px-4 pb-16 md:px-8" data-testid="pet-bouts">
      <PageHeader title="Pet bouts" subtitle="Fight your friends’ pets, a turn each, off the bike. Every move spends a charge you banked by riding it." />
      {said && <p className="text-sm text-bad">{said}</p>}
      {error && <p className="text-sm text-bad">{error}</p>}

      {openRow ? (
        <BoutCard row={openRow} me={me} them={nameOf(openRow.a === me ? openRow.b : openRow.a)} bank={bank} team={team} onClose={() => setOpen(null)} run={run} />
      ) : null}

      <PenCard team={team} bank={bank} />

      <Card>
        <CardHeader title="Your three" subtitle={`${banked} charge${banked === 1 ? '' : 's'} banked. Your pets fight at the level riding has taken them to. Lose a fight and your three sit out until a ${TIRED_RIDE_MIN}-minute ride.`} />
        <CardBody className="grid grid-cols-2 gap-2 py-4 sm:grid-cols-3 lg:grid-cols-5">
          {members.length === 0 && <p className="col-span-full text-sm text-ink-dim">Pick your starter above, then catch more on your rides.</p>}
          {members.map((k) => {
            const on = team.some((t) => t.uid === k.uid)
            const ids = team.map((t) => t.uid)
            return (
              <button
                key={k.uid}
                type="button"
                disabled={k.tired}
                title={k.tired ? `Worn out from a lost fight. Ride ${TIRED_RIDE_MIN} minutes to rest it.` : undefined}
                onClick={() => void setTeam(on ? ids.filter((t) => t !== k.uid) : [...ids, k.uid].slice(-3))}
                className={`rounded-xl border px-3 py-2 text-left text-sm disabled:cursor-not-allowed disabled:opacity-50 ${on ? 'border-accent bg-accent/10' : 'border-line bg-panel-2 hover:bg-panel-3'}`}
                aria-pressed={on}
              >
                <div className="font-semibold">{k.name}</div>
                <div className="eyebrow text-ink-faint">
                  {k.name === k.kindName ? '' : `${k.kindName} · `}
                  {TYPE_NAME[k.type]} · Lv {k.level}
                </div>
                {k.tired && <div className="text-xs text-warn">Tired: ride {TIRED_RIDE_MIN} min</div>}
              </button>
            )
          })}
        </CardBody>
      </Card>

      <GymsCard team={team} bank={bank} />

      <Card>
        <CardHeader title="Challenge a friend" subtitle="Whoever asks picks the clock. Miss your turn and whoever went wins." />
        <CardBody className="space-y-3 py-4">
          <Segmented ariaLabel="Clock" size="sm" value={clock} onChange={setClock} options={CLOCK_OPTIONS} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={ranked} onChange={(e) => setRanked(e.target.checked)} />
            Ranked: every pet at level 50, and it moves your rating
          </label>
          {friends.length === 0 && <p className="text-sm text-ink-dim">Add a friend on Community to fight them.</p>}
          <ul className="divide-y divide-line">
            {friends.map((f) => (
              <li key={f.userId} className="flex items-center justify-between gap-3 py-2">
                <span>{f.name}</span>
                <Button size="sm" disabled={!ready} title={ready ? undefined : 'Pick three pets first'} onClick={() => void run(() => petBouts.ask(f.userId, teamPicks(team), clock, ranked))}>
                  Challenge
                </Button>
              </li>
            ))}
          </ul>
        </CardBody>
      </Card>

      <BoardCard me={me} nameOf={nameOf} />

      <Card>
        <CardHeader title="Your bouts" />
        <CardBody className="py-4">
          {rows === null ? (
            <p className="text-sm text-ink-dim">Reading your bouts…</p>
          ) : rows.length === 0 ? (
            <p className="text-sm text-ink-dim">No bouts yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {rows.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-2">
                  <span>
                    {nameOf(r.a === me ? r.b : r.a)} <span className="text-sm text-ink-dim">· {rowWords(r, me)}</span>
                  </span>
                  <Button size="sm" variant={nextOf(r, me) === 'go' || nextOf(r, me) === 'answer' ? 'primary' : 'secondary'} onClick={() => setOpen(r.id)}>
                    Open
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  )
}

const nextOf = (r: BoutRow, me: string) => boutView(r, me)?.next ?? 'done'

function rowWords(r: BoutRow, me: string): string {
  const mine: SideId = r.a === me ? 'a' : 'b'
  switch (r.status) {
    case 'asked':
      return mine === 'b' ? 'wants a bout' : 'waiting for an answer'
    case 'declined':
      return 'turned down'
    case 'gone':
      return 'nobody played it out'
    case 'disputed':
      return 'the two phones disagreed: it counts for nobody'
    case 'over':
      return r.winner === mine ? `you won${r.ended === 'timeout' ? ' on time' : ''}` : `you lost${r.ended === 'timeout' ? ' on time' : ''}`
    default:
      return nextOf(r, me) === 'go' ? `round ${r.round}, your turn` : `round ${r.round}, their turn`
  }
}

function timeLeft(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000))
  return s >= 3600 ? `${Math.round(s / 3600)} h` : s >= 60 ? `${Math.round(s / 60)} min` : `${s} s`
}

function BoutCard({ row, me, them, bank, team, onClose, run }: {
  row: BoutRow
  me: string
  them: string
  bank: Bank
  team: readonly Member[]
  onClose: () => void
  run: (f: () => Promise<unknown>) => Promise<void>
}) {
  const now = useNow(1000)
  const view = useMemo(() => boutView(row, me), [row, me])
  if (!view) return null
  const go = (turn: Turn) =>
    run(async () => {
      if (turn.kind === 'move' && !(await spendCharge(turn.moveId))) throw new Error('No charge banked. Ride it to bank one.')
      await petBouts.turn(row.id, row.round, turn)
    })
  const clockWords = row.turnS <= TURN_CLOCKS.quick ? '1 min a turn' : row.turnS <= TURN_CLOCKS.sameDay ? '1 hour a turn' : '24 hours a turn'
  return (
    <Card data-testid="pet-bout">
      <CardHeader title={`You vs ${them}`} subtitle={`${clockWords}${row.ranked ? ' · ranked' : ''}`} actions={<Button size="sm" variant="ghost" onClick={onClose}>Close</Button>} />
      <CardBody className="space-y-3 py-4">
        {view.next === 'answer' ? (
          <div className="flex flex-wrap items-center gap-2">
            <span>{them} wants a bout. You’ll bring your three.</span>
            <Button variant="primary" size="sm" disabled={team.length !== 3} onClick={() => void run(() => petBouts.answer(row.id, teamPicks(team)))}>Take it</Button>
            <Button size="sm" onClick={() => void run(() => petBouts.answer(row.id, null))}>Turn it down</Button>
          </div>
        ) : !view.bout ? (
          <p className="text-ink-dim">{rowWords(row, me)}</p>
        ) : (
          <Arena bout={view.bout} side={view.side} theirs={`${them}’s`} />
        )}
        {view.bout && view.next === 'go' && (
          <>
            <p className="font-semibold text-good">
              Round {row.round}: your turn{row.theirsIn ? `. ${them} has gone` : ''}. {timeLeft(row.dueAt - now)} left.
            </p>
            <Moves bout={view.bout} side={view.side} bank={bank} onTurn={(t) => void go(t)} />
          </>
        )}
        {view.bout && view.next === 'wait' && row.status === 'on' && (
          <p className="text-ink-dim">
            Round {row.round}: waiting on {them}. {timeLeft(row.dueAt - now)} left.
            {row.mine ? ` You picked ${turnWords(row.mine, view.bout, view.side)}; they can’t see it yet.` : ''}
          </p>
        )}
        {row.status === 'over' && <p className="font-semibold">{rowWords(row, me)[0]?.toUpperCase() + rowWords(row, me).slice(1)}.</p>}
        {view.logs.length > 0 && <Log logs={view.logs} side={view.side} them={them} />}
      </CardBody>
    </Card>
  )
}

function turnWords(t: Turn, bout: Bout, side: SideId): string {
  if (t.kind === 'move') return moveById(t.moveId)?.name ?? t.moveId
  if (t.kind === 'swap') return `a swap to ${bout[side].pets[t.to]?.name ?? 'another pet'}`
  return 'a rest'
}

function Plate({ pet, grit, label }: { pet: BoutPet; grit: number; label: string }) {
  const pct = Math.round((Math.max(0, pet.legs) / pet.stats.legs) * 100)
  return (
    <div className="min-w-0 flex-1 rounded-xl bg-panel-2 px-3 py-2">
      <div className="text-sm">
        <span className="font-semibold">{label} {pet.name}</span> <span className="text-ink-dim">· {TYPE_NAME[pet.type]} · Lv {pet.level}</span>
      </div>
      <div className="my-1 h-2 overflow-hidden rounded-full bg-panel-3" role="img" aria-label={`Legs ${pct} %`}>
        <div className={pct < 25 ? 'h-full bg-bad' : pct < 50 ? 'h-full bg-warn' : 'h-full bg-good'} style={{ width: `${pct}%` }} />
      </div>
      <div className="font-display text-xs text-ink-dim">
        Legs {Math.max(0, pet.legs)} / {pet.stats.legs} · Grit {grit} / {MAX_GRIT}
      </div>
    </div>
  )
}

export function Arena({ bout, side, theirs: label }: { bout: Bout; side: SideId; theirs: string }) {
  const mine = bout[side]
  const theirs = bout[side === 'a' ? 'b' : 'a']
  return (
    <div className="flex flex-wrap gap-3">
      <Plate pet={activePet(theirs)} grit={theirs.grit} label={label} />
      <Plate pet={activePet(mine)} grit={mine.grit} label="Your" />
    </div>
  )
}

export function Moves({ bout, side, bank, onTurn }: { bout: Bout; side: SideId; bank: Bank; onTurn: (t: Turn) => void }) {
  const s = bout[side]
  const pet = activePet(s)
  return (
    <div className="space-y-2">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {pet.moves.map((id) => {
          const m = moveById(id)
          if (!m) return null
          const why = turnProblem(bout, side, { kind: 'move', moveId: id }, bank)
          return (
            <button key={id} type="button" disabled={!!why} title={why ?? undefined} onClick={() => onTurn({ kind: 'move', moveId: id })} className="rounded-xl border border-line-strong bg-panel px-3 py-2 text-left text-sm hover:bg-panel-2 disabled:cursor-not-allowed disabled:opacity-40">
              <div className="font-semibold">
                {m.name} <span className="eyebrow text-ink-faint">{TYPE_NAME[m.type]}</span>
              </div>
              <div className="text-xs text-ink-dim">{m.does}</div>
              <div className="font-display text-xs text-ink-dim">
                {costOf(s, m)} Grit{m.power ? ` · ${m.power} power` : ''} · {m.free ? 'free' : `${charges(bank, id)} banked`}
              </div>
            </button>
          )
        })}
      </div>
      <div className="flex flex-wrap gap-2">
        {s.pets.map((p, i) =>
          i === s.active ? null : (
            <Button key={p.id + i} size="sm" disabled={p.legs <= 0} onClick={() => onTurn({ kind: 'swap', to: i })}>
              Swap to {p.name}
            </Button>
          ),
        )}
        <Button size="sm" onClick={() => onTurn({ kind: 'rest' })}>Rest</Button>
      </div>
    </div>
  )
}

export function Log({ logs, side, them }: { logs: BoutEvent[][]; side: SideId; them: string }) {
  const lines = logs.flatMap((l, i) => [`Round ${i + 1}`, ...l.map((e) => eventWords(e, side, them)).filter((w): w is string => !!w)])
  return <div className="max-h-56 overflow-auto rounded-xl bg-panel-2 px-3 py-2 text-sm whitespace-pre-wrap">{lines.slice(-40).join('\n')}</div>
}

function eventWords(e: BoutEvent, side: SideId, them: string): string | null {
  const who = (s: SideId) => (s === side ? 'Your' : them === 'The wild' ? 'The wild' : `${them}’s`)
  const nm = (id: string) => petKind(id)?.name ?? id
  switch (e.k) {
    case 'move':
      return `${who(e.side)} ${nm(e.pet)} used ${moveById(e.move)?.name ?? e.move}.`
    case 'rest':
      return `${who(e.side)} ${nm(e.pet)} rested.`
    case 'hit':
      return `  ${e.damage} damage${e.eff > 1 ? ', very effective' : e.eff < 1 ? ', not very effective' : ''}.`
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
