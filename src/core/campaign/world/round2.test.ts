// The second playtest's fixes, held: choices that ask first and say no, ride lines that judge the riding, the minutes
// really ridden, saves that keep a scene's cast, where-next lines that know where Loin is, and the evenings.
import { describe, expect, it } from 'vitest'
import { loinMoves } from '../story'
import {
  actOneSummary, cancelOf, holds, judge, linesBetween, MAPS, mapSize, npcsShown, objective, readSave, riddenSeconds, RIDES, SCRIPTS,
  tileAt, timeOfDay, withRidden, withRoadOut, type Step,
} from './index'

function need<T>(v: T | undefined, what: string): T {
  if (v === undefined) throw new Error(`missing ${what}`)
  return v
}

/** Every choice in every script, with its script's id. */
function choices(): { id: string; step: Extract<Step, { choice: readonly string[] }> }[] {
  const out: { id: string; step: Extract<Step, { choice: readonly string[] }> }[] = []
  const walk = (id: string, steps: readonly Step[]) => {
    for (const s of steps) {
      if ('choice' in s) { out.push({ id, step: s }); s.then.forEach((t) => walk(id, t)) }
      if ('if' in s) { walk(id, s.then); if (s.else) walk(id, s.else) }
    }
  }
  for (const [id, steps] of Object.entries(SCRIPTS)) walk(id, steps)
  return out
}

/** Every line of text in every script. */
function texts(): string[] {
  const out: string[] = []
  const walk = (steps: readonly Step[]) => {
    for (const s of steps) {
      if ('say' in s) out.push(s.text)
      if ('narrate' in s) out.push(s.narrate)
      if ('choice' in s) { out.push(...s.choice); s.then.forEach(walk) }
      if ('if' in s) { walk(s.then); if (s.else) walk(s.else) }
    }
  }
  Object.values(SCRIPTS).forEach(walk)
  for (const r of Object.values(RIDES)) out.push(r.title, r.brief, ...r.lines.map((l) => l.text), r.goodLine.text)
  return out
}

describe('choices', () => {
  it('say no with the cancel key: their own, else a last option that says no, else not at all', () => {
    expect(cancelOf({ choice: ['Ride', 'Not yet'] })).toBe(1)
    expect(cancelOf({ choice: ['Take it', 'Let her have it'], cancel: null })).toBeNull()
    expect(cancelOf({ choice: ['Stay up', 'Sit down'], cancel: 0 })).toBe(0)
    expect(cancelOf({ choice: ['Every day.', 'No?'] })).toBeNull()
  })
  it('start and cancel on options they have', () => {
    for (const { id, step } of choices()) {
      expect(step.then.length, id).toBe(step.choice.length)
      const c = cancelOf(step)
      if (c !== null) expect(c, id).toBeLessThan(step.choice.length)
      expect(step.start ?? 0, id).toBeLessThan(step.choice.length)
    }
  })
  it('start the content warning on Not yet, and let the cancel key keep it there', () => {
    const warn = need(choices().find((c) => c.id === 'c4.warn'), 'c4.warn')
    expect(warn.step.choice[warn.step.start ?? 0]).toBe('Not yet')
    expect(cancelOf(warn.step)).toBe(1)
  })
  it('ask a second time in a line, not the whole speech again', () => {
    for (const id of ['c2.tusker.lane.again', 'c2.hester.race.again', 'c2.badger.again', 'c3.coyle.again', 'c4.tusker.again']) {
      const s = need(SCRIPTS[id], id)
      expect(s.filter((x) => 'say' in x || 'narrate' in x).length, id).toBeLessThanOrEqual(2)
    }
  })
})

describe('the words', () => {
  it('have no em dashes', () => {
    for (const t of texts()) expect(t.includes('\u2014'), t).toBe(false)
  })
})

describe('ride lines', () => {
  const beans = need(RIDES['c1.beans'], 'c1.beans')
  it('judge the last half minute: in the band, too hard or too easy', () => {
    expect(judge(Array(30).fill((beans.low + beans.high) / 2), beans)).toBe('in')
    expect(judge(Array(30).fill(beans.high + 0.3), beans)).toBe('hard')
    expect(judge(Array(30).fill(beans.low - 0.3), beans)).toBe('easy')
    expect(judge([], beans)).toBe('in')
  })
  it('say what fits how it was ridden, one line where there are several', () => {
    const pairs = new Map<number, number>()
    for (const l of beans.lines) if (l.when) pairs.set(l.at, (pairs.get(l.at) ?? 0) + 1)
    expect([...pairs.values()].some((n) => n > 1)).toBe(true)
    for (const samples of [Array(30).fill(beans.high + 0.3), Array(30).fill(beans.low - 0.3), Array(30).fill((beans.low + beans.high) / 2)]) {
      const said = linesBetween(beans, 0, 1, samples)
      const at = new Map<number, number>()
      for (const l of said) if (l.when) at.set(l.at, (at.get(l.at) ?? 0) + 1)
      for (const n of at.values()) expect(n).toBe(1)
    }
  })
  it('keep a line for the story flags it needs', () => {
    const coyle = need(RIDES['c3.coyle'], 'c3.coyle')
    const withPip = linesBetween(coyle, 0, 1, [], new Set(['pip'])).map((l) => l.text)
    const without = linesBetween(coyle, 0, 1, [], new Set()).map((l) => l.text)
    expect(withPip.length).toBeGreaterThan(without.length)
  })
  it('put the collector ahead, hat in hand', () => {
    const road = need(RIDES['c2.road'], 'c2.road')
    expect(road.ghostAt).toBe('ahead')
    expect(road.ghost).toBe('collector.bare')
  })
})

describe('what was ridden', () => {
  it('adds up, in whole minutes, with the road out as long as it was', () => {
    let f = withRidden(new Set(), 45 * 60)
    f.add('c1.haul')
    f = withRidden(f, 30)
    expect(riddenSeconds(f)).toBe(45 * 60 + 30)
    f = withRoadOut(withRidden(f, 16 * 60, 42), 16 * 60)
    f.add('c4.road')
    const card = actOneSummary(f)
    expect(Number.isInteger(card.minutes)).toBe(true)
    expect(card.minutes).toBe(62)
    expect(card.fury).toBe(42)
    expect(card.lines).toContain('The road out: 16 minutes. Pip went with you.')
  })
  it('counts an old save, from before it was kept, as each ride written, and goes on from there', () => {
    const haul = need(RIDES['c1.haul'], 'haul').minutes
    expect(actOneSummary(new Set(['c1.haul'])).minutes).toBe(Math.round(haul))
    expect(riddenSeconds(withRidden(new Set(['c1.haul']), 60))).toBe(haul * 60 + 60)
  })
})

describe('saves', () => {
  const s = { v: 1, chapter: 2, map: 'lowfield.lane', x: 11, y: 17, dir: 'down', flags: ['c2', 'c2.lane'], at: 5 }
  it('keep the scene\u2019s cast with a scene to resume', () => {
    const cast = [{ id: 'tusker.bend', x: 11, y: 18, dir: 'up' }]
    expect(readSave({ ...s, resume: 'c2.lane.done', cast })?.cast).toEqual(cast)
    expect(readSave({ ...s, cast })?.cast).toBeUndefined()
    expect(readSave({ ...s, resume: 'c2.lane.done', cast: [{ id: 3 }] })?.cast).toEqual([])
  })
})

describe('where next', () => {
  it('never sends Loin where he is standing', () => {
    const fair = new Set(['c3', 'c3.letter'])
    expect(objective(fair, 'lowfield.lane')).toMatch(/green/)
    expect(objective(fair, 'lowfield.green')).toMatch(/Ebb/)
    const barn = new Set(['c3', 'c3.letter', 'c3-fair.done'])
    expect(objective(barn, 'lowfield.barn')).not.toMatch(/in the barn/)
  })
})

describe('the time of day', () => {
  it('goes gold on the first evening and after the Fair, and dark at night', () => {
    expect(timeOfDay(new Set(['c1.slice']))).toBe('dusk')
    expect(timeOfDay(new Set(['c1.slice', 'c2']))).toBe('day')
    expect(timeOfDay(new Set(['dusk']))).toBe('dusk')
    expect(timeOfDay(new Set(['night', 'dusk']))).toBe('night')
  })
  it('keeps the first evening\u2019s house lines to the first evening', () => {
    const house = need(MAPS['lowfield.house'], 'house')
    const stove = need(house.things?.find((t) => t.x === 10 && t.y === 1), 'stove')
    const said = (flags: string[]) => stove.talk.find((r) => holds(new Set(flags), r.when))?.script
    expect(said(['c1.slice'])).toBe('c1.stove.evening')
    expect(said(['c1.slice', 'c2'])).not.toBe('c1.stove.evening')
    expect(said(['c1.slice', 'c2', 'c3', 'c3-fair.done'])).toBe('c3.stove.evening')
    expect(said(['c1.slice', 'c2', 'c3', 'c3-fair.done', 'c4'])).toBe('c4.stove.night')
  })
})

describe('the maps', () => {
  it('answer at every walkable edge of the bridge', () => {
    const bridge = need(MAPS['bramblecross.bridge'], 'bridge')
    const { w, h } = mapSize(bridge)
    const flags = new Set(['c1.awake', 'c1.told', 'c1.haul'])
    for (const x of [0, w - 1]) for (let y = 0; y < h; y++) {
      if (!tileAt(bridge, x, y)?.walk) continue
      const answers = (bridge.triggers ?? []).some((t) => t.x === x && t.y === y && holds(flags, t.when)) || bridge.warps.some((wp) => wp.x === x && wp.y === y)
      expect(answers, `${x},${y}`).toBe(true)
    }
  })
  it('draw both twins', () => {
    const green = need(MAPS['lowfield.green'], 'green')
    const who = npcsShown(green, new Set(['c2'])).map((n) => n.who)
    expect(who).toEqual(expect.arrayContaining(['tam', 'tibb']))
  })
  it('leave the green\u2019s doors free to be read', () => {
    const green = need(MAPS['lowfield.green'], 'green')
    for (const flags of [['c2'], ['c3', 'c3.letter'], ['c4', 'c4.dawn']]) {
      const at = new Set(npcsShown(green, new Set(flags)).map((n) => `${n.x},${n.y}`))
      for (const door of ['5,4', '12,4', '20,4']) expect(at.has(door), `${flags.join(' ')} ${door}`).toBe(false)
    }
  })
})

describe('Bean Carry', () => {
  it('rides clean over a wider band once the far rows were picked fast', () => {
    const plain = need(loinMoves(new Set(['c1.haul'])).find((m) => m.id === 'bean-carry'), 'plain')
    const sharp = need(loinMoves(new Set(['c1.haul', 'c1.beans.fast'])).find((m) => m.id === 'bean-carry'), 'sharp')
    expect(sharp.lo).toBeLessThan(plain.lo)
    expect(sharp.hi ?? 0).toBeGreaterThan(plain.hi ?? 0)
  })
})
