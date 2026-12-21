// Chapter 4's full version (December 2026, Ray: "why is the family butchering scene only on sir loins face"): the
// night with its pictures between Loin's close-ups. Every line of the shorter version is still there, in order; the
// pictures come in the story's order and only in the full version; the night's checkpoints are where they were, so a
// reload lands where it did; and a game that began the night in the shorter version keeps it.
import { describe, expect, it } from 'vitest'
import { call, isCheckpoint, next, opensScene, SCRIPTS, start, type Beat, type Step } from './index'

interface Played { lines: string[]; stills: string[]; checkpoints: string[]; closeups: string[] }

/** Plays a script through as the game would, following its runs, with these flags. */
function play(id: string, flags: readonly string[]): Played {
  const out: Played = { lines: [], stills: [], checkpoints: [], closeups: [] }
  let run = start(SCRIPTS[id] ?? [], new Set(flags))
  for (let guard = 0; guard < 2000; guard++) {
    const { run: on, beat } = next(run)
    run = on
    const b: Beat = beat
    if (b.kind === 'done') return out
    if (b.kind === 'say' || b.kind === 'narrate') out.lines.push(b.text)
    if (b.kind === 'still' && b.id) out.stills.push(b.id)
    if (b.kind === 'closeup' && b.who) out.closeups.push(b.who)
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

describe('the night, the full version', () => {
  it('plays now: the chapter sets c4.full, never c4.short', () => {
    const open = JSON.stringify(SCRIPTS['c4.open'])
    expect(open).toContain('"set":"c4.full"')
    expect(open).not.toContain('"set":"c4.short"')
  })

  it('shows its pictures in the story\u2019s order', () => {
    expect(full.stills).toEqual([
      'c4.barn', 'c4.stool', 'c4.tusker', 'c4.hook',
      'c4.gloves', 'c4.gloves', 'c4.marjoram', 'c4.tub', 'c4.hester', 'c4.lamp',
      'c4.plough', 'c4.river', 'c4.river.after', 'c4.iron', 'c4.handkerchief',
      'c4.sunrise', 'c4.crate',
    ])
  })

  it('keeps every line of the shorter version, in order, and adds none', () => {
    expect(full.lines).toEqual(short.lines)
    expect(full.lines.length).toBeGreaterThan(40)
    for (const l of ['Tusker. They take him first because he fights.', 'They put her in the tub.', 'That was untidy.', 'The river can have what\u2019s left.', 'They never looked in the crate.']) {
      expect(full.lines.some((x) => x.includes(l)), l).toBe(true)
    }
  })

  it('puts the pictures by the lines they belong to', () => {
    const at = (still: string) => {
      const steps = Object.values(SCRIPTS).flat()
      const flat: Step[] = []
      const walk = (ss: readonly Step[]) => { for (const s of ss) { flat.push(s); if ('if' in s) { walk(s.then); if (s.else) walk(s.else) } } }
      walk(steps)
      const i = flat.findIndex((s) => 'still' in s && s.still === still)
      const after = flat.slice(i).find((s) => 'narrate' in s || 'say' in s)
      return after && ('narrate' in after ? after.narrate : 'say' in after ? after.text : '')
    }
    expect(at('c4.barn')).toMatch(/^Everyone in Lowfield knows what the tub is for/)
    expect(at('c4.stool')).toMatch(/^The leader pulls up a stool/)
    expect(at('c4.tusker')).toMatch(/^Tusker\. They take him first/)
    expect(at('c4.hook')).toMatch(/^They hang him from the first hook/)
    expect(at('c4.marjoram')).toMatch(/^Marjoram\. She walks in/)
    expect(at('c4.hester')).toMatch(/^Hester gets out of the house/)
    expect(at('c4.lamp')).toMatch(/^Later he hears it come back up the lane/)
    expect(at('c4.river')).toMatch(/^Four of them hold him under/)
    expect(at('c4.iron')).toMatch(/^In the grey light the leader/)
    expect(at('c4.handkerchief')).toMatch(/^Then he crouches in front of the post/)
    expect(at('c4.sunrise')).toMatch(/^He puts his gloves back on/)
  })

  it('goes back to Loin\u2019s face between the pictures, with the faces of before', () => {
    expect([...new Set(full.closeups)]).toEqual(['loin', 'loin.hurt', 'loin.branded'])
    // the morning lets go of the face, and with it the last picture
    expect(JSON.stringify(SCRIPTS['c4.dawn'])).toContain('"closeup":null')
  })
})

describe('the night\u2019s checkpoints, unchanged', () => {
  it('are the same scenes, in the same order, in both versions', () => {
    expect(full.checkpoints).toEqual(['c4.night.hours', 'c4.night.barnaby', 'c4.night.end', 'c4.dawn'])
    expect(short.checkpoints).toEqual(full.checkpoints)
  })

  it('each starts on a face, so a reload into it shows Loin before its picture', () => {
    for (const id of ['c4.night.hours', 'c4.night.barnaby', 'c4.night.end']) {
      const sc = SCRIPTS[id]!
      expect(sc[0], id).toEqual({ checkpoint: true })
      expect(sc[1], id).toMatchObject({ closeup: expect.stringMatching(/^loin/) })
      expect(opensScene(sc), id).toBe(true)
    }
  })

  it('a reload at each checkpoint plays the rest of the night from its first line, pictures and all', () => {
    const fromHours = play('c4.night.hours', [...NIGHT_FLAGS, 'c4.full'])
    expect(fromHours.lines[0]).toMatch(/^Every hour after that/)
    expect(fromHours.stills[0]).toBe('c4.gloves')
    const fromBarnaby = play('c4.night.barnaby', [...NIGHT_FLAGS, 'c4.full'])
    expect(fromBarnaby.lines[0]).toMatch(/^Barnaby\. They save him for the end/)
    expect(fromBarnaby.stills[0]).toBe('c4.plough')
    const fromEnd = play('c4.night.end', [...NIGHT_FLAGS, 'c4.full'])
    expect(fromEnd.lines[0]).toMatch(/^He puts his gloves back on/)
    expect(fromEnd.stills).toEqual(['c4.sunrise', 'c4.crate'])
    expect(full.lines.slice(-fromEnd.lines.length)).toEqual(fromEnd.lines)
  })
})

describe('a night begun before the full version', () => {
  it('stays on Loin\u2019s face: no pictures without c4.full', () => {
    expect(short.stills).toEqual([])
    expect(play('c4.night.barnaby', [...NIGHT_FLAGS, 'c4.short']).stills).toEqual([])
  })

  it('a still beat is a beat of its own, and null takes it down', () => {
    expect(next(start([{ still: 'x' }], new Set())).beat).toEqual({ kind: 'still', id: 'x' })
    expect(next(start([{ still: null }], new Set())).beat).toEqual({ kind: 'still', id: null })
    expect(opensScene([{ still: 'x' }])).toBe(true)
  })
})

describe('the warning', () => {
  it('comes first, says what\u2019s shown and how, and still has no skip', () => {
    const warn = JSON.stringify(SCRIPTS['c4.warn'])
    expect(warn).toContain('Before Chapter 4.')
    expect(warn).toContain('in pictures')
    expect(warn).toContain('There\u2019s no skip')
    expect(warn).not.toContain('shorter version')
    expect(warn).toContain('in full')
    expect(warn).not.toContain('shadow')
  })
})
