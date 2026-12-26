// Types for stage.js (the bout arena's drawing and move animations, shared with the draftwork page).
import type { ArenaBeat, ArenaPet } from '@core/battles/arena-script'
import type { SideId } from '@core/battles/bout'
import type { PetDrawing } from './pets'

/** A pet ready to draw: who it is, and its drawing. */
export interface StagePet {
  readonly id: string
  readonly name: string
  /** Its kind's name, under its own on the plate. */
  readonly kind: string
  readonly type: string
  readonly level: number
  readonly pct: number
  readonly art: PetDrawing
}

export interface ArenaStage {
  play(beats: readonly ArenaBeat[], mine: SideId): Promise<void>
  setPets(mine: StagePet, theirs: StagePet): void
  sync(mine: StagePet | null, theirs: StagePet | null): void
  /** Each side's Grit on its plate, out of `max`; null hides it. */
  setGrit(mine: number | null, theirs: number | null, max: number): void
  setTheme(id: string): void
  setRibbon(text: string): void
  setSpeed(k: number): void
  /** The wild one drawn into a Hog ball where it stands (true), or back out (false). */
  inBall(on: boolean): void
  busy(): Promise<void>
  /** performance.now() of the last frame drawn with both pets on it; 0 before the first. */
  drawnAt(): number
  /** Whether it's on screen and drawing. */
  shown(): boolean
  destroy(): void
}

export function createArena(
  canvas: HTMLCanvasElement,
  opts: { lift?: number; plateScale?: number; theme?: string; ribbon?: string; reduce?: boolean; petView: (p: ArenaPet) => StagePet; moveName?: (id: string) => string | undefined; /** The kind of fight, for the log lines (no personal details). */ what?: string },
): ArenaStage
