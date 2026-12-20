import { describe, expect, it } from 'vitest'
import { advance, answer, call, holds, MAPS, npcsShown, mapProblems, next, NEW_GAME, readSave, RIDES, rideShare, SCRIPTS, standing, start, tryStep, tileAt, type Beat, type Step } from './index'

/** Looks something up that must be there, so a missing map or script fails the test by name. */
function need<T>(v: T | undefined, what: string): T {
  if (v === undefined) throw new Error(`missing ${what}`)
  return v
}

/** Every place a script puts Loin. */
function scriptWarps(): { map: string; x: number; y: number }[] {
  const out: { map: string; x: number; y: number }[] = []
  const walk = (steps: readonly Step[]) => {
    for (const s of steps) {
      if ('warp' in s) out.push(s.warp)
      if ('choice' in s) s.then.forEach(walk)
      if ('if' in s) { walk(s.then); if (s.else) walk(s.else) }
    }
  }
  Object.values(SCRIPTS).forEach(walk)
  return out
}

describe('the maps', () => {
  it('are well formed', () => {
    for (const m of Object.values(MAPS)) expect(mapProblems(m)).toEqual([])
  })
  it('warp only to walkable tiles on maps that exist', () => {
    for (const m of Object.values(MAPS))
      for (const w of m.warps) {
        const to = need(MAPS[w.to.map], w.to.map)
        expect(to, `${m.id} warps to ${w.to.map}`).toBeDefined()
        expect(tileAt(to, w.to.x, w.to.y)?.walk, `${m.id} -> ${w.to.map} ${w.to.x},${w.to.y}`).toBe(true)
      }
  })
  it('name only scripts that exist', () => {
    const named: string[] = []
    for (const m of Object.values(MAPS)) {
      for (const n of m.npcs) named.push(...n.talk.map((t) => t.script))
      for (const t of m.things ?? []) named.push(...t.talk.map((r) => r.script))
      for (const t of m.triggers ?? []) named.push(t.script)
    }
    for (const s of named) expect(SCRIPTS[s], s).toBeDefined()
  })
  it('have a way into the barn and back out (Ray\u2019s note)', () => {
    const into = need(MAPS['lowfield.yard'], 'lowfield.yard')?.warps.filter((w) => w.to.map === 'lowfield.barn') ?? []
    const out = need(MAPS['lowfield.barn'], 'lowfield.barn')?.warps.filter((w) => w.to.map === 'lowfield.yard') ?? []
    expect(into.length).toBeGreaterThan(0)
    expect(out.length).toBeGreaterThan(0)
    for (const w of into) expect(tileAt(need(MAPS['lowfield.yard'], 'lowfield.yard'), w.x, w.y)?.walk).toBe(true)
    // stepping back out lands in front of the door, not on it
    for (const w of out) expect(need(MAPS['lowfield.yard'], 'lowfield.yard')?.warps.some((v) => v.x === w.to.x && v.y === w.to.y)).toBe(false)
  })
  it('put Loin only on walkable tiles when a scene moves him', () => {
    for (const w of scriptWarps()) expect(tileAt(need(MAPS[w.map], w.map), w.x, w.y)?.walk, `${w.map} ${w.x},${w.y}`).toBe(true)
  })
  it('let Loin reach everyone and everything he can talk to, from where he comes in', () => {
    for (const m of Object.values(MAPS)) {
      const w = m.rows[0]?.length ?? 0
      const h = m.rows.length
      const walk = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && !!tileAt(m, x, y)?.walk
      // every arrival on this map, from other maps' warps
      const arrivals = [...Object.values(MAPS).flatMap((o) => o.warps.map((v) => v.to)), ...scriptWarps(), NEW_GAME]
      const starts = arrivals.filter((a) => a.map === m.id).map((a) => [a.x, a.y] as const)
      const seen = new Set<string>()
      const queue = [...starts]
      while (queue.length) {
        const [x, y] = queue.shift() ?? [0, 0]
        const k = `${x},${y}`
        if (seen.has(k) || !walk(x, y)) continue
        seen.add(k)
        queue.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1])
      }
      const touchable = (x: number, y: number) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has(`${x + (dx ?? 0)},${y + (dy ?? 0)}`))
      // (someone sat behind a desk or a bar, `across`, from the far side of it too)
      const acrossFrom = (x: number, y: number) => !walk(x, y + 1) && [-1, 0, 1].some((k) => seen.has(`${x + k},${y + 2}`) && !walk(x + k, y + 1))
      for (const n of m.npcs) expect(touchable(n.x, n.y) || (!!n.across && acrossFrom(n.x, n.y)), `${m.id}: ${n.id}`).toBe(true)
      // a thing several tiles big (the hay) needs only one of its tiles in reach
      const things = m.things ?? []
      for (const t of things) {
        const same = things.filter((o) => o.talk[0]?.script === t.talk[0]?.script)
        expect(same.some((o) => touchable(o.x, o.y)), `${m.id}: thing at ${t.x},${t.y}`).toBe(true)
      }
      for (const t of m.triggers ?? []) expect(seen.has(`${t.x},${t.y}`), `${m.id}: trigger at ${t.x},${t.y}`).toBe(true)
    }
  })
  it('start a new game on a free tile', () => {
    expect(tileAt(need(MAPS[NEW_GAME.map], NEW_GAME.map), NEW_GAME.x, NEW_GAME.y)?.walk).toBe(true)
  })
})

describe('walking', () => {
  const map = need(MAPS['lowfield.house'], 'lowfield.house')
  const none = () => false
  it('turns first, then steps, then arrives', () => {
    let w = standing(3, 2, 'left')
    w = tryStep(w, 'down', map, none)
    expect([w.x, w.y, w.dir]).toEqual([3, 2, 'down'])
    w = tryStep(w, 'down', map, none)
    expect([w.x, w.y, w.t]).toEqual([3, 3, 0])
    w = advance(w, 1)
    expect(w.t).toBe(1)
  })
  it('stops at walls and at people', () => {
    const w = tryStep(standing(2, 2, 'left'), 'left', map, none)
    expect([w.x, w.y]).toEqual([2, 2])
    const blocked = tryStep(standing(3, 2, 'down'), 'down', map, (x, y) => x === 3 && y === 3)
    expect(blocked.y).toBe(2)
  })
})

describe('scripts', () => {
  const run = (steps: readonly Step[], choices: number[] = [], flags: Iterable<string> = []) => {
    let r = start(steps, new Set(flags))
    const beats: Beat[] = []
    for (;;) {
      const out = next(r)
      r = out.run
      beats.push(out.beat)
      if (out.beat.kind === 'done') break
      if (out.beat.kind === 'choice') r = answer(r, choices.shift() ?? 0)
      if (out.beat.kind === 'run') r = call(r, need(SCRIPTS[out.beat.script], out.beat.script))
    }
    return { beats, flags: r.flags }
  }
  it('sets flags and takes branches', () => {
    const { beats, flags } = run([{ set: 'a' }, { if: ['a'], then: [{ narrate: 'yes' }], else: [{ narrate: 'no' }] }, { if: ['!a'], then: [{ narrate: 'never' }] }])
    expect(flags.has('a')).toBe(true)
    expect(beats.map((b) => b.kind === 'narrate' && b.text).filter(Boolean)).toEqual(['yes'])
  })
  it('follows the answer to a choice', () => {
    const { beats } = run([{ choice: ['x', 'y'], then: [[{ narrate: 'x' }], [{ narrate: 'y' }]] }, { narrate: 'after' }], [1])
    expect(beats.filter((b) => b.kind === 'narrate').map((b) => b.kind === 'narrate' && b.text)).toEqual(['y', 'after'])
  })
  it('runs Chapter 1 through to the end of the slice', () => {
    const r1 = run(need(SCRIPTS['c1.open'], 'c1.open'))
    expect(r1.flags.has('c1.awake')).toBe(true)
    const r2 = run(need(SCRIPTS['c1.marjoram'], 'c1.marjoram'))
    expect(r2.flags.has('c1.told')).toBe(true)
    const r3 = run(need(SCRIPTS['c1.barnaby.ready'], 'c1.barnaby.ready'), [0])
    expect(r3.beats.some((b) => b.kind === 'ride' && b.ride === 'c1.haul')).toBe(true)
    const r4 = run(need(SCRIPTS['c1.haul.done'], 'c1.haul.done'), [], ['c1.haul'])
    expect(r4.flags.has('c1.toll')).toBe(true)
    // home by Barnaby on the bridge, or by walking west off it
    const r5 = run(need(SCRIPTS['c1.barnaby.bridge'], 'c1.barnaby.bridge'), [0], r4.flags)
    expect(r5.flags.has('c1.slice')).toBe(true)
    const west = need(MAPS['bramblecross.bridge'], 'bramblecross.bridge').triggers?.find((t) => t.x === 0 && holds(r4.flags, t.when))
    expect(west && holds(r4.flags, west.when)).toBe(true)
    const r6 = run(need(SCRIPTS[west?.script ?? ''], 'west'), [], r4.flags)
    expect(r6.flags.has('c1.slice')).toBe(true)
  })
  it('only run scripts that exist', () => {
    const runs: string[] = []
    const walk = (steps: readonly Step[]) => {
      for (const s of steps) {
        if ('run' in s) runs.push(s.run)
        if ('choice' in s) s.then.forEach(walk)
        if ('if' in s) { walk(s.then); if (s.else) walk(s.else) }
      }
    }
    Object.values(SCRIPTS).forEach(walk)
    for (const r of runs) expect(SCRIPTS[r], r).toBeDefined()
  })
  it('have Barnaby and Marjoram in the yard while they speak there at the end', () => {
    const yard = need(MAPS['lowfield.yard'], 'lowfield.yard')
    const shown = npcsShown(yard, new Set(['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home'])).map((n) => n.who)
    expect(shown).toEqual(expect.arrayContaining(['barnaby', 'marjoram', 'hester']))
    // and Marjoram goes back in when it's over
    expect(npcsShown(yard, new Set(['c1.haul', 'c1.home', 'c1.slice'])).map((n) => n.who)).not.toContain('marjoram')
  })
  it('conditions read set and not set', () => {
    const f = new Set(['a'])
    expect(holds(f, ['a', '!b'])).toBe(true)
    expect(holds(f, ['!a'])).toBe(false)
  })
})

describe('story rides', () => {
  it('judge the share of the ride in the band', () => {
    const ride = need(RIDES['c1.haul'], 'c1.haul')
    expect(rideShare([0.6, 0.6, 0.6, 0.9], ride)).toBe(0.75)
    expect(rideShare([], ride)).toBe(0)
  })
})

describe('saves', () => {
  it('read back, and refuse what isn\u2019t one', () => {
    const s = { v: 1, chapter: 1, map: 'lowfield.yard', x: 3, y: 4, dir: 'up', flags: ['c1.awake'], at: 5 }
    expect(readSave(s)).toEqual(s)
    expect(readSave({ ...s, dir: 'sideways' })).toBeNull()
    expect(readSave({ ...s, v: 2 })).toBeNull()
    expect(readSave('nope')).toBeNull()
  })
})

describe('scripts that hand over to a ride or a fight', () => {
  // A ride or a fight saves the game at its end and resumes at its own `.done`/`.after` script, so nothing may come
  // after it in the script that started it: a reload would lose the rest.
  const handsOver = (steps: readonly Step[], seen = new Set<readonly Step[]>()): boolean => {
    if (seen.has(steps)) return false
    seen.add(steps)
    return steps.some((s) => 'ride' in s || 'fight' in s || ('choice' in s && s.then.some((t) => handsOver(t, seen))) || ('if' in s && (handsOver(s.then, seen) || (s.else ? handsOver(s.else, seen) : false))) || ('run' in s && !!SCRIPTS[s.run] && handsOver(SCRIPTS[s.run]!, seen)))
  }
  const check = (id: string, steps: readonly Step[]) => {
    steps.forEach((s, i) => {
      const last = i === steps.length - 1
      if ('ride' in s || 'fight' in s) expect(last, `${id}: step ${i} hands over, then goes on`).toBe(true)
      if ('run' in s && SCRIPTS[s.run] && handsOver(SCRIPTS[s.run]!)) expect(last, `${id}: runs ${s.run}, which hands over, then goes on`).toBe(true)
      if ('choice' in s) { s.then.forEach((t) => check(id, t)); if (s.then.some((t) => handsOver(t))) expect(last, `${id}: a choice hands over, then goes on`).toBe(true) }
      if ('if' in s) { check(id, s.then); if (s.else) check(id, s.else); if (handsOver(s.then) || (s.else && handsOver(s.else))) expect(last, `${id}: an if hands over, then goes on`).toBe(true) }
    })
  }
  it('end with it', () => {
    for (const [id, steps] of Object.entries(SCRIPTS)) check(id, steps)
  })
})
