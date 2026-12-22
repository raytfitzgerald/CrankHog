import { describe, expect, it } from 'vitest'
import { call, next, SCRIPTS, start } from '@core/campaign'
import { ACT_IDS, ACT_ORDER } from './art/night-stage'

/** Every act and stage the story names, in the order the scripts hold them. */
function named(): { acts: string[]; ats: string[]; stages: (string | null)[] } {
  const out = { acts: [] as string[], ats: [] as string[], stages: [] as (string | null)[] }
  const walk = (x: unknown): void => {
    if (Array.isArray(x)) x.forEach(walk)
    else if (x && typeof x === 'object') {
      const o = x as { act?: unknown; stage?: unknown; at?: unknown }
      if (typeof o.act === 'string') out.acts.push(o.act)
      if ('stage' in o && (typeof o.stage === 'string' || o.stage === null)) {
        out.stages.push(o.stage)
        if (typeof o.at === 'string') out.ats.push(o.at)
      }
      Object.values(x).forEach(walk)
    }
  }
  walk(SCRIPTS)
  return out
}

describe('the night on the stage', () => {
  it('has every act the story plays, in the story\u2019s order, and no other', () => {
    const { acts } = named()
    expect([...ACT_ORDER].sort()).toEqual([...ACT_IDS].sort())
    expect(new Set(acts)).toEqual(new Set(ACT_ORDER))
    expect(acts.length).toBe(ACT_ORDER.length)
    // played through, the night does them in the order a reload rebuilds them
    const played: string[] = []
    let run = start(SCRIPTS['c4.night'] ?? [], new Set(['c4', 'night', 'c4.lights', 'c4.hester.in', 'c4.full']))
    for (let guard = 0; guard < 3000; guard++) {
      const { run: on, beat } = next(run)
      run = on
      if (beat.kind === 'done') break
      if (beat.kind === 'act') played.push(beat.id)
      if (beat.kind === 'run') run = call(run, SCRIPTS[beat.script] ?? [])
    }
    expect(played).toEqual(ACT_ORDER)
  })

  it('rebuilds a reload only from acts it knows', () => {
    const { ats, stages } = named()
    expect(ats.length).toBeGreaterThanOrEqual(3)
    for (const at of ats) expect(ACT_ORDER).toContain(at)
    expect(stages.filter((s) => s !== null && s !== 'c4.barn')).toEqual([])
    expect(stages).toContain(null)
  })
})
