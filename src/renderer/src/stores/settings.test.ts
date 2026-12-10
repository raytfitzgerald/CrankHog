import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SETTINGS, mergeSettings, type AppSettings, type AppSettingsPatch } from '@shared/settings'

const native = vi.hoisted(() => ({ on: false }))
vi.mock('../platform/native', () => ({ isNative: () => native.on }))
/** What main holds and hands back from a patch. */
const main = vi.hoisted(() => ({ settings: null as AppSettings | null }))
vi.mock('../platform/bridge', () => ({
  bridge: () => ({
    invoke: async (channel: string, patch: AppSettingsPatch) => (channel === 'settings.get' ? main.settings! : (main.settings = mergeSettings(main.settings!, patch))),
    on: () => () => undefined,
  }),
}))
const { loadSettings, patchSettings, settingsStore, storedSettings } = await import('./settings')
const { riderSettings } = await import('@shared/settings-sync')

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

  it('syncs the Mac’s coach back as it came: a pulled coach the iPhone hides, then a wardrobe change, still sends it', async () => {
    native.on = true
    main.settings = DEFAULT_SETTINGS
    // pulled from the account
    await patchSettings({ coach: { ...DEFAULT_SETTINGS.coach, personaId: 'trump' } })
    // a change made on the iPhone
    await patchSettings({ wardrobe: { seen: ['helmet.leather'] } })
    expect(settingsStore.getState().coach.personaId).toBe(DEFAULT_SETTINGS.coach.personaId)
    // what sync reads and sends
    expect(storedSettings.getState().wardrobe.seen).toEqual(['helmet.leather'])
    expect(riderSettings(storedSettings.getState())).toMatchObject({ coach: { personaId: 'trump' } })
  })

  it('shows the default coach at launch on the iPhone, and never saves the swap', async () => {
    native.on = true
    main.settings = mergeSettings(DEFAULT_SETTINGS, { coach: { ...DEFAULT_SETTINGS.coach, personaId: 'trump' } })
    const shown = await loadSettings()
    expect(shown.coach.personaId).toBe(DEFAULT_SETTINGS.coach.personaId)
    expect(main.settings.coach.personaId).toBe('trump')
    expect(storedSettings.getState().coach.personaId).toBe('trump')
  })

  it('shows every coach on the Mac', async () => {
    main.settings = DEFAULT_SETTINGS
    await patchSettings({ coach: { ...DEFAULT_SETTINGS.coach, personaId: 'trump' } })
    expect(settingsStore.getState().coach.personaId).toBe('trump')
  })
})
