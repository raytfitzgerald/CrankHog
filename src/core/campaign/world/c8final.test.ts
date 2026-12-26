// Chapter 8's final check: an old one-scene raid's done save leaves the Pan empty but for the crab; the camp lines say
// what the picture shows; nobody stands on the cart's rope; and Loin never steps aside under someone sat a row up.
import { describe, expect, it } from 'vitest'
import { holds } from '../../world/flags'
import { npcsShown } from '../../world/map'
import { apart } from './apart'
import { MAPS, SCRIPTS } from './index'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c2-hester.done', 'c3', 'c3.letter', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const C7_DONE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.choice', 'gristle', 'c5.done', 'c6', 'c6-kidlet.won', 'c6-agathe.won', 'c6.done', 'c6.choice', 'c7', 'c7.in', 'c7-ambush.won', 'c7-hootlet.won', 'c7-sable.won', 'c7.choice', 'c7.done', 'moth']
const PAN = [...C7_DONE, 'c8', 'c8-heath.won', 'c8.chase.ridden', 'c8.isolde', 'c8.isolde.morning', 'c8.form', 'c8.drills', 'fury.named', 'c8.pan', 'night', 'c8.ivo.1', 'c8.bracket.ridden', 'c8.bracket', 'c8-twins.won', 'c8-twins.done', 'squall']
const pan = MAPS['pan.flats']!
const text = (id: string) => JSON.stringify(SCRIPTS[id])

describe('bug A: an old raid\u2019s done save', () => {
  for (const ending of ['c8.twins.held', 'c8.twins.fined']) {
    it(`leaves only the unfought crab on the Pan (${ending}), with or without c8.raid.in`, () => {
      const old = [...PAN, 'c8.raid', 'c8.choice', ending, 'c8.twins.gone', 'c8.done', 'c8.fans.gone']
      for (const flags of [old, [...old, 'c8.raid.in']]) {
        expect(npcsShown(pan, new Set(flags)).map((n) => n.id)).toEqual(['crab'])
      }
    })
  }
  it('before the raid the twins and the crowd are there as ever', () => {
    const ids = npcsShown(pan, new Set(PAN)).map((n) => n.id)
    expect(ids).toEqual(expect.arrayContaining(['ivo', 'lurcher', 'pan.rider', 'pan.rider2', 'pan.rider3']))
  })
})

describe('bugs B and C: the camp lines match the Pan and the picture', () => {
  it('Hask says Ivo shook his hand, never that he thanked him (he said nothing more)', () => {
    expect(text('c8.hask.done')).not.toContain('thanked')
    expect(text('c8.hask.done')).toContain('He shook my hand.')
  })
  it('Fenn on the cart faces it, open-eyed', () => {
    expect(text('c8.fenn.cart')).not.toContain('eyes shut')
    expect(text('c8.fenn.cart')).not.toContain('back to the cart')
    const fenn = MAPS['heath.camp']!.npcs.find((n) => n.id === 'fenn.cart')!
    expect(fenn.dir).toBe('left')
  })
})

describe('bug D: nobody stands on the rope between cart Fenn and the Warden', () => {
  it('(22,10) is blocked while they\u2019re at camp', () => {
    const camp = MAPS['heath.camp']!
    const flags = new Set([...PAN, 'c8.raid', 'c8.raid.in', 'c8.choice', 'c8.twins.held', 'c8.twins.gone', 'c8.done'])
    expect(camp.decor?.some((d) => d.x === 22 && d.y === 10 && d.block && holds(flags, d.when))).toBe(true)
  })
})

describe('bug E: Loin never steps aside under someone sat a row up', () => {
  it('on (3,5) with Gristle on (2,4), held Ivo sat on (4,4) and the bike below, he stays put', () => {
    const out = apart({ x: 3, y: 5, dir: 'up' }, [{ x: 2, y: 4 }, { x: 4, y: 4, low: true, sits: true }, { x: 3, y: 6, fixed: true }])
    expect(out.me).toBeLessThanOrEqual(0)
  })
  it('with the left side free he steps left, away from the sat man', () => {
    const out = apart({ x: 3, y: 5, dir: 'up' }, [{ x: 4, y: 4, low: true, sits: true }, { x: 3, y: 6, fixed: true }])
    expect(out.me).toBe(-12)
  })
  it('with nobody sat, the step aside is as before', () => {
    const out = apart({ x: 3, y: 5, dir: 'up' }, [{ x: 2, y: 4 }, { x: 3, y: 6, fixed: true }])
    expect(out.me).toBe(12)
  })
})
