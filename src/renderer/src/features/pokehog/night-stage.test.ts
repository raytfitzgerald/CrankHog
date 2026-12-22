import { describe, expect, it } from 'vitest'
import { call, next, SCRIPTS, start } from '@core/campaign'
import { ACT_IDS, ACT_ORDER, NightStage } from './art/night-stage'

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
    st.set('barnaby.free')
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
