// A picture of what covers a country's ground, for one whose shaders ask for it
// (countries.ts `cover`): worked out once, as the country loads.
import type { Land } from './land'

export interface Cover {
  /** Four numbers to a place, rows from the south, places from the west. */
  px: Uint8Array<ArrayBuffer>
  n: number
}

export function coverPicture(land: Land, n: number): Cover | null {
  const { cover, boxM } = land.country
  if (!cover) return null
  const px = new Uint8Array(n * n * 4)
  const cell = boxM / n
  for (let b = 0; b < n; b++) {
    for (let a = 0; a < n; a++) {
      const x = (a + 0.5) * cell - boxM / 2
      const y = (b + 0.5) * cell - boxM / 2
      px.set(cover(x, y, land.fileHeight(x, y), land), (b * n + a) * 4)
    }
  }
  return { px, n }
}
