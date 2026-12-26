import { describe, expect, it } from 'vitest'
import { EMPTY_PEN, type Caught, type Pen } from '../catching'
import { xpForLevel } from '../xp'
import { tileAt } from '../../world/map'
import { HUB, outdoorOf } from './town'
import { inTheBarn, PADDOCK_ID, PADDOCK_IN, paddockGuests, paddockSpots } from './paddock'

const place = HUB[PADDOCK_ID]!
const rows = place.map.rows
const walk = (ch: string) => place.map.legend[ch]?.walk ?? false
const pet = (i: number, level = 1): Caught => ({ uid: `u${i}`, kind: 'pet.pigeon', name: `P${i}`, look: 'plain', xp: xpForLevel(level), caughtAt: i })

describe('the paddock', () => {
  it('is out the back of the Pen, and belongs to the town', () => {
    expect(outdoorOf(PADDOCK_ID)).toBe('hub.town')
    expect(HUB['hub.pen']!.doors.some((d) => d.to.map === PADDOCK_ID)).toBe(true)
    expect(place.doors[0]?.to.map).toBe('hub.pen')
    expect(tileAt(place.map, PADDOCK_IN.x, PADDOCK_IN.y)?.walk).toBe(true)
  })
  it('has a spot for each of plenty, every one on open grass, none the same', () => {
    const spots = paddockSpots(rows, walk)
    expect(spots.length).toBeGreaterThanOrEqual(40)
    expect(new Set(spots.map((s) => `${s.x},${s.y}`)).size).toBe(spots.length)
    for (const s of spots) expect(rows[s.y]?.[s.x]).toBe('g')
  })
  it('puts the team nearest the gate, then the strongest, and the rest in the barn', () => {
    const pets = Array.from({ length: 80 }, (_, i) => pet(i, (i % 30) + 1))
    const pen: Pen = { ...EMPTY_PEN, pets, tired: { u3: Date.now() } }
    const out = paddockGuests(pen, ['u3', 'u7', 'u9'], rows, walk, 0)
    expect(out.slice(0, 3).map((p) => p.id)).toEqual(['pet:u3', 'pet:u7', 'pet:u9'])
    expect(out[0]!.wander).toBeUndefined()
    expect(out[0]!.says).toMatch(/asleep/)
    expect(out.length + inTheBarn(pen, rows, walk)).toBe(80)
  })
})
