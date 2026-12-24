import { describe, expect, it } from 'vitest'
import { breakAhead, call, FILM_RUNS_ON, isCheckpoint, next, SCRIPTS, start, warpAhead } from '@core/campaign'
import { BAR, lerp, lightPass, type Lamp, View } from './art/film-kit'
import { bayer } from './art/stills'
import { cam, LOIN } from './art/film-frame'
import { ACT_ORDER, ACTS, actSeconds, breakGoesOn, cueOf, HANDOFF_GUARD, lineGoesOn, NightFilm, PAL_HANDOFF_GUARD, PAL_PAUSE, palPastHandoff, palSettles, pastHandoff, readSeconds, REST, shotAt } from './art/night-film'
import { DAWN_CUT, LOIN_UP, SHEET } from './art/film-acts-3'
import { LANE_END, LANE_GO, laneShot, laneX } from './art/film-acts-2'
import { objectiveInCanvas, roomKept, roomShows } from './phone-room'
import { B } from './art/film-sets'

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

/** The full night played through: the beats in order, each act with its seconds. */
function nightBeats(): { kind: string; id?: string; s?: number }[] {
  const out: { kind: string; id?: string; s?: number }[] = []
  let run = start(SCRIPTS['c4.night'] ?? [], new Set(['c4', 'night', 'c4.lights', 'c4.hester.in', 'c4.full']))
  for (let guard = 0; guard < 3000; guard++) {
    const { run: on, beat } = next(run)
    run = on
    if (beat.kind === 'done') break
    if (beat.kind === 'run') run = call(run, SCRIPTS[beat.script] ?? [])
    else if (beat.kind === 'act') out.push({ kind: 'act', id: beat.id, s: actSeconds(beat.id) })
    else out.push({ kind: beat.kind })
  }
  return out
}

/** Every quarter second of an act, and a few seconds held under its line. */
function moments(id: string, under = 4): number[] {
  const out: number[] = []
  for (let t = 0; t <= actSeconds(id) + under; t += 0.25) out.push(t)
  return out
}

/** The sets' widths, as the camera may show them (world x). */
const SPAN: Record<string, [number, number]> = { barn: [0, 1060], post: [-300, 300], yard: [0, 1500], river: [0, 760], lane: [0, 1100], pov: [-300, 300] }

describe('the night\u2019s lines, as subtitles over the film', () => {
  /** Every line of the full night, with whether it waits for Z (a section break ahead) and what comes next. */
  function lines(): { text: string; brk: boolean; then: string }[] {
    const out: { text: string; brk: boolean; then: string }[] = []
    let run = start(SCRIPTS['c4.night'] ?? [], new Set(['c4', 'night', 'c4.lights', 'c4.hester.in', 'c4.full']))
    let last: { text: string; brk: boolean; then: string } | null = null
    for (let guard = 0; guard < 3000; guard++) {
      const { run: on, beat } = next(run)
      run = on
      if (beat.kind === 'done') break
      if (last && !last.then) last.then = beat.kind === 'run' && isCheckpoint(SCRIPTS[beat.script] ?? []) ? `checkpoint ${beat.script}` : beat.kind
      if (beat.kind === 'run') { run = call(run, SCRIPTS[beat.script] ?? []); continue }
      if (beat.kind === 'say' || beat.kind === 'narrate') { last = { text: beat.text, brk: breakAhead(run, SCRIPTS, FILM_RUNS_ON), then: '' }; out.push(last) }
    }
    return out
  }

  it('runs on by itself over the moving film, and waits for Z only at a section break', () => {
    const all = lines()
    expect(all.length).toBeGreaterThan(40)
    // a handful of breaks in the night's film, only at the real sections (film round 2: fewer than eight; the film runs
    // on through the checkpoints inside the night's three killings); the morning after has its own
    const film = all.slice(0, all.findIndex((l) => l.then === 'checkpoint c4.dawn') + 1)
    expect(film.length).toBeGreaterThan(40)
    const breaks = film.filter((l) => l.brk)
    expect(breaks.length).toBeGreaterThan(3)
    expect(breaks.length).toBeLessThan(8)
    // every line before a checkpoint the film stops at is a break, and a line followed by an act or another line never is
    for (const l of all) {
      if (l.then.startsWith('checkpoint')) expect(l.brk, l.text).toBe(!FILM_RUNS_ON.has(l.then.slice('checkpoint '.length)))
      if (l.then === 'act' || l.then === 'say' || l.then === 'narrate') expect(l.brk, l.text).toBe(false)
    }
  })

  it('holds the cut at every section break until the act under its line has played out (film round 4)', () => {
    // every break, and the act whose cue brought its line up
    const brks: { act: string; text: string }[] = []
    let run = start(SCRIPTS['c4.night'] ?? [], new Set(['c4', 'night', 'c4.lights', 'c4.hester.in', 'c4.full']))
    let act = ''
    for (let guard = 0; guard < 3000; guard++) {
      const { run: on, beat } = next(run)
      run = on
      if (beat.kind === 'done' || (beat.kind === 'run' && beat.script === 'c4.dawn')) break
      if (beat.kind === 'run') { run = call(run, SCRIPTS[beat.script] ?? []); continue }
      if (beat.kind === 'act') act = beat.id
      if ((beat.kind === 'say' || beat.kind === 'narrate') && breakAhead(run, SCRIPTS, FILM_RUNS_ON)) brks.push({ act, text: beat.text })
    }
    expect(brks.map((b) => b.act)).toEqual(expect.arrayContaining(['tusker.open', 'marjoram.hook', 'river.after', 'handkerchief', 'crate']))
    for (const b of brks) {
      const film = new NightFilm('c4.barn', (w) => w)
      film.play(b.act)
      // the line comes up at the act's cue; Z the moment it may be passed
      let t = 0
      const step = 0.05
      while (t < cueOf(b.act) + 0.6) { film.update(step); t += step }
      expect(breakGoesOn(film, false), b.act).toBe(false)
      // passed with the act still going: nothing cuts until it's played out
      while (t < actSeconds(b.act) - 0.06) {
        expect(breakGoesOn(film, true), `${b.act} at ${t.toFixed(2)}`).toBe(false)
        film.update(step); t += step
      }
      for (let k = 0; k < 4; k++) film.update(step)
      expect(breakGoesOn(film, true), b.act).toBe(true)
      expect(breakGoesOn(film, false), b.act).toBe(false)
    }
  })

  it('gives each line its reading time, longer for a longer line, and lets it in over its act', () => {
    expect(readSeconds('No.')).toBeGreaterThanOrEqual(2.4)
    expect(readSeconds('Everyone in Lowfield knows what the tub is for, and the hooks, and the block.')).toBeGreaterThan(readSeconds('No.'))
    for (const id of ACT_ORDER) {
      // the line comes in while its act is still going (over what it describes), never before the act has begun,
      // and with time left in the act to read it over the picture
      expect(cueOf(id), id).toBeGreaterThan(0)
      expect(cueOf(id), id).toBeLessThanOrEqual(actSeconds(id) - 2)
    }
  })
})

describe('hurrying the film\u2019s lines (film round 5)', () => {
  /**
   * The night played as the game plays it, a twentieth of a second at a time: each act starts once the one before has
   * finished and its line comes at its cue; with `hurry`, Z on every frame a line may be passed. Where in the film
   * (act and second) each line came up.
   */
  function played(hurry: boolean): { text: string; act: string; t: number; busy: boolean }[] {
    const out: { text: string; act: string; t: number; busy: boolean }[] = []
    const film = new NightFilm('c4.barn', (w) => w)
    let beat = next(start(SCRIPTS['c4.night'] ?? [], new Set(['c4', 'night', 'c4.lights', 'c4.hester.in', 'c4.full'])))
    const dt = 0.05
    let up = 0, on = false, gone = false, shown = false
    for (let frame = 0; frame < 200000; frame++) {
      const b = beat.beat
      if (b.kind === 'done' || (b.kind === 'run' && b.script === 'c4.dawn')) break
      let go = true
      if (b.kind === 'run') { beat = next(call(beat.run, SCRIPTS[b.script] ?? [])); continue }
      if (b.kind === 'act') {
        if (!on) { if (film.busy) go = false; else { film.play(b.id); on = true } }
        if (go && film.busy && film.where.t < cueOf(b.id)) go = false
      } else if (b.kind === 'say' || b.kind === 'narrate') {
        if (!shown) { out.push({ text: b.text, act: film.where.act ?? '', t: film.where.t, busy: film.busy }); shown = true }
        // (a section's last line waits for Z either way)
        const brk = breakAhead(beat.run, SCRIPTS, FILM_RUNS_ON)
        if ((hurry || brk) && up >= 0.6) gone = true
        go = brk ? breakGoesOn(film, gone) : lineGoesOn(film, up, readSeconds(b.text), gone)
      }
      if (go) { beat = next(beat.run); up = 0; on = false; gone = false; shown = false; continue }
      film.update(dt)
      up += dt
    }
    return out
  }

  it('never brings a line up ahead of its moment in the act under it, however fast Z goes', () => {
    const calm = played(false), fast = played(true)
    expect(fast.map((l) => l.text)).toEqual(calm.map((l) => l.text))
    expect(calm.length).toBeGreaterThan(40)
    const early: string[] = []
    for (const [i, l] of fast.entries()) {
      const c = calm[i]!
      // over the same act, no sooner in it than unhurried (a line whose act is over waits for nothing)
      if (l.act === c.act && c.busy && l.t < c.t - 0.06) early.push(`${l.text.slice(0, 40)}: ${l.t.toFixed(2)} s into ${l.act}, unhurried ${c.t.toFixed(2)}`)
      // and never before its own act has reached the moment it's cued at
      if (l.busy && l.act && l.t < Math.min(cueOf(l.act), c.t) - 0.06) early.push(`${l.text.slice(0, 40)}: before ${l.act}'s cue`)
    }
    expect(early).toEqual([])
  })

  it('goes on at once from a hurried line once the act under it is over', () => {
    const film = new NightFilm('c4.barn', (w) => w)
    film.play('crate')
    expect(lineGoesOn(film, 0.6, 4, true)).toBe(false)
    expect(lineGoesOn(film, 4, 4, false)).toBe(true)
    for (let t = 0; t < actSeconds('crate') + 0.2; t += 0.05) film.update(0.05)
    expect(lineGoesOn(film, 0.6, 4, true)).toBe(true)
    expect(lineGoesOn(film, 0.6, 4, false)).toBe(false)
    expect(lineGoesOn(null, 0.6, 4, true)).toBe(true)
  })
})

describe('the night as a film', () => {
  it('has every act the story plays, in the story\u2019s order, and no other', () => {
    const { acts } = named()
    expect(Object.keys(ACTS).sort()).toEqual([...ACT_ORDER].sort())
    expect(new Set(acts)).toEqual(new Set(ACT_ORDER))
    expect(acts.length).toBe(ACT_ORDER.length)
    expect(nightBeats().filter((b) => b.kind === 'act').map((b) => b.id)).toEqual(ACT_ORDER)
  })

  it('rebuilds a reload at every checkpoint, the same frame each time, from acts it knows', () => {
    const { ats, stages } = named()
    expect(ats.length).toBeGreaterThanOrEqual(6)
    expect(stages.filter((s) => s !== null && s !== 'c4.barn')).toEqual([])
    for (const at of ats) {
      expect(ACT_ORDER).toContain(at)
      const film = new NightFilm('c4.barn', (w) => w)
      film.set(at)
      expect(film.last).toBe(at)
      expect(film.busy).toBe(false)
      expect(film.where.act).toBe(at)
      expect(film.where.t).toBeGreaterThanOrEqual(REST)
      // the same people in the same places, however many times it's put back
      const a = NightFilm.cast(ACT_ORDER.indexOf(at), film.where.t)!, b = NightFilm.cast(ACT_ORDER.indexOf(at), film.where.t)!
      expect([...b.f.people.entries()].map(([k, p]) => [k, p.pose.x, p.pose.y])).toEqual([...a.f.people.entries()].map(([k, p]) => [k, p.pose.x, p.pose.y]))
      // and the act after it plays from there
      const nextAct = ACT_ORDER[ACT_ORDER.indexOf(at) + 1]
      if (nextAct) {
        film.play(nextAct)
        expect(film.busy).toBe(true)
      }
    }
  })

  it('waits on an act while it plays, and lets the line come at its end', () => {
    const film = new NightFilm('c4.barn', (w) => w)
    film.play('tusker.cut')
    expect(film.busy).toBe(true)
    for (let t = 0; t < actSeconds('tusker.cut') + 0.1; t += 0.05) film.update(0.05)
    expect(film.busy).toBe(false)
    film.play('no.such.act')
    expect(film.busy).toBe(false)
    expect(film.last).toBe('no.such.act')
  })

  it('keeps every act moving under its lines: no picture held still while they are read', () => {
    // each act's lines come in at its cue and are read over it; the act has to last as long as they take, near enough
    // (film round 2: never more than a second and a half of a frozen frame under a line)
    const reads = new Map<string, number>()
    let cur: string | null = null
    let run = start(SCRIPTS['c4.night'] ?? [], new Set(['c4', 'night', 'c4.lights', 'c4.hester.in', 'c4.full']))
    for (let guard = 0; guard < 3000; guard++) {
      const { run: on, beat } = next(run)
      run = on
      if (beat.kind === 'done') break
      if (beat.kind === 'run') { run = call(run, SCRIPTS[beat.script] ?? []); continue }
      if (beat.kind === 'act') { cur = beat.id; reads.set(cur, 0) }
      else if (beat.kind === 'say' || beat.kind === 'narrate') { if (cur) reads.set(cur, reads.get(cur)! + readSeconds(beat.text)) }
      else cur = null
    }
    const held: string[] = []
    for (const id of ACT_ORDER) {
      const need = cueOf(id) + (reads.get(id) ?? 0)
      if (need - actSeconds(id) > 1.5) held.push(`${id}: ${actSeconds(id).toFixed(1)} s of film for ${need.toFixed(1)} s of cue and lines`)
    }
    expect(held).toEqual([])
  })

  it('never puts one head over another but where the act means them to touch', () => {
    // every tenth of a second of every act and the rest after it; people lying down, and the river seen from under,
    // aside; a blow, a grip or a carry is a contact the act declares, for the seconds it lasts
    const bad: string[] = []
    for (const [idx, id] of ACT_ORDER.entries()) {
      const contact = ACTS[id]!.contact ?? []
      for (let t = 0; t <= actSeconds(id) + 2; t += 0.1) {
        const c = NightFilm.cast(idx, t)
        if (!c || c.set === 'pov') continue
        const half = 240 / c.cam.z
        const ps = [...c.f.people.entries()].filter(([, p]) => p.head && p.head.b - p.head.t > 3 && Math.abs(p.pose.rot ?? 0) < 1.2 && p.head.r > c.cam.x - half && p.head.l < c.cam.x + half)
        for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
          const [pa, a] = ps[i]!, [pb, b] = ps[j]!
          const ox = Math.min(a.head!.r, b.head!.r) - Math.max(a.head!.l, b.head!.l), oy = Math.min(a.head!.b, b.head!.b) - Math.max(a.head!.t, b.head!.t)
          if (ox <= 0 || oy <= 0) continue
          const meant = contact.some(([t0, t1, p, q]) => t >= t0 && t <= t1 && (p === '*' || (p === pa && q === pb) || (p === pb && q === pa)))
          if (!meant) bad.push(`${id} ${t.toFixed(1)}: ${pa} and ${pb}`)
        }
      }
    }
    expect(bad).toEqual([])
  })

  it('moves everyone from frame to frame within a shot, never popping from one pose to another (film round 5)', () => {
    // a twentieth of a second: nobody's feet go further than a sprint takes them; a jump is only ever at a cut
    const pops: string[] = []
    for (const [idx, id] of ACT_ORDER.entries()) {
      let prev: Map<string, { x: number; y: number }> | null = null
      let shot = -1
      const n = Math.ceil((actSeconds(id) + 1) / 0.05)
      for (let i = 0; i <= n; i++) {
        const t = i * 0.05
        const c = NightFilm.cast(idx, t)!
        const sh = shotAt(id, t)!.i
        const now = new Map([...c.f.people.entries()].map(([who, p]) => [who, { x: p.pose.x, y: p.pose.y }]))
        if (prev && sh === shot) for (const [who, q] of now) {
          const o = prev.get(who)
          if (o && Math.hypot(q.x - o.x, q.y - o.y) > 22) pops.push(`${id} ${t.toFixed(2)}: ${who}`)
        }
        prev = now
        shot = sh
      }
    }
    expect(pops).toEqual([])
  })

  it('lands the punches on Loin with the fists, the masks clear of his face (film round 5)', () => {
    const idx = ACT_ORDER.indexOf('loin.punched')
    const close: string[] = []
    for (let t = 0; t <= actSeconds('loin.punched') + 1; t += 0.05) {
      if (t >= 4.7 && t <= 5.5) continue
      const c = NightFilm.cast(idx, t)!
      const l = c.f.people.get('loin')?.head, r = c.f.people.get('r2')?.head
      if (!l || !r) continue
      const gap = Math.max(r.l - l.r, l.l - r.r, r.t - l.b, l.t - r.b)
      if (gap < 4) close.push(`${t.toFixed(2)}: ${gap.toFixed(1)}`)
    }
    expect(close).toEqual([])
  })

  it('hands out the knives from the rack before anyone holds one up by a face (film round 5)', () => {
    const idx = ACT_ORDER.indexOf('barn.in')
    for (let t = 0; t <= 1.3; t += 0.05) {
      const c = NightFilm.cast(idx, t)!
      for (const [who, p] of c.f.people) expect((p.pose.hold ?? []).some((h) => typeof h === 'string' && h.startsWith('knife')), `${who} ${t.toFixed(2)}`).toBe(false)
    }
  })

  it('times every shot, and plays each act as at least one moving shot', () => {
    for (const id of ACT_ORDER) {
      const shots = ACTS[id]!.shots
      expect(shots.length, id).toBeGreaterThan(0)
      for (const s of shots) expect(s.dur, id).toBeGreaterThan(0.5)
      // (film round 6: the morning's two long takes, the cart up the yard and the burial, run to 28)
      expect(actSeconds(id), id).toBeLessThanOrEqual(28)
      expect(shotAt(id, actSeconds(id) + 30)!.i, id).toBe(shots.length - 1)
    }
  })

  it('never goes in to a face close-up: whole bodies in every shot, the camera on its set', () => {
    for (const id of ACT_ORDER) {
      for (const s of ACTS[id]!.shots) {
        for (let k = 0; k <= 1; k += 0.1) {
          const c = s.cam(k, k * s.dur)
          // the leader, the tallest of them, fits standing between the bars; nobody is drawn bigger than the stills'
          // closer view (film round 1: medium-full at the stills' scale, never nearer)
          // (film round 8: a shot up at the beam, nobody in it, goes nearer, and its floor goes under the frame)
          expect(c.z, `${id} zoom`).toBeLessThanOrEqual(s.up ? 2.6 : 1.7)
          if (!s.up) expect(c.gy - 108 * c.z, `${id} head room`).toBeGreaterThanOrEqual(BAR)
          if (!s.up) expect(c.gy, `${id} feet`).toBeLessThanOrEqual(270 - BAR - 4)
          const [a, b] = SPAN[s.set]!
          expect(c.x - 240 / c.z, `${id} left`).toBeGreaterThanOrEqual(a - 1)
          expect(c.x + 240 / c.z, `${id} right`).toBeLessThanOrEqual(b + 1)
        }
      }
    }
  })

  it('cuts instead of moving the camera under Reduce Motion', () => {
    const c = cam(100, 1, 300, 1.2, 200, 210)
    expect(c(0).x).toBe(100)
    expect(c(1).x).toBe(300)
    const rm = cam(100, 1, 300, 1.2, 200, 210, true)
    const seen = new Set<number>()
    for (let k = 0; k <= 1; k += 0.05) seen.add(rm(k).x)
    expect([...seen].sort((p, q) => p - q)).toEqual([100, 300])
  })
})

/** Roughly where a standing figure's head and body are, in world pixels on its own depth row. */
const tall = (who: string): number => (who === 'leader' ? 104 : 78)
const headBox = (p: { x: number; y: number }, who: string) => ({ l: p.x - 10, r: p.x + 10, t: p.y - tall(who) + 2, b: p.y - tall(who) + 26 })
const bodyBox = (p: { x: number; y: number }, who: string) => ({ l: p.x - 13, r: p.x + 13, t: p.y - tall(who) + 6, b: p.y })
const cover = (a: { l: number; r: number; t: number; b: number }, b: { l: number; r: number; t: number; b: number }): number =>
  (Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t))) / ((a.r - a.l) * (a.b - a.t))

describe('the film shows who it happens to', () => {
  const HURT = new Set(['loin', 'tusker', 'marjoram', 'barnaby'])
  const upright = (p: { rot?: number; cut?: number; kneel?: boolean; sink?: number; view: string }) => Math.abs(p.rot ?? 0) < 0.2 && p.cut === undefined && !p.kneel && Math.abs(p.sink ?? 0) < 3

  it('never draws anyone standing over Loin\u2019s face, or over the face of whoever is being killed', () => {
    const bad: string[] = []
    for (const [idx, id] of ACT_ORDER.entries()) {
      for (const t of moments(id)) {
        const c = NightFilm.cast(idx, t)
        if (!c || c.set === 'post' || c.set === 'pov') continue
        const ps = [...c.f.people.entries()]
        for (const [vid, v] of ps) {
          if (!HURT.has(vid) || !upright(v.pose)) continue
          for (const [oid, o] of ps) {
            if (oid === vid || o.z <= v.z || !upright(o.pose)) continue
            // a body only covers a face drawn on the same screen rows: nearer people stand lower
            const shift = (o.pose.y - v.pose.y)
            const ob = bodyBox({ x: o.pose.x, y: o.pose.y - shift + shift }, o.who)
            if (cover(headBox(v.pose, v.who), { ...ob, t: ob.t, b: ob.b }) >= 1 / 3) bad.push(`${id} ${t.toFixed(2)}: ${oid} over ${vid}`)
          }
        }
      }
    }
    expect(bad).toEqual([])
  })

  it('keeps Loin in frame in his own shots, tied to the post from the tying on', () => {
    for (const [idx, id] of ACT_ORDER.entries()) {
      if (idx < ACT_ORDER.indexOf('loin.held')) continue
      const loin = ACTS[id]!.loin
      if (!loin) continue
      for (const t of moments(id, 0)) {
        const c = NightFilm.cast(idx, t)!
        if (c.set !== 'barn' && c.set !== 'post') continue
        const o = loin(c.f)
        if (!o || (o.mouth === undefined && o.eyes === undefined)) continue
        const p = c.f.people.get('loin')
        expect(p, `${id} ${t}`).toBeDefined()
        const sx = (p!.pose.x - c.cam.x) * c.cam.z + 240
        if (Math.abs(sx - 240) < 260) expect(sx, `${id} ${t}`).toBeGreaterThan(0)
      }
    }
  })

  it('has Loin at the post under every line from the tying on, the tying itself included', () => {
    // film round 3: he was missing for two seconds of the tying, under "They tie him to the post"
    const from = ACT_ORDER.indexOf('loin.tied'), to = ACT_ORDER.indexOf('handkerchief')
    const gone: string[] = []
    for (let idx = from; idx <= to; idx++) {
      const id = ACT_ORDER[idx]!
      for (const t of moments(id, 1)) {
        if (id === 'loin.tied' && t < 0.9) continue
        const c = NightFilm.cast(idx, t)
        if (!c || c.set !== 'barn') continue
        // only while the post is on screen
        if (Math.abs((LOIN.x - c.cam.x) * c.cam.z) > 230) continue
        if (!c.f.people.has('loin')) gone.push(`${id} ${t}`)
      }
    }
    expect(gone).toEqual([])
  })

  it('keeps everyone on the floor but whoever the act lifts or hangs', () => {
    const up: string[] = []
    for (const [idx, id] of ACT_ORDER.entries()) {
      const lifts = ACTS[id]!.lifts ?? []
      for (const t of moments(id, 1)) {
        const c = NightFilm.cast(idx, t)
        if (!c || c.set === 'post' || c.set === 'pov') continue
        for (const [pid, p] of c.f.people) {
          if (Math.abs(p.pose.rot ?? 0) >= 0.3 || p.pose.cut !== undefined) continue
          if (p.pose.y >= -16) continue
          if (lifts.some(([a, b, who]) => who === pid && t >= a && t <= b)) continue
          up.push(`${id} ${t}: ${pid} at ${p.pose.y.toFixed(0)}`)
        }
      }
    }
    expect(up).toEqual([])
  })

  it('has four of them with their hands on Barnaby in the river', () => {
    const contact = ACTS['barnaby.river']!.contact ?? []
    for (const id of ['r3', 'r4', 'r5', 'r6']) expect(contact.some(([, , a, b]) => (a === id && b === 'barnaby') || (b === id && a === 'barnaby')), id).toBe(true)
    const c = NightFilm.cast(ACT_ORDER.indexOf('barnaby.river'), 1.5)!
    expect(c.set).toBe('river')
    const bx = c.f.people.get('barnaby')!.pose.x
    for (const id of ['r3', 'r4', 'r5', 'r6']) {
      const hands = (c.f.people.get(id)!.pose.reach ?? []).flatMap((h) => (h ? [h] : []))
      expect(hands.length, id).toBeGreaterThan(0)
      expect(Math.min(...hands.map((h) => Math.abs(h.x - bx))), id).toBeLessThan(72)
    }
  })

  it('draws Marjoram at her own size all through, never shrunk to a bundle or grown', () => {
    for (const [idx, id] of ACT_ORDER.entries()) {
      for (const t of moments(id, 1)) {
        const c = NightFilm.cast(idx, t)
        const m = c?.f.people.get('marjoram')
        if (m) expect(m.pose.scale ?? 1, `${id} ${t}`).toBe(1)
      }
    }
  })

  it('puts nobody pink on screen but Loin, and never Hester at all', () => {
    for (const [idx, id] of ACT_ORDER.entries()) {
      for (const t of moments(id, 1)) {
        const c = NightFilm.cast(idx, t)
        if (!c) continue
        for (const [pid, p] of c.f.people) {
          expect(p.who, `${id} ${pid}`).not.toBe('hester')
          if (pid !== 'loin') expect(p.who, `${id} ${pid}`).not.toBe('loin')
        }
      }
    }
  })

  it('ends the iron with the iron in him and Loin screaming, and keeps him screaming under its line', () => {
    const idx = ACT_ORDER.indexOf('iron')
    for (const t of [actSeconds('iron') - 0.05, actSeconds('iron') + 3]) {
      const c = NightFilm.cast(idx, t)!
      expect(ACTS.iron!.loin!(c.f)?.mouth).toBe('scream')
      const leader = c.f.people.get('leader')!
      expect(leader.pose.hold?.[0]).toBe('iron.hot')
      expect(leader.pose.reach?.[0]).not.toBeNull()
    }
    // the hold goes on face on, still screaming at first
    const h = NightFilm.cast(ACT_ORDER.indexOf('iron.hold'), 0.5)!
    expect(ACTS['iron.hold']!.loin!(h.f)?.mouth).toBe('scream')
  })

  it('kills each of them where the story does, and leaves them where the night leaves them', () => {
    // Tusker on his knees at the block, then on the floor; Marjoram on her hook by the end of hers
    const cut = NightFilm.cast(ACT_ORDER.indexOf('tusker.cut'), actSeconds('tusker.cut') + 2)!
    expect(cut.f.people.get('tusker')!.pose.rot).toBeGreaterThan(1)
    const hooked = NightFilm.cast(ACT_ORDER.indexOf('lamp.hook'), REST)!
    expect(hooked.f.people.has('marjoram')).toBe(false)
    // Barnaby: held under, up out of the water time and again, then still and carried off round the bend
    const river = ACT_ORDER.indexOf('barnaby.river')
    const ups = moments('barnaby.river', 0).filter((t) => (NightFilm.cast(river, t)!.f.people.get('barnaby')?.pose.mouth ?? null) === 'open')
    expect(ups.length).toBeGreaterThan(3)
    const after = NightFilm.cast(ACT_ORDER.indexOf('river.after'), REST)!
    expect(after.f.people.get('barnaby')?.pose.x ?? 9999).toBeGreaterThan(760)
  })
})

describe('film round 6', () => {
  // the lines each act plays under, in order, as the full night plays them through to the yard
  const linesOf = (): Map<string, string[]> => {
    const out = new Map<string, string[]>()
    let cur: string | null = null
    let run = start(SCRIPTS['c4.dawn'] ?? [], new Set(['c4', 'c4.full']))
    for (let guard = 0; guard < 500; guard++) {
      const { run: on, beat } = next(run)
      run = on
      if (beat.kind === 'done') break
      if (beat.kind === 'run') { run = call(run, SCRIPTS[beat.script] ?? []); continue }
      if (beat.kind === 'act') { cur = beat.id; out.set(cur, []) }
      else if ((beat.kind === 'say' || beat.kind === 'narrate') && cur) out.get(cur)!.push(beat.text)
      else cur = null
    }
    return out
  }
  // a long line goes up as two subtitles, split at its sentences (game.ts `splitLong`): each read on its own
  const asShown = (text: string, split: boolean): number => {
    if (!split || text.length < 150) return readSeconds(text)
    const parts = text.match(/[^.?!\u2026]+[.?!\u2026]+[\u2019\u201d)]*\s*/g) ?? [text]
    const subs: string[] = []
    let cur = ''
    for (const p of parts) { if (cur && (cur + p).length > 150) { subs.push(cur); cur = '' } cur += p }
    if (cur) subs.push(cur)
    return subs.reduce((s, x) => s + readSeconds(x.trim()), 0)
  }

  it('comes up on each morning line inside the action it names, read as one subtitle or as two', () => {
    const lines = linesOf()
    const bad: string[] = []
    for (const id of ['dawn', 'dawn.yard', 'dawn.graves']) {
      const under = ACTS[id]!.under ?? []
      const ls = lines.get(id) ?? []
      expect(ls.length, id).toBeGreaterThan(0)
      expect(under.length, id).toBe(ls.length)
      for (const split of [false, true]) {
        let at = cueOf(id)
        for (const [i, text] of ls.entries()) {
          const [a, b] = under[i]!
          if (at < a || at > b) bad.push(`${id} line ${i} (${split ? 'split' : 'whole'}) at ${at.toFixed(1)} s, not in ${a}-${b}`)
          at += asShown(text, split)
        }
      }
    }
    expect(bad).toEqual([])
  })

  it('keeps the morning in the film to the burial, and ends each of its acts moving', () => {
    expect(ACT_ORDER.slice(-3)).toEqual(['dawn', 'dawn.yard', 'dawn.graves'])
    // no near-still ending: someone is still on the move over the act's last second
    for (const id of ['dawn', 'dawn.yard', 'dawn.graves']) {
      const idx = ACT_ORDER.indexOf(id as never)
      const end = actSeconds(id)
      const a = NightFilm.cast(idx, end - 1)!, b = NightFilm.cast(idx, end)!
      const moved = [...b.f.people.entries()].some(([who, p]) => { const q = a.f.people.get(who); return q && Math.hypot(p.pose.x - q.pose.x, p.pose.y - q.pose.y) > 8 })
      expect(moved, id).toBe(true)
    }
  })

  it('keeps the fights\u2019 heads a head apart but for the blows themselves', () => {
    // the blows are a fraction of a second each; only the two dragging him down at the bank hold on to him
    for (const id of ['barnaby.yard', 'barnaby.fights']) {
      for (const [t0, t1, a, b] of ACTS[id]!.contact ?? []) {
        const bank = id === 'barnaby.fights' && (a === 'r5' || a === 'r6')
        if (!bank) expect(t1 - t0, `${id} ${a}/${b}`).toBeLessThanOrEqual(1.0)
      }
    }
  })

  it('ignores Z for a moment after the picture changes hands', () => {
    expect(HANDOFF_GUARD).toBeGreaterThanOrEqual(0.5)
    expect(pastHandoff(10.0, 10.0)).toBe(false)
    expect(pastHandoff(10.0 + HANDOFF_GUARD - 0.05, 10.0)).toBe(false)
    expect(pastHandoff(10.0 + HANDOFF_GUARD, 10.0)).toBe(true)
    // nothing handed over yet: Z counts
    expect(pastHandoff(0, -9)).toBe(true)
  })
})

describe('film round 7', () => {
  /** A standing body's column on the screen's world: the middle of its head's width, from the head's top to its feet. */
  const column = (p: { pose: { x: number; y: number; rot?: number }; head: { l: number; r: number; t: number; x: number } | null }) => {
    if (!p.head || Math.abs(p.pose.rot ?? 0) > 0.6) return null
    const w = (p.head.r - p.head.l) * 0.3
    return { l: p.head.x - w, r: p.head.x + w, t: p.head.t, b: p.pose.y }
  }
  const HOISTS_AND_FIGHTS = ['tusker.hook', 'marjoram.hook', 'lamp.hook', 'barnaby.yard', 'barnaby.free', 'barnaby.fights']

  it('never stands one body inside another in the hoists and the fights, but where the act means them to touch', () => {
    const bad: string[] = []
    for (const id of HOISTS_AND_FIGHTS) {
      const idx = ACT_ORDER.indexOf(id)
      const contact = ACTS[id]!.contact ?? []
      for (let t = 0; t <= actSeconds(id) + 2; t += 0.05) {
        const c = NightFilm.cast(idx, t)
        if (!c || c.set === 'pov') continue
        const meant = (a: string, b: string) => contact.some(([t0, t1, p, q]) => t >= t0 && t <= t1 && (p === '*' || (p === a && q === b) || (p === b && q === a)))
        const half = 240 / c.cam.z
        const cols = [...c.f.people.entries()].map(([k, p]) => [k, column(p)] as const).filter(([, b]) => !!b && b.r > c.cam.x - half && b.l < c.cam.x + half).filter((x): x is [string, NonNullable<ReturnType<typeof column>>] => !!x[1])
        for (let i = 0; i < cols.length; i++) for (let j = i + 1; j < cols.length; j++) {
          const [ka, a] = cols[i]!, [kb, b] = cols[j]!
          const ox = Math.min(a.r, b.r) - Math.max(a.l, b.l), oy = Math.min(a.b, b.b) - Math.max(a.t, b.t)
          // side by side at the same depth, two bodies want half a body's width between them
          const near = Math.abs(a.b - b.b) < 16 && Math.abs((a.l + a.r) / 2 - (b.l + b.r) / 2) < (a.r - a.l + b.r - b.l) * 0.5 * (1.2 / 0.6)
          if (((ox > 0 && oy > 0 && ox * oy > 0.25 * Math.min((a.r - a.l) * (a.b - a.t), (b.r - b.l) * (b.b - b.t))) || near) && !meant(ka, kb)) bad.push(`${id} ${t.toFixed(2)}: ${ka} in ${kb}`)
        }
        // a body hauled up by its heels never passes through anyone standing
        for (const [kh, s] of c.f.hoisted) for (const [k, col] of cols) {
          if (meant(kh, k)) continue
          for (let q = 0.15; q <= 1; q += 0.05) {
            const x = s.x0 + (s.x1 - s.x0) * q, y = s.y0 + (s.y1 - s.y0) * q
            if (x > col.l - 8 && x < col.r + 8 && y > col.t && y < col.b) { bad.push(`${id} ${t.toFixed(2)}: ${kh} through ${k}`); break }
          }
        }
      }
    }
    expect(bad).toEqual([])
  })
  it('gives the burial a checkpoint of its own, put back as the yard act left it (film round 7)', () => {
    const sc = SCRIPTS['c4.dawn.graves'] ?? []
    expect(sc[0]).toEqual({ checkpoint: true })
    expect(isCheckpoint(sc)).toBe(true)
    expect(FILM_RUNS_ON.has('c4.dawn.graves')).toBe(true)
    expect(sc).toContainEqual({ stage: 'c4.barn', at: 'dawn.yard' })
    // the yard act's script runs on into it, and doesn't play the burial itself
    expect(JSON.stringify(SCRIPTS['c4.dawn.yard'])).toContain('"run":"c4.dawn.graves"')
    expect(JSON.stringify(SCRIPTS['c4.dawn.yard'])).not.toContain('"act":"dawn.graves"')
    // a reload there: the film set at the yard act's end, and only the graves play
    let run = start(sc, new Set(['c4', 'c4.full', 'c4.dawn']))
    const acts: string[] = []
    for (let guard = 0; guard < 50; guard++) {
      const { run: on, beat } = next(run)
      run = on
      if (beat.kind === 'done') break
      if (beat.kind === 'act') acts.push(beat.id)
    }
    expect(acts).toEqual(['dawn.graves'])
    const film = new NightFilm('c4.barn', (w) => w)
    film.set('dawn.yard')
    expect(film.busy).toBe(false)
    film.play('dawn.graves')
    expect(film.busy).toBe(true)
  })

  it('keeps Coyle’s head clear of Loin’s and his hand off Loin’s face in the morning (film round 7)', () => {
    const bad: string[] = []
    for (const id of ['dawn.yard', 'dawn.graves']) {
      const idx = ACT_ORDER.indexOf(id)
      for (let t = 0; t <= actSeconds(id); t += 0.05) {
        const c = NightFilm.cast(idx, t)
        if (!c || c.set !== 'yard') continue
        const l = c.f.people.get('loin'), k = c.f.people.get('coyle')
        if (!l?.head || !k?.head) continue
        const hand = k.pose.reach?.[0]
        if (hand && hand.x > l.head.l && hand.x < l.head.r && hand.y > l.head.t && hand.y < l.head.b) bad.push(`${id} ${t.toFixed(2)}: hand on his face`)
        // stood by him (not going by behind, as far back as the yard goes): the heads apart
        if (Math.abs(k.pose.y - l.pose.y) > 20) continue
        const ox = Math.min(l.head.r, k.head.r) - Math.max(l.head.l, k.head.l), oy = Math.min(l.head.b, k.head.b) - Math.max(l.head.t, k.head.t)
        if (ox > -2 && oy > -2) bad.push(`${id} ${t.toFixed(2)}: heads touch`)
      }
    }
    expect(bad).toEqual([])
  })
})

describe('film round 8', () => {
  /** How far up off a set's ground anyone may stand (world y of their feet; nearer is lower): the yard's ground starts at
   * 0, with the parked bikes standing just behind it; the barn's back wall stands on its floor further back. */
  const GROUND: Record<string, number> = { yard: -6, barn: -16, river: -16, lane: -16 }

  it('walks everyone on their set\u2019s ground, facing the way they go, but where the act lifts them or backs them off', () => {
    const bad: string[] = []
    for (const [idx, id] of ACT_ORDER.entries()) {
      const act = ACTS[id]!
      const lifts = act.lifts ?? [], backs = act.backs ?? []
      const seen = new Set<string>()
      const at = (t: number) => NightFilm.cast(idx, t)
      for (let t = 0.25; t <= actSeconds(id) + 1; t += 0.05) {
        const b = at(t)
        if (!b || b.set === 'post' || b.set === 'pov') continue
        // the ground: everyone standing (not lying, hung, in the water) on it
        for (const [pid, p] of b.f.people) {
          if (Math.abs(p.pose.rot ?? 0) >= 0.3 || p.pose.cut !== undefined) continue
          if (lifts.some(([x, y, w]) => w === pid && t >= x && t <= y)) continue
          if (p.pose.y < (GROUND[b.set] ?? -16) && !seen.has(`g${pid}`)) { seen.add(`g${pid}`); bad.push(`${id} ${t.toFixed(2)}: ${pid} off the ground at ${p.pose.y.toFixed(0)}`) }
        }
        // the way they face: anyone walking a path, going more than a few pixels, faces the way they go
        const near = [at(t - 0.25), at(t - 0.05), b, at(t + 0.05), at(t + 0.25)]
        if (near.some((q) => !q || q.set !== b.set)) continue
        for (const pid of b.f.walks) {
          const ps = near.map((q) => q!.f.people.get(pid))
          if (!near.every((q) => q!.f.walks.has(pid)) || ps.some((q) => !q)) continue
          const dx = ps[3]!.pose.x - ps[1]!.pose.x, wide = ps[4]!.pose.x - ps[0]!.pose.x
          if (Math.abs(dx) <= 1.5 || Math.abs(wide) <= 8 || Math.sign(dx) !== Math.sign(wide)) continue
          // (a turn on the spot, a step back in a fight, is a frame or two: someone walking backwards is all three)
          if ([ps[1], ps[2], ps[3]].some((q) => q!.pose.face === Math.sign(dx))) continue
          if (backs.some(([x, y, w]) => w === pid && t >= x && t <= y)) continue
          if (!seen.has(`f${pid}${Math.round(t)}`)) { seen.add(`f${pid}${Math.round(t)}`); bad.push(`${id} ${t.toFixed(2)}: ${pid} walks backwards`) }
        }
      }
    }
    expect(bad).toEqual([])
  })

  it('keeps Coyle off the air and his head out of Loin\u2019s in the morning, with no contact to excuse it', () => {
    for (const id of ['dawn', 'dawn.yard', 'dawn.graves']) {
      expect((ACTS[id]!.contact ?? []).filter(([, , a, b]) => a === 'coyle' || b === 'coyle'), id).toEqual([])
      const idx = ACT_ORDER.indexOf(id)
      for (let t = 0; t <= actSeconds(id) + 2; t += 0.05) {
        const c = NightFilm.cast(idx, t)
        const k = c?.f.people.get('coyle'), l = c?.f.people.get('loin')
        if (!c || !k?.head || !l?.head) continue
        expect(k.pose.y, `${id} ${t.toFixed(2)}`).toBeGreaterThanOrEqual(-6)
        const ox = Math.min(l.head.r, k.head.r) - Math.max(l.head.l, k.head.l)
        expect(ox, `${id} ${t.toFixed(2)}: Coyle's head over Loin's`).toBeLessThanOrEqual(0)
      }
    }
  })

  it('has Loin beside the sheet in the dawn, never on it, and on his feet between', () => {
    const idx = ACT_ORDER.indexOf('dawn')
    for (let t = 0; t <= actSeconds('dawn') + 2; t += 0.05) {
      const c = NightFilm.cast(idx, t)!
      const l = c.f.people.get('loin')
      if (!l || c.set !== 'yard') continue
      // sat at its head, stood or knelt past its foot, or on his feet along its near side: never knelt or sat over it
      const over = l.pose.x > 336 && l.pose.x < 470
      if (over) expect((l.pose.sink ?? 0) < 1 && !l.pose.kneel, `dawn ${t.toFixed(2)}`).toBe(true)
    }
  })

  it('goes up the barn to Pip on the last hook, and brings someone in at the door in the night', () => {
    const shots = ACTS['dawn.yard']!.shots
    const up = shots.find((s) => s.up)!
    expect(up.set).toBe('barn')
    expect(up.cam(1, up.dur).z).toBeGreaterThan(up.cam(0, 0).z * 1.6)
    expect(up.dur).toBeLessThan(8)
    // nobody in the shot up at the beam
    const idx = ACT_ORDER.indexOf('dawn.yard')
    let at = 0
    for (const s of shots) { if (s === up) break; at += s.dur }
    for (let t = at; t < at + up.dur; t += 0.25) expect([...NightFilm.cast(idx, t)!.f.people.keys()]).toEqual([])
    // "They bring someone else in": Marjoram at the door by the act's end, in a lantern's light
    const li = ACT_ORDER.indexOf('leader.listens')
    const end = NightFilm.cast(li, actSeconds('leader.listens'))!
    expect(end.f.people.get('marjoram')?.pose.x).toBeLessThan(1060)
    expect(end.f.lamps.length).toBeGreaterThan(0)
    // and the next act walks her on in from there
    const m0 = NightFilm.cast(ACT_ORDER.indexOf('marjoram.in'), 0)!.f.people.get('marjoram')
    expect(m0?.pose.x).toBe(end.f.people.get('marjoram')?.pose.x)
  })

  it('waits longer before a Z with nothing ahead goes to Pip after the film', () => {
    expect(PAL_HANDOFF_GUARD).toBeGreaterThanOrEqual(1.2)
    expect(palPastHandoff(10.9, 10)).toBe(false)
    expect(palPastHandoff(11.2, 10)).toBe(true)
  })
})

describe('film round 9', () => {
  /** A long line as the film shows it: two subtitles, split at a sentence where the whole runs past 150 characters. */
  const parts = (text: string): string[] => {
    if (text.length < 150) return [text]
    const ps = text.match(/[^.?!\u2026]+[.?!\u2026]+[\u2019\u201d)]*\s*/g) ?? [text]
    const out: string[] = []
    let cur = ''
    for (const p of ps) { if (cur && (cur + p).length > 150) { out.push(cur.trim()); cur = '' } cur += p }
    if (cur) out.push(cur.trim())
    return out
  }
  /** The dawn act's subtitles, each with the second it comes up, unhurried. */
  const dawnSubs = (): { text: string; at: number }[] => {
    const lines: string[] = []
    let run = start(SCRIPTS['c4.dawn'] ?? [], new Set(['c4', 'c4.full']))
    let on = false
    for (let guard = 0; guard < 200; guard++) {
      const { run: r, beat } = next(run)
      run = r
      if (beat.kind === 'done') break
      if (beat.kind === 'act') { if (on) break; on = beat.id === 'dawn'; continue }
      if (beat.kind === 'run') break
      if (on && (beat.kind === 'say' || beat.kind === 'narrate')) lines.push(beat.text)
    }
    const out: { text: string; at: number }[] = []
    let at = cueOf('dawn')
    for (const l of lines) for (const p of parts(l)) { out.push({ text: p, at }); at += readSeconds(p) }
    return out
  }
  const idx = ACT_ORDER.indexOf('dawn')

  it('has Loin sat by the sheet under "He\u2019s sitting in the yard with them", and cuts to Coyle with his own line', () => {
    const subs = dawnSubs()
    const sitting = subs.find((s) => s.text.startsWith('He\u2019s sitting'))!
    const sick = subs.find((s) => s.text.startsWith('Coyle is sick'))!
    expect(sitting).toBeDefined()
    expect(sick).toBeDefined()
    // sat at the sheet's head, in the shot, from the line's first moment to the cut
    for (let t = sitting.at; t < DAWN_CUT; t += 0.05) {
      const c = NightFilm.cast(idx, t)!
      const l = c.f.people.get('loin')!
      expect(c.set, `${t.toFixed(2)}`).toBe('yard')
      expect(l.pose.sink ?? 0, `dawn ${t.toFixed(2)}: sat`).toBeGreaterThan(5)
      expect(Math.abs((l.pose.x - c.cam.x) * c.cam.z), `dawn ${t.toFixed(2)}: in frame`).toBeLessThan(220)
    }
    // the cut to Coyle at the hedge comes with his line, not ahead of it
    expect(shotAt('dawn', DAWN_CUT - 0.05)!.i).toBe(shotAt('dawn', 0.5 + DAWN_CUT)!.i - 1)
    expect(Math.abs(sick.at - DAWN_CUT), `sick line at ${sick.at.toFixed(2)}`).toBeLessThan(0.35)
    const at = NightFilm.cast(idx, DAWN_CUT + 0.5)!
    expect(at.f.people.get('coyle')!.pose.lean ?? 0).toBeGreaterThan(0.5)
  })

  it('kneels Loin at the sheet\u2019s foot on one knee, not stooped on straight legs', () => {
    const c = NightFilm.cast(idx, 11.8)!
    const l = c.f.people.get('loin')!
    expect(l.pose.sink ?? 0).toBeGreaterThan(2)
    const [near, far] = l.pose.legs!
    // the near knee up in front, the far thigh back with its shin flat out behind
    expect(near.a).toBeGreaterThan(1)
    expect(far.a).toBeLessThan(0)
    expect(far.a - far.b).toBeLessThan(-1.4)
  })

  it('ends the dawn with Loin where the yard act opens him: sat at the sheet\u2019s head, the same way round', () => {
    const end = NightFilm.cast(idx, actSeconds('dawn'))!.f.people.get('loin')!.pose
    const open = NightFilm.cast(ACT_ORDER.indexOf('dawn.yard'), 0)!.f.people.get('loin')!.pose
    expect(end.x).toBe(open.x)
    expect(end.y).toBe(open.y)
    expect(end.face).toBe(open.face)
    expect(end.sink).toBe(open.sink)
    // and the last of him on screen before the cut is that
    const last = NightFilm.cast(idx, DAWN_CUT - 0.05)!.f.people.get('loin')!.pose
    expect([last.x, last.y, last.face, last.sink]).toEqual([open.x, open.y, open.face, open.sink])
  })

  it('brings Marjoram in through the moonlit door, framed in it, with the lantern carried out before her', () => {
    const li = ACT_ORDER.indexOf('leader.listens')
    const [l, r] = [B.door, B.door + B.doorW]
    let first = -1, framed = 0
    for (let t = 0; t <= actSeconds('leader.listens'); t += 0.05) {
      const c = NightFilm.cast(li, t)!
      const m = c.f.people.get('marjoram')
      if (m) {
        if (first < 0) first = t
        // never in from the frame's edge or round the wall: out past the door only behind its jambs, and seen in it
        if (m.pose.y < -10) {
          expect(m.pose.door, `${t.toFixed(2)}`).toEqual([l, r])
          if (m.pose.x > l + 10 && m.pose.x < r - 10) framed += 0.05
        }
        expect(m.pose.x, `${t.toFixed(2)}`).toBeLessThan(r + 2)
      }
      // the lantern in a hand, going out with them
      if (t >= 7.5 && t <= 9.4 && c.set === 'barn') expect(c.f.people.get('r9')?.pose.hold?.[0], `${t.toFixed(2)}`).toBe('lamp')
    }
    expect(first).toBeGreaterThan(9)
    expect(framed).toBeGreaterThan(0.4)
    // nobody's in the door gap when she comes: the knife man is still going out through it
    const c = NightFilm.cast(li, first)!
    const r10 = c.f.people.get('r10')!.pose
    expect(r10.x).toBeLessThan(r + 30)
  })

  it('lets a Z with nothing ahead go to Pip only after a pause, never one of a mash', () => {
    expect(PAL_PAUSE).toBeGreaterThanOrEqual(0.3)
    expect(palPastHandoff(30, 10, 0.06)).toBe(false)
    expect(palPastHandoff(30, 10, PAL_PAUSE)).toBe(true)
    expect(palPastHandoff(10.5, 10, 2)).toBe(false)
  })
})

describe('film round 10', () => {
  it('rides the lane under Reduce Motion on held framings that cut on with him: never an empty lane, never a stretch again', () => {
    const shot = laneShot(true)
    let lastX = -Infinity
    for (let st = 0; st <= LANE_END - LANE_GO; st += 0.05) {
      const c = shot.cam(st / shot.dur, st)
      // the camera only ever holds or cuts forward
      expect(c.x, `${st.toFixed(2)}`).toBeGreaterThanOrEqual(lastX)
      lastX = c.x
      // and he's always in the frame, bike and all
      const sx = (laneX(LANE_GO + st) - c.x) * c.z
      expect(Math.abs(sx), `${st.toFixed(2)}: ${sx.toFixed(0)}`).toBeLessThan(215)
    }
    // held, not moving: a handful of framings, cut between
    const xs = new Set<number>()
    for (let st = 0; st <= shot.dur; st += 0.05) xs.add(Math.round(shot.cam(st / shot.dur, st).x))
    expect(xs.size).toBeGreaterThan(1)
    expect(xs.size).toBeLessThan(8)
  })

  it('sits Loin down by the sheet over more than half a second, bent with a hand to the grass on the way', () => {
    const idx = ACT_ORDER.indexOf('dawn')
    expect(LOIN_UP[5] - LOIN_UP[4]).toBeGreaterThanOrEqual(0.6)
    let between = 0, prev = NightFilm.cast(idx, LOIN_UP[4])!.f.people.get('loin')!.pose.sink ?? 0
    for (let t = LOIN_UP[4] + 0.05; t <= LOIN_UP[5] + 0.01; t += 0.05) {
      const p = NightFilm.cast(idx, t)!.f.people.get('loin')!.pose
      const sink = p.sink ?? 0
      // never down more than a little in a twentieth of a second
      expect(sink - prev, `${t.toFixed(2)}`).toBeLessThan(0.6)
      prev = sink
      if (sink > 1.5 && sink < 4 && (p.lean ?? 0) > 0.3 && p.reach?.[0]) between++
    }
    expect(between).toBeGreaterThanOrEqual(3)
    // and sat well before "He's sitting..."
    expect(LOIN_UP[5]).toBeLessThan(14.8)
  })

  it('keeps the sheet’s foot out of the dawn’s first shot, never a corner at its edge', () => {
    const s0 = ACTS['dawn']!.shots[0]!
    for (const k of [0, 0.5, 0.75, 1]) {
      const c = s0.cam(k, k * s0.dur)
      expect((SHEET.x + 124 - c.x) * c.z + 240, `${k}`).toBeLessThan(0)
    }
  })

  it('frames Loin whole when loin.looks goes in on the block', () => {
    const idx = ACT_ORDER.indexOf('loin.looks')
    for (let t = 8.2; t <= actSeconds('loin.looks') + 2; t += 0.1) {
      const c = NightFilm.cast(idx, t)!
      const l = c.f.people.get('loin')
      if (!l) continue
      const left = c.cam.x - 240 / c.cam.z
      // wholly in (his near side clear of the edge) or wholly out
      const inside = l.pose.x - 24 > left, outside = l.pose.x + 24 < left
      expect(inside || outside, `${t.toFixed(1)}`).toBe(true)
    }
  })

  it('shows the holder’s blows close to and lit: in the barn, both of them big in the frame', () => {
    const idx = ACT_ORDER.indexOf('rider.after')
    for (const t of [15.3, 16.1, 16.9]) {
      const c = NightFilm.cast(idx, t)!
      expect(c.set).toBe('barn')
      expect(c.cam.z).toBeGreaterThan(1.5)
      expect(c.f.people.has('holder')).toBe(true)
      expect(c.f.lamps.length).toBeGreaterThan(0)
    }
  })

  it('keeps Pip’s pause rule to the hand-off’s mash: once Z has been let be, every press talks', () => {
    // straight after the hand-off a mash is for nobody
    expect(palPastHandoff(11.5, 10, 0.1, false)).toBe(false)
    // a pause settles it
    expect(palSettles(11.5, 10, PAL_PAUSE)).toBe(true)
    expect(palSettles(10.5, 10, 2)).toBe(false)
    // and then a quick press after her box closes is still her
    expect(palPastHandoff(40, 10, 0.2, true)).toBe(true)
    expect(palPastHandoff(40, 10, 0.05, true)).toBe(true)
  })

  it('keeps the room under the picture on a phone whatever loaded, and never says to turn the phone for a scene', () => {
    expect(roomKept(true)).toBe(true)
    expect(roomKept(false)).toBe(false)
    expect(roomShows({ film: false, riding: false, today: 'The bike.' })).toBe('next')
    expect(roomShows({ film: true, riding: false, today: 'x' })).toBe('subtitle')
    expect(roomShows({ film: false, riding: true, today: 'x' })).toBe('ride')
    expect(roomShows({ film: false, riding: false, today: null })).toBe('empty')
    expect(roomShows({ film: false, riding: false, talking: true, today: 'x' })).toBe('line')
    expect(roomShows({ film: true, riding: false, talking: true, today: 'x' })).toBe('subtitle')
  })
})

describe('film round 11', () => {
  it('keeps the riders off Tusker on his hook as he is opened: his head and body read between them from the first frame', () => {
    const idx = ACT_ORDER.indexOf('tusker.open')
    const hx = B.hooks[0]
    for (let t = 0; t < 4.4; t += 0.1) {
      const c = NightFilm.cast(idx, t)!
      // his head hangs at about hx +- 14, head down above the floor: the cutter's head left of it, the other's right
      const cutter = c.f.people.get('r7')!.head!, other = c.f.people.get('r5')!.head!
      expect(cutter.r, `${t.toFixed(1)}`).toBeLessThan(hx - 14)
      expect(other.l, `${t.toFixed(1)}`).toBeGreaterThan(hx + 16)
    }
  })
})

/** The light as round 10 worked it out, pixel by pixel over every lamp: the round 11 pass must give the same bytes. */
function oldLight(a: Uint8ClampedArray, m: Uint8ClampedArray | null, w: number, h: number, v: View, lamps: readonly Lamp[], amb: readonly [number, number, number], smooth: number, keep?: (x: number, y: number) => boolean): Uint8ClampedArray {
  const out = new Uint8ClampedArray(a.length)
  const isFig = (i: number): boolean => !!m && (m[i + 3] ?? 0) > 128 && m[i] === a[i] && m[i + 1] === a[i + 1] && m[i + 2] === a[i + 2]
  const ls = lamps.map((l) => ({ x: v.X(l.x), y: v.Y(l.y), r: Math.max(1, l.r * v.cam.z), t: l.tint, p: l.power ?? 1, dn: l.down ?? 1 }))
  const ox = Math.round(v.X(0)), oy = Math.round(v.Y(0))
  const box = ls.map((l) => ({ ...l, y0: l.y - (l.dn === 1 ? l.r : l.r / 1.6), y1: l.y + (l.dn === 1 ? l.r : l.r * l.dn), x0: l.x - l.r, x1: l.x + l.r }))
  for (let y = 0; y < h; y++) {
    const row = box.filter((l) => y >= l.y0 && y <= l.y1)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      if (keep?.(x, y)) { out[i] = a[i]!; out[i + 1] = a[i + 1]!; out[i + 2] = a[i + 2]!; out[i + 3] = 255; continue }
      let r = amb[0], gg = amb[1], b = amb[2]
      let best = 0, bdx = 0, bdy = 0, bt: readonly number[] = [1, 1, 1]
      const d = bayer(x - ox, y - oy)
      for (const l of row) {
        if (x < l.x0 || x > l.x1) continue
        const dx = x - l.x, dy = y - l.y
        const ey = l.dn === 1 ? dy : dy > 0 ? dy / l.dn : dy * 1.6
        const f = (1 - Math.sqrt(dx * dx + ey * ey) / l.r) * l.p
        if (f <= 0) continue
        const t5 = f * 5, k = Math.floor(t5)
        const q = lerp((k + (t5 - k > d ? 1 : 0)) / 5, f, smooth)
        r += l.t[0] * q; gg += l.t[1] * q; b += l.t[2] * q
        if (f > best) { best = f; bdx = dx; bdy = dy; bt = l.t }
      }
      let R = a[i]! * r, Gc = a[i + 1]! * gg, Bc = a[i + 2]! * b
      if (m && best > 0.06 && isFig(i)) {
        const sx = Math.abs(bdx) > Math.abs(bdy) * 0.45 ? -Math.sign(bdx) : 0
        const sy = Math.abs(bdy) > Math.abs(bdx) * 0.45 ? -Math.sign(bdy) : 0
        const nx = x + sx, ny = y + sy
        if (nx >= 0 && ny >= 0 && nx < w && ny < h && m[(ny * w + nx) * 4 + 3]! <= 128) { const k = Math.min(1, best * 2) * 210; R += k * bt[0]!; Gc += k * bt[1]!; Bc += k * bt[2]! }
      }
      out[i] = R; out[i + 1] = Gc; out[i + 2] = Bc; out[i + 3] = 255
    }
  }
  return out
}

describe('film round 11 (the light, a lamp at a time)', () => {
  it('lights a frame to the same bytes as the pixel-by-pixel pass, door kept, rim lit, below-nothing power and all', () => {
    const w = 96, h = 54
    let seed = 7
    const rnd = (): number => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff }
    for (let trial = 0; trial < 6; trial++) {
      const src = new Uint8ClampedArray(w * h * 4).map((_, i) => (i % 4 === 3 ? 255 : Math.floor(rnd() * 256)))
      // the people: a few boxes of the picture's own pixels, the rest clear
      const rim = new Uint8ClampedArray(w * h * 4)
      for (let k = 0; k < 4; k++) {
        const bx = Math.floor(rnd() * (w - 20)), by = Math.floor(rnd() * (h - 20))
        for (let y = by; y < by + 16; y++) for (let x = bx; x < bx + 12; x++) { const i = (y * w + x) * 4; rim[i] = src[i]!; rim[i + 1] = src[i + 1]!; rim[i + 2] = src[i + 2]!; rim[i + 3] = 255 }
      }
      let put: Uint8ClampedArray | null = null
      const canvas = { width: w, height: h }
      const g = { canvas, getImageData: () => ({ data: new Uint8ClampedArray(src) }), putImageData: (img: { data: Uint8ClampedArray }) => { put = img.data } }
      const rimC = { width: w, height: h, getContext: () => ({ getImageData: () => ({ data: rim }) }) }
      const v = new View(g as unknown as CanvasRenderingContext2D, { x: 40 + rnd() * 30, z: 0.6 + rnd() * 1.2, gy: 40 })
      const lamps: Lamp[] = [
        { x: 30, y: -20, r: 40, tint: [1, 0.8, 0.6], power: 1.7, down: 2 },
        { x: 50 + rnd() * 20, y: -10, r: 26, tint: [1, 0.84, 0.6], power: 0.9 },
        { x: 70, y: -30, r: 300, tint: [0.5, 0.54, 0.66], power: rnd() },
        { x: 20, y: 0, r: 30, tint: [0.75, 0.38, 0.16], power: trial === 3 ? -0.3 : 0.6 },
      ]
      const smooth = trial % 2 ? rnd() : 0
      const keep = trial > 2 ? { x0: 10.4, x1: 30.7, y0: 5.2, y1: 40.9 } : null
      lightPass(v, lamps, [0.13, 0.12, 0.22], smooth, keep, rimC as unknown as HTMLCanvasElement)
      const want = oldLight(src, rim, w, h, v, lamps, [0.13, 0.12, 0.22], smooth, keep ? (x, y) => x >= keep.x0 && x < keep.x1 && y >= keep.y0 && y < keep.y1 && !(rim[(y * w + x) * 4 + 3]! > 128) : undefined)
      expect(put, `${trial}`).not.toBeNull()
      const got = put as unknown as Uint8ClampedArray
      let off = 0
      for (let i = 0; i < want.length; i++) if (got[i] !== want[i]) off++
      expect(off, `${trial}`).toBe(0)
    }
  })

  it('makes no gradient and no filter in the film\'s drawing, and reads the frame only for the light', async () => {
    const fs = (await import(/* @vite-ignore */ ['node', 'fs'].join(':'))) as { readFileSync(path: string, enc: 'utf8'): string; readdirSync(path: string): string[] }
    const dir = `${(globalThis as unknown as { process: { cwd(): string } }).process.cwd()}/src/renderer/src/features/pokehog/art`
    const files = fs.readdirSync(dir).filter((f) => /^(film-|night-film)/.test(f) && f.endsWith('.ts') && !f.endsWith('.test.ts'))
    expect(files.length).toBeGreaterThan(6)
    let reads = 0
    for (const f of files) {
      const src = fs.readFileSync(`${dir}/${f}`, 'utf8')
      expect(src, f).not.toMatch(/create(Radial|Linear|Conic)Gradient|\.filter\s*=|ctx\.filter/)
      reads += (src.match(/getImageData\(0, 0, (w, h|W, H)\)/g) ?? []).length
    }
    // the light's own read of the frame and of the people (lightPass), `grade` where the light can't do it, and the
    // outline put round a cut puppet's part once, as it's made and kept (partsOf)
    expect(reads).toBe(4)
  })

  it('finds the map a run warps to next, for painting it before the hand-off', () => {
    const run = start(SCRIPTS['c4.dawn.graves']!, new Set())
    expect(warpAhead(run)).toBe('lowfield.yard')
    expect(warpAhead(start([{ narrate: 'x' }], new Set()))).toBeNull()
  })

  it('leaves where to go next out of the picture on a phone, where the room under it says it', () => {
    expect(objectiveInCanvas(true)).toBe(false)
    expect(objectiveInCanvas(false)).toBe(true)
  })
})
