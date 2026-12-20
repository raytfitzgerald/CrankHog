// Chapter 5, after the sixth round of playtests: every exit lands Loin far enough in that Gristle comes in behind him
// fully on screen, the door guard off the step and sat down before the line says so, Fell's bed line wherever Loin
// stands, Hollis's morning news on a first meeting, and second lines for Ned and Ama in the morning.
import { describe, expect, it } from 'vitest'
import { answer, call, MAPS, next, pick, SCRIPTS, start, type Run, type Step } from './world'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c3', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const TOWN = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.unclipped', 'c5.choice', 'gristle']
const LEDGERS = [...TOWN, 'c5-counting-house.won', 'c5.fell', 'c5.fell.told', 'c5.shelf.any', 'c5.shelf.halden', 'c5.shelf.pan', 'c5.shelf.sawtooth', 'c5.shelf.valley', 'c5.ledgers']
const STEW = [...LEDGERS, 'c5.stew']
const MORNING = [...STEW, 'c5.done']
const EM_DASH = /\u2014/

function lines(id: string, flags: Set<string>): string[] {
  const out: string[] = []
  let run: Run = start(SCRIPTS[id]!, flags)
  for (let i = 0; i < 300; i++) {
    const r = next(run)
    run = r.run
    for (const f of [...flags]) if (!run.flags.has(f)) flags.delete(f)
    for (const f of run.flags) flags.add(f)
    const b = r.beat
    if (b.kind === 'done') return out
    if (b.kind === 'say' || b.kind === 'narrate') out.push(b.text)
    if (b.kind === 'choice') run = answer(run, 0)
    if (b.kind === 'run') run = call(run, SCRIPTS[b.script]!)
  }
  throw new Error(`${id} never ends`)
}
const said = (id: string, flags: Iterable<string>) => lines(id, new Set(flags)).join(' ')
const npc = (map: string, id: string) => MAPS[map]!.npcs.find((n) => n.id === id)!
const walk = (map: string, x: number, y: number) => {
  const m = MAPS[map]!
  return !!m.legend[m.rows[y]![x]!]?.walk
}
const exitTile = (map: string, x: number, y: number) => {
  const m = MAPS[map]!
  return m.warps.some((w) => w.x === x && w.y === y) || (m.triggers ?? []).some((t) => t.x === x && t.y === y)
}

describe('Chapter 5 round 6: Gristle comes in fully on screen at every exit', () => {
  // the tile two back from where Loin lands, the way he came, is Gristle's: open ground, never an exit, never the edge
  const back = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] } as const
  const landings = (): { map: string; x: number; y: number; dir: keyof typeof back }[] => {
    const out: { map: string; x: number; y: number; dir: keyof typeof back }[] = []
    for (const id of ['bramblecross.town', 'bramblecross.ditch', 'bramblecross.counting', 'bramblecross.inn']) {
      for (const w of MAPS[id]!.warps) out.push({ map: w.to.map, x: w.to.x, y: w.to.y, dir: (w.to.dir ?? 'down') as keyof typeof back })
    }
    const cross = SCRIPTS['c5.to.town']!.find((b) => 'warp' in b) as Extract<Step, { warp: unknown }>
    out.push({ map: cross.warp.map, x: cross.warp.x, y: cross.warp.y, dir: (cross.warp.dir ?? 'down') as keyof typeof back })
    return out
  }
  it('each landing has two clear tiles behind it, away from the map edge (the inn excepted: one, and its corner)', () => {
    for (const l of landings()) {
      const [dx, dy] = back[l.dir]
      const m = MAPS[l.map]!
      const w = m.rows[0]!.length, h = m.rows.length
      const a = [l.x + dx, l.y + dy] as const, b = [l.x + 2 * dx, l.y + 2 * dy] as const
      expect(walk(l.map, a[0], a[1]), `${l.map} ${l.x},${l.y}`).toBe(true)
      if (l.map === 'bramblecross.inn') { expect(walk(l.map, l.x + 1, l.y + 1)).toBe(true); continue }
      expect(walk(l.map, b[0], b[1]) && !exitTile(l.map, b[0], b[1]), `${l.map} ${l.x},${l.y}`).toBe(true)
      expect(b[0] > 0 && b[1] > 0 && b[0] < w - 1 && b[1] < h - 1, `${l.map} ${l.x},${l.y}`).toBe(true)
    }
  })
  it('town to bridge, town to ditch and ditch to town land three steps in', () => {
    const to = (from: string, map: string) => MAPS[from]!.warps.filter((w) => w.to.map === map).map((w) => [w.to.x, w.to.y])
    expect(to('bramblecross.town', 'bramblecross.bridge')).toEqual([[20, 5], [20, 6]])
    expect(to('bramblecross.town', 'bramblecross.ditch')).toEqual([[11, 3]])
    expect(to('bramblecross.ditch', 'bramblecross.town')).toEqual([[20, 18], [20, 18]])
  })
})

describe('Chapter 5 round 6: the door guard', () => {
  it('walks off the step and sits down before the line says he does', () => {
    const won = (SCRIPTS['c5-counting-house.after']![0] as Extract<Step, { if: unknown }>).then
    const at = (k: string) => won.findIndex((b) => k in b)
    expect(at('walk')).toBeGreaterThanOrEqual(0)
    expect(at('look')).toBeGreaterThan(at('walk'))
    expect(at('narrate')).toBeGreaterThan(at('look'))
    expect(won.find((b) => 'look' in b)).toMatchObject({ look: 'doorguard', as: 'doorguard.sat' })
    // two along to the left, onto open grass beside the step
    const town = MAPS['bramblecross.town']!
    expect(walk('bramblecross.town', 12, 6) && walk('bramblecross.town', 11, 6)).toBe(true)
    expect(town.npcs.find((n) => n.id === 'doorguard')).toMatchObject({ x: 13, y: 6 })
  })
})

describe('Chapter 5 round 6: lines', () => {
  it('Fell\u2019s bed line fits wherever Loin stands, and from behind it says so', () => {
    expect(said('c5.fell.bed', STEW)).not.toMatch(/my door/)
    expect(said('c5.fell.bed.behind', STEW)).toMatch(/doesn\u2019t turn round/)
    expect(said('c5.fell.bed.behind', STEW)).toMatch(/over my shoulder/)
    expect(said('c5.fell.bed.behind', [...STEW, 'c5.fell.bed.1'])).toMatch(/blots his line/)
    const f = new Set(STEW)
    lines('c5.fell.bed.behind', f)
    expect(f.has('c5.fell.bed.1')).toBe(true)
  })
  it('Hollis met first in the morning, Wardens branch, gives the morning news, then answers Loin', () => {
    const flags = [...MORNING, 'c5.brannock.wardens']
    const rule = pick(npc('bramblecross.town', 'hollis').talk, new Set(flags))!
    const s = said(rule.script, flags)
    expect(s).toMatch(/doctor/)
    expect(s).not.toMatch(/Corin brought/)
    expect(s).toMatch(/Where were you/)
  })
  it('Ned and Ama have a second line in the morning', () => {
    expect(said('c5.ned.morning.twice', MORNING)).toMatch(/good side/)
    expect(said('c5.ama.morning.twice', MORNING)).toMatch(/any longer/)
  })
  it('no new line has an em dash', () => {
    for (const id of ['c5.fell.bed', 'c5.fell.bed.behind', 'c5.ned.morning.twice', 'c5.ama.morning.twice', 'c5-counting-house.after']) {
      expect(said(id, [...MORNING, 'c5-counting-house.won'])).not.toMatch(EM_DASH)
    }
  })
})
