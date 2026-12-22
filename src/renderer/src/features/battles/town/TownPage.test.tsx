import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TownPage } from './TownPage'

describe('TownPage', () => {
  it('shows the town with its way of walking, even where a canvas can’t draw', () => {
    render(<TownPage />)
    expect(screen.getByTestId('pet-town')).toBeTruthy()
    expect(screen.getByText(/Walk with the arrow keys/)).toBeTruthy()
  })
})
