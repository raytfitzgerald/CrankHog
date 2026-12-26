import { describe, expect, it } from 'vitest'
import type { BoutRow } from './match'
import { BORROW_PER_BOUT, borrowsLeft, newcomerWords, readBorrows, withBorrowed, withBorrows, wouldBorrow } from './borrow'

const over = (id: string, status = 'over'): BoutRow => ({ id, a: 'me', b: 'sam', status }) as unknown as BoutRow

describe('borrowed charges for riders new to bouts', () => {
  it('lends three moves a bout until three bouts have finished', () => {
    expect(borrowsLeft([], 'me', 0)).toBe(BORROW_PER_BOUT)
    expect(borrowsLeft([over('1'), over('2')], 'me', 2)).toBe(1)
    expect(borrowsLeft([over('1'), over('2')], 'me', 5)).toBe(0)
    expect(borrowsLeft([over('1'), over('2'), over('3')], 'me', 0)).toBe(0)
    // only bouts played to an end count
    expect(borrowsLeft([over('1', 'gone'), over('2', 'declined'), over('3', 'on')], 'me', 0)).toBe(BORROW_PER_BOUT)
  })

  it('borrows only a charged move with none banked', () => {
    expect(wouldBorrow({}, 'root', 1)).toBe(true)
    expect(wouldBorrow({ root: 1 }, 'root', 1)).toBe(false)
    expect(wouldBorrow({}, 'root', 0)).toBe(false)
    expect(wouldBorrow({}, 'push-on', 3)).toBe(false)
    expect(withBorrows({ x: 2 }, ['root', 'push-on'], 2)).toEqual({ x: 2, root: 1 })
    expect(withBorrows({}, ['root'], 0)).toEqual({})
  })

  it('keeps each round once, three at most, and the newest bouts', () => {
    let b = withBorrowed({}, 'x', 1)
    b = withBorrowed(b, 'x', 1)
    b = withBorrowed(b, 'x', 2)
    expect(b).toEqual({ x: [1, 2] })
    expect(readBorrows({ x: [1, 2, 3, 4], y: 'no', z: [0, -1, 2.5] })).toEqual({ x: [1, 2, 3], z: [] })
    const many = Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`b${i}`, [1]]))
    expect(Object.keys(readBorrows(many))).toHaveLength(30)
    expect(readBorrows(many).b39).toEqual([1])
  })

  it('tells a new rider about lent Hoggeymon and borrowing, and nothing once they know', () => {
    expect(newcomerWords(true, true, 5)).toMatch(/level 5.*borrowed 3 times a bout\.$/)
    expect(newcomerWords(false, true, 5)).toMatch(/^In your first 3 bouts/)
    expect(newcomerWords(false, false, 5)).toBeNull()
  })
})
