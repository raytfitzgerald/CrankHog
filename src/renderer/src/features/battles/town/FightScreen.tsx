// A fight, the whole window: the arena, and under it the games' box, what happened on the left and FIGHT, SWAP, REST
// and RUN on the right. Every fight in the town comes through here: trainers, gyms, wild pets and friends.
import { useEffect, useMemo, useRef, useState } from 'react'
import { activePet, costOf, moveDamage, type Bout, type BoutEvent, type SideId } from '@core/battles/bout'
import { charges, type Bank } from '@core/battles/bank'
import { turnProblem, type Turn } from '@core/battles/match'
import { effectWords, moveById } from '@core/battles/moves'
import { kindWords, petKind, plainName } from '@core/battles/pets'
import { hitRange } from '@core/battles/luck'
import type { BattleType } from '@core/battles/types'
import { BattleArena } from '../arena/BattleArena'
import { GBox, MenuList, type Choice } from './game-ui'
import { useNow } from '../../../ui/useNow'
import { named, namesByKind, type FightName } from './fight-names'
import { NewestInView } from '../bout-words'
import { gradeWords, roundSummary } from '../bout-lines'
export type { FightName } from './fight-names'

const TYPE: Record<BattleType, string> = {
  sprint: 'Sprint',
  climb: 'Climb',
  diesel: 'Diesel',
  spin: 'Spin',
}

export interface FightProps {
  bout: Bout
  logs: readonly BoutEvent[][]
  side: SideId
  /** Whose the other pets are, for the words: "Nell’s", "The wild", "Jo’s". */
  them: string
  theme?: string
  ribbon?: string
  bank: Bank
  /** Said before the first round, ahead of the question: "A wild Drizzle Newt appeared." */
  opening?: string
  /** Moves a rider new to bouts would borrow, with no charge banked (core/battles/borrow.ts), and how many borrows this bout has left. */
  borrow?: { readonly ids: readonly string[]; readonly left: number }
  /** Nothing spent (a practice fight). */
  practice?: boolean
  /** Take a turn. Left out when it isn't the rider's turn: the box says `status` instead (and before the question when it is). */
  onTurn?: (t: Turn) => void
  status?: string
  /**
   * When the turn now runs out, for a fight against another rider: shown counting down, since a turn missed loses the
   * bout (the players' test, December 2026). Left out for fights with no clock.
   */
  dueAt?: number
  /** A miss now would be forgiven as a rest (the first in a row): the clock says so rather than "or the bout is lost". */
  forgiven?: boolean
  /** What RUN offers: walk out, give up, or just back to town. The first is the way out. */
  run: readonly Choice[]
  /** Said once it's over, in place of the menu. */
  over?: string
  /**
   * An energy gel (core/battles/items.ts), offered only where one may be used (wild, gyms, road guards; never a friend):
   * how many the rider has, what one costs, why not now, and taking it.
   */
  gel?: { have: number; price: number; why: string | null; use: () => void }
  /**
   * A Hog ball, in a wild fight only (core/battles/throw.ts): how many are in the bag, the chance now, and throwing
   * one, which says caught or not (null when it couldn't be thrown). `after` runs once the ball has settled on screen.
   */
  ball?: {
    have: number
    chance: number
    words: string
    /** A throw cut short (the app closed with the ball in the air): it lands as the fight opens. */
    held?: boolean
    throw: () => Promise<boolean | null>
    after: (caught: boolean) => void
  }
  /** The fight is played with luck (core/battles/luck.ts): the move menu shows each move's usual range of damage. */
  lucky?: boolean
  /** Rounds the rider threw a ball in and missed, so the box says so rather than that the pet rested. */
  throws?: readonly number[]
  busy?: boolean
  /** Why the last thing asked couldn't be done (a gel refused): said in the box, the fight going on, the turn not spent. */
  note?: string | null
  /**
   * The rider's own names for the team, place by place, so a nicknamed one fights under its name (players' test). A
   * place's name is used only where the fight's pet there is of the same kind (a team changed since the fight began
   * lends nothing).
   */
  names?: readonly FightName[]
  /** The rider's own names by kind, for a kind they have one of: what a place no longer matching falls back on. */
  byKind?: Readonly<Record<string, string>>
}

/** A throw on screen: flying, wobbling (n of 3), then how it came out. */
type Throwing = { step: 'fly' } | { step: 'wobble'; n: number; caught: boolean } | { step: 'done'; caught: boolean }

/** The fight menu's order, read across: FIGHT, BALL, SWAP over REST, GEL, RUN (two columns when there are only four). */
const MENU_ORDER = ['fight', 'ball', 'swap', 'rest', 'gel', 'run']
const WOBBLE_MS = 650

type Menu = 'main' | 'fight' | 'swap' | 'run' | 'sure' | 'gel' | 'ball'

export function FightScreen(p: FightProps) {
  // while a ball is in the air the fight holds still: the wild one's go after a miss plays once the ball has settled
  const [throwing, setThrowing] = useState<Throwing | null>(null)
  const [held, setHeld] = useState<{
    bout: Bout
    logs: readonly BoutEvent[][]
  } | null>(null)
  const bout = useMemo(() => named(held?.bout ?? p.bout, p.side, p.names, p.byKind), [held, p.bout, p.side, p.names, p.byKind])
  const logs = held?.logs ?? p.logs
  const { side } = p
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
  const [opened, setOpened] = useState<{ menu: Menu; round: number }>({
    menu: 'main',
    round: logs.length,
  })
  // a menu of moves, swaps or the gel closes once the turn is taken (nothing to pick while waiting) or the fight is over
  const pickable = !!p.onTurn && !p.over && !bout.winner
  const menu: Menu = opened.round === logs.length && (pickable || opened.menu === 'sure' || opened.menu === 'run') ? opened.menu : 'main'
  const setMenu = (m: Menu) => setOpened({ menu: m, round: logs.length })
  const [tip, setTip] = useState(0)
  // the boxes opened over the bottom one sit just above it, however tall its lines make it (the players' test: at
  // 844x390 the moves box hid half the last round's damage)
  const bottomBox = useRef<HTMLDivElement>(null)
  const [bottomH, setBottomH] = useState(0)
  useEffect(() => {
    const el = bottomBox.current
    if (!el) return
    const read = () => setBottomH(el.offsetHeight)
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const overBottom = bottomH
    ? { bottom: `calc(2% + ${bottomH}px + 0.4em)`, maxHeight: `calc(96% - ${bottomH}px - 0.4em)`, overflowY: 'auto' as const }
    : { bottom: '31%' }
  const shownLines = useMemo(() => {
    const last = logs[logs.length - 1] ?? []
    const threw = !!p.throws?.includes(logs.length - 1)
    const byKind = namesByKind(bout, side, p.names, p.byKind)
    return last.map((e) => (threw && e.k === 'rest' && e.side === side ? 'The Hog ball missed.' : eventWords(e, side, p.them, byKind))).filter((w): w is string => !!w)
  }, [logs, side, p.them, p.throws, p.names, p.byKind, bout])
  // what's said once it's over waits for the last round to play out in the arena, so the winning move is seen first
  // (opened already over, the arena says so as it first draws)
  const [played, setPlayed] = useState(p.over ? logs.length - 1 : logs.length)
  // a round's words wait for the arena too, so the box never tells the end before the picture shows it
  const playing = played < logs.length
  const lastRound = logs[logs.length - 1]
  // one short line for what just happened, as in the games (Ray, 26 December 2026: "get rid of all the text"); a throw
  // that missed says so, and the round's whole log stays in the bout's log
  const threwLast = !!p.throws?.includes(logs.length - 1)
  const lines = playing || !lastRound?.length ? [] : threwLast ? shownLines.slice(-1) : [roundSummary(lastRound, side)]
  const over = p.over && !playing ? p.over : undefined
  const ending = !!p.over && !over
  const canAct = !!p.onTurn && !bout.winner && !p.busy && !p.over && !throwing && !playing
  const kn = kindWords(activePet(bout[side === 'a' ? 'b' : 'a'])?.id ?? '')
  const throwWords = throwing && throwSays(throwing, kn)
  const prompt = throwWords || (over ?? (ending || playing ? '' : canAct ? `${!logs.length && p.opening ? `${p.opening} ` : ''}${p.status ? `${p.status} ` : ''}What will ${plainName(pet.name)} do?` : (p.status ?? '')))
  const reduce = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  const throwBall = async () => {
    const b = p.ball
    if (!b) return
    setMenu('main')
    setHeld({ bout: p.bout, logs: p.logs })
    setThrowing({ step: 'fly' })
    const caught = await b.throw()
    if (caught === null) {
      setThrowing(null)
      setHeld(null)
      return
    }
    // a catch wobbles three times; a miss breaks free after one or two, by the throw (nothing random on screen either)
    const wobbles = caught ? 3 : p.logs.length % 2 ? 2 : 1
    const wait = (ms: number) => new Promise((r) => setTimeout(r, reduce ? Math.min(ms, 500) : ms))
    await wait(450)
    for (let n = 1; n <= wobbles; n++) {
      setThrowing({ step: 'wobble', n, caught })
      await wait(WOBBLE_MS)
    }
    setThrowing({ step: 'done', caught })
    await wait(1300)
    setThrowing(null)
    setHeld(null)
    b.after(caught)
  }
  // a ball left in the air by a closed app lands once the arena has drawn
  const resumed = useRef(false)
  useEffect(() => {
    if (!p.ball?.held || resumed.current || throwing || playing) return
    resumed.current = true
    void throwBall()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.ball?.held, playing])

  const moves = pet.moves.map((id) => {
    const m = moveById(id)
    const why = turnProblem(bout, side, { kind: 'move', moveId: id }, p.practice ? undefined : p.bank)
    return { id, m, why }
  })
  // a move borrowed by a rider new to bouts says so, and how many more this bout may borrow
  const bankWords = (id: string): string =>
    p.borrow?.ids.includes(id) ? `borrowed, ${p.borrow.left} left this bout` : `${charges(p.bank, id)} banked`
  const shownMove = moves[tip]?.m
  // with luck, what a move would land on the one in the ring now, as its usual range; without, its power as before
  const hitWords = (id: string, power: number): string => {
    if (!p.lucky) return `${power} power`
    const [lo, hi] = hitRange(moveDamage(bout, side, id))
    return lo === hi ? `${lo} damage` : `${lo} to ${hi} damage`
  }
  const mainMenu: {
    key: string
    label: string
    disabled?: boolean
    hint?: string
    go: () => void
  }[] = [
    {
      key: 'fight',
      label: 'FIGHT',
      disabled: !canAct,
      go: () => setMenu('fight'),
    },
    {
      key: 'swap',
      label: 'SWAP',
      disabled: !canAct || mine.pets.every((q, i) => i === mine.active || q.legs <= 0),
      go: () => setMenu('swap'),
    },
    {
      key: 'rest',
      label: 'REST',
      disabled: !canAct,
      go: () => p.onTurn?.({ kind: 'rest' }),
    },
    ...(p.ball
      ? [
          {
            key: 'ball',
            label: 'BALL',
            disabled: !canAct || p.ball.have <= 0,
            // the chance alone, so it fits a third of the box at 1280 by 800 (players' test); its words are on the throw's box
            hint: p.ball.have > 0 ? `${Math.round(p.ball.chance * 100)} % chance` : 'None left',
            go: () => setMenu('ball'),
          },
        ]
      : []),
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
    {
      key: 'run',
      label: 'RUN',
      go: () => (p.run.length === 1 ? choose(p.run[0]!) : setMenu('run')),
    },
  ].sort((x, y) => MENU_ORDER.indexOf(x.key) - MENU_ORDER.indexOf(y.key))

  return (
    <div className="absolute inset-0 overflow-hidden" data-testid="town-fight">
      <BattleArena
        fill
        bout={bout}
        logs={logs}
        side={side}
        theirs={p.them === 'The wild' ? 'The wild Hoggeymon’s' : `${p.them}’s`}
        theme={p.theme}
        ribbon={p.ribbon}
        onPlayed={setPlayed}
        what={p.ball ? 'wild fight' : p.practice ? 'practice fight' : p.dueAt !== undefined ? 'friend bout' : 'fight'}
        inBall={!!throwing && throwing.step !== 'fly' && (throwing.step !== 'done' || throwing.caught)}
      />
      {throwing && <ThrownBall throwing={throwing} reduce={reduce} />}
      {p.ball && (
        // the bag's Hog balls in every arena (the ribbon only shows in some)
        <span
          className="absolute top-2 left-1/2 -translate-x-1/2 rounded-md bg-black/50 px-2 py-0.5 font-display text-xs text-white/80"
          data-testid="balls-in-bag"
        >
          {p.ball.have ? `${p.ball.have} Hog ball${p.ball.have === 1 ? '' : 's'}` : 'No Hog balls'}
        </span>
      )}
      <GBox boxRef={bottomBox} className="absolute inset-x-[2%] bottom-[2%] flex min-h-[18%] items-start gap-[0.6em] px-[0.7em] py-[0.3em] text-[0.82em]">
        <div className="min-w-0 flex-1 overflow-hidden">
          <span className="block text-[0.95em] leading-snug font-semibold whitespace-pre-line">{prompt}</span>
          {p.note && !p.over && (
            <span className="block text-[0.8em] leading-snug text-bad" role="alert" data-testid="fight-note">
              {p.note}
            </span>
          )}
          {/* the turn's clock in the box, on a line of its own, never over the arena's names and Legs */}
          {p.dueAt !== undefined && !p.over && !bout.winner && <TurnClock dueAt={p.dueAt} mine={!!p.onTurn} them={p.them} forgiven={!!p.forgiven} />}
          {/* everything the last round said, both sides' hits named, scrolling where it runs long */}
          {/* the newest kept in view: the last hit's damage never waits behind a scroll (the players' test) */}
          <NewestInView className="max-h-[3.2em] overflow-y-auto text-[0.78em] leading-snug text-ink-dim" lines={lines} />
        </div>
        {!p.over && menu === 'main' && (
          // up to six choices (FIGHT, BALL, SWAP over REST, GEL, RUN), each with room for its small line under it
          <div className="w-[50%] shrink-0">
            <MenuList
              label="Fight"
              columns={mainMenu.length > 4 ? 3 : 2}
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
        <GBox className="absolute inset-x-[2%] px-[0.7em] py-[0.45em]" style={overBottom} label="Moves">
          <MenuList
            label="Moves"
            columns={2}
            onMove={setTip}
            items={moves.map(({ id, m, why }) => ({
              key: id,
              label: m?.name ?? id,
              right: m ? TYPE[m.type] : undefined,
              // a gray move says why first, so the reason is what's read
              hint: m
                ? why
                  ? `${why} · ${m.free || p.practice ? 'free' : bankWords(id)}`
                  : `${costOf(mine, m)} Grit${m.power ? ` · ${hitWords(id, m.power)}` : ''} · ${m.free || p.practice ? 'free' : bankWords(id)}`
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
        <GBox className="absolute right-[2%] w-[50%] px-[0.7em] py-[0.45em]" style={overBottom} label="Swap">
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
        <GBox className="absolute right-[2%] w-[52%] px-[0.8em] py-[0.6em]" style={overBottom} label="Energy gel">
          <p className="text-[0.95em] leading-snug font-semibold">Give {pet.name} an energy gel?</p>
          <p className="mt-[0.3em] mb-[0.5em] text-[0.85em] leading-snug">
            It gets 40 % of its Legs back, and that’s its turn. One gel a fight.{' '}
            {p.gel.have > 0 ? `You have ${p.gel.have}.` : `You have none: this buys one for ${p.gel.price} Hogbucks.`}
          </p>
          <MenuList
            label="Energy gel"
            items={[
              {
                key: 'go',
                label: p.gel.have > 0 ? 'Give the gel' : `Buy and give it (${p.gel.price})`,
              },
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
      {menu === 'ball' && p.ball && (
        <GBox className="absolute right-[2%] w-[52%] px-[0.8em] py-[0.6em]" style={overBottom} label="Hog ball">
          <p className="text-[0.95em] leading-snug font-semibold">Throw a Hog ball at the wild {kn}?</p>
          <div
            className="mt-[0.4em] flex items-center gap-[0.5em]"
            role="meter"
            aria-label="Chance it holds"
            aria-valuenow={Math.round(p.ball.chance * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <span className="eyebrow shrink-0">Chance</span>
            <span className="relative h-[0.55em] flex-1 overflow-hidden rounded-full bg-line">
              <span className="absolute inset-y-0 left-0 rounded-full bg-accent" style={{ width: `${Math.round(p.ball.chance * 100)}%` }} />
            </span>
            <span className="shrink-0 font-display">
              {p.ball.words}, {Math.round(p.ball.chance * 100)} %
            </span>
          </div>
          <p className="mt-[0.3em] mb-[0.5em] text-[0.85em] leading-snug">
            The more it’s worn down, the better your chance. A miss uses the ball and your turn. Knock it out and it can’t be caught. You have {p.ball.have}.
          </p>
          <MenuList
            label="Hog ball"
            items={[
              { key: 'go', label: 'Throw it', disabled: p.ball.have <= 0 },
              { key: 'no', label: 'Not now' },
            ]}
            onPick={(i) => (i === 0 ? void throwBall() : setMenu('main'))}
            onBack={() => setMenu('main')}
          />
        </GBox>
      )}
      {menu === 'run' && (
        <GBox className="absolute right-[2%] w-[40%] px-[0.7em] py-[0.45em]" style={overBottom} label="Run">
          <MenuList
            label="Run"
            items={[...p.run.map((c, i) => ({ key: `${i}`, label: c.label })), { key: 'stay', label: 'Fight on' }]}
            onPick={(i) => (i < p.run.length ? choose(p.run[i]!) : setMenu('main'))}
            onBack={() => setMenu('main')}
          />
        </GBox>
      )}
      {sure && (
        <GBox className="absolute right-[2%] w-[52%] px-[0.8em] py-[0.6em]" style={overBottom} label="Are you sure?">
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

/** What the box says while a ball is out. */
function throwSays(t: Throwing, kn: string): string {
  if (t.step === 'fly') return 'You throw a Hog ball…'
  if (t.step === 'wobble') return ['It wobbles…', 'It wobbles again…', 'One more…'][t.n - 1] ?? 'It wobbles…'
  return t.caught ? `Gotcha. The wild ${kn} is caught.` : `It broke free.`
}

/**
 * The ball over the wild one: thrown in an arc, rocking side to side once a wobble, then held still with a star (caught)
 * or burst open (free). Under Reduce Motion it sits still and only the words move on.
 */
function ThrownBall({ throwing: t, reduce }: { throwing: Throwing; reduce: boolean }) {
  const tilt = t.step === 'wobble' && !reduce ? (t.n % 2 ? -22 : 22) : 0
  const flying = t.step === 'fly' && !reduce
  const burst = t.step === 'done' && !t.caught
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute"
      style={{
        // it lands where the wild one stood, which goes into it (the arena's FOE spot, 234 by 112 of 320 by 180)
        left: flying ? '30%' : '70%',
        top: flying ? '62%' : '51.5%',
        width: '6%',
        aspectRatio: '1',
        transition: reduce ? 'none' : 'left 420ms ease-out, top 420ms cubic-bezier(.2,-0.8,.6,1)',
      }}
    >
      <svg
        viewBox="0 0 16 16"
        className="h-full w-full"
        style={{
          imageRendering: 'pixelated',
          transform: `rotate(${tilt}deg)`,
          transition: reduce ? 'none' : 'transform 160ms ease-in-out',
        }}
      >
        {burst ? (
          <g fill="#f5f0e6">
            <rect x="2" y="2" width="2" height="2" />
            <rect x="12" y="2" width="2" height="2" />
            <rect x="2" y="12" width="2" height="2" />
            <rect x="12" y="12" width="2" height="2" />
            <rect x="7" y="0" width="2" height="2" />
            <rect x="7" y="14" width="2" height="2" />
          </g>
        ) : (
          <>
            <rect x="4" y="2" width="8" height="12" fill="#1a1a22" />
            <rect x="2" y="4" width="12" height="8" fill="#1a1a22" />
            <rect x="5" y="3" width="6" height="5" fill="#d4485a" />
            <rect x="3" y="5" width="10" height="3" fill="#d4485a" />
            <rect x="5" y="9" width="6" height="4" fill="#f5f0e6" />
            <rect x="3" y="9" width="10" height="2" fill="#f5f0e6" />
            <rect x="3" y="8" width="10" height="1" fill="#1a1a22" />
            <rect x="7" y="7" width="2" height="3" fill="#f5f0e6" stroke="#1a1a22" strokeWidth="0.5" />
            {t.step === 'done' && t.caught && <rect x="12" y="0" width="3" height="3" fill="#f2c94c" />}
          </>
        )}
      </svg>
    </div>
  )
}

function eventWords(e: BoutEvent, side: SideId, them: string, names?: Readonly<Record<string, string>>): string | null {
  const who = (s: SideId) => (s === side ? 'Your' : them === 'The wild' ? 'The wild' : `${them}’s`)
  // the rider's own go by their names: "Your Zippy used Spin-up."
  const nm = (id: string, s: SideId = 'side' in e ? e.side : side) => (s === side && names?.[id]) || kindWords(id, id)
  switch (e.k) {
    case 'move':
      return `${who(e.side)} ${nm(e.pet)} used ${moveById(e.move)?.name ?? e.move}.${softWords(e.clean, e.side === side)}`
    case 'rest':
      return `${who(e.side)} ${nm(e.pet)} rested.`
    case 'missed':
      return e.side === side ? 'You missed the clock, so it was a rest. Miss the next one too and the bout is lost.' : `${them} missed the clock, so it was a rest.`
    case 'heal':
      return e.pet ? `${who(e.side)} ${nm(e.pet)} got ${Math.round(e.amount)} Legs back.` : `${who(e.side)} team got ${Math.round(e.amount)} Legs back.`
    case 'hit':
      return `${e.crit ? 'A critical hit: ' : ''}${e.damage} damage${e.eff > 1 ? '. It’s very effective.' : e.eff < 1 ? '. Not very effective.' : '.'}`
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

/** Time left on the turn, for a fight against another rider: near the end it says what missing it means. */
function TurnClock({ dueAt, mine, them, forgiven }: { dueAt: number; mine: boolean; them: string; forgiven: boolean }) {
  const now = useNow(1000)
  const left = Math.max(0, Math.ceil((dueAt - now) / 1000))
  const clock = left >= 3600 ? `${Math.floor(left / 3600)} h ${Math.floor((left % 3600) / 60)} min` : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
  // one missed turn is forgiven as a rest; a second in a row loses (*_pet_bouts_together.sql)
  const words = mine ? `${clock} to pick${left <= 30 ? (forgiven ? ', or it’s a rest' : ', or the bout is lost') : ''}` : `${them} has ${clock} to pick`
  return (
    <span className={`block font-display text-[0.9em] leading-snug ${mine && left <= 30 ? 'text-bad' : 'text-ink'}`} data-testid="turn-clock" role="timer">
      {words}
    </span>
  )
}

/**
 * A move ridden under what it asked hits softer (only on the bike: off it a move is always clean), and says so with how
 * hard it landed (the players' test: "used Switchback." said nothing of the miss).
 */
function softWords(clean: number, mine: boolean): string {
  if (clean >= 0.995) return ''
  return ` ${mine ? 'Ridden' : 'They rode it'} under what it asked: ${gradeWords(clean)} at ${Math.round(clean * 100)} %.`
}
