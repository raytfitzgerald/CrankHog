import { describe, expect, it } from 'vitest'
import { CRIT_ONE_IN, CRIT_TIMES, HIT_MOST, HIT_MIDDLE, hitLuck, hitRange } from './luck'
import { replay, startMatch, playTurns, type Turn } from './match'

const team = [
  { id: 'pet.dragon', level: 50 },
  { id: 'pet.ufo', level: 50 },
  { id: 'pet.dog', level: 50 },
]

describe('how hard a hit lands', () => {
  it('averages the move’s damage, criticals included, one in about twenty', () => {
    const n = 200_000
    let sum = 0
    let crits = 0
    let outside = 0
    for (let i = 0; i < n; i++) {
      const l = hitLuck(`seed|${i}`)
      sum += l.times
      if (l.crit) crits++
      else if (Math.abs(l.times / HIT_MIDDLE - 1) > 0.1) outside++
      if (!l.crit) expect(Math.abs(l.times / HIT_MIDDLE - 1)).toBeLessThanOrEqual(HIT_MOST + 1e-9)
    }
    expect(sum / n).toBeCloseTo(1, 2)
    expect(crits / n).toBeCloseTo(1 / CRIT_ONE_IN, 2)
    // nearly every ordinary hit within a tenth either way of its middle
    expect(outside / n).toBeLessThan(0.06)
    expect(hitLuck('same').times).toBe(hitLuck('same').times)
    expect(CRIT_TIMES).toBe(1.5)
  })

  it('shows the usual range of a hit', () => {
    expect(hitRange(20)).toEqual([17, 22])
    // no ordinary hit ever lands outside the range the menu shows
    for (const d of [1, 7, 20, 63, 140, 333]) {
      const [lo, hi] = hitRange(d)
      for (let i = 0; i < 4000; i++) {
        const l = hitLuck(`range|${d}|${i}`)
        if (l.crit) continue
        const got = Math.max(1, Math.round(d * l.times))
        expect(got).toBeGreaterThanOrEqual(lo)
        expect(got).toBeLessThanOrEqual(hi)
      }
    }
    expect(hitRange(1)[0]).toBe(1)
  })

  it('lands the same hits on every replay of a bout with luck, and none in a bout from before', () => {
    const rounds: [Turn, Turn][] = Array.from({ length: 6 }, () => [
      { kind: 'move', moveId: 'push-on' },
      { kind: 'move', moveId: 'push-on' },
    ])
    const a = replay({ a: team, b: team, ranked: false }, rounds, 'bout:1')
    const b = replay({ a: team, b: team, ranked: false }, rounds, 'bout:1')
    expect(a.logs).toEqual(b.logs)
    const old = replay({ a: team, b: team, ranked: false }, rounds)
    const plain = rounds.reduce(
      (r, [ta, tb]) => {
        const x = playTurns(r.bout, ta, tb)
        return { bout: x.bout, logs: [...r.logs, x.log] }
      },
      { bout: startMatch({ a: team, b: team, ranked: false }), logs: [] as unknown[] },
    )
    expect(old.logs).toEqual(plain.logs)
    const hits = (logs: typeof a.logs) => logs.flat().flatMap((e) => (e.k === 'hit' ? [e.damage] : []))
    expect(hits(a.logs)).not.toEqual(hits(old.logs))
  })
})
