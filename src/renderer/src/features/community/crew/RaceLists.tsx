// The race briefing with its two lists: race week (what the athlete guide
// says to do and when, the rider's own sessions, and the crew's lines) and
// the packing list (worded by the race's water and weather, food sized to the
// rider's predicted split). Each opens from its tile in the briefing. Ticks
// are the rider's own, kept in their settings (synced, never shared).
// Whoever runs the crew adds lines for everyone; anyone else asks, and the
// owner adds them or says no (here, or in the Inbox).
import { useEffect, useMemo, useState } from 'react'
import { Backpack, CalendarCheck, Check, ChevronDown, Flag, Plus, Trash2, X } from 'lucide-react'
import { LINE_REFUSED, type CrewRace } from '@cloud/crew-race'
import { hasBlockedWords } from '@core/community/filter'
import { dayLabel, LIST_LINE_MAX, listCount, PACK_LABEL, packParts, packingList, raceWeekDays, raceWeekList, type CrewLine, type ListGroup, type ListLine, type ListName } from '@core/crew-race/lists'
import { displayTempC, tempUnit } from '@core/units'
import { community } from '../../../community/client'
import { openReport } from '../../../community/safety'
import { listScheduled } from '../../../plan/schedule-repo'
import { patchSettings, useSettings } from '../../../stores/settings'
import { Button } from '../../../ui/Button'
import { cn } from '../../../ui/cn'
import { Input, Select } from '../../../ui/form'
import { Briefing } from './RacePoster'

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e))
/** How many races' ticks a rider keeps: the newest few, so old races don't pile up in their settings. */
const KEEP_RACES = 4
const hm = (s: number) => `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}`

const TITLE: Record<ListName, string> = { week: 'Race week', pack: 'Packing list' }
const PLACEHOLDER: Record<ListName, string> = { week: 'Crew dinner, 7 pm at the lake', pack: 'Spare cleats' }

/** This rider's ticks for the race, and a way to tick or untick a line. */
function useTicks(raceId: string): [ReadonlySet<string>, (key: string, on: boolean) => void] {
  const all = useSettings((s) => s.community.raceTicks)
  const mine = useMemo(() => new Set(all[raceId] ?? []), [all, raceId])
  const tick = (key: string, on: boolean) => {
    const next = new Set(mine)
    if (on) next.add(key)
    else next.delete(key)
    const others = Object.entries(all).filter(([id]) => id !== raceId).slice(-(KEEP_RACES - 1))
    void patchSettings({ community: { raceTicks: { ...Object.fromEntries(others), [raceId]: [...next].slice(-300) } } })
  }
  return [mine, tick]
}

function Line({ line, ticked, onTick, me, owner, busy, act }: { line: ListLine; ticked: boolean; onTick: (on: boolean) => void; me: string | null; owner: boolean; busy: boolean; act: (fn: () => Promise<unknown>) => void }) {
  const c = line.crew
  return (
    <li className={cn('flex items-start gap-3 border-t border-line text-sm first:border-t-0', line.asked && 'opacity-80')} data-testid="race-list-line">
      {line.asked ? (
        <span className="mt-2.5 size-4 shrink-0 rounded border border-dashed border-line-strong" aria-hidden />
      ) : (
        <input id={`tick-${line.key}`} type="checkbox" className="mt-2.5 size-5 shrink-0 pointer-fine:size-4" checked={ticked} onChange={(e) => onTick(e.target.checked)} />
      )}
      <label htmlFor={line.asked ? undefined : `tick-${line.key}`} className="min-w-0 flex-1 cursor-pointer py-2">
        <span className={cn(ticked && 'text-ink-faint line-through')}>{line.text}</span>
        {line.sub && <span className="block text-xs text-ink-faint">{line.sub}</span>}
      </label>
      {c && owner && c.status === 'asked' && (
        <>
          <Button size="sm" variant="primary" className="pointer-coarse:min-h-11" disabled={busy} onClick={() => act(() => community.answerRaceListItem(c.id, true))}>
            <Check className="size-3.5" /> Add it
          </Button>
          <Button size="sm" variant="ghost" className="pointer-coarse:min-h-11 pointer-coarse:min-w-11" disabled={busy} onClick={() => act(() => community.answerRaceListItem(c.id, false))} aria-label="Say no">
            <X className="size-3.5" />
          </Button>
        </>
      )}
      {c && (owner ? c.status === 'added' : c.author === me && c.status === 'asked') && (
        <Button
          size="sm"
          variant="ghost"
          className="pointer-coarse:min-h-11 pointer-coarse:min-w-11"
          disabled={busy}
          onClick={() => act(() => community.dropRaceListItem(c.id))}
          aria-label={owner ? 'Take it off the list' : 'Take back your ask'}
        >
          <Trash2 className="size-3.5" />
        </Button>
      )}
      {c && c.author !== me && (
        <button type="button" className="grid min-h-11 min-w-11 place-items-center rounded-lg text-ink-faint hover:text-bad pointer-fine:min-h-0 pointer-fine:min-w-0 pointer-fine:p-1" onClick={() => openReport({ kind: 'crew_list_item', id: c.id, rider: { userId: c.author, name: c.authorName } }, () => act(async () => undefined))} aria-label="Report this line">
          <Flag className="size-3.5" />
        </button>
      )}
    </li>
  )
}

/** Adding a line (whoever runs the crew) or asking to (anyone else), in a day or part of the list. */
function AddLine({ race, list, owner, onAdded }: { race: CrewRace; list: ListName; owner: boolean; onAdded: () => void }) {
  const days = raceWeekDays(race.raceOn)
  const parts = packParts(race.kind)
  const [body, setBody] = useState('')
  const [slot, setSlot] = useState<string>(list === 'week' ? race.raceOn : parts[1] ?? parts[0]!)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const add = async () => {
    const words = body.trim()
    if (!words) return
    if (hasBlockedWords(words)) return setMsg(LINE_REFUSED)
    setBusy(true)
    setMsg(null)
    try {
      await community.addRaceListItem(race.id, list, slot === 'any' ? null : slot, words)
      setBody('')
      setMsg(owner ? null : 'Asked. Whoever runs the crew adds it for everyone.')
      onAdded()
    } catch (e) {
      setMsg(errorText(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="space-y-1 border-t border-line pt-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input value={body} onChange={(e) => setBody(e.target.value.slice(0, LIST_LINE_MAX))} onKeyDown={(e) => e.key === 'Enter' && void add()} placeholder={PLACEHOLDER[list]} aria-label={`Add to the ${TITLE[list].toLowerCase()}`} className="min-w-48 flex-1" data-testid="race-list-input" />
        <Select value={slot} onChange={(e) => setSlot(e.target.value)} aria-label={list === 'week' ? 'Which day' : 'Which part'} className="w-auto">
          {list === 'week' ? (
            <>
              {days.map((d) => (
                <option key={d} value={d}>
                  {dayLabel(d, race.raceOn)}
                </option>
              ))}
              <option value="any">Any day</option>
            </>
          ) : (
            parts.map((p) => (
              <option key={p} value={p}>
                {PACK_LABEL[p]}
              </option>
            ))
          )}
        </Select>
        <Button size="md" variant={owner ? 'primary' : 'secondary'} disabled={busy || !body.trim()} onClick={() => void add()} data-testid="race-list-add">
          <Plus className="size-3.5" /> {owner ? 'Add for everyone' : 'Ask to add'}
        </Button>
      </div>
      {!owner && !msg && <p className="text-xs text-ink-faint">Whoever runs the crew adds it for everyone.</p>}
      {msg && <p className={cn('text-xs', msg.startsWith('Asked') ? 'text-ink-dim' : 'text-bad')}>{msg}</p>}
    </div>
  )
}

/** The race briefing, with the race week and packing lists opening from their tiles. */
export function RaceLists({ race, me, owner, lines, bikeS, onChanged }: { race: CrewRace; me: string | null; owner: boolean; lines: readonly CrewLine[]; bikeS: number | null; onChanged: () => void }) {
  const units = useSettings((s) => s.units)
  const [open, setOpen] = useState<ListName | null>(null)
  const [plan, setPlan] = useState<{ on: string; key: string; text: string }[]>([])
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [ticked, tick] = useTicks(race.id)

  // the rider's own sessions in race week, from their calendar
  useEffect(() => {
    let live = true
    const days = raceWeekDays(race.raceOn)
    listScheduled(days[0]!, race.raceOn)
      .then((s) => live && setPlan(s.map((w) => ({ on: w.date, key: w.id, text: w.name }))))
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [race.raceOn])

  const groups: Record<ListName, ListGroup[]> = {
    week: raceWeekList(race.raceOn, race.info.schedule, plan, lines, me),
    pack: packingList(race, bikeS, lines, me, { temp: (c) => `${Math.round(displayTempC(c, units))} ${tempUnit(units)}`, time: hm }),
  }
  const asks = (l: ListName) => lines.filter((c) => c.list === l && c.status === 'asked' && (owner || c.author === me)).length
  const act = (fn: () => Promise<unknown>) => {
    setBusy(true)
    setMsg(null)
    fn()
      .then(onChanged)
      .catch((e: unknown) => setMsg(errorText(e)))
      .finally(() => setBusy(false))
  }

  const tile = (l: ListName) => {
    const { done, all } = listCount(groups[l], ticked)
    const waiting = asks(l)
    const Icon = l === 'week' ? CalendarCheck : Backpack
    return (
      <li key={l}>
        <button
          type="button"
          onClick={() => setOpen((o) => (o === l ? null : l))}
          aria-expanded={open === l}
          className={cn('flex w-full items-start gap-2 rounded-xl border bg-panel-2/60 px-3 py-2 text-left text-sm hover:bg-panel-2', open === l ? 'border-accent' : 'border-line')}
          data-testid={`race-list-tile-${l}`}
        >
          <Icon className="mt-0.5 size-4 shrink-0 text-ink-dim" />
          <span className="min-w-0 flex-1">
            <span className="font-semibold">{TITLE[l]}</span>
            <span className="block text-xs text-ink-faint">
              {l === 'week' ? `${done} of ${all} done` : `${done} of ${all} packed`}
              {waiting > 0 ? ` · ${waiting} ${owner ? (waiting === 1 ? 'ask' : 'asks') : 'waiting'}` : ''}
            </span>
          </span>
          <ChevronDown className={cn('mt-0.5 size-4 shrink-0 text-ink-dim transition-transform', open === l && 'rotate-180')} />
        </button>
      </li>
    )
  }

  return (
    <div className="space-y-3">
      <Briefing race={race} extra={[tile('week'), tile('pack')]} />
      {open && (
        <div className="space-y-3 rounded-2xl border border-line p-4" data-testid="race-list-panel">
          <div className="flex items-center justify-between gap-2">
            <div className="font-semibold">{TITLE[open]}</div>
            <button type="button" className="grid min-h-11 min-w-11 place-items-center rounded-lg text-ink-dim hover:text-ink pointer-fine:min-h-0 pointer-fine:min-w-0 pointer-fine:p-1" onClick={() => setOpen(null)} aria-label={`Close the ${TITLE[open].toLowerCase()}`}>
              <X className="size-4" />
            </button>
          </div>
          {groups[open].every((g) => g.lines.length === 0) ? (
            <p className="text-sm text-ink-dim">Nothing on it yet. The athlete guide’s times come in when whoever runs the crew reads the race’s facts.</p>
          ) : (
            groups[open].map((g) =>
              g.lines.length === 0 ? null : (
                <div key={g.key}>
                  <div className="eyebrow text-ink-faint">{g.label}</div>
                  <ul>
                    {g.lines.map((line) => (
                      <Line key={line.key} line={line} ticked={ticked.has(line.key)} onTick={(on) => tick(line.key, on)} me={me} owner={owner} busy={busy} act={act} />
                    ))}
                  </ul>
                </div>
              ),
            )
          )}
          {msg && <p className="text-sm text-bad">{msg}</p>}
          <AddLine key={open} race={race} list={open} owner={owner} onAdded={onChanged} />
        </div>
      )}
    </div>
  )
}
