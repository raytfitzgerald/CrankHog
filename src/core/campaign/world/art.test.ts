// The art Ray okayed on 18 December, held in the world: the night's closeups move from Loin's face to his face after
// the glove and then at the brand; the riders' black bikes stand in the yard only while they're there; Coyle's
// tricycle stands beside him on Fair day and by his loft (whole in Chapter 2, in bits after the Fair), each on open
// ground where nobody stands.
import { describe, expect, it } from 'vitest'
import { holds, MAPS, SCRIPTS, tileAt, type Step } from './index'

function closeups(steps: readonly Step[]): (string | null)[] {
  const out: (string | null)[] = []
  for (const s of steps) {
    if ('closeup' in s) out.push(s.closeup)
    if ('choice' in s) s.then.forEach((t) => out.push(...closeups(t)))
    if ('if' in s) { out.push(...closeups(s.then)); if (s.else) out.push(...closeups(s.else)) }
  }
  return out
}

describe('the night, on Loin\u2019s face', () => {
  it('goes from scared, to hurt by the glove, to the brand, and lets go', () => {
    // (the night's last lines are a checkpoint of their own, which puts the branded face back up as it starts)
    const all = Object.values(SCRIPTS).flatMap((s) => closeups(s))
    expect([...new Set(all)]).toEqual(['loin', 'loin.hurt', 'loin.branded', null])
    // (in the shorter version: the full version's night is on the stage, with no face at all)
    const end = SCRIPTS['c4.night.end']?.[1]
    expect(end && 'if' in end ? end.else?.[0] : null).toEqual({ closeup: 'loin.branded', mood: 2 })
  })
})

describe('bikes and the tricycle on the maps', () => {
  const at = (map: string, who: string, flags: string[]) =>
    (MAPS[map]?.decor ?? []).filter((d) => d.who === who && holds(new Set(flags), d.when))

  it('puts the riders\u2019 bikes in the yard only while the riders are', () => {
    // the leader's, standing under him end on, and the eight ridden side on (the three ridden end on, and the leader's,
    // show their near wheels over their riders)
    expect(at('lowfield.yard', 'bike.rider', ['c4', 'c4.lights'])).toHaveLength(9)
    expect(at('lowfield.yard', 'bike.rider.near', ['c4', 'c4.lights'])).toHaveLength(4)
    expect(at('lowfield.yard', 'bike.rider', ['c4'])).toHaveLength(0)
    // the morning after, one is left: the rider Barnaby killed never rode it away
    expect(at('lowfield.yard', 'bike.rider', ['c4', 'c4.lights', 'c4.dawn'])).toHaveLength(0)
    expect(at('lowfield.yard', 'bike.rider.down', ['c4', 'c4.lights', 'c4.dawn'])).toHaveLength(1)
  })

  it('stands the tricycle by Coyle, whole until the Fair and in bits after', () => {
    expect(at('lowfield.green', 'trike', ['c3', 'c3.letter'])).toHaveLength(1)
    expect(at('lowfield.green', 'trike', ['c3', 'c3.letter', 'c3-fair.done'])).toHaveLength(0)
    expect(at('lowfield.lane', 'trike', ['c2'])).toHaveLength(1)
    expect(at('lowfield.lane', 'trike', ['c2', 'c3'])).toHaveLength(0)
    expect(at('lowfield.lane', 'trike.bits', ['c2', 'c3', 'c3-fair.done'])).toHaveLength(1)
    expect(at('lowfield.lane', 'trike.bits', ['c2', 'c3', 'c3-fair.done', 'c4', 'c4.lights'])).toHaveLength(0)
  })

  it('never stands a bike on a wall, a door or a person', () => {
    for (const [id, map] of Object.entries(MAPS)) {
      for (const d of map.decor ?? []) {
        if (!['trike', 'trike.bits', 'bike.rider', 'bike.rider.down'].includes(d.who)) continue
        expect(tileAt(map, d.x, d.y)?.walk, `${id} ${d.who} ${d.x},${d.y}`).toBe(true)
        expect(map.warps.some((w) => w.x === d.x && w.y === d.y), `${id} warp`).toBe(false)
        // a bike someone sits astride (the riders at midsummer) is under its rider, shown when he is; any other stands clear
        const on = (map.npcs ?? []).filter((n) => n.x === d.x && n.y === d.y)
        const ridden = d.held || (d.who === 'bike.rider' && !!d.when?.includes('c4.lights') && !d.when.includes('c4.dawn'))
        if (ridden) expect(on.filter((n) => n.when === d.when).map((n) => n.who), `${id} ${d.x},${d.y}`).toEqual([expect.stringMatching(/^(rider|leader)$/)])
        else expect(on, `${id} ${d.who} on someone`).toEqual([])
      }
    }
  })
})
