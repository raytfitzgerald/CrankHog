import { describe, expect, it } from 'vitest'
import { EVERY_KIND } from '@core/battles/pets'
import { frameOf, Ink, PET_DRAWINGS } from './index'

describe('the arena’s pet drawings', () => {
  it('has one for every pet that can fight', () => {
    expect(EVERY_KIND.map((k) => k.id).filter((id) => !PET_DRAWINGS[id])).toEqual([])
  })

  it('draws each in every mood, all finite numbers', () => {
    const odd: string[] = []
    for (const [id, d] of Object.entries(PET_DRAWINGS))
      for (const mood of [
        { t: 0, hurt: false, tired: false },
        { t: 3.7, hurt: true, tired: false },
        { t: 12.2, hurt: false, tired: true },
      ]) {
        const ink = new Ink()
        d.draw(ink, mood)
        const made = JSON.stringify(ink, (_, v: unknown) => (typeof v === 'number' && !Number.isFinite(v) ? 'NaN' : v))
        if (made.length < 200 || /NaN|undefined|Infinity/.test(made)) odd.push(id)
      }
    expect(odd).toEqual([])
  })

  it.each([0, 1, 2, 3, 4, 5])('keeps every one inside its frame, whatever it’s doing, so none is ever cut off (part %i)', (n) => {
    const out: string[] = []
    for (const [id, d] of Object.entries(PET_DRAWINGS).filter((_, i) => i % 6 === n)) {
      const [x0, y0, x1, y1] = frameOf(d)
      for (let i = 0; i < 16; i++) {
        const ink = new Ink()
        d.draw(ink, { t: 0.19 + i * 1.73, hurt: i % 5 === 4, tired: i % 7 === 6 })
        const [a, b, c, e] = ink.bounds()
        // room left over for the outline and the tufts
        if (a < x0 + 1.5 || b < y0 + 1.5 || c > x1 - 1.5 || e > y1 - 1.5) {
          out.push(`${id} ${[a - x0, b - y0, x1 - c, y1 - e].map((v) => v.toFixed(1)).join(' ')}`)
          break
        }
      }
    }
    expect(out).toEqual([])
  })
})
