import type { RefObject } from 'react'
import type { Dir } from '@core/campaign'

/** What the pad does to the game's input: an arrow held walks, A is Z, B is X. */
export interface Pad {
  press(d: Dir): void
  release(d: Dir): void
  act(): void
  cancel(): void
}

// (Chapter 6 round 6) a little smaller on a short phone (667 px and the like), so the pad clears the app's bottom bar
// with the whole picture in view; still a fingertip wide (44 px)
const KEY = 'flex h-14 w-14 [@media(max-height:740px)]:h-11 [@media(max-height:740px)]:w-11 select-none items-center justify-center rounded-lg border border-line bg-panel-2 font-display text-lg text-ink active:bg-accent active:text-on-accent [touch-action:none]'

/**
 * (Chapter 6 round 1) the game on a phone: a pad of arrows on the left and A and B on the right, under the picture, so a
 * story with no keyboard can be walked, talked and fought through. A held arrow walks until the finger comes up or slides off.
 */
/** (Chapter 8 round 10) Beside the picture on a short phone held sideways: smaller keys, still a fingertip (36 px). */
const KEY_SIDE = 'flex h-9 w-9 select-none items-center justify-center rounded-lg border border-line bg-panel-2 font-display text-base text-ink active:bg-accent active:text-on-accent [touch-action:none]'

export function TouchPad({ pad, beside = false }: { pad: RefObject<Pad | null>; beside?: boolean }) {
  const key = beside ? KEY_SIDE : KEY
  const arrow = (d: Dir, label: string, glyph: string, cls: string) => (
    <button
      type="button"
      aria-label={label}
      className={`${key} ${cls}`}
      onPointerDown={(e) => { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* a pointer the browser no longer has */ } pad.current?.press(d) }}
      onPointerUp={() => pad.current?.release(d)}
      onPointerCancel={() => pad.current?.release(d)}
      onLostPointerCapture={() => pad.current?.release(d)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {glyph}
    </button>
  )
  const press = (label: string, glyph: string, go: () => void) => (
    <button type="button" aria-label={label} className={`${key} rounded-full`} onPointerDown={(e) => { e.preventDefault(); go() }} onContextMenu={(e) => e.preventDefault()}>
      {glyph}
    </button>
  )
  return (
    <div className={`flex w-full items-center justify-between ${beside ? 'gap-2' : 'max-w-[960px] px-2'}`} aria-label="Game controls">
      <div className={`grid grid-cols-3 grid-rows-3 ${beside ? 'gap-0.5' : 'gap-1'}`}>
        {arrow('up', 'Up', '\u25b2', 'col-start-2 row-start-1')}
        {arrow('left', 'Left', '\u25c0', 'col-start-1 row-start-2')}
        {arrow('right', 'Right', '\u25b6', 'col-start-3 row-start-2')}
        {arrow('down', 'Down', '\u25bc', 'col-start-2 row-start-3')}
      </div>
      <div className={`flex items-end ${beside ? 'gap-1.5' : 'gap-3'}`}>
        {press('B, back', 'B', () => pad.current?.cancel())}
        <div className={beside ? 'mb-5' : 'mb-8 [@media(max-height:740px)]:mb-6'}>{press('A, go on', 'A', () => pad.current?.act())}</div>
      </div>
    </div>
  )
}
