import { expect, it } from 'vitest'
import { FIGURES, streetAt, townsfolk } from '@core/nature/bristlefern-city'
import { CASTLE, CITY } from '@core/nature/bristlefern-shape'
import { MOST, NEAR_M } from './crowd'
import { castleFolk, standing } from './yards'

const folk = castleFolk()

it('leaves the road through the castle open', () => {
  for (const s of standing()) expect(Math.abs(s.x) - s.wide, `${s.x}, ${s.z}`).toBeGreaterThan(5)
  for (const p of folk) expect(Math.abs(p.x - CASTLE.x)).toBeGreaterThan(3.2)
})

it('stands nobody inside a tent, a table or a fire', () => {
  const inside = folk.filter((p) => standing().some((s) => Math.abs(p.x - CASTLE.x - s.x) < s.wide && Math.abs(CASTLE.y - p.y - s.z) < s.long))
  expect(inside).toEqual([])
  expect(folk.length).toBeGreaterThan(300)
})

it('draws everyone near enough to be seen', () => {
  const all = [...townsfolk(), ...folk]
  for (let m = CITY.from; m < CITY.to + 560; m += 20) {
    const at = m < CITY.to ? streetAt(m) : { x: CASTLE.x, y: CASTLE.y + 330 - (m - CITY.to) }
    for (let f = 0; f < FIGURES; f++) expect(all.filter((p) => p.figure === f && Math.hypot(p.x - at.x, p.y - at.y) < NEAR_M).length, `figure ${f} at ${m}`).toBeLessThanOrEqual(MOST)
  }
})
