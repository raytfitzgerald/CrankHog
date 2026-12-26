// (Chapter 8 round 11) Short phones held sideways: the pad gives way to a menu or a choice, a bigger phone puts the pad
// in a column of its own beside the picture, and a story ride reads in words in the side column.
import { describe, expect, it } from 'vitest'
import { besidePadWidth, PAD_COLUMN, padColumn, rideCopy, sidePad } from './phone-room'

describe('the pad beside the picture', () => {
  it('a whole pad while walking, keys alone under a plain line, none under a menu or a choice', () => {
    expect(sidePad('next', false)).toBe('full')
    expect(sidePad('empty', false)).toBe('full')
    expect(sidePad('line', false)).toBe('keys')
    expect(sidePad('subtitle', false)).toBe('keys')
    expect(sidePad('line', true)).toBe('none')
  })
  it('a column of its own only on a bigger touch phone held sideways whose picture fills the height', () => {
    const o = { coarse: true, fitted: false, shownW: 480, gridW: 480, innerH: 375, short: 740 }
    expect(padColumn(o)).toBe(true)
    expect(padColumn({ ...o, coarse: false })).toBe(false)
    expect(padColumn({ ...o, fitted: true })).toBe(false)
    expect(padColumn({ ...o, innerH: 844 })).toBe(false)
  })
  it('the picture as large as the room leaves beside the column, never taller than the window', () => {
    const r = besidePadWidth({ room: 880, tall: 300, gridW: 480, gridH: 270, steps: [480, 960] })
    expect(r.w).toBeLessThanOrEqual(880 - PAD_COLUMN - 8)
    expect((r.w * 270) / 480).toBeLessThanOrEqual(300)
    expect(besidePadWidth({ room: 700, tall: 270, gridW: 480, gridH: 270, steps: [480] })).toEqual({ w: 480, smooth: false })
  })
})

describe('a story ride in words', () => {
  const base = { power: '120 % FTP: Your pace', title: 'The heath: after them:', clock: '4:32 ridden', speed: '23 mph', fury: { named: false, value: '?' }, say: null, brief: null }
  it('never two colons running, and no fury before it has a name', () => {
    const lines = rideCopy(base)
    expect(lines.map((l) => l.text).join('\n')).not.toMatch(/::|: ·|Fury \?/)
    expect(lines[1]?.text).toBe('The heath: after them \u00b7 4:32 ridden')
  })
  it('the fury once named, and the line from the road, else the brief', () => {
    expect(rideCopy({ ...base, fury: { named: true, value: '40 %' } }).some((l) => l.text === 'Fury 40 %')).toBe(true)
    const said = rideCopy({ ...base, say: { name: 'Loin', text: 'Come back.' }, brief: { label: 'The ride', text: 'As hard as you can.' } })
    expect(said.at(-1)).toEqual({ kind: 'say', name: 'Loin', text: 'Come back.' })
    expect(rideCopy({ ...base, brief: { label: 'The ride', text: 'As hard as you can.' } }).at(-1)?.name).toBe('The ride')
  })
})
