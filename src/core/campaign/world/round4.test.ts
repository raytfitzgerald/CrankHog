// The fourth playtest's fixes, held: the Fair race drawn in the light, and the story's lines that had gone stale.
import { describe, expect, it } from 'vitest'
import { actOneSummary, fadedAfter, holds, MAPS, objective, opensScene, RIDES, SCRIPTS, timesFlags, timesOff, type Beat, type Step } from './index'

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

describe('Coyle counts what happened', () => {
  const coyle = RIDES['c3.coyle']
  if (!coyle) throw new Error('no Coyle ride')
  const mid = (coyle.low + coyle.high) / 2
  const steady = (v: number, n: number) => Array.from({ length: n }, () => v)
  it('one stretch over is once', () => expect(timesOff([...steady(mid, 100), ...steady(coyle.high * 1.5, 60), ...steady(mid, 100)], coyle, 'hard')).toBe('once'))
  it('two stretches under are twice', () => {
    const s = [...steady(mid, 100), ...steady(coyle.low * 0.4, 60), ...steady(mid, 100), ...steady(coyle.low * 0.4, 60), ...steady(mid, 100)]
    expect(timesOff(s, coyle, 'easy')).toBe('twice')
  })
  it('the whole ride under is the whole way, never twice', () => expect(timesOff(steady(coyle.low * 0.4, 600), coyle, 'easy')).toBe('all'))
  it('over then under is mixed', () => {
    const f = timesFlags([...steady(coyle.high * 1.5, 300), ...steady(coyle.low * 0.4, 300)], coyle)
    expect(f).toContain('c3.coyle.mixed')
  })
  it('a steady ride has no count', () => expect(timesFlags(steady(mid, 300), coyle)).toEqual([]))
  it('no line says Twice unless the count is twice', () => {
    const twice = JSON.stringify([SCRIPTS['c3.coyle.done'], SCRIPTS['c3.coyle.retry']]).split('Twice').length - 1
    expect(twice).toBe(2) // ahead twice, behind twice: each only under its own count
    expect(actOneSummary(new Set(['c3.coyle', 'c3.coyle.under', 'c3.coyle.behind.all'])).lines.join(' ')).toContain('the whole way round')
  })
})

describe('the story moves on', () => {
  it('the last km lost by a few lengths has its own line, not Well ridden', () => {
    const s = JSON.stringify(SCRIPTS['c3-fair.after'])
    expect(s).toContain('Next year.')
  })
  it('the lane ridden too easy has its own line', () => expect(JSON.stringify(SCRIPTS['c2.lane.done'])).toContain('c2.lane.under'))
  it('Bramblecross points home once the pear is had', () => {
    expect(objective(new Set(['c1.awake', 'c1.told', 'c1.haul', 'c1.pear.eaten']), 'bramblecross.bridge')).toContain('Home')
    expect(objective(new Set(['c1.awake', 'c1.told', 'c1.haul']), 'bramblecross.bridge')).toContain('Ned')
  })
  it('the far rows choice says the ride in the brief', () => expect(JSON.stringify(SCRIPTS)).toContain('Carry beans to the barn (six runs, 7 min, 60 to 120 %)'))
  it('the yard gate holds until Marjoram has had her word', () => {
    const t = (MAPS['lowfield.yard']?.triggers ?? []).find((x) => x.script === 'c3.gate.packet')
    expect(t && holds(new Set(['c3', 'c3-fair.done']), t.when)).toBe(true)
    expect(t && holds(new Set(['c3', 'c3-fair.done', 'c3.packet']), t.when)).toBe(false)
  })
  it('the Fair-evening bed says it is the bed before the warning', () => expect(SCRIPTS['c4.warn']?.[0]).toEqual(expect.objectContaining({ narrate: expect.stringContaining('Your bed') })))
  it('the road out never counts past the tenth day', () => {
    const s = JSON.stringify(SCRIPTS['c4.bike'])
    expect(s).toContain('c4.ny.3')
    expect(SCRIPTS['c4.bike.ny.3']).toBeDefined()
  })
  it('the new chapters and the night open scenes of their own, saved as they start', () => {
    for (const id of ['c2.open', 'c3.open', 'c4.open', 'c4.night']) expect(opensScene(SCRIPTS[id] ?? []), id).toBe(true)
    expect(opensScene(SCRIPTS['c1.bed.sleep'] ?? [])).toBe(false)
  })
  it('every second line belongs to a line', () => {
    for (const id of Object.keys(SCRIPTS).filter((k) => k.endsWith('.twice'))) expect(SCRIPTS[id.slice(0, -6)], id).toBeDefined()
  })
})
