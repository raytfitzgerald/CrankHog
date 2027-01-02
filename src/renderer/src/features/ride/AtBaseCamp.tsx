import { useSettings } from '../../stores/settings'
import { formatElevation } from '@core/units'
import { CATALOGUE } from '../../journeys/catalogue'
import { EVEREST_ID } from '@core/wardrobe/everest-kit'
import still from '../routes/nature/stills/everest-base-camp.jpg'

/** Base Camp's height, m, where every climb of Everest starts (journeys/data/everest.json; a test keeps them the same). */
export const BASE_CAMP_ELE = 5364

/** Where a climb of Everest starts, in the ride panel's place until it does: the tents under the icefall, not a road. */
export function AtBaseCamp() {
  const units = useSettings((s) => s.units)
  const name = CATALOGUE.find((c) => c.id === EVEREST_ID)?.name
  return (
    <figure className="relative overflow-hidden rounded-2xl border border-line" data-testid="at-base-camp">
      <img src={still} alt="Base Camp, with the Khumbu Icefall above it" className="block h-64 w-full object-cover object-bottom sm:h-80" />
      <figcaption className="absolute inset-x-0 bottom-0 flex flex-wrap items-baseline gap-x-3 bg-panel/85 px-4 py-2 text-sm backdrop-blur-sm">
        <b className="font-display text-base">
          {name} starts at Base Camp, {formatElevation(BASE_CAMP_ELE, units)}
        </b>
        <span className="text-ink-dim">Start the ride when you’re ready.</span>
      </figcaption>
    </figure>
  )
}
