import type { ReactNode } from 'react'
import { GapReadout } from '../../coach/ride-along/GapReadout'
import type { Place } from './use-pixel-loop'

// What the panel says about the Pixel Road that the full window's cockpit doesn't: the gap to the coach, and where
// the road is and its weather. Down in the picture's bottom corners, over the ground in front of the road where no
// rider goes, in solid panel boxes like the panel's own (BRAND, "The Pixel Road").

const TAG = 'pointer-events-none absolute bottom-2 flex h-7 max-w-[45%] items-center overflow-hidden rounded-lg border border-line bg-panel px-2.5'

function Tag({ side, testId, children }: { side: 'left' | 'right'; testId: string; children: ReactNode }) {
  return (
    <div className={`${TAG} ${side === 'left' ? 'left-[max(0.75rem,env(safe-area-inset-left))]' : 'right-[max(0.75rem,env(safe-area-inset-right))]'}`} data-testid={testId}>
      {children}
    </div>
  )
}

/** How far ahead or behind the coach is, bottom left. */
export function GapTag({ name, ftpW }: { name: string; ftpW: number }) {
  return (
    <Tag side="left" testId="pixel-fill-gap">
      <GapReadout name={name} ftpW={ftpW} />
    </Tag>
  )
}

/** The biome and the weather, bottom right, as the panel's metric band shows them. */
export function PlaceTag({ place }: { place: Place }) {
  return (
    <Tag side="right" testId="pixel-fill-place">
      <span className="truncate font-display text-sm font-semibold text-ink-dim">
        {place.biome} · {place.weather[0]!.toUpperCase() + place.weather.slice(1)}
      </span>
    </Tag>
  )
}
