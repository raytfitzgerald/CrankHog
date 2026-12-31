import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { courseFromData, type JourneyData } from '@core/journeys/course'
import { countryOf, pathAt, roadPath } from '@core/nature'
import { decodeRock, Places } from '@core/nature/rustback'
import { SANDWALK_FROM_M, SANDWALK_TO_M, type SandwalkState } from '@core/nature/rustback/sandwalk'
import { sampleAt } from '@core/routes/lookup'
import { GiantMoves } from '@renderer/features/journeys/nature/rustback/giant-moves'
import { describe, expect, it } from 'vitest'

const RENDERER = join(__dirname, '../../src/renderer/src')
const course = courseFromData(JSON.parse(readFileSync(join(RENDERER, 'journeys/data/rustback-canyon.json'), 'utf8')) as JourneyData)
const path = roadPath(countryOf('rustback-canyon')!, course.route.points, course.lengthM, (m) => sampleAt(course.route.profile, m).ele)
const places = new Places(decodeRock(gunzipSync(readFileSync(join(RENDERER, 'features/journeys/nature/rustback-canyon.rock')))))
const road = Array.from({ length: 1200 }, (_, i) => pathAt(path, SANDWALK_FROM_M - 200 + i * 4))
const toRoad = (x: number, y: number): number => Math.min(...road.map((p) => Math.hypot(p.x - x, p.y - y)))

/** Its body, mouth to tail, and how far the heap over it spreads, both times its size, m. */
const LONG = 3.1
const HEAP = 0.42
const DT = 0.1

interface Seen {
  m: number
  t: number
  ahead: number
}

/** Rides the dunes at `mps`, and calls back with each half second it can be seen. */
function ride(mps: number, near: (m: number) => { state: SandwalkState; near: number }, seen: (g: GiantMoves, s: Seen) => void, still = false): void {
  const g = new GiantMoves(path)
  let n = 0
  for (let m = SANDWALK_FROM_M; m < SANDWALK_TO_M; m += mps * DT) {
    g.update(m, near(m), still ? 5 : n * DT, still ? 0 : DT)
    const p = pathAt(path, m)
    const [x, y] = g.behind(0)
    if (g.shown && n % 5 === 0) seen(g, { m, t: n * DT, ahead: (x - p.x) * Math.sin(p.heading) + (y - p.y) * Math.cos(p.heading) })
    n++
  }
}

describe('the giant worm in the dunes', () => {
  it.each([
    [4, 0],
    [9, 0.5],
    [9, 1],
    [16, 1],
  ])('at %s m/s and nearness %s, keeps up beside the road, off it and clear of the rock', (mps, near) => {
    let [least, rock, count] = [Infinity, 0, 0]
    const aheads: number[] = []
    ride(mps, () => ({ state: 'crossing', near }), (g, s) => {
      count++
      if (s.t > 15) aheads.push(s.ahead)
      for (let d = 0; d <= LONG * g.size; d += 4) {
        const [x, y] = g.behind(d)
        least = Math.min(least, toRoad(x, y) - HEAP * g.size)
        if (places.inRock(x, y, 0)) rock++
      }
    })
    if (process.env.SAY) process.stderr.write(JSON.stringify({ mps, near, least, rock, count, lo: Math.min(...aheads), hi: Math.max(...aheads) }) + '\n')
    expect(least).toBeGreaterThan(4)
    expect(rock).toBe(0)
    expect(Math.min(...aheads)).toBeGreaterThan(15)
    expect(Math.max(...aheads)).toBeLessThan(120)
  })

  it.each([3, 9, 16])('comes up in front of a rider it has at %s m/s, once, and is gone when they have passed', (mps) => {
    const at = SANDWALK_FROM_M + 1500
    const reared: Seen[] = []
    let least = Infinity
    ride(mps, (m) => (m < at ? { state: 'crossing', near: 0.9 } : { state: 'caught', near: 1 }), (g, s) => {
      if (s.m < at || g.rear < 1) return
      if (g.open > 0.9) reared.push(s)
      least = Math.min(least, toRoad(...(g.behind(0).slice(0, 2) as [number, number])))
    })
    expect(reared.length).toBeGreaterThan(0)
    expect(reared[0]!.ahead).toBeGreaterThan(12)
    expect(reared.at(-1)!.m).toBeLessThan(at + 150)
    expect(least).toBeGreaterThan(5)
  })

  it('stands still under Reduce Motion, somewhere new as the rider goes by', () => {
    const where = new Set<string>()
    ride(9, () => ({ state: 'crossing', near: 0.5 }), (g) => where.add(g.behind(0).slice(0, 2).map(Math.round).join()), true)
    expect(where.size).toBeGreaterThan(15)
    expect(where.size).toBeLessThan(45)
  })

  it('is never there on any other ride', () => {
    let seen = 0
    ride(9, () => ({ state: 'away', near: 0 }), () => seen++)
    expect(seen).toBe(0)
  })
})
