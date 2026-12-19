// The fourth playtest's fixes, held: the Fair race drawn in the light, and the story's lines that had gone stale.
import { describe, expect, it } from 'vitest'
import { fadedAfter, SCRIPTS, type Beat, type Step } from './index'

/** The beat a step makes, for the fade's sake (only the kinds the fade cares about). */
function beatOf(s: Step): Beat | null {
  if ('fade' in s) return { kind: 'fade', to: s.fade }
  if ('ride' in s) return { kind: 'ride', ride: s.ride }
  if ('fight' in s) return { kind: 'fight', fight: s.fight, phase: s.phase ?? 2 }
  return null
}

describe('no ride or fight is drawn under a held fade', () => {
  it('every ride and fight in every script starts in the light', () => {
    const dark: string[] = []
    // walks every branch, carrying whether the screen is faded out; returns that at the end
    const walk = (id: string, steps: readonly Step[], faded: boolean, depth: number): boolean => {
      for (const s of steps) {
        const b = beatOf(s)
        if (b) {
          faded = fadedAfter(b, faded)
          if ((b.kind === 'ride' || b.kind === 'fight') && faded) dark.push(id)
        }
        if ('chapter' in s) faded = false
        if ('run' in s && depth < 4) { const sc = SCRIPTS[s.run]; if (sc) faded = walk(`${id}>${s.run}`, sc, faded, depth + 1) }
        if ('choice' in s) faded = s.then.map((t) => walk(id, t, faded, depth)).some(Boolean)
        if ('if' in s) { const a = walk(id, s.then, faded, depth); const b2 = s.else ? walk(id, s.else, faded, depth) : faded; faded = a || b2 }
      }
      return faded
    }
    for (const [id, steps] of Object.entries(SCRIPTS)) walk(id, steps, false, 0)
    expect(dark).toEqual([])
  })
  it('the Fair still goes dark for its narration first', () => {
    for (const id of ['c3-fair.p1', 'c3.start.done', 'c3.hill.done']) expect(SCRIPTS[id]).toContainEqual({ fade: 'out' })
  })
  it('a ride or a fight lifts the fade; a line does not', () => {
    expect(fadedAfter({ kind: 'ride', ride: 'c3.start' }, true)).toBe(false)
    expect(fadedAfter({ kind: 'fight', fight: 'c3-fair', phase: 2 }, true)).toBe(false)
    expect(fadedAfter({ kind: 'narrate', text: 'x' }, true)).toBe(true)
    expect(fadedAfter({ kind: 'fade', to: 'out' }, false)).toBe(true)
  })
})
