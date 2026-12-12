// The rider's own past races, in Race predictions: the ones that set the
// effort their line is ridden at (core/crew-race/calibrate.ts), each with its
// real split, the power and effort it took, and what the model says for it now
// (how close it comes, with the rider's own numbers), a switch for the ones found in their rides, and a way to add one
// by hand (a race from before intervals.icu, or one synced from Strava, which
// intervals.icu can't pass on). Only the rider sees these: the crew sees only
// the line.
import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { formatSplit } from '@core/crew-race/book'
import { effortPct, tuningWords, type NotCounted, type Tuning, type TunedRace } from '@core/crew-race/calibrate'
import { RACE_KIND_LABEL, RACE_KINDS, type RaceKind } from '@core/crew-race/types'
import { distanceUnit, elevationUnit, formatElevation, formatLongDistance } from '@core/units'
import { dateKey } from '@core/workout/schedule'
import { patchSettings, settingsStore, useSettings } from '../../../stores/settings'
import { Button } from '../../../ui/Button'
import { Input, Select, Switch } from '../../../ui/form'
import { useNow } from '../../../ui/useNow'

const NOT_COUNTED: Record<NotCounted, string> = {
  off: 'Not counted',
  'no-ftp': 'No FTP in CrankHog then',
  'off-the-scale': 'Too far from a race effort to count',
}

const MI_M = 1609.344
const FT_M = 0.3048

const day = (at: number) => new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

/** How close the model comes to a race with the rider's numbers, "Model 2:48:10, 1.0 % fast". */
function fitWords(race: TunedRace): string {
  if (race.fitS == null) return race.usual !== null ? `Usual for its length: ${effortPct(race.usual)}` : ''
  const off = Math.round(((race.fitS - race.splitS) / race.splitS) * 1000) / 10
  return `Model ${formatSplit(race.fitS, true)}${Math.abs(off) < 0.5 ? ', spot on' : `, ${Math.abs(off)} % ${off < 0 ? 'fast' : 'slow'}`}`
}

/** How close the model comes to the rider's races on average, for tuning their numbers against them. */
function fitSummary(tuning: Tuning, own: boolean): string | null {
  if (tuning.fitError == null) return null
  const off = Math.round(tuning.fitError * 1000) / 10
  return `With your numbers the model comes within ${off} % of your races on average, each worked out ${own ? 'at the effort you set' : 'from your other races'}, without knowing its own time. Change your drag area, rolling resistance, bike, pacing or drafting above and watch these move: the numbers that bring them closest are the ones to keep. FTP and race-day weight are for your coming races only.`
}

function RaceRow({ race }: { race: TunedRace }) {
  const units = useSettings((s) => s.units)
  const toggle = (on: boolean) => {
    const off = settingsStore.getState().community.pastRacesOff.filter((id) => id !== race.id)
    void patchSettings({ community: { pastRacesOff: on ? off : [...off, race.id].slice(-200) } })
  }
  const remove = () => void patchSettings({ community: { pastRaces: settingsStore.getState().community.pastRaces.filter((r) => r.id !== race.id) } })
  return (
    // on a phone the times go under the name, the switch beside it; wider, all on one line
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-t border-line py-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]" data-testid="past-race">
      <div className="min-w-0">
        <div className="truncate font-semibold">{race.name || RACE_KIND_LABEL[race.kind]}</div>
        <div className="text-xs text-ink-dim">
          {day(race.at)} · {RACE_KIND_LABEL[race.kind]} · {formatLongDistance(race.distanceM, units)} {distanceUnit(units)}, {formatElevation(race.climbM, units)} up
          {race.from === 'added' ? ' · added by you' : ''}
        </div>
      </div>
      <div className="order-last col-span-2 sm:order-none sm:col-span-1 sm:text-right">
        <div className="font-display tabular-nums">
          {formatSplit(race.splitS, true)}
          {race.powerW !== null && race.effort !== null && (
            <span className="text-ink-faint">
              {' '}
              · {race.powerW} W, {effortPct(race.effort)}
            </span>
          )}
        </div>
        <div className="text-xs text-ink-dim">{race.notCounted ? NOT_COUNTED[race.notCounted] : fitWords(race)}</div>
      </div>
      {race.from === 'found' ? (
        <Switch checked={race.notCounted !== 'off'} onChange={toggle} label="Counts" />
      ) : (
        <Button variant="ghost" size="sm" aria-label={`Remove ${race.name || 'this race'}`} onClick={remove}>
          <Trash2 className="size-4" />
        </Button>
      )}
    </li>
  )
}

function AddPastRace({ onDone }: { onDone: () => void }) {
  const units = useSettings((s) => s.units)
  const today = dateKey(useNow(60_000))
  const [name, setName] = useState('')
  const [on, setOn] = useState('')
  const [kind, setKind] = useState<RaceKind>('tri-70.3')
  const [dist, setDist] = useState('')
  const [climb, setClimb] = useState('')
  const [h, setH] = useState('')
  const [m, setM] = useState('')
  const [sec, setSec] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const imperial = units === 'imperial'
  const save = () => {
    const distanceM = Number(dist) * (imperial ? MI_M : 1000)
    const climbM = Number(climb || 0) * (imperial ? FT_M : 1)
    const splitS = Number(h || 0) * 3600 + Number(m || 0) * 60 + Number(sec || 0)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(on) || on > today) return setMsg('Give the day it was raced.')
    if (!(distanceM >= 1000 && distanceM <= 400_000)) return setMsg(`Give the bike course’s length in ${distanceUnit(units)}.`)
    if (!(climbM >= 0 && climbM <= 10_000)) return setMsg(`Give its climbing in ${elevationUnit(units)}.`)
    if (!(splitS >= 300 && splitS <= 86_400)) return setMsg('Give your bike split as hours, minutes and seconds.')
    const id = `added-${Date.now().toString(36)}`
    const entry = { id, name: name.trim().slice(0, 80), on, kind, distanceM: Math.round(distanceM), climbM: Math.round(climbM), splitS }
    void patchSettings({ community: { pastRaces: [...settingsStore.getState().community.pastRaces, entry].slice(-30) } })
    onDone()
  }
  const num = 'w-16 text-center tabular-nums'
  const digits = (set: (v: string) => void, max = 2) => (e: { target: { value: string } }) => set(e.target.value.replace(/\D/g, '').slice(0, max))
  return (
    <div className="space-y-2 border-t border-line pt-3" data-testid="add-past-race">
      <div className="flex flex-wrap gap-2">
        <Input className="min-w-40 flex-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="Race name" aria-label="Race name" maxLength={80} />
        <Input className="w-full sm:w-44" type="date" value={on} max={today} onChange={(e) => setOn(e.target.value)} aria-label="Race day" />
        <Select className="w-full sm:w-auto" value={kind} onChange={(e) => setKind(e.target.value as RaceKind)} aria-label="Kind of race">
          {RACE_KINDS.map((k) => (
            <option key={k} value={k}>
              {RACE_KIND_LABEL[k]}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1">
          <Input className="w-20 tabular-nums" inputMode="decimal" value={dist} onChange={(e) => setDist(e.target.value.replace(/[^\d.]/g, '').slice(0, 6))} aria-label={`Bike course, ${distanceUnit(units)}`} />
          <span className="text-ink-dim">{distanceUnit(units)}</span>
        </span>
        <span className="flex items-center gap-1">
          <Input className="w-20 tabular-nums" inputMode="numeric" value={climb} onChange={digits(setClimb, 5)} aria-label={`Climbing, ${elevationUnit(units)}`} />
          <span className="text-ink-dim">{elevationUnit(units)} up</span>
        </span>
        <span className="flex items-center gap-1">
          <span className="text-ink-dim">Bike split</span>
          <Input className={num} inputMode="numeric" value={h} onChange={digits(setH)} aria-label="Hours" placeholder="h" />:
          <Input className={num} inputMode="numeric" value={m} onChange={digits(setM)} aria-label="Minutes" placeholder="mm" />:
          <Input className={num} inputMode="numeric" value={sec} onChange={digits(setSec)} aria-label="Seconds" placeholder="ss" />
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary" onClick={save}>
          Add the race
        </Button>
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        {msg && <span className="text-sm text-bad">{msg}</span>}
      </div>
    </div>
  )
}

/**
 * The past races that set the effort this rider's line is ridden at, in Race predictions; `share` and `usual` are that
 * effort and the usual one on their next race, `raceName`, unless they set their own effort for it (`own`).
 */
export function PastRaces({ tuning, share, usual, own = false, raceName = '' }: { tuning: Tuning; share: number; usual: number; own?: boolean; raceName?: string }) {
  const [adding, setAdding] = useState(false)
  return (
    <div className="space-y-2" data-testid="past-races">
      <div className="eyebrow">Your past races</div>
      <p className="text-ink-dim">
        {own
          ? `You set your own effort, so your races don’t set it. ${tuning.count > 0 ? `They show ${effortPct(usual * tuning.factor)} of FTP for ${raceName || 'this race'}.` : ''}`.trim()
          : `${raceName ? `${raceName}: ` : ''}${tuningWords(tuning, share, usual)}`}
      </p>
      {fitSummary(tuning, own) && (
        <p className="text-ink-dim" data-testid="past-races-fit">
          {fitSummary(tuning, own)}
        </p>
      )}
      {tuning.races.length > 0 && (
        <ul>
          {tuning.races.map((r) => (
            <RaceRow key={r.id} race={r} />
          ))}
        </ul>
      )}
      <p className="text-xs text-ink-faint">
        Each race’s power is worked out from its split, its length and climbing, your weight and bike then, the way the model rides a course. Triathlons are found in your outdoor rides from intervals.icu: a ride that starts within half an hour of a swim ending, and ends within half an hour of a run starting. Add any other race by hand. Only you see these; the crew sees your line.
      </p>
      {adding ? (
        <AddPastRace onDone={() => setAdding(false)} />
      ) : (
        <Button variant="ghost" size="sm" onClick={() => setAdding(true)}>
          <Plus className="size-4" /> Add a past race
        </Button>
      )}
    </div>
  )
}
