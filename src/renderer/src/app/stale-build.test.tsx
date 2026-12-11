import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FtpTestOutcome } from '../stores/ride'

const MARK = 'freegaz.web.staleBuildReloadAt'
const reload = vi.fn()
let stop: (() => void) | undefined

/** The page as it loads: fresh modules (a reload forgets everything but session storage), listening as main.tsx does. */
async function load(served = true) {
  stop?.()
  vi.resetModules()
  const staleBuild = await import('./stale-build')
  const { RouteError } = await import('./RouteError')
  const { rideStore } = await import('../stores/ride')
  staleBuild.staleBuildHost.served = () => served
  staleBuild.staleBuildHost.reload = reload
  stop = staleBuild.startStaleBuildRecovery()
  return { staleBuild, RouteError, rideStore }
}

/** What Jack's iPhone said when the crew page asked for the course map a deploy had removed. */
const missingFile = () => new TypeError('Importing a module script failed.')

/** A 20-minute test 4 % down on the rider's FTP: it ended, and the Ride page asks whether to keep the new one. */
const ftpTest = (savedEntryId: number | null = null): FtpTestOutcome => ({
  rideId: 'ride-ftp',
  testName: '20-minute FTP test',
  protocol: '20min',
  simulated: false,
  result: { ftpW: 240, basisW: 253, basis: '95 % of 253 W', valid: true, problems: [] },
  decision: { action: 'ask', newFtpW: 240, changePct: -0.04, reasons: ['That is 4 % below your current FTP of 250 W.'] },
  previousFtpW: 250,
  savedEntryId,
})

/** Vite's preload helper's signal, as it sends it. */
function preloadError(payload: Error): Event {
  const event = new Event('vite:preloadError', { cancelable: true }) as VitePreloadErrorEvent
  event.payload = payload
  window.dispatchEvent(event)
  return event
}

beforeEach(() => {
  sessionStorage.clear()
  reload.mockReset()
})

afterEach(() => {
  cleanup()
  stop?.()
  stop = undefined
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('a deploy removing a file the open page asks for', () => {
  it('reloads the web app once for the new build, then offers the button instead of looping', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(Date.UTC(2026, 11, 10, 23, 8))
    await load()
    const first = preloadError(missingFile())
    expect(first.defaultPrevented).toBe(true) // the page is going: the error needn't reach anyone
    expect(reload).toHaveBeenCalledTimes(1)
    expect(sessionStorage.getItem(MARK)).toBe(String(Date.UTC(2026, 11, 10, 23, 8)))

    // the reloaded page still can't get it, a few seconds later
    vi.setSystemTime(Date.UTC(2026, 11, 10, 23, 8, 5))
    const { RouteError } = await load()
    const second = preloadError(missingFile())
    expect(second.defaultPrevented).toBe(false)
    expect(reload).toHaveBeenCalledTimes(1)
    // so the error reaches the router's screen, which offers the reload rather than doing it
    render(<RouteError error={missingFile()} reset={() => undefined} />)
    expect(screen.getByTestId('route-error').dataset.step).toBe('offer')
    expect(screen.getByRole('heading').textContent).toBe('Part of this page didn’t load')
    expect(reload).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: 'Reload page' }))
    expect(reload).toHaveBeenCalledTimes(2)

    // a minute on, the next deploy is a new reason to reload
    vi.setSystemTime(Date.UTC(2026, 11, 10, 23, 9, 5))
    await load()
    expect(preloadError(missingFile()).defaultPrevented).toBe(true)
    expect(reload).toHaveBeenCalledTimes(3)
  })

  it('reloads from the router’s screen when the failure reaches it without Vite’s signal (dev, every engine)', async () => {
    const { RouteError } = await load()
    render(<RouteError error={new TypeError('error loading dynamically imported module: http://localhost/CourseMap.tsx')} reset={() => undefined} />)
    expect(reload).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('status').textContent).toBe('Loading the new version…')
  })

  it('shows nothing of what broke on the way out once it’s reloading', async () => {
    const { RouteError } = await load()
    preloadError(missingFile())
    // Vite hands the swallowed import back empty, so the part's own code trips over it
    render(<RouteError error={new TypeError("Cannot read properties of undefined (reading 'CourseMap')")} reset={() => undefined} />)
    expect(screen.getByRole('status').textContent).toBe('Loading the new version…')
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('never reloads under a ride, not even by its button, and offers the reload once it’s saved', async () => {
    const { RouteError, rideStore } = await load()
    rideStore.setState({ active: true })
    expect(preloadError(missingFile()).defaultPrevented).toBe(false)
    const reset = vi.fn()
    render(<RouteError error={missingFile()} reset={reset} />)
    expect(reload).not.toHaveBeenCalled()
    expect(screen.getByTestId('route-error').dataset.step).toBe('riding')
    expect(screen.getByText(/Your ride is still recording/)).toBeTruthy()
    // no reload to press: the way back to the ride instead
    expect(screen.queryByRole('button', { name: 'Reload page' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Back to your ride' }))
    await vi.waitFor(() => expect(reset).toHaveBeenCalledTimes(1))
    act(() => rideStore.setState({ active: false, saving: true }))
    expect(screen.getByTestId('route-error').dataset.step).toBe('riding')
    expect(screen.queryByRole('button', { name: 'Reload page' })).toBeNull()
    act(() => rideStore.setState({ saving: false }))
    expect(screen.getByTestId('route-error').dataset.step).toBe('offer')
    expect(reload).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Reload page' }))
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('never reloads over an FTP test’s result still waiting for the rider’s choice', async () => {
    const { RouteError, rideStore } = await load()
    rideStore.setState({ ftpTest: ftpTest() })
    expect(preloadError(missingFile()).defaultPrevented).toBe(false)
    render(<RouteError error={missingFile()} reset={() => undefined} />)
    expect(reload).not.toHaveBeenCalled()
    expect(screen.getByTestId('route-error').dataset.step).toBe('ftp-choice')
    expect(screen.getByText(/choose which FTP to keep, then reload/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Reload page' })).toBeNull()
    expect(screen.getByRole('button', { name: 'See your FTP result' })).toBeTruthy()
    // chosen: the new FTP is saved, and the reload is just the offer
    act(() => rideStore.setState({ ftpTest: ftpTest(7) }))
    expect(screen.getByTestId('route-error').dataset.step).toBe('offer')
    expect(reload).not.toHaveBeenCalled()
  })

  it('reloads as usual once the FTP test’s result is saved, or was never anything to choose', async () => {
    const { rideStore } = await load()
    rideStore.setState({ ftpTest: ftpTest(7) })
    expect(preloadError(missingFile()).defaultPrevented).toBe(true)
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('lets the error through when the mark can’t be written as it reloads, so the import never comes back empty', async () => {
    // the probe is kept, but the mark itself is refused (the quota filled in between)
    const store = new Map<string, string>()
    vi.stubGlobal('sessionStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      removeItem: (k: string) => void store.delete(k),
      setItem: (k: string, v: string) => {
        if (k === MARK) throw new DOMException('The quota has been exceeded.', 'QuotaExceededError')
        store.set(k, v)
      },
    })
    const { RouteError } = await load()
    expect(preloadError(missingFile()).defaultPrevented).toBe(false)
    expect(reload).not.toHaveBeenCalled()
    // the router's screen, deciding to reload the same way, offers the button instead of waiting for a reload
    render(<RouteError error={missingFile()} reset={() => undefined} />)
    expect(await screen.findByTestId('route-error')).toBeTruthy()
    expect(screen.getByTestId('route-error').dataset.step).toBe('offer')
    expect(reload).not.toHaveBeenCalled()
  })

  it('waits for a network when offline, since a reload would bring back the same build', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    const { RouteError } = await load()
    expect(preloadError(missingFile()).defaultPrevented).toBe(false)
    render(<RouteError error={missingFile()} reset={() => undefined} />)
    expect(screen.getByTestId('route-error').dataset.step).toBe('offline')
    expect(reload).not.toHaveBeenCalled()
  })

  it('offers the button when the tab can’t keep the mark that stops a loop (private browsing)', async () => {
    // old Safari's private windows: reads work, every write throws
    vi.stubGlobal('sessionStorage', {
      getItem: () => null,
      removeItem: () => undefined,
      setItem: () => {
        throw new DOMException('The quota has been exceeded.', 'QuotaExceededError')
      },
    })
    const { RouteError } = await load()
    expect(preloadError(missingFile()).defaultPrevented).toBe(false)
    render(<RouteError error={missingFile()} reset={() => undefined} />)
    expect(screen.getByTestId('route-error').dataset.step).toBe('offer')
    expect(reload).not.toHaveBeenCalled()
  })

  it('leaves the two wolves and the pulled pork to close quietly', async () => {
    const { staleBuild } = await load()
    let prevented: boolean | null = null
    await expect(
      staleBuild.quietly(async () => {
        prevented = preloadError(missingFile()).defaultPrevented
        throw missingFile()
      }),
    ).rejects.toThrow('Importing a module script failed.')
    expect(prevented).toBe(false)
    expect(reload).not.toHaveBeenCalled()
    // and once that load is over, a page part's missing file reloads again
    expect(preloadError(missingFile()).defaultPrevented).toBe(true)
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('never reloads the Mac or iPhone app, whose files come with it, and says so in the app’s words', async () => {
    const { RouteError } = await load(false)
    expect(preloadError(missingFile()).defaultPrevented).toBe(false)
    const { container } = render(<RouteError error={missingFile()} reset={() => undefined} />)
    expect(screen.getByTestId('route-error').dataset.step).toBe('offer')
    expect(screen.getByRole('heading').textContent).toBe('Part of CrankHog didn’t load')
    // no web page to reload, and no new version to wait for
    expect(container.textContent).not.toMatch(/reload the page|new version|this page opened/i)
    expect(reload).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Reload CrankHog' }))
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('lets any other error through to whoever asked', async () => {
    await load()
    expect(preloadError(new Error('Something else')).defaultPrevented).toBe(false)
    expect(reload).not.toHaveBeenCalled()
  })
})

describe('the router’s error screen for anything else', () => {
  it('says the page stopped, shows the error for a bug report and offers a reload, never reloading by itself', async () => {
    const { RouteError } = await load()
    render(<RouteError error={new Error('Ride view lost its canvas')} reset={() => undefined} />)
    expect(screen.getByRole('heading').textContent).toBe('This page stopped working')
    expect(screen.getByText('Ride view lost its canvas')).toBeTruthy()
    expect(screen.getByText('Reload the page to start it again.')).toBeTruthy()
    expect(reload).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Reload page' }))
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('takes the rider back to the ride instead while one records, and its button never reloads under one', async () => {
    const { RouteError, rideStore, staleBuild } = await load()
    render(<RouteError error={new Error('Ride view lost its canvas')} reset={() => undefined} />)
    // a ride starts with the screen up
    act(() => rideStore.setState({ active: true }))
    expect(screen.getByText('Your ride is still recording: reload once it’s saved.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Reload page' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Back to your ride' })).toBeTruthy()
    // and the reload behind the button checks again as it's pressed
    expect(staleBuild.reloadByHand()).toBe(false)
    act(() => rideStore.setState({ active: false, ftpTest: ftpTest() }))
    expect(staleBuild.reloadByHand()).toBe(false)
    expect(reload).not.toHaveBeenCalled()
  })

  it('offers the Mac and iPhone apps CrankHog’s reload, not a web page’s', async () => {
    const { RouteError } = await load(false)
    const { container } = render(<RouteError error={new Error('x')} reset={() => undefined} />)
    expect(screen.getByText('Reload CrankHog to start it again.')).toBeTruthy()
    expect(container.textContent).not.toMatch(/reload the page/i)
    expect(screen.queryByRole('button', { name: 'Reload page' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Reload CrankHog' })).toBeTruthy()
  })

  it('keeps to the brand’s voice: sentence case, no exclamation marks', async () => {
    for (const served of [true, false]) {
      const { RouteError, rideStore } = await load(served)
      for (const hold of [{}, { active: true }, { ftpTest: ftpTest() }]) {
        rideStore.setState({ active: false, ftpTest: null, ...hold })
        for (const error of [missingFile(), new Error('x')]) {
          sessionStorage.setItem(MARK, String(Date.now()))
          const { container, unmount } = render(<RouteError error={error} reset={() => undefined} />)
          expect(container.textContent).not.toContain('!')
          unmount()
        }
      }
    }
  })
})
