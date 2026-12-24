// Types for cast.js (the cast's drawing code, shared with the draftwork cast page).

export type SpriteDir = 0 | 1 | 2

/** One person's look. Every field is optional; cast.js reads what's there. */
export interface CastDef {
  readonly name: string
  readonly role: string
  readonly [look: string]: unknown
}

export const NIGHT: string
export const C: Readonly<Record<string, CastDef>>
export const ANIMALS: Readonly<Record<string, { readonly name: string; readonly role: string }>>
/** [id, name, place, role, first line, look] */
export const NPCS: readonly (readonly [string, string, string, string, string, Readonly<Record<string, unknown>>])[]
export const STAGES: readonly (readonly [string, string, string, string, Readonly<Record<string, unknown>>?])[]
export const MOODS: Readonly<Record<string, readonly string[]>>
export const AMOODS: Readonly<Record<string, readonly string[]>>

/** A person's sprite: dir 0 down, 1 left, 2 up (right is left mirrored); frame 0 to 3 walks, 5 blinks. */
export function sprite(def: CastDef, dir: SpriteDir, frame: number): HTMLCanvasElement
/** An animal's sprite, by its id in ANIMALS (and pip, mouse, gristle, bracken, hens, nettle, soot). */
export function animal(id: string, dir: SpriteDir, frame: number): HTMLCanvasElement
/** A portrait, 40 units across (60 pixels on the game's grid), in a mood (0, 1, 2), at time t seconds (for talking and blinking). */
/** `quiet` keeps the mouth shut (the line has finished) while the eyes still blink now and then. t 0 never blinks. */
export function portrait(id: string, mood: number, t: number, quiet?: boolean): HTMLCanvasElement
export function animalPortrait(id: string, mood: number, t: number): HTMLCanvasElement
/** Loin's bike with the crate, side on, 36 x 24 units: red paint that came out brown. Another frame colour, or no crate, for other riders; `packet`: Marjoram's packet in the crate. */
export function bike(o?: { frame?: string; dark?: string; light?: string; crate?: boolean; packet?: boolean; dim?: boolean }): HTMLCanvasElement
/** Old Coyle's tricycle, side on, 36 x 24 units, ridden like the bike (same cranks and saddle); `bits` leaves its front wheel off. */
export function trike(o?: { bits?: boolean }): HTMLCanvasElement
export function grass(w: number, h: number, seed?: number): HTMLCanvasElement
export function shade(hex: string): string
/** Draws with `s` pixels to the unit instead of the game's 1.5 (art/grid.ts): portraits and fighters drawn bigger. */
export function withGrid<T>(s: number, draw: () => T): T
