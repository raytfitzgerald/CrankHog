import { describe, expect, it } from 'vitest'
import { call, next, SCRIPTS, start } from '@core/campaign'
import {
  ACT_IDS, ACT_ORDER, BRAND, BIKE_OF, CARRIER_IDS, CHANNEL_Y, DEAD_RIDER, PLOUGH_BOX, DEAD_BIKE, FORGE, greyGrade, GUARD_CLEAR, lampLevel, LOIN_BIKE, NightStage, PARKED_BIKES, rmCuts, RIVER_GUARD, SHOULDER, TUB_BOX, TUB_LEFT,
  viewAt,
} from './art/night-stage'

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

/** How long an act plays, seconds, on a stage with no canvas. */
function actSeconds(id: string, before?: string): number {
  const st = new NightStage('c4.barn', () => '')
  if (before) st.set(before)
  st.play(id)
  let t = 0
  while (st.busy && t < 120) { st.update(0.05); t += 0.05 }
  return t
}

/** The full night played through: each act's seconds, and the beats between. */
function nightBeats(): { kind: string; id?: string; s?: number }[] {
  const out: { kind: string; id?: string; s?: number }[] = []
  let prev: string | undefined
  let run = start(SCRIPTS['c4.night'] ?? [], new Set(['c4', 'night', 'c4.lights', 'c4.hester.in', 'c4.full']))
  for (let guard = 0; guard < 3000; guard++) {
    const { run: on, beat } = next(run)
    run = on
    if (beat.kind === 'done') break
    if (beat.kind === 'run') run = call(run, SCRIPTS[beat.script] ?? [])
    else if (beat.kind === 'act') { out.push({ kind: 'act', id: beat.id, s: actSeconds(beat.id, prev) }); prev = beat.id }
    else out.push({ kind: beat.kind })
  }
  return out
}

describe('the night keeps talking', () => {
  it('never plays more than ten seconds of acts without a line between', () => {
    let run = 0, worst = 0, where = ''
    for (const b of nightBeats()) {
      if (b.kind === 'act') { run += b.s!; if (run > worst) { worst = run; where = b.id! } }
      else if (b.kind === 'say' || b.kind === 'narrate' || b.kind === 'still' || b.kind === 'closeup') run = 0
    }
    expect(worst, `${worst.toFixed(1)} s ending at ${where}`).toBeLessThanOrEqual(10)
  })
})

/** The people who are hurt, whose faces the night never covers. */
const HURT = new Set(['loin', 'tusker', 'marjoram', 'barnaby'])
const UPRIGHT = new Set(['stand', 'sit', 'kneel', 'crouch', 'ride'])
const CUT: Record<string, number> = { kneel: 9, sit: 8, crouch: 11, ride: 6 }

type Person = ReturnType<NightStage['people']>[number]
interface Box { l: number; r: number; t: number; b: number }
const tall = (p: Person): number => (p.id === 'leader' ? 60 : 45)
const top = (p: Person): number => p.y - p.z - tall(p) + (CUT[p.pose] ?? 0)
/** A face, from the sprite's top: what a reader has to see to know who it is. */
const head = (p: Person): Box => ({ l: p.x - 9, r: p.x + 9, t: top(p) + 4, b: top(p) + 24 })
/** Someone's body, drawn over whatever's behind it. */
const body = (p: Person): Box => ({ l: p.x - 12, r: p.x + 12, t: top(p) + 4, b: p.y - p.z })
const covered = (a: Box, b: Box): number =>
  (Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t))) / ((a.r - a.l) * (a.b - a.t))

/** Every quarter second of an act: anyone drawn in front of a hurt face, covering a third of it or more. */
function facesHidden(id: string): string[] {
  const st = new NightStage('c4.barn', () => '')
  const i = ACT_ORDER.indexOf(id)
  if (i > 0) st.set(ACT_ORDER[i - 1]!)
  st.play(id)
  const out: string[] = []
  for (let t = 0; st.busy && t < 60; t += 0.25) {
    for (let n = 0; n < 5; n++) st.update(0.05)
    const ps = st.people()
    for (const v of ps) {
      if (!HURT.has(v.id) || !UPRIGHT.has(v.pose) || Math.abs(v.rot) > 0.01) continue
      for (const o of ps) {
        if (o === v || !UPRIGHT.has(o.pose) || Math.abs(o.rot) > 0.01 || o.depth <= v.depth) continue
        if (covered(head(v), body(o)) >= 1 / 3) out.push(`${id} ${t.toFixed(2)}s: ${o.id} over ${v.id}`)
      }
    }
  }
  return out
}

describe('the night shows who it happens to', () => {
  it('never draws anyone over Loin\u2019s face, or over the face of whoever is being killed', () => {
    const hidden = ACT_ORDER.flatMap(facesHidden)
    expect(hidden).toEqual([])
  })

  it('shows all four riders holding Barnaby under, each clear of the others', () => {
    const st = new NightStage('c4.barn', () => '')
    st.set('barnaby.fights')
    st.play('barnaby.river')
    for (let t = 0; t < 3; t += 0.05) st.update(0.05)
    const riders = st.people().filter((p) => /^r\d+$/.test(p.id))
    const barnaby = st.people().find((p) => p.id === 'barnaby')!
    const near = riders.filter((r) => Math.hypot(r.x - barnaby.x, r.y - barnaby.y) < 50)
    expect(near.length).toBe(4)
    for (const a of near) for (const b of near) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(24)
  })

  it('leaves the barn at sunrise in file, never a pile', () => {
    const st = new NightStage('c4.barn', () => '')
    st.set('handkerchief')
    st.play('riders.go')
    let worst = Infinity
    for (let t = 0; st.busy && t < 30; t += 0.05) {
      st.update(0.05)
      const on = st.people().filter((p) => p.pose === 'ride' && p.x < 330)
      for (const a of on) for (const b of on) if (a !== b) worst = Math.min(worst, Math.hypot(a.x - b.x, a.y - b.y))
    }
    expect(worst).toBeGreaterThanOrEqual(40)
  })
})

/** Plays an act from where the one before leaves the stage, calling look at every twentieth of a second. */
function watch(id: string, look: (st: NightStage, t: number) => void): void {
  const st = new NightStage('c4.barn', () => '')
  const i = ACT_ORDER.indexOf(id)
  if (i > 0) st.set(ACT_ORDER[i - 1]!)
  st.play(id)
  for (let t = 0; st.busy && t < 60; t += 0.05) { st.update(0.05); look(st, t) }
}
const who = (st: NightStage, id: string): Person | undefined => st.people().find((p) => p.id === id)

describe('the night, round 23', () => {
  it('splits Barnaby\u2019s kill from his run to the river, each act its own', () => {
    expect(ACT_ORDER.indexOf('barnaby.fights')).toBe(ACT_ORDER.indexOf('barnaby.free') + 1)
    expect(ACT_ORDER.indexOf('barnaby.river')).toBe(ACT_ORDER.indexOf('barnaby.fights') + 1)
    // the kill alone: Barnaby is still by the plough when it ends, nowhere near the river
    const st = new NightStage('c4.barn', () => '')
    st.set('barnaby.free')
    const atFree = who(st, 'barnaby')!
    st.set('barnaby.fights')
    const atFights = who(st, 'barnaby')!
    expect(atFights.y - atFree.y).toBeGreaterThan(40)
    expect(actSeconds('barnaby.free', 'barnaby.yard')).toBeLessThan(6)
  })

  it('brands Loin on the shoulder, off to the side and high, never mid chest', () => {
    expect(Math.abs(BRAND.x - SHOULDER.x)).toBeLessThanOrEqual(4)
    expect(Math.abs(BRAND.y - SHOULDER.y)).toBeLessThanOrEqual(4)
    // the post stands at (288, 140): his chest is its middle, his shoulder to one side and up by his neck
    expect(SHOULDER.x - 288).toBeGreaterThanOrEqual(8)
    expect(140 - SHOULDER.y).toBeGreaterThanOrEqual(18)
  })

  it('has Loin scream while the iron is on him', () => {
    let screamed = false
    watch('iron', (st) => { if (st.scream > 0) screamed = true })
    expect(screamed).toBe(true)
  })

  it('crouches the leader in front of the post for the handkerchief', () => {
    const st = new NightStage('c4.barn', () => '')
    st.set('handkerchief')
    const l = who(st, 'leader')!
    expect(l.pose).toBe('crouch')
    expect(l.y).toBeGreaterThan(140)
  })

  it('brings the sun up through the riders going and the crate', () => {
    let rose = 0
    watch('riders.go', (st) => { rose = Math.max(rose, st.sun) })
    expect(rose).toBeGreaterThan(0.6)
  })

  it('throws the struck rider as a body, knocked down and turned, never a ghost', () => {
    let down = false
    watch('tusker.in', (st) => { const r = who(st, 'r5'); if (r && Math.abs(r.rot) > 1) down = true })
    expect(down).toBe(true)
    // the plough's rider goes down too, and stays down
    const st = new NightStage('c4.barn', () => '')
    st.set('barnaby.free')
    expect(Math.abs(who(st, 'r10')?.rot ?? 0)).toBeGreaterThan(1)
  })

  it('flashes the hurt white only, never under red, and never the riders', () => {
    const st = new NightStage('c4.barn', () => '')
    expect(st.hitTint('r5')).toBeNull()
    expect(st.hitTint('leader')).toBeNull()
    expect(st.hitTint('tusker')).toBe('#ffffff')
    st.flash = { col: '#c01010', a: 0.4 }
    expect(st.hitTint('tusker')).toBeNull()
    expect(st.hitTint('loin')).toBeNull()
  })

  it('drags Tusker to the hook as a body, and has the riders hold Marjoram as they lift her', () => {
    let body = false
    watch('tusker.hook', (st) => { if (who(st, 'tusker')?.pose === 'body') body = true })
    expect(body).toBe(true)
    let held = 0
    watch('marjoram.tub', (st) => { held = Math.max(held, [...st.holds.values()].filter((h) => h.on === 'marjoram').length) })
    expect(held).toBeGreaterThanOrEqual(2)
  })

  it('cuts once per framing under Reduce Motion, never hopping after a walker', () => {
    const cams = [0, 0.5, 1, 1.5, 2].map((at, i) => ({ at, x: 200 + i * 12, y: 150 + i * 6 }))
    expect(rmCuts(cams)).toHaveLength(1)
    expect(rmCuts([...cams, { at: 3, x: 420, y: 300 }])).toHaveLength(2)
  })
})

describe('the night, round 24', () => {
  it('hoists Tusker in one movement, one size, from the floor to the hook', () => {
    const sizes = new Set<number>()
    let last: number | null = null, worst = 0
    watch('tusker.hook', (st) => {
      const f = st.fig('tusker')
      if (f.pose !== 'hang') return
      const { top, h } = st.hangBox(f)
      sizes.add(h)
      if (last !== null) worst = Math.max(worst, Math.abs(top - last))
      last = top
    })
    expect(last).not.toBeNull()
    expect(worst).toBeLessThanOrEqual(4)
    expect(sizes.size).toBe(1)
    // the first hung frame starts where the body lay
    const st = new NightStage('c4.barn', () => '')
    st.set('tusker.cut')
    st.play('tusker.hook')
    let body: { y: number; z: number } | null = null, jump = Infinity
    for (let t = 0; st.busy && t < 30; t += 0.05) {
      const f = st.fig('tusker')
      if (f.pose === 'body') body = { y: f.y, z: f.z }
      st.update(0.05)
      if (f.pose === 'hang' && body && jump === Infinity) { const { top, h } = st.hangBox(f); jump = Math.abs(top - (body.y - 7 - body.z - h / 2)) }
    }
    expect(jump).toBeLessThanOrEqual(4)
  })

  it('hangs the bodies the height of the living, not half as tall again', () => {
    const st = new NightStage('c4.barn', () => '')
    st.set('marjoram.hook')
    for (const id of ['tusker', 'marjoram']) {
      const { h } = st.hangBox(st.fig(id))
      expect(h).toBeGreaterThan(45 * 0.95)
      expect(h).toBeLessThan(45 * 1.3)
    }
  })

  it('mounts the riders one by one onto bikes of their own, never a clump', () => {
    let worst = Infinity
    watch('riders.go', (st) => {
      const on = st.people().filter((p) => p.pose === 'ride')
      for (const a of on) for (const b of on) if (a !== b) worst = Math.min(worst, Math.hypot(a.x - b.x, a.y - b.y))
    })
    expect(worst).toBeGreaterThanOrEqual(24)
  })

  it('has Barnaby fight the whole time he\u2019s held under, and the four of them work for it', () => {
    const xs: number[] = [], sinks: number[] = [], moved = new Map<string, number>()
    let prev = new Map<string, { x: number; y: number }>()
    watch('barnaby.river', (st) => {
      const b = st.fig('barnaby')
      xs.push(b.x); sinks.push(b.sink)
      for (const id of ['r3', 'r5', 'r8', 'r9']) {
        const f = st.fig(id), p = prev.get(id)
        if (p) moved.set(id, (moved.get(id) ?? 0) + Math.hypot(f.x - p.x, f.y - p.y))
        prev.set(id, { x: f.x, y: f.y })
      }
    })
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(6)
    expect(Math.max(...sinks) - Math.min(...sinks)).toBeGreaterThan(10)
    for (const id of ['r3', 'r5', 'r8', 'r9']) expect(moved.get(id) ?? 0).toBeGreaterThan(20)
    prev = new Map()
  })

  it('lets the current carry Barnaby off, never fading him out in open water', () => {
    let lowest = 0, faded = false
    watch('river.after', (st) => {
      const b = st.people().find((p) => p.id === 'barnaby')
      if (!b) return
      lowest = Math.max(lowest, b.y)
      if (st.fig('barnaby').alpha < 1) faded = true
    })
    expect(faded).toBe(false)
    expect(lowest).toBeGreaterThan(560)
  })

  it('greys the barn before the iron, and has Loin hurt and grieving from the first kill', () => {
    const st = new NightStage('c4.barn', () => '')
    st.set('tusker.cut')
    expect(st.grief).toBeGreaterThan(0)
    st.set('iron')
    expect(st.dawn).toBeGreaterThanOrEqual(1)
    let flinched = false
    watch('tusker.cut', (s) => { if (s.flinch > 0) flinched = true })
    expect(flinched).toBe(true)
  })

  it('keeps the camera inside the map, shaken or not, and the forge and the dead bike on it', () => {
    const W = 576, H = 552
    for (const [x, y] of [[0, 0], [288, -40], [600, 700], [288, 140]] as const) {
      const { cx, cy } = viewAt(x, y, W, H, 270)
      expect(cx).toBeGreaterThanOrEqual(0)
      expect(cy).toBeGreaterThanOrEqual(0)
      expect(cy + 270).toBeLessThanOrEqual(H)
      expect(cx + 480).toBeLessThanOrEqual(W)
    }
    for (const p of [FORGE, DEAD_BIKE]) {
      expect(p.x).toBeGreaterThan(24)
      expect(p.x).toBeLessThan(W - 24)
    }
    // the dead rider's bike lies by the hedge row, out of the riders' way as they go
    expect(DEAD_BIKE.y).toBeGreaterThan(380)
  })
})

describe('the night, round 25', () => {
  it('walks the leader in to the forge under the line that tells it, and puts the iron in under the mark\u2019s line', () => {
    const iron = SCRIPTS['c4.night.iron'] ?? []
    const i = (pred: (b: Record<string, unknown>) => boolean): number => iron.findIndex((b) => pred(b as Record<string, unknown>))
    const walkIn = i((b) => b.act === 'iron.walk'), grey = i((b) => String(b.narrate ?? '').startsWith('In the grey light'))
    const press = i((b) => b.act === 'iron'), mark = i((b) => String(b.narrate ?? '').startsWith('The Hogfather'))
    expect(walkIn).toBeGreaterThan(0)
    expect(walkIn).toBeLessThan(grey)
    expect(grey).toBeLessThan(press)
    expect(press).toBeLessThan(mark)
    // the walk in leaves him with the iron, short of the post; nothing's on Loin's shoulder yet
    const st = new NightStage('c4.barn', () => '')
    st.set('river.after')
    st.play('iron.walk')
    for (let t = 0; st.busy && t < 30; t += 0.05) st.update(0.05)
    expect(st.fig('leader').hold).toBe('iron.hot')
    expect(st.fig('loin').marks).not.toContain('brand')
    expect(Math.abs(st.fig('leader').x - POST_X)).toBeGreaterThan(100)
    // and a reload at the iron's checkpoint (the river) or after the walk in rebuilds the same stage the acts leave
    for (const at of ['river.after', 'iron.walk', 'iron']) {
      const a = new NightStage('c4.barn', () => '')
      a.set(at)
      const b = new NightStage('c4.barn', () => '')
      b.set(ACT_ORDER[ACT_ORDER.indexOf(at) - 1]!)
      b.play(at)
      for (let t = 0; b.busy && t < 30; t += 0.05) b.update(0.05)
      for (const p of a.people()) {
        const q = b.people().find((o) => o.id === p.id)!
        expect(Math.hypot(p.x - q.x, p.y - q.y), `${at} ${p.id}`).toBeLessThan(1)
      }
    }
  })

  it('walks the leader round the scalding tub, never through it', () => {
    for (const id of ['iron.walk', 'iron']) {
      watch(id, (st, t) => {
        const l = st.fig('leader')
        const box = { l: l.x - 12, r: l.x + 12, t: l.y - 60, b: l.y }
        const over = Math.min(box.r, TUB_BOX.r) - Math.max(box.l, TUB_BOX.l) > 0 && Math.min(box.b, TUB_BOX.b) - Math.max(box.t, TUB_BOX.t) > 0
        expect(over, `${id} ${t.toFixed(2)} ${Math.round(l.x)},${Math.round(l.y)}`).toBe(false)
      })
    }
  })

  it('grades the grey light smooth, never a checker over the faces', () => {
    expect(greyGrade(0)).toBe(0)
    expect(greyGrade(0.25)).toBe(1)
    for (const f of [0.1, 0.33, 0.5, 0.71]) {
      expect(lampLevel(f, greyGrade(1), 0)).toBe(lampLevel(f, greyGrade(1), 0.99))
      expect(lampLevel(f, greyGrade(1), 0.5)).toBeCloseTo(f)
    }
    // at night the bands still dither
    expect(lampLevel(0.33, 0, 0)).not.toBe(lampLevel(0.33, 0, 0.99))
    const st = new NightStage('c4.barn', () => '')
    st.set('barnaby.free')
    expect(greyGrade(st.dawn)).toBe(1)
  })

  it('lets every rider get on his own bike clear of the rest, and ride off clear of Loin\u2019s bike and the tub', () => {
    const riders = ['leader', 'r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8', 'r9', 'r11']
    const st = new NightStage('c4.barn', () => '')
    st.set('handkerchief')
    st.play('riders.go')
    const bad: string[] = []
    const box = (p: Person): Box => ({ l: p.x - 9, r: p.x + 9, t: p.y - p.z - (p.pose === 'ride' ? 38 : 42), b: p.y - p.z })
    const hit = (a: Box, b: Box): boolean => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 0 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 0
    const bikeBox = (x: number, y: number): Box => ({ l: x - 24, r: x + 24, t: y - 26, b: y })
    const tub: Box = { l: TUB_LEFT.x - 22, r: TUB_LEFT.x + 22, t: TUB_LEFT.y - 20, b: TUB_LEFT.y }
    const gone = new Set<string>()
    for (let t = 0; st.busy && t < 30; t += 0.05) {
      st.update(0.05)
      const ps = st.people().filter((p) => riders.includes(p.id))
      for (const id of riders) if (!ps.some((p) => p.id === id)) gone.add(id)
      for (const a of ps) {
        for (const b of ps) if (a.id < b.id && Math.hypot(a.x - b.x, a.y - b.y) < 24) bad.push(`${t.toFixed(2)} ${a.id}~${b.id}`)
        st.parked.forEach((on, k) => {
          const bk = PARKED_BIKES[k]!
          if (on && BIKE_OF[a.id] !== k && hit(box(a), bikeBox(bk.x, bk.y))) bad.push(`${t.toFixed(2)} ${a.id} in bike ${k}`)
        })
        if (hit(box(a), bikeBox(LOIN_BIKE.x, LOIN_BIKE.y))) bad.push(`${t.toFixed(2)} ${a.id} over Loin's bike`)
        if (hit(box(a), tub)) bad.push(`${t.toFixed(2)} ${a.id} in the tub`)
      }
    }
    expect(bad.slice(0, 30)).toEqual([])
    expect([...gone].sort()).toEqual([...riders].sort())
    // the bikes stand a good bike's width apart, off the road the riders take
    for (const a of PARKED_BIKES) {
      expect(Math.abs(a.y - CHANNEL_Y)).toBeGreaterThanOrEqual(42)
      for (const b of PARKED_BIKES) if (a !== b) expect(Math.abs(a.x - b.x) >= 56 || Math.abs(a.y - b.y) >= 90).toBe(true)
    }
  })

  it('keeps Barnaby in front of the four holding him under, and up out of the water time and again', () => {
    let behind = 0, frames = 0, surfaced = 0, wasUp = false, deepest = 0
    watch('barnaby.river', (st, t) => {
      if (t > 5.4) return
      const b = st.people().find((p) => p.id === 'barnaby')!
      frames++
      for (const id of ['r3', 'r5', 'r8', 'r9']) if (st.people().find((p) => p.id === id)!.depth >= b.depth) behind++
      const sink = st.fig('barnaby').sink
      deepest = Math.max(deepest, sink)
      const up = sink < 8
      if (up && !wasUp) surfaced++
      wasUp = up
    })
    expect(frames).toBeGreaterThan(50)
    expect(behind).toBe(0)
    expect(surfaced).toBeGreaterThanOrEqual(4)
    // his head above the water the whole fight (34 px of him over the line at no sink)
    expect(deepest).toBeLessThanOrEqual(22)
  })

  it('keeps the riders moving after the river, up the bank and through the hedge', () => {
    let still = 0, worst = 0
    let prev = new Map<string, { x: number; y: number; bob: number }>()
    watch('river.after', (st) => {
      let moved = false
      for (const id of ['r3', 'r5', 'r8', 'r9', 'barnaby']) {
        const f = st.fig(id), p = prev.get(id)
        if (p && (Math.hypot(f.x - p.x, f.y - p.y) > 0.2 || Math.abs(f.bob - p.bob) > 0.1 || f.fight > 0.1)) moved = true
      }
      prev = new Map(['r3', 'r5', 'r8', 'r9', 'barnaby'].map((id) => { const f = st.fig(id); return [id, { x: f.x, y: f.y, bob: f.bob }] as const }))
      still = moved ? 0 : still + 0.05
      worst = Math.max(worst, still)
    })
    expect(worst).toBeLessThanOrEqual(0.5)
    const st = new NightStage('c4.barn', () => '')
    st.set('river.after')
    for (const id of ['r3', 'r5', 'r8', 'r9']) expect(st.fig(id).y, id).toBeLessThan(400)
  })

  it('drags the tub out to the yard by the wall, where the morning finds it, and leaves the dead rider\u2019s bike on the left', () => {
    const st = new NightStage('c4.barn', () => '')
    st.set('river.after')
    expect(st.tubOff).toBe(false)
    st.set('handkerchief')
    expect(st.tubOff).toBe(true)
    const tub = st.people().find((p) => p.id === 'tub')!
    expect(tub.pose).toBe('tipped')
    expect(Math.hypot(tub.x - TUB_LEFT.x, tub.y - TUB_LEFT.y)).toBeLessThan(1)
    // out of the door and left of it, as the yard's tub stands left of the barn door
    expect(TUB_LEFT.x).toBeLessThan(POST_X - 40)
    expect(TUB_LEFT.y).toBeGreaterThan(288)
    expect(DEAD_BIKE.x).toBeLessThan(POST_X - 100)
    // played, it goes there too
    let last = { x: 0, y: 0 }
    for (const id of ['branded', 'handkerchief']) watch(id, (s) => { const f = s.people().find((p) => p.id === 'tub'); if (f) last = { x: f.x, y: f.y } })
    expect(Math.hypot(last.x - TUB_LEFT.x, last.y - TUB_LEFT.y)).toBeLessThan(1)
  })
})

const POST_X = 288

describe('the night, round 26', () => {
  it('ends the iron act with the iron in him and Loin still screaming, so the scream goes on under its line', () => {
    const st = new NightStage('c4.barn', () => '')
    st.set('iron.walk')
    st.play('iron')
    let t = 0
    for (; st.busy && t < 30; t += 0.05) st.update(0.05)
    expect(st.fig('loin').marks).toContain('brand')
    expect(st.fig('leader').hold).toBe('iron.hot')
    expect(st.scream).toBe(1)
    expect(st.burning).toBe(1)
    // the line waits: still screaming a while later
    for (let n = 0; n < 40; n++) st.update(0.05)
    expect(st.scream).toBe(1)
    // and the act after carries it down: the scream gone hoarse, Loin sagging
    st.play('iron.hold')
    for (let u = 0; st.busy && u < 30; u += 0.05) st.update(0.05)
    expect(st.scream).toBe(0)
    expect(st.burning).toBe(0)
    expect(st.fig('loin').fight).toBeLessThan(0.2)
  })

  it('rebuilds the same stage on a reload at the iron as the acts leave it', () => {
    for (const at of ['iron', 'iron.hold', 'branded']) {
      const a = new NightStage('c4.barn', () => '')
      a.set(at)
      expect(a.scream).toBe(0)
      const b = new NightStage('c4.barn', () => '')
      b.set(ACT_ORDER[ACT_ORDER.indexOf(at) - 1]!)
      b.play(at)
      for (let t = 0; b.busy && t < 30; t += 0.05) b.update(0.05)
      for (const p of a.people()) {
        const q = b.people().find((o) => o.id === p.id)!
        expect(Math.hypot(p.x - q.x, p.y - q.y), `${at} ${p.id}`).toBeLessThan(1)
      }
    }
  })

  it('brings the riders back from the river round the guard by the gap, never on top of him or of each other', () => {
    const back = ['r3', 'r5', 'r8', 'r9']
    const bad: string[] = []
    let guard: Person | undefined
    watch('river.after', (st, t) => {
      const ps = st.people().filter((p) => p.pose === 'stand' && Math.abs(p.rot) < 0.01)
      guard = ps.find((p) => p.id === 'r7')
      const them = ps.filter((p) => back.includes(p.id))
      for (const a of them) {
        if (guard && Math.hypot(a.x - guard.x, a.y - guard.y) < GUARD_CLEAR) bad.push(`${t.toFixed(2)} ${a.id} by the guard`)
        for (const b of them) if (a.id < b.id && Math.hypot(a.x - b.x, a.y - b.y) < 24) bad.push(`${t.toFixed(2)} ${a.id}~${b.id}`)
      }
    })
    expect(bad.slice(0, 20)).toEqual([])
    // he's still there, over the body, at the end
    expect(guard).toBeDefined()
    expect(Math.hypot(guard!.x - RIVER_GUARD.x, guard!.y - RIVER_GUARD.y)).toBeLessThan(1)
  })
})

describe('the night, round 27', () => {
  const boxOf = (p: Person): Box => ({ l: p.x - 9, r: p.x + 9, t: p.y - p.z - (p.pose === 'ride' ? 38 : 42), b: p.y - p.z })
  const overlap = (a: Box, b: Box): boolean => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 0 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 0

  it('takes the dead rider with them in the riders going, across a saddle, and leaves no body for the crate or the morning', () => {
    let lifted = 0, rode = false, lastX = 0
    const bad: string[] = []
    watch('riders.go', (st, t) => {
      const body = who(st, DEAD_RIDER)
      if (!body) return
      lastX = body.x
      if (body.z > 10) lifted++
      const ps = st.people().filter((p) => /^r\d+$|^leader$/.test(p.id) && p.id !== DEAD_RIDER)
      const carriers = ps.filter((p) => CARRIER_IDS.includes(p.id))
      // carried: between the two of them, in front of both, never on top of either
      if (body.z > 1 && body.z < 15.9 && carriers.every((c) => c.pose === 'stand')) {
        const [a, b] = carriers
        if (a && b) {
          if (Math.hypot(a.x - b.x, a.y - b.y) < 34) bad.push(`${t.toFixed(2)} carriers ${Math.hypot(a.x - b.x, a.y - b.y).toFixed(0)}`)
          if (body.x < Math.min(a.x, b.x) || body.x > Math.max(a.x, b.x)) bad.push(`${t.toFixed(2)} body outside its carriers`)
          for (const c of carriers) if (c.depth >= body.depth) bad.push(`${t.toFixed(2)} ${c.id} in front of the body`)
        }
        // nobody else moving comes within 34 px of either carrier
        for (const c of carriers) for (const o of ps) if (!CARRIER_IDS.includes(o.id) && Math.hypot(o.x - c.x, o.y - c.y) < 34) bad.push(`${t.toFixed(2)} ${o.id}~${c.id}`)
      }
      const rider = carriers.find((c) => c.pose === 'ride')
      if (rider && body.z > 10 && Math.abs(body.y - rider.y) < 1 && Math.abs(body.x - rider.x) < 30) rode = true
    })
    expect(bad.slice(0, 20)).toEqual([])
    expect(lifted).toBeGreaterThan(20)
    expect(rode).toBe(true)
    // ridden off the lane's end with the file
    expect(lastX).toBeLessThan(0)
    // a reload at the end of it, or at the crate, finds no body
    for (const at of ['riders.go', 'crate']) {
      const st = new NightStage('c4.barn', () => '')
      st.set(at)
      expect(who(st, DEAD_RIDER), at).toBeUndefined()
    }
    // and up to then he lies where he fell
    const st = new NightStage('c4.barn', () => '')
    st.set('handkerchief')
    expect(Math.abs(who(st, DEAD_RIDER)!.rot)).toBeGreaterThan(1)
  })

  it('stands the guard by the body in river.after clear of the plough', () => {
    expect(overlap({ l: RIVER_GUARD.x - 9, r: RIVER_GUARD.x + 9, t: RIVER_GUARD.y - 42, b: RIVER_GUARD.y }, PLOUGH_BOX)).toBe(false)
    let on = 0
    watch('river.after', (st) => {
      for (const p of st.people()) if (/^r\d+$/.test(p.id) && p.pose === 'stand' && Math.abs(p.rot) < 0.01 && overlap(boxOf(p), PLOUGH_BOX)) on++
    })
    expect(on).toBe(0)
    // still over the body, at its feet
    const st = new NightStage('c4.barn', () => '')
    st.set('river.after')
    const body = who(st, DEAD_RIDER)!
    expect(Math.hypot(body.x - RIVER_GUARD.x, body.y - RIVER_GUARD.y)).toBeLessThan(30)
  })

  it('never walks the leader with the iron into the rider stepping aside', () => {
    const bad: string[] = []
    // their silhouettes a few pixels apart at least, never one shape
    const grow = (b: Box, m: number): Box => ({ l: b.l - m, r: b.r + m, t: b.t - m, b: b.b + m })
    watch('iron', (st, t) => {
      const leader = who(st, 'leader')!
      for (const p of st.people()) {
        if (!/^r\d+$/.test(p.id) || p.pose !== 'stand') continue
        if (Math.hypot(p.x - leader.x, p.y - leader.y) < 34 || overlap(grow(boxOf(p), 4), boxOf(leader))) bad.push(`${t.toFixed(2)} ${p.id}`)
      }
    })
    expect(bad.slice(0, 20)).toEqual([])
  })
})
