// The town's window furniture, drawn the way the classic monster games draw theirs: boxes with a heavy double edge, a
// talk box at the bottom that types its words out, and menus picked with the arrow keys and A, or a tap. Everything
// sits inside the town's own window (Ray, 24 December 2026: "it should all be contained in the window where the user
// walks around"), sized in ems from the window's height so it scales with it.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react'
import { keyHint, useGameKeys } from './game-keys'

/** A box with the games' heavy double edge. */
export function GBox({
  children,
  className = '',
  label,
  boxRef,
  style,
}: {
  children: ReactNode
  className?: string
  label?: string
  boxRef?: Ref<HTMLDivElement>
  style?: CSSProperties
}) {
  return (
    <div
      ref={boxRef}
      style={style}
      role={label ? 'dialog' : undefined}
      aria-label={label}
      className={`rounded-[0.5em] border-[0.28em] border-double border-ink bg-panel text-ink shadow-[0_0.2em_0_rgba(0,0,0,0.35)] ${className}`}
    >
      {children}
    </div>
  )
}

export interface MenuItem {
  readonly key: string
  readonly label: ReactNode
  /** A picture to the left of the label and its second line. */
  readonly icon?: ReactNode
  /** A second line, or what's on the right. */
  readonly hint?: ReactNode
  readonly right?: ReactNode
  readonly disabled?: boolean
  /** Stays in sight at the top while the list scrolls under it. */
  readonly pinned?: boolean
}

/**
 * A menu: ▶ beside the one chosen, the arrows to move, A to pick, B to go back. A tap or click picks too. With
 * `columns`, left and right move across.
 */
export function MenuList({
  items,
  onPick,
  onBack,
  onMove,
  active = true,
  columns = 1,
  start = 0,
  className = '',
  label,
}: {
  items: readonly MenuItem[]
  onPick: (i: number) => void
  onBack?: () => void
  onMove?: (i: number) => void
  active?: boolean
  columns?: number
  start?: number
  className?: string
  label?: string
}) {
  const [at, setAt] = useState(Math.min(start, Math.max(0, items.length - 1)))
  const list = useRef<HTMLDivElement>(null)
  const i = Math.min(at, Math.max(0, items.length - 1))
  const move = (n: number) => {
    const next = Math.max(0, Math.min(items.length - 1, n))
    setAt(next)
    onMove?.(next)
  }
  useGameKeys(active, (k) => {
    // a single column wraps round, so the first row is a press away from the last
    if (k === 'up') move(columns === 1 && i === 0 ? items.length - 1 : i - columns)
    else if (k === 'down') move(columns === 1 && i === items.length - 1 ? 0 : i + columns)
    else if (k === 'left' && columns > 1) move(i - 1)
    else if (k === 'right' && columns > 1) move(i + 1)
    else if (k === 'a') {
      if (items[i] && !items[i]!.disabled) onPick(i)
    } else if (k === 'b') onBack?.()
  })
  useEffect(() => {
    // scroll only the nearest box that scrolls by design (overflow auto), never the fight or the town round it:
    // scrollIntoView scrolls every ancestor it can, and pushed the whole fight up off the window
    const el = list.current?.querySelector<HTMLElement>(`[data-i="${i}"]`)
    let box: HTMLElement | null = list.current
    while (box && !(/(auto|scroll)/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight)) box = box.parentElement
    if (!box || !el) return
    const r = el.getBoundingClientRect(),
      b = box.getBoundingClientRect()
    if (r.top < b.top) box.scrollTop -= b.top - r.top
    else if (r.bottom > b.bottom) box.scrollTop += r.bottom - b.bottom
  }, [i])
  return (
    <div
      ref={list}
      role="menu"
      aria-label={label}
      className={`grid gap-[0.15em] ${className}`}
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {items.map((it, n) => (
        <button
          key={it.key}
          type="button"
          role="menuitem"
          data-i={n}
          aria-disabled={it.disabled || undefined}
          onMouseEnter={() => move(n)}
          onClick={() => {
            move(n)
            if (!it.disabled) onPick(n)
          }}
          className={`flex ${it.icon ? 'items-center' : 'items-start'} gap-[0.4em] rounded-[0.3em] px-[0.4em] py-[0.1em] text-left ${n === i ? 'bg-accent/15' : ''} ${it.disabled ? (it.pinned ? 'text-ink-dim' : 'opacity-45') : ''} ${it.pinned ? 'sticky -top-[0.4em] z-10 bg-panel pt-[0.5em] shadow-[0_0.15em_0_var(--color-line)]' : ''}`}
        >
          <span className={`w-[0.8em] shrink-0 font-display ${n === i ? 'text-accent' : 'text-transparent'}`} aria-hidden="true">
            ▶
          </span>
          {it.icon}
          <span className="min-w-0 flex-1">
            <span className="block font-display leading-tight">{it.label}</span>
            {it.hint && (
              // why a choice is gray is never cut short: it wraps (the players' test: "3 banked · N…")
              <span className={`block text-[0.72em] leading-snug text-ink-dim ${it.disabled ? 'break-words' : 'truncate'}`} title={typeof it.hint === 'string' ? it.hint : undefined}>
                {it.hint}
              </span>
            )}
          </span>
          {it.right && <span className="shrink-0 font-display text-[0.85em] text-ink-dim">{it.right}</span>}
        </button>
      ))}
    </div>
  )
}

export interface Choice {
  readonly label: string
  readonly run: () => void
  readonly disabled?: boolean
  /** Asked first, with what it costs: "Are you sure?" and these words, then the choice or Fight on. */
  readonly warn?: string
}

/**
 * The talk box: the speaker's name on its edge, the words typed out, ▼ when there's more. A finishes the line, then
 * goes on; on the last line the choices come up beside it, or A closes it.
 */
export function TalkBox({
  name,
  lines,
  choices,
  onDone,
  active = true,
}: {
  name?: string
  lines: readonly string[]
  choices?: readonly Choice[]
  onDone: () => void
  active?: boolean
}) {
  // (give it a `key` from its words, so new words start at the top)
  const [line, setLine] = useState(0)
  const [reduce] = useState(() => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [typing, setShown] = useState(0)
  const text = lines[line] ?? ''
  const shown = reduce ? text.length : typing
  const typed = shown >= text.length
  const last = line >= lines.length - 1
  useEffect(() => {
    if (typed) return
    const t = setTimeout(() => setShown((n) => n + 2), 22)
    return () => clearTimeout(t)
  }, [typing, typed])
  const asking = last && typed && !!choices?.length
  useGameKeys(active && !asking, (k) => {
    if (k !== 'a' && k !== 'b') return
    if (!typed) setShown(text.length)
    else if (!last) {
      setLine(line + 1)
      setShown(0)
    } else if (!choices?.length) onDone()
  })
  const next = () => {
    if (!typed) setShown(text.length)
    else if (!last) {
      setLine(line + 1)
      setShown(0)
    } else if (!choices?.length) onDone()
  }
  return (
    <>
      {asking && (
        <GBox className="absolute right-[2%] bottom-[29%] max-w-[46%] min-w-[30%] px-[0.5em] py-[0.4em]" label="Choose">
          <MenuList
            items={choices!.map((c, n) => ({
              key: `${n}`,
              label: c.label,
              disabled: c.disabled,
            }))}
            onPick={(n) => choices![n]?.run()}
            onBack={() => {
              // the way out, never a way in: "Back to the fight" isn't one (the players' test)
              const out = choices!.find((c) => /^(no|not now|later|cancel|leave)\b|^(back|run)$/i.test(c.label))
              if (out) out.run()
              else onDone()
            }}
          />
        </GBox>
      )}
      <GBox className="absolute inset-x-[2%] bottom-[3%] min-h-[24%] px-[0.9em] pt-[0.55em] pb-[0.5em]" label={name || 'Message'}>
        <button type="button" className="block h-full w-full cursor-default text-left" onClick={next} aria-label="Next">
          {name && <span className="mb-[0.15em] block font-display text-[0.8em] tracking-wide text-accent uppercase">{name}</span>}
          <span className="block text-[1.02em] leading-snug" aria-live="polite">
            {text.slice(0, shown)}
            <span className="text-transparent">{text.slice(shown)}</span>
          </span>
          {typed && !asking && (
            <span className="absolute right-[0.7em] bottom-[0.35em] animate-pulse font-display text-accent motion-reduce:animate-none">▼</span>
          )}
        </button>
      </GBox>
    </>
  )
}

/** A whole-window panel: a title bar, what's in it, and a line of key hints along the bottom. */
export function Panel({
  title,
  right,
  children,
  hint = 'A choose · B back',
  onBack,
  bare = false,
  footer,
}: {
  title: string
  right?: ReactNode
  /** Leave the title bar off, for a screen that shows its own name (the title still names the box for screen readers). */
  bare?: boolean
  children: ReactNode
  hint?: string
  onBack: () => void
  /** Something drawn over the bottom of the scrolling part, such as a "more below" mark. */
  footer?: ReactNode
}) {
  return (
    <GBox className="absolute inset-[3%] flex flex-col overflow-hidden px-[0.8em] py-[0.5em]" label={title}>
      {!bare && (
        <div className="flex items-baseline justify-between gap-[1em] border-b-[0.12em] border-line pb-[0.25em]">
          <span className="font-display text-[1.15em] tracking-wide uppercase">{title}</span>
          {right && <span className="font-display text-[0.85em] text-ink-dim">{right}</span>}
        </div>
      )}
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto py-[0.4em]">{children}</div>
        {footer}
      </div>
      <div className="flex items-center justify-between border-t-[0.12em] border-line pt-[0.2em] font-display text-[0.72em] text-ink-dim">
        <span>{keyHint(hint)}</span>
        <button type="button" onClick={onBack} className="rounded px-[0.4em] hover:text-ink">
          Close
        </button>
      </div>
    </GBox>
  )
}

/** Typing a name, in a box of its own. Enter keeps it, Esc goes back. */
export function NameBox({ title, placeholder, onDone, onBack }: { title: string; placeholder: string; onDone: (name: string) => void; onBack: () => void }) {
  const [name, setName] = useState('')
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => input.current?.focus(), [])
  useGameKeys(true, (k) => {
    if (k === 'b') onBack()
  })
  return (
    <GBox className="absolute inset-x-[18%] top-[30%] px-[0.9em] py-[0.7em]" label={title}>
      <span className="block font-display text-[0.9em] uppercase">{title}</span>
      <form
        className="mt-[0.4em] flex gap-[0.4em]"
        onSubmit={(e) => {
          e.preventDefault()
          onDone(name)
        }}
      >
        <input
          ref={input}
          value={name}
          maxLength={24}
          placeholder={placeholder}
          aria-label={title}
          onChange={(e) => setName(e.target.value)}
          className="min-w-0 flex-1 rounded-[0.3em] border-[0.12em] border-line-strong bg-panel-2 px-[0.4em] py-[0.15em] font-display text-ink outline-none focus:border-accent"
        />
        <button type="submit" className="rounded-[0.3em] bg-accent px-[0.6em] font-display text-on-accent">
          OK
        </button>
      </form>
      <span className="mt-[0.3em] block text-[0.7em] text-ink-dim">Leave it empty to keep “{placeholder}”. Enter to keep it, Esc to go back.</span>
    </GBox>
  )
}
