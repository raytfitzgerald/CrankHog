import { describe, expect, it } from 'vitest'
import { GYMS } from '../gyms'
import { TRAINERS, practiceLevel, replayPractice, takePracticeTurn } from '../trainers'
import { facing, gymMapId, HUB, HUB_START, hubPlace, hubProblems } from './town'

describe('the town', () => {
  it('is well made: every door lands on floor, everyone and everything can be reached', () => {
    expect(hubProblems()).toEqual([])
  })
  it('has every gym, with its leader inside, and every trainer out on the paths', () => {
    for (const g of GYMS) {
      const place = hubPlace(gymMapId(g.id))
      expect(place?.people[0]?.action).toEqual({ k: 'gym', gymId: g.id })
      expect(HUB['hub.town']!.doors.some((d) => d.to.map === gymMapId(g.id))).toBe(true)
    }
    for (const t of TRAINERS) expect(HUB['hub.town']!.people.some((p) => p.action?.k === 'trainer' && p.action.trainerId === t.id)).toBe(true)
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
