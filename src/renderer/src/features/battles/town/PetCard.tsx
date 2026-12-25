// A Hoggeymon's card (Ray, 25 December 2026: "you should be able to select one of your Hogimon and see their stat
// card ... all the moves, all the stats, and all the important information"): its picture, who it is, how big, its
// level and XP, its stats at this level, how it's feeling, every move it holds with what it does and its charges,
// what it grows into, and how it came to you.
import { useRef } from 'react'
import { charges, MAX_CHARGES } from '@core/battles/bank'
import { TIRED_RIDE_MIN, type Caught } from '@core/battles/catching'
import { dexCard, heightWords, weightWords } from '@core/battles/dex-card'
import { lineFrom } from '@core/battles/evolution'
import { effectWords, moveById, PUSH_ON } from '@core/battles/moves'
import { kindWords, petKind, plainName } from '@core/battles/pets'
import { MAX_LEVEL, statsAt, statTotal } from '@core/battles/stats'
import type { BattleType } from '@core/battles/types'
import { levelForXp, xpForLevel } from '@core/battles/xp'
import { useCharges } from '../../../battles/bank'
import { STAGES } from '../../../battles/pen'
import { movesOf, type Member } from '../../../battles/team'
import { useGameKeys } from './game-keys'
import { Panel } from './game-ui'
import { PetIcon } from './PetIcon'

const TYPE: Record<BattleType, string> = { sprint: 'Sprint', climb: 'Climb', diesel: 'Diesel', spin: 'Spin' }
const TYPE_CLASS: Record<BattleType, string> = { sprint: 'bg-bad', climb: 'bg-good', diesel: 'bg-warn', spin: 'bg-accent' }
const STAT_ROWS = [
  ['legs', 'Legs', 'How much it takes before it bonks'],
  ['punch', 'Punch', 'How hard its strikes land'],
  ['guard', 'Guard', 'How much of a strike it shrugs off'],
  ['snap', 'Snap', 'Who goes first, and how often it dodges'],
] as const
/** A bar is full at the most any stat reaches: the strongest base, 150, doubled at level 100. */
const BAR_TOP = 300
const LOOK_WORDS: Record<string, string> = { collar: 'A collar', bandana: 'A bandana', bell: 'A bell', bow: 'A bow', cap: 'A cap', scarf: 'A scarf' }

function caughtWords(pet: Caught | undefined, m: Member): string {
  if (m.test) return 'A test one for this development build. It isn’t in your Pen, and it keeps no XP.'
  if (m.loan) return 'On loan from the Pen until you have three of your own.'
  if (!pet) return ''
  const day = new Date(pet.caughtAt).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })
  return pet.uid === 'starter' ? `Your starter, from Fen at the Pen, on ${day}.` : `Caught on ${day}.`
}

/** What a move does: its effect in figures and its own line, said once where the line already says the same. */
function moveWords(effect: string, does: string): string {
  const e = effect.charAt(0).toUpperCase() + effect.slice(1)
  const same = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, '')
  return same(does).startsWith(same(effect)) ? does : `${e}. ${does}`
}

export function PetCard({ member, pet, seen, onBack }: { member: Member; pet?: Caught; seen: ReadonlySet<string>; onBack: () => void }) {
  // the card can run past the box: up and down scroll it
  const body = useRef<HTMLDivElement>(null)
  useGameKeys(true, (k) => {
    if (k === 'b') onBack()
    const box = body.current?.parentElement
    if (box && (k === 'up' || k === 'down')) box.scrollBy({ top: (k === 'up' ? -0.4 : 0.4) * box.clientHeight, behavior: 'smooth' })
  })
  const bank = useCharges()
  const k = petKind(member.id)
  const card = dexCard(member.id)
  const stats = k ? statsAt(k.base, member.level, k.unlockMin) : null
  const xp = pet?.xp ?? xpForLevel(member.level)
  const level = pet ? levelForXp(pet.xp) : member.level
  const from = xpForLevel(level)
  const to = level >= MAX_LEVEL ? from : xpForLevel(level + 1)
  const share = to > from ? Math.min(1, (xp - from) / (to - from)) : 1
  const moves = [...new Set([...movesOf(member), PUSH_ON])]
  const line = lineFrom(STAGES, member.id)
  const name = plainName(member.name)
  const tag = member.test ? 'Test, not caught' : member.loan ? 'On loan' : null
  return (
    <Panel title={member.name.length > 24 ? `${member.name.slice(0, 23)}…` : member.name} right={`Lv ${level}${tag ? ` · ${tag}` : ''}`} onBack={onBack} hint="↑↓ scroll · B back">
      <div ref={body} className="grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-[1em]">
        <div className="min-w-0">
          <div className="flex min-w-0 items-end gap-[0.6em]">
            <div className="rounded-[0.4em] border-[0.12em] border-line bg-panel-2 p-[0.3em]">
              <PetIcon id={member.id} size="6.5em" />
            </div>
            <div className="min-w-0 pb-[0.2em]">
              <span className="block font-display text-[1.1em] [overflow-wrap:anywhere]">{member.name}</span>
              {member.name !== member.kindName && <span className="block text-[0.75em] text-ink-dim">{member.kindName}</span>}
              <span className="mt-[0.2em] flex flex-wrap items-center gap-[0.35em] text-[0.72em]">
                <span className="flex items-center gap-[0.25em]">
                  <span className={`inline-block h-[0.65em] w-[0.65em] rounded-full ${TYPE_CLASS[member.type]}`} />
                  {TYPE[member.type]}
                </span>
                {card?.rarityName && <span className="text-ink-dim">· {card.rarityName}</span>}
              </span>
            </div>
          </div>
          <dl className="mt-[0.5em] grid grid-cols-[auto_1fr] gap-x-[0.8em] gap-y-[0.15em] text-[0.78em]">
            <dt className="eyebrow self-center">Level</dt>
            <dd className="font-display">
              {level}
              <span className="ml-[0.5em] inline-block h-[0.5em] w-[50%] overflow-hidden rounded-full bg-panel-2 align-middle" aria-hidden="true">
                <span className="block h-full bg-accent" style={{ width: `${Math.round(share * 100)}%` }} />
              </span>
            </dd>
            <dt className="eyebrow self-center">XP</dt>
            <dd className="font-display">
              {xp.toLocaleString('en-US')}
              {level < MAX_LEVEL && <span className="text-ink-dim"> · {(to - xp).toLocaleString('en-US')} to level {level + 1}</span>}
            </dd>
            {card && (
              <>
                <dt className="eyebrow self-center">Height</dt>
                <dd className="font-display">{heightWords(card.heightM)}</dd>
                <dt className="eyebrow self-center">Weight</dt>
                <dd className="font-display">{weightWords(card.weightKg)}</dd>
              </>
            )}
            {pet && LOOK_WORDS[pet.look] && (
              <>
                <dt className="eyebrow self-center">Wearing</dt>
                <dd>{LOOK_WORDS[pet.look]}</dd>
              </>
            )}
          </dl>
          {card?.blurb && <p className="mt-[0.5em] text-[0.78em]">{card.blurb}</p>}
          {card && <p className="mt-[0.3em] text-[0.72em] text-ink-dim">{card.found}</p>}
          <p className="mt-[0.3em] text-[0.72em] text-ink-dim">{caughtWords(pet, member)}</p>
        </div>
        <div className="min-w-0">
          <span className="eyebrow">Stats at level {level}</span>
          {stats && (
            <div className="mt-[0.15em] space-y-[0.15em] text-[0.78em]">
              {STAT_ROWS.map(([key, label, what]) => (
                <div key={key} className="grid grid-cols-[4.2em_2.6em_1fr] items-center gap-[0.4em]" title={what}>
                  <span>{label}</span>
                  <span className="text-right font-display">{stats[key]}</span>
                  <span className="h-[0.55em] overflow-hidden rounded-full bg-panel-2" aria-hidden="true">
                    <span className="block h-full bg-ink-dim" style={{ width: `${Math.min(100, (stats[key] / BAR_TOP) * 100)}%` }} />
                  </span>
                </div>
              ))}
              <div className="grid grid-cols-[4.2em_2.6em_1fr] gap-[0.4em] text-ink-dim">
                <span>Total</span>
                <span className="text-right font-display">{statTotal(stats)}</span>
              </div>
            </div>
          )}
          <p className="mt-[0.3em] text-[0.75em]">
            {member.tired
              ? `Tired from a lost fight: it sits out until a ride of ${TIRED_RIDE_MIN} minutes or more, or a recovery shake.`
              : `Fresh: ready to fight with all ${stats?.legs ?? ''} Legs.`}
          </p>
          <span className="eyebrow mt-[0.5em] block">Moves</span>
          <ul className="mt-[0.15em] space-y-[0.25em] text-[0.75em]">
            {moves.map((id) => {
              const m = moveById(id)
              if (!m) return null
              const n = charges(bank, id)
              const free = id === PUSH_ON
              return (
                <li key={id}>
                  <span className="flex items-baseline justify-between gap-[0.5em]">
                    <span className="flex items-center gap-[0.3em] font-display">
                      <span className={`inline-block h-[0.55em] w-[0.55em] rounded-full ${TYPE_CLASS[m.type]}`} />
                      {m.name}
                    </span>
                    <span className="shrink-0 text-ink-dim">
                      {free ? 'Always ready' : `${n} of ${MAX_CHARGES} charges`} · {m.grit} grit
                    </span>
                  </span>
                  <span className="block text-ink-dim">{moveWords(effectWords(m), m.does)}</span>
                </li>
              )
            })}
          </ul>
          <span className="eyebrow mt-[0.5em] block">Grows into</span>
          {line.length ? (
            <span className="mt-[0.15em] flex flex-wrap items-center gap-[0.4em] text-[0.75em]">
              {line.map((s) => {
                const known = seen.has(s.into)
                return (
                  <span key={s.into} className="flex items-center gap-[0.25em]">
                    <span aria-hidden="true">›</span>
                    <PetIcon id={s.into} size="2em" hidden={!known} />
                    <span className={level >= s.level ? 'text-accent' : ''}>
                      {known ? kindWords(s.into) : '???'} at level {s.level}
                    </span>
                  </span>
                )
              })}
            </span>
          ) : (
            <p className="mt-[0.15em] text-[0.75em] text-ink-dim">{name} stays as it is. This is as far as it goes.</p>
          )}
        </div>
      </div>
    </Panel>
  )
}
