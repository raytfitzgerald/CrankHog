// Hidden things a rider can do on a ride, found rather than earned. A ride keeps the ids of those done on it
// (RideSummary.finds), so what a find opens in the wardrobe (the `find` unlock) comes from the saved ride on every
// device, and simulated rides never count. Kept out of What's new and the README. An id never changes once shipped.
export const FIND_IDS = ['lavawalk', 'sandwalk'] as const
export type FindId = (typeof FIND_IDS)[number]
