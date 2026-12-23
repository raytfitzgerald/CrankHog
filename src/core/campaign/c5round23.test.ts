// Round 23: the full night gets a checkpoint at the iron, so a reload there never plays the Barnaby section again;
// Barnaby's kill and his run to the river are two acts, each with its own line; and at dawn Loin sits in the yard
// beside them under the sheet from the line until the cart has been.
import { describe, expect, it } from 'vitest'
import { call, holds, MAPS, next, SCRIPTS, start, tileAt, type Beat } from '.'

const FULL = new Set(['c4', 'night', 'c4.lights', 'c4.hester.in', 'c4.full'])

/** Every beat a script plays, following the scripts it runs, with the flags it sets as it goes. */
function beats(id: string, flags: ReadonlySet<string>): Beat[] {
  const out: Beat[] = []
  let run = start(SCRIPTS[id] ?? [], new Set(flags))
  for (let guard = 0; guard < 3000; guard++) {
    const { run: on, beat } = next(run)
    run = on
    if (beat.kind === 'done') break
    out.push(beat)
    if (beat.kind === 'run') run = call(run, SCRIPTS[beat.script] ?? [])
  }
  return out
}

describe('round 23: a checkpoint at the iron', () => {
  it('adds c4.night.iron, a checkpoint that rebuilds the barn from the river and plays the iron first', () => {
    const sc = SCRIPTS['c4.night.iron']
    expect(sc).toBeDefined()
    expect(sc?.[0]).toEqual({ checkpoint: true })
    const bs = beats('c4.night.iron', FULL)
    const stage = bs.find((b) => b.kind === 'stage') as { at?: string } | undefined
    expect(stage?.at).toBe('river.after')
    const acts = bs.filter((b) => b.kind === 'act').map((b) => (b as { id: string }).id)
    // (round 25: the walk in to the forge is an act of its own, before the iron)
    // (round 26: and the aftermath of the press, after the line that tells it)
    expect(acts.slice(0, 5)).toEqual(['iron.walk', 'iron', 'iron.hold', 'branded', 'handkerchief'])
    // and it runs on to the end of the night, which it never skips
    expect(bs.some((b) => b.kind === 'run' && b.script === 'c4.night.end')).toBe(true)
  })

  it('keeps every checkpoint there was', () => {
    for (const id of ['c4.night.barn', 'c4.night.tusker', 'c4.night.hours', 'c4.night.hester', 'c4.night.barnaby', 'c4.night.end', 'c4.dawn']) {
      expect(JSON.stringify(SCRIPTS[id]).includes('"checkpoint":true'), id).toBe(true)
    }
  })

  it('runs the full Barnaby section into the iron, and the short one straight to the end', () => {
    const full = beats('c4.night.barnaby', FULL)
    expect(full.some((b) => b.kind === 'run' && b.script === 'c4.night.iron')).toBe(true)
    const short = beats('c4.night.barnaby', new Set(['c4', 'night', 'c4.lights', 'c4.hester.in']))
    expect(short.some((b) => b.kind === 'run' && b.script === 'c4.night.iron')).toBe(false)
    expect(short.some((b) => b.kind === 'run' && b.script === 'c4.night.end')).toBe(true)
  })
})

describe('round 23: Barnaby\u2019s kill and his run, each with its line', () => {
  it('plays the plough kill with its line, then the fight to the river with its own', () => {
    const bs = beats('c4.night.barnaby', FULL)
    const at = (id: string) => bs.findIndex((b) => b.kind === 'act' && b.id === id)
    const lineAfter = (i: number) => bs.slice(i + 1).find((b) => b.kind === 'narrate' || b.kind === 'say') as { text: string } | undefined
    expect(at('barnaby.free')).toBeGreaterThan(-1)
    expect(at('barnaby.fights')).toBeGreaterThan(at('barnaby.free'))
    expect(lineAfter(at('barnaby.free'))?.text).toMatch(/kills one of them with it/)
    expect(lineAfter(at('barnaby.fights'))?.text).toMatch(/all the way down the yard/)
  })
})

describe('round 23: dawn in the yard', () => {
  const yard = MAPS['lowfield.yard']!
  const decor = (flags: string[]) => (yard.decor ?? []).filter((d) => holds(new Set(flags), d.when))

  it('lays them under the sheet beside Loin while the cart is coming, and hangs the sheet back after', () => {
    const under = decor(['c4', 'c4.dawn', 'c4.dawn.sheet']).map((d) => d.who)
    expect(under).toContain('sheet.over')
    expect(under).toContain('sheet.over.end')
    expect(under).not.toContain('sheet')
    const after = decor(['c4', 'c4.dawn']).map((d) => d.who)
    expect(after).toContain('sheet')
    expect(after).not.toContain('sheet.over')
    // on open grass, beside where Loin sits (12, 9), with no one else standing there
    for (const d of decor(['c4', 'c4.dawn', 'c4.dawn.sheet']).filter((d) => d.who.startsWith('sheet.over'))) {
      expect(tileAt(yard, d.x, d.y)?.walk, `${d.x},${d.y}`).toBe(true)
      expect(d.y).toBe(9)
      expect(Math.abs(d.x - 12)).toBeLessThanOrEqual(2)
    }
  })

  it('sets the sheet as the yard comes up and takes it off over the dark before the funeral', () => {
    // the morning runs on into the yard's own script (its checkpoint, so a reload there starts in the yard); the box's
    // version of it (the shorter night's), with each `if` on c4.full taken as it plays without it
    const pick = (sc: readonly Record<string, unknown>[], full: boolean): Record<string, unknown>[] =>
      sc.flatMap((b) => ('if' in b ? pick(((full ? b.then : b.else) ?? []) as Record<string, unknown>[], full) : [b]))
    const both = [...(SCRIPTS['c4.dawn'] ?? []), ...(SCRIPTS['c4.dawn.yard'] ?? []), ...(SCRIPTS['c4.dawn.graves'] ?? [])] as readonly Record<string, unknown>[]
    const sc = pick(both, false)
    const set = sc.findIndex((b) => b.set === 'c4.dawn.sheet')
    const warp = sc.findIndex((b) => 'warp' in b)
    const unset = sc.findIndex((b) => b.unset === 'c4.dawn.sheet')
    const funeral = sc.findIndex((b) => typeof b.narrate === 'string' && /buries them/.test(b.narrate))
    expect(set).toBeGreaterThan(-1)
    expect(set).toBeLessThan(warp)
    expect(unset).toBeGreaterThan(warp)
    expect(unset).toBeLessThan(funeral)
    // over the dark: the fade out comes before the sheet goes
    expect(sc.slice(warp, unset).some((b) => b.fade === 'out')).toBe(true)
    const w = { to: sc[warp]!.warp }
    expect(w.to).toEqual({ map: 'lowfield.yard', x: 12, y: 9, dir: 'right' })
    // (film round 6) in the film the sheet is on through the dawn and the yard, off at the burial, and the yard comes
    // up as the game's own only after it
    const film = pick(both, true)
    const at = (pred: (b: Record<string, unknown>) => boolean) => film.findIndex(pred)
    const fSet = at((b) => b.set === 'c4.dawn.sheet'), fUnset = at((b) => b.unset === 'c4.dawn.sheet')
    const fYard = at((b) => b.act === 'dawn.yard'), fGraves = at((b) => b.act === 'dawn.graves')
    const fFuneral = at((b) => typeof b.narrate === 'string' && /buries them/.test(b.narrate))
    const fWarp = film.findLastIndex((b) => 'warp' in b)
    expect(fSet).toBeLessThan(at((b) => b.act === 'dawn'))
    expect(fUnset).toBeGreaterThan(fYard)
    expect(fUnset).toBeLessThan(fGraves)
    expect(fGraves).toBeLessThan(fFuneral)
    expect(fWarp).toBeGreaterThan(fFuneral)
    // (film round 7) facing down the yard, away from Pip, so a Z still coming from the film opens nothing
    expect(film[fWarp]!.warp).toEqual({ map: 'lowfield.yard', x: 12, y: 9, dir: 'down' })
    expect(film.slice(fFuneral, fWarp).some((b) => b.fade === 'out')).toBe(true)
  })
})

describe('round 23: the words', () => {
  it('has no em dash in any script', () => {
    expect(JSON.stringify(SCRIPTS).includes('\u2014')).toBe(false)
  })
})
