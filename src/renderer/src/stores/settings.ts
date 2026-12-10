import { createStore, useStore } from 'zustand'
import { DEFAULT_SETTINGS, type AppSettings, type AppSettingsPatch } from '@shared/settings'
import { withAvailableCoach } from '../coach/available'
import { bridge } from '../platform/bridge'

/** Mirror of the main-process settings file, as this build shows it: a coach it doesn't offer is swapped for the default. */
export const settingsStore = createStore<AppSettings>(() => DEFAULT_SETTINGS)

/**
 * The settings file as it is, nothing swapped: what cloud sync reads and sends, so a coach chosen on the Mac that the
 * iPhone app hides (coach/available.ts) stays the Mac's choice, however often the iPhone syncs. Everything else reads
 * `settingsStore`.
 */
export const storedSettings = createStore<AppSettings>(() => DEFAULT_SETTINGS)

/** Takes in the settings file: as it is, and as this build shows it. */
function take(stored: AppSettings): AppSettings {
  storedSettings.setState(stored, true)
  const shown = withAvailableCoach(stored)
  settingsStore.setState(shown, true)
  return shown
}

export function useSettings<T>(selector: (s: AppSettings) => T): T {
  return useStore(settingsStore, selector)
}

export async function loadSettings(): Promise<AppSettings> {
  // a coach this build doesn't offer (the iPhone app hides the parodies) is swapped on screen, never in the file: saved,
  // it would go up with the next sync and undo the Mac's choice
  const s = take(await bridge().invoke('settings.get', {}))
  bridge().on('settings.changed', (next) => void take(next))
  return s
}

let pendingSpeed: AppSettings['speedUnit'] | null = null

/** The quick km/h ↔ mph flip on the ride speed tile. Flips from the last click, so a double click lands back where it started. */
export async function toggleSpeedUnit(): Promise<AppSettings> {
  const speedUnit = (pendingSpeed ?? settingsStore.getState().speedUnit) === 'mph' ? 'kmh' : 'mph'
  pendingSpeed = speedUnit
  try {
    return await patchSettings({ speedUnit })
  } finally {
    if (pendingSpeed === speedUnit) pendingSpeed = null
  }
}

export async function patchSettings(patch: AppSettingsPatch): Promise<AppSettings> {
  // as on load: a coach this build doesn't offer (one synced from the Mac to the iPhone) never shows here; what's stored
  // keeps it, for the devices that do offer it
  return take(await bridge().invoke('settings.patch', patch))
}
