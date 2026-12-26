// The town's panels, each a box inside its window: your pets, the badge case, the leaderboard, the world map, the post
// office's bouts, the live hall's desk, and picking a starter. Opened from the start menu or by talking to someone.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Pips } from './TrainingScreen'
import { BOARDS, cardOf, sortBoard, type BoardBy, type PetBoardRow } from '@core/battles/board'
import { isOpen, meetsNow, STARTER_LEVEL, STARTERS, TIRED_RIDE_MIN } from '@core/battles/catching'
import { GYMS, gymOpen } from '@core/battles/gyms'
import { gymMapId, HUB, outdoorOf, TOWNS } from '@core/battles/hub/town'
import { boutView, type BoutRow, type TurnClock } from '@core/battles/match'
import { liveRow, type HallFriend } from '@core/battles/hub/hall'
import { answerLearn, freshMemory, learnProblem, learnset, LIVE_ASK_MAX_S, PICK_MAX, waitingMoves, type LearnChoice } from '@core/battles/learnset'
import { askLine, askSeconds, effectWords, moveById } from '@core/battles/moves'
import { aOrAn, kindWords, petKind } from '@core/battles/pets'
import { homeOf } from '@core/battles/areas'
import {
  onTrack,
  trackProblem,
  trackSeconds,
  trackWorkout,
  TRACK_COOLDOWN_RANGE,
  TRACK_DEFAULTS,
  TRACK_MAX_MOVES,
  TRACK_REST_RANGE,
  TRACK_WARMUP_RANGE,
  trackTimes,
  type TrackOptions,
} from '@core/battles/track'
import { compileWorkout } from '@core/workout/compile'
import { WorkoutChart } from '../../../charts/WorkoutChart'
import { profileBlocks } from '../../../workouts/profile'
import { charges, MAX_CHARGES } from '@core/battles/bank'
import type { BattleType } from '@core/battles/types'
import { petBouts } from '../../../battles/bouts'
import { useGyms } from '../../../battles/gyms'
import { useQuests } from '../../../battles/quests'
import { allQuestsDone, doneQuests } from '@core/battles/hub/quest-rewards'
import { QUESTS } from '@core/battles/hub/quests'
import { baitInPen, STAGES, usePen, wakeInPen } from '../../../battles/pen'
import { spendItem, useItemCount, usePriceOf } from '../../../battles/items'
import { BAIT, BAIT_FINDS, baitLeft, FEED_BAG, SHAKE } from '@core/battles/items'
import { lineFrom, readyToEvolve, seenKinds } from '@core/battles/evolution'
import { movesOf, setTeam, useTeam, withLoanerPlaces, type Member } from '../../../battles/team'
import { setMoveMemory } from '../../../battles/move-picks'
import { useCharges } from '../../../battles/bank'
import { useBattleFtp } from '../../../battles/rider-ftp'
import { useNow } from '../../../ui/useNow'
import { rowMeta, rowWords } from '../bout-rows'
import { GBox, MenuList, Panel } from './game-ui'
import { PetCard } from './PetCard'
import { PetIcon } from './PetIcon'
import { useGameKeys } from './game-keys'
import { useCloud } from '../../../cloud/runtime'
import { errorWords, noProfileWords } from '../bout-rows'
import { useCommunity } from '../../../community/runtime'

const TYPE: Record<BattleType, string> = { sprint: 'Sprint', climb: 'Climb', diesel: 'Diesel', spin: 'Spin' }
const TYPE_CLASS: Record<BattleType, string> = { sprint: 'bg-bad', climb: 'bg-good', diesel: 'bg-warn', spin: 'bg-accent' }
const LOOK_WORDS: Record<string, string> = {
  plain: '',
  collar: 'in a collar',
  bandana: 'in a bandana',
  bell: 'with a bell',
  bow: 'with a bow',
  cap: 'in a cap',
  scarf: 'in a scarf',
}

function hoursLeft(ms: number): string {
  const m = Math.max(0, Math.round(ms / 60_000))
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`
}

/* ---------- your pets ---------- */

export function PetsScreen({
  onClose,
  onWild,
  onStarter,
  onEvolve,
}: {
  onClose: () => void
  onWild: (rideId: string) => void
  onStarter: () => void
  onEvolve: (uid: string) => void
}) {
  const pen = usePen()
  const seen = seenKinds(pen)
  const readyOf = (uid: string) => {
    const p = pen.pets.find((x) => x.uid === uid)
    return p ? readyToEvolve({ ...p, notNowAt: undefined }, STAGES) : null
  }
  const { members, team } = useTeam()
  const bank = useCharges()
  const now = useNow(30_000)
  const [picked, setPicked] = useState<string | null>(null)
  const [moving, setMoving] = useState<string | null>(null)
  const [carded, setCarded] = useState<string | null>(null)
  const [said, setSaid] = useState<string | null>(null)
  // a spend of Hogbucks always asks first (players' test: one press on the bait, the top row, spent 120)
  const [buying, setBuying] = useState<{ words: string; price: number; run: () => void } | null>(null)
  const orAsk = (n: number, price: number, words: string, run: () => void) => (n > 0 ? run() : setBuying({ words, price, run }))
  const shakes = useItemCount(SHAKE)
  const bags = useItemCount(FEED_BAG)
  const shakePrice = usePriceOf(SHAKE)
  const baitsHad = useItemCount(BAIT)
  const baitPrice = usePriceOf(BAIT)
  const bagPrice = usePriceOf(FEED_BAG)
  const tiredOnes = members.filter((m) => m.tired && !m.loan)
  const have = (n: number, price: number) => (n > 0 ? `You have ${n}` : `Buy one for ${price} Hogbucks`)
  const wake = (uids: readonly string[], item: string, n: number, done: string) =>
    void wakeInPen(uids, () => spendItem(item, n, 'pen')).then(
      () => setSaid(done),
      (e: unknown) => setSaid(errorWords(e, 'That didn’t work. Nothing was spent.')),
    )
  const banked = Object.values(bank).reduce((a, n) => a + n, 0)
  const waiting = pen.encounters.filter((e) => isOpen(e, now) && (e.state === 'open' || e.state === 'won') && !meetsNow(e, now))
  const hasStarter = pen.pets.some((p) => p.uid === 'starter')
  const ids = team.map((t) => t.uid)
  /** The rider's own on the team: the loaners give their place up to anyone added. */
  const ownIds = team.filter((t) => !t.loan).map((t) => t.uid)
  type Row = { key: string; go: () => void; label: ReactNode; icon?: ReactNode; hint?: string; right?: string; disabled?: boolean }
  const rows: Row[] = [
    ...(hasStarter ? [] : [{ key: 'starter', go: onStarter, label: 'Pick your starter', hint: `It joins at level ${STARTER_LEVEL}.` }]),
    ...members.map((m) => {
      const on = ids.includes(m.uid)
      const pet = pen.pets.find((p) => p.uid === m.uid)
      return {
        key: m.uid,
        go: () => setPicked(m.uid),
        icon: <PetIcon id={m.id} size="1.6em" />,
        label: `${on ? '● ' : ''}${m.name}`,
        hint: `${m.name === m.kindName ? '' : `${m.kindName}, `}${TYPE[m.type]}${pet && LOOK_WORDS[pet.look] ? `, ${LOOK_WORDS[pet.look]}` : ''}${m.loan ? ', on loan from the Pen' : ''}${m.test ? ', test, not caught' : ''}${m.tired ? `. Tired: ride ${TIRED_RIDE_MIN} min, or a recovery shake` : ''}`,
        right:
          !m.loan && readyOf(m.uid)
            ? `Can evolve · Lv ${m.level}`
            : !m.loan && waitingMoves(m.id, m.type, m.level, m.memory ?? freshMemory(m.type)).length
              ? `New move · Lv ${m.level}`
              : `Lv ${m.level}`,
      }
    }),
    ...waiting.map((e) => ({
      key: `wild:${e.rideId}`,
      go: () => onWild(e.rideId),
      icon: <PetIcon id={e.kind} size="1.6em" className="opacity-60 grayscale" />,
      label: `A wild ${kindWords(e.kind)}`,
      hint:
        e.state === 'won'
          ? 'Beaten. Keep it with a Hog ball.'
          : e.rideId.startsWith('quest:')
            ? `Level ${e.level}, drawn in to the light. ${hoursLeft(e.endsAt - now)} left.`
            : e.grass
            ? `Level ${e.level}, found in the long grass. ${hoursLeft(e.endsAt - now)} left.`
            : `Followed you home from ${e.atKm} km. Hiding in the long grass at ${homeOf(e.kind).name}. ${hoursLeft(e.endsAt - now)} left.`,
      right: 'wild',
    })),
    // things to buy go after the Hoggeymon, never first in the list
    ...(hasStarter && baitLeft(pen.baits) === 0
      ? [
          {
            key: 'bait',
            go: () =>
              orAsk(baitsHad, baitPrice, 'Buy a scent bait and put it down?', () =>
                void baitInPen(baitKey(), () => spendItem(BAIT, baitsHad, 'grass')).then(
                  () => setSaid(`Scent bait down. Rarer Hoggeymon come out more for your next ${BAIT_FINDS} finds.`),
                  (e: unknown) => setSaid(errorWords(e, 'That didn’t work. Nothing was spent.')),
                ),
              ),
            label: 'Put down a scent bait',
            hint: `Rarer ones come out more for ${BAIT_FINDS} finds. Legendaries stay rare. ${have(baitsHad, baitPrice)}.`,
          },
        ]
      : []),
    ...(tiredOnes.length >= 2
      ? [
          {
            key: 'feed',
            go: () =>
              orAsk(bags, bagPrice, 'Buy a team feed bag for your tired ones?', () =>
                wake(
                  tiredOnes.map((m) => m.uid),
                  FEED_BAG,
                  bags,
                  `${tiredOnes.length} Hoggeymon ate the lot and are ready to fight.`,
                ),
              ),
            label: 'Team feed bag',
            hint: `Gets all ${tiredOnes.length} tired ones ready to fight. ${have(bags, bagPrice)}.`,
          },
        ]
      : []),
  ]
  const member = members.find((m) => m.uid === picked)
  const on = !!member && ids.includes(member.uid)
  const mover = members.find((m) => m.uid === moving)
  const ready = member && !member.loan ? readyOf(member.uid) : null
  const petMenu: { key: string; label: string; hint?: string; disabled?: boolean; go: () => void }[] = member
    ? [
        { key: 'card', label: 'Card', hint: 'Stats, moves, size and more', go: () => setCarded(member.uid) },
        ...(ready
          ? [{ key: 'evolve', label: 'Evolve', hint: seen.has(ready) ? `Into ${aOrAn(kindWords(ready))} ${kindWords(ready)}` : 'Into a ???', go: () => onEvolve(member.uid) }]
          : []),
        ...(member.tired && !member.loan
          ? [
              {
                key: 'shake',
                label: 'Recovery shake',
                hint: `Ready to fight again, no ride needed. ${have(shakes, shakePrice)}.`,
                go: () =>
                  orAsk(shakes, shakePrice, `Buy a recovery shake for ${member.name}?`, () =>
                    wake([member.uid], SHAKE, shakes, `${member.name} drank it down and is ready to fight.`),
                  ),
              },
            ]
          : []),
        {
          key: 'team',
          label: on ? 'Out of your three' : 'Into your three',
          // full: one comes out first, so the rider chooses which (adding used to drop the first without asking)
          hint: !on && !member.tired && ownIds.length >= 3 ? 'Your three are full. Take one out first.' : undefined,
          disabled: !on && (member.tired || ownIds.length >= 3),
          // a loaner's place goes to the one added when the three are full; the rest stay, so a new catch can take them later
          go: () => void (on ? setTeam(ids.filter((u) => u !== member.uid), member.uid) : setTeam(withLoanerPlaces([...ownIds, member.uid, ...ids.filter((u) => !ownIds.includes(u))], members.filter((m) => !m.loan && !m.test).length))),
        },
        {
          key: 'moves',
          label: 'Moves',
          hint: waitingMoves(member.id, member.type, member.level, member.memory ?? freshMemory(member.type)).length ? 'A new move to learn' : undefined,
          disabled: !!member.loan,
          go: () => setMoving(member.uid),
        },
        { key: 'no', label: 'Cancel', go: () => undefined },
      ]
    : []
  if (mover) return <MovesScreen member={mover} onBack={() => setMoving(null)} />
  const cardOf = members.find((m) => m.uid === carded)
  if (cardOf) return <PetCard member={cardOf} pet={pen.pets.find((p) => p.uid === cardOf.uid)} seen={seen} onBack={() => setCarded(null)} />
  return (
    <Panel title="Your Hoggeymon" right={`${team.length} of 3 in your team · ${banked} charge${banked === 1 ? '' : 's'} banked`} onBack={onClose}>
      <div className="mb-[0.4em] flex gap-[0.4em]">
        {[0, 1, 2].map((i) => {
          const t = team[i]
          return (
            <button
              type="button"
              key={i}
              disabled={!t}
              data-own-keys
              className={`min-w-0 flex-1 rounded-[0.35em] border-[0.12em] px-[0.5em] py-[0.25em] text-left ${t ? 'cursor-pointer border-accent bg-accent/10 focus-visible:outline-2 focus-visible:outline-accent' : 'border-dashed border-line'}`}
              onClick={t ? () => setCarded(t.uid) : undefined}
              aria-label={t ? `${t.name}'s card` : 'Empty team place'}
            >
              {t ? (
                <div className="flex items-center gap-[0.4em]">
                  <PetIcon id={t.id} size="3.2em" />
                  <div className="min-w-0">
                    <span className="flex min-w-0 items-center gap-[0.3em] font-display">
                      <span className={`inline-block h-[0.6em] w-[0.6em] shrink-0 rounded-full ${TYPE_CLASS[t.type]}`} />
                      <span className="truncate">{t.name}</span>
                    </span>
                    <span className="block text-[0.7em] text-ink-dim">
                      {TYPE[t.type]} · Lv {t.level}
                    </span>
                  </div>
                </div>
              ) : (
                <span className="text-[0.8em] text-ink-faint">Empty</span>
              )}
            </button>
          )
        })}
      </div>
      {rows.length === 0 ? (
        <p className="text-[0.85em] text-ink-dim">Nobody yet. Fen at the Pen in Pen Town has a starter for you.</p>
      ) : (
        <MenuList
          label="Hoggeymon"
          active={!member && !buying}
          items={rows.map((r) => ({
            key: r.key,
            icon: r.icon,
            // pets keep to one line, their words beside the name, so more fit on screen
            label: r.icon ? (
              <span className="flex min-w-0 items-baseline gap-[0.5em]">
                <span className="shrink-0">{r.label}</span>
                {r.hint && <span className="truncate font-sans text-[0.68em] text-ink-dim">{r.hint}</span>}
              </span>
            ) : (
              r.label
            ),
            hint: r.icon ? undefined : r.hint,
            right: r.right,
            disabled: r.disabled,
          }))}
          onPick={(i) => rows[i]?.go()}
          onBack={onClose}
        />
      )}
      {said && (
        <p className="mt-[0.4em] text-[0.75em]" role="status">
          {said}
        </p>
      )}
      {baitLeft(pen.baits) > 0 && <p className="mt-[0.2em] text-[0.7em] text-ink-dim">Scent bait out: {baitLeft(pen.baits)} finds left.</p>}
      {pen.pets.length > 0 && (
        <p className="mt-[0.4em] text-[0.7em] text-ink-faint">Hoggeymon level up by riding with them on. Their moves are banked by riding them.</p>
      )}
      {buying && (
        <GBox className="absolute right-[4%] bottom-[12%] w-[46%] px-[0.6em] py-[0.4em]" label="Buy one?">
          <span className="block text-[0.85em]">{buying.words}</span>
          <MenuList
            items={[
              { key: 'yes', label: `Buy for ${buying.price} Hogbucks` },
              { key: 'no', label: 'Not now' },
            ]}
            start={1}
            onPick={(i) => {
              if (i === 0) buying.run()
              setBuying(null)
            }}
            onBack={() => setBuying(null)}
          />
        </GBox>
      )}
      {member && (
        <GBox className="absolute right-[4%] bottom-[12%] w-[40%] px-[0.6em] py-[0.4em]" label={member.name}>
          <span className="block font-display text-[0.9em]">{member.name}</span>
          <EvolveLine kind={member.id} level={member.level} seen={seen} />
          <MenuList
            items={petMenu.map(({ go: _go, ...it }) => it)}
            onPick={(i) => {
              petMenu[i]?.go()
              setPicked(null)
            }}
            onBack={() => setPicked(null)}
          />
        </GBox>
      )}
    </Panel>
  )
}

/** What a Hoggeymon evolves into, stage by stage: a silhouette and ??? for a stage the rider hasn't seen. */
function EvolveLine({ kind, level, seen }: { kind: string; level: number; seen: ReadonlySet<string> }) {
  const line = lineFrom(STAGES, kind)
  if (!line.length) return null
  return (
    <span className="my-[0.2em] flex flex-wrap items-center gap-[0.3em] text-[0.68em] text-ink-dim" aria-label="Evolves into">
      {line.map((s) => {
        const known = seen.has(s.into)
        return (
          <span key={s.into} className="flex items-center gap-[0.2em]">
            <span aria-hidden="true">›</span>
            <PetIcon id={s.into} size="1.8em" hidden={!known} />
            <span className={level >= s.level ? 'text-accent' : ''}>
              {known ? petKind(s.into)?.name : '???'} · Lv {s.level}
            </span>
          </span>
        )
      })}
    </span>
  )
}

/* ---------- a pet's moves ---------- */

/** A move's type and cost, short enough for the end of its row. */
function moveStats(id: string): string {
  const m = moveById(id)
  return m ? `${TYPE[m.type]} · ${m.grit} grit` : ''
}

/**
 * What a move does and the ride that charges it, in full: time, watts (from `ftp`) and cadence. Always on a line of its
 * own that wraps, never cut off: a long ride ("From the clouds") runs to 75 characters, and a cut-off ride can't be
 * read on a phone or with the keys, where there's no hover.
 */
function moveRide(id: string, ftp: number | null): string {
  const m = moveById(id)
  if (!m) return ''
  const ride = m.ask.length ? `ride ${askLine(m.ask, ftp)}` : 'charged by riding'
  return `${effectWords(m)} · ${ride}${m.ask.length > 0 && askSeconds(m) > LIVE_ASK_MAX_S ? ' · off bike' : ''}`
}

const moveLine = (id: string, ftp: number | null): string => `${moveStats(id)} · ${moveRide(id, ftp)}`

/** A pet's five moves, and the move it wants to learn: forget one to make room, or let it go. */
export function MovesScreen({ member, onBack }: { member: Member; onBack: () => void }) {
  const mem = member.memory ?? freshMemory(member.type)
  const waiting = waitingMoves(member.id, member.type, member.level, mem)
  const ftp = useBattleFtp()
  const next = waiting[0]
  const nextMove = next ? moveById(next.moveId) : undefined
  const later = learnset(member.id, member.type).find((l) => l.level > member.level)
  const answer = (choice: LearnChoice) => void setMoveMemory(member.uid, answerLearn(member.id, member.type, member.level, mem, choice))
  // forgetting or letting go is for good, so it's asked twice
  const [sure, setSure] = useState<LearnChoice | null>(null)
  const held = mem.moves.map((id) => {
    const m = moveById(id)
    const problem = next ? learnProblem(member.id, member.type, member.level, mem, { forget: id }) : null
    return {
      key: id,
      label: (
        <span className="block min-w-0">
          <span className="block">
            {next && mem.moves.length >= PICK_MAX ? 'Forget ' : ''}
            {m?.name ?? id}
          </span>
          <span className="block font-sans text-[0.68em] leading-snug text-ink-dim">{problem ?? m?.does}</span>
          <span className="block font-sans text-[0.62em] leading-snug text-ink-dim">{moveRide(id, ftp)}</span>
        </span>
      ),
      right: moveStats(id),
      disabled: !next || mem.moves.length < PICK_MAX || !!problem,
    }
  })
  const items = next
    ? [
        ...(mem.moves.length < PICK_MAX ? [{ key: 'learn', label: `Learn ${nextMove?.name ?? next.moveId}` }] : []),
        ...held,
        { key: 'go', label: `Let ${nextMove?.name ?? next.moveId} go`, hint: 'It won’t be offered again.' },
      ]
    : held
  return (
    <Panel title={`${member.name}'s moves`} right={`${mem.moves.length} of ${PICK_MAX} · Lv ${member.level}`} onBack={onBack}>
      {next && nextMove ? (
        <div className="mb-[0.4em] rounded-[0.35em] border-[0.12em] border-accent bg-accent/10 px-[0.5em] py-[0.3em]">
          <span className="block font-display">
            {member.name} wants to learn {nextMove.name}
            {waiting.length > 1 ? ` (${waiting.length - 1} more after it)` : ''}
          </span>
          <span className="block text-[0.75em] text-ink-dim">
            {moveLine(nextMove.id, ftp)} · {nextMove.does}
          </span>
          <span className="block text-[0.72em] text-ink-dim">
            {mem.moves.length < PICK_MAX ? 'It has room for it.' : 'It holds five already: pick one to forget, or let the new one go.'}
          </span>
        </div>
      ) : (
        <p className="mb-[0.4em] text-[0.8em] text-ink-dim">
          {later ? `Its next move comes at level ${later.level}.` : 'It has learned everything it can.'} Push on always comes along.
        </p>
      )}
      <MenuList
        key={next?.moveId ?? 'none'}
        label="Moves"
        items={items}
        onPick={(i) => {
          if (!next) return
          const it = items[i]
          if (!it) return
          // with room, learning forgets nothing
          if (it.key === 'learn') answer({ forget: '' })
          else if (it.key === 'go') setSure({ letGo: true })
          else setSure({ forget: it.key })
        }}
        active={!sure}
        onBack={onBack}
      />
      <p className="mt-[0.4em] text-[0.7em] text-ink-faint">A move forgotten or let go is gone. Off the bike a move costs a charge, banked by riding it.</p>
      {sure && next && (
        <GBox className="absolute right-[4%] bottom-[12%] w-[46%] px-[0.6em] py-[0.4em]" label="Are you sure?">
          <span className="block text-[0.85em]">
            {'letGo' in sure
              ? `Let ${nextMove?.name ?? 'it'} go? It won’t be offered again.`
              : `Forget ${moveById(sure.forget)?.name ?? 'it'} and learn ${nextMove?.name ?? 'the new move'}? ${member.name} won’t remember it again.`}
          </span>
          <MenuList
            items={[
              { key: 'yes', label: 'letGo' in sure ? 'Let it go' : 'Forget it' },
              { key: 'no', label: 'Keep it' },
            ]}
            start={1}
            onPick={(i) => {
              if (i === 0) answer(sure)
              setSure(null)
            }}
            onBack={() => setSure(null)}
          />
        </GBox>
      )}
    </Panel>
  )
}

/* ---------- the training track ---------- */

/** A new scent bait's key, outside render. */
const baitKey = (): string => `bait-${Date.now()}`

const minutes = (s: number): string => `${Math.round(s / 60)} min`

/**
 * Pick up to six of the team's moves and ride a session of exactly those: each rep ridden in its band banks a charge
 * once the ride is saved. `onRide` starts the session as a workout.
 */
/** A rep in words: the ride it asks, its time, watts and cadence ("40 s at 263–288 W, 75 rpm or less"). */
function repWords(id: string, ftp: number | null): string {
  const m = moveById(id)
  return m?.ask.length ? askLine(m.ask, ftp) : ''
}

type TrackFocus = { kind: 'move'; uid: string; id: string } | { kind: 'warmup' } | { kind: 'cooldown' } | { kind: 'rest' } | { kind: 'ride' }
const focusKey = (f: TrackFocus): string => (f.kind === 'move' ? `move:${f.uid}:${f.id}` : f.kind)

/**
 * The training track's picker (Ray, 25 December 2026): the team's Hoggeymon side by side, each with its moves and a
 * count of reps on each, from none up to the charges the move is missing; the session's own settings apart from the
 * moves; the blocks building at the top, and Ride it pinned with the session's length. A move two of them know is one
 * move: its count is the same under both, and its charges serve both.
 */
export function TrackScreen({ onRide, onBack }: { onRide: (moveIds: readonly string[], opts: TrackOptions) => void; onBack: () => void }) {
  const ftp = useBattleFtp()
  const { team } = useTeam()
  const bank = useCharges()
  const [reps, setReps] = useState<Readonly<Record<string, number>>>({})
  const [order, setOrder] = useState<readonly string[]>([])
  const [opts, setOpts] = useState<TrackOptions>(TRACK_DEFAULTS)
  const [at, setAt] = useState(0)
  const pets = team.map((m) => ({ m, ids: movesOf(m).filter((id) => onTrack(moveById(id))) }))
  const picked = order.filter((id) => (reps[id] ?? 0) > 0)
  const sessionOpts: TrackOptions = { ...opts, reps }
  const total = picked.length ? trackSeconds(picked, bank, sessionOpts) : 0
  const repCount = picked.reduce((a, id) => a + (reps[id] ?? 0), 0)
  const why = !picked.length ? 'Add a rep to a move to build the session.' : trackProblem(picked)
  const focusList: TrackFocus[] = [
    ...pets.flatMap(({ m, ids }) => ids.map((id) => ({ kind: 'move' as const, uid: m.uid, id }))),
    { kind: 'warmup' },
    { kind: 'cooldown' },
    { kind: 'rest' },
    { kind: 'ride' },
  ]
  const focus = focusList[Math.min(at, focusList.length - 1)]
  const focusOn = (f: TrackFocus) =>
    setAt(
      Math.max(
        0,
        focusList.findIndex((x) => focusKey(x) === focusKey(f)),
      ),
    )
  const roomOf = (id: string) => Math.max(0, MAX_CHARGES - charges(bank, id))
  const canAdd = (id: string) => (reps[id] ?? 0) < roomOf(id) && ((reps[id] ?? 0) > 0 || picked.length < TRACK_MAX_MOVES)
  const change = (id: string, by: number) => {
    const now = reps[id] ?? 0
    if (by > 0 && !canAdd(id)) return
    const next = Math.max(0, Math.min(roomOf(id), now + by))
    if (next === now) return
    setReps((r) => ({ ...r, [id]: next }))
    if (next > 0 && !order.includes(id)) setOrder((o) => [...o, id])
    if (next === 0) setOrder((o) => o.filter((x) => x !== id))
  }
  const times = trackTimes(opts)
  const nudgeTime = (kind: 'warmup' | 'cooldown' | 'rest', by: number) =>
    setOpts((o) => {
      const t = SESSION_TIMES.find((x) => x.kind === kind)!
      const now = trackTimes(o)
      const key = kind === 'warmup' ? 'warmupS' : kind === 'cooldown' ? 'cooldownS' : 'restS'
      const v = Math.min(t.range.max, Math.max(t.range.min, now[key] + by * t.range.step))
      if (kind === 'rest') return { ...o, restS: v }
      return kind === 'warmup' ? { ...o, warmup: v > 0, warmupS: v } : { ...o, cooldown: v > 0, cooldownS: v }
    })
  const ride = () => {
    if (!why) onRide(picked, sessionOpts)
  }
  const nudge = (f: TrackFocus | undefined, by: number) => {
    if (!f) return
    if (f.kind === 'move') change(f.id, by)
    else if (f.kind !== 'ride') nudgeTime(f.kind, by)
  }
  useGameKeys(true, (k) => {
    if (k === 'b') return onBack()
    if (k === 'up') return setAt((i) => Math.max(0, i - 1))
    if (k === 'down') return setAt((i) => Math.min(focusList.length - 1, i + 1))
    if (k === 'left') return nudge(focus, -1)
    if (k === 'right') return nudge(focus, 1)
    if (k === 'a' || k === 'start') {
      if (!focus) return
      if (focus.kind === 'ride') return ride()
      if (focus.kind !== 'move') return nudgeTime(focus.kind, 1)
      return change(focus.id, 1)
    }
  })
  const isFocus = (f: TrackFocus) => focus !== undefined && focusKey(focus) === focusKey(f)
  if (!pets.some((p) => p.ids.length))
    return (
      <Panel title="The training track" onBack={onBack} hint="B back">
        <p className="text-[0.85em]">Your team has no moves to ride yet. Put up to three rested Hoggeymon on your team at the Pen.</p>
      </Panel>
    )
  return (
    <Panel
      title="The training track"
      right={`${picked.length} of ${TRACK_MAX_MOVES} moves · ${repCount} rep${repCount === 1 ? '' : 's'}`}
      onBack={onBack}
      hint="↑ ↓ choose · ← → fewer or more, shorter or longer · A add or ride · B back"
    >
      <div className="flex h-full min-h-0 flex-col gap-[0.35em]" data-testid="track-picker">
        <TrackPreview picked={picked} opts={sessionOpts} />
        <div className="flex min-h-0 flex-1 flex-col gap-[0.35em]">
          <div className="grid min-h-0 flex-1 gap-[0.5em]" style={{ gridTemplateColumns: `repeat(${pets.length}, minmax(0, 1fr))` }}>
            {pets.map(({ m, ids }) => (
              <section
                key={m.uid}
                className="flex min-h-0 min-w-0 flex-col gap-[0.1em] rounded-[0.35em] border-[0.12em] border-line px-[0.3em] py-[0.2em]"
                aria-label={m.name}
              >
                <header className="flex items-center gap-[0.4em]">
                  <PetIcon id={m.id} size="1.15em" />
                  <span className="min-w-0 truncate font-display text-[0.8em] leading-tight">
                    {m.name} <span className="font-sans text-[0.7em] text-ink-dim">Lv {m.level}</span>
                  </span>
                </header>
                <div className="-mx-[0.2em] flex min-h-0 flex-1 flex-col gap-[0.1em] overflow-x-hidden overflow-y-auto px-[0.2em] py-[0.05em]">
                  {ids.length ? (
                    ids.map((id) => {
                      const f: TrackFocus = { kind: 'move', uid: m.uid, id }
                      const others = team.filter((o) => o.uid !== m.uid && movesOf(o).includes(id)).map((o) => ({ id: o.id, name: o.name }))
                      return (
                        <TrackMoveRow
                          key={id}
                          id={id}
                          count={reps[id] ?? 0}
                          have={charges(bank, id)}
                          room={roomOf(id)}
                          canAdd={canAdd(id)}
                          also={others}
                          ftp={ftp}
                          focused={isFocus(f)}
                          onFocus={() => focusOn(f)}
                          onChange={(by) => (focusOn(f), change(id, by))}
                        />
                      )
                    })
                  ) : (
                    <p className="text-[0.62em] text-ink-dim">No moves it can ride on the track.</p>
                  )}
                </div>
              </section>
            ))}
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-x-[0.8em] gap-y-[0.3em] border-t-[0.12em] border-line pt-[0.2em] text-[0.85em]">
            <div className="flex min-w-0 flex-wrap items-center gap-[0.2em] text-[0.85em] whitespace-nowrap" role="group" aria-label="The session">
              <span className="sr-only">The session</span>
              {SESSION_TIMES.map((t) => (
                <TrackTime
                  key={t.kind}
                  label={t.label}
                  value={times[t.kind === 'warmup' ? 'warmupS' : t.kind === 'cooldown' ? 'cooldownS' : 'restS']}
                  range={t.range}
                  focused={isFocus({ kind: t.kind })}
                  onChange={(by) => (focusOn({ kind: t.kind }), nudgeTime(t.kind, by))}
                />
              ))}
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-[0.6em]">
              <button
                type="button"
                onClick={() => (focusOn({ kind: 'ride' }), ride())}
                disabled={!!why}
                data-testid="track-ride"
                className={`order-2 shrink-0 rounded-[0.35em] px-[1em] py-[0.15em] font-display text-[1em] whitespace-nowrap ${why ? 'bg-panel-2 text-ink-faint' : 'bg-accent text-on-accent'} ${isFocus({ kind: 'ride' }) ? 'ring-[0.15em] ring-ink' : ''}`}
              >
                <span aria-hidden="true" className="mr-[0.4em] text-[0.75em]">
                  ▶
                </span>
                Ride it{picked.length ? ` · ${minutes(total)}` : ''}
              </button>
              {why && picked.length > 0 && <p className="max-w-[12em] text-right text-[0.6em] text-ink-dim">{why}</p>}
            </div>
          </div>
        </div>
      </div>
    </Panel>
  )
}

function TrackMoveRow({
  id,
  count,
  have,
  room,
  canAdd,
  also,
  ftp,
  focused,
  onFocus,
  onChange,
}: {
  id: string
  count: number
  have: number
  room: number
  canAdd: boolean
  also: readonly { id: string; name: string }[]
  ftp: number | null
  focused: boolean
  onFocus: () => void
  onChange: (by: number) => void
}) {
  const m = moveById(id)
  const el = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (focused) el.current?.scrollIntoView?.({ block: 'nearest' })
  }, [focused])
  const btn =
    'grid size-[1.25em] place-items-center rounded-[0.2em] border-[0.1em] border-line font-display leading-none disabled:opacity-30 hover:enabled:border-ink'
  return (
    <div
      ref={el}
      className={`flex items-center gap-[0.4em] rounded-[0.25em] px-[0.3em] py-[0.05em] text-[0.8em] ${focused ? 'bg-accent/15 ring-[0.1em] ring-accent' : count ? 'bg-panel-2' : ''}`}
      onMouseDown={onFocus}
      data-testid="track-move"
      data-move={id}
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate font-display text-[0.8em] leading-tight">{m?.name ?? id}</span>
        {/* who else knows it sits on the second line, so the name keeps the whole width (cut off at 1480 wide before) */}
        <span className="flex min-w-0 items-center gap-[0.3em] text-[0.56em] leading-tight text-ink-dim">
          {also.length ? (
            <span className="flex shrink-0 items-center" aria-label={`Also known by ${also.map((a) => a.name).join(' and ')}`}>
              {also.map((a) => (
                <span key={a.id} title={`${a.name} knows it too`} className="-ml-[0.3em] first:ml-0">
                  <PetIcon id={a.id} size="1.6em" />
                </span>
              ))}
            </span>
          ) : null}
          {/* the whole ride, wrapping: cut off, it hid its watts, and a hover is no use on a phone or with the keys */}
          <span className="min-w-0">{repWords(id, ftp)}</span>
        </span>
      </span>
      <span className="shrink-0 [&>div]:mt-0 [&>div]:gap-[0.12em] [&_span]:h-[0.4em] [&_span]:w-[0.75em]">
        <Pips have={have} held={count} filling={null} banking={false} />
      </span>
      {room === 0 ? (
        <span className="w-[4.1em] shrink-0 text-center font-display text-[0.7em] text-good">Full</span>
      ) : (
        <span className="flex shrink-0 items-center gap-[0.15em]">
          <button type="button" className={btn} disabled={count === 0} onClick={() => onChange(-1)} aria-label={`One rep fewer of ${m?.name ?? id}`}>
            −
          </button>
          <span className="w-[1em] text-center font-display text-[0.8em]" aria-label={`${count} reps`}>
            {count}
          </span>
          <button type="button" className={btn} disabled={!canAdd} onClick={() => onChange(1)} aria-label={`One rep more of ${m?.name ?? id}`}>
            +
          </button>
        </span>
      )}
    </div>
  )
}

const SESSION_TIMES = [
  { kind: 'warmup', label: 'Warm up', range: TRACK_WARMUP_RANGE },
  { kind: 'cooldown', label: 'Cool down', range: TRACK_COOLDOWN_RANGE },
  { kind: 'rest', label: 'Easy spin between reps', range: TRACK_REST_RANGE },
] as const

/** "8 min", "1:30", "Off". */
function timeWords(s: number): string {
  if (s <= 0) return 'Off'
  return s % 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s / 60} min`
}

/** One of the session's times, with a minus and a plus (Ray, 25 December 2026: "maybe a slider or a plus minus"). */
function TrackTime({
  label,
  value,
  range,
  focused,
  onChange,
}: {
  label: string
  value: number
  range: { min: number; max: number }
  focused: boolean
  onChange: (by: number) => void
}) {
  const btn =
    'grid size-[1.3em] place-items-center rounded-[0.2em] border-[0.1em] border-line font-display leading-none disabled:opacity-30 hover:enabled:border-ink'
  return (
    <div className={`flex items-center gap-[0.3em] rounded-[0.25em] px-[0.3em] py-[0.15em] ${focused ? 'bg-accent/15 ring-[0.1em] ring-accent' : ''}`}>
      <span className="text-[0.75em]">{label}</span>
      <button type="button" className={btn} disabled={value <= range.min} onClick={() => onChange(-1)} aria-label={`Shorter ${label.toLowerCase()}`}>
        −
      </button>
      <span className="w-[3.2em] text-center font-display text-[0.8em]" aria-label={`${label}: ${timeWords(value)}`}>
        {timeWords(value)}
      </span>
      <button type="button" className={btn} disabled={value >= range.max} onClick={() => onChange(1)} aria-label={`Longer ${label.toLowerCase()}`}>
        +
      </button>
    </div>
  )
}

/** The session as it builds, block by block as on every workout, with each move's blocks named under it. */
function TrackPreview({ picked, opts }: { picked: readonly string[]; opts: TrackOptions }) {
  const bank = useCharges()
  const shown = useMemo(() => {
    const w = picked.length ? trackWorkout(picked, bank, opts) : null
    return w ? compileWorkout(w) : null
  }, [picked, bank, opts])
  if (!shown)
    return (
      <div className="grid h-[60px] shrink-0 place-items-center overflow-hidden rounded-[0.3em] border-[0.12em] border-dashed border-line px-[1em] text-center text-[0.75em] leading-tight text-ink-dim">
        Add reps below to build the session. Each rep held in its band banks a charge.
      </div>
    )
  return (
    <div className="h-[60px] shrink-0 overflow-hidden" data-testid="track-preview">
      <WorkoutChart blocks={profileBlocks(shown, PREVIEW_FTP)} durationS={shown.durationS} ftpW={PREVIEW_FTP} height={38} compact title="The session" />
    </div>
  )
}

/** The chart reads targets as shares of FTP: any FTP draws the same blocks. */
const PREVIEW_FTP = 100

/* ---------- picking a starter ---------- */

const STARTER_WORDS: Record<string, string> = {
  'pet.pigeon': 'Quick off the mark and always there. Spins its way out of anything.',
  'pet.dog': 'Short legs, very fast anyway. Sprints at everything.',
  'pet.crab': 'A hard shell, and it goes up anything. Sideways.',
}

export function StarterScreen({ onPick, onBack }: { onPick: (kind: string) => void; onBack: () => void }) {
  const [at, setAt] = useState(0)
  const k = petKind(STARTERS[at] ?? '')
  return (
    <Panel title="Pick your starter" right={`Joins at level ${STARTER_LEVEL}`} onBack={onBack} hint="← → choose · A pick · B back">
      <MenuList
        columns={3}
        onMove={setAt}
        items={STARTERS.map((id) => {
          const pk = petKind(id)
          return {
            key: id,
            icon: <PetIcon id={id} size="2.4em" />,
            label: pk?.name ?? id,
            hint: pk ? TYPE[pk.type] : undefined,
          }
        })}
        onPick={(i) => onPick(STARTERS[i]!)}
        onBack={onBack}
      />
      {k && <p className="mt-[0.6em] text-[0.9em]">{STARTER_WORDS[k.id] ?? ''}</p>}
      <p className="mt-[0.4em] text-[0.75em] text-ink-dim">Sprint beats Diesel, Diesel beats Climb, Climb beats Spin, Spin beats Sprint.</p>
    </Panel>
  )
}

/* ---------- badges ---------- */

export function BadgesScreen({ onClose }: { onClose: () => void }) {
  const gyms = useGyms()
  const quests = useQuests()
  const [at, setAt] = useState(0)
  // the ninth is for finishing every side quest (quest-rewards.ts), after the eight gyms
  const questTile = at === GYMS.length
  const g = GYMS[Math.min(at, GYMS.length - 1)]!
  const won = (id: string) => id in gyms.badges
  const questsDone = doneQuests(quests).length
  const questBadge = allQuestsDone(quests)
  const town = HUB[outdoorOf(gymMapId(g.id))]?.map.name ?? ''
  const tile = (key: string, mark: string, label: string, lit: string | null) => ({
    key,
    label: (
      <span className="flex flex-col items-center gap-[0.15em] py-[0.2em]">
        <span
          className={`flex h-[2.2em] w-[2.2em] items-center justify-center rounded-full border-[0.18em] font-display ${lit ? `${lit} border-ink text-on-accent` : 'border-dashed border-line text-ink-faint'}`}
        >
          {mark}
        </span>
        <span className="text-center text-[0.75em]">{label}</span>
      </span>
    ),
  })
  return (
    <Panel
      title="Badge case"
      right={`${Object.keys(gyms.badges).length + (questBadge ? 1 : 0)} of ${GYMS.length + 1}`}
      onBack={onClose}
      hint="Arrows look · B back"
    >
      <MenuList
        columns={4}
        onMove={setAt}
        items={[
          ...GYMS.map((gy, i) => tile(gy.id, `${i + 1}`, won(gy.id) ? gy.place.replace(/^The /, '') : '???', won(gy.id) ? TYPE_CLASS[gy.type] : null)),
          tile('quests', 'Q', questBadge ? 'Quests' : '???', questBadge ? 'bg-gold' : null),
        ]}
        onPick={() => undefined}
        onBack={onClose}
      />
      <div className="mt-[0.5em] rounded-[0.35em] bg-panel-2 px-[0.6em] py-[0.35em] text-[0.85em]">
        {questTile ? (
          <>
            <span className="font-display">The quest badge</span> · every side quest in the world
            <span className="block text-[0.85em] text-ink-dim">
              {questBadge ? 'Every quest done.' : `${questsDone} of ${QUESTS.length} quests done. Finish them all for this badge.`}
            </span>
          </>
        ) : (
          <>
            <span className="font-display">
              Gym {at + 1}: {g.leader}
            </span>{' '}
            · {g.place}, {town} · {TYPE[g.type]} · level {g.level}
            <span className="block text-[0.85em] text-ink-dim">
              {won(g.id) ? 'Badge won. You can fight again any time.' : gymOpen(gyms, g.id) ? 'Open to you now.' : `Beat gym ${at} first.`}
            </span>
          </>
        )}
      </div>
    </Panel>
  )
}

/* ---------- the leaderboard ---------- */

export function BoardScreen({ me, nameOf, onClose }: { me: string | null; nameOf: (id: string) => string; onClose: () => void }) {
  const pen = usePen()
  const gyms = useGyms()
  const [rows, setRows] = useState<PetBoardRow[] | null>(null)
  const [by, setBy] = useState<BoardBy>('rating')
  const [error, setError] = useState<string | null>(null)
  const [tries, setTries] = useState(0)
  const card = cardOf(pen, Object.keys(gyms.badges).length)
  const boardNoProfile = useNoProfileWords('to see your friends on the board.')
  const cardKey = `${card.badges}.${card.caught}.${card.kinds}`
  useEffect(() => {
    if (!me) return
    let live = true
    void (async () => {
      try {
        await petBouts.saveCard(card).catch(() => undefined)
        const got = await petBouts.board()
        if (live) {
          setRows(got)
          setError(null)
        }
      } catch (e) {
        if (live) setError(errorWords(e))
      }
    })()
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardKey, me, tries])
  // a board that failed tries again by itself every 10 s, and at once on Try again
  useEffect(() => {
    if (!error) return
    const id = setTimeout(() => setTries((n) => n + 1), 10_000)
    return () => clearTimeout(id)
  }, [error, tries])
  const i = BOARDS.findIndex((b) => b.by === by)
  useGameKeys(true, (k) => {
    if (k === 'left') setBy(BOARDS[Math.max(0, i - 1)]!.by)
    else if (k === 'right') setBy(BOARDS[Math.min(BOARDS.length - 1, i + 1)]!.by)
    else if (k === 'b' || k === 'a') onClose()
  })
  const value = (r: PetBoardRow): string =>
    by === 'rating'
      ? r.ranked
        ? `${r.rating} · ${r.ranked} ranked`
        : 'No ranked bouts'
      : by === 'wins'
        ? `${r.wins} won · ${r.losses} lost`
        : by === 'badges'
          ? `${r.badges} of ${GYMS.length}`
          : `${r.caught} caught · ${r.kinds} kind${r.kinds === 1 ? '' : 's'}`
  return (
    <Panel title="The noticeboard" right="You and your friends" onBack={onClose} hint="← → another board · B back">
      <div className="mb-[0.4em] flex gap-[0.3em]" role="tablist">
        {BOARDS.map((b) => (
          <button
            key={b.by}
            type="button"
            role="tab"
            aria-selected={b.by === by}
            onClick={() => setBy(b.by)}
            className={`rounded-[0.3em] px-[0.5em] font-display text-[0.85em] ${b.by === by ? 'bg-accent text-on-accent' : 'bg-panel-2 text-ink-dim'}`}
          >
            {b.label}
          </button>
        ))}
      </div>
      {!me ? (
        <p className="text-[0.85em] text-ink-dim">{boardNoProfile}</p>
      ) : error ? (
        <p className="text-[0.85em] text-bad">
          {error}{' '}
          <button type="button" className="underline" onClick={() => setTries((n) => n + 1)} data-testid="board-retry">
            Try again
          </button>
        </p>
      ) : rows === null ? (
        <p className="text-[0.85em] text-ink-dim">Reading the board…</p>
      ) : (
        <ol className="divide-y divide-line text-[0.9em]">
          {sortBoard(rows, by).map((r, n) => (
            <li key={r.userId} className={`flex items-center justify-between gap-[0.6em] py-[0.15em] ${r.userId === me ? 'text-accent' : ''}`}>
              <span>
                <span className="font-display text-ink-dim">{n + 1}.</span> {r.userId === me ? 'You' : nameOf(r.userId)}
                {r.topPet && <span className="text-[0.8em] text-ink-dim"> · brings {r.topPet && petKind(r.topPet) ? kindWords(r.topPet) : 'a Hoggeymon'}</span>}
              </span>
              <span className="font-display">{value(r)}</span>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-[0.4em] text-[0.7em] text-ink-faint">Rating moves only in ranked bouts, where every Hoggeymon fights at level 50.</p>
    </Panel>
  )
}

/* ---------- the world map ---------- */

const SPOTS: Readonly<Record<string, readonly [number, number]>> = {
  'hub.peak': [16, 9],
  'hub.route4': [16, 20],
  'hub.crag': [16, 32],
  'hub.route3': [33, 32],
  'hub.town': [50, 32],
  'hub.route1': [50, 20],
  'hub.millbrook': [50, 9],
  'hub.route2': [67, 32],
  'hub.quay': [84, 32],
  'hub.route5': [84, 43],
  'hub.saltpan': [84, 53],
  'hub.route6': [43, 11],
  'hub.fern': [36, 14],
  'hub.route7': [24, 6],
  'hub.sky': [33, 3],
}
const ROADS: readonly (readonly [string, string, string])[] = [
  ['hub.peak', 'hub.crag', 'hub.route4'],
  ['hub.crag', 'hub.town', 'hub.route3'],
  ['hub.town', 'hub.millbrook', 'hub.route1'],
  ['hub.town', 'hub.quay', 'hub.route2'],
  ['hub.quay', 'hub.saltpan', 'hub.route5'],
  ['hub.millbrook', 'hub.fern', 'hub.route6'],
  ['hub.peak', 'hub.sky', 'hub.route7'],
]

export function MapScreen({
  here,
  visited,
  onTravel,
  onClose,
}: {
  here: string
  visited: readonly string[]
  onTravel: (map: string) => void
  onClose: () => void
}) {
  const out = outdoorOf(here)
  const towns = TOWNS.map((t) => t.map)
  const [at, setAt] = useState(Math.max(0, towns.indexOf(out)))
  const pick = towns[at]!
  const name = (id: string) => HUB[id]?.map.name ?? id
  const gymsIn = (id: string) => GYMS.filter((g) => outdoorOf(gymMapId(g.id)) === id).map((g) => g.leader)
  return (
    <Panel title="Map" right={`You’re in ${name(out)}`} onBack={onClose} hint="Arrows choose a town · A ride there · B back">
      <div className="flex h-full gap-[0.6em]">
        <svg viewBox="0 0 100 62" className="h-full min-h-0 flex-1 rounded-[0.35em] bg-[#2a4a2a]" role="img" aria-label="The world">
          <rect x="88" y="0" width="12" height="62" fill="#2e5a88" />
          {ROADS.map(([a, b, road]) => {
            const [x1, y1] = SPOTS[a]!
            const [x2, y2] = SPOTS[b]!
            const on = road === out
            return (
              <line
                key={road}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={on ? '#f4dc8a' : '#b89a6a'}
                strokeWidth={on ? 2.2 : 1.6}
                strokeDasharray={on ? undefined : '2 1'}
              />
            )
          })}
          {towns.map((id, i) => {
            const [x, y] = SPOTS[id]!
            const been = visited.includes(id)
            return (
              <g key={id} onClick={() => setAt(i)} className="cursor-pointer">
                <rect
                  x={x - 3.2}
                  y={y - 3.2}
                  width={6.4}
                  height={6.4}
                  rx={1}
                  fill={been ? '#be222a' : '#5a5a62'}
                  stroke={i === at ? '#f4dc8a' : '#1a1a20'}
                  strokeWidth={i === at ? 1 : 0.5}
                />
                <text x={x} y={y + 7.4} fontSize="3.2" textAnchor="middle" fill="#eff4fa" className="font-display">
                  {name(id)}
                </text>
              </g>
            )
          })}
          {SPOTS[out] && <circle cx={SPOTS[out]![0]} cy={SPOTS[out]![1] - 5.5} r={1.6} fill="#f4dc8a" className="animate-pulse motion-reduce:animate-none" />}
        </svg>
        <div className="w-[34%] shrink-0">
          <MenuList
            onMove={setAt}
            items={towns.map((id) => ({
              key: id,
              label: name(id),
              disabled: !visited.includes(id) || id === out,
              right: id === out ? 'here' : visited.includes(id) ? undefined : 'not yet',
            }))}
            onPick={(i) => onTravel(towns[i]!)}
            onBack={onClose}
            start={at}
          />
          <p className="mt-[0.4em] text-[0.75em] text-ink-dim">
            {gymsIn(pick).length ? `Gym: ${gymsIn(pick).join(', ')}.` : 'No gym. Just the Pen, the post office and the live hall.'}
            {visited.includes(pick) ? '' : ' Ride there on the roads first; after that you can come straight here.'}
          </p>
        </div>
      </div>
    </Panel>
  )
}

/* ---------- the post office: bouts with friends ---------- */

/** On the bike a bout of one Hoggeymon each is the short one, usually 5 to 10 minutes (4 rounds ridden cleanly, 7 ridden badly) (idea 7 of the multiplayer playtest). */
const SIZES: readonly { size: 1 | 3; label: string; hint: string }[] = [
  { size: 1, label: 'One each', hint: 'Your first Hoggeymon against theirs. Usually 5 to 10 minutes.' },
  { size: 3, label: 'Three each', hint: 'The whole team. Often 15 minutes or more.' },
]

const CLOCKS: readonly { clock: TurnClock; label: string; hint: string }[] = [
  { clock: 'quick', label: 'A minute a turn', hint: 'For when you’re both on now.' },
  { clock: 'sameDay', label: 'An hour a turn', hint: 'Back and forth through the day.' },
  { clock: 'relaxed', label: 'A day a turn', hint: 'Whenever you get to it.' },
  { clock: 'live', label: 'On the bike', hint: 'Both of you ride your moves live.' },
]

/** How a bout is set up past its clock: one Hoggeymon each (a short one on the bike), and even levels. */
export interface AskOpts {
  readonly size?: 1 | 3
  readonly even?: boolean
}

export function PostScreen({
  me,
  rows,
  friends,
  ready,
  whyNot,
  nameOf,
  onBout,
  onAsk,
  onClose,
}: {
  me: string | null
  rows: readonly BoutRow[] | null
  friends: readonly { userId: string; name: string }[]
  ready: boolean
  /** Why the team can't fight yet (tired, or fewer than three), for the gray choices. */
  whyNot?: string
  nameOf: (id: string) => string
  onBout: (id: string) => void
  onAsk: (userId: string, clock: TurnClock, ranked: boolean, opts?: AskOpts) => void
  onClose: () => void
}) {
  const [step, setStep] = useState<
    | { k: 'list' }
    | { k: 'friend' }
    | { k: 'clock'; userId: string }
    | { k: 'size'; userId: string; clock: TurnClock }
    | { k: 'ranked'; userId: string; clock: TurnClock; size: 1 | 3 }
  >({
    k: 'list',
  })
  const now = useNow(15_000)
  if (!me) return <SignInPanel title="Post office" onClose={onClose} />
  const list = rows ?? []
  const them = (r: BoutRow) => nameOf(r.a === me ? r.b : r.a)
  const next = (r: BoutRow) => boutView(r, me)?.next ?? 'done'
  return (
    <Panel
      title="Post office"
      right={rows === null ? 'Reading…' : `${list.filter((r) => next(r) === 'go' || next(r) === 'answer').length} waiting on you`}
      onBack={onClose}
    >
      <MenuList
        label="Bouts"
        active={step.k === 'list'}
        items={[
          {
            key: 'ask',
            label: 'Send a challenge',
            hint: ready ? 'To a friend, on the clock you pick.' : whyNot ?? 'Pick your three first.',
            disabled: !ready || friends.length === 0,
          },
          ...list.map((r) => ({
            key: r.id,
            label: `${next(r) === 'go' || next(r) === 'answer' ? '✉ ' : ''}${them(r)}`,
            hint: `${rowMeta(r, me, now)} · ${rowWords(r, me)}`,
          })),
        ]}
        onPick={(i) => (i === 0 ? setStep({ k: 'friend' }) : onBout(list[i - 1]!.id))}
        onBack={onClose}
      />
      {friends.length === 0 && <p className="mt-[0.4em] text-[0.75em] text-ink-dim">Add a friend on Community to send them a challenge.</p>}
      {step.k === 'friend' && (
        <GBox className="absolute right-[4%] bottom-[10%] max-h-[70%] w-[44%] overflow-y-auto px-[0.6em] py-[0.4em]" label="Who to">
          <span className="block font-display text-[0.85em]">Who to?</span>
          <MenuList
            items={friends.map((f) => ({ key: f.userId, label: f.name }))}
            onPick={(i) => setStep({ k: 'clock', userId: friends[i]!.userId })}
            onBack={() => setStep({ k: 'list' })}
          />
        </GBox>
      )}
      {step.k === 'clock' && (
        <GBox className="absolute right-[4%] bottom-[10%] w-[50%] px-[0.6em] py-[0.4em]" label="The clock">
          <span className="block font-display text-[0.85em]">How long a turn?</span>
          <MenuList
            items={CLOCKS.map((c) => ({ key: c.clock, label: c.label, hint: c.hint }))}
            onPick={(i) =>
              CLOCKS[i]!.clock === 'live'
                ? setStep({ k: 'size', userId: step.userId, clock: 'live' })
                : setStep({ k: 'ranked', userId: step.userId, clock: CLOCKS[i]!.clock, size: 3 })
            }
            onBack={() => setStep({ k: 'friend' })}
          />
        </GBox>
      )}
      {step.k === 'size' && (
        <GBox className="absolute right-[4%] bottom-[10%] w-[50%] px-[0.6em] py-[0.4em]" label="How many">
          <span className="block font-display text-[0.85em]">How many Hoggeymon each?</span>
          <MenuList
            items={SIZES.map((z) => ({ key: String(z.size), label: z.label, hint: z.hint }))}
            onPick={(i) => setStep({ k: 'ranked', userId: step.userId, clock: step.clock, size: SIZES[i]!.size })}
            onBack={() => setStep({ k: 'clock', userId: step.userId })}
          />
        </GBox>
      )}
      {step.k === 'ranked' && (
        <GBox className="absolute right-[4%] bottom-[10%] w-[50%] px-[0.6em] py-[0.4em]" label="Ranked">
          <span className="block font-display text-[0.85em]">Ranked or friendly?</span>
          <MenuList
            items={[
              { key: 'friendly', label: 'Friendly', hint: 'Your Hoggeymon at their own levels.' },
              { key: 'even', label: 'Friendly, even levels', hint: 'Every Hoggeymon at the same level, the middle of both teams. Fair when one of you is newer.' },
              { key: 'ranked', label: 'Ranked', hint: 'Every Hoggeymon at level 50, and it moves your rating.' },
            ]}
            onPick={(i) => {
              onAsk(step.userId, step.clock, i === 2, { size: step.size, even: i === 1 })
              setStep({ k: 'list' })
            }}
            onBack={() => (step.clock === 'live' ? setStep({ k: 'size', userId: step.userId, clock: step.clock }) : setStep({ k: 'clock', userId: step.userId }))}
          />
        </GBox>
      )}
    </Panel>
  )
}

/* ---------- the live hall's desk ---------- */

export function DeskScreen({
  me,
  rows,
  here,
  ready,
  whyNot,
  nameOf,
  onBout,
  onAsk,
  onClose,
}: {
  me: string | null
  rows: readonly BoutRow[] | null
  here: readonly HallFriend[]
  ready: boolean
  /** Why the team can't fight yet (tired, or fewer than three), for the gray choices. */
  whyNot?: string
  nameOf: (id: string) => string
  onBout: (id: string) => void
  onAsk: (userId: string, clock: TurnClock, opts?: AskOpts) => void
  onClose: () => void
}) {
  const [asking, setAsking] = useState<string | null>(null)
  const now = useNow(5_000)
  if (!me) return <SignInPanel title="The live hall" onClose={onClose} />
  const live = (rows ?? []).filter(liveRow)
  const them = (r: BoutRow) => nameOf(r.a === me ? r.b : r.a)
  const busy = new Set(live.map((r) => (r.a === me ? r.b : r.a)))
  const items = [
    ...live.map((r) => ({
      key: r.id,
      label: them(r),
      hint: `${rowMeta(r, me, now)} · ${rowWords(r, me)}`,
      go: () => onBout(r.id),
    })),
    ...here.map((f) => ({
      key: f.userId,
      label: `${nameOf(f.userId)} is here`,
      hint: !ready ? whyNot ?? 'Pick your three first.' : busy.has(f.userId) ? 'You already have a bout on with them.' : 'Challenge them there and then.',
      disabled: !ready || busy.has(f.userId),
      go: () => setAsking(f.userId),
    })),
  ]
  return (
    <Panel title="The live hall" right={`${here.length} friend${here.length === 1 ? '' : 's'} here now`} onBack={onClose}>
      {items.length === 0 ? (
        <p className="text-[0.85em] text-ink-dim">
          Nothing at the desk, and none of your friends are in. They show up here, and on the floor, the moment they walk in.
        </p>
      ) : (
        <MenuList label="The desk" active={!asking} items={items} onPick={(i) => items[i]?.go()} onBack={onClose} />
      )}
      {asking && (
        <GBox className="absolute right-[4%] bottom-[10%] w-[50%] px-[0.6em] py-[0.4em]" label="How">
          <span className="block font-display text-[0.85em]">Challenge {nameOf(asking)}</span>
          <MenuList
            items={[
              { key: 'quick', label: 'A minute a turn', hint: 'Off the bike, with your banked moves.' },
              { key: 'short', label: 'On the bike, one each', hint: 'Both of you ride your moves there and then, your first Hoggeymon against theirs. Usually 5 to 10 minutes.' },
              { key: 'live', label: 'On the bike, three each', hint: 'The whole team, ridden. Often 15 minutes or more.' },
              { key: 'no', label: 'Not now' },
            ]}
            onPick={(i) => {
              if (i < 3) onAsk(asking, i === 0 ? 'quick' : 'live', { size: i === 1 ? 1 : 3 })
              setAsking(null)
            }}
            onBack={() => setAsking(null)}
          />
        </GBox>
      )}
    </Panel>
  )
}

function SignInPanel({ title, onClose }: { title: string; onClose: () => void }) {
  useGameKeys(true, (k) => {
    if (k === 'a' || k === 'b') onClose()
  })
  const words = useNoProfileWords('to fight your friends. Trainers, the gyms and the wild Hoggeymon don’t need it.')
  return (
    <Panel title={title} onBack={onClose} hint="B back">
      <p className="text-[0.9em]">{words}</p>
    </Panel>
  )
}

function useNoProfileWords(why: string): string {
  const signedIn = useCloud((s) => s.status.signedIn)
  const failed = useCommunity((s) => s.error !== null)
  return noProfileWords(signedIn, failed, why)
}
