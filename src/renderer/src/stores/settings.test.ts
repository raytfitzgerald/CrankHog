import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SETTINGS, mergeSettings, type AppSettings, type AppSettingsPatch } from '@shared/settings'

const native = vi.hoisted(() => ({ on: false }))
vi.mock('../platform/native', () => ({ isNative: () => native.on }))
/** What main holds and hands back from a patch. */
const main = vi.hoisted(() => ({ settings: null as AppSettings | null }))
vi.mock('../platform/bridge', () => ({
  bridge: () => ({
    invoke: async (_channel: string, patch: AppSettingsPatch) => (main.settings = mergeSettings(main.settings!, patch)),
    on: () => () => undefined,
  }),
}))
const { patchSettings, settingsStore } = await import('./settings')

afterEach(() => {
  native.on = false
})

describe('patchSettings', () => {
  it('keeps a coach the iPhone app hides off its screen when one arrives in a patch (from cloud sync), and leaves what’s stored alone', async () => {
    native.on = true
    main.settings = DEFAULT_SETTINGS
    settingsStore.setState(DEFAULT_SETTINGS, true)
    const back = await patchSettings({ coach: { ...DEFAULT_SETTINGS.coach, personaId: 'trump' } })
    expect(settingsStore.getState().coach.personaId).toBe(DEFAULT_SETTINGS.coach.personaId)
    expect(back.coach.personaId).toBe(DEFAULT_SETTINGS.coach.personaId)
    // the Mac's choice is still there for the Mac
    expect(main.settings.coach.personaId).toBe('trump')
  })

  it('shows every coach on the Mac', async () => {
    main.settings = DEFAULT_SETTINGS
    await patchSettings({ coach: { ...DEFAULT_SETTINGS.coach, personaId: 'trump' } })
    expect(settingsStore.getState().coach.personaId).toBe('trump')
  })
})
