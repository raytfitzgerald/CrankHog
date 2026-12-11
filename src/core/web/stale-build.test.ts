import { describe, expect, it } from 'vitest'
import {
  isChunkLoadError,
  parseReloadMark,
  reloadedLately,
  reloadMark,
  rideHold,
  STALE_BUILD_GUARD_MS,
  staleBuildStep,
  type StaleBuildSituation,
} from './stale-build'

describe('a code file that failed to load', () => {
  it('is recognised in every engine’s wording', () => {
    // what Jack's iPhone said on 2026-12-10, after the 2.2.2 deploy removed the course map's file
    expect(isChunkLoadError(new TypeError('Importing a module script failed.'))).toBe(true)
    expect(
      isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: https://raytfitzgerald.github.io/CrankHog/assets/CourseMap-Bq3x.js')),
    ).toBe(true)
    expect(isChunkLoadError(new TypeError('error loading dynamically imported module: https://example.test/assets/TileMap-1a2b.js'))).toBe(true)
    expect(isChunkLoadError(new Error('Unable to preload CSS for /CrankHog/assets/CourseMap-9z8y.css'))).toBe(true)
  })

  it('is recognised as a plain string or as the cause of another error', () => {
    expect(isChunkLoadError('Importing a module script failed.')).toBe(true)
    expect(isChunkLoadError(new Error('The crew page could not open', { cause: new TypeError('Importing a module script failed.') }))).toBe(true)
    expect(isChunkLoadError({ message: 'Failed to fetch dynamically imported module: x.js' })).toBe(true)
  })

  it('is not any other error', () => {
    expect(isChunkLoadError(new TypeError("Cannot read properties of undefined (reading 'CourseMap')"))).toBe(false)
    expect(isChunkLoadError(new TypeError('Load failed'))).toBe(false)
    expect(isChunkLoadError(new Error('Failed to fetch'))).toBe(false)
    expect(isChunkLoadError(null)).toBe(false)
    expect(isChunkLoadError(undefined)).toBe(false)
    expect(isChunkLoadError(42)).toBe(false)
    expect(isChunkLoadError({ message: 7 })).toBe(false)
  })

  it('stops following causes after a few, even round a loop', () => {
    const a: { message: string; cause?: unknown } = { message: 'a' }
    a.cause = a
    expect(isChunkLoadError(a)).toBe(false)
  })
})

describe('what to do about it', () => {
  const now = Date.UTC(2026, 11, 10, 23, 8)
  const web: StaleBuildSituation = { served: true, hold: null, online: true, markable: true, lastReloadAt: null, now }

  it('reloads the web app once, for the new build', () => {
    expect(staleBuildStep(web)).toBe('reload')
  })

  it('offers the Reload button when it already reloaded for this a moment ago, rather than looping', () => {
    expect(staleBuildStep({ ...web, lastReloadAt: now - 5_000 })).toBe('offer')
    expect(staleBuildStep({ ...web, lastReloadAt: now - STALE_BUILD_GUARD_MS + 1 })).toBe('offer')
    // a minute on, a new deploy is a new reason to reload
    expect(staleBuildStep({ ...web, lastReloadAt: now - STALE_BUILD_GUARD_MS })).toBe('reload')
    expect(staleBuildStep({ ...web, lastReloadAt: now - 3_600_000 })).toBe('reload')
  })

  it('never reloads under a ride, or over an FTP choice still to make', () => {
    expect(staleBuildStep({ ...web, hold: 'riding' })).toBe('riding')
    expect(staleBuildStep({ ...web, hold: 'riding', served: false })).toBe('riding')
    expect(staleBuildStep({ ...web, hold: 'ftp-choice' })).toBe('ftp-choice')
    expect(staleBuildStep({ ...web, hold: 'ftp-choice', online: false })).toBe('ftp-choice')
  })

  it('waits for a network, since offline a reload brings back the same build', () => {
    expect(staleBuildStep({ ...web, online: false })).toBe('offline')
  })

  it('offers the button when the tab can’t keep the mark that stops a loop', () => {
    expect(staleBuildStep({ ...web, markable: false })).toBe('offer')
  })

  it('never reloads the Mac or iPhone app, whose files come with it', () => {
    expect(staleBuildStep({ ...web, served: false })).toBe('offer')
  })
})

describe('what a reload would lose', () => {
  const idle = { active: false, saving: false, ftpTest: null }
  const test = (action: 'auto' | 'ask' | 'none', savedEntryId: number | null) => ({ ...idle, ftpTest: { savedEntryId, decision: { action } } })

  it('is the ride while it records, paused or not, and while it saves', () => {
    expect(rideHold({ ...idle, active: true })).toBe('riding')
    expect(rideHold({ ...idle, saving: true })).toBe('riding')
    expect(rideHold({ ...test('ask', null), active: true })).toBe('riding')
  })

  it('is an FTP test’s result while the rider hasn’t chosen whether to keep it', () => {
    expect(rideHold(test('ask', null))).toBe('ftp-choice')
    // auto-saved, then undone: the card offers the choice again
    expect(rideHold(test('auto', null))).toBe('ftp-choice')
  })

  it('is nothing once the new FTP is saved, or when a test never changes it', () => {
    expect(rideHold(idle)).toBeNull()
    expect(rideHold(test('auto', 12))).toBeNull()
    expect(rideHold(test('ask', 13))).toBeNull()
    // a simulated ride's test
    expect(rideHold(test('none', null))).toBeNull()
  })
})

describe('the tab’s reload mark', () => {
  it('round-trips through session storage’s strings', () => {
    expect(parseReloadMark(reloadMark(1765407480123.4))).toBe(1765407480123)
  })

  it('reads anything else as no mark', () => {
    expect(parseReloadMark(null)).toBeNull()
    expect(parseReloadMark('')).toBeNull()
    expect(parseReloadMark('  ')).toBeNull()
    expect(parseReloadMark('soon')).toBeNull()
    expect(parseReloadMark('-5')).toBeNull()
    expect(parseReloadMark('0')).toBeNull()
    expect(parseReloadMark('Infinity')).toBeNull()
  })

  it('counts as lately either side of now, so a clock stepping back can’t start a loop', () => {
    const now = 1_765_407_480_000
    expect(reloadedLately(null, now)).toBe(false)
    expect(reloadedLately(now, now)).toBe(true)
    expect(reloadedLately(now - 59_999, now)).toBe(true)
    expect(reloadedLately(now - 60_000, now)).toBe(false)
    expect(reloadedLately(now + 30_000, now)).toBe(true)
    expect(reloadedLately(now + 3_600_000, now)).toBe(false)
  })
})
