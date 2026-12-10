import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CrewBanner } from './CrewBanner'

let reduced = false
vi.mock('../../../ui/use-reduced-motion', () => ({ useReducedMotion: () => reduced }))

const riders = [
  { userId: 'u1', name: 'Ray' },
  { userId: 'u2', name: 'Priya' },
]
const banner = () => render(<CrewBanner name="Lake Placid Crankers" riders={riders} avatars={new Map()} race={null} me="u1" />)
const rider = (name: string) => screen.getByRole('button', { name: `Wave at ${name}` })
const named = () => screen.queryByTestId('crew-banner-name')?.textContent ?? null

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'] })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  reduced = false
})

describe('the crew banner', () => {
  it('names a crew-mate while they’re pointed at, and the rider as You', () => {
    banner()
    expect(named()).toBeNull()
    fireEvent.pointerEnter(rider('Priya'), { pointerType: 'mouse' })
    expect(named()).toBe('Priya')
    fireEvent.pointerLeave(rider('Priya'))
    expect(named()).toBeNull()
    fireEvent.pointerEnter(rider('yourself'), { pointerType: 'mouse' })
    expect(named()).toBe('You')
  })

  it('keeps a tapped name up for two seconds, and two more from a second tap', () => {
    banner()
    fireEvent.click(rider('Priya'))
    expect(named()).toBe('Priya')
    act(() => vi.advanceTimersByTime(1500))
    fireEvent.click(rider('Priya'))
    act(() => vi.advanceTimersByTime(1500))
    expect(named()).toBe('Priya')
    act(() => vi.advanceTimersByTime(600))
    expect(named()).toBeNull()
  })

  it('names them under Reduce Motion too', () => {
    reduced = true
    banner()
    fireEvent.pointerEnter(rider('Priya'), { pointerType: 'mouse' })
    expect(named()).toBe('Priya')
  })
})
