// pokeHog's grid. The world is made in units of the old 320 x 180 screen (16-unit tiles, the maps, walking and saves
// all count in them) and drawn on a 480 x 270 grid, one and a half art pixels to the unit (Ray's pick, December 2026).
// Every piece of art is drawn at that size in code, never scaled up from smaller art.

/** Art pixels to a world unit. */
export const S = 1.5
/** The game's grid, in art pixels. */
export const W = 480
export const H = 270
/** The screen is twice the grid, so words and portraits get twice the pixels (the hybrid Ray picked, option B). */
export const UI = 2
/** A length in world units, on the grid. */
export const grid = (v: number): number => Math.round(v * S)
