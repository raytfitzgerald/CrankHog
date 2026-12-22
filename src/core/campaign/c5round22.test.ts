// Round 22: the full night has one more checkpoint after Tusker is hung (and one at his death's start), the old ones
// still load where they did, nothing waits long without a line, and the road ahead on the haul never says level with
// the grade box on a climb.
import { describe, expect, it } from 'vitest'
import { call, next, SCRIPTS, start } from '.'
import { riseWords } from './world/ride-road'

const FULL = new Set(['c4', 'night', 'c4.lights', 'c4.hester.in', 'c4.full'])

/** What a checkpoint script plays first: its stage, and whether it's a checkpoint at all. */
function opens(id: string): { checkpoint: boolean; at?: string } {
  const sc = SCRIPTS[id] ?? []
  let run = start(sc, FULL)
  let checkpoint = false
  for (let guard = 0; guard < 50; guard++) {
    const { run: on, beat } = next(run)
    run = on
    if (beat.kind === 'done') break
    if (beat.kind === 'checkpoint') checkpoint = true
    if (beat.kind === 'run') run = call(run, SCRIPTS[beat.script] ?? [])
    if (beat.kind === 'stage') return { checkpoint, at: (beat as { at?: string }).at }
  }
  return { checkpoint }
}

describe('round 22: the night\u2019s checkpoints', () => {
  it('keeps every checkpoint there was, and adds two', () => {
    for (const id of ['c4.night.barn', 'c4.night.hours', 'c4.night.barnaby', 'c4.night.end', 'c4.dawn', 'c4.night.tusker', 'c4.night.hester']) {
      expect(SCRIPTS[id], id).toBeDefined()
      expect(JSON.stringify(SCRIPTS[id]).includes('"checkpoint":true'), id).toBe(true)
    }
  })

  it('rebuilds the stage where each new checkpoint starts', () => {
    expect(opens('c4.night.tusker').at).toBe('nod')
    expect(opens('c4.night.hester').at).toBe('marjoram.hook')
    // and after Tusker is hung, the hours start with him opened on his hook
    expect(opens('c4.night.hours').at).toBe('tusker.open')
  })

  it('writes no em dash anywhere in the night', () => {
    for (const id of Object.keys(SCRIPTS).filter((k) => k.startsWith('c4.'))) expect(JSON.stringify(SCRIPTS[id])).not.toMatch(/\u2014/)
  })
})

describe('round 22: the road ahead is honest', () => {
  it('says rolling where the road climbs and drops back, never level', () => {
    expect(riseWords(0.1, true, 'finish', { upM: 3.4 })).toBe('Rolling to the finish')
    expect(riseWords(0.1, false, null, { upM: 4 })).toBe('Rolling for 2 km')
    expect(riseWords(0, true, 'finish', { upM: 0 })).toBe('Level to the finish')
  })

  it('says the finish at the finish, whatever the grade', () => {
    expect(riseWords(0, true, 'finish', { upM: 0, leftM: 3 })).toBe('The finish')
    expect(riseWords(3.4, true, 'finish', { upM: 3.4, leftM: 120 })).toBe('+11 ft to the finish')
  })
})
