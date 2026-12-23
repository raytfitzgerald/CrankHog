// The tenth playtest's fixes, held: a scene that sends Loin back still can after a reload, Gristle turns to look at
// Loin and away again, Bracken's second line by the bench and her place across the barn door on the morning after,
// the riders' bike lying by the fence, and the supper's lanterns to look at.
import { describe, expect, it } from 'vitest'
import { backTile, holds, MAPS, npcsShown, pick, readSave, SCRIPTS, tileAt, type Step } from './index'

const flat = (steps: readonly Step[]): Step[] => steps.flatMap((s) => {
  if ('then' in s && Array.isArray(s.then)) {
    const branches = 'choice' in s ? (s.then as readonly (readonly Step[])[]) : [s.then as readonly Step[], ('else' in s ? s.else : []) as readonly Step[]]
    return [s, ...branches.flatMap((b) => flat(b))]
  }
  return [s]
})

describe('sent back from a way out that isn\u2019t one yet', () => {
  it('keeps the tile Loin stepped from in a save, and reads it back', () => {
    const s = readSave({ v: 1, chapter: 3, map: 'lowfield.house', x: 9, y: 11, dir: 'down', flags: ['c3'], at: 1, resume: 'c3.door.notyet', cast: [], from: { x: 9, y: 10 } })
    expect(s?.from).toEqual({ x: 9, y: 10 })
    // only with a scene to resume, and only whole tiles
    expect(readSave({ v: 1, chapter: 3, map: 'm', x: 1, y: 1, dir: 'down', flags: ['c3'], at: 1, from: { x: 1, y: 0 } })?.from).toBeUndefined()
    expect(readSave({ v: 1, chapter: 3, map: 'm', x: 1, y: 1, dir: 'down', flags: ['c3'], at: 1, resume: 'x', from: { x: 'a', y: 0 } })?.from).toBeUndefined()
  })

  it('sends him to the tile he came from, else the one behind him', () => {
    expect(backTile({ x: 9, y: 11, dir: 'down' }, { x: 9, y: 10 })).toEqual({ x: 9, y: 10 })
    expect(backTile({ x: 9, y: 11, dir: 'down' }, null)).toEqual({ x: 9, y: 10 })
    expect(backTile({ x: 0, y: 3, dir: 'left' }, undefined)).toEqual({ x: 1, y: 3 })
    expect(backTile({ x: 23, y: 4, dir: 'right' }, null)).toEqual({ x: 22, y: 4 })
    expect(backTile({ x: 5, y: 0, dir: 'up' }, null)).toEqual({ x: 5, y: 1 })
    // a tile not beside him (an old save's) is never used
    expect(backTile({ x: 9, y: 11, dir: 'down' }, { x: 3, y: 3 })).toEqual({ x: 9, y: 10 })
  })

  it('every scene that sends him back is on a trigger with walkable ground behind it', () => {
    const backs = Object.entries(SCRIPTS).filter(([, s]) => flat(s).some((x) => 'back' in x)).map(([id]) => id)
    expect(backs.length).toBeGreaterThan(5)
    for (const [id, map] of Object.entries(MAPS)) {
      for (const t of map.triggers ?? []) {
        if (!backs.includes(t.script)) continue
        // whichever way he can walk onto it, the tile he came from is ground
        const ways = (['up', 'down', 'left', 'right'] as const).filter((d) => {
          const b = backTile({ x: t.x, y: t.y, dir: d }, null)
          return !!tileAt(map, b.x, b.y)?.walk
        })
        expect(ways.length, `${id} ${t.x},${t.y} ${t.script}`).toBeGreaterThan(0)
      }
    }
  })
})

describe('Gristle on the chain', () => {
  const bridge = MAPS['bramblecross.bridge']!
  it('turns to look at Loin when he\u2019s talked to; Brannock keeps his hand on the chain', () => {
    expect(bridge.npcs.find((n) => n.id === 'gristle')!.keepsFacing).toBeFalsy()
    expect(bridge.npcs.find((n) => n.id === 'brannock')!.keepsFacing).toBe(true)
  })
  it('looks away first, back to Brannock, and doesn\u2019t look up the time after', () => {
    const reach = flat(SCRIPTS['c1.gristle.reach']!)
    const i = reach.findIndex((s) => 'narrate' in s && s.narrate.includes('looks away first'))
    expect(reach[i + 1]).toEqual({ face: 'gristle', dir: 'left' })
    expect(SCRIPTS['c1.gristle.after']![0]).toEqual({ face: 'gristle', dir: 'left' })
  })
})

describe('Bracken', () => {
  it('has a second line at Barnaby\u2019s bench', () => {
    expect(SCRIPTS['c1.bracken.bench.twice']).toBeDefined()
  })
  it('lies across the barn door the morning after, in shot as the narration says so', () => {
    const yard = MAPS['lowfield.yard']!
    const b = npcsShown(yard, new Set(['c4', 'c4.dawn'])).find((n) => n.id === 'bracken.after')!
    const doors = yard.warps.filter((w) => w.to.map === 'lowfield.barn')
    expect(doors.some((w) => w.x === b.x && w.y === b.y)).toBe(true)
    // the barn's other door tile is still open
    expect(doors.some((w) => !(w.x === b.x && w.y === b.y))).toBe(true)
    const dawn = [...flat(SCRIPTS['c4.dawn']!), ...flat(SCRIPTS['c4.dawn.yard']!)]
    // the box's version (the film's has her in its own shot of the yard, the act 'dawn.yard')
    const i = dawn.findLastIndex((s) => 'narrate' in s && s.narrate.startsWith('Bracken lay across the barn door'))
    expect(dawn[i - 1]).toEqual({ camera: 'bracken.after' })
    expect(SCRIPTS['c4.bracken']![0]).toMatchObject({ narrate: expect.stringContaining('across the barn door') })
  })
})

describe('the morning after', () => {
  it('the riders\u2019 bike lies in the grass by the fence, and the line says so', () => {
    const yard = MAPS['lowfield.yard']!
    const bike = (yard.decor ?? []).find((d) => d.who === 'bike.rider.down')!
    expect(holds(new Set(['c4', 'c4.dawn']), bike.when)).toBe(true)
    expect(yard.rows[bike.y + 1]?.[bike.x]).toBe('f')
    expect(SCRIPTS['c4.riderbike']![0]).toMatchObject({ narrate: expect.stringContaining('lying in the grass by the fence') })
  })
})

describe('the supper on the green', () => {
  it('each lantern has a look line while it\u2019s lit', () => {
    const green = MAPS['lowfield.green']!
    const flags = new Set(['c3', 'c3.letter', 'c3-fair.done', 'c3.packet'])
    const lanterns = (green.decor ?? []).filter((d) => d.who === 'lantern' && holds(flags, d.when))
    expect(lanterns).toHaveLength(3)
    for (const l of lanterns) {
      const thing = (green.things ?? []).find((t) => t.x === l.x && t.y === l.y)
      expect(thing && pick(thing.talk, flags)?.script, `${l.x},${l.y}`).toBe('c3.lantern')
    }
  })
})
