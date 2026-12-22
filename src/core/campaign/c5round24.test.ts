// Round 24 of the Chapter 5 playtest, Chapter 4's live night: the dawn opens on Loin and the sheet before the camera
// goes to Bracken, Barnaby never claims the top of the long hill while he's still on it, and the iron still comes out
// of a forge (the night's stage now draws one).
import { describe, expect, it } from 'vitest'
import { SCRIPTS } from './index'
import { RIDES } from './world/rides'

// (film round 6) as the box plays it: each `if` on c4.full taken without it (the film's own framing is its acts)
type B = Record<string, unknown>
const box = (sc: readonly B[]): B[] => sc.flatMap((b) => ('if' in b ? box((b.else ?? []) as B[]) : [b]))
const lines = (id: string): { i: number; text?: string; camera?: unknown }[] =>
  box((SCRIPTS[id] ?? []) as readonly B[]).map((b, i) => {
    const o = b as { narrate?: string; say?: string; text?: string; camera?: unknown }
    return { i, text: o.narrate ?? o.text, camera: 'camera' in o ? o.camera : undefined }
  })

describe('Chapter 4, round 24', () => {
  it('opens the morning on Loin and the sheet, then goes to Bracken', () => {
    const dawn = [...lines('c4.dawn'), ...lines('c4.dawn.yard')]
    const sheet = dawn.find((b) => b.text?.startsWith('He sits beside them in the grass'))
    const bracken = dawn.find((b) => b.camera === 'bracken.after')
    expect(sheet).toBeDefined()
    expect(bracken).toBeDefined()
    expect(sheet!.i).toBeLessThan(bracken!.i)
    // nothing moves the camera off Loin before that first line
    expect(dawn.slice(0, sheet!.i).some((b) => b.camera !== undefined && b.camera !== null)).toBe(false)
  })

  it('never has Barnaby say he\u2019s at the top of the long hill short of it', () => {
    const hill = RIDES['c3.hill']!
    for (const l of hill.lines) if (l.who === 'barnaby' && l.at < 1) expect(l.text).not.toMatch(/I\u2019m at the top/i)
    const easy = hill.lines.find((l) => l.who === 'barnaby' && l.when === 'easy')
    expect(easy?.text).toMatch(/wait at the top/)
  })

  it('still takes the iron from the forge, with no em dash in anything new', () => {
    const night = JSON.stringify(SCRIPTS)
    expect(night).toMatch(/from the forge/)
    for (const t of [...lines('c4.dawn').map((b) => b.text ?? ''), ...RIDES['c3.hill']!.lines.map((l) => l.text)]) expect(t).not.toContain('\u2014')
  })
})
