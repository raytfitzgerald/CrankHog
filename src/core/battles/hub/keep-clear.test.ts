import { describe, expect, it } from 'vitest'
import { OUTSIDE } from './kit'
import { chokePoints, keepClear } from './keep-clear'
import { PADDOCK_IN, paddockSpots } from './paddock'
import { HUB, keepClearOf } from './town'
import { tileAt } from '../../world/map'
import type { GameMap } from '../../world/types'

const map = (rows: string[]): GameMap => ({ id: 't', name: 't', rows, legend: OUTSIDE } as unknown as GameMap)

describe('keeping the ways through clear', () => {
  it('finds a one-tile path and a gap in a fence, not open grass', () => {
    const m = map(['ggg', 'ggg', 'fgf', 'ggg'])
    const c = chokePoints(m)
    expect(c.has('1,2')).toBe(true)
    expect(c.has('0,0')).toBe(false)
    expect(c.has('1,0')).toBe(false)
  })

  it('keeps every wanderer, on every map, off its doors, its ways in and its one-tile paths', () => {
    for (const place of Object.values(HUB)) {
      const clear = keepClearOf(place)
      for (const p of place.people.filter((q) => q.wander)) expect(clear.has(`${p.x},${p.y}`), `${p.name} on ${place.map.id} at ${p.x},${p.y}`).toBe(false)
    }
  })

  it('keeps the paddock’s way to the gate clear of spots and of wandering', () => {
    const paddock = HUB['hub.paddock']!
    const clear = keepClearOf(paddock)
    for (let y = 20; y <= 22; y++) expect(clear.has(`${PADDOCK_IN.x},${y}`)).toBe(true)
    const spots = paddockSpots(paddock.map.rows, (ch) => !!paddock.map.legend[ch]?.walk)
    for (const s of spots) expect(clear.has(`${s.x},${s.y}`), `${s.x},${s.y}`).toBe(false)
    // and a spot's wander (a tile each way) never lands on them, since they're kept clear
    expect(spots.every((s) => Math.abs(s.x - PADDOCK_IN.x) > 0 || s.y < 19)).toBe(true)
  })

  it('counts the tiles round a door', () => {
    const place = HUB['hub.town']!
    const c = keepClear(place)
    for (const d of place.doors) expect(c.has(`${d.x},${d.y}`)).toBe(true)
    expect(tileAt(place.map, 0, 0)).toBeTruthy()
  })
})
