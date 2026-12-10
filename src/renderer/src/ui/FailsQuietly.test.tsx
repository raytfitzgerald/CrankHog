import { cleanup, render, screen } from '@testing-library/react'
import { lazy, Suspense } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FailsQuietly } from './FailsQuietly'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('a part the page can do without', () => {
  it('goes when its file is gone, and the page stays', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const Map = lazy(() => Promise.reject(new TypeError('Importing a module script failed.')))
    const onFail = vi.fn()
    render(
      <div data-testid="ride-screen">
        <FailsQuietly onFail={onFail}>
          <Suspense fallback={<div data-testid="loading" />}>
            <Map />
          </Suspense>
        </FailsQuietly>
      </div>,
    )
    await vi.waitFor(() => expect(onFail).toHaveBeenCalledTimes(1))
    expect(screen.getByTestId('ride-screen').childElementCount).toBe(0)
  })

  it('shows the part when it loads', async () => {
    const Map = lazy(async () => ({ default: () => <div data-testid="map" /> }))
    const onFail = vi.fn()
    render(
      <FailsQuietly onFail={onFail}>
        <Suspense fallback={null}>
          <Map />
        </Suspense>
      </FailsQuietly>,
    )
    expect(await screen.findByTestId('map')).toBeTruthy()
    expect(onFail).not.toHaveBeenCalled()
  })
})
