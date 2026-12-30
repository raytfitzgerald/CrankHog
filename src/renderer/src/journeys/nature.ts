// A nature route (journeys/catalogue.ts NATURE) picked for the next ride, from the Routes page: a loop carries on from
// where the rider's last ride on it stopped.
import { patchSettings, settingsStore } from '../stores/settings'
import { chooseJourney } from './choice'
import { loopJourney } from './repo'

/** The next ride goes on this road, whatever kind of ride it is. A road is a journey, so Journeys comes on with it. */
export async function rideOnNatureRoute(id: string): Promise<void> {
  const prefs = settingsStore.getState().journeys
  if (!prefs.enabled) await patchSettings({ journeys: { ...prefs, enabled: true } })
  const j = await loopJourney(id)
  chooseJourney(j ? { kind: 'continue', journeyId: j.id } : { kind: 'start', courseId: id })
}
