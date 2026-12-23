import { describe, expect, it } from 'vitest'
import { arenaBeats, arenaPet } from './arena-script'
import { newBout, petForBout, playRound, type Bout } from './bout'
import { playTurns } from './match'
import { petDef } from './pets'

const pet = (id: string, level = 20) => petForBout(petDef(id, level)!)
const start = (): Bout => newBout([pet('pet.dog'), pet('pet.crab')], [pet('pet.pigeon'), pet('pet.goose')])

describe('arena beats', () => {
  it('turns a round into moves with their hits and the bars after them', () => {
    const before = start()
    const { bout, log } = playRound(before, { moveId: 'snap', clean: 1 }, { moveId: 'whirl', clean: 1 })
    const beats = arenaBeats(before, log, bout)
    const moves = beats.filter((b) => b.k === 'move')
    expect(moves).toHaveLength(2)
    for (const m of moves) {
      if (m.k !== 'move') continue
      expect(m.hits).toHaveLength(1)
      const side = m.side === 'a' ? 'b' : 'a'
      expect(m.hits[0]!.pct).toBeCloseTo(arenaPet(bout, side).pct, 5)
    }
  })

  it('plays a bonk after the move that caused it, then brings the next pet in', () => {
    let before = start()
    const weak = { ...before.b, pets: before.b.pets.map((p, i) => (i === 0 ? { ...p, legs: 1 } : p)) }
    before = { ...before, b: weak }
    const { bout, log } = playRound(before, { moveId: 'snap', clean: 1 }, null)
    const kinds = arenaBeats(before, log, bout).map((b) => b.k)
    expect(kinds.slice(0, 3)).toEqual(['move', 'bonk', 'in'])
    const inn = arenaBeats(before, log, bout).find((b) => b.k === 'in')
    expect(inn?.k === 'in' && inn.pet.id).toBe('pet.goose')
  })

  it('shows a swap, which the events leave out', () => {
    const before = start()
    const { bout, log } = playTurns(before, { kind: 'swap', to: 1 }, { kind: 'rest' })
    const beats = arenaBeats(before, log, bout)
    expect(beats[0]).toMatchObject({ k: 'in', side: 'a', pet: { id: 'pet.crab' } })
  })

  it('ends on the winner', () => {
    let before = start()
    before = { ...before, b: { ...before.b, pets: before.b.pets.map((p) => ({ ...p, legs: 1 })) } }
    const r1 = playRound(before, { moveId: 'snap', clean: 1 }, null)
    const r2 = playRound(r1.bout, { moveId: 'snap', clean: 1 }, null)
    const beats = arenaBeats(r1.bout, r2.log, r2.bout)
    expect(beats.at(-1)).toEqual({ k: 'win', side: 'a' })
  })
})
