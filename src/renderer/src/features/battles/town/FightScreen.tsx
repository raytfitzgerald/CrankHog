// A fight, the whole window: the arena, and under it the games' box, what happened on the left and FIGHT, SWAP, REST
// and RUN on the right. Every fight in the town comes through here: trainers, gyms, wild pets and friends.
import { useMemo, useState } from 'react'
import { activePet, costOf, type Bout, type BoutEvent, type SideId } from '@core/battles/bout'
import { charges, type Bank } from '@core/battles/bank'
import { turnProblem, type Turn } from '@core/battles/match'
import { effectWords, moveById } from '@core/battles/moves'
import { petKind } from '@core/battles/pets'
import type { BattleType } from '@core/battles/types'
import { BattleArena } from '../arena/BattleArena'
import { GBox, MenuList, type Choice } from './game-ui'

const TYPE: Record<BattleType, string> = { sprint: 'Sprint', climb: 'Climb', diesel: 'Diesel', spin: 'Spin' }

export interface FightProps {
  bout: Bout
  logs: readonly BoutEvent[][]
  side: SideId
  /** Whose the other pets are, for the words: "Nell’s", "The wild", "Jo’s". */
  them: string
  theme?: string
  ribbon?: string
  bank: Bank
  /** Nothing spent (a practice fight). */
  practice?: boolean
  /** Take a turn. Left out when it isn't the rider's turn: the box says `status` instead. */
  onTurn?: (t: Turn) => void
  status?: string
  /** What RUN offers: walk out, give up, or just back to town. The first is the way out. */
  run: readonly Choice[]
  /** Said once it's over, in place of the menu. */
  over?: string
  /**
   * An energy gel (core/battles/items.ts), offered only where one may be used (wild, gyms, road guards; never a friend):
   * how many the rider has, what one costs, why not now, and taking it.
   */
  gel?: { have: number; price: number; why: string | null; use: () => void }
  busy?: boolean
}

type Menu = 'main' | 'fight' | 'swap' | 'run' | 'sure' | 'gel'

export function FightScreen(p: FightProps) {
  const { bout, logs, side } = p
  const [sure, setSure] = useState<Choice | null>(null)
  // a way out that costs something asks first
  const choose = (c: Choice) => {
    if (!c.warn) return c.run()
    setMenu('sure')
    setSure(c)
  }
  const mine = bout[side]
  const pet = activePet(mine)
  // back to the main menu as each round plays out
  const [opened, setOpened] = useState<{ menu: Menu; round: number }>({ menu: 'main', round: logs.length })
  const menu: Menu = opened.round === logs.length ? opened.menu : 'main'
  const setMenu = (m: Menu) => setOpened({ menu: m, round: logs.length })
  const [tip, setTip] = useState(0)
  const lines = useMemo(() => {
    const last = logs[logs.length - 1] ?? []
    return last.map((e) => eventWords(e, side, p.them)).filter((w): w is string => !!w)
  }, [logs, side, p.them])
  // what's said once it's over waits for the last round to play out in the arena, so the winning move is seen first
  // (opened already over, the arena says so as it first draws)
  const [played, setPlayed] = useState(p.over ? logs.length - 1 : logs.length)
  const over = p.over && played >= logs.length ? p.over : undefined
  const ending = !!p.over && !over
  const canAct = !!p.onTurn && !bout.winner && !p.busy && !p.over
  const prompt = over ?? (ending ? '' : canAct ? `What will ${pet.name} do?` : (p.status ?? ''))

  const moves = pet.moves.map((id) => {
    const m = moveById(id)
    const why = turnProblem(bout, side, { kind: 'move', moveId: id }, p.practice ? undefined : p.bank)
    return { id, m, why }
  })
  const shownMove = moves[tip]?.m
  const mainMenu: { key: string; label: string; disabled?: boolean; hint?: string; go: () => void }[] = [
    { key: 'fight', label: 'FIGHT', disabled: !canAct, go: () => setMenu('fight') },
    { key: 'swap', label: 'SWAP', disabled: !canAct || mine.pets.every((q, i) => i === mine.active || q.legs <= 0), go: () => setMenu('swap') },
    { key: 'rest', label: 'REST', disabled: !canAct, go: () => p.onTurn?.({ kind: 'rest' }) },
    ...(p.gel
      ? [
          {
            key: 'gel',
            label: 'GEL',
            disabled: !canAct || !!p.gel.why,
            hint: p.gel.why ?? (p.gel.have > 0 ? `${p.gel.have} in your bag` : `${p.gel.price} Hogbucks`),
            go: () => setMenu('gel'),
          },
        ]
      : []),
    { key: 'run', label: 'RUN', go: () => (p.run.length === 1 ? choose(p.run[0]!) : setMenu('run')) },
  ]

  return (
    <div className="absolute inset-0" data-testid="town-fight">
      <BattleArena
        fill
        bout={bout}
        logs={logs}
        side={side}
        theirs={p.them === 'The wild' ? 'The wild Hoggeymon’s' : `${p.them}’s`}
        theme={p.theme}
        ribbon={p.ribbon}
        onPlayed={setPlayed}
      />
      <GBox className="absolute inset-x-[2%] bottom-[2%] flex h-[18%] gap-[0.6em] px-[0.7em] py-[0.3em] text-[0.82em]">
        <div className="min-w-0 flex-1 overflow-hidden">
          <span className="block text-[0.95em] leading-snug font-semibold">{prompt}</span>
          {lines.slice(-2).map((l, i) => (
            <span key={i} className="block truncate text-[0.78em] leading-snug text-ink-dim">
              {l}
            </span>
          ))}
        </div>
        {!p.over && menu === 'main' && (
          <div className="w-[38%] shrink-0">
            <MenuList
              label="Fight"
              columns={2}
              items={mainMenu.map(({ go: _go, ...it }) => it)}
              onPick={(i) => mainMenu[i]?.go()}
              onBack={() => (p.run.length === 1 ? choose(p.run[0]!) : setMenu('run'))}
            />
          </div>
        )}
        {over && (
          <div className="w-[38%] shrink-0">
            <MenuList
              label="After the fight"
              items={p.run.map((c, i) => ({ key: `${i}`, label: c.label }))}
              onPick={(i) => p.run[i]?.run()}
              onBack={() => p.run[0]?.run()}
            />
          </div>
        )}
      </GBox>
      {menu === 'fight' && (
        <GBox className="absolute inset-x-[2%] bottom-[31%] px-[0.7em] py-[0.45em]" label="Moves">
          <MenuList
            label="Moves"
            columns={2}
            onMove={setTip}
            items={moves.map(({ id, m, why }) => ({
              key: id,
              label: m?.name ?? id,
              right: m ? TYPE[m.type] : undefined,
              hint: m
                ? `${costOf(mine, m)} Grit${m.power ? ` · ${m.power} power` : ''} · ${m.free || p.practice ? 'free' : `${charges(p.bank, id)} banked`}${why ? ` · ${why}` : ''}`
                : undefined,
              disabled: !!why,
            }))}
            onPick={(i) => {
              const mv = moves[i]
              if (mv && !mv.why) p.onTurn?.({ kind: 'move', moveId: mv.id })
            }}
            onBack={() => setMenu('main')}
          />
          {shownMove && (
            <span className="mt-[0.2em] block border-t-[0.1em] border-line pt-[0.2em] text-[0.75em] text-ink-dim">
              {effectWords(shownMove)}. {shownMove.does}
            </span>
          )}
        </GBox>
      )}
      {menu === 'swap' && (
        <GBox className="absolute right-[2%] bottom-[31%] w-[50%] px-[0.7em] py-[0.45em]" label="Swap">
          <MenuList
            label="Swap"
            items={mine.pets.map((q, i) => ({
              key: `${q.id}${i}`,
              label: q.name,
              right: i === mine.active ? 'in' : q.legs <= 0 ? 'bonked' : `Legs ${Math.round(q.legs)} / ${Math.round(q.stats.legs)}`,
              hint: petKind(q.id) ? `${petKind(q.id)!.name}, ${TYPE[petKind(q.id)!.type]}` : undefined,
              disabled: i === mine.active || q.legs <= 0,
            }))}
            onPick={(i) => p.onTurn?.({ kind: 'swap', to: i })}
            onBack={() => setMenu('main')}
          />
        </GBox>
      )}
      {menu === 'gel' && p.gel && (
        <GBox className="absolute right-[2%] bottom-[31%] w-[52%] px-[0.8em] py-[0.6em]" label="Energy gel">
          <p className="text-[0.95em] leading-snug font-semibold">Give {pet.name} an energy gel?</p>
          <p className="mt-[0.3em] mb-[0.5em] text-[0.85em] leading-snug">
            It gets 40 % of its Legs back, and that’s its turn. One gel a fight.{' '}
            {p.gel.have > 0 ? `You have ${p.gel.have}.` : `You have none: this buys one for ${p.gel.price} Hogbucks.`}
          </p>
          <MenuList
            label="Energy gel"
            items={[
              { key: 'go', label: p.gel.have > 0 ? 'Give the gel' : `Buy and give it (${p.gel.price})` },
              { key: 'no', label: 'Not now' },
            ]}
            onPick={(i) => {
              setMenu('main')
              if (i === 0) p.gel?.use()
            }}
            onBack={() => setMenu('main')}
          />
        </GBox>
      )}
      {menu === 'run' && (
        <GBox className="absolute right-[2%] bottom-[31%] w-[40%] px-[0.7em] py-[0.45em]" label="Run">
          <MenuList
            label="Run"
            items={[...p.run.map((c, i) => ({ key: `${i}`, label: c.label })), { key: 'stay', label: 'Fight on' }]}
            onPick={(i) => (i < p.run.length ? choose(p.run[i]!) : setMenu('main'))}
            onBack={() => setMenu('main')}
          />
        </GBox>
      )}
      {sure && (
        <GBox className="absolute right-[2%] bottom-[31%] w-[52%] px-[0.8em] py-[0.6em]" label="Are you sure?">
          <p className="text-[0.95em] leading-snug font-semibold">Are you sure?</p>
          <p className="mt-[0.3em] mb-[0.5em] text-[0.85em] leading-snug">{sure.warn}</p>
          <MenuList
            label="Are you sure?"
            items={[
              { key: 'stay', label: 'Fight on' },
              { key: 'go', label: sure.label },
            ]}
            onPick={(i) => {
              const c = sure
              setSure(null)
              if (i === 1) c.run()
              else setMenu('main')
            }}
            onBack={() => {
              setSure(null)
              setMenu('main')
            }}
          />
        </GBox>
      )}
    </div>
  )
}

function eventWords(e: BoutEvent, side: SideId, them: string): string | null {
  const who = (s: SideId) => (s === side ? 'Your' : them === 'The wild' ? 'The wild' : `${them}’s`)
  const nm = (id: string) => petKind(id)?.name ?? id
  switch (e.k) {
    case 'move':
      return `${who(e.side)} ${nm(e.pet)} used ${moveById(e.move)?.name ?? e.move}.`
    case 'rest':
      return `${who(e.side)} ${nm(e.pet)} rested.`
    case 'heal':
      return e.pet ? `${who(e.side)} ${nm(e.pet)} got ${Math.round(e.amount)} Legs back.` : `${who(e.side)} team got ${Math.round(e.amount)} Legs back.`
    case 'hit':
      return `${e.damage} damage${e.eff > 1 ? '. It’s very effective.' : e.eff < 1 ? '. Not very effective.' : '.'}`
    case 'reflect':
      return `A quarter came back: ${e.damage}.`
    case 'bonk':
      return `${who(e.side)} ${nm(e.pet)} bonked.`
    case 'in':
      return `${who(e.side)} ${nm(e.pet)} comes in.`
    case 'win':
      return e.side === side ? 'You won.' : them === 'The wild' ? 'It beat your team.' : `${them} won.`
    default:
      return null
  }
}
