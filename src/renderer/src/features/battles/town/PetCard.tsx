// A Hoggeymon's card (Ray, 25 December 2026: "see their stat card ... all the moves, all the stats, and all the
// important information", then "make the cards look cooler and easier to understand ... like the moves having little
// cards"). The left is the collectible: the Hoggeymon big on a scene of where it's at home, framed in its type's colour,
// the frame grander the rarer it is, its four stats each with an icon and a few plain words. The right has two sides:
// its moves, each a little card of its own (type, what it does, power, charges and the ride that fills them), and
// About (size, XP, how it came to you, what it grows into). Everything fits without scrolling.
import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { charges, MAX_CHARGES } from '@core/battles/bank'
import { TIRED_RIDE_MIN, type Caught } from '@core/battles/catching'
import { dexCard, heightWords, weightWords } from '@core/battles/dex-card'
import { lineFrom } from '@core/battles/evolution'
import type { Rarity } from '@core/battles/habitats'
import { askLine, effectWords, moveById, PUSH_ON, type Move } from '@core/battles/moves'
import { learnset } from '@core/battles/learnset'
import { kindWords, petKind, plainName } from '@core/battles/pets'
import { MAX_LEVEL, statsAt } from '@core/battles/stats'
import type { BattleType } from '@core/battles/types'
import { levelForXp, xpForLevel } from '@core/battles/xp'
import { useCharges } from '../../../battles/bank'
import { useBattleFtp } from '../../../battles/rider-ftp'
import { STAGES } from '../../../battles/pen'
import { movesOf, type Member } from '../../../battles/team'
import { kindIcon, PixelIcon, type IconName } from './card-icons'
import { useGameKeys } from './game-keys'
import { Panel } from './game-ui'
import { HABITAT_NAME, habitatScene } from './habitat-scene'
import { PetIcon } from './PetIcon'

const TYPE: Record<BattleType, string> = { sprint: 'Sprint', climb: 'Climb', diesel: 'Diesel', spin: 'Spin' }
/** Each type's colour, as a border, a wash, text and a fill: always with its word and icon beside it. */
const TYPE_BORDER: Record<BattleType, string> = { sprint: 'border-bad', climb: 'border-good', diesel: 'border-warn', spin: 'border-accent' }
const TYPE_WASH: Record<BattleType, string> = { sprint: 'bg-bad/15', climb: 'bg-good/15', diesel: 'bg-warn/15', spin: 'bg-accent/15' }
const TYPE_TEXT: Record<BattleType, string> = { sprint: 'text-bad', climb: 'text-good', diesel: 'text-warn', spin: 'text-accent' }
const TYPE_FILL: Record<BattleType, string> = { sprint: 'bg-bad', climb: 'bg-good', diesel: 'bg-warn', spin: 'bg-accent' }

const STAT_ROWS: readonly { key: 'legs' | 'punch' | 'guard' | 'snap'; label: string; icon: IconName; what: string }[] = [
  { key: 'legs', label: 'Legs', icon: 'legs', what: 'how much it can take' },
  { key: 'punch', label: 'Punch', icon: 'punch', what: 'how hard it hits' },
  { key: 'guard', label: 'Guard', icon: 'guard', what: 'how much of a hit it shrugs off' },
  { key: 'snap', label: 'Snap', icon: 'snap', what: 'how quick: who goes first' },
]
/** A bar is full at the most any stat reaches: the strongest base, 150, doubled at level 100. */
const BAR_TOP = 300
const RARITY_PIPS: Record<Rarity, number> = { c: 1, u: 2, r: 3, e: 4, l: 5 }
const KIND_WORD: Record<string, string> = { strike: 'Hit', guard: 'Guard', trick: 'Trick', skill: 'Skill', mystery: 'Mystery', dud: 'Dud' }
const LOOK_WORDS: Record<string, string> = { collar: 'A collar', bandana: 'A bandana', bell: 'A bell', bow: 'A bow', cap: 'A cap', scarf: 'A scarf' }

function caughtWords(pet: Caught | undefined, m: Member): string {
  if (m.test) return 'A test one for this development build. It isn’t in your Pen, and it keeps no XP.'
  if (m.loan) return 'On loan from the Pen until you have three of your own.'
  if (!pet) return ''
  const day = new Date(pet.caughtAt).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })
  return pet.uid === 'starter' ? `Your starter, from Fen at the Pen, on ${day}.` : `Caught on ${day}.`
}

/** How hard a move's hardest part is, in plain words. */
/** What a move does, said once: its own line, or its effect in figures where it has none of its own. */
function moveWords(m: Move): string {
  if (m.does) return m.does
  const e = effectWords(m)
  return e.charAt(0).toUpperCase() + e.slice(1)
}

/** A move as a little card of its own: with the charges the rider has, or (`learns`) the level a kind learns it at. */
function MoveCard({ m, have, ftp, learns }: { m: Move; have: number; ftp: number | null; learns?: number }) {
  const free = m.id === PUSH_ON
  const empty = !free && learns === undefined && have === 0
  const ride = m.ask.length ? askLine(m.ask, ftp) : ''
  return (
    <div className={`flex min-w-0 flex-col overflow-hidden rounded-[0.35em] border-[0.15em] ${TYPE_BORDER[m.type]} bg-panel ${empty ? 'opacity-75' : ''}`}>
      <div className={`flex items-center justify-between gap-[0.3em] px-[0.4em] py-[0.1em] ${TYPE_WASH[m.type]}`}>
        <span className="flex min-w-0 flex-wrap items-center gap-x-[0.5em] text-[0.62em]">
          <span className={`flex items-center gap-[0.25em] font-display tracking-wide uppercase ${TYPE_TEXT[m.type]}`}>
            <PixelIcon name={m.type} size="1.1em" />
            {TYPE[m.type]}
          </span>
          <span className="flex items-center gap-[0.25em] text-ink-dim">
            <PixelIcon name={kindIcon(m.kind)} size="1.1em" />
            {KIND_WORD[m.kind] ?? m.kind}
          </span>
        </span>
        {m.power > 0 && (
          <span className="flex shrink-0 items-baseline gap-[0.2em] leading-none" aria-label={`${m.power} power`}>
            <span className="font-display text-[1.15em]">{m.power}</span>
            <span className="eyebrow text-[0.5em]">power</span>
          </span>
        )}
      </div>
      <div className="flex min-h-0 flex-1 flex-col px-[0.45em] pt-[0.15em] pb-[0.25em]">
        <span className="font-display text-[0.82em] leading-tight [overflow-wrap:anywhere]">{m.name}</span>
        <p className="mt-[0.1em] flex-1 text-[0.58em] leading-snug text-ink-dim">{moveWords(m)}</p>
        <div className="mt-[0.25em] flex items-center justify-between gap-[0.3em] text-[0.6em]">
          {learns !== undefined ? (
            <span className="text-ink-dim">{learns <= 1 ? 'From the start' : `At level ${learns}`}</span>
          ) : free ? (
            <span className="text-ink-dim">Always ready</span>
          ) : (
            <span className="flex items-center gap-[0.2em]" aria-label={`${have} of ${MAX_CHARGES} charges`}>
              {Array.from({ length: MAX_CHARGES }, (_, i) => (
                <span key={i} className={`h-[0.7em] w-[1.1em] rounded-[0.15em] border-[0.12em] border-ink-dim ${i < have ? TYPE_FILL[m.type] : ''}`} />
              ))}
              <span className={`ml-[0.2em] whitespace-nowrap ${empty ? 'font-display text-ink' : 'text-ink-dim'}`}>{empty ? 'Empty' : `${have} of ${MAX_CHARGES}`}</span>
            </span>
          )}
          <span className="whitespace-nowrap text-ink-faint">{m.grit} grit</span>
        </div>
        {!free && (
          <span className="mt-[0.1em] block text-[0.56em] leading-tight text-ink-faint">
            {ride ? `Ride ${ride}` : 'Fills on a real ride'}
          </span>
        )}
      </div>
    </div>
  )
}

/** The frame round the card: its type's colour, grander the rarer it is, gold for a legendary. */
function Frame({ type, rarity, roomy, children }: { type: BattleType; rarity: Rarity | undefined; roomy: boolean; children: ReactNode }) {
  const r = rarity ?? 'e'
  const gold = r === 'l'
  const edge = gold ? 'border-gold' : r === 'c' ? 'border-line' : TYPE_BORDER[type]
  const thick = r === 'c' ? 'border-[0.18em]' : r === 'u' ? 'border-[0.25em]' : 'border-[0.35em] border-double'
  const gem = gold ? 'bg-gold' : TYPE_FILL[type]
  return (
    <div className={`relative flex min-w-0 flex-col rounded-[0.6em] ${roomy ? '' : 'h-full min-h-0'} ${thick} ${edge} bg-panel-2 p-[0.4em]`}>
      {(r === 'e' || r === 'l') &&
        ['top-[-0.35em] left-[-0.35em]', 'top-[-0.35em] right-[-0.35em]', 'bottom-[-0.35em] left-[-0.35em]', 'bottom-[-0.35em] right-[-0.35em]'].map((at) => (
          <span key={at} aria-hidden="true" className={`absolute ${at} h-[0.65em] w-[0.65em] rotate-45 border-[0.1em] border-ink ${gem}`} />
        ))}
      {gold && <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[0.4em] bg-gold/10 motion-safe:animate-pulse" />}
      {children}
    </div>
  )
}

/** Below this text size the side-by-side card's smallest words (about half of it) get too small: 1280x800 is about 22. */
const TWO_COLUMNS_MIN = 20
/** The text size of the card laid out down the page, in a window too small for side by side. */
const ROOMY_PX = 22

/**
 * The text size the card is drawn at, from the game box's own. A small window gets ROOMY_PX instead, with the card
 * laid out down the page and scrolled, so nothing on it gets too small to read.
 */
function useCardSize(): [RefObject<HTMLDivElement | null>, number, boolean] {
  const ref = useRef<HTMLDivElement | null>(null)
  const [base, setBase] = useState(ROOMY_PX / 0.8)
  useLayoutEffect(() => {
    const el = ref.current?.parentElement
    if (!el) return
    const read = (): void => setBase(parseFloat(getComputedStyle(el).fontSize) || ROOMY_PX / 0.8)
    read()
    if (typeof ResizeObserver !== 'function') return
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const own = base * 0.8
  return own < TWO_COLUMNS_MIN ? [ref, ROOMY_PX, true] : [ref, own, false]
}

/** The level a kind's card in the index gives its stats at: all it can be. */
const KIND_LEVEL = MAX_LEVEL

/** A kind's card, for the index: one of nobody's, with everything it learns and its stats at KIND_LEVEL. */
export function KindCard({ id, mine, seen, onBack }: { id: string; mine: readonly Caught[]; seen: ReadonlySet<string>; onBack: () => void }) {
  const k = petKind(id)
  if (!k) return null
  const name = plainName(k.name)
  return (
    <PetCard
      member={{ uid: `kind:${id}`, id, name, kindName: name, type: k.type, level: KIND_LEVEL, tired: false }}
      mine={mine}
      seen={seen}
      onBack={onBack}
    />
  )
}

/** The rider's own of a kind, in a line. */
function mineWords(mine: readonly Caught[]): string {
  if (!mine.length) return 'None in your Pen.'
  const top = Math.max(...mine.map((p) => levelForXp(p.xp)))
  return mine.length === 1 ? `One in your Pen, level ${top}.` : `${mine.length} in your Pen, the highest level ${top}.`
}

/** A Hoggeymon's card. With `mine` it's a kind's (KindCard), not one the rider has: no level, XP or charges of its own. */
export function PetCard({
  member,
  pet,
  mine,
  seen,
  onBack,
}: {
  member: Member
  pet?: Caught
  mine?: readonly Caught[]
  seen: ReadonlySet<string>
  onBack: () => void
}) {
  const [side, setSide] = useState<'moves' | 'about'>('moves')
  const [sizeRef, px, roomy] = useCardSize()
  const tabsRef = useRef<HTMLDivElement | null>(null)
  const aboutRef = useRef<HTMLDivElement | null>(null)
  const movesRef = useRef<HTMLDivElement | null>(null)
  const nameRef = useRef<HTMLSpanElement | null>(null)
  const blurbRef = useRef<HTMLParagraphElement | null>(null)
  const [cut, setCut] = useState({ name: false, blurb: false })
  const [scroll, setScroll] = useState({ can: false, more: false })
  /** Whichever part scrolls now: About's own list or the moves' own grid at full size, or the whole card in a small
   * window. (The moves were left out, so a grid a few pixels too tall had no cue and the down arrow did nothing.) */
  const scroller = (): HTMLElement | null => {
    for (const own of [aboutRef.current, movesRef.current]) if (own && own.scrollHeight > own.clientHeight + 1) return own
    return sizeRef.current?.parentElement ?? null
  }
  const readScroll = (): void => {
    const el = scroller()
    const can = !!el && el.scrollHeight > el.clientHeight + 1
    const more = can && el.scrollTop + el.clientHeight < el.scrollHeight - 2
    setScroll((o) => (o.can === can && o.more === more ? o : { can, more }))
  }
  useLayoutEffect(() => {
    // what the front cuts short, so About can say it in full
    const n = nameRef.current
    const b = blurbRef.current
    const name = !!n && n.scrollWidth > n.clientWidth + 1
    const blurb = !!b && b.scrollHeight > b.clientHeight + 1
    setCut((o) => (o.name === name && o.blurb === blurb ? o : { name, blurb }))
    readScroll()
  })
  useLayoutEffect(() => {
    const els = [sizeRef.current?.parentElement, aboutRef.current, movesRef.current].filter((e): e is HTMLElement => !!e)
    for (const e of els) e.addEventListener('scroll', readScroll, { passive: true })
    return () => els.forEach((e) => e.removeEventListener('scroll', readScroll))
  })
  useGameKeys(true, (k) => {
    if (k === 'b') onBack()
    if (k === 'left' || k === 'right') {
      setSide((s) => (s === 'moves' ? 'about' : 'moves'))
      aboutRef.current?.scrollTo({ top: 0 })
      // down the page, the side just picked starts at the top of the box, tabs first
      if (roomy) tabsRef.current?.scrollIntoView({ block: 'start' })
    }
    const el = scroller()
    if (!el) return
    const line = px * 3
    const page = Math.max(line, el.clientHeight * 0.85)
    const by = k === 'up' ? -line : k === 'down' ? line : k === 'pageup' ? -page : k === 'pagedown' ? page : 0
    if (by) el.scrollBy({ top: by, behavior: 'smooth' })
  })
  const bank = useCharges()
  const ftp = useBattleFtp()
  const k = petKind(member.id)
  const card = dexCard(member.id)
  const level = pet ? levelForXp(pet.xp) : member.level
  const stats = k ? statsAt(k.base, level, k.unlockMin) : null
  const xp = pet?.xp ?? xpForLevel(level)
  const from = xpForLevel(level)
  const to = level >= MAX_LEVEL ? from : xpForLevel(level + 1)
  const share = to > from ? Math.min(1, (xp - from) / (to - from)) : 1
  const learns = new Map<string, number>()
  if (mine) for (const l of learnset(member.id, member.type)) if (!learns.has(l.moveId)) learns.set(l.moveId, l.level)
  const moves = [...new Set(mine ? learns.keys() : [...movesOf(member), PUSH_ON])].flatMap((id) => moveById(id) ?? [])
  const line = lineFrom(STAGES, member.id)
  const tag = member.test ? 'Test, not caught' : member.loan ? 'On loan' : null
  const rarity = card?.rarity
  const title = member.name.length > 24 ? `${member.name.slice(0, 23)}…` : member.name
  const tab = (id: 'moves' | 'about', label: string) => (
    <button
      type="button"
      data-own-keys
      onClick={() => setSide(id)}
      aria-pressed={side === id}
      className={`rounded-t-[0.35em] border-[0.12em] border-b-0 px-[0.8em] py-[0.1em] font-display text-[0.85em] tracking-wide uppercase ${side === id ? 'border-line bg-panel-2' : 'border-transparent text-ink-dim'}`}
    >
      {label}
    </button>
  )
  return (
    <Panel
      title={mine ? title : `${title}, level ${level}`}
      bare
      onBack={onBack}
      hint={scroll.can ? '← → moves or about · ↑↓ scroll · B back' : '← → moves or about · B back'}
      footer={
        scroll.more && (
          <span className="pointer-events-none absolute right-[0.4em] bottom-[0.3em] rounded-[0.3em] border-[0.1em] border-line bg-panel px-[0.5em] font-display text-[0.75em] text-ink-dim shadow">
            More below ↓
          </span>
        )
      }
    >
      <div
        ref={sizeRef}
        style={{ fontSize: px }}
        className={roomy ? 'grid grid-cols-1 gap-[0.9em]' : 'grid h-full min-h-0 grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-[0.9em]'}
      >
        {/* the collectible */}
        <Frame type={member.type} rarity={rarity} roomy={roomy}>
          <div className="flex items-baseline justify-between gap-[0.4em] px-[0.2em]">
            <span ref={nameRef} className="min-w-0 truncate font-display text-[1.25em] leading-tight" title={member.name}>
              {member.name}
            </span>
            <span className="shrink-0 font-display text-[1em]">
              {tag && <span className="mr-[0.5em] text-[0.7em] text-ink-dim">{tag}</span>}
              {!mine && (
                <>
                  <span className="eyebrow mr-[0.2em]">Lv</span>
                  {level}
                </>
              )}
            </span>
          </div>
          <div
            className={`relative mt-[0.25em] shrink-0 overflow-hidden rounded-[0.3em] border-[0.12em] border-ink/40 ${roomy ? 'mx-auto w-full max-w-[18em]' : ''}`}
            style={{ aspectRatio: '2.1 / 1' }}
          >
            {card && <img src={habitatScene(card.scene)} alt="" className="absolute inset-0 h-full w-full" style={{ imageRendering: 'pixelated' }} />}
            <span className="absolute inset-x-0 bottom-[2%] flex h-[90%] justify-center">
              <PetIcon id={member.id} size="100%" />
            </span>
            {card && (
              <span className="absolute top-[0.3em] left-[0.3em] rounded-[0.2em] bg-panel/85 px-[0.35em] text-[0.6em] text-ink-dim">{HABITAT_NAME[card.scene]}</span>
            )}
            {member.tired && <span className="absolute top-[0.3em] right-[0.3em] rounded-[0.2em] bg-panel/90 px-[0.35em] font-display text-[0.65em]">Tired</span>}
          </div>
          <div className="mt-[0.3em] flex flex-wrap items-center justify-between gap-[0.3em] px-[0.1em] text-[0.72em]">
            <span className={`flex items-center gap-[0.3em] rounded-[0.25em] border-[0.12em] ${TYPE_BORDER[member.type]} ${TYPE_WASH[member.type]} px-[0.35em] font-display`}>
              <PixelIcon name={member.type} size="1.05em" className={TYPE_TEXT[member.type]} />
              {TYPE[member.type]}
            </span>
            <span className="flex min-w-0 items-center gap-[0.3em] text-ink-dim">
              {member.name !== member.kindName && <span className="truncate">{member.kindName} ·</span>}
              <span>{card?.rarityName ?? 'Special'}</span>
              <span className="flex gap-[0.15em]" aria-hidden="true">
                {Array.from({ length: 5 }, (_, i) => (
                  <span key={i} className={`h-[0.45em] w-[0.45em] rotate-45 ${i < (rarity ? RARITY_PIPS[rarity] : 5) ? (rarity === 'l' ? 'bg-gold' : 'bg-ink-dim') : 'bg-line'}`} />
                ))}
              </span>
            </span>
          </div>
          {card?.blurb && <p ref={blurbRef} className="mt-[0.3em] line-clamp-2 shrink-0 rounded-[0.25em] bg-panel px-[0.45em] py-[0.2em] text-[0.72em] leading-snug italic">{card.blurb}</p>}
          {stats && (
            <div className="mt-auto shrink-0 space-y-[0.1em] pt-[0.25em]">
              {mine && <span className="eyebrow block text-[0.6em]">At level {level}</span>}
              {STAT_ROWS.map((r) => (
                <div key={r.key} className="grid grid-cols-[1.2em_minmax(0,1fr)_2.2em] items-center gap-x-[0.35em] text-[0.8em]">
                  <PixelIcon name={r.icon} size="1.1em" className="text-ink-dim" />
                  <span className="min-w-0">
                    <span className="block truncate leading-tight">
                      <span className="font-display">{r.label}</span>
                      <span className="ml-[0.35em] text-[0.85em] text-ink-dim">{r.what}</span>
                    </span>
                    <span className="mt-[0.1em] block h-[0.35em] overflow-hidden rounded-full bg-panel" aria-hidden="true">
                      <span className={`block h-full ${TYPE_FILL[member.type]}`} style={{ width: `${Math.min(100, (stats[r.key] / BAR_TOP) * 100)}%` }} />
                    </span>
                  </span>
                  <span className="text-right font-display text-[1.1em]">{stats[r.key]}</span>
                </div>
              ))}
            </div>
          )}
        </Frame>

        {/* its moves, or the rest about it */}
        <div className={`flex min-w-0 flex-col ${roomy ? '' : 'min-h-0'}`}>
          <div ref={tabsRef} className="flex scroll-mt-[0.5em] gap-[0.2em] border-b-[0.12em] border-line">
            {tab('moves', `Moves · ${moves.length}`)}
            {tab('about', 'About')}
          </div>
          {side === 'moves' ? (
            <div className={`flex flex-col pt-[0.4em] ${roomy ? '' : 'min-h-0 flex-1'}`}>
              {/* rows grow to fit their move's whole ride (75 characters for the longest), and the moves scroll if that's more
                  than the card has room for: nothing is ever cut off */}
              <div
                ref={movesRef}
                className={`grid gap-[0.4em] ${roomy ? 'grid-cols-2' : 'min-h-0 flex-1 auto-rows-[minmax(min-content,1fr)] grid-cols-3 overflow-y-auto'}`}
              >
                {moves.map((m) => (
                  <MoveCard key={m.id} m={m} have={charges(bank, m.id)} ftp={ftp} learns={learns.get(m.id)} />
                ))}
              </div>
              <p className="mt-[0.35em] text-[0.62em] text-ink-faint">
                {mine
                  ? `It holds five at a time. Ride a move’s effort to charge it. Grit is its cost in a fight.`
                  : `Each use spends a charge. Ride a move’s effort to fill it, up to ${MAX_CHARGES}. Grit is its cost in a fight.`}
                {ftp ? '' : ' Set your FTP in Settings to see the efforts in watts.'}
              </p>
            </div>
          ) : (
            <div ref={aboutRef} className={`space-y-[0.4em] pt-[0.4em] text-[0.74em] ${roomy ? '' : 'min-h-0 flex-1 overflow-y-auto'}`}>
              {(cut.name || cut.blurb) && (
                <div>
                  {cut.name && <span className="block font-display text-[1.2em] leading-tight [overflow-wrap:anywhere]">{member.name}</span>}
                  {cut.name && member.name !== member.kindName && <span className="block text-ink-dim">{member.kindName}</span>}
                  {cut.blurb && card?.blurb && <p className="italic">{card.blurb}</p>}
                </div>
              )}
              {!mine && <div>
                <span className="eyebrow">Level {level}</span>
                <span className="mt-[0.15em] block h-[0.55em] overflow-hidden rounded-full bg-panel-2" aria-hidden="true">
                  <span className="block h-full bg-accent" style={{ width: `${Math.round(share * 100)}%` }} />
                </span>
                <span className="mt-[0.1em] block text-ink-dim">
                  {xp.toLocaleString('en-US')} XP{level < MAX_LEVEL ? ` · ${(to - xp).toLocaleString('en-US')} more to level ${level + 1}` : ' · as high as it goes'}. Riding
                  earns it.
                </span>
              </div>}
              <div className="grid grid-cols-4 gap-[0.4em]">
                {card && (
                  <>
                    <Fact label="Height" value={heightWords(card.heightM)} />
                    <Fact label="Weight" value={weightWords(card.weightKg)} />
                  </>
                )}
                {!mine && (
                  <>
                    <Fact label="Wearing" value={pet && LOOK_WORDS[pet.look] ? LOOK_WORDS[pet.look]! : 'Nothing'} />
                    <Fact label="Ready" value={member.tired ? 'Tired' : 'Fresh'} />
                  </>
                )}
              </div>
              {member.tired && <p>Tired from a lost fight: it sits out until a ride of {TIRED_RIDE_MIN} minutes or more, or a recovery shake.</p>}
              <div>
                <span className="eyebrow">How you meet one</span>
                <p className="text-ink-dim">{card?.found}</p>
              </div>
              <div>
                <span className="eyebrow">{mine ? 'Yours' : 'This one'}</span>
                <p className="text-ink-dim">{mine ? mineWords(mine) : caughtWords(pet, member)}</p>
              </div>
              <div>
                <span className="eyebrow">Grows into</span>
                {line.length ? (
                  <span className="mt-[0.15em] flex flex-wrap items-center gap-[0.5em]">
                    {line.map((s) => {
                      const known = seen.has(s.into)
                      return (
                        <span key={s.into} className="flex items-center gap-[0.25em]">
                          <span aria-hidden="true">›</span>
                          <PetIcon id={s.into} size="2em" hidden={!known} />
                          <span className={!mine && level >= s.level ? 'text-accent' : ''}>
                            {known ? kindWords(s.into) : '???'} at level {s.level}
                          </span>
                        </span>
                      )
                    })}
                  </span>
                ) : (
                  <p className="text-ink-dim">It stays as it is. This is as far as it goes.</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </Panel>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[0.3em] border-[0.12em] border-line bg-panel-2 px-[0.45em] py-[0.2em]">
      <span className="eyebrow block">{label}</span>
      <span className="font-display text-[1.1em]">{value}</span>
    </div>
  )
}
