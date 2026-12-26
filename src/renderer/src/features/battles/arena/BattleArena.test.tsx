import { cleanup, render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { startPractice } from '@core/battles/trainers'

const meet = vi.hoisted(() => vi.fn())
vi.mock('../../../battles/pen', () => ({ meet }))

const { BattleArena } = await import('./BattleArena')

afterEach(cleanup)

it('has the rider meet the other side as each one comes out, and nobody before', () => {
  const bout = startPractice({ trainerId: 'tr.vee', team: ['pet.dog', 'pet.dog', 'pet.dog'].map((id) => ({ id, level: 5 })), turns: [] })!
  const theirs = bout.b.pets.map((p) => p.id)
  const show = (b: typeof bout) => <BattleArena bout={b} logs={[]} side="a" theirs="Vee" />
  const { rerender } = render(show(bout))
  expect(meet.mock.calls).toEqual([[theirs.slice(0, 1)]])
  // another look at the same fight says nothing new
  rerender(show({ ...bout }))
  expect(meet).toHaveBeenCalledTimes(1)
  rerender(show({ ...bout, b: { ...bout.b, active: 1 } }))
  expect(meet).toHaveBeenLastCalledWith(theirs.slice(0, 2))
})
