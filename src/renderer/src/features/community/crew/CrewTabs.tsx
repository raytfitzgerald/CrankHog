// The crew page's tabs, across the whole page: each with its icon and, when
// the tabs have the room, a line on what's there (the race, the bets on it,
// the board, the smack board).
import { Flag, HandCoins, House, MessagesSquare, Trophy, type LucideIcon } from 'lucide-react'
import { cn } from '../../../ui/cn'
import { crewPanelId, type CrewTab } from './format'

export type { CrewTab }

export interface CrewTabOption {
  value: CrewTab
  label: string
  hint: string
}

const ICON: Record<CrewTab, LucideIcon> = { home: House, book: HandCoins, board: Trophy, smack: MessagesSquare }
const COLS = ['', 'grid-cols-1', 'grid-cols-2', 'grid-cols-3', 'grid-cols-4'] as const


export function CrewTabs({ value, onChange, options, racing }: { value: CrewTab; onChange: (t: CrewTab) => void; options: readonly CrewTabOption[]; racing: boolean }) {
  // arrow keys, Home and End move between the tabs, as a tab list's do
  const keys = (e: React.KeyboardEvent<HTMLButtonElement>, i: number) => {
    const to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? options.length - 1 : null
    if (to === null) return
    e.preventDefault()
    const next = options[(to + options.length) % options.length]!
    onChange(next.value)
    document.getElementById(`crew-tab-${next.value}`)?.focus()
  }
  return (
    // a container, so each tab's line shows only when the tabs have the room, whatever the window
    <div className="@container">
      <div role="tablist" aria-label="Crew" className={cn('grid gap-1 rounded-2xl border border-line bg-panel p-1.5', COLS[options.length])} data-testid="crew-tabs">
        {options.map((o, i) => {
          const on = o.value === value
          const Icon = o.value === 'home' && racing ? Flag : ICON[o.value]
          return (
            <button
              key={o.value}
              type="button"
              role="tab"
              id={`crew-tab-${o.value}`}
              aria-selected={on}
              aria-controls={crewPanelId(o.value)}
              tabIndex={on ? 0 : -1}
              onKeyDown={(e) => keys(e, i)}
              onClick={() => onChange(o.value)}
              // narrow (a phone): the icon over the label; wider: side by side, and the line under the label once there's room
              className={cn(
                'no-drag flex min-w-0 flex-col items-center gap-1 rounded-xl px-0.5 py-2 text-center transition-colors @lg:flex-row @lg:gap-2.5 @lg:px-2.5 @lg:text-left @2xl:gap-3 @2xl:px-3 @2xl:py-2.5',
                on ? 'bg-panel-3 ring-1 ring-line-strong' : 'hover:bg-panel-2',
              )}
              data-testid={`crew-tab-${o.value}`}
            >
              <span className={cn('grid size-8 shrink-0 place-items-center rounded-lg @2xl:size-9', on ? 'bg-accent text-on-accent' : 'bg-panel-2 text-ink-dim')}>
                <Icon className="size-[18px]" aria-hidden />
              </span>
              <span className="min-w-0 max-w-full">
                <span className={cn('block truncate font-display text-xs font-semibold leading-tight @sm:text-sm @lg:text-base', on ? 'text-ink' : 'text-ink-dim')}>{o.label}</span>
                <span className="hidden truncate text-xs text-ink-faint @3xl:block">{o.hint}</span>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
