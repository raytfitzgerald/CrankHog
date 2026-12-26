// The Hoggeymon index (Ray, 26 December 2026): every kind there is, by where it's found, each a gray shape until the
// rider has met it (found, fought or caught); then it has its picture and name, and opens its card. Down the left are
// the places, with how many of each are met; there are hundreds, so their pictures are drawn only as they come into view.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { INDEX, INDEX_GROUPS, whereToLook, type IndexEntry, type IndexGroup } from '@core/battles/dex/index-list'
import { dexCard } from '@core/battles/dex-card'
import { seenKinds } from '@core/battles/evolution'
import { petKind, plainName } from '@core/battles/pets'
import type { BattleType } from '@core/battles/types'
import { usePen, PEN_LOADING } from '../../../battles/pen'
import { track } from '../../../usage/track'
import { hasPad, useGameKeys, type GameKey } from './game-keys'
import { Panel } from './game-ui'
import { HABITAT_NAME } from './habitat-scene'
import { KindCard } from './PetCard'
import { madePicture, pictureOf } from './pet-picture'

const TYPE: Record<BattleType, string> = { sprint: 'Sprint', climb: 'Climb', diesel: 'Diesel', spin: 'Spin' }
const TYPE_CLASS: Record<BattleType, string> = { sprint: 'bg-bad', climb: 'bg-good', diesel: 'bg-warn', spin: 'bg-accent' }

type View = 'all' | 'met' | 'mine' | IndexGroup
const VIEWS: readonly View[] = ['all', 'met', 'mine', ...INDEX_GROUPS]
const VIEW_NAME: Readonly<Record<View, string>> = { all: 'All', met: 'Met', mine: 'In your Pen', ...HABITAT_NAME, feat: 'From a feat', hours: 'Hours ridden' }

/* ---------- pictures, drawn a few at a time as they come into view ---------- */

const waiting = new Map<object, () => void>()
let drawing = false
function drawSome(): void {
  const until = performance.now() + 8
  for (const [who, draw] of waiting) {
    waiting.delete(who)
    draw()
    if (performance.now() > until) break
  }
  drawing = waiting.size > 0
  if (drawing) requestAnimationFrame(drawSome)
}
function drawSoon(draw: () => void): () => void {
  const who = {}
  waiting.set(who, draw)
  if (!drawing) {
    drawing = true
    requestAnimationFrame(drawSome)
  }
  return () => void waiting.delete(who)
}

function LazyPicture({ id, met }: { id: string; met: boolean }) {
  const box = useRef<HTMLSpanElement>(null)
  const [url, setUrl] = useState<string | null>(() => madePicture(id))
  useEffect(() => {
    const el = box.current
    if (url || !el || typeof IntersectionObserver !== 'function') return
    let drop: (() => void) | undefined
    const io = new IntersectionObserver(
      (es) => {
        drop?.()
        // the last word on it: a tile that moved into view as the search was typed says out, then in, in one go
        drop = es.at(-1)?.isIntersecting ? drawSoon(() => setUrl(pictureOf(id))) : undefined
      },
      { rootMargin: '200px' },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      drop?.()
    }
  }, [id, url])
  return (
    <span ref={box} className="flex aspect-square w-[78%] items-end justify-center" aria-hidden="true">
      {url && (
        <img
          src={url}
          alt=""
          draggable={false}
          className="h-full w-full object-contain"
          // one flat gray whatever its colors, so it reads as a shape on the light and the dark theme
          style={{ imageRendering: 'pixelated', ...(met ? {} : { filter: 'brightness(0) invert(0.5)', opacity: 0.6 }) }}
        />
      )}
    </span>
  )
}

/* ---------- moving about ---------- */

/** The tile an arrow goes to from `at`: the next one along, or the nearest in the row above or below. */
function stepFrom(tiles: readonly HTMLElement[], at: number, k: GameKey): number | null {
  const here = tiles[at]
  if (!here) return null
  if (k === 'left' || k === 'right') {
    const n = at + (k === 'left' ? -1 : 1)
    return tiles[n]?.offsetTop === here.offsetTop ? n : null
  }
  const way = k === 'up' ? -1 : 1
  let row: number | null = null
  let best: number | null = null
  for (let n = at + way; n >= 0 && n < tiles.length; n += way) {
    const t = tiles[n]!
    if (t.offsetTop === here.offsetTop) continue
    row ??= t.offsetTop
    if (t.offsetTop !== row) break
    if (best === null || Math.abs(t.offsetLeft - here.offsetLeft) < Math.abs(tiles[best]!.offsetLeft - here.offsetLeft)) best = n
  }
  return best
}

/** Scrolls only `box` so `el` shows whole. */
function show(box: HTMLElement | null, el: HTMLElement | null | undefined): void {
  if (!box || !el) return
  const b = box.getBoundingClientRect()
  const r = el.getBoundingClientRect()
  if (r.top < b.top) box.scrollTop -= b.top - r.top
  else if (r.bottom > b.bottom) box.scrollTop += r.bottom - b.bottom
}

const tilesIn = (box: RefObject<HTMLElement | null>): HTMLElement[] => [...(box.current?.querySelectorAll<HTMLElement>('[data-tile]') ?? [])]

export function IndexScreen({ onClose }: { onClose: () => void }) {
  const pen = usePen()
  const seen = useMemo(() => seenKinds(pen), [pen])
  const own = useMemo(() => new Set(pen.pets.map((p) => p.kind)), [pen])
  const metAll = useMemo(() => INDEX.filter((e) => seen.has(e.id)).length, [seen])
  const [view, setView] = useState<View>('all')
  const [query, setQuery] = useState('')
  const [pane, setPane] = useState<'views' | 'grid'>('views')
  const [at, setAt] = useState(0)
  const [card, setCard] = useState<string | null>(null)
  const search = useRef<HTMLInputElement>(null)
  const grid = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [pad] = useState(hasPad)

  const counted = useRef(false)
  useEffect(() => {
    if (pen === PEN_LOADING || counted.current) return
    counted.current = true
    track('battles.index', { met: metAll })
  }, [pen, metAll])

  const find = query.trim().toLowerCase()
  const inView = (v: View, e: IndexEntry): boolean => (v === 'all' ? true : v === 'met' ? seen.has(e.id) : v === 'mine' ? own.has(e.id) : e.group === v)
  // a search is over everyone met, wherever they live: one not met has no name to find
  const shown = find ? INDEX.filter((e) => seen.has(e.id) && e.name.toLowerCase().includes(find)) : INDEX.filter((e) => inView(view, e))
  const sections = find ? [{ group: null, rows: shown }] : view !== 'all' ? [{ group: null, rows: shown }] : INDEX_GROUPS.map((g) => ({ group: g, rows: shown.filter((e) => e.group === g) }))
  const i = Math.min(at, Math.max(0, shown.length - 1))
  const current = shown[i]
  const known = current && seen.has(current.id)

  const top = () => {
    setAt(0)
    if (grid.current) grid.current.scrollTop = 0
  }
  const pick = (v: View) => {
    setView(v)
    setQuery('')
    top()
  }
  const open = (e: IndexEntry | undefined) => {
    if (e && seen.has(e.id)) setCard(e.id)
  }
  useLayoutEffect(() => {
    if (pane === 'grid') show(grid.current, tilesIn(grid)[i])
  }, [i, pane])
  useLayoutEffect(() => show(list.current, list.current?.querySelector<HTMLElement>('[aria-pressed="true"]')), [view])

  useGameKeys(true, (k) => {
    if (document.activeElement === search.current && k === 'b') {
      search.current?.blur()
      return
    }
    if (k === 'b') return pane === 'grid' ? setPane('views') : onClose()
    if (k === 'pageup' || k === 'pagedown') {
      grid.current?.scrollBy({ top: (k === 'pageup' ? -0.85 : 0.85) * grid.current.clientHeight })
      return
    }
    if (pane === 'views') {
      if (k === 'up' || k === 'down') {
        const n = VIEWS.indexOf(view) + (k === 'up' ? -1 : 1)
        if (n < 0) search.current?.focus()
        else if (VIEWS[n]) pick(VIEWS[n])
      } else if ((k === 'right' || k === 'a') && shown.length) setPane('grid')
      return
    }
    if (k === 'a') return open(current)
    if (k !== 'left' && k !== 'right' && k !== 'up' && k !== 'down') return
    const next = stepFrom(tilesIn(grid), i, k)
    if (next !== null) setAt(next)
    else if (k === 'left') setPane('views')
    else if (k === 'up') search.current?.focus()
  })

  let n = 0
  return (
    <>
      {/* under an open card nothing here takes a tap or Tab */}
      <div inert={card !== null}>
        <Panel title="Hoggeymon index" right={`${metAll} of ${INDEX.length} met`} onBack={onClose} hint={pad ? 'Tap one to see its card' : pane === 'grid' ? 'A card · B back' : '↑↓ places · → look through · B back'}>
          <div className="flex h-full min-h-0 gap-[0.6em]">
            <div ref={list} role="group" aria-label="Places" className="w-[27%] shrink-0 overflow-y-auto">
              {VIEWS.map((v) => {
                const rows = v === 'all' || v === 'met' || v === 'mine' ? null : INDEX.filter((e) => e.group === v)
                const count = rows ? `${rows.filter((e) => seen.has(e.id)).length}/${rows.length}` : v === 'mine' ? `${INDEX.filter((e) => own.has(e.id)).length}` : v === 'met' ? `${metAll}` : ''
                const on = !find && view === v
                return (
                  <button
                    key={v}
                    type="button"
                    data-own-keys
                    aria-pressed={on}
                    onClick={() => {
                      pick(v)
                      setPane('views')
                    }}
                    className={`flex w-full items-baseline gap-[0.4em] rounded-[0.3em] px-[0.4em] py-[0.18em] text-left font-display text-[max(0.8em,11px)] ${on ? (pane === 'views' ? 'bg-accent text-on-accent' : 'bg-accent/20') : 'hover:bg-panel-2'} ${v === 'grass' ? 'mt-[0.4em]' : ''}`}
                  >
                    <span className="min-w-0 flex-1 leading-tight">{VIEW_NAME[v]}</span>
                    <span className={`shrink-0 text-[0.85em] ${on && pane === 'views' ? '' : 'text-ink-dim'}`}>{count}</span>
                  </button>
                )
              })}
            </div>
            <div className="flex min-w-0 flex-1 flex-col">
              <input
                ref={search}
                type="search"
                value={query}
                placeholder="Search the ones you’ve met"
                aria-label="Search the Hoggeymon you’ve met"
                onChange={(e) => {
                  setQuery(e.target.value)
                  top()
                }}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' && e.key !== 'ArrowDown') return
                  e.preventDefault()
                  e.currentTarget.blur()
                  if (shown.length) setPane('grid')
                }}
                // 16 px on a touch screen, or an iPhone zooms the page in on it
                className={`w-full rounded-[0.3em] border-[0.12em] border-line-strong bg-panel-2 px-[0.5em] py-[0.15em] text-ink outline-none focus:border-accent ${pad ? 'text-[16px]' : 'text-[0.8em]'}`}
              />
              <div ref={grid} className="relative mt-[0.35em] min-h-0 flex-1 overflow-y-auto">
                {shown.length === 0 && (
                  <p className="p-[0.5em] text-[0.85em] text-ink-dim">
                    {find ? 'Nobody you’ve met has that name.' : view === 'mine' ? 'Nobody in your Pen yet. Fen in Pen Town has a starter for you.' : 'Nobody met yet. Try the long grass.'}
                  </p>
                )}
                {sections.map((s) => (
                  <section key={s.group ?? 'one'} aria-label={s.group ? VIEW_NAME[s.group] : undefined}>
                    {s.group && <span className="eyebrow block px-[0.2em] pt-[0.4em] pb-[0.15em]">{VIEW_NAME[s.group]}</span>}
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(max(4.6em,62px),1fr))] gap-[0.3em]">
                      {s.rows.map((e) => {
                        const me = n++
                        const met = seen.has(e.id)
                        const type = petKind(e.id)!.type
                        const on = pane === 'grid' && me === i
                        return (
                          <button
                            key={e.id}
                            type="button"
                            data-tile
                            data-own-keys
                            aria-label={met ? `${plainName(e.name)}, ${TYPE[type]}${own.has(e.id) ? ', in your Pen' : ''}` : 'Not met yet'}
                            aria-current={on || undefined}
                            onClick={() => {
                              setPane('grid')
                              setAt(me)
                              open(e)
                            }}
                            className={`relative flex min-w-0 flex-col items-center rounded-[0.35em] border-[0.14em] px-[0.15em] pt-[0.15em] pb-[0.2em] ${on ? 'border-accent bg-accent/15' : met ? 'border-line bg-panel-2 hover:border-line-strong' : 'border-line/50'}`}
                          >
                            <LazyPicture id={e.id} met={met} />
                            {met ? (
                              <span className="line-clamp-2 w-full text-center font-display text-[max(0.6em,10px)] leading-tight [overflow-wrap:anywhere]">{plainName(e.name)}</span>
                            ) : (
                              <span className="font-display text-[max(0.6em,10px)] leading-tight text-ink-faint">???</span>
                            )}
                            {met && <span aria-hidden="true" className={`absolute top-[0.3em] left-[0.3em] h-[0.45em] w-[0.45em] rounded-full ${TYPE_CLASS[type]}`} />}
                            {own.has(e.id) && (
                              <span aria-hidden="true" className="absolute top-[0.05em] right-[0.25em] font-display text-[0.75em] text-good">
                                ✓
                              </span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </section>
                ))}
              </div>
              <p className="mt-[0.25em] line-clamp-2 min-h-[1.35em] shrink-0 text-[max(0.72em,11px)] leading-[1.35] text-ink-dim" aria-live="polite">
                {pane === 'grid' && current
                  ? known
                    ? `${plainName(current.name)} · ${TYPE[petKind(current.id)!.type]} · ${dexCard(current.id)?.rarityName ?? 'Special'}${own.has(current.id) ? ' · in your Pen' : ''}`
                    : `Not met yet. ${whereToLook(current)}`
                  : 'Meet a gray one and its card opens. ✓ is in your Pen.'}
              </p>
            </div>
          </div>
        </Panel>
      </div>
      {card && <KindCard key={card} id={card} mine={pen.pets.filter((p) => p.kind === card)} seen={seen} onBack={() => setCard(null)} />}
    </>
  )
}
