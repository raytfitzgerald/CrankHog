import { useLayoutEffect, useRef, useState } from 'react'

/** A move line in a fight's phone note: '>' picked or '-', then ' ' playable now or '~' not (see `Fight.phoneNote`). */
export const MOVE_LINE = /^[>-][ ~]/

/**
 * (Chapter 6 round 4) A fight's moves in the copy under the picture on a phone: one column, as the canvas list and the
 * pad's Up and Down go through it, each name whole with its type and cost, a move that can't be played now greyed, and
 * the list scrolling by itself to keep the picked one in view, with arrows where there's more above or below. (Round 6)
 * A drag comes to rest on a whole row (scroll snapping), as the pad and keys leave it.
 */
export function MoveList({ lines }: { lines: readonly string[] }) {
  const box = useRef<HTMLUListElement>(null)
  const [more, setMore] = useState({ up: false, down: false })
  /** (round 5) the list's height cut to whole rows, so no sliver of a row shows under the last whole one. */
  const [rowsH, setRowsH] = useState<number | null>(null)
  const picked = lines.findIndex((l) => l.startsWith('>'))
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const row = el.children[picked] as HTMLElement | undefined
    if (row) {
      // by whole rows, so the top row is never a sliver
      const room = el.parentElement?.clientHeight ?? el.clientHeight
      const h = row.offsetHeight || 1, fit = Math.max(1, Math.floor(room / h))
      setRowsH((was) => (was === fit * h ? was : fit * h))
      const first = Math.round(el.scrollTop / h)
      if (picked >= first + fit) el.scrollTop = (picked - fit + 1) * h
      else if (picked < first) el.scrollTop = picked * h
    }
    const look = () => setMore({ up: el.scrollTop > 1, down: el.scrollTop + el.clientHeight < el.scrollHeight - 1 })
    look()
    el.addEventListener('scroll', look, { passive: true })
    return () => el.removeEventListener('scroll', look)
  }, [lines, picked])
  return (
    <div className="relative mt-1 min-h-0 flex-1">
      <ul ref={box} className="h-full snap-y snap-mandatory overflow-y-auto pr-5 text-xs leading-tight" style={rowsH ? { height: rowsH } : undefined}>
        {lines.map((l, i) => {
          const [name, ...rest] = l.slice(2).split(' \u00b7 ')
          const here = l.startsWith('>'), ok = l[1] !== '~'
          return (
            <li key={i} data-opt={i} data-picked={here ? '' : undefined} className={`flex snap-start py-px ${here ? 'font-semibold' : ''} ${ok ? (here ? 'text-ink' : 'text-ink-dim') : 'text-ink-dim opacity-50'}`}>
              <span aria-hidden className="w-3 shrink-0 self-center text-[0.75em] leading-none">{here ? '\u25b6' : ''}</span>
              <span className="min-w-0 flex-1">{name}</span>
              <span className="shrink-0 pl-2 text-right">{rest.join(' \u00b7 ')}</span>
            </li>
          )
        })}
      </ul>
      {more.up && <span aria-hidden className="pointer-events-none absolute right-0.5 top-0.5 text-[10px] leading-none text-ink-dim">{'\u25b2'}</span>}
      {more.down && <span aria-hidden className="pointer-events-none absolute right-0.5 text-[10px] leading-none text-ink-dim" style={rowsH ? { top: rowsH - 11 } : { bottom: 0 }}>{'\u25bc'}</span>}
    </div>
  )
}
