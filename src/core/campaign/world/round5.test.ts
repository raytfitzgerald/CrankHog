// The fifth playtest's fixes, held: standing apart on the diagonal, the night's own checkpoint and quiet beat, the
// tricycle's spot on the green, the second talks, and the lines that had gone stale.
import { describe, expect, it } from 'vitest'
import { apart, companionNow, holds, isCheckpoint, MAPS, next, opensScene, RIDES, SCRIPTS, start, startsDark, STEP_SIDE, STEP_UP_DOWN, type Step } from './index'

const text = (id: string): string => JSON.stringify(SCRIPTS[id] ?? [])

describe('standing apart', () => {
  it('a corner neighbour steps away from Loin, and Loin away from them', () => {
    const r = apart({ x: 5, y: 5 }, [{ x: 6, y: 4 }])
    expect(r.me).toBe(-STEP_SIDE)
    expect(r.spots).toEqual([STEP_SIDE])
  })
  it('props and graves never move', () => {
    const r = apart({ x: 13, y: 4 }, [{ x: 13, y: 3, low: true }, { x: 12, y: 4, fixed: true }, { x: 14, y: 3, fixed: true }])
    expect(r.spots).toEqual([0, 0, 0])
  })
  it('nobody is pushed toward someone else', () => {
    // someone above Loin, with a prop on each side of them: they stay put
    const r = apart({ x: 5, y: 5 }, [{ x: 5, y: 4 }, { x: 4, y: 4, fixed: true }, { x: 6, y: 4, fixed: true }])
    expect(r.spots[0]).toBe(0)
    // Loin with a prop on each side and someone above: he stays put too
    const s = apart({ x: 5, y: 5 }, [{ x: 5, y: 4 }, { x: 4, y: 5, fixed: true }, { x: 6, y: 5, fixed: true }])
    expect(s.me).toBe(0)
  })
  it('someone above steps the other way from Loin', () => {
    const r = apart({ x: 5, y: 5 }, [{ x: 5, y: 4 }])
    expect(r.me).toBe(-STEP_UP_DOWN)
    expect(r.spots).toEqual([STEP_UP_DOWN])
  })
})

describe('the night', () => {
  it('the morning after is a checkpoint that starts in the dark', () => {
    const dawn = SCRIPTS['c4.dawn']
    expect(dawn).toBeDefined()
    expect(isCheckpoint(dawn!)).toBe(true)
    // on black in the shorter version; in the full one it opens on the film (film round 5)
    expect(startsDark(dawn!, new Set(['c4']))).toBe(true)
    expect(startsDark(dawn!, new Set(['c4', 'c4.full']))).toBe(false)
    expect(JSON.stringify(dawn)).toContain('"act":"dawn"')
    expect(opensScene(dawn!)).toBe(true)
    expect(SCRIPTS['c4.night.p2'] ?? SCRIPTS['c4.night']).toBeDefined()
  })
  it('the night runs into the morning', () => {
    const night = Object.entries(SCRIPTS).filter(([, s]) => s.some((st) => 'run' in st && st.run === 'c4.dawn'))
    expect(night.length).toBeGreaterThan(0)
  })
  it('the riders arrive in one quiet beat with no text', () => {
    const steps = SCRIPTS['c4.night']!
    const w = steps.findIndex((s: Step) => 'wait' in s)
    expect(w).toBeGreaterThan(-1)
    // and a wait beat is a beat of its own
    const r = start([{ wait: 2 }, { narrate: 'x' }], new Set())
    expect(next(r).beat).toEqual({ kind: 'wait', seconds: 2 })
  })
  it('no rider stands under or on the corner of another, or on a bike but his own', () => {
    const riders = (MAPS['lowfield.yard']!.npcs ?? []).filter((n) => n.who === 'rider')
    // (each sits astride his own: round9.test.ts; a bike standing on its own is never under anyone)
    const bikes = (MAPS['lowfield.yard']!.decor ?? []).filter((d) => d.who === 'bike.rider' && !d.held && holds(new Set(['c4', 'night', 'c4.lights']), d.when ?? []))
    for (const a of riders) {
      for (const b of riders) {
        if (a === b) continue
        expect(Math.abs(a.x - b.x) === 1 && Math.abs(a.y - b.y) === 1, `${a.id} ${b.id}`).toBe(false)
        expect(a.x === b.x && Math.abs(a.y - b.y) === 1, `${a.id} ${b.id}`).toBe(false)
      }
      for (const k of bikes) expect(a.x === k.x && a.y === k.y, a.id).toBe(false)
    }
  })
})

describe('the green on Fair day', () => {
  const flags = new Set(['c2', 'c3', 'c3.letter', 'pip'])
  const green = MAPS['lowfield.green']!
  it('nothing stands next to the tricycle', () => {
    const trike = (green.decor ?? []).find((d) => d.who === 'trike' && holds(flags, d.when ?? []))!
    expect(trike).toBeDefined()
    const near = (green.npcs ?? []).filter((n) => holds(flags, n.when ?? []) && Math.abs(n.x - trike.x) <= 2 && Math.abs(n.y - trike.y) <= 1)
    expect(near.map((n) => n.id)).toEqual([])
  })
  it('the riders go dark straight from the ride, and the prize-giving comes up out of it', () => {
    expect(SCRIPTS['c3-fair.after']).toContainEqual({ fade: 'in' })
  })
})

describe('Pip on the handlebars', () => {
  it('stops following Loin once she won’t get off the bike', () => {
    expect(companionNow(new Set(['c4', 'c4.dawn']))?.id).toBe('pip.after')
    expect(companionNow(new Set(['c4', 'c4.dawn', 'c4.ny.3']))).toBeNull()
    const pip = (MAPS['lowfield.yard']!.decor ?? []).filter((d) => d.who === 'pip' && holds(new Set(['c4', 'c4.dawn', 'c4.ny.3']), d.when ?? []))
    expect(pip).toHaveLength(1)
  })
})

describe('second talks', () => {
  it('everyone who said the same thing twice has a second line', () => {
    for (const id of ['c3.hester', 'c3.tusker', 'c3.bracken', 'c3.tusker.breakfast', 'c3.marjoram.breakfast', 'c3.hester.breakfast', 'c3.coyle.home', 'c2.marjoram.bed', 'c4.jory']) {
      expect(SCRIPTS[`${id}.twice`], id).toBeDefined()
      expect(text(`${id}.twice`)).not.toBe(text(id))
    }
  })
})

describe('lines', () => {
  it('no dangling either, no bakery bread after supper, no bed made this morning', () => {
    expect(Object.values(SCRIPTS).map((s) => JSON.stringify(s)).join()).not.toMatch(/done that either/)
    expect(text('c3.door.5.supper')).toMatch(/oven/)
    expect(Object.values(SCRIPTS).map((s) => JSON.stringify(s)).join()).not.toMatch(/made since this morning/)
  })
  it('the road out says nothing about an empty road', () => {
    expect(RIDES['c4.road']!.brief).not.toMatch(/nothing on the road/i)
  })
})
