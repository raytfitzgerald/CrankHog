import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { RaceEntry } from '@cloud/crew-race'
import { ProjectedLine } from './RaceStandings'
import * as loop from './figure-loop'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('the projected line', () => {
  // the review of #143's test: a line arriving after the page opened stood on nothing, as the stage was only painted
  // when day turned to night
  it('paints the stage when the first line comes after the page opened', () => {
    const spy = vi.spyOn(loop, 'paintArt')
    const r = render(<ProjectedLine entries={[]} me={null} />)
    const before = spy.mock.calls.filter((c) => c[0] !== null).length
    const entry = { userId: 'u1', name: 'Ada', avatar: null, shares: true, inBook: true, result: null, joinedAt: 0, lastLine: null, photo: null, card: { line: { centerS: 9000, sigmaS: 300 } } } as unknown as RaceEntry
    r.rerender(<ProjectedLine entries={[entry]} me={null} />)
    expect(spy.mock.calls.filter((c) => c[0] !== null).length).toBeGreaterThan(before)
    // and nothing is drawn for a canvas going away
    expect(spy.mock.calls.filter((c) => c[0] === null)).toHaveLength(0)
  })
})
