// The crew's race as the Race tab shows it: the race, who's in it with their
// cards, the book's bets and who has settled up. Loaded together, refreshed
// after anything the rider does and every minute while the tab is open.
import { useCallback, useEffect, useState } from 'react'
import type { CrewRace, RaceEntry, Square } from '@cloud/crew-race'
import type { Bet } from '@core/crew-race/types'
import { community } from '../../../community/client'
import { bookShown } from '../../../community/crew-race'

export interface CrewRaceState {
  race: CrewRace | null
  entries: RaceEntry[]
  bets: Bet[]
  squares: Square[]
}

export { bookShown }

/** The race and everything on its tab, from the cloud. */
async function fetchRace(crewId: string): Promise<CrewRaceState> {
  const race = await community.crewRace(crewId)
  if (!race) return { race: null, entries: [], bets: [], squares: [] }
  const [entries, bets, squares] = await Promise.all([
    community.raceEntries(race.id),
    bookShown() ? community.raceBets(race.id).catch(() => []) : Promise.resolve([]),
    bookShown() ? community.raceSquares(race.id).catch(() => []) : Promise.resolve([]),
  ])
  return { race, entries, bets, squares }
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
