// The fifteenth playtest's fixes, held: Bracken never repeats Barnaby's advice however often he's been talked to,
// Loin steps aside from someone asleep on the grass above him rather than wearing her as a hat, and Pip on Hester's
// hand at the Chapter 2 night note is held, so she's drawn in front of Hester.
import { describe, expect, it } from 'vitest'
import { apart, MAPS, next, pick, SCRIPTS, start, STEP_UP_DOWN, type Flags } from './index'

/** Plays a script to its end, Z through every line, and returns what was said and the flags after. */
function play(id: string, flags: Flags): { said: string[]; flags: Flags } {
  let run = start(SCRIPTS[id]!, flags)
  const said: string[] = []
  for (;;) {
    const out = next(run)
    run = out.run
    if (out.beat.kind === 'done') return { said, flags: run.flags }
    if (out.beat.kind === 'say' || out.beat.kind === 'narrate') said.push(out.beat.text)
  }
}

/** Talks to someone on the green the way the game does: the first talk rule that holds. */
function talk(npc: string, flags: Flags): { said: string[]; flags: Flags } {
  const n = MAPS['lowfield.green']!.npcs.find((x) => x.id === npc)!
  return play(pick(n.talk!, flags)!.script, flags)
}

const GREEN = new Set(['c3', 'c3.letter', 'c3.green'])
const ADVICE = /out-spin|wear her down/i

describe('Barnaby\u2019s advice about Bracken', () => {
  it('is never given again by Bracken, however many times Barnaby was talked to first', () => {
    for (const times of [1, 2, 3, 4]) {
      let flags: Flags = GREEN
      for (let i = 0; i < times; i++) flags = talk('barnaby.fair', flags).flags
      const b = talk('bracken.fair', flags)
      expect(b.said.join(' ')).not.toMatch(ADVICE)
      expect(b.said.join(' ')).toMatch(/heard every word/)
    }
  })

  it('is given once by Barnaby too, talked to over and over', () => {
    let flags: Flags = GREEN
    const all: string[] = []
    for (let i = 0; i < 4; i++) {
      const t = talk('barnaby.fair', flags)
      all.push(...t.said)
      flags = t.flags
    }
    expect(all.filter((l) => ADVICE.test(l))).toHaveLength(1)
  })

  it('comes from Bracken when she is talked to first, and Barnaby moves on from it', () => {
    const b = talk('bracken.fair', GREEN)
    expect(b.said.join(' ')).toMatch(ADVICE)
    const a = talk('barnaby.fair', b.flags)
    expect(a.said.join(' ')).not.toMatch(ADVICE)
  })
})

describe('someone asleep on the grass above Loin', () => {
  it('has him step aside, where someone lying flat does not', () => {
    // Hester asleep on 15,9 against Barnaby on 14,9, Loin on 15,10 below her
    const barnaby = { x: 14, y: 9 }
    expect(apart({ x: 15, y: 10 }, [barnaby, { x: 15, y: 9, low: true, feet: true }]).me).toBe(STEP_UP_DOWN)
    expect(apart({ x: 15, y: 10 }, [{ x: 15, y: 9, low: true }]).me).toBe(0)
  })

  it('never moves her, and never lifts him onto her', () => {
    const out = apart({ x: 15, y: 10 }, [{ x: 15, y: 9, low: true, feet: true }])
    expect(out.spots).toEqual([0])
    expect(out.dys).toEqual([0])
    expect(out.meDy).toBeGreaterThanOrEqual(0)
  })

  it('needs no step from beside or above her', () => {
    const hester = { x: 15, y: 9, low: true, feet: true }
    expect(apart({ x: 15, y: 8 }, [hester]).me).toBe(0)
    expect(apart({ x: 16, y: 9 }, [hester]).me).toBe(0)
  })
})

describe('Pip on Hester\u2019s hand at the night note', () => {
  it('is held, so she is drawn in front of Hester rather than hidden behind her head', () => {
    const pips = (MAPS['lowfield.yard']!.decor ?? []).filter((d) => d.who === 'pip' && d.x === 18 && d.y === 9)
    expect(pips).toHaveLength(2)
    for (const p of pips) expect(p.held).toBe(true)
  })
})
