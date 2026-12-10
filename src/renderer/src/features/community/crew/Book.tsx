// The crew's book on the race's bike splits. Play money: CrankHog never holds
// or moves any, and riders settle up between themselves. The odds come from
// each rider's line (their own device's prediction and their coach's take);
// a bet goes to the crew's bookie when there is one, or is offered to the
// crew for anyone to take. Nobody is paid by their own slow ride on a line
// that names them (core/crew-race/book.ts checkBet, and the database again).
// After the race the app grades every bet and nets what each pair owes;
// whoever is owed marks it settled.
import { useMemo, useState } from 'react'
import { Check, ChevronDown, ChevronUp, HandCoins, Plus, X } from 'lucide-react'
import type { Crew } from '@cloud/community'
import type { CrewRace } from '@cloud/crew-race'
import { checkBet, describeBet, describeLeg, formatSplit, gradeBet, ledger, withMissingAsDns } from '@core/crew-race/book'
import { lineOf, resultsDueAt } from '@core/crew-race/card'
import { fastestOdds, formatOdds, h2hOdds, lineMenu, parlayOdds, profit, type Offer } from '@core/crew-race/odds'
import type { Bet, Leg, Line, RaceResult } from '@core/crew-race/types'
import { community } from '../../../community/client'
import { Button } from '../../../ui/Button'
import { Card, CardBody, CardHeader } from '../../../ui/Card'
import { cn } from '../../../ui/cn'
import { Input, Select } from '../../../ui/form'
import { useNow } from '../../../ui/useNow'
import { RiderFace } from '../shared'
import { money } from './format'
import type { CrewRaceState } from './use-crew-race'

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e))

/** The alternative lines nearest the main one, three either side, in order. */
const nearest = (offers: readonly Offer[], mainS: number) => {
  const below = offers.filter((o) => o.lineS < mainS).slice(-3)
  const above = offers.filter((o) => o.lineS > mainS).slice(0, 3)
  return [...below, ...above]
}

/** Two legs are the same bet line (to swap one for the other on the slip). */
const sameLine = (a: Leg, b: Leg) => JSON.stringify({ ...a, odds: 0 }) === JSON.stringify({ ...b, odds: 0 })

function OddsButton({ leg, label, slip, onToggle, blocked }: { leg: Leg; label: string; slip: readonly Leg[]; onToggle: (l: Leg) => void; blocked: string | null }) {
  const on = slip.some((l) => sameLine(l, leg))
  return (
    <button
      type="button"
      disabled={!!blocked}
      title={blocked ?? undefined}
      onClick={() => onToggle(leg)}
      className={cn(
        'flex min-w-[7.5rem] items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        on ? 'border-accent bg-accent/15 text-ink' : 'border-line hover:bg-panel-2',
      )}
      aria-pressed={on}
    >
      <span className="truncate">{label}</span>
      <span className="font-display tabular-nums">{formatOdds(leg.odds)}</span>
    </button>
  )
}

export function Book({ crew, race, state, me, people, reload }: { crew: Crew; race: CrewRace; state: CrewRaceState; me: string | null; people: ReadonlyMap<string, string>; reload: () => Promise<void> }) {
  const now = useNow(30_000)
  const [more, setMore] = useState(false)
  const [slip, setSlip] = useState<Leg[]>([])
  const [stake, setStake] = useState('10')
  const [via, setVia] = useState<Bet['via'] | null>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [askWho, setAskWho] = useState('')

  const entries = state.entries
  const lines = useMemo(() => entries.map((e) => lineOf(e.userId, e.shares ? e.card : null)).filter((l): l is Line => l !== null), [entries])
  const inBook = useMemo(() => new Set(lines.map((l) => l.userId)), [lines])
  const name = (id: string) => (id === me ? 'You' : (entries.find((e) => e.userId === id)?.name ?? people.get(id) ?? 'Rider'))
  /** A rider's name inside a sentence. */
  const inner = (id: string) => (id === me ? 'you' : name(id))
  const open = now < race.startsAt
  const bookie = race.bookieStatus === 'accepted' ? race.bookie : null
  const owner = crew.owner === me
  const usingVia: Bet['via'] = via ?? (bookie && bookie !== me ? 'book' : 'offer')

  const results = useMemo(() => {
    const m = new Map<string, RaceResult>()
    for (const e of entries) if (e.result) m.set(e.userId, e.result)
    return withMissingAsDns(m, [...inBook], now, resultsDueAt(race.raceOn))
  }, [entries, inBook, now, race.raceOn])
  const field = useMemo(() => [...inBook], [inBook])
  const grade = (b: Bet) => gradeBet(b, results, field, { now, closesAt: race.startsAt })

  const blockedFor = (leg: Leg): string | null => (me ? checkBet({ legs: [leg], bettor: me, via: 'offer', counter: null, bookie, inBook }) : 'Sign in to bet.')
  const toggle = (leg: Leg) => {
    setMsg(null)
    setSlip((s) => {
      if (s.some((l) => sameLine(l, leg))) return s.filter((l) => !sameLine(l, leg))
      // a rider's line replaces any other leg about them: a parlay's legs are each about a different rider
      const riders = new Set([leg.rider, ...(leg.market === 'h2h' ? [leg.other] : [])])
      const kept = s.filter((l) => !riders.has(l.rider) && !(l.market === 'h2h' && riders.has(l.other)))
      return [...kept, leg].slice(-6)
    })
  }

  const stakeN = Math.round(Number(stake))
  const odds = slip.length > 0 ? parlayOdds(slip.map((l) => l.odds)) : 0
  const win = slip.length > 0 && stakeN >= 1 ? profit(stakeN, odds) : 0
  const slipProblem = me && slip.length > 0 ? checkBet({ legs: slip, bettor: me, via: usingVia, counter: null, bookie, inBook }) : null

  const act = async (fn: () => Promise<unknown>, after?: () => void) => {
    setBusy(true)
    setMsg(null)
    try {
      await fn()
      after?.()
      await reload()
    } catch (e) {
      setMsg(errorText(e))
    } finally {
      setBusy(false)
    }
  }

  const place = () => {
    if (!(stakeN >= 1 && stakeN <= 100)) return setMsg('A bet is $1 to $100.')
    if (slipProblem) return setMsg(slipProblem)
    void act(() => community.placeBet(race.id, usingVia, slip, odds, stakeN), () => setSlip([]))
  }

  const bets = state.bets
  const offers = bets.filter((b) => b.via === 'offer' && b.counter === null && open)
  const matched = bets.filter((b) => b.counter !== null)
  const owed = ledger(matched, grade)
  const squared = (from: string, to: string) => state.squares.find((s) => s.payer === from && s.payee === to)
  const allIn = matched.length > 0 && matched.every((b) => grade(b).outcome !== 'pending')
  const crewIds = [...new Set([...entries.map((e) => e.userId), ...people.keys()])]

  const offerRow = (o: Offer, l: Line) => (
    <div key={o.lineS} className="flex flex-wrap items-center gap-2">
      <span className="w-14 font-display text-sm tabular-nums text-ink-dim">{formatSplit(o.lineS)}</span>
      <OddsButton leg={{ market: 'ou', rider: l.userId, side: 'under', lineS: o.lineS, odds: o.under }} label="Under" slip={slip} onToggle={toggle} blocked={open ? blockedFor({ market: 'ou', rider: l.userId, side: 'under', lineS: o.lineS, odds: o.under }) : 'Betting closed when the race started.'} />
      <OddsButton leg={{ market: 'ou', rider: l.userId, side: 'over', lineS: o.lineS, odds: o.over }} label="Over" slip={slip} onToggle={toggle} blocked={open ? blockedFor({ market: 'ou', rider: l.userId, side: 'over', lineS: o.lineS, odds: o.over }) : 'Betting closed when the race started.'} />
    </div>
  )

  return (
    <Card data-testid="race-book">
      <CardHeader
        title="The book"
        subtitle="Play money on the bike splits. CrankHog never holds or moves money: settle up between yourselves."
        actions={
          <span className="inline-flex items-center gap-1.5 text-sm text-ink-dim">
            <HandCoins className="size-4" />
            {bookie ? `${name(bookie)} ${bookie === me ? 'run' : 'runs'} the book` : 'No bookie: bets go person to person'}
          </span>
        }
      />
      <CardBody className="space-y-5">
        {/* the bookie */}
        {race.bookieStatus === 'asked' && race.bookie === me && (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-accent/40 bg-accent/5 p-3 text-sm">
            <span className="flex-1">You’ve been asked to run the book: every bet placed with the book is against you.</span>
            <Button size="sm" variant="primary" disabled={busy} onClick={() => void act(() => community.answerBookie(race.id, true))}>
              Run the book
            </Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => void act(() => community.answerBookie(race.id, false))}>
              No thanks
            </Button>
          </div>
        )}
        {owner && open && !bets.some((b) => b.via === 'book') && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {race.bookieStatus === 'asked' && race.bookie !== me && <span className="text-ink-dim">Waiting for {race.bookieName ?? 'them'} to say yes.</span>}
            <Select value={askWho} onChange={(e) => setAskWho(e.target.value)} aria-label="Bookie" className="w-auto">
              <option value="">{race.bookie ? 'Someone else' : 'Pick a bookie'}</option>
              {crewIds.map((id) => (
                <option key={id} value={id}>
                  {id === me ? 'Me' : name(id)}
                </option>
              ))}
            </Select>
            <Button size="sm" disabled={busy || !askWho} onClick={() => void act(() => community.askBookie(race.id, askWho), () => setAskWho(''))} data-testid="ask-bookie">
              {askWho === me ? 'Run it myself' : 'Ask them'}
            </Button>
            {race.bookie && (
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => void act(() => community.dropBookie(race.id))}>
                No bookie
              </Button>
            )}
          </div>
        )}

        {!open ? (
          <p className="text-sm text-ink-dim">Betting closed when the race started.</p>
        ) : lines.length === 0 ? (
          <p className="text-sm text-ink-dim">Nothing to bet on yet: lines open once riders who share their prediction have one.</p>
        ) : (
          <div className="space-y-3">
            {lines.map((l) => {
              const menu = lineMenu(l)
              const e = entries.find((x) => x.userId === l.userId)!
              return (
                <div key={l.userId} className="rounded-2xl border border-line p-3" data-testid="book-rider">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <RiderFace rider={e} size="sm" />
                    <span className="font-semibold">{name(l.userId)}</span>
                    <span className="text-sm text-ink-dim">predicted {formatSplit(l.centerS, true)}</span>
                    {e.card?.line?.note && <span className="w-full text-xs text-ink-dim">{(e.card.line.coachName ? `${e.card.line.coachName}: ` : '') + e.card.line.note}</span>}
                  </div>
                  {menu.main && offerRow(menu.main, l)}
                  {more && menu.more.length > 0 && <div className="mt-2 space-y-1.5 border-t border-line pt-2">{nearest(menu.more, menu.main?.lineS ?? l.centerS).map((o) => offerRow(o, l))}</div>}
                </div>
              )
            })}
            {more && lines.length > 1 && (
              <>
                <div className="rounded-2xl border border-line p-3">
                  <div className="mb-2 text-sm font-semibold">Head to head</div>
                  <div className="space-y-1.5">
                    {lines.flatMap((a, i) =>
                      lines.slice(i + 1).map((b) => {
                        const h = h2hOdds(a, b)
                        if (!h) return null
                        const la: Leg = { market: 'h2h', rider: a.userId, other: b.userId, odds: h.a }
                        const lb: Leg = { market: 'h2h', rider: b.userId, other: a.userId, odds: h.b }
                        return (
                          <div key={`${a.userId}-${b.userId}`} className="flex flex-wrap gap-2">
                            <OddsButton leg={la} label={`${name(a.userId)} to beat ${name(b.userId)}`} slip={slip} onToggle={toggle} blocked={open ? blockedFor(la) : 'Betting closed.'} />
                            <OddsButton leg={lb} label={`${name(b.userId)} to beat ${name(a.userId)}`} slip={slip} onToggle={toggle} blocked={open ? blockedFor(lb) : 'Betting closed.'} />
                          </div>
                        )
                      }),
                    )}
                  </div>
                </div>
                <div className="rounded-2xl border border-line p-3">
                  <div className="mb-2 text-sm font-semibold">Fastest bike split</div>
                  <div className="flex flex-wrap gap-2">
                    {fastestOdds(lines).map((f) => {
                      const leg: Leg = { market: 'fastest', rider: f.userId, odds: f.odds }
                      return <OddsButton key={f.userId} leg={leg} label={name(f.userId)} slip={slip} onToggle={toggle} blocked={open ? blockedFor(leg) : 'Betting closed.'} />
                    })}
                  </div>
                </div>
              </>
            )}
            <Button size="sm" variant="ghost" onClick={() => setMore((m) => !m)} data-testid="book-more">
              {more ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />} {more ? 'Fewer lines' : 'More lines'}
            </Button>
          </div>
        )}

        {/* the bet slip */}
        {slip.length > 0 && open && (
          <div className="space-y-3 rounded-2xl border border-accent/50 bg-accent/5 p-3" data-testid="bet-slip">
            <div className="flex items-center justify-between">
              <span className="font-semibold">{slip.length > 1 ? `Parlay, ${slip.length} legs` : 'Bet slip'}</span>
              <span className="font-display text-lg tabular-nums">{formatOdds(odds)}</span>
            </div>
            <ul className="space-y-1 text-sm">
              {slip.map((l) => (
                <li key={JSON.stringify(l)} className="flex items-center gap-2">
                  <span className="flex-1">{describeLeg(l, name)}</span>
                  <span className="font-display tabular-nums text-ink-dim">{formatOdds(l.odds)}</span>
                  <button type="button" className="p-1 text-ink-faint hover:text-ink" aria-label="Take it off the slip" onClick={() => toggle(l)}>
                    <X className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span>Stake $</span>
              <Input className="w-20 tabular-nums" inputMode="numeric" value={stake} onChange={(e) => setStake(e.target.value.replace(/\D/g, '').slice(0, 3))} aria-label="Stake in dollars" data-testid="bet-stake" />
              {stakeN >= 1 && (
                <span className="text-ink-dim">
                  wins <span className="font-semibold text-ink">{money(win)}</span> · you get back <span className="font-semibold text-ink">{money(stakeN + win)}</span>
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {bookie && bookie !== me && (
                <Select value={usingVia} onChange={(e) => setVia(e.target.value as Bet['via'])} aria-label="Who takes it" className="w-auto">
                  <option value="book">With the bookie ({name(bookie)})</option>
                  <option value="offer">Offer it to the crew</option>
                </Select>
              )}
              <Button variant="primary" disabled={busy || !!slipProblem || !(stakeN >= 1 && stakeN <= 100)} onClick={place} data-testid="place-bet">
                <Plus className="size-4" /> Place bet
              </Button>
              {slipProblem && <span className="text-bad">{slipProblem}</span>}
            </div>
          </div>
        )}
        {msg && <p className="text-sm text-bad">{msg}</p>}

        {offers.length > 0 && (
          <div className="space-y-2">
            <div className="text-sm font-semibold">Waiting for a taker</div>
            <ul className="divide-y divide-line">
              {offers.map((b) => {
                const takeProblem = me && b.bettor !== me ? checkBet({ legs: b.legs, bettor: b.bettor, via: 'offer', counter: me, bookie, inBook }) : null
                const risk = profit(b.stake, b.odds)
                return (
                  <li key={b.id} className="flex flex-wrap items-center gap-2 py-2 text-sm" data-testid="bet-offer">
                    <span className="flex-1">
                      {name(b.bettor)} put {money(b.stake)} on {describeBet(b, inner)} ({formatOdds(b.odds)})
                    </span>
                    {b.bettor === me ? (
                      <Button size="sm" variant="ghost" disabled={busy} onClick={() => void act(() => community.cancelBet(b.id))}>
                        Withdraw
                      </Button>
                    ) : (
                      <Button size="sm" disabled={busy || !!takeProblem} title={takeProblem ?? undefined} onClick={() => void act(() => community.takeBet(b.id))} data-testid="take-bet">
                        Take it: risk {money(risk)} to win {money(b.stake)}
                      </Button>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        {matched.length > 0 && (
          <div className="space-y-2">
            <div className="text-sm font-semibold">Bets on</div>
            <ul className="divide-y divide-line">
              {[...matched]
                .sort((a, b) => Number(b.bettor === me || b.counter === me) - Number(a.bettor === me || a.counter === me) || b.at - a.at)
                .map((b) => {
                  const g = grade(b)
                  return (
                    <li key={b.id} className="flex flex-wrap items-center gap-2 py-2 text-sm" data-testid="bet-matched">
                      <span className="flex-1">
                        {name(b.bettor)} put {money(b.stake)} on {describeBet(b, inner)} ({formatOdds(b.odds)}) · {b.via === 'book' ? 'with the book' : `taken by ${inner(b.counter!)}`}
                      </span>
                      <span className={cn('text-xs', g.outcome === 'won' ? 'text-good' : g.outcome === 'lost' ? 'text-bad' : 'text-ink-faint')}>
                        {g.outcome === 'pending' ? (open ? 'On' : 'Waiting for results') : g.outcome === 'won' ? `Won ${money(g.profit)}` : g.outcome === 'lost' ? 'Lost' : g.outcome === 'push' ? 'Push' : 'Void'}
                      </span>
                    </li>
                  )
                })}
            </ul>
          </div>
        )}

        {!open && owed.length > 0 && (
          <div className="space-y-2 rounded-2xl border border-line p-3" data-testid="settle-up">
            <div className="text-sm font-semibold">Settle up{allIn ? '' : ' (so far: some results aren’t in)'}</div>
            <ul className="space-y-1.5 text-sm">
              {owed.map((o) => {
                const sq = squared(o.from, o.to)
                return (
                  <li key={`${o.from}-${o.to}`} className="flex flex-wrap items-center gap-2">
                    <span className="flex-1">
                      {o.from === me ? `You owe ${inner(o.to)}` : o.to === me ? `${name(o.from)} owes you` : `${name(o.from)} owes ${inner(o.to)}`} <span className="font-semibold">{money(o.amount)}</span>
                    </span>
                    {sq ? (
                      <span className="inline-flex items-center gap-1 text-xs text-good">
                        <Check className="size-3.5" /> Settled
                        {o.to === me && (
                          <button type="button" className="ml-1 text-ink-faint underline" onClick={() => void act(() => community.markSquare(race.id, o.from, o.amount, false))}>
                            Undo
                          </button>
                        )}
                      </span>
                    ) : o.to === me ? (
                      <Button size="sm" disabled={busy} onClick={() => void act(() => community.markSquare(race.id, o.from, o.amount, true))} data-testid="mark-settled">
                        Mark settled
                      </Button>
                    ) : (
                      <span className="text-xs text-ink-faint">Not settled yet</span>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </CardBody>
    </Card>
  )
}
