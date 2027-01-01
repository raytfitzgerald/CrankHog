import { useMemo } from 'react'
import { everestStanding, type EverestStanding } from '@core/wardrobe'
import { useWardrobe } from '../wardrobe/store'

/** Whether the rider may climb Everest as they're dressed now, and what's missing. */
export function useEverest(): EverestStanding {
  const worn = useWardrobe((s) => s.worn)
  const unlocked = useWardrobe((s) => s.unlocks.unlocked)
  return useMemo(() => everestStanding(worn, unlocked), [worn, unlocked])
}
