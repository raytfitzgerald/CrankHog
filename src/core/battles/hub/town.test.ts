import { describe, expect, it } from 'vitest'
import { GYMS } from '../gyms'
import { GUARDS, GYM_TRAINERS, TRAINERS, practiceLevel, replayPractice, takePracticeTurn } from '../trainers'
import { tileAt } from '../../world/map'
import { PROPS, PROP_SIZE } from './props'
import { facing, gymMapId, HUB, HUB_START, hideAt, hubPlace, hubProblems, outdoorOf, reachable, safeStart, TOWNS } from './town'

describe('the town', () => {
  it('has the people who talk about a quest’s trouble say otherwise once it’s put right (the players’ test)', () => {
    const marks = new Map<string, string>()
    for (const pl of Object.values(HUB)) for (const p of pl.people) if (p.after) marks.set(p.name, p.after.mark)
    expect(marks.get('Miller’s widow')).toBe('turning')
    expect(marks.get('Baker')).toBe('turning')
    expect(marks.get('Granary keeper')).toBe('turning')
    for (const [who, mark] of [['Lighthouse keeper', 'lit'], ['Nell’s farmhand', 'geese'], ['Commodore Pell', 'yacht'], ['Lampman', 'caves'], ['Bothy keeper', 'warm'], ['Bell keeper', 'aurora']] as const)
      expect(marks.get(who), who).toBe(mark)
  })

  it('is well made: every door lands on floor, everyone and everything can be reached', () => {
    expect(hubProblems()).toEqual([])
  })
  it('puts every prop where it fits: on tiles nobody walks, none in anyone’s way', () => {
    const left = PROPS.filter((pr) => {
      const place = HUB[pr.map]!
      const [w, h] = PROP_SIZE[pr.kind]
      for (let y = pr.y; y < pr.y + h; y++) for (let x = pr.x; x < pr.x + w; x++) if (place.map.rows[y]?.[x] !== 'X') return true
      return place.people.some((q) => q.x >= pr.x && q.x < pr.x + w && q.y >= pr.y && q.y < pr.y + h)
    })
    expect(left.map((pr) => `${pr.map} ${pr.kind} ${pr.x},${pr.y}`)).toEqual([])
  })
  it('has every gym, with its leader inside and a door in from a town, and every trainer out somewhere', () => {
    const all = Object.values(HUB)
    for (const g of GYMS) {
      const place = hubPlace(gymMapId(g.id))
      expect(place?.people[0]?.action).toEqual({ k: 'gym', gymId: g.id })
      // in from a town straight to the leader, or into the gym's first room on the way to them
      const id = gymMapId(g.id)
      expect(all.some((p) => !p.map.indoors && p.doors.some((d) => d.to.map === id || d.to.map.startsWith(`${id}.`)))).toBe(true)
    }
    for (const t of TRAINERS) expect(all.filter((p) => p.people.some((q) => q.action?.k === 'trainer' && q.action.trainerId === t.id))).toHaveLength(1)
  })
  it('puts each gym trainer in its own gym, shutting the way on to its leader, at six, four and two levels under them', () => {
    const all = Object.values(HUB)
    for (const t of GYM_TRAINERS) {
      const home = all.filter((p) => p.people.some((q) => q.action?.k === 'trainer' && q.action.trainerId === t.id))
      expect(home).toHaveLength(1)
      expect(home[0]!.map.id.startsWith(gymMapId(t.gym!))).toBe(true)
      expect(t.level).toBeLessThan(GYMS.find((g) => g.id === t.gym)!.level)
      expect(t.id.startsWith('tr.guard.')).toBe(true)
    }
    // Rook's: in through the loft and the slipway, each door up shut by its trainer, the way back down never shut
    const loft = HUB['hub.gym.quay.loft']!
    const slip = HUB['hub.gym.quay.slip']!
    expect(HUB['hub.quay']!.doors.some((d) => d.to.map === loft.map.id)).toBe(true)
    expect(HUB['hub.quay']!.doors.some((d) => d.to.map === gymMapId('gym.quay'))).toBe(false)
    expect(loft.doors.find((d) => d.to.map === slip.map.id)?.gate).toBe('tr.guard.gym.quay.1')
    expect(slip.doors.find((d) => d.to.map === gymMapId('gym.quay'))?.gates).toEqual(['tr.guard.gym.quay.2', 'tr.guard.gym.quay.3'])
    expect(HUB[gymMapId('gym.quay')]!.doors.every((d) => d.to.map === slip.map.id && !d.gate)).toBe(true)
    expect(slip.doors.some((d) => d.to.map === loft.map.id && !d.gate)).toBe(true)
  })
  it('works through Nell’s hay barn, Mags’s goose run and maze, Otto’s three floors and Wren’s wind tunnel, to each leader', () => {
    const chain = (rooms: string[], gyms: string, trainers: string[][], out = 'hub.millbrook') => {
      const leader = gymMapId(gyms)
      expect(HUB[out]!.doors.some((d) => d.to.map === rooms[0])).toBe(true)
      expect(HUB[out]!.doors.some((d) => d.to.map === leader)).toBe(false)
      rooms.forEach((id, i) => {
        const next = rooms[i + 1] ?? leader
        expect(HUB[id]!.doors.find((d) => d.to.map === next)?.gates ?? [], id).toEqual(trainers[i])
      })
    }
    expect(HUB['hub.gym.yard.hay']!.doors.find((d) => d.to.map === gymMapId('gym.yard'))?.gates).toEqual(['tr.guard.gym.yard.1'])
    expect(HUB['hub.town']!.doors.some((d) => d.to.map === gymMapId('gym.yard'))).toBe(false)
    chain(['hub.gym.green.run', 'hub.gym.green.maze'], 'gym.green', [['tr.guard.gym.green.1'], ['tr.guard.gym.green.2', 'tr.guard.gym.green.3']])
    chain(['hub.gym.flats.tunnel', 'hub.gym.flats.sails'], 'gym.flats', [['tr.guard.gym.flats.1'], ['tr.guard.gym.flats.2', 'tr.guard.gym.flats.3']], 'hub.saltpan')
    chain(['hub.gym.peak.boots', 'hub.gym.peak.bunks', 'hub.gym.peak.lookout'], 'gym.peak', [['tr.guard.gym.peak.1'], ['tr.guard.gym.peak.2'], ['tr.guard.gym.peak.3', 'tr.guard.gym.peak.4']], 'hub.peak')
    chain(['hub.gym.quarry.shed', 'hub.gym.quarry.wall'], 'gym.quarry', [['tr.guard.gym.quarry.1'], ['tr.guard.gym.quarry.2', 'tr.guard.gym.quarry.3']], 'hub.crag')
    chain(['hub.gym.mast.cable', 'hub.gym.mast.relay'], 'gym.mast', [['tr.guard.gym.mast.1'], ['tr.guard.gym.mast.2', 'tr.guard.gym.mast.3']], 'hub.quay')
    chain(['hub.gym.mill.sacks', 'hub.gym.mill.stones', 'hub.gym.mill.gears'], 'gym.mill', [['tr.guard.gym.mill.1'], ['tr.guard.gym.mill.2'], ['tr.guard.gym.mill.3']])
  })
  it('makes every gym trainer one to beat: each door on from their room waits on everyone in it, and no open way gets round them', () => {
    const all = Object.values(HUB)
    for (const g of GYMS) {
      const leader = gymMapId(g.id)
      for (const room of all.filter((p) => p.map.id.startsWith(`${leader}.`))) {
        const here = room.people.flatMap((q) => (q.action?.k === 'trainer' ? [q.action.trainerId] : []))
        if (!here.length) continue
        const gated = room.doors.filter((d) => d.gate)
        expect(gated.length, room.map.id).toBeGreaterThan(0)
        for (const d of gated) for (const id of here) expect(d.gates ?? [d.gate], `${room.map.id} to ${d.to.map}`).toContain(id)
        // through open doors only, the leader is never reached
        const seen = new Set<string>([room.map.id])
        const queue = room.doors.filter((d) => !d.gate).map((d) => d.to.map)
        while (queue.length) {
          const m = queue.shift()!
          if (seen.has(m)) continue
          seen.add(m)
          expect(m, `${room.map.id}: an open way round to the leader`).not.toBe(leader)
          for (const d of HUB[m]?.doors ?? []) if (!d.gate) queue.push(d.to.map)
        }
      }
    }
  })
  it('has a guard at each way on, shutting only the doors on past them, at a level that rises the further out', () => {
    const all = Object.values(HUB)
    for (const g of GUARDS) {
      const home = all.filter((p) => p.people.some((q) => q.action?.k === 'trainer' && q.action.trainerId === g.id))
      expect(home).toHaveLength(1)
      const gated = home[0]!.doors.filter((d) => (d.gates ?? [d.gate]).includes(g.id))
      expect(gated.length).toBeGreaterThan(0)
      expect(new Set(gated.map((d) => d.to.map)).size).toBe(1)
      // the way back is never shut
      expect(HUB[gated[0]!.to.map]!.doors.some((d) => d.to.map === home[0]!.map.id && !d.gate)).toBe(true)
      expect(practiceLevel(g, [{ id: 'pet.dog', level: 90 }])).toBe(g.level)
    }
    // the first road out is open, and every gym's door can be reached from where the town starts, gates or not
    expect(HUB['hub.town']!.doors.filter((d) => d.to.map === 'hub.route1').every((d) => !d.gate)).toBe(true)
  })
  it('is a big world: eight towns, the roads between them, and rooms to walk into', () => {
    expect(TOWNS).toHaveLength(8)
    for (const t of TOWNS) expect(tileAt(HUB[t.map]!.map, t.x, t.y)?.walk).toBe(true)
    expect(Object.values(HUB).filter((p) => !p.map.indoors).length).toBeGreaterThanOrEqual(11)
    expect(Object.values(HUB).filter((p) => p.map.indoors).length).toBeGreaterThanOrEqual(25)
    expect(Object.values(HUB).some((p) => Object.values(p.map.legend).some((t) => t.art === 'tallgrass') && p.map.rows.some((r) => r.includes(':')))).toBe(true)
  })
  it('says which outdoor map a room is in, for the world map', () => {
    expect(outdoorOf('hub.pen')).toBe('hub.town')
    expect(outdoorOf(gymMapId('gym.peak'))).toBe('hub.peak')
    expect(outdoorOf('hub.route3')).toBe('hub.route3')
  })
  it('gives every person an id of their own', () => {
    const ids = Object.values(HUB).flatMap((p) => p.people.map((q) => q.id))
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('keeps every map id in its own namespace', () => {
    for (const id of Object.keys(HUB)) expect(id.startsWith('hub.')).toBe(true)
    expect(HUB_START.map).toBe('hub.town')
  })
  it('talks to the clerk across the desk', () => {
    const hall = hubPlace('hub.hall')!
    const clerk = hall.people[0]!
    expect(facing(hall, clerk.x, clerk.y + 2, 'up', [{ id: clerk.id, x: clerk.x, y: clerk.y }]).person?.id).toBe('clerk')
  })
})

describe('where a save comes back', () => {
  it('keeps Pen Town’s goose green shut, and walks a save left inside it out', () => {
    const w = HUB['hub.town']!.map.rows[0]!.length
    for (let y = 30; y <= 36; y++) for (let x = 28; x <= 42; x++) expect(reachable('hub.town').has(y * w + x)).toBe(false)
    expect(reachable('hub.town').has(28 * w + 34)).toBe(true) // the way up to its gate
    const back = safeStart({ map: 'hub.town', x: 30, y: 34, dir: 'down' })
    expect(back.map === 'hub.town' && back.x === 30 && back.y === 34).toBe(false)
    expect(safeStart({ map: 'hub.town', x: HUB_START.x, y: HUB_START.y, dir: 'down' })).toEqual({ ...HUB_START })
  })
})

describe('practice with a trainer', () => {
  const team = [
    { id: 'pet.dog', level: 20 },
    { id: 'pet.crab', level: 20 },
    { id: 'pet.pigeon', level: 20 },
  ]
  it('fights at the team’s level, give or take', () => {
    expect(practiceLevel(TRAINERS[0]!, team)).toBe(17)
    expect(practiceLevel(TRAINERS[4]!, team)).toBe(23)
  })
  it('needs no charges and plays to an end', () => {
    let p = { trainerId: 'tr.kit', team, turns: [] as never[] } as Parameters<typeof takePracticeTurn>[0]
    for (let i = 0; i < 80; i++) {
      const r = replayPractice(p)!
      if (r.bout.winner) break
      const pet = r.bout.a.pets[r.bout.a.active]!
      const id = pet.moves.find((m) => takePracticeTurn(p, { kind: 'move', moveId: m }).problem === null)
      p = takePracticeTurn(p, id ? { kind: 'move', moveId: id } : { kind: 'rest' }).practice
    }
    expect(replayPractice(p)!.bout.winner).not.toBeNull()
  })
})

describe('the quarry caves', () => {
  it('are walked into from Crag End, count as Crag End, and hide cave and rock Hoggeymon', () => {
    const cave = hubPlace('hub.cave.crag')!
    expect(outdoorOf('hub.cave.crag')).toBe('hub.crag')
    expect(hubPlace('hub.crag')!.doors.some((d) => d.to.map === 'hub.cave.crag')).toBe(true)
    const kinds = new Set<string>()
    cave.map.rows.forEach((row, y) => [...row].forEach((_, x) => kinds.add(hideAt(cave, x, y) ?? '')))
    expect(kinds.has('cave')).toBe(true)
    expect(kinds.has('rock')).toBe(true)
  })
})
