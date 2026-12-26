import { describe, expect, it } from 'vitest'
import { IDLE_TICK } from '@core/ride/plan'
import { boutRideName, boutRidePlan, noteBoutFriend, setBoutTarget } from './live-ride'

describe('the ride a live bout records', () => {
  it('has the trainer hold what the bout asks, and nothing between bouts or when the rider shifts for it', () => {
    const plan = boutRidePlan('Sam')
    expect(plan.kind).toBe('free')
    setBoutTarget({ mode: 'erg', watts: 260 }, 'Snap')
    const tick = plan.tick({} as never)
    expect(tick.desired).toEqual({ mode: 'erg', watts: 260 })
    expect(tick.targetW).toBe(260)
    expect(tick.segmentLabel).toBe('Snap')
    setBoutTarget(null)
    expect(plan.tick({} as never)).toEqual(IDLE_TICK)
  })
})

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
