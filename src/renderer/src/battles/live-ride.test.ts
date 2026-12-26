import { describe, expect, it } from 'vitest'
import { boutRideName, boutRidePlan, noteBoutFriend } from './live-ride'

describe('a live bout ride’s name', () => {
  it('names every friend fought on it, shortening a long list', () => {
    expect(boutRideName(['Dev'])).toBe('Live bout with Dev')
    expect(boutRideName(['Mia', 'Sol'])).toBe('Live bouts with Mia and Sol')
    expect(boutRideName(['Mia', 'Sol', 'Dev'])).toBe('Live bouts with Mia, Sol and Dev')
    expect(boutRideName(['Mia', 'Sol', 'Dev', 'Jo'])).toBe('Live bouts with Mia, Sol and 2 more')
  })
  it('saves under the friends fought on the ride, starting with the one it was started for', () => {
    const plan = boutRidePlan('Mia')
    expect(plan.name).toBe('Live bout with Mia')
    noteBoutFriend('Mia')
    noteBoutFriend('Sol')
    expect(plan.finalName?.()).toBe('Live bouts with Mia and Sol')
    expect(boutRidePlan('Dev').finalName?.()).toBe('Live bout with Dev')
  })
})
