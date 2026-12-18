// The rides the story asks for. In the app a story ride is a real workout; the dev panel and the demo stand in with
// a power slider or auto-ride. Each is judged on what the story cares about, never on watts over the band.

export interface RideLine {
  /** Share of the ride done, 0 to 1. */
  readonly at: number
  readonly who: string
  readonly text: string
}

export interface StoryRide {
  readonly id: string
  readonly title: string
  /** What the screen says the ride is. */
  readonly brief: string
  readonly minutes: number
  /** The band, as shares of FTP. */
  readonly low: number
  readonly high: number
  /** Who rides along as a ghost. */
  readonly ghost?: string
  readonly lines: readonly RideLine[]
  /** The share of the ride in the band that counts as riding it well. */
  readonly goodShare: number
  readonly goodLine: RideLine
  readonly flag: string
  readonly goodFlag: string
}

export const RIDES: Readonly<Record<string, StoryRide>> = {
  'c1.haul': {
    id: 'c1.haul',
    title: 'The market haul',
    brief: '45 minutes in Zone 2 with Barnaby on your wheel. He never tells you to slow down.',
    minutes: 45,
    low: 0.56,
    high: 0.75,
    ghost: 'barnaby',
    lines: [
      { at: 0.04, who: 'loin', text: 'Do you think Bramblecross has the good pears this week? Ned had the good pears last week.' },
      { at: 0.12, who: 'loin', text: 'Barnaby. Barnaby. Do you think Mum likes Hester more? She does, doesn\u2019t she.' },
      { at: 0.3, who: 'loin', text: 'If I got a new bike I\u2019d get a red one. Redder than this one. This one\u2019s more of a brown.' },
      { at: 0.48, who: 'barnaby', text: 'Breathe out on climbs.' },
      { at: 0.5, who: 'loin', text: 'I do.' },
      { at: 0.52, who: 'barnaby', text: 'You don\u2019t.' },
      { at: 0.75, who: 'loin', text: 'Is that the bridge? That\u2019s the bridge. Why is there a pig on a chain on the bridge?' },
    ],
    goodShare: 0.8,
    goodLine: { at: 1, who: 'barnaby', text: 'Good. You rode the hills steady.' },
    flag: 'c1.haul',
    goodFlag: 'c1.haul.steady',
  },
}

/** How a stand-in ride went: the share of its seconds in the band. */
export function rideShare(samples: readonly number[], ride: StoryRide): number {
  if (samples.length === 0) return 0
  return samples.filter((s) => s >= ride.low && s <= ride.high).length / samples.length
}

/** The lines due as the ride goes from `from` to `to` (shares of the ride). */
export function linesBetween(ride: StoryRide, from: number, to: number): RideLine[] {
  return ride.lines.filter((l) => l.at > from && l.at <= to)
}
