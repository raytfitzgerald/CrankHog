import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { Log } from './bout-words'

afterEach(cleanup)

describe('a bout’s log', () => {
  it('says when a move on the bike was ridden under what it asked, and how hard it hit', () => {
    const { container } = render(
      <Log
        side="a"
        them="Dev"
        logs={[
          [
            { k: 'move', side: 'a', pet: 'pet.dog', move: 'push-on', clean: 0.7 },
            { k: 'move', side: 'b', pet: 'pet.crab', move: 'push-on', clean: 1 },
          ],
        ]}
      />,
    )
    expect(container.textContent).toContain('Ridden under what it asked: a glancing hit at 70 %.')
    expect(container.textContent).not.toContain('They rode it')
  })
})
