// The crew's race as the crew page shows it: the race, who's in it with their
// cards, the book's bets and who has settled up, everyone's weekly hours, the
// crew's lines on the race week and packing lists, and from the start the
// field the book grades against (the same for everyone). Loaded together,
// refreshed after anything the rider does and every minute while the window
// is on screen; the hours once a visit (they change by the week).
import { useCallback, useEffect, useRef, useState } from 'react'
import type { CrewRace, RaceEntry, RaceField, Square } from '@cloud/crew-race'
import type { CrewLine } from '@core/crew-race/lists'
import type { WeekHours } from '@core/crew-race/road'
import type { Bet } from '@core/crew-race/types'
import { community } from '../../../community/client'
import { bookShown } from '../../../community/crew-race'
import { windowShown } from '../../../stores/window-shown'

export interface CrewRaceState {
  race: CrewRace | null
  entries: RaceEntry[]
  bets: Bet[]
  squares: Square[]
  /** Everyone's hours each week up to the race (Road to race day). */
  hours: WeekHours[]
  /** The crew's lines on the race week and packing lists, and asks waiting. */
  list: CrewLine[]
  /** The field the book grades against, from the start; null before it. */
  field: RaceField | null
}

export { bookShown }

/** Whether the page is worth refreshing: the window is in front of the rider (the Mac never reports it hidden). */
export const onScreen = (): boolean => windowShown() && !(typeof document !== 'undefined' && document.hidden)

/** The race and everything on its tab, from the cloud; the hours are kept from `hadHours` when they're for the same race. */
async function fetchRace(crewId: string, hadHours: { raceId: string; hours: WeekHours[] } | null): Promise<CrewRaceState> {
  const race = await community.crewRace(crewId)
  if (!race) return { race: null, entries: [], bets: [], squares: [], hours: [], list: [], field: null }
  const started = Date.now() >= race.startsAt
  const [entries, bets, squares, hours, list, field] = await Promise.all([
    community.raceEntries(race.id),
    bookShown() ? community.raceBets(race.id).catch(() => []) : Promise.resolve([]),
    bookShown() ? community.raceSquares(race.id).catch(() => []) : Promise.resolve([]),
    hadHours?.raceId === race.id ? Promise.resolve(hadHours.hours) : community.raceHours(race.id).catch(() => []),
    community.raceList(race.id).catch(() => []),
    started && bookShown() ? community.raceField(race.id).catch(() => null) : Promise.resolve(null),
  ])
  return { race, entries, bets, squares, hours, list, field }
}

/** The crew's race; `active` false (not this rider's crew) fetches nothing. */
export function useCrewRace(crewId: string, active = true) {
  const [state, setState] = useState<CrewRaceState | null | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)
  // the hours fetched this visit, for the race they're for
  const hours = useRef<{ raceId: string; hours: WeekHours[] } | null>(null)
  const keep = (s: CrewRaceState) => {
    if (s.race) hours.current = { raceId: s.race.id, hours: s.hours }
    return s
  }

  const load = useCallback(
    () =>
      fetchRace(crewId, hours.current).then(
        (s) => {
          setState(keep(s))
          setError(null)
        },
        (e: unknown) => setError(e instanceof Error ? e.message : String(e)),
      ),
    [crewId],
  )

  useEffect(() => {
    if (!active) return
    let live = true
    hours.current = null
    const once = () =>
      fetchRace(crewId, hours.current).then(
        (s) => {
          if (!live) return
          setState(keep(s))
          setError(null)
        },
        (e: unknown) => live && setError(e instanceof Error ? e.message : String(e)),
      )
    void once()
    const t = setInterval(() => {
      if (onScreen()) void once()
    }, 60_000)
    return () => {
      live = false
      clearInterval(t)
    }
  }, [crewId, active])

  return { state, error, reload: load }
}
