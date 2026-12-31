// Where the coast's sights stand, in the country's metres: east, north and up.
// Each was read off the road and the land once; bristlefern.test.ts holds them
// to both, so a new road or land has to move them.

export interface Place {
  x: number
  y: number
  z: number
  /** Which way the road goes there, in radians clockwise from north. */
  heading: number
}

/** The standing stones on the ridge: the ring's middle, 24 m left of the road at 17,010 m. */
export const RING: Place = { x: 1527.8, y: 5252, z: 413.1, heading: -1.632 }
/** The beacon tower past it, right of the road. */
export const BEACON: Place = { x: 1464.8, y: 5298.3, z: 412.7, heading: -1.632 }
/** The broken gate over the road where the forest ends, 22,330 m. */
export const OLD_GATE: Place = { x: -2961.7, y: 4761, z: 93.8, heading: -2.692 }
/** The arch in the bay below the cliff road, off 24,720 m. */
export const SEA_ARCH = { x: -3024, y: 2666, z: 0, turn: -0.42, span: 74, h: 44, r: 17 }
/** Where the longships lie: a spot on the road, 28,930 m. */
export const HARBOR: Place = { x: -2421.4, y: -863, z: 10.8, heading: 2.981 }
/** The long bridge out to Wrackspire: from the headland to its gate. */
export const SPIRE_BRIDGE = { from: [-3936, 634, 66.6], to: [-4283, 640, 62.6] } as const
