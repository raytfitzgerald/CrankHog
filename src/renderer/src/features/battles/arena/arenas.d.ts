// Types for arenas.js (the arenas' drawing code, shared with the draftwork page).

export interface ArenaTheme {
  readonly id: string
  readonly name: string
  readonly blurb: string
  readonly [part: string]: unknown
}

export const ARENA_THEMES: readonly ArenaTheme[]
