import { useRef, useState, type RefObject } from 'react'
import { Check, Pencil, Plus, Search } from 'lucide-react'
import { MAX_CUSTOM_COACHES, customCoachMeta, type CustomCoach } from '@core/coach'
import type { PersonaMeta, PersonaPack } from '@core/persona'
import { availablePacks, PARODIES } from '../../coach/available'
import { useCustomCoaches, useLinesStatus } from '../../coach/custom'
import { PersonaAvatar } from '../../coach/PersonaAvatar'
import { Button } from '../../ui/Button'
import { cn } from '../../ui/cn'
import { Dialog } from '../../ui/Dialog'
import { Input } from '../../ui/form'
import { useSettings } from '../../stores/settings'

// Every coach on offer, in a dialog Settings → Coach opens with "Change
// coach", so the section itself stays one card long however many coaches
// there are: the characters, the famous faces (left out of the iPhone build)
// and the rider's own, with a search over names and styles. Picking one
// chooses it and closes. Only the list scrolls: the title, the close button
// and the search stay put (the iPhone has no Escape).

/** Whether a coach answers to what's typed in the search box: their name or their style. */
function coachMatches(meta: Pick<PersonaMeta, 'name' | 'tagline'>, query: string): boolean {
  const q = query.trim().toLowerCase()
  return q === '' || `${meta.name} ${meta.tagline}`.toLowerCase().includes(q)
}

export function CoachPicker({
  open,
  onOpenChange,
  selected,
  onPick,
  onEdit,
  onAdd,
  returnFocus,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The coach chosen now. */
  selected: string
  onPick: (personaId: string) => void
  onEdit: (coach: CustomCoach) => void
  onAdd: () => void
  /** The button that opened it, which focus goes back to as it closes. */
  returnFocus?: RefObject<HTMLElement | null>
}) {
  const search = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  // it opens on everyone, however it was closed last time (a pick, Escape, the add tile)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setQuery('')
  }
  const customs = useCustomCoaches()
  const shown = (packs: readonly PersonaPack[]) => packs.filter((p) => coachMatches(p.meta, query))
  const secrets = useSettings((s) => s.wardrobe.secrets)
  const packs = availablePacks(secrets)
  const characters = shown(packs.filter((p) => !PARODIES.has(p.meta.id)))
  const famous = shown(packs.filter((p) => PARODIES.has(p.meta.id)))
  const mine = customs.filter((c) => coachMatches(customCoachMeta(c), query))
  const canAdd = customs.length < MAX_CUSTOM_COACHES && query.trim() === ''
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Choose your coach"
      description="Who rides with you and talks you through it."
      // it keeps its height as the list narrows, and only the list scrolls
      className="flex h-[min(720px,calc(100dvh-32px))] w-[min(760px,calc(100vw-32px))] flex-col overflow-hidden"
      onOpenAutoFocus={(e) => {
        e.preventDefault()
        const current = list.current?.querySelector<HTMLElement>('[aria-pressed="true"]')
        // the coach chosen now in view; with a keyboard, straight into the search, and on a phone (no keyboard popping
        // up) on the chosen coach
        current?.scrollIntoView?.({ block: 'center' })
        if (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches) current?.focus()
        else search.current?.focus()
      }}
      onCloseAutoFocus={(e) => {
        if (!returnFocus?.current) return
        e.preventDefault()
        returnFocus.current.focus()
      }}
    >
      <div className="relative shrink-0">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
        <Input ref={search} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or style" aria-label="Search coaches" className="pl-9" data-testid="coach-search" />
      </div>
      <div ref={list} className="-mx-1 mt-4 min-h-0 flex-1 space-y-5 overflow-y-auto px-1 pb-1" data-testid="coach-picker">
        <Group label="Characters" packs={characters} selected={selected} onPick={onPick} />
        <Group label="Famous faces" packs={famous} selected={selected} onPick={onPick} />
        {(mine.length > 0 || canAdd) && (
          <section aria-label="Your coaches">
            <h3 className="eyebrow mb-2">Your coaches</h3>
            <div className={GRID}>
              {mine.map((cc) => (
                <CustomTile key={cc.id} coach={cc} selected={cc.id === selected} onPick={() => onPick(cc.id)} onEdit={() => onEdit(cc)} />
              ))}
              {canAdd && (
                <button
                  type="button"
                  onClick={onAdd}
                  data-testid="persona-add-custom"
                  className="no-drag flex min-w-0 items-start gap-2.5 rounded-xl border border-dashed border-line-strong px-2.5 py-2 text-left text-ink-dim transition-colors hover:border-accent hover:text-ink"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-panel-2">
                    <Plus className="size-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink">Custom coach</span>
                    <span className="mt-0.5 block text-xs leading-snug">Your own: a name, a photo and a personality.</span>
                  </span>
                </button>
              )}
            </div>
          </section>
        )}
        {characters.length + famous.length + mine.length === 0 && (
          <p className="py-6 text-center text-sm text-ink-dim" data-testid="coach-search-none">
            No coach goes by that. Try a name, or a word from their style.
          </p>
        )}
      </div>
    </Dialog>
  )
}

/** Columns follow the dialog's width. */
const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-2'

function Group({ label, packs, selected, onPick }: { label: string; packs: readonly PersonaPack[]; selected: string; onPick: (id: string) => void }) {
  if (packs.length === 0) return null
  return (
    <section aria-label={label}>
      <h3 className="eyebrow mb-2">{label}</h3>
      <div className={GRID}>
        {packs.map((p) => (
          <PersonaTile key={p.meta.id} meta={p.meta} selected={p.meta.id === selected} onPick={() => onPick(p.meta.id)} />
        ))}
      </div>
    </section>
  )
}

function PersonaTile({ meta, selected, onPick, sub }: { meta: PersonaMeta; selected: boolean; onPick: () => void; sub?: string }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onPick}
      data-testid={`persona-${meta.id}`}
      className={cn(
        'no-drag flex size-full min-w-0 items-start gap-2.5 rounded-xl border px-2.5 py-2 text-left transition-colors',
        selected ? 'border-accent bg-accent/10' : 'border-line bg-panel-2 hover:border-line-strong',
      )}
    >
      <PersonaAvatar persona={meta} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 pr-6 text-sm font-semibold">
          <span className="truncate">{meta.name}</span>
          {selected && <Check className="size-3.5 shrink-0 text-accent" aria-label="Selected" />}
        </div>
        <div className="mt-0.5 line-clamp-2 text-xs leading-snug text-ink-dim">{sub ?? meta.tagline}</div>
      </div>
    </button>
  )
}

/** A custom coach's tile: picks it, with a pencil to edit it. */
function CustomTile({ coach, selected, onPick, onEdit }: { coach: CustomCoach; selected: boolean; onPick: () => void; onEdit: () => void }) {
  const status = useLinesStatus(coach.id)
  const meta = customCoachMeta(coach)
  return (
    <div className="relative min-w-0">
      <PersonaTile meta={meta} selected={selected} onPick={onPick} sub={status === 'writing' ? 'Writing their lines…' : undefined} />
      <Button size="iconSm" variant="ghost" className="absolute right-1 top-1 pointer-coarse:size-11" aria-label={`Edit ${coach.name}`} onClick={onEdit} data-testid={`persona-edit-${coach.id}`}>
        <Pencil className="size-3.5" />
      </Button>
    </div>
  )
}
