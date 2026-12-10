// The crew's race as the crew page shows it: the race, who's in it with their
// cards, the book's bets and who has settled up, everyone's weekly hours and
// the crew's lines on the race week and packing lists. Loaded together, refreshed
// after anything the rider does and every minute while the tab is open.
import { useCallback, useEffect, useState } from 'react'
import type { CrewRace, RaceEntry, Square } from '@cloud/crew-race'
import type { CrewLine } from '@core/crew-race/lists'
import type { WeekHours } from '@core/crew-race/road'
import type { Bet } from '@core/crew-race/types'
import { community } from '../../../community/client'
import { bookShown } from '../../../community/crew-race'

export interface CrewRaceState {
  race: CrewRace | null
  entries: RaceEntry[]
  bets: Bet[]
  squares: Square[]
  /** Everyone's hours each week up to the race (Road to race day). */
  hours: WeekHours[]
  /** The crew's lines on the race week and packing lists, and asks waiting. */
  list: CrewLine[]
}

export { bookShown }

/** The race and everything on its tab, from the cloud. */
async function fetchRace(crewId: string): Promise<CrewRaceState> {
  const race = await community.crewRace(crewId)
  if (!race) return { race: null, entries: [], bets: [], squares: [], hours: [], list: [] }
  const [entries, bets, squares, hours, list] = await Promise.all([
    community.raceEntries(race.id),
    bookShown() ? community.raceBets(race.id).catch(() => []) : Promise.resolve([]),
    bookShown() ? community.raceSquares(race.id).catch(() => []) : Promise.resolve([]),
    community.raceHours(race.id).catch(() => []),
    community.raceList(race.id).catch(() => []),
  ])
  return { race, entries, bets, squares, hours, list }
}

export function useCrewRace(crewId: string) {
  const [state, setState] = useState<CrewRaceState | null | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(
    () =>
      fetchRace(crewId).then(
        (s) => {
          setState(s)
          setError(null)
        },
        (e: unknown) => setError(e instanceof Error ? e.message : String(e)),
      ),
    [crewId],
  )

  useEffect(() => {
    let live = true
    const once = () =>
      fetchRace(crewId).then(
        (s) => {
          if (!live) return
          setState(s)
          setError(null)
        },
        (e: unknown) => live && setError(e instanceof Error ? e.message : String(e)),
      )
    void once()
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') void once()
    }, 60_000)
    return () => {
      live = false
      clearInterval(t)
    }
  }, [crewId])

  return { state, error, reload: load }
}
