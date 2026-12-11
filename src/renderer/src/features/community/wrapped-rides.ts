// Which rides the year in review counts on this device: every ride, or only those ridden in CrankHog. The same choice
// on Home's card, the year page and your profile, remembered in localStorage (a convenience: a private window just
// forgets it, and every ride is the default).
import { useState } from 'react'
import type { WrappedRides } from '@core/community/wrapped'
import type { SegmentedOption } from '../../ui/Segmented'

const RIDES_KEY = 'freegaz.web.wrapped.rides'

/** This device's choice, as read when the component mounts, and a setter that remembers it. */
export function useWrappedRides(): [WrappedRides, (v: WrappedRides) => void] {
  const [which, setWhich] = useState<WrappedRides>(() => {
    try {
      return localStorage.getItem(RIDES_KEY) === 'crankhog' ? 'crankhog' : 'all'
    } catch {
      return 'all'
    }
  })
  const set = (v: WrappedRides) => {
    setWhich(v)
    try {
      localStorage.setItem(RIDES_KEY, v)
    } catch {
      // remembered for now only
    }
  }
  return [which, set]
}

/** The switch's two choices, worded the same wherever it shows. */
export const WRAPPED_RIDES_OPTIONS: SegmentedOption<WrappedRides>[] = [
  { value: 'all', label: 'All rides', hint: 'Every ride: CrankHog’s, imported files, and rides synced from intervals.icu' },
  { value: 'crankhog', label: 'CrankHog only', hint: 'Only rides ridden in CrankHog' },
]
