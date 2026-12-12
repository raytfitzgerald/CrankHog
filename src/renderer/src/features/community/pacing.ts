// The pacing styles a rider can pick for their race line (core/crew-race/predict.ts `Pacing`), as Race predictions
// and the pacing plan offer them, and what an FTP estimate came from, in words.
import type { Pacing } from '@core/crew-race/predict'
import type { SegmentedOption } from '../../ui/Segmented'
import type { EstimateFrom } from '../../community/crew-race'

export const PACING_OPTIONS: SegmentedOption<Pacing>[] = [
  { value: 'usual', label: 'CrankHog’s', hint: 'Harder up the climbs, easing down the descents' },
  { value: 'even', label: 'Even', hint: 'The same power everywhere' },
  { value: 'climbs', label: 'Push the climbs', hint: 'Up to a third harder on the climbs, easing more after' },
]

/** What an FTP estimate came from, as the end of "the 243 W …". */
export const ESTIMATE_WORDS: Record<EstimateFrom, string> = {
  efforts: 'your best efforts of the last 90 days show',
  intervals: 'intervals.icu’s eFTP shows',
  rides: 'your outdoor rides of the last 90 days show',
}
