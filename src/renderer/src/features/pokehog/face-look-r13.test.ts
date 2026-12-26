// (Chapter 8 round 13) A portrait is the person's own face whatever look a scene left them in: a look that's only how
// they're placed (Ivo sat on the salt, the door guard sat, Wren sat) shows the person, never a blank pig; a look with a
// face of its own (the collector bareheaded) shows that. And a turned phone settles its scroll, a toolbar never does.
import { describe, expect, it } from 'vitest'
import { MAPS, SCRIPTS } from '@core/campaign'
import { C } from '../world-art/cast.js'
import { faceLook } from './face-look'
import { newShape, settlesAfterTurn, TURN_CLAMP_MS } from './phone-room'

const inCast = (l: string) => Object.prototype.hasOwnProperty.call(C, l)
/** Every `{ look, as }` beat in every chapter's scripts. */
function looks(): { look: string; as: string }[] {
  const out: { look: string; as: string }[] = []
  const walk = (v: unknown) => {
    if (Array.isArray(v)) { v.forEach(walk); return }
    if (!v || typeof v !== 'object') return
    const o = v as Record<string, unknown>
    if (typeof o.look === 'string' && typeof o.as === 'string') out.push({ look: o.look, as: o.as })
    Object.values(o).forEach(walk)
  }
  walk(Object.values(SCRIPTS))
  return out
}
const whoOf = (id: string): string | undefined => {
  for (const m of Object.values(MAPS)) { const n = m.npcs.find((p) => p.id === id); if (n) return n.who }
  return undefined
}

describe('p1-1: a portrait in a placed look is the person\u2019s own face', () => {
  it('Ivo sat on the salt is Ivo, the door guard sat is the door guard, Wren sat in her cap is Wren in her cap', () => {
    expect(faceLook('ivo.sat', 'ivo', inCast)).toBe('ivo')
    expect(faceLook('doorguard.sat', 'doorguard', inCast)).toBe('doorguard')
    expect(faceLook('wren.sat', 'wren.cap', inCast)).toBe('wren.cap')
    expect(faceLook(undefined, 'ivo.sat', inCast)).toBe('ivo')
  })
  it('a look with a face of its own keeps it, lying in the road keeps the face, and nobody in a look is just themselves', () => {
    expect(faceLook('collector.bare', 'collector', inCast)).toBe('collector.bare')
    expect(faceLook('nightrider.capless.lying', 'nightrider', inCast)).toBe('nightrider.capless')
    expect(faceLook('tollrider.lying', 'tollrider', inCast)).toBe('tollrider')
    expect(faceLook(undefined, 'isolde', inCast)).toBe('isolde')
  })
  it('every look beat in Chapters 1 to 8 gives a face the cast draws, the person\u2019s own', () => {
    const all = looks().filter((l) => !l.as.startsWith('bike.'))
    expect(all.length).toBeGreaterThan(10)
    for (const { look, as } of all) {
      const who = whoOf(look) ?? look
      const face = faceLook(as, who, inCast)
      expect(inCast(face), `${look} as ${as}`).toBe(true)
      expect(face.split('.')[0], `${look} as ${as}`).toBe((inCast(as) ? as : who).split('.')[0])
    }
  })
})

describe('p2-1: the scroll settles only after a real change of shape', () => {
  it('a toolbar coming or going (the height alone) is not one; a turn or a wider window is', () => {
    expect(newShape({ w: 667, h: 375 }, { w: 667, h: 395 })).toBe(false)
    expect(newShape({ w: 390, h: 844 }, { w: 390, h: 790 })).toBe(false)
    expect(newShape({ w: 1280, h: 900 }, { w: 1280, h: 720 })).toBe(false)
    expect(newShape({ w: 667, h: 375 }, { w: 375, h: 667 })).toBe(true)
    expect(newShape({ w: 1280, h: 900 }, { w: 1000, h: 900 })).toBe(true)
    expect(newShape({ w: 700, h: 690 }, { w: 700, h: 710 })).toBe(true)
  })
  it('never once the player has scrolled since the turn; the browser\u2019s own scroll as it lands doesn\u2019t count', () => {
    expect(settlesAfterTurn({ turnedAt: 1000, handAt: -1e9 })).toBe(true)
    expect(settlesAfterTurn({ turnedAt: 1000, handAt: 900 })).toBe(true)
    expect(settlesAfterTurn({ turnedAt: 1000, handAt: 1000 + TURN_CLAMP_MS })).toBe(true)
    expect(settlesAfterTurn({ turnedAt: 1000, handAt: 1100 })).toBe(false)
  })
})
