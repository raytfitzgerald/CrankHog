// Chapter 8's twelfth playtest, held: Ivo and his lurcher sitting down on the raid's line that sits them, swapped for
// their held selves on the same tiles when the scene ends (never two of either, a reload or an old save alike); nobody
// standing in the parked Warden bike's back wheel; and the heath's opening framed with the second carter whole.
import { describe, expect, it } from 'vitest'
import { apart, covers, HEATH_OPENING, holds, LOW_DECOR, MAPS, npcsShown, SCRIPTS, type Step } from './index'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c2-hester.done', 'c3', 'c3.letter', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const C7_DONE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.choice', 'gristle', 'c5.done', 'c6', 'c6-kidlet.won', 'c6-agathe.won', 'c6.done', 'c6.choice', 'c7', 'c7.in', 'c7-ambush.won', 'c7-hootlet.won', 'c7-sable.won', 'c7.choice', 'c7.done', 'moth']
const PAN = [...C7_DONE, 'c8', 'c8-heath.won', 'c8.chase.ridden', 'c8.isolde', 'c8.isolde.morning', 'c8.form', 'c8.drills', 'fury.named', 'c8.pan', 'night', 'c8.ivo.1', 'c8.bracket.ridden', 'c8.bracket']
const RAID = [...PAN, 'c8-twins.won', 'c8-twins.done', 'squall']
const pan = MAPS['pan.flats']!
const raid = SCRIPTS['c8.raid']!
const STEPS: Record<string, readonly [number, number]> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }
const npc = (id: string) => pan.npcs.find((n) => n.id === id)!
const root = (s: string) => s.split('.')[0]
const sitsAt = raid.findIndex((s) => 'narrate' in s && s.narrate.includes('Ivo sits down on the salt'))

describe('p3-1: Ivo and the lurcher sit down on the line that sits them', () => {
  it('Ivo takes his sat look, and the lurcher walks to its held spot, before that narration and after the Wardens are in', () => {
    const before = raid.slice(0, sitsAt)
    const inAt = raid.findIndex((s) => 'set' in s && s.set === 'c8.raid.in')
    const look = before.findIndex((s) => 'look' in s && s.look === 'ivo')
    expect(look).toBeGreaterThan(inAt)
    expect(before[look]).toMatchObject({ look: 'ivo', as: npc('ivo.held').who })
    const walkAt = before.findIndex((s) => 'walk' in s && s.walk === 'lurcher')
    expect(walkAt).toBeGreaterThan(inAt)
    // (walked alongside the line, so it sits as it's said)
    const walk = before[walkAt] as { path: readonly string[]; together?: boolean }
    expect(walk.together).toBe(true)
    let [x, y] = [npc('lurcher').x, npc('lurcher').y]
    for (const d of walk.path) { x += STEPS[d]![0]; y += STEPS[d]![1] }
    expect([x, y]).toEqual([npc('lurcher.held').x, npc('lurcher.held').y])
  })
  it('each held self stands on the tile the scene leaves them on, with the same root, so the scene\u2019s end is a swap, not a second one', () => {
    for (const [was, held] of [['ivo', 'ivo.held'], ['lurcher', 'lurcher.held']] as const) {
      expect(root(npc(was).id)).toBe(root(npc(held).id))
      expect(root(npc(was).who)).toBe(root(npc(held).who))
    }
    expect([npc('ivo').x, npc('ivo').y]).toEqual([npc('ivo.held').x, npc('ivo.held').y])
  })
  it('never two of either: standing before the Wardens are in (a reload restarts the scene there), held after (an old save)', () => {
    const count = (flags: readonly string[], who: string) => npcsShown(pan, new Set(flags)).filter((n) => root(n.id) === who).length
    for (const flags of [[...RAID, 'c8.raid', 'c8.raid.up'], [...RAID, 'c8.raid', 'c8.raid.in', 'c8.raid.ask'], [...RAID, 'c8.raid', 'c8.raid.in', 'c8.raid.bikes', 'c8.raid.ask']]) {
      expect(count(flags, 'ivo'), flags.join()).toBe(1)
      expect(count(flags, 'lurcher'), flags.join()).toBe(1)
    }
    const at = new Set([...RAID, 'c8.raid', 'c8.raid.up'])
    expect(npcsShown(pan, at).map((n) => n.id)).toEqual(expect.arrayContaining(['ivo', 'lurcher']))
  })
  it('the lurcher\u2019s way to its spot is clear once the Wardens stand where they walked to', () => {
    // the first Warden ends along row 5 at (7,5), past both tiles it steps through
    const wardenWalk = raid.find((s) => 'walk' in s && s.walk === 'warden.pan') as { path: readonly string[] }
    const come = raid.find((s) => 'come' in s && s.come === 'warden.pan') as Extract<Step, { come: string }>
    let [x, y] = come.at ?? [0, 0]
    for (const d of wardenWalk.path) { x += STEPS[d]![0]; y += STEPS[d]![1] }
    for (const t of [[6, 5], [5, 5]]) expect(t).not.toEqual([x, y])
  })
})

describe('p3-2: nobody stands in the parked bike\u2019s back wheel by Ivo', () => {
  const blocked = (flags: readonly string[]) => (pan.decor ?? []).filter((d) => d.block && holds(new Set(flags), d.when) && covers(d, 4, 6))
  it('the tile east of the bike at (3,6) is kept clear once the Wardens are in, while that bike is there', () => {
    const bike = (pan.decor ?? []).find((d) => d.who === 'bike.warden' && d.x === 3 && d.y === 6)!
    expect(bike).toBeTruthy()
    for (const flags of [[...RAID, 'c8.raid', 'c8.raid.in', 'c8.raid.bikes'], [...RAID, 'c8.raid', 'c8.raid.in'], [...RAID, 'c8.raid', 'c8.raid.in', 'c8.raid.bikes', 'c8.twins.held']]) {
      expect(blocked(flags).length, flags.join()).toBeGreaterThan(0)
      expect(holds(new Set(flags), bike.when) || (pan.decor ?? []).some((d) => d.who === 'bike.warden' && d.x === 3 && d.y === 6 && holds(new Set(flags), d.when))).toBe(true)
    }
    // (not while the first Warden comes in by it, nor once the bikes are gone)
    expect(blocked([...RAID, 'c8.raid', 'c8.raid.bikes'])).toHaveLength(0)
    expect(blocked([...RAID, 'c8.raid', 'c8.raid.in', 'c8.raid.bikes', 'c8.twins.held', 'c8.twins.gone'])).toHaveLength(0)
    expect(blocked([...RAID, 'c8.raid', 'c8.raid.in', 'c8.raid.away', 'c8.done'])).toHaveLength(0)
  })
  it('it is low and empty: Loin talking to the sat Ivo from below him is never pushed aside or lifted by it', () => {
    const tile = (pan.decor ?? []).find((d) => d.block && d.x === 4 && d.y === 6)!
    expect(LOW_DECOR.has(tile.who)).toBe(true)
    const out = apart({ x: 4, y: 5, dir: 'up' }, [{ x: 4, y: 4, low: true, dir: 'down' }, { x: 4, y: 6, fixed: true, low: true }])
    expect(out.me).toBe(0)
    expect(out.meDy).toBe(0)
  })
  it('no script walks anyone onto it once it\u2019s there (only the first Warden comes in on it, before the Wardens are in)', () => {
    const comes = Object.values(SCRIPTS).flat().filter((s) => 'come' in s && s.at?.[0] === 4 && s.at[1] === 6) as Extract<Step, { come: string }>[]
    expect(comes.map((s) => s.come)).toEqual(['warden.pan'])
    expect(raid.indexOf(comes[0]!)).toBeLessThan(raid.findIndex((s) => 'set' in s && s.set === 'c8.raid.in'))
  })
})

describe('p3-3: the heath\u2019s opening frames the second carter whole', () => {
  const open = SCRIPTS['c8.open']!
  it('one camera, set before the fade in, a little east of a tile\u2019s middle, held through all three lines', () => {
    const cams = open.filter((s) => 'camera' in s)
    expect(cams[0]).toEqual({ camera: HEATH_OPENING })
    expect(open.indexOf(cams[0]!)).toBeLessThan(open.findIndex((s) => 'fade' in s && s.fade === 'in'))
    expect(cams.slice(1)).toEqual([{ camera: null }])
    expect(open.findIndex((s) => 'camera' in s && s.camera === null)).toBeGreaterThan(open.findIndex((s) => 'narrate' in s && s.narrate.startsWith('And Family riders')))
  })
  it('the picture\u2019s west edge a few pixels in: the carter at (19,8) whole on the right, Gristle at Loin\u2019s heel whole on the left', () => {
    // the renderer centres a camera tile in the 480 wide picture, tiles 16 grid pixels at 1.5 (24 px)
    const TP = 24, W = 480
    const [cx] = HEATH_OPENING.split(',').map(Number) as [number]
    const left = cx * TP + TP / 2 - W / 2
    expect(left).toBeGreaterThanOrEqual(6)
    expect(left).toBeLessThanOrEqual(10)
    const carter = MAPS['heath.road']!.npcs.find((n) => n.id === 'carter2')!
    // a person's sprite is 24 x 30 units (36 px) wide at most, centred on its tile
    expect(carter.x * TP + TP / 2 + 18 - left).toBeLessThanOrEqual(W + 4)
    expect(carter.x * TP + TP / 2 + 18 - left).toBeGreaterThan(W - 8)
  })
})
