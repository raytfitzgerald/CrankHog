import { describe, expect, it } from 'vitest'
import { EMOTES } from '../avatar/animate'
import { flairSlot, FRAMES, goldNow, NO_FLAIR, readFlair, titleText, TITLES, WAVE_STYLES, wornIn } from './flair'
import { shopItem } from './shop'

const NOW = Date.UTC(2026, 11, 13)

describe('flair', () => {
  it('sells every title, frame and wave style in the shop, on the profile shelf, kept for good', () => {
    for (const id of [...TITLES.map((t) => t.id), ...Object.keys(FRAMES), ...Object.keys(WAVE_STYLES)]) {
      const i = shopItem(id)
      expect(i, id).toBeDefined()
      expect([i!.shelf, i!.kind], id).toEqual(['profile', 'keep'])
    }
    expect(shopItem('gold-name')).toMatchObject({ kind: 'timed', days: 30 })
    // each title's words are its shop name's
    for (const t of TITLES) expect(shopItem(t.id)!.name).toBe(`Title: ${t.text}`)
  })

  it('waves in emotes the avatar has', () => {
    for (const e of Object.values(WAVE_STYLES)) expect(EMOTES).toContain(e)
  })

  it('reads what the database sends, leaving off anything it doesn’t know, field by field', () => {
    expect(readFlair(null)).toBe(NO_FLAIR)
    expect(readFlair('nope')).toBe(NO_FLAIR)
    expect(readFlair({})).toBe(NO_FLAIR)
    expect(readFlair({ title: 'title-duke', frame: 'frame-fire', wave: 'wave-dab', gold: '2027-01-12T10:00:00Z' })).toEqual({
      title: 'Duke of Zone 2',
      frame: 'fire',
      wave: 'dab',
      goldUntil: Date.UTC(2027, 0, 12, 10),
    })
    expect(readFlair({ title: 'title-newer', frame: 'constructor', wave: '__proto__', gold: 'whenever' })).toBe(NO_FLAIR)
    expect(readFlair({ wave: 'wave-moonwalk' })).toEqual({ ...NO_FLAIR, wave: 'moonwalk' })
  })

  it('shows a gold name only while it runs', () => {
    expect(goldNow({ ...NO_FLAIR, goldUntil: NOW + 1 }, NOW)).toBe(true)
    expect(goldNow({ ...NO_FLAIR, goldUntil: NOW - 1 }, NOW)).toBe(false)
    expect(goldNow(NO_FLAIR, NOW)).toBe(false)
  })

  it('knows which slot an item goes in, and what’s worn there', () => {
    expect(flairSlot('title-sir')).toBe('title')
    expect(flairSlot('frame-wood')).toBe('frame')
    expect(flairSlot('wave-flex')).toBe('wave')
    expect(flairSlot('gold-name')).toBeNull()
    expect(flairSlot('kit-googly')).toBeNull()
    const f = readFlair({ title: 'title-sir', frame: 'frame-wood', wave: 'wave-flex' })
    expect([wornIn(f, 'title'), wornIn(f, 'frame'), wornIn(f, 'wave')]).toEqual(['title-sir', 'frame-wood', 'wave-flex'])
    expect(wornIn(NO_FLAIR, 'title')).toBeNull()
    expect(titleText('title-certified')).toBe('Certified Hog')
    expect(titleText(42)).toBeNull()
  })
})
