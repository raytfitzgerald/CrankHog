import { useMemo } from 'react'
import { everestStanding, itemById, progressLabel, unlockLabel, type EverestStanding } from '@core/wardrobe'
import { useSettings } from '../stores/settings'
import { useWardrobe } from '../wardrobe/store'

/** Whether the rider may climb Everest as they're dressed now, and what's missing. */
export function useEverest(): EverestStanding {
  const worn = useWardrobe((s) => s.worn)
  const unlocked = useWardrobe((s) => s.unlocks.unlocked)
  return useMemo(() => everestStanding(worn, unlocked), [worn, unlocked])
}

const OUTFIT = itemById('helmet.mountaineer')!

/** How near the outfit is to being earned: what it takes, and the rider's share of it, 0 to 1. */
export function useOutfitProgress(): { rule: string; line: string | null; share: number } {
  const units = useSettings((s) => s.units)
  const p = useWardrobe((s) => s.unlocks.progress[OUTFIT.id])
  return { rule: unlockLabel(OUTFIT.unlock, units), line: p ? progressLabel(OUTFIT.unlock, p, units) : null, share: p ? Math.min(1, p.value / p.target) : 0 }
}
