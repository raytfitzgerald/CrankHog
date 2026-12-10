// How the Wardrobe crops the Pixel Road round the rider (features/wardrobe/pixel.tsx).

/** A box round the rider, art px from where their wheels touch the road (x forward, y up negative). */
export interface Crop {
  x0: number
  x1: number
  y0: number
  y1: number
}
/** Round the rider, a little of the road behind. */
export const NEAR_CROP: Crop = { x0: -70, x1: 80, y0: -78, y1: 6 }
/** Wide enough behind for a pet or a trail, high enough for a dragon over them. */
export const FAR_CROP: Crop = { x0: -165, x1: 55, y0: -86, y1: 6 }
