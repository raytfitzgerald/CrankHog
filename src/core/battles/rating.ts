// Ranked bouts move a Pen rating the Elo way (Ray, 16 December 2026): an
// upset pays big, a favourite losing hurts. Whether a bout on the bike counts
// double is still Ray's call; `weight` carries it.

export const START_RATING = 1200
export const K = 32

export const expected = (mine: number, theirs: number): number => 1 / (1 + 10 ** ((theirs - mine) / 400))

/** Points the winner takes from the loser. */
export function ratingSwing(winner: number, loser: number, weight = 1): number {
  return Math.max(1, Math.round(K * weight * (1 - expected(winner, loser))))
}
