import { describe, expect, it } from 'vitest'
import { EVERY_KIND } from '@core/battles/pets'
import { Ink, PET_DRAWINGS } from './index'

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
})
