// Everest (Jackson, January 2027): who may climb it, and the way onto it. The rules are core/wardrobe/everest-kit.ts;
// this reads them for the rider as they are now. Every climb starts at Base Camp, so it's a drop, with nothing saved to
// carry on.
import { EVEREST_ID, everestChanges, everestStanding, type EverestStanding } from '@core/wardrobe'
import { patchSettings, settingsStore } from '../stores/settings'
import { wardrobeStore } from '../wardrobe/store'
import { chooseJourney, type JourneyChoice } from './choice'

export const everestNow = (): EverestStanding => {
  const { worn, unlocks } = wardrobeStore.getState()
  return everestStanding(worn, unlocks.unlocked)
}

/** Whether a choice of road is Everest, whichever way it was made. */
export const isEverest = (c: JourneyChoice | null): boolean => (c?.kind === 'drop' || c?.kind === 'start') && c.courseId === EVEREST_ID

/** Why the ride about to start can't go up Everest, in words for the rider; null when it can, or isn't going there. */
export function everestRefusal(choice: JourneyChoice | null): string | null {
  if (!isEverest(choice) || !settingsStore.getState().journeys.enabled) return null
  const s = everestNow()
  if (s.ready) return null
  return s.open
    ? 'Everest needs the whole mountaineer’s outfit on. Put it on from Everest’s picture on the Routes page.'
    : 'Everest opens once you’ve earned the mountaineer’s outfit on the Tuskhorn Loop.'
}

/** Puts on whatever of the mountaineer's outfit isn't on yet. */
export async function wearEverestKit(): Promise<void> {
  const { helmet, jersey, pants, ...rest } = everestChanges(everestNow())
  const { outfit } = settingsStore.getState().wardrobe
  await patchSettings({ wardrobe: { ...rest, outfit: { ...outfit, ...(helmet && { helmet }), ...(jersey && { jersey }), ...(pants && { pants }) } } })
}

/** The next ride climbs Everest, from Base Camp. */
export async function rideEverest(): Promise<void> {
  const why = everestRefusal({ kind: 'drop', courseId: EVEREST_ID })
  if (why) throw new Error(why)
  const prefs = settingsStore.getState().journeys
  if (!prefs.enabled) await patchSettings({ journeys: { ...prefs, enabled: true } })
  chooseJourney({ kind: 'drop', courseId: EVEREST_ID })
}
