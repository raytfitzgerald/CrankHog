// Chapter 4's full version: the night acted out live in the barn (December 2026, Ray: "get rid of all the face close
// up shots in the family butcher scenes and make it more action and less still frames please"). Every line of the
// shorter version is still there, in order, with one line added; no face close-ups; the only still left is Hester's,
// since she's a child and never on the stage; the night's checkpoints are where they were, with one more at its start,
// and each puts the barn back as it stood; and a game that began the night in the shorter version keeps it.
import { describe, expect, it } from 'vitest'
import { call, isCheckpoint, MAPS, next, opensScene, resumeWith, SCRIPTS, start, type Beat } from './index'

interface Played { lines: string[]; stills: string[]; checkpoints: string[]; closeups: string[]; acts: string[]; stages: { id: string | null; at?: string }[]; warps: string[] }

/** Plays a script through as the game would, following its runs, with these flags. */
function play(id: string, flags: readonly string[]): Played {
  const out: Played = { lines: [], stills: [], checkpoints: [], closeups: [], acts: [], stages: [], warps: [] }
  let run = start(SCRIPTS[id] ?? [], new Set(flags))
  for (let guard = 0; guard < 3000; guard++) {
    const { run: on, beat } = next(run)
    run = on
    const b: Beat = beat
    if (b.kind === 'done') return out
    if (b.kind === 'say' || b.kind === 'narrate') out.lines.push(b.text)
    if (b.kind === 'still' && b.id) out.stills.push(b.id)
    if (b.kind === 'closeup' && b.who) out.closeups.push(b.who)
    if (b.kind === 'act') out.acts.push(b.id)
    if (b.kind === 'stage') out.stages.push(b.at ? { id: b.id, at: b.at } : { id: b.id })
    if (b.kind === 'warp') out.warps.push(b.to.map)
    if (b.kind === 'choice') throw new Error('no choices in the night')
    if (b.kind === 'run') {
      const sc = SCRIPTS[b.script]
      if (!sc) throw new Error(b.script)
      if (isCheckpoint(sc)) out.checkpoints.push(b.script)
      run = call(run, sc)
    }
  }
  throw new Error('never ends')
}

const NIGHT_FLAGS = ['c4', 'night', 'c4.lights', 'c4.hester.in']
const full = play('c4.night', [...NIGHT_FLAGS, 'c4.full'])
const short = play('c4.night', [...NIGHT_FLAGS, 'c4.short'])
const ADDED = 'They lift her out of the tub and hang her on the next hook, beside him.'

describe('the night, the full version', () => {
  it('plays now: the chapter sets c4.full, never c4.short', () => {
    const open = JSON.stringify(SCRIPTS['c4.open'])
    expect(open).toContain('"set":"c4.full"')
    expect(open).not.toContain('"set":"c4.short"')
  })

  it('has no face close-ups, and no still but Hester\u2019s', () => {
    expect(full.closeups).toEqual([])
    expect(full.stills).toEqual(['c4.hester'])
  })

  it('is acted out in the barn, act after act, from the first line to the crate and the morning after', () => {
    expect(full.acts.length).toBeGreaterThan(25)
    expect(full.acts[0]).toBe('barn.in')
    // (film round 5: the morning after in the film's frame, Coyle finding him, before the yard takes over)
    // (film round 6: and on in it through the yard, Coyle back with the cart, and the burial)
    expect(full.acts.slice(-4)).toEqual(['crate', 'dawn', 'dawn.yard', 'dawn.graves'])
    expect(new Set(full.acts).size).toBe(full.acts.length)
    expect(full.stages[0]).toEqual({ id: 'c4.barn' })
    // the morning takes the stage down, after the burial (film round 7: the burial a checkpoint of its own)
    expect(JSON.stringify(SCRIPTS['c4.dawn.graves'])).toContain('"stage":null')
  })

  it('keeps every line of the shorter version, in order, and adds only the one', () => {
    expect(full.lines.filter((l) => l !== ADDED)).toEqual(short.lines)
    expect(full.lines.filter((l) => l === ADDED)).toHaveLength(1)
    expect(full.lines.length).toBeGreaterThan(40)
    for (const l of ['Tusker. They take him first because he fights.', 'They put her in the tub.', 'That was untidy.', 'The river can have what\u2019s left.', 'They never looked in the crate.']) {
      expect(full.lines.some((x) => x.includes(l)), l).toBe(true)
    }
  })

  it('puts the acts by the lines they belong to', () => {
    const lineAfter = (act: string): string => {
      const flat: unknown[] = []
      const walk = (x: unknown): void => { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') { flat.push(x); Object.values(x).forEach(walk) } }
      for (const id of ['c4.night.barn', 'c4.night.tusker', 'c4.night.hours', 'c4.night.marjoram', 'c4.night.hester', 'c4.night.barnaby', 'c4.night.iron', 'c4.night.end']) walk(SCRIPTS[id])
      const i = flat.findIndex((s) => (s as { act?: string }).act === act)
      const after = flat.slice(i).find((s) => 'narrate' in (s as object) || 'say' in (s as object)) as { narrate?: string; text?: string } | undefined
      return after?.narrate ?? after?.text ?? ''
    }
    expect(lineAfter('barn.in')).toMatch(/^Everyone in Lowfield knows what the tub is for/)
    expect(lineAfter('stool')).toMatch(/^The leader pulls up a stool/)
    expect(lineAfter('tusker.in')).toMatch(/^Tusker\. They take him first/)
    expect(lineAfter('tusker.hook')).toMatch(/^They hang him from the first hook/)
    expect(lineAfter('marjoram.in')).toMatch(/^Marjoram\. She walks in/)
    expect(lineAfter('marjoram.hook')).toBe(ADDED)
    expect(lineAfter('lamp.back')).toMatch(/^Later he hears it come back up the lane/)
    expect(lineAfter('barnaby.free')).toMatch(/^Near dawn he gets his hands free/)
    expect(lineAfter('barnaby.fights')).toMatch(/^Then he fights the rest of them/)
    expect(lineAfter('barnaby.river')).toMatch(/^Four of them hold him under/)
    // round 25: the walk in and the forge under the line that tells it, the iron into him under the mark's line
    expect(lineAfter('iron.walk')).toMatch(/^In the grey light the leader/)
    // round 26: the press and the scream before the line that tells them, the aftermath before the mark's
    expect(lineAfter('iron')).toMatch(/^He takes an iron from the forge/)
    expect(lineAfter('iron.hold')).toMatch(/^The Hogfather\u2019s mark/)
    expect(lineAfter('handkerchief')).toMatch(/^Then he crouches in front of the post/)
    expect(lineAfter('riders.go')).toMatch(/^He puts his gloves back on/)
    expect(lineAfter('crate')).toBe('They never looked in the crate.')
  })

  it('shows Hester only as her picture, running, and never on the stage', () => {
    expect(full.acts.some((a) => a.includes('hester'))).toBe(false)
    const hours = JSON.stringify(SCRIPTS['c4.night.hester'])
    expect(hours).toContain('"still":"c4.hester"')
    expect(hours).toContain('"still":null')
  })
})

describe('the night\u2019s checkpoints', () => {
  it('are the scenes they were, in the same order, with the barn\u2019s first in front in the full version', () => {
    // (film round 1: one more as Marjoram is brought in, and one as the morning comes out into the yard)
    expect(full.checkpoints).toEqual(['c4.night.barn', 'c4.night.tusker', 'c4.night.hours', 'c4.night.marjoram', 'c4.night.hester', 'c4.night.barnaby', 'c4.night.iron', 'c4.night.end', 'c4.dawn', 'c4.dawn.yard', 'c4.dawn.graves'])
    expect(short.checkpoints).toEqual(['c4.night.hours', 'c4.night.barnaby', 'c4.night.end', 'c4.dawn', 'c4.dawn.yard'])
  })

  it('each puts Loin back at the post and the barn back as it stood, in the full version', () => {
    for (const [id, at] of [['c4.night.tusker', 'nod'], ['c4.night.hours', 'tusker.open'], ['c4.night.marjoram', 'leader.listens'], ['c4.night.hester', 'marjoram.hook'], ['c4.night.barnaby', 'untidy'], ['c4.night.iron', 'river.after'], ['c4.night.end', 'handkerchief']] as const) {
      const from = play(id, [...NIGHT_FLAGS, 'c4.full'])
      expect(from.warps[0], id).toBe('lowfield.barn.night')
      expect(from.stages[0], id).toEqual({ id: 'c4.barn', at })
      // the barn as it stood is the acts before the checkpoint's own, so nothing plays twice
      expect(full.acts.indexOf(from.acts[0]!), id).toBe(full.acts.indexOf(at) + 1)
      expect(opensScene(SCRIPTS[id]!), id).toBe(true)
    }
  })

  it('a reload at each checkpoint plays the rest of the night from its first line', () => {
    const fromHours = play('c4.night.hours', [...NIGHT_FLAGS, 'c4.full'])
    expect(fromHours.lines[0]).toMatch(/^Every hour after that/)
    const fromBarnaby = play('c4.night.barnaby', [...NIGHT_FLAGS, 'c4.full'])
    expect(fromBarnaby.lines[0]).toMatch(/^Barnaby\. They save him for the end/)
    const fromEnd = play('c4.night.end', [...NIGHT_FLAGS, 'c4.full'])
    expect(fromEnd.lines[0]).toMatch(/^He puts his gloves back on/)
    expect(fromEnd.acts).toEqual(['riders.go', 'crate', 'dawn', 'dawn.yard', 'dawn.graves'])
    expect(full.lines.slice(-fromEnd.lines.length)).toEqual(fromEnd.lines)
    for (const id of ['c4.night.barn', 'c4.night.tusker', 'c4.night.hours', 'c4.night.marjoram', 'c4.night.hester', 'c4.night.barnaby', 'c4.night.iron', 'c4.night.end', 'c4.dawn', 'c4.dawn.yard', 'c4.dawn.graves']) {
      expect(SCRIPTS[id]?.[0], id).toEqual({ checkpoint: true })
      expect(resumeWith(id, SCRIPTS), id).toBe(id)
    }
  })

  it('the barn at night is a map of its own, reached by the night, with the yard through its door', () => {
    const barn = MAPS['lowfield.barn.night']
    expect(barn).toBeDefined()
    expect(full.warps).toContain('lowfield.barn.night')
    expect(barn!.warps.every((w) => MAPS[w.to.map])).toBe(true)
  })
})

describe('a night begun before the full version', () => {
  it('stays on Loin\u2019s face: no stage and no pictures without c4.full', () => {
    expect(short.stills).toEqual([])
    expect(short.acts).toEqual([])
    expect(short.stages.filter((s) => s.id)).toEqual([])
    expect(short.closeups[0]).toBe('loin')
    expect(play('c4.night.barnaby', [...NIGHT_FLAGS, 'c4.short']).acts).toEqual([])
  })

  it('stage and act beats are beats of their own, and a null stage takes it down', () => {
    expect(next(start([{ stage: 'x' }], new Set())).beat).toEqual({ kind: 'stage', id: 'x' })
    expect(next(start([{ stage: 'x', at: 'y' }], new Set())).beat).toEqual({ kind: 'stage', id: 'x', at: 'y' })
    expect(next(start([{ stage: null }], new Set())).beat).toEqual({ kind: 'stage', id: null })
    expect(next(start([{ act: 'a' }], new Set())).beat).toEqual({ kind: 'act', id: 'a' })
    expect(opensScene([{ stage: 'x' }])).toBe(true)
  })
})

describe('the warning', () => {
  it('comes first, says what\u2019s shown and how, and still has no skip', () => {
    const warn = JSON.stringify(SCRIPTS['c4.warn'])
    expect(warn).toContain('Before Chapter 4.')
    expect(warn).toContain('a film of the whole night')
    expect(warn).toContain('in full and explicit')
    expect(warn).toContain('every death as it happens')
    expect(warn).toContain('There\u2019s no skip')
    expect(warn).not.toContain('shorter version')
    expect(warn).not.toContain('shadow')
    expect(warn).not.toContain('\u2014')
  })
})
